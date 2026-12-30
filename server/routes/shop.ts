import { Router } from 'express';
import rateLimit from 'express-rate-limit';
import { z } from 'zod';
import { env } from '../env.js';
import { execute, queryOne, tx, type Db } from '../db.js';
import { createSession, NO_PASSWORD_MARKER, normalizeEmail, requireAuth, setSessionCookie } from '../lib/auth.js';
import { addToCart, CART_COOKIE, ensureCart, getCartView, removeCartItem, setCartCookie, updateCartItem } from '../lib/cart.js';
import { AppError, badRequest, clientIp, conflict, notFound, parse, unauthorized } from '../lib/http.js';
import { newId } from '../lib/ids.js';
import { createOrder, getOrderView, initializeOrderPayment, markOrderPaid, notifyAdminNewOrder, notifyOrderPaid, recordOrderEvent, validateAddress } from '../lib/orders.js';
import { evaluateCoupon } from '../lib/pricing.js';
import { fetchRazorpayPayment, type RazorpayPayment, verifyCheckoutSignature, verifyShippingWebhook, verifyWebhookSignature } from '../lib/payments.js';
import { escapeHtml, notify } from '../lib/email.js';

export interface ShopRouterDeps {
  /** Injected so provider verification can be tested without network calls. */
  fetchRazorpayPayment: (paymentId: string, providerOrderId: string) => Promise<RazorpayPayment>;
}

const addressSchema = z.object({
  fullName: z.string().trim().min(2).max(120),
  phone: z.string().trim().min(10).max(15),
  line1: z.string().trim().min(4).max(200),
  line2: z.string().trim().max(200).optional(),
  city: z.string().trim().min(2).max(100),
  state: z.string().trim().min(2).max(100),
  pincode: z.string().trim().regex(/^\d{6}$/, 'Enter a valid 6-digit PIN code.'),
});

function cartTokenFrom(req: { cookies?: unknown }): string | null {
  const cookies = req.cookies as Record<string, string> | undefined;
  return cookies?.[CART_COOKIE] ?? null;
}

async function runPostCommitSideEffect(label: string, fn: () => Promise<void>): Promise<void> {
  if (env.isTest) {
    await fn();
    return;
  }
  setImmediate(() => {
    void fn().catch((err) => {
      console.error(
        JSON.stringify({
          level: 'error',
          msg: 'post_commit_side_effect_failed',
          label,
          error: err instanceof Error ? err.message : String(err),
        }),
      );
    });
  });
}

export function shopRouter(db: Db, deps: Partial<ShopRouterDeps> = {}): Router {
  const router = Router();
  const fetchPayment = deps.fetchRazorpayPayment ?? ((paymentId: string) => fetchRazorpayPayment(paymentId));

  const cartMutationLimiter = rateLimit({
    windowMs: 60_000,
    limit: env.isTest ? 1000 : 60,
    standardHeaders: 'draft-8',
    legacyHeaders: false,
    message: { error: { code: 'rate_limited', message: 'Too many bag updates. Please wait a moment.' } },
  });

  const checkoutLimiter = rateLimit({
    windowMs: 15 * 60_000,
    limit: env.isTest ? 1000 : 20,
    keyGenerator: (req) => req.user?.id ?? clientIp(req),
    standardHeaders: 'draft-8',
    legacyHeaders: false,
    message: { error: { code: 'rate_limited', message: 'Too many checkout attempts. Please wait and try again.' } },
  });

  router.get('/cart', (req, res) => {
    const { cart, token } = ensureCart(db, req.user?.id ?? null, cartTokenFrom(req));
    setCartCookie(res, token, req);
    res.json({ cart: getCartView(db, cart.id) });
  });

  router.post('/cart/items', cartMutationLimiter, (req, res) => {
    const input = parse(
      z.object({
        productId: z.string().min(3).max(80),
        quantity: z.number().int().min(1).max(99),
        variantId: z.string().trim().max(60).optional(),
      }),
      req.body,
    );
    const { cart, token } = ensureCart(db, req.user?.id ?? null, cartTokenFrom(req));
    setCartCookie(res, token, req);
    addToCart(db, cart.id, input.productId, input.quantity, input.variantId);
    res.status(201).json({ cart: getCartView(db, cart.id) });
  });

  router.patch('/cart/items/:productId', cartMutationLimiter, (req, res) => {
    const input = parse(
      z.object({
        quantity: z.number().int().min(0).max(99),
        variantId: z.string().trim().max(60).optional(),
      }),
      req.body,
    );
    const { cart, token } = ensureCart(db, req.user?.id ?? null, cartTokenFrom(req));
    setCartCookie(res, token, req);
    updateCartItem(db, cart.id, String(req.params.productId), input.quantity, input.variantId);
    res.json({ cart: getCartView(db, cart.id) });
  });

  router.delete('/cart/items/:productId', cartMutationLimiter, (req, res) => {
    const variantId = typeof req.query.variantId === 'string' ? req.query.variantId : undefined;
    const { cart, token } = ensureCart(db, req.user?.id ?? null, cartTokenFrom(req));
    setCartCookie(res, token, req);
    removeCartItem(db, cart.id, String(req.params.productId), variantId);
    res.json({ cart: getCartView(db, cart.id) });
  });

  const couponLimiter = rateLimit({
    windowMs: 60_000,
    limit: env.isTest ? 1000 : 15,
    standardHeaders: 'draft-8',
    legacyHeaders: false,
    message: { error: { code: 'rate_limited', message: 'Too many coupon attempts. Please wait a minute.' } },
  });

  router.post('/coupons/validate', couponLimiter, requireAuth, (req, res) => {
    const input = parse(z.object({ code: z.string().trim().min(2).max(40) }), req.body);
    const { cart } = ensureCart(db, req.user!.id, cartTokenFrom(req));
    const view = getCartView(db, cart.id);
    if (view.lines.length === 0) throw badRequest('Your bag is empty.');
    const result = evaluateCoupon(db, input.code, req.user!.id, view.subtotalPaise);
    res.json({
      code: result.coupon.code,
      description: result.coupon.description,
      discountPaise: result.discountPaise,
      subtotalPaise: view.subtotalPaise,
    });
  });

  router.post('/guest/coupons/validate', couponLimiter, (req, res) => {
    const input = parse(z.object({ code: z.string().trim().min(2).max(40) }), req.body);
    const { cart, token } = ensureCart(db, req.user?.id ?? null, cartTokenFrom(req));
    setCartCookie(res, token, req);
    const view = getCartView(db, cart.id);
    if (view.lines.length === 0) throw badRequest('Your bag is empty.');
    const result = evaluateCoupon(db, input.code, req.user?.id ?? '__guest__', view.subtotalPaise);
    res.json({
      code: result.coupon.code,
      description: result.coupon.description,
      discountPaise: result.discountPaise,
      subtotalPaise: view.subtotalPaise,
    });
  });

  async function respondAfterOrderCreated(
    res: import('express').Response,
    params: {
      userId: string;
      email: string;
      created: ReturnType<typeof createOrder>;
      isGuestCreated?: boolean;
    },
  ) {
    const { userId, email, created, isGuestCreated } = params;
    if (created.paymentMethod === 'cod') {
      await runPostCommitSideEffect('cod_order_notifications', async () => {
        const accountNote = isGuestCreated
          ? `<p>We created a lightweight Dear Hills order account for <strong>${escapeHtml(email)}</strong> so you can track this shipment anytime. You can set a password anytime via “Forgot password” or sign in with Google if using Gmail.</p>`
          : '';
        await notify(db, {
          userId,
          email,
          type: 'cod_order_placed',
          subject: `COD order ${created.orderNumber} received — awaiting confirmation`,
          body: `<p>Thank you for your order! We have received your Cash on Delivery order.</p>
          <p><strong>Order:</strong> ${created.orderNumber}<br/><strong>Payable on delivery:</strong> ₹${(created.totalPaise / 100).toLocaleString('en-IN')} (includes ₹${(created.codFeePaise / 100).toLocaleString('en-IN')} COD fee)</p>
          <p>Our team will verify and confirm your COD order shortly before dispatching it via Shiprocket or Dear Hills Own Delivery.</p>${accountNote}`,
          dedupeKey: `cod-placed:${created.orderId}`,
        });
        await notifyAdminNewOrder(db, created.orderId);
      });
      const order = getOrderView(db, created.orderId);
      res.status(201).json({
        order,
        payment: {
          provider: 'cod' as const,
          amountPaise: created.totalPaise,
          orderNumber: created.orderNumber,
          devPaymentsEnabled: false,
        },
      });
      return;
    }

    let payment;
    try {
      payment = await initializeOrderPayment(db, created.orderId, userId);
    } catch (error) {
      console.error(
        JSON.stringify({
          level: 'error',
          msg: 'checkout_payment_init_failed',
          orderId: created.orderId,
          error: error instanceof Error ? error.message : String(error),
        }),
      );
      payment = {
        provider: 'unconfigured' as const,
        amountPaise: created.totalPaise,
        orderNumber: created.orderNumber,
        devPaymentsEnabled: env.allowDevPayments || env.simulatedCheckoutEnabled,
        message: 'Order saved, but online payment could not be started right now. Please retry from your order page.',
      };
    }

    const order = getOrderView(db, created.orderId);
    res.status(201).json({ order, payment });
  }

  router.post('/checkout', checkoutLimiter, requireAuth, async (req, res) => {
    const input = parse(
      z.object({
        address: addressSchema,
        couponCode: z.string().trim().max(40).optional(),
        customerNote: z.string().trim().max(500).optional(),
        idempotencyKey: z.string().trim().min(16, 'Missing checkout key. Refresh and try again.').max(100),
        paymentMethod: z.enum(['razorpay', 'cod']).default('razorpay'),
      }),
      req.body,
    );
    const { cart } = ensureCart(db, req.user!.id, cartTokenFrom(req));
    const created = createOrder(db, {
      userId: req.user!.id,
      email: req.user!.email,
      cartId: cart.id,
      address: input.address,
      couponCode: input.couponCode || undefined,
      customerNote: input.customerNote,
      idempotencyKey: input.idempotencyKey,
      paymentMethod: input.paymentMethod,
      isDemo:
        input.paymentMethod === 'cod'
          ? false
          : !env.razorpay.configured && (env.simulatedCheckoutEnabled || env.allowDevPayments)
            ? true
            : undefined,
    });

    await respondAfterOrderCreated(res, {
      userId: req.user!.id,
      email: req.user!.email,
      created,
    });
  });

  router.post('/guest/checkout', checkoutLimiter, async (req, res) => {
    const input = parse(
      z.object({
        email: z.string().trim().email('Enter a valid email address.').max(200),
        address: addressSchema,
        couponCode: z.string().trim().max(40).optional(),
        customerNote: z.string().trim().max(500).optional(),
        idempotencyKey: z.string().trim().min(16, 'Missing checkout key. Refresh and try again.').max(100),
        paymentMethod: z.enum(['razorpay', 'cod']).default('razorpay'),
      }),
      req.body,
    );
    validateAddress(input.address);

    if (req.user) {
      const { cart } = ensureCart(db, req.user.id, cartTokenFrom(req));
      const created = createOrder(db, {
        userId: req.user.id,
        email: req.user.email,
        cartId: cart.id,
        address: input.address,
        couponCode: input.couponCode || undefined,
        customerNote: input.customerNote,
        idempotencyKey: input.idempotencyKey,
        paymentMethod: input.paymentMethod,
        isDemo:
          input.paymentMethod === 'cod'
            ? false
            : !env.razorpay.configured && (env.simulatedCheckoutEnabled || env.allowDevPayments)
              ? true
              : undefined,
      });
      await respondAfterOrderCreated(res, { userId: req.user.id, email: req.user.email, created });
      return;
    }

    const guestEmail = normalizeEmail(input.email);
    const existingUser = queryOne<{ id: string }>(
      db,
      'SELECT id FROM users WHERE email = ? COLLATE NOCASE',
      guestEmail,
    );
    if (existingUser) {
      throw new AppError(
        409,
        'account_exists',
        'An account already exists with this email. Please sign in to complete your order.',
        { email: 'Account already exists. Please sign in.' },
      );
    }

    const incomingCartToken = cartTokenFrom(req);
    const { cart: guestCart } = ensureCart(db, null, incomingCartToken);
    const preView = getCartView(db, guestCart.id);
    if (preView.lines.length === 0) {
      throw badRequest('Your bag is empty.');
    }
    if (preView.hasUnavailable) {
      throw conflict('One or more items in your bag are unavailable.', 'item_unavailable');
    }

    const cleanPhone = input.address.phone.replace(/\D/g, '');
    const userId = newId('usr_');
    let result: { created: ReturnType<typeof createOrder>; nextCartToken: string };
    try {
      result = tx(db, () => {
        execute(
          db,
          'INSERT INTO users (id, email, password_hash, email_verified) VALUES (?, ?, ?, 0)',
          userId,
          guestEmail,
          NO_PASSWORD_MARKER,
        );
        execute(
          db,
          'INSERT INTO profiles (id, full_name, phone) VALUES (?, ?, ?)',
          userId,
          input.address.fullName.trim(),
          cleanPhone,
        );
        execute(
          db,
          "INSERT INTO user_roles (user_id, role) VALUES (?, 'customer')",
          userId,
        );
        execute(
          db,
          `INSERT INTO addresses (id, user_id, label, full_name, phone, line1, line2, city, state, pincode, country, is_default)
           VALUES (?, ?, 'Home', ?, ?, ?, ?, ?, ?, ?, 'India', 1)`,
          newId('addr_'),
          userId,
          input.address.fullName.trim(),
          cleanPhone,
          input.address.line1.trim(),
          input.address.line2?.trim() || null,
          input.address.city.trim(),
          input.address.state.trim(),
          input.address.pincode.trim(),
        );
        const { cart: userCart, token: nextCartToken } = ensureCart(db, userId, incomingCartToken);
        const created = createOrder(db, {
          userId,
          email: guestEmail,
          cartId: userCart.id,
          address: input.address,
          couponCode: input.couponCode || undefined,
          customerNote: input.customerNote,
          idempotencyKey: input.idempotencyKey,
          paymentMethod: input.paymentMethod,
          isDemo:
            input.paymentMethod === 'cod'
              ? false
              : !env.razorpay.configured && (env.simulatedCheckoutEnabled || env.allowDevPayments)
                ? true
                : undefined,
        });
        return { created, nextCartToken };
      });
    } catch (error) {
      const msg = error instanceof Error ? error.message : String(error);
      if (msg.includes('UNIQUE constraint failed: users.email')) {
        throw new AppError(
          409,
          'account_exists',
          'An account already exists with this email. Please sign in to complete your order.',
          { email: 'Account already exists. Please sign in.' },
        );
      }
      throw error;
    }

    const sessionToken = createSession(db, userId, {
      scope: 'standard',
      userAgent: req.get('user-agent') ?? null,
      ipAddress: clientIp(req),
    });
    setSessionCookie(req, res, sessionToken);
    setCartCookie(res, result.nextCartToken, req);

    await respondAfterOrderCreated(res, {
      userId,
      email: guestEmail,
      created: result.created,
      isGuestCreated: true,
    });
  });

  router.get('/orders/:orderNumber', requireAuth, (req, res) => {
    const order = queryOne<{ id: string; user_id: string }>(
      db,
      'SELECT id, user_id FROM orders WHERE order_number = ?',
      String(req.params.orderNumber),
    );
    if (!order) throw notFound('Order not found.');
    if (order.user_id !== req.user!.id && !req.user!.roles.includes('admin')) {
      throw notFound('Order not found.');
    }
    res.json({ order: getOrderView(db, order.id) });
  });

  router.post('/orders/:orderNumber/payment', requireAuth, async (req, res) => {
    const order = queryOne<{ id: string; user_id: string; payment_method: string }>(
      db,
      'SELECT id, user_id, payment_method FROM orders WHERE order_number = ?',
      String(req.params.orderNumber),
    );
    if (!order) throw notFound('Order not found.');
    if (order.user_id !== req.user!.id) throw notFound('Order not found.');
    if (order.payment_method === 'cod') {
      throw conflict('This Cash on Delivery order is payable upon delivery.');
    }
    const payment = await initializeOrderPayment(db, order.id, req.user!.id);
    res.json({ payment, order: getOrderView(db, order.id) });
  });

  router.post('/payments/verify', requireAuth, async (req, res) => {
    const input = parse(
      z.object({
        razorpayOrderId: z.string().min(4).max(100),
        razorpayPaymentId: z.string().min(4).max(100),
        razorpaySignature: z.string().min(10).max(256),
      }),
      req.body,
    );
    if (!verifyCheckoutSignature(input.razorpayOrderId, input.razorpayPaymentId, input.razorpaySignature)) {
      throw badRequest('Payment signature verification failed. No payment was recorded.');
    }
    const payment = queryOne<{ order_id: string; amount_paise: number; status: string; provider: string; provider_payment_id: string | null }>(
      db,
      'SELECT order_id, amount_paise, status, provider, provider_payment_id FROM payments WHERE provider_order_id = ?',
      input.razorpayOrderId,
    );
    if (!payment) throw notFound('Payment record not found for this order.');
    if (payment.provider !== 'razorpay') {
      throw badRequest('That payment was not created for online checkout.');
    }
    const order = queryOne<{ user_id: string; status: string }>(db, 'SELECT user_id, status FROM orders WHERE id = ?', payment.order_id);
    if (!order) throw notFound('Order not found.');
    if (order.user_id !== req.user!.id) throw unauthorized('This payment does not belong to your account.');
    if (payment.status === 'paid') {
      res.json({ order: getOrderView(db, payment.order_id), alreadyProcessed: true });
      return;
    }
    if (payment.status === 'cancelled' || ['cancelled', 'refunded', 'partially_refunded'].includes(order.status)) {
      throw conflict('That payment attempt was cancelled and can no longer be completed.');
    }
    if (payment.status === 'failed' && payment.provider_payment_id === input.razorpayPaymentId) {
      throw conflict('That payment attempt did not succeed. Start a new payment.');
    }

    // A valid checkout signature proves the payment id was issued for this
    // key. Confirm the authoritative provider record before releasing stock or
    // creating seller earnings.
    const providerPayment = await fetchPayment(input.razorpayPaymentId, input.razorpayOrderId);
    const mismatch = (type: string, summary: Record<string, unknown>) =>
      execute(
        db,
        `INSERT OR IGNORE INTO payment_events (id, provider, provider_event_id, order_id, type, summary)
         VALUES (?, 'razorpay', ?, ?, ?, ?)`,
        `pev_checkout_${input.razorpayPaymentId}`.slice(0, 80),
        `checkout:${input.razorpayPaymentId}:${type}`.slice(0, 120),
        payment.order_id,
        type,
        JSON.stringify(summary),
      );

    if (providerPayment.id !== input.razorpayPaymentId || providerPayment.order_id !== input.razorpayOrderId) {
      mismatch('payment.reference_mismatch', {
        expectedOrderId: input.razorpayOrderId,
        providerOrderId: providerPayment.order_id,
        expectedPaymentId: input.razorpayPaymentId,
        providerPaymentId: providerPayment.id,
      });
      throw badRequest('The payment reference does not match this order.');
    }
    if ((providerPayment.currency ?? 'INR').toUpperCase() !== 'INR') {
      mismatch('payment.currency_mismatch', { expected: 'INR', received: providerPayment.currency });
      recordOrderEvent(db, {
        orderId: payment.order_id,
        type: 'payment.currency_mismatch',
        description: `Rejected payment currency mismatch: expected INR, received ${String(providerPayment.currency ?? 'unknown')}.`,
      });
      await notify(db, {
        email: env.email.adminNotificationEmail,
        type: 'security_payment_mismatch',
        subject: `Security alert: payment currency mismatch on order ${payment.order_id}`,
        body: `<p>Blocked payment verification due to currency mismatch.</p><p><strong>Order ID:</strong> ${escapeHtml(payment.order_id)}<br/><strong>Received:</strong> ${escapeHtml(String(providerPayment.currency ?? 'unknown'))}</p>`,
        dedupeKey: `sec-curr-mismatch:${input.razorpayPaymentId}`,
      });
      throw badRequest('The payment currency does not match this order.');
    }
    if (Number(providerPayment.amount) !== payment.amount_paise) {
      mismatch('payment.amount_mismatch', {
        expected: payment.amount_paise,
        received: providerPayment.amount,
      });
      recordOrderEvent(db, {
        orderId: payment.order_id,
        type: 'payment.amount_mismatch',
        description: `Rejected payment amount mismatch: expected ${payment.amount_paise} paise, received ${String(providerPayment.amount)} paise.`,
      });
      await notify(db, {
        email: env.email.adminNotificationEmail,
        type: 'security_payment_mismatch',
        subject: `Security alert: payment amount mismatch on order ${payment.order_id}`,
        body: `<p>Blocked payment verification due to amount mismatch.</p><p><strong>Order ID:</strong> ${escapeHtml(payment.order_id)}<br/><strong>Expected:</strong> ${payment.amount_paise} paise<br/><strong>Received:</strong> ${escapeHtml(String(providerPayment.amount))} paise</p>`,
        dedupeKey: `sec-amt-mismatch:${input.razorpayPaymentId}`,
      });
      throw badRequest('The paid amount does not match the order total.');
    }
    if (providerPayment.status !== 'captured' && providerPayment.captured !== true) {
      throw conflict(
        `Razorpay reports this payment as "${providerPayment.status}". It has not been captured, so the order is still awaiting payment.`,
        'payment_not_captured',
      );
    }

    markOrderPaid(db, {
      orderId: payment.order_id,
      provider: 'razorpay',
      providerEventId: `checkout:${input.razorpayPaymentId}`,
      providerPaymentId: input.razorpayPaymentId,
      providerOrderId: input.razorpayOrderId,
      amountPaise: Number(providerPayment.amount),
      method: providerPayment.method ?? 'checkout',
      summary: { source: 'checkout_verification' },
    });
    await runPostCommitSideEffect('order_paid_notifications', () => notifyOrderPaid(db, payment.order_id));
    res.json({ order: getOrderView(db, payment.order_id), alreadyProcessed: false });
  });

  // Records client-reported Razorpay failure metadata for diagnostics without blocking in-modal retries.
  router.post('/payments/failed', requireAuth, (req, res) => {
    const input = parse(
      z.object({
        razorpayOrderId: z.string().min(4).max(100),
        razorpayPaymentId: z.string().min(4).max(100).optional(),
        reason: z.string().trim().max(300).optional(),
        code: z.string().trim().max(80).optional(),
      }),
      req.body,
    );
    const payment = queryOne<{ id: string; order_id: string; status: string }>(
      db,
      'SELECT id, order_id, status FROM payments WHERE provider_order_id = ?',
      input.razorpayOrderId,
    );
    if (!payment) throw notFound('Payment record not found.');
    const order = queryOne<{ user_id: string }>(db, 'SELECT user_id FROM orders WHERE id = ?', payment.order_id);
    if (!order || order.user_id !== req.user!.id) throw unauthorized('This payment does not belong to your account.');
    if (payment.status !== 'paid') {
      execute(
        db,
        'UPDATE payments SET failure_reason = ? WHERE id = ?',
        (input.reason ?? input.code ?? 'Checkout payment attempt failed').slice(0, 300),
        payment.id,
      );
      execute(
        db,
        `INSERT OR IGNORE INTO payment_events (id, provider, provider_event_id, order_id, type, summary)
         VALUES (?, 'razorpay', ?, ?, 'payment.client_failed', ?)`,
        newId('pev_'),
        `client_fail:${input.razorpayPaymentId ?? input.razorpayOrderId}:${Date.now()}`.slice(0, 120),
        payment.order_id,
        JSON.stringify({ paymentId: input.razorpayPaymentId ?? null, code: input.code ?? null, reason: input.reason ?? null }),
      );
    }
    res.json({ ok: true });
  });

  // Development-only simulation. Explicitly gated; never available in production.
  router.post('/dev/orders/:orderNumber/pay', requireAuth, async (req, res) => {
    if (env.isProduction || (!env.allowDevPayments && !env.simulatedCheckoutEnabled)) {
      throw badRequest(
        'Simulated demo checkout is disabled. Configure live Razorpay keys or enable SIMULATED_CHECKOUT_ENABLED in a non-production environment.',
      );
    }
    const order = queryOne<{ id: string; user_id: string; status: string; total_paise: number }>(
      db,
      'SELECT id, user_id, status, total_paise FROM orders WHERE order_number = ?',
      String(req.params.orderNumber),
    );
    if (!order) throw notFound('Order not found.');
    if (order.user_id !== req.user!.id) throw notFound('Order not found.');
    if (order.status === 'expired') throw conflict('This reservation expired. Place the order again.');
    if (order.status !== 'pending_payment') throw conflict('This order is not awaiting payment.');
    markOrderPaid(db, {
      orderId: order.id,
      provider: 'dev-simulation',
      providerEventId: `dev:${order.id}`,
      providerPaymentId: `devpay_${order.id.slice(-12)}`,
      amountPaise: order.total_paise,
      method: 'development-simulation',
      summary: { note: 'Simulated payment — no money moved. DEMO ORDER.' },
    });
    await notifyOrderPaid(db, order.id);
    res.json({
      ok: true,
      order: getOrderView(db, order.id),
      developmentSimulation: true,
      isDemo: true,
      demoLabel: 'DEMO ORDER — NOT A REAL PURCHASE',
      warning: 'This order was processed through simulated checkout. No money moved and this is not a real sale.',
    });
  });

  // Razorpay webhook: signature-verified, idempotent, records raw provider events.
  router.post('/webhooks/razorpay', async (req, res) => {
    if (!env.razorpay.webhookSecret) {
      res.status(503).json({ error: 'Webhook secret not configured.' });
      return;
    }
    const signature = req.get('x-razorpay-signature');
    const raw = (req as typeof req & { rawBody?: Buffer }).rawBody;
    if (!raw || !verifyWebhookSignature(raw, signature)) {
      res.status(400).json({ error: 'Invalid webhook signature.' });
      return;
    }
    const body = req.body as {
      event?: string;
      payload?: Record<string, { entity?: Record<string, unknown> }>;
      created_at?: number;
    };
    const eventType = body.event ?? 'unknown';
    const providerEventId =
      req.get('x-razorpay-event-id') ?? `body:${Buffer.from(raw).toString('base64').slice(0, 80)}`;

    try {
      if (eventType === 'payment.captured' || eventType === 'order.paid') {
        const entity = (body.payload?.payment?.entity ?? {}) as {
          id?: string;
          order_id?: string;
          amount?: number;
          method?: string;
          status?: string;
        };
        if (entity.order_id && entity.id) {
          const payment = queryOne<{ order_id: string; amount_paise: number }>(
            db,
            'SELECT order_id, amount_paise FROM payments WHERE provider_order_id = ?',
            entity.order_id,
          );
          if (payment) {
            const amount = Number(entity.amount ?? 0);
            if (entity.status && entity.status !== 'captured') {
              execute(
                db,
                `INSERT OR IGNORE INTO payment_events (id, provider, provider_event_id, order_id, type, summary)
                 VALUES (?, 'razorpay', ?, ?, ?, ?)`,
                `pev_${providerEventId}`.slice(0, 80),
                providerEventId,
                payment.order_id,
                'payment.not_captured',
                JSON.stringify({ paymentId: entity.id, status: entity.status }),
              );
            } else if (amount !== payment.amount_paise) {
              execute(
                db,
                `INSERT OR IGNORE INTO payment_events (id, provider, provider_event_id, order_id, type, summary)
                 VALUES (?, 'razorpay', ?, ?, ?, ?)`,
                `pev_${providerEventId}`.slice(0, 80),
                providerEventId,
                payment.order_id,
                'payment.amount_mismatch',
                JSON.stringify({ expected: payment.amount_paise, received: amount }),
              );
              recordOrderEvent(db, {
                orderId: payment.order_id,
                type: 'payment.amount_mismatch',
                description: `Webhook payment amount mismatch: expected ${payment.amount_paise} paise, received ${amount} paise.`,
              });
              await notify(db, {
                email: env.email.adminNotificationEmail,
                type: 'security_payment_mismatch',
                subject: `Security alert: webhook amount mismatch on order ${payment.order_id}`,
                body: `<p>Razorpay webhook reported a payment amount mismatch.</p><p><strong>Order ID:</strong> ${escapeHtml(payment.order_id)}<br/><strong>Expected:</strong> ${payment.amount_paise} paise<br/><strong>Received:</strong> ${amount} paise</p>`,
                dedupeKey: `sec-wh-mismatch:${providerEventId}`,
              });
            } else {
              markOrderPaid(db, {
                orderId: payment.order_id,
                provider: 'razorpay',
                providerEventId: `rzp:${providerEventId}`,
                providerPaymentId: entity.id,
                providerOrderId: entity.order_id,
                amountPaise: amount,
                method: entity.method,
                summary: { event: eventType },
              });
              await notifyOrderPaid(db, payment.order_id);
            }
          }
        }
      } else if (eventType === 'payment.failed') {
        const entity = (body.payload?.payment?.entity ?? {}) as {
          id?: string;
          order_id?: string;
          error_description?: string;
        };
        const payment = entity.order_id
          ? queryOne<{ id: string; order_id: string; status: string }>(
              db,
              'SELECT id, order_id, status FROM payments WHERE provider_order_id = ?',
              entity.order_id,
            )
          : undefined;
        if (payment && payment.status !== 'paid') {
          execute(
            db,
            "UPDATE payments SET status = 'failed', failure_reason = ?, provider_payment_id = ? WHERE id = ?",
            (entity.error_description ?? 'Provider reported failed payment').slice(0, 300),
            entity.id ?? null,
            payment.id,
          );
          execute(
            db,
            `INSERT OR IGNORE INTO payment_events (id, provider, provider_event_id, order_id, type, summary)
             VALUES (?, 'razorpay', ?, ?, 'payment.failed', ?)`,
            `pev_${providerEventId}`.slice(0, 80),
            providerEventId,
            payment.order_id,
            JSON.stringify({ paymentId: entity.id }),
          );
        }
      } else if (
        eventType === 'refund.processed' ||
        eventType === 'refund.created' ||
        eventType === 'refund.failed'
      ) {
        const entity = (body.payload?.refund?.entity ?? {}) as {
          id?: string;
          payment_id?: string;
          amount?: number;
          status?: string;
        };
        if (entity.id) {
          const { finalizeRefund } = await import('../lib/orders.js');
          const refund = queryOne<{ id: string; order_id: string; status: string }>(
            db,
            'SELECT id, order_id, status FROM refunds WHERE provider_refund_id = ?',
            entity.id,
          );
          if (refund && (eventType === 'refund.failed' || entity.status === 'failed')) {
            if (refund.status !== 'completed') {
              execute(
                db,
                "UPDATE refunds SET status = 'failed', provider_status = ? WHERE id = ?",
                entity.status ?? 'failed',
                refund.id,
              );
            }
            execute(
              db,
              `INSERT OR IGNORE INTO payment_events (id, provider, provider_event_id, order_id, type, summary)
               VALUES (?, 'razorpay', ?, ?, 'refund.failed', ?)`,
              `pev_${providerEventId}`.slice(0, 80),
              providerEventId,
              refund.order_id,
              JSON.stringify({ refundId: entity.id, status: entity.status }),
            );
          } else if (refund && entity.status === 'processed') {
            finalizeRefund(db, refund.id, entity.id, entity.status);
            const order = queryOne<{ email: string; user_id: string; order_number: string }>(
              db,
              'SELECT email, user_id, order_number FROM orders WHERE id = ?',
              refund.order_id,
            );
            if (order) {
              await notify(db, {
                userId: order.user_id,
                email: order.email,
                type: 'refund_completed',
                subject: `Refund completed for ${order.order_number}`,
                body: `<p>Your refund has been confirmed by the payment provider.</p><p><strong>Reference:</strong> ${escapeHtml(entity.id)}</p>`,
                dedupeKey: `refund-complete:${refund.id}`,
              });
            }
          } else if (!refund) {
            // Provider-initiated refund not initiated here: record for reconciliation.
            execute(
              db,
              `INSERT OR IGNORE INTO payment_events (id, provider, provider_event_id, order_id, type, summary)
               VALUES (?, 'razorpay', ?, NULL, 'refund.unmatched', ?)`,
              `pev_${providerEventId}`.slice(0, 80),
              providerEventId,
              JSON.stringify({ refundId: entity.id, paymentId: entity.payment_id, amount: entity.amount }),
            );
          }
        }
      } else {
        execute(
          db,
          `INSERT OR IGNORE INTO payment_events (id, provider, provider_event_id, order_id, type, summary)
           VALUES (?, 'razorpay', ?, NULL, ?, NULL)`,
          `pev_${providerEventId}`.slice(0, 80),
          providerEventId,
          `ignored:${eventType}`.slice(0, 80),
        );
      }
      res.json({ received: true });
    } catch (error) {
      console.error(
        JSON.stringify({
          level: 'error',
          msg: 'razorpay_webhook_failed',
          event: eventType,
          error: error instanceof Error ? error.message : String(error),
        }),
      );
      res.status(500).json({ error: 'Webhook processing failed; provider should retry.' });
    }
  });

  
  // Courier tracking webhook (Shiprocket / Logistics provider)
  router.post(['/webhooks/shipping', '/webhooks/shiprocket'], async (req, res) => {
    const raw = (req as typeof req & { rawBody?: Buffer }).rawBody;
    if (env.shiprocket.webhookSecret) {
      const valid = verifyShippingWebhook({
        rawBody: raw,
        signature: req.get('x-shipping-signature') ?? req.get('x-shiprocket-signature'),
        token: req.get('x-shipping-token') ?? req.get('x-shiprocket-token') ?? req.get('x-api-key'),
      });
      if (!valid) {
        res.status(401).json({ error: 'Invalid shipping webhook credentials.' });
        return;
      }
    } else if (env.isProduction) {
      // Fail closed in production: an unauthenticated courier callback can
      // change delivery state and release seller earnings.
      res.status(503).json({ error: 'Shipping webhook secret not configured.' });
      return;
    }
    try {
      const { processHardenedShippingWebhook } = await import('../lib/fulfilmentRouter.js');
      const result = await processHardenedShippingWebhook(db, req.body as Record<string, unknown>);
      res.json(result);
    } catch (err: unknown) {
      if (err instanceof AppError) {
        res.status(err.status).json({ error: { code: err.code, message: err.message } });
        return;
      }
      console.error(
        JSON.stringify({
          level: 'error',
          msg: 'shipping_webhook_failed',
          error: err instanceof Error ? err.message : String(err),
        }),
      );
      res.status(500).json({ error: 'Shipping webhook processing failed.' });
    }
  });

  return router;
}
