import { env } from '../env.js';
import { execute, queryAll, queryOne, tx, type Db } from '../db.js';
import type {
  AdminDispatchStatus,
  OrderAddress,
  OrderItemSummary,
  OrderView,
  SellerOrderView,
  ShipmentView,
} from '../../shared/types.js';
import { AppError, badRequest, conflict, notFound, safeJsonParse } from './http.js';
import { audit } from './audit.js';
import {
  allocate,
  commissionOn,
  evaluateCodEligibility,
  evaluateCoupon,
  resolveCommissionBp,
  taxComponentInclusive,
} from './pricing.js';
import { calculateCartShippingPaise } from '../../shared/shipping.js';
import { newId, orderNumber, sellerOrderReference } from './ids.js';
import type { SessionUser } from '../../shared/types.js';
import { OutboxService } from '../core/outbox/OutboxService.js';
import { recordOrderEvent, refreshOrderStatus } from './orderLifecycle.js';
import {
  buildPickupSnapshot,
  consumeInventoryForFulfilmentItems,
  getFulfilmentsForOrder,
  markOwnDeliveryShippingConfirmedByAdmin,
  processOrderFulfilments,
  recordFulfilmentEvent,
  routeOrderFulfilmentsOnConfirmation,
  snapshotOrderItemShipping,
  upsertLegacyShipmentForSellerOrder,
} from './fulfilmentRouter.js';
import { parseProductVariants } from './externalSourcing.js';

export { recordOrderEvent, refreshOrderStatus };

interface CheckoutInput {
  userId: string;
  email: string;
  cartId: string;
  address: OrderAddress;
  couponCode?: string;
  customerNote?: string;
  idempotencyKey: string;
  paymentMethod?: 'razorpay' | 'cod';
  isDemo?: boolean;
}

interface RawLine {
  product_id: string;
  variant_id: string;
  variant_label: string | null;
  variants_json: string | null;
  max_order_quantity: number | null;
  landed_cost_paise: number | null;
  name: string;
  sku: string;
  slug: string;
  unit_price_paise: number;
  base_price_paise: number;
  quantity: number;
  tax_rate_bp: number;
  category_id: string;
  seller_id: string;
  seller_name: string;
  quantity_available: number;
  product_status: string;
  seller_status: string;
  fulfilment_method: string | null;
  shipping_config_json: string | null;
  has_sourcing: number;
  image_url: string | null;
  is_demo: number;
}

export function validateAddress(address: OrderAddress): void {
  const fail = (field: string, message: string) => {
    throw badRequest(message, { [field]: message });
  };
  if (!address.fullName || address.fullName.trim().length < 2) fail('fullName', 'Enter the recipient’s full name.');
  if (!/^[6-9]\d{9}$/.test(address.phone.replace(/\s|-/g, ''))) fail('phone', 'Enter a valid 10-digit Indian mobile number.');
  if (!address.line1 || address.line1.trim().length < 4) fail('line1', 'Enter the street address.');
  if (!address.city || address.city.trim().length < 2) fail('city', 'Enter the city or town.');
  if (!/^\d{6}$/.test(address.pincode)) fail('pincode', 'Enter a valid 6-digit PIN code.');
  if (!address.state || address.state.trim().length < 2) fail('state', 'Enter the state.');
}

const MAX_PENDING_ORDERS_PER_USER = 5;

export function createOrder(
  db: Db,
  input: CheckoutInput,
): { orderId: string; orderNumber: string; totalPaise: number; paymentMethod: 'razorpay' | 'cod'; codFeePaise: number } {
  const existing = queryOne<{
    id: string;
    user_id: string;
    order_number: string;
    total_paise: number;
    payment_method: 'razorpay' | 'cod';
    cod_fee_paise: number;
  }>(
    db,
    'SELECT id, user_id, order_number, total_paise, payment_method, cod_fee_paise FROM orders WHERE idempotency_key = ?',
    input.idempotencyKey,
  );
  if (existing) {
    if (existing.user_id !== input.userId) throw conflict('Duplicate checkout key.');
    return {
      orderId: existing.id,
      orderNumber: existing.order_number,
      totalPaise: existing.total_paise,
      paymentMethod: existing.payment_method ?? 'razorpay',
      codFeePaise: existing.cod_fee_paise ?? 0,
    };
  }

  const activePendingCount =
    queryOne<{ count: number }>(
      db,
      `SELECT COUNT(*) AS count FROM orders
        WHERE user_id = ? AND status IN ('pending_payment','pending_cod_confirmation')
          AND (reservation_expires_at IS NULL OR reservation_expires_at > ?)`,
      input.userId,
      new Date().toISOString(),
    )?.count ?? 0;
  if (activePendingCount >= MAX_PENDING_ORDERS_PER_USER) {
    throw conflict(
      'You already have several orders awaiting payment or confirmation. Complete or wait for an existing order before starting a new one.',
      'too_many_pending_orders',
    );
  }

  validateAddress(input.address);

  const rawLines = queryAll<RawLine>(
    db,
    `SELECT ci.product_id, ci.variant_id, ci.variant_label, p.variants_json, p.max_order_quantity,
            ps.landed_cost_paise, p.name, p.sku, p.slug,
            COALESCE(acp.promo_price_paise, p.price_paise) AS unit_price_paise,
            p.price_paise AS base_price_paise, ci.quantity,
            p.tax_rate_bp, p.category_id, p.status AS product_status, p.fulfilment_method,
            p.shipping_config_json, p.is_demo,
            CASE WHEN ps.product_id IS NOT NULL THEN 1 ELSE 0 END AS has_sourcing,
            s.id AS seller_id, s.business_name AS seller_name, s.status AS seller_status,
            i.quantity - i.reserved_quantity AS quantity_available,
            (SELECT url FROM product_images pi WHERE pi.product_id = p.id ORDER BY sort_order LIMIT 1) AS image_url
       FROM cart_items ci
       JOIN products p ON p.id = ci.product_id
       JOIN inventory i ON i.product_id = p.id
       JOIN seller_profiles s ON s.id = p.seller_id
       LEFT JOIN product_sourcing ps ON ps.product_id = p.id
       LEFT JOIN active_campaign_prices acp ON acp.product_id = p.id
      WHERE ci.cart_id = ?
      ORDER BY ci.created_at`,
    input.cartId,
  );

  if (rawLines.length === 0) throw badRequest('Your bag is empty.');

  const lines = rawLines.map((line) => {
    const variants = parseProductVariants(line.variants_json);
    const chosenVariant = line.variant_id ? variants.find((v) => v.id === line.variant_id) : undefined;
    if (line.variant_id && variants.length > 0 && (!chosenVariant || !chosenVariant.available)) {
      throw conflict(`The selected option for ${line.name} is no longer available.`, 'item_unavailable');
    }
    const maxOrderQty = Math.min(99, Math.max(1, Number(line.max_order_quantity ?? 10)));
    if (line.quantity > maxOrderQty) {
      throw conflict(`Maximum ${maxOrderQty} units allowed per order for ${line.name}.`, 'insufficient_stock');
    }
    const delta = chosenVariant?.priceDeltaPaise ?? 0;
    return {
      ...line,
      variant_label: chosenVariant?.label ?? line.variant_label ?? null,
      unit_price_paise: Math.max(100, line.unit_price_paise + delta),
      base_price_paise: Math.max(100, line.base_price_paise + delta),
    };
  });

  for (const line of lines) {
    if (line.product_status !== 'approved' || line.seller_status !== 'approved') {
      throw conflict(`${line.name} is no longer available. Remove it from your bag to continue.`, 'item_unavailable');
    }
    if (line.quantity > line.quantity_available) {
      throw conflict(
        `Only ${Math.max(0, line.quantity_available)} of ${line.name} available. Update your bag to continue.`,
        'insufficient_stock',
      );
    }
  }

  const subtotal = lines.reduce((sum, line) => sum + line.unit_price_paise * line.quantity, 0);
  let couponId: string | null = null;
  let couponCode: string | null = null;
  let discount = 0;
  if (input.couponCode) {
    const result = evaluateCoupon(db, input.couponCode, input.userId, subtotal);
    couponId = result.coupon.id;
    couponCode = result.coupon.code;
    discount = result.discountPaise;
  }
  const discountedSubtotal = subtotal - discount;
  const shipCalcLines = lines.map((line) => {
    const cfg = safeJsonParse<Record<string, unknown>>(line.shipping_config_json, {});
    const ownDeliveryCharge =
      line.fulfilment_method === 'OWN_DELIVERY' && typeof cfg.deliveryChargePaise === 'number' && cfg.deliveryChargePaise > 0
        ? Math.round(cfg.deliveryChargePaise)
        : null;
    return {
      sellerId: line.seller_id,
      lineTotalPaise: line.unit_price_paise * line.quantity,
      fulfilmentMethod: line.fulfilment_method,
      deliveryChargePaise: ownDeliveryCharge,
    };
  });
  const shippingBreakdown = calculateCartShippingPaise(
    shipCalcLines,
    discount,
    env.flatShippingPaise,
    env.freeShippingThresholdPaise,
  );
  const shipping = shippingBreakdown.totalShippingPaise;
  const requestedMethod: 'razorpay' | 'cod' = input.paymentMethod === 'cod' ? 'cod' : 'razorpay';
  let codFeePaise = 0;
  if (requestedMethod === 'cod') {
    const codCheck = evaluateCodEligibility(
      discountedSubtotal,
      lines.map((l) => l.fulfilment_method),
    );
    if (!codCheck.eligible) {
      throw badRequest(codCheck.reason ?? 'Cash on Delivery is not available for this order.', {
        paymentMethod: codCheck.reason ?? 'Cash on Delivery unavailable.',
      });
    }
    codFeePaise = codCheck.feePaise;
  }

  const itemDiscounts = allocate(
    discount,
    lines.map((line) => line.unit_price_paise * line.quantity),
  );

  interface BuiltItem {
    line: RawLine;
    lineSubtotal: number;
    discount: number;
    tax: number;
    rateBp: number;
    commission: number;
    earning: number;
  }

  const rateCache = new Map<string, number>();
  const built: BuiltItem[] = lines.map((line, index) => {
    const lineSubtotal = line.unit_price_paise * line.quantity;
    const lineDiscount = itemDiscounts[index];
    const key = `${line.seller_id}:${line.category_id}`;
    let rateBp = rateCache.get(key);
    if (rateBp === undefined) {
      rateBp = resolveCommissionBp(db, line.seller_id, line.category_id);
      rateCache.set(key, rateBp);
    }
    const basis = lineSubtotal - lineDiscount;
    const commission = commissionOn(basis, rateBp);
    return {
      line,
      lineSubtotal,
      discount: lineDiscount,
      tax: taxComponentInclusive(basis, line.tax_rate_bp),
      rateBp,
      commission,
      earning: basis - commission,
    };
  });

  const sellerIds = [...new Set(built.map((item) => item.line.seller_id))];

  const sellerSummaries = sellerIds.map((sellerId) => {
    const items = built.filter((item) => item.line.seller_id === sellerId);
    const sellerSubtotal = items.reduce((sum, item) => sum + item.lineSubtotal, 0);
    const sellerDiscount = items.reduce((sum, item) => sum + item.discount, 0);
    const commission = items.reduce((sum, item) => sum + item.commission, 0);
    const earning = items.reduce((sum, item) => sum + item.earning, 0);
    const tax = items.reduce((sum, item) => sum + item.tax, 0);
    const sellerShipPaise = shippingBreakdown.sellerShippingBySeller[sellerId] ?? 0;
    const basis = sellerSubtotal - sellerDiscount;
    return {
      sellerId,
      items,
      subtotal: sellerSubtotal,
      discount: sellerDiscount,
      shipping: sellerShipPaise,
      tax,
      total: sellerSubtotal - sellerDiscount + sellerShipPaise,
      commission,
      earning,
      // Blended effective rate when a seller's basket spans categories.
      rateBp: basis > 0 ? Math.round((commission * 10000) / basis) : (items[0]?.rateBp ?? env.defaultCommissionBp),
    };
  });

  const id = newId('ord_');
  const number = orderNumber();
  const now = new Date();
  const isCod = requestedMethod === 'cod';
  const orderHasSourced = lines.some(
    (line) => line.has_sourcing === 1 || (line.fulfilment_method ?? '').toUpperCase() === 'EXTERNAL_SUPPLIER',
  );
  const adminDispatchStatus: AdminDispatchStatus = isCod || orderHasSourced ? 'pending_admin_review' : 'not_required';
  const expires = isCod ? null : new Date(now.getTime() + env.reservationMinutes * 60_000).toISOString();
  const provider = isCod ? 'cod' : env.razorpay.configured ? 'razorpay' : 'unconfigured';
  const initialOrderStatus = isCod ? 'pending_cod_confirmation' : 'pending_payment';
  const initialPaymentStatus = isCod ? 'pending' : 'created';
  const total = subtotal - discount + shipping + codFeePaise;
  const hasDemoLine = lines.some((l) => l.is_demo === 1);
  const isDemoOrder =
    hasDemoLine ||
    (!isCod &&
      (input.isDemo !== undefined
        ? input.isDemo
        : !env.razorpay.configured && (env.simulatedCheckoutEnabled || env.allowDevPayments)))
      ? 1
      : 0;

  tx(db, () => {
    for (const item of built) {
      const reserved = execute(
        db,
        `UPDATE inventory SET reserved_quantity = reserved_quantity + ?, updated_at = ?
          WHERE product_id = ? AND quantity - reserved_quantity >= ?`,
        item.line.quantity,
        now.toISOString(),
        item.line.product_id,
        item.line.quantity,
      );
      if (Number(reserved.changes) !== 1) {
        throw conflict(`${item.line.name} just sold out. Please review your bag.`, 'insufficient_stock');
      }
      execute(
        db,
        `INSERT INTO inventory_movements (id, product_id, change, reason, reference, note)
         VALUES (?, ?, ?, 'reservation', ?, ?)`,
        newId('mov_'),
        item.line.product_id,
        item.line.quantity,
        number,
        'Reserved at checkout',
      );
    }

    execute(
      db,
      `INSERT INTO orders (id, order_number, user_id, email, status, payment_method, subtotal_paise, discount_paise,
                           shipping_paise, cod_fee_paise, tax_paise, total_paise, coupon_code, shipping_address,
                           customer_note, reservation_expires_at, idempotency_key, placed_at, admin_dispatch_status, is_demo)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      id,
      number,
      input.userId,
      input.email,
      initialOrderStatus,
      requestedMethod,
      subtotal,
      discount,
      shipping,
      codFeePaise,
      built.reduce((sum, item) => sum + item.tax, 0),
      total,
      couponCode,
      JSON.stringify(input.address),
      input.customerNote ?? null,
      expires,
      input.idempotencyKey,
      now.toISOString(),
      adminDispatchStatus,
      isDemoOrder,
    );

    for (const summary of sellerSummaries) {
      const sellerOrderId = newId('sor_');
      execute(
        db,
        `INSERT INTO seller_orders (id, order_id, seller_id, reference, status, subtotal_paise, discount_paise,
                                    shipping_paise, tax_paise, total_paise, commission_rate_bp, commission_paise,
                                    seller_earning_paise)
         VALUES (?, ?, ?, ?, 'pending', ?, ?, ?, ?, ?, ?, ?, ?)`,
        sellerOrderId,
        id,
        summary.sellerId,
        sellerOrderReference(),
        summary.subtotal,
        summary.discount,
        summary.shipping,
        summary.tax,
        summary.total,
        summary.rateBp,
        summary.commission,
        summary.earning,
      );
      for (const item of summary.items) {
        const productShip = queryOne<{
          seller_id: string;
          fulfilment_method: string | null;
          pickup_location_id: string | null;
          weight_g: number | null;
          package_length_cm: number | null;
          package_breadth_cm: number | null;
          package_height_cm: number | null;
          handling_days: number | null;
          shipping_config_json: string | null;
          dimensions: string | null;
        }>(
          db,
          `SELECT seller_id, fulfilment_method, pickup_location_id, weight_g,
                  package_length_cm, package_breadth_cm, package_height_cm,
                  handling_days, shipping_config_json, dimensions
             FROM products WHERE id = ?`,
          item.line.product_id,
        );
        const lineIsSourced =
          item.line.has_sourcing === 1 || (productShip?.fulfilment_method ?? '').toUpperCase() === 'EXTERNAL_SUPPLIER';
        const snap = snapshotOrderItemShipping(
          db,
          productShip ?? { seller_id: item.line.seller_id },
          input.address,
          item.line.name,
          { isSourced: lineIsSourced },
        );

        execute(
          db,
          `INSERT INTO order_items (id, order_id, seller_order_id, product_id, seller_id, name, sku, image_url,
                                    unit_price_paise, original_unit_price_paise, quantity, line_subtotal_paise,
                                    discount_paise, tax_rate_bp, tax_paise, commission_rate_bp, commission_paise,
                                    seller_earning_paise, fulfilment_method, pickup_location_id, package_weight_g,
                                    package_length_cm, package_breadth_cm, package_height_cm, shipping_snapshot_json,
                                    variant_id, variant_label, sourcing_cost_snapshot_paise, is_sourced)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
          newId('oit_'),
          id,
          sellerOrderId,
          item.line.product_id,
          item.line.seller_id,
          item.line.name,
          item.line.sku,
          item.line.image_url,
          item.line.unit_price_paise,
          item.line.base_price_paise > item.line.unit_price_paise ? item.line.base_price_paise : null,
          item.line.quantity,
          item.lineSubtotal,
          item.discount,
          item.line.tax_rate_bp,
          item.tax,
          item.rateBp,
          item.commission,
          item.earning,
          snap.fulfilmentMethod,
          snap.pickupLocationId,
          snap.weightG,
          snap.lengthCm,
          snap.breadthCm,
          snap.heightCm,
          snap.snapshotJson,
          item.line.variant_id || null,
          item.line.variant_label ?? null,
          item.line.landed_cost_paise ?? null,
          lineIsSourced ? 1 : 0,
        );
      }
    }

    execute(
      db,
      `INSERT INTO payments (id, order_id, provider, amount_paise, status, method)
       VALUES (?, ?, ?, ?, ?, ?)`,
      newId('pay_'),
      id,
      provider,
      total,
      initialPaymentStatus,
      isCod ? 'cash_on_delivery' : null,
    );

    if (couponId) {
      execute(
        db,
        'INSERT INTO coupon_redemptions (id, coupon_id, user_id, order_id, discount_paise) VALUES (?, ?, ?, ?, ?)',
        newId('red_'),
        couponId,
        input.userId,
        id,
        discount,
      );
      execute(db, 'UPDATE coupons SET used_count = used_count + 1 WHERE id = ?', couponId);
    }

    recordOrderEvent(db, {
      orderId: id,
      type: isCod ? 'order.cod_placed' : 'order.placed',
      description: isCod
        ? `Cash on Delivery order placed (COD fee ₹${(codFeePaise / 100).toLocaleString('en-IN')}); awaiting administrator confirmation before dispatch.`
        : `Order placed with ${sellerIds.length} seller${sellerIds.length === 1 ? '' : 's'}; stock reserved for ${env.reservationMinutes} minutes.`,
      metadata: { totalPaise: total, codFeePaise, paymentMethod: requestedMethod, isDemo: isDemoOrder === 1 },
    });

    execute(db, "UPDATE carts SET status = 'converted', updated_at = ? WHERE id = ?", now.toISOString(), input.cartId);

    OutboxService.enqueue(db, {
      aggregateType: 'order',
      aggregateId: id,
      eventType: isCod ? 'order.cod_placed' : 'order.placed',
      payload: {
        orderId: id,
        orderNumber: number,
        userId: input.userId,
        email: input.email,
        totalPaise: total,
        codFeePaise,
        paymentMethod: requestedMethod,
        isDemo: isDemoOrder === 1,
      },
    });
  });

  return { orderId: id, orderNumber: number, totalPaise: total, paymentMethod: requestedMethod, codFeePaise };
}

export interface PaymentInit {
  provider: 'razorpay' | 'cod' | 'unconfigured';
  keyId?: string;
  providerOrderId?: string;
  amountPaise: number;
  orderNumber: string;
  message?: string;
  devPaymentsEnabled: boolean;
}

export async function initializeOrderPayment(db: Db, orderId: string, userId: string): Promise<PaymentInit> {
  const order = queryOne<{ id: string; user_id: string; status: string; total_paise: number; order_number: string; reservation_expires_at: string | null }>(
    db,
    'SELECT id, user_id, status, total_paise, order_number, reservation_expires_at FROM orders WHERE id = ?',
    orderId,
  );
  if (!order || order.user_id !== userId) throw notFound('Order not found.');
  if (order.status !== 'pending_payment') throw conflict('This order is not awaiting payment.');
  if (order.reservation_expires_at && order.reservation_expires_at < new Date().toISOString()) {
    releaseExpiredOrders(db);
    throw conflict('Your checkout window expired and stock was released. Please place the order again.', 'reservation_expired');
  }
  if (!env.razorpay.configured) {
    return {
      provider: 'unconfigured',
      amountPaise: order.total_paise,
      orderNumber: order.order_number,
      message:
        'Online payment is not configured on this deployment. The order is saved with stock reserved, but it is not paid.',
      devPaymentsEnabled: env.allowDevPayments || env.simulatedCheckoutEnabled,
    };
  }

  const payment = queryOne<{ id: string; provider_order_id: string | null; status: string }>(
    db,
    "SELECT id, provider_order_id, status FROM payments WHERE order_id = ? AND status IN ('created','pending','failed') ORDER BY created_at DESC LIMIT 1",
    orderId,
  );
  if (payment?.provider_order_id) {
    if (payment.status === 'failed') {
      execute(db, "UPDATE payments SET status = 'pending', failure_reason = NULL WHERE id = ?", payment.id);
    }
    return {
      provider: 'razorpay',
      keyId: env.razorpay.keyId,
      providerOrderId: payment.provider_order_id,
      amountPaise: order.total_paise,
      orderNumber: order.order_number,
      devPaymentsEnabled: env.allowDevPayments || env.simulatedCheckoutEnabled,
    };
  }

  const { createRazorpayOrder } = await import('./payments.js');
  const rzp = await createRazorpayOrder(order.total_paise, order.order_number, { order_id: orderId });
  execute(
    db,
    'UPDATE payments SET provider_order_id = ?, status = ?, provider = ?, failure_reason = NULL WHERE id = ?',
    rzp.id,
    'pending',
    'razorpay',
    payment?.id ?? '',
  );
  if (!payment) {
    execute(
      db,
      `INSERT INTO payments (id, order_id, provider, provider_order_id, amount_paise, status)
       VALUES (?, ?, 'razorpay', ?, ?, 'pending')`,
      newId('pay_'),
      orderId,
      rzp.id,
      order.total_paise,
    );
  }
  return {
    provider: 'razorpay',
    keyId: env.razorpay.keyId,
    providerOrderId: rzp.id,
    amountPaise: order.total_paise,
    orderNumber: order.order_number,
    devPaymentsEnabled: env.allowDevPayments || env.simulatedCheckoutEnabled,
  };
}

interface PaidParams {
  orderId: string;
  provider: string;
  providerEventId: string;
  providerPaymentId: string;
  amountPaise: number;
  method?: string;
  providerOrderId?: string;
  summary?: Record<string, unknown>;
}

export function markOrderPaid(db: Db, params: PaidParams): { alreadyProcessed: boolean; status: string } {
  return tx(db, () => {
    const eventInsert = execute(
      db,
      `INSERT OR IGNORE INTO payment_events (id, provider, provider_event_id, order_id, type, summary)
       VALUES (?, ?, ?, ?, 'payment.captured', ?)`,
      newId('pev_'),
      params.provider,
      params.providerEventId,
      params.orderId,
      JSON.stringify(params.summary ?? {}).slice(0, 2000),
    );
    if (Number(eventInsert.changes) === 0) {
      return { alreadyProcessed: true, status: 'paid' };
    }

    const order = queryOne<{
      id: string;
      status: string;
      total_paise: number;
      paid_at: string | null;
      reservation_expires_at: string | null;
    }>(db, 'SELECT id, status, total_paise, paid_at, reservation_expires_at FROM orders WHERE id = ?', params.orderId);
    if (!order) throw notFound('Order not found.');

    if (order.total_paise !== params.amountPaise) {
      audit(db, null, 'payment.amount_mismatch', 'order', order.id, null, {
        expected: order.total_paise,
        received: params.amountPaise,
        provider: params.provider,
      });
      recordOrderEvent(db, {
        orderId: order.id,
        type: 'payment.amount_mismatch',
        description: `Amount mismatch flagged: expected ${order.total_paise} paise, received ${params.amountPaise} paise.`,
      });
      throw new AppError(
        409,
        'payment_amount_mismatch',
        'The captured amount does not match the order. Payment recorded for manual reconciliation.',
      );
    }

    if (!['pending_payment', 'expired'].includes(order.status)) {
      return { alreadyProcessed: true, status: order.status };
    }

    // A late capture after reservation release: re-reserve if possible, otherwise
    // keep the payment recorded, release any partial reservations, and raise a
    // refund for manual/admin handling.
    let stockIssue = false;
    if (order.status === 'expired') {
      const items = queryAll<{ product_id: string; name: string; quantity: number }>(
        db,
        'SELECT product_id, name, quantity FROM order_items WHERE order_id = ?',
        order.id,
      );
      const newlyReserved: { product_id: string; quantity: number }[] = [];
      for (const item of items) {
        const reserved = execute(
          db,
          `UPDATE inventory SET reserved_quantity = reserved_quantity + ?, updated_at = ?
            WHERE product_id = ? AND quantity - reserved_quantity >= ?`,
          item.quantity,
          new Date().toISOString(),
          item.product_id,
          item.quantity,
        );
        if (Number(reserved.changes) !== 1) {
          stockIssue = true;
          break;
        }
        newlyReserved.push(item);
      }
      if (stockIssue) {
        for (const item of newlyReserved) {
          execute(
            db,
            'UPDATE inventory SET reserved_quantity = MAX(0, reserved_quantity - ?) WHERE product_id = ?',
            item.quantity,
            item.product_id,
          );
        }
        const paymentRow = queryOne<{ id: string }>(
          db,
          'SELECT id FROM payments WHERE order_id = ? ORDER BY created_at DESC LIMIT 1',
          order.id,
        );
        execute(
          db,
          `INSERT OR IGNORE INTO refunds (id, order_id, payment_id, amount_paise, reason, status, requested_by, dedupe_key)
           VALUES (?, ?, ?, ?, ?, 'requested', 'system', ?)`,
          newId('ref_'),
          order.id,
          paymentRow?.id ?? null,
          order.total_paise,
          'Late payment captured after stock reservation expired. Requires review.',
          `refund:late:${order.id}`,
        );
        audit(db, null, 'payment.late_capture', 'order', order.id, null, {
          stockIssue: true,
          amount: order.total_paise,
        });
      }
    }

    const payment = queryOne<{ id: string }>(
      db,
      'SELECT id FROM payments WHERE order_id = ? ORDER BY created_at DESC LIMIT 1',
      order.id,
    );
    if (payment) {
      execute(
        db,
        `UPDATE payments SET status = 'paid', provider = ?, provider_payment_id = COALESCE(?, provider_payment_id),
                method = ?, verified_at = ?, failure_reason = NULL, provider_order_id = COALESCE(?, provider_order_id)
          WHERE id = ?`,
        params.provider,
        params.providerPaymentId,
        params.method ?? null,
        new Date().toISOString(),
        params.providerOrderId ?? null,
        payment.id,
      );
    }

    const isDev = params.provider === 'dev-simulation';
    const hasDemoItem = !isDev
      ? Boolean(
          queryOne<{ found: number }>(
            db,
            'SELECT 1 AS found FROM order_items oi JOIN products p ON p.id = oi.product_id WHERE oi.order_id = ? AND p.is_demo = 1 LIMIT 1',
            order.id,
          ),
        )
      : true;
    const nowPaid = new Date().toISOString();
    execute(
      db,
      "UPDATE orders SET status = 'paid', paid_at = ?, confirmed_at = COALESCE(confirmed_at, ?), is_demo = ? WHERE id = ?",
      nowPaid,
      nowPaid,
      isDev || hasDemoItem ? 1 : 0,
      order.id,
    );

    recordOrderEvent(db, {
      orderId: order.id,
      type: 'payment.captured',
      description: isDev
        ? 'Simulated development payment recorded. No money moved; this is a demo order.'
        : `Payment verified with ${params.provider}.`,
      metadata: { provider: params.provider, amountPaise: params.amountPaise, demo: isDev },
    });

    const dispatchBy = new Date(Date.now() + 2 * 86400_000).toISOString();
    recordSellerLedgerEntriesForOrder(db, order.id, dispatchBy);

    routeOrderFulfilmentsOnConfirmation(db, order.id);

    OutboxService.enqueue(db, {
      aggregateType: 'order',
      aggregateId: order.id,
      eventType: 'order.paid',
      payload: {
        orderId: order.id,
        amountPaise: params.amountPaise,
        provider: params.provider,
      },
    });

    audit(db, null, 'payment.captured', 'order', order.id, null, {
      provider: params.provider,
      paymentId: params.providerPaymentId,
      amount: params.amountPaise,
      stockIssue,
    });
    return { alreadyProcessed: false, status: 'paid' };
  });
}

function recordSellerLedgerEntriesForOrder(db: Db, orderId: string, dispatchBy: string): void {
  const nowIso = new Date().toISOString();
  const sellerOrders = queryAll<{
    id: string;
    seller_id: string;
    subtotal_paise: number;
    discount_paise: number;
    commission_rate_bp: number;
    commission_paise: number;
    seller_earning_paise: number;
  }>(db, 'SELECT * FROM seller_orders WHERE order_id = ?', orderId);

  for (const so of sellerOrders) {
    const basis = so.subtotal_paise - so.discount_paise;
    execute(
      db,
      `INSERT OR IGNORE INTO commission_entries (id, seller_order_id, seller_id, basis_paise, rate_bp, amount_paise)
       VALUES (?, ?, ?, ?, ?, ?)`,
      newId('cme_'),
      so.id,
      so.seller_id,
      basis,
      so.commission_rate_bp,
      so.commission_paise,
    );
    execute(
      db,
      `INSERT OR IGNORE INTO seller_ledger_entries
         (id, seller_id, order_id, seller_order_id, type, amount_paise, status, reference, note, created_at)
       VALUES (?, ?, ?, ?, 'sale', ?, 'pending', ?, ?, ?)`,
      newId('led_'),
      so.seller_id,
      orderId,
      so.id,
      basis,
      `sale:${so.id}`,
      'Product value after discount, before commission',
      nowIso,
    );
    execute(
      db,
      `INSERT OR IGNORE INTO seller_ledger_entries
         (id, seller_id, order_id, seller_order_id, type, amount_paise, status, reference, note, created_at)
       VALUES (?, ?, ?, ?, 'commission', ?, 'pending', ?, ?, ?)`,
      newId('led_'),
      so.seller_id,
      orderId,
      so.id,
      -so.commission_paise,
      `commission:${so.id}`,
      `Marketplace commission at ${(so.commission_rate_bp / 100).toFixed(2)}%`,
      nowIso,
    );
    execute(db, 'UPDATE seller_orders SET dispatch_by = ?, updated_at = ? WHERE id = ?', dispatchBy, nowIso, so.id);
  }
}

interface DispatchPickupLocationRow {
  id: string;
  seller_id: string;
  nickname: string;
  shiprocket_location_name: string;
  shiprocket_pickup_id: string | null;
  contact_name: string;
  phone: string;
  email: string | null;
  line1: string;
  line2: string | null;
  city: string;
  state: string;
  pincode: string;
  country: string;
  is_verified: number;
  is_approved: number;
  is_active: number;
}

function resolveDispatchPickupForSeller(
  db: Db,
  sellerId: string,
  preferredPickupId?: string | null,
  itemPickupId?: string | null,
): DispatchPickupLocationRow {
  if (preferredPickupId) {
    const explicit = queryOne<DispatchPickupLocationRow>(
      db,
      `SELECT * FROM seller_pickup_locations
        WHERE id = ? AND seller_id = ? AND is_active = 1 AND is_verified = 1 AND is_approved = 1`,
      preferredPickupId,
      sellerId,
    );
    if (!explicit) {
      throw badRequest(
        'Selected Shiprocket pickup location is missing, unverified, or not approved for this seller.',
        { pickupLocationId: 'Select a verified and approved Shiprocket pickup location.' },
      );
    }
    return explicit;
  }

  if (itemPickupId) {
    const fromItem = queryOne<DispatchPickupLocationRow>(
      db,
      `SELECT * FROM seller_pickup_locations
        WHERE id = ? AND seller_id = ? AND is_active = 1 AND is_verified = 1 AND is_approved = 1`,
      itemPickupId,
      sellerId,
    );
    if (fromItem) return fromItem;
  }

  const verifiedDefault = queryOne<DispatchPickupLocationRow>(
    db,
    `SELECT * FROM seller_pickup_locations
      WHERE seller_id = ? AND is_active = 1 AND is_verified = 1 AND is_approved = 1
      ORDER BY is_default DESC, created_at ASC LIMIT 1`,
    sellerId,
  );
  if (!verifiedDefault) {
    throw badRequest(
      'Seller does not have a verified and approved Shiprocket pickup address yet. Verify it in Shipping Management first, or confirm with Own Delivery instead.',
      { pickupLocationId: 'No verified Shiprocket pickup location configured for this seller.' },
    );
  }
  return verifiedDefault;
}

export function confirmAdminOrderDispatch(
  db: Db,
  params: {
    orderNumber: string;
    dispatchMethod: 'SHIPROCKET' | 'OWN_DELIVERY';
    pickupLocationId?: string;
    actor: SessionUser;
    note?: string;
  },
): {
  orderId: string;
  orderNumber: string;
  alreadyConfirmed: boolean;
  dispatchMethod: 'SHIPROCKET' | 'OWN_DELIVERY';
} {
  const preOrder = queryOne<{
    id: string;
    order_number: string;
    status: string;
    payment_method: string;
    confirmed_at: string | null;
    admin_dispatch_status: string | null;
    total_paise: number;
  }>(
    db,
    `SELECT id, order_number, status, payment_method, confirmed_at, admin_dispatch_status, total_paise
       FROM orders WHERE order_number = ?`,
    params.orderNumber,
  );
  if (!preOrder) throw notFound('Order not found.');
  if (['cancelled', 'refunded', 'expired'].includes(preOrder.status)) {
    throw conflict(`Order ${preOrder.order_number} is already ${preOrder.status}.`);
  }
  if (preOrder.status === 'pending_payment') {
    throw conflict('Online payment has not been completed for this order yet.');
  }

  const heldRows = queryAll<{ id: string }>(
    db,
    "SELECT id FROM order_fulfilments WHERE order_id = ? AND status = 'awaiting_admin_dispatch'",
    preOrder.id,
  );
  const needsConfirmation =
    preOrder.status === 'pending_cod_confirmation' ||
    preOrder.admin_dispatch_status === 'pending_admin_review' ||
    heldRows.length > 0;

  if (!needsConfirmation) {
    const existingTarget: 'SHIPROCKET' | 'OWN_DELIVERY' =
      preOrder.admin_dispatch_status === 'confirmed_own_delivery' ? 'OWN_DELIVERY' : 'SHIPROCKET';
    if (preOrder.admin_dispatch_status && existingTarget !== params.dispatchMethod) {
      throw conflict(`Order dispatch was already confirmed via ${existingTarget}.`);
    }
    return {
      orderId: preOrder.id,
      orderNumber: preOrder.order_number,
      alreadyConfirmed: true,
      dispatchMethod: params.dispatchMethod,
    };
  }

  // Validate pickup address up-front BEFORE mutating COD status or fulfilments.
  const sellerPickups = new Map<string, DispatchPickupLocationRow>();
  if (params.dispatchMethod === 'SHIPROCKET') {
    const sellerIds = queryAll<{ seller_id: string }>(
      db,
      'SELECT DISTINCT seller_id FROM seller_orders WHERE order_id = ?',
      preOrder.id,
    );
    for (const row of sellerIds) {
      const existingItemPickup = queryOne<{ pickup_location_id: string | null }>(
        db,
        `SELECT pickup_location_id FROM order_items
          WHERE order_id = ? AND seller_id = ? AND pickup_location_id IS NOT NULL LIMIT 1`,
        preOrder.id,
        row.seller_id,
      )?.pickup_location_id;
      sellerPickups.set(
        row.seller_id,
        resolveDispatchPickupForSeller(db, row.seller_id, params.pickupLocationId, existingItemPickup),
      );
    }
  }

  return tx(db, () => {
    const order = queryOne<{
      id: string;
      order_number: string;
      status: string;
      payment_method: string;
      confirmed_at: string | null;
      admin_dispatch_status: string | null;
      total_paise: number;
    }>(
      db,
      `SELECT id, order_number, status, payment_method, confirmed_at, admin_dispatch_status, total_paise
         FROM orders WHERE id = ?`,
      preOrder.id,
    )!;
    const nowIso = new Date().toISOString();
    const isCodConfirmation = order.status === 'pending_cod_confirmation';
    const nextAdminDispatchStatus: AdminDispatchStatus =
      params.dispatchMethod === 'SHIPROCKET' ? 'confirmed_shiprocket' : 'confirmed_own_delivery';

    if (isCodConfirmation) {
      const claimed = execute(
        db,
        `UPDATE orders
            SET status = 'confirmed',
                confirmed_at = COALESCE(confirmed_at, ?),
                admin_dispatch_status = ?
          WHERE id = ? AND status = 'pending_cod_confirmation'`,
        nowIso,
        nextAdminDispatchStatus,
        order.id,
      );
      if (Number(claimed.changes) !== 1) {
        throw conflict('Order state changed before confirmation completed.');
      }
      const dispatchBy = new Date(Date.now() + 2 * 86400_000).toISOString();
      recordSellerLedgerEntriesForOrder(db, order.id, dispatchBy);
    } else {
      execute(
        db,
        `UPDATE orders
            SET confirmed_at = COALESCE(confirmed_at, ?),
                admin_dispatch_status = ?
          WHERE id = ?`,
        nowIso,
        nextAdminDispatchStatus,
        order.id,
      );
    }

    // Rewrite order_items snapshots to reflect the Admin's chosen dispatch mode.
    const items = queryAll<{
      id: string;
      seller_id: string;
      shipping_snapshot_json: string | null;
      fulfilment_id: string | null;
    }>(db, 'SELECT id, seller_id, shipping_snapshot_json, fulfilment_id FROM order_items WHERE order_id = ?', order.id);

    const heldIds = new Set(
      queryAll<{ id: string }>(
        db,
        "SELECT id FROM order_fulfilments WHERE order_id = ? AND status = 'awaiting_admin_dispatch'",
        order.id,
      ).map((r) => r.id),
    );

    for (const item of items) {
      // Only rewrite items that are unrouted or inside an awaiting_admin_dispatch placeholder.
      if (item.fulfilment_id && !heldIds.has(item.fulfilment_id)) continue;
      const snap = safeJsonParse<Record<string, unknown>>(item.shipping_snapshot_json, {});
      if (params.dispatchMethod === 'SHIPROCKET') {
        const pickup = sellerPickups.get(item.seller_id)!;
        const nextSnap = {
          ...snap,
          fulfilmentMethod: 'SHIPROCKET',
          pickupLocationId: pickup.id,
          pickupLocation: buildPickupSnapshot(pickup),
          adminDispatchOverride: 'SHIPROCKET',
        };
        execute(
          db,
          `UPDATE order_items
              SET fulfilment_method = 'SHIPROCKET',
                  pickup_location_id = ?,
                  shipping_snapshot_json = ?,
                  fulfilment_id = NULL
            WHERE id = ?`,
          pickup.id,
          JSON.stringify(nextSnap),
          item.id,
        );
      } else {
        const nextSnap = {
          ...snap,
          fulfilmentMethod: 'OWN_DELIVERY',
          pickupLocationId: null,
          pickupLocation: null,
          adminDispatchOverride: 'OWN_DELIVERY',
        };
        execute(
          db,
          `UPDATE order_items
              SET fulfilment_method = 'OWN_DELIVERY',
                  pickup_location_id = NULL,
                  shipping_snapshot_json = ?,
                  fulfilment_id = NULL
            WHERE id = ?`,
          JSON.stringify(nextSnap),
          item.id,
        );
      }
    }

    if (heldIds.size > 0) {
      execute(db, "DELETE FROM order_fulfilments WHERE order_id = ? AND status = 'awaiting_admin_dispatch'", order.id);
    }

    routeOrderFulfilmentsOnConfirmation(db, order.id, { forceRoute: true });

    if (params.dispatchMethod === 'OWN_DELIVERY') {
      markOwnDeliveryShippingConfirmedByAdmin(db, order.id, params.actor, params.note);
    }

    const description =
      params.note?.trim() ||
      (params.dispatchMethod === 'SHIPROCKET'
        ? `Administrator confirmed ${order.payment_method === 'cod' ? 'COD ' : ''}order and routed dispatch to Shiprocket.`
        : `Administrator confirmed ${order.payment_method === 'cod' ? 'COD ' : ''}order via Own Delivery — Shipping Confirmed (Shiprocket bypassed).`);

    recordOrderEvent(db, {
      orderId: order.id,
      type: isCodConfirmation ? 'order.cod_confirmed' : 'order.dispatch_confirmed',
      description,
      actor: params.actor,
      metadata: {
        totalPaise: order.total_paise,
        dispatchMethod: params.dispatchMethod,
        paymentMethod: order.payment_method,
      },
    });

    OutboxService.enqueue(db, {
      aggregateType: 'order',
      aggregateId: order.id,
      eventType: isCodConfirmation ? 'order.cod_confirmed' : 'order.dispatch_confirmed',
      payload: {
        orderId: order.id,
        orderNumber: order.order_number,
        actorId: params.actor.id,
        dispatchMethod: params.dispatchMethod,
      },
    });

    audit(
      db,
      params.actor,
      isCodConfirmation ? 'order.cod_confirmed' : 'order.dispatch_confirmed',
      'order',
      order.id,
      { status: order.status, adminDispatchStatus: order.admin_dispatch_status },
      {
        status: isCodConfirmation ? 'confirmed' : order.status,
        adminDispatchStatus: nextAdminDispatchStatus,
        dispatchMethod: params.dispatchMethod,
        note: params.note?.trim() || null,
      },
    );

    return {
      orderId: order.id,
      orderNumber: order.order_number,
      alreadyConfirmed: false,
      dispatchMethod: params.dispatchMethod,
    };
  });
}

export function confirmCodOrderAndRoute(
  db: Db,
  params: {
    orderNumber: string;
    actor: SessionUser;
    note?: string;
    dispatchMethod?: 'SHIPROCKET' | 'OWN_DELIVERY';
    pickupLocationId?: string;
  },
): { orderId: string; orderNumber: string; alreadyConfirmed: boolean; dispatchMethod: 'SHIPROCKET' | 'OWN_DELIVERY' } {
  let resolvedMethod = params.dispatchMethod;
  if (!resolvedMethod) {
    const order = queryOne<{ id: string }>(db, 'SELECT id FROM orders WHERE order_number = ?', params.orderNumber);
    if (!order) throw notFound('Order not found.');
    const items = queryAll<{ fulfilment_method: string | null }>(
      db,
      'SELECT fulfilment_method FROM order_items WHERE order_id = ?',
      order.id,
    );
    const hasShiprocketItem = items.some((i) => (i.fulfilment_method ?? 'SHIPROCKET').toUpperCase() === 'SHIPROCKET');
    resolvedMethod = hasShiprocketItem ? 'SHIPROCKET' : 'OWN_DELIVERY';
  }
  return confirmAdminOrderDispatch(db, {
    orderNumber: params.orderNumber,
    dispatchMethod: resolvedMethod,
    pickupLocationId: params.pickupLocationId,
    actor: params.actor,
    note: params.note,
  });
}

export async function notifyAdminDispatchConfirmedAndSync(
  db: Db,
  orderId: string,
  dispatchMethod: 'SHIPROCKET' | 'OWN_DELIVERY' = 'SHIPROCKET',
): Promise<Awaited<ReturnType<typeof processOrderFulfilments>>> {
  const { notify } = await import('./email.js');
  const order = queryOne<{
    order_number: string;
    total_paise: number;
    cod_fee_paise: number;
    payment_method: string;
    email: string;
    user_id: string;
  }>(
    db,
    'SELECT order_number, total_paise, cod_fee_paise, payment_method, email, user_id FROM orders WHERE id = ?',
    orderId,
  );
  if (order) {
    const isCod = order.payment_method === 'cod';
    const isOwnDelivery = dispatchMethod === 'OWN_DELIVERY';
    await notify(db, {
      userId: order.user_id,
      email: order.email,
      type: isCod ? 'cod_order_confirmed' : 'order_dispatch_confirmed',
      subject: isOwnDelivery
        ? `Order ${order.order_number} shipping confirmed (Own Delivery)`
        : `${isCod ? 'COD order' : 'Order'} ${order.order_number} confirmed for dispatch`,
      body: isCod
        ? `<p>Your Cash on Delivery order has been confirmed by our team${isOwnDelivery ? ' and shipping is confirmed via Dear Hills Own Delivery' : ' for dispatch via Shiprocket'}.</p>
        <p><strong>Order:</strong> ${order.order_number}<br/><strong>Payable on delivery:</strong> ₹${(order.total_paise / 100).toLocaleString('en-IN')} (includes ₹${((order.cod_fee_paise ?? 0) / 100).toLocaleString('en-IN')} COD fee)</p>`
        : `<p>Your order has been reviewed by our team and ${isOwnDelivery ? 'shipping is confirmed via Dear Hills Own Delivery' : 'dispatched to Shiprocket'}.</p>
        <p><strong>Order:</strong> ${order.order_number}<br/><strong>Total:</strong> ₹${(order.total_paise / 100).toLocaleString('en-IN')}</p>`,
      dedupeKey: `dispatch-confirmed:${orderId}`,
    });

    const sellers = queryAll<{ email: string; user_id: string; seller_order_id: string; reference: string }>(
      db,
      `SELECT u.email, u.id AS user_id, so.id AS seller_order_id, so.reference
         FROM seller_orders so
         JOIN seller_profiles sp ON sp.id = so.seller_id
         JOIN users u ON u.id = sp.user_id
        WHERE so.order_id = ?`,
      orderId,
    );
    for (const seller of sellers) {
      await notify(db, {
        userId: seller.user_id,
        email: seller.email,
        type: 'seller_new_order',
        subject: `Order ${seller.reference} confirmed (${isOwnDelivery ? 'Own Delivery' : 'Shiprocket'})`,
        body: `<p>An order has been confirmed by the administrator using <strong>${isOwnDelivery ? 'Own Delivery — Shipping Confirmed' : 'Shiprocket'}</strong>.</p>
          <p><strong>Seller order:</strong> ${seller.reference}<br/><strong>Parent order:</strong> ${order.order_number}</p>
          <p>Sign in to your seller dashboard to continue preparation and delivery updates.</p>`,
        dedupeKey: `seller-dispatch-confirmed:${seller.seller_order_id}`,
      });
    }
  }

  return processOrderFulfilments(db, orderId);
}

export async function notifyCodOrderConfirmedAndSync(
  db: Db,
  orderId: string,
  dispatchMethod: 'SHIPROCKET' | 'OWN_DELIVERY' = 'SHIPROCKET',
): Promise<Awaited<ReturnType<typeof processOrderFulfilments>>> {
  return notifyAdminDispatchConfirmedAndSync(db, orderId, dispatchMethod);
}

export function rejectCodOrder(
  db: Db,
  params: { orderNumber: string; actor: SessionUser; reason?: string },
): { orderId: string; orderNumber: string } {
  const cleanReason = params.reason?.trim() || 'Rejected by administrator during COD verification';
  return tx(db, () => {
    const order = queryOne<{ id: string; order_number: string; user_id: string; status: string; payment_method: string }>(
      db,
      'SELECT id, order_number, user_id, status, payment_method FROM orders WHERE order_number = ?',
      params.orderNumber,
    );
    if (!order) throw notFound('Order not found.');
    if (order.payment_method !== 'cod') {
      throw conflict('Only Cash on Delivery orders can be rejected from the COD verification queue.');
    }
    if (order.status !== 'pending_cod_confirmation') {
      throw conflict('This COD order has already been confirmed or cancelled.');
    }

    const nowIso = new Date().toISOString();
    const claimed = execute(
      db,
      "UPDATE orders SET status = 'cancelled', cancelled_at = ? WHERE id = ? AND status = 'pending_cod_confirmation'",
      nowIso,
      order.id,
    );
    if (Number(claimed.changes) !== 1) {
      throw conflict('Order state changed before COD rejection completed.');
    }

    const items = queryAll<{ product_id: string; quantity: number }>(
      db,
      'SELECT product_id, quantity FROM order_items WHERE order_id = ?',
      order.id,
    );
    for (const item of items) {
      execute(
        db,
        'UPDATE inventory SET reserved_quantity = MAX(0, reserved_quantity - ?), updated_at = ? WHERE product_id = ?',
        item.quantity,
        nowIso,
        item.product_id,
      );
      execute(
        db,
        `INSERT INTO inventory_movements (id, product_id, change, reason, reference, note)
         VALUES (?, ?, ?, 'release', ?, 'COD order rejected by admin')`,
        newId('mov_'),
        item.product_id,
        -item.quantity,
        order.order_number,
      );
    }

    execute(db, "UPDATE seller_orders SET status = 'cancelled', updated_at = ? WHERE order_id = ?", nowIso, order.id);
    execute(db, "UPDATE order_items SET status = 'cancelled' WHERE order_id = ?", order.id);
    execute(db, "UPDATE payments SET status = 'cancelled', failure_reason = ? WHERE order_id = ? AND status IN ('created','pending')", cleanReason, order.id);

    const redemption = queryOne<{ coupon_id: string }>(
      db,
      'SELECT coupon_id FROM coupon_redemptions WHERE order_id = ?',
      order.id,
    );
    if (redemption) {
      execute(db, 'DELETE FROM coupon_redemptions WHERE order_id = ?', order.id);
      execute(db, 'UPDATE coupons SET used_count = MAX(0, used_count - 1) WHERE id = ?', redemption.coupon_id);
    }

    recordOrderEvent(db, {
      orderId: order.id,
      type: 'order.cod_rejected',
      description: `Administrator rejected COD order. Reason: ${cleanReason.slice(0, 200)}`,
      actor: params.actor,
    });
    audit(
      db,
      params.actor,
      'order.cod_rejected',
      'order',
      order.id,
      { status: 'pending_cod_confirmation' },
      { status: 'cancelled', reason: cleanReason.slice(0, 200) },
    );

    return { orderId: order.id, orderNumber: order.order_number };
  });
}

export async function markOrderDeliveredByAdmin(
  db: Db,
  params: { orderNumber: string; actor: SessionUser; recipientName?: string; note?: string },
): Promise<{ orderId: string; orderNumber: string; alreadyDelivered: boolean; status: string }> {
  const { notify, escapeHtml } = await import('./email.js');
  const cleanRecipient = params.recipientName?.trim() || null;
  const cleanNote =
    params.note?.trim() ||
    (cleanRecipient
      ? `Marked delivered by administrator (received by ${cleanRecipient}).`
      : 'Marked delivered by administrator.');

  const result = tx(db, () => {
    const order = queryOne<{
      id: string;
      order_number: string;
      user_id: string;
      email: string;
      status: string;
      payment_method: string;
      confirmed_at: string | null;
      admin_dispatch_status: string | null;
      total_paise: number;
    }>(
      db,
      `SELECT id, order_number, user_id, email, status, payment_method, confirmed_at, admin_dispatch_status, total_paise
         FROM orders
        WHERE order_number = ?`,
      params.orderNumber,
    );
    if (!order) throw notFound('Order not found.');
    if (['cancelled', 'refunded', 'expired'].includes(order.status)) {
      throw conflict(`Orders with status '${order.status}' cannot be marked delivered.`);
    }
    if (order.status === 'pending_payment') {
      throw conflict('Prepaid payment has not completed for this order yet.');
    }

    const sellerOrders = queryAll<{
      id: string;
      seller_id: string;
      reference: string;
      status: string;
      shipped_at: string | null;
      delivered_at: string | null;
    }>(
      db,
      'SELECT id, seller_id, reference, status, shipped_at, delivered_at FROM seller_orders WHERE order_id = ?',
      order.id,
    );
    const activeSellerOrders = sellerOrders.filter((s) => s.status !== 'cancelled');
    if (
      order.status === 'fulfilled' &&
      activeSellerOrders.length > 0 &&
      activeSellerOrders.every((s) => s.status === 'delivered')
    ) {
      return {
        orderId: order.id,
        orderNumber: order.order_number,
        alreadyDelivered: true,
        status: order.status,
        userId: order.user_id,
        email: order.email,
      };
    }

    const now = new Date();
    const nowIso = now.toISOString();
    const availableAt = new Date(now.getTime() + 7 * 86400_000).toISOString();
    const wasPendingCod = order.status === 'pending_cod_confirmation';

    if (wasPendingCod || order.admin_dispatch_status === 'pending_admin_review' || !order.confirmed_at) {
      const nextAdminDispatch =
        !order.admin_dispatch_status || order.admin_dispatch_status === 'pending_admin_review'
          ? 'confirmed_own_delivery'
          : order.admin_dispatch_status;
      execute(
        db,
        `UPDATE orders
            SET status = CASE WHEN status = 'pending_cod_confirmation' THEN 'confirmed' ELSE status END,
                confirmed_at = COALESCE(confirmed_at, ?),
                admin_dispatch_status = ?
          WHERE id = ?`,
        nowIso,
        nextAdminDispatch,
        order.id,
      );
      if (wasPendingCod) {
        const dispatchBy = new Date(now.getTime() + 2 * 86400_000).toISOString();
        recordSellerLedgerEntriesForOrder(db, order.id, dispatchBy);
      }
    }

    execute(
      db,
      `UPDATE shipping_sync_outbox
          SET status = 'dead_letter',
              last_error = 'Order manually marked delivered by administrator',
              updated_at = ?
        WHERE order_id = ? AND status IN ('pending', 'failed')`,
      nowIso,
      order.id,
    );

    const fulfilments = queryAll<{
      id: string;
      seller_order_id: string;
      fulfilment_method: string;
      status: string;
      provider: string | null;
      courier_name: string | null;
      awb_code: string | null;
      tracking_url: string | null;
      dispatched_at: string | null;
      delivered_at: string | null;
      own_delivery_evidence_json: string | null;
    }>(
      db,
      `SELECT id, seller_order_id, fulfilment_method, status, provider, courier_name, awb_code, tracking_url, dispatched_at, delivered_at, own_delivery_evidence_json
         FROM order_fulfilments
        WHERE order_id = ? AND status != 'cancelled'`,
      order.id,
    );

    for (const ful of fulfilments) {
      if (ful.status !== 'delivered') {
        consumeInventoryForFulfilmentItems(
          db,
          ful.id,
          order.order_number,
          'delivered',
          cleanNote,
        );
        const existingEvidence = safeJsonParse<Record<string, unknown>>(ful.own_delivery_evidence_json, {});
        const nextEvidence = {
          ...existingEvidence,
          markedDeliveredByAdmin: true,
          recordedAt: nowIso,
          ...(cleanRecipient ? { recipientName: cleanRecipient } : {}),
          ...(params.note?.trim() ? { note: params.note.trim() } : {}),
        };
        const resolvedMethod = ful.status === 'awaiting_admin_dispatch' ? 'OWN_DELIVERY' : ful.fulfilment_method;
        const resolvedProvider =
          ful.status === 'awaiting_admin_dispatch' ? 'own_delivery' : ful.provider ?? 'manual';
        execute(
          db,
          `UPDATE order_fulfilments
              SET fulfilment_method = ?,
                  provider = ?,
                  status = 'delivered',
                  dispatched_at = COALESCE(dispatched_at, ?),
                  delivered_at = COALESCE(delivered_at, ?),
                  admin_review_reason = NULL,
                  own_delivery_evidence_json = ?,
                  updated_at = ?
            WHERE id = ?`,
          resolvedMethod,
          resolvedProvider,
          nowIso,
          nowIso,
          JSON.stringify(nextEvidence),
          nowIso,
          ful.id,
        );
        recordFulfilmentEvent(db, {
          fulfilmentId: ful.id,
          eventId: `admin-deliver:${ful.id}`,
          source: 'admin',
          status: 'delivered',
          description: cleanNote,
          actor: params.actor,
          metadata: {
            ...(cleanRecipient ? { recipientName: cleanRecipient } : {}),
          },
          occurredAt: nowIso,
        });
      } else {
        execute(
          db,
          "UPDATE order_items SET status = 'delivered' WHERE fulfilment_id = ? AND status IN ('ordered', 'shipped')",
          ful.id,
        );
      }
    }

    // Handle any legacy/unlinked order_items without an active fulfilment record
    const remainingItems = queryAll<{ id: string; product_id: string; quantity: number; status: string }>(
      db,
      `SELECT id, product_id, quantity, status
         FROM order_items
        WHERE order_id = ? AND status IN ('ordered', 'shipped')`,
      order.id,
    );
    for (const item of remainingItems) {
      if (item.status === 'ordered') {
        const moved = execute(
          db,
          `UPDATE inventory
              SET quantity = quantity - ?, reserved_quantity = reserved_quantity - ?, updated_at = ?
            WHERE product_id = ? AND quantity >= ? AND reserved_quantity >= ?`,
          item.quantity,
          item.quantity,
          nowIso,
          item.product_id,
          item.quantity,
          item.quantity,
        );
        if (Number(moved.changes) !== 1) {
          throw conflict(
            'Stock could not be settled because reserved inventory changed after checkout.',
            'inventory_mismatch',
          );
        }
        execute(
          db,
          `INSERT INTO inventory_movements (id, product_id, change, reason, reference, note)
           VALUES (?, ?, ?, 'sale', ?, ?)`,
          newId('mov_'),
          item.product_id,
          -item.quantity,
          order.order_number,
          cleanNote,
        );
      }
      execute(db, "UPDATE order_items SET status = 'delivered' WHERE id = ?", item.id);
    }

    for (const so of activeSellerOrders) {
      const existingShipment = queryOne<{ id: string }>(
        db,
        'SELECT id FROM shipments WHERE seller_order_id = ?',
        so.id,
      );
      if (existingShipment) {
        execute(
          db,
          `UPDATE shipments
              SET status = 'delivered',
                  shipped_at = COALESCE(shipped_at, ?),
                  delivered_at = COALESCE(delivered_at, ?)
            WHERE id = ?`,
          so.shipped_at ?? nowIso,
          so.delivered_at ?? nowIso,
          existingShipment.id,
        );
        execute(
          db,
          `INSERT OR IGNORE INTO shipment_events (id, shipment_id, event_id, status, description, occurred_at)
           VALUES (?, ?, ?, 'delivered', ?, ?)`,
          newId('she_'),
          existingShipment.id,
          `admin-deliver:${so.id}`,
          cleanNote,
          nowIso,
        );
      } else {
        const linkedFul = fulfilments.find((f) => f.seller_order_id === so.id) ?? null;
        const provider =
          linkedFul?.fulfilment_method === 'SHIPROCKET'
            ? 'shiprocket'
            : linkedFul?.fulfilment_method === 'EXTERNAL_SUPPLIER'
              ? 'external_supplier'
              : linkedFul?.fulfilment_method === 'OWN_DELIVERY'
                ? 'own_delivery'
                : 'manual';
        const carrier =
          linkedFul?.courier_name ||
          (provider === 'own_delivery'
            ? 'Dear Hills Own Delivery'
            : provider === 'external_supplier'
              ? 'Supplier Direct Delivery'
              : provider === 'shiprocket'
                ? 'Shiprocket Courier'
                : 'Direct Delivery');
        upsertLegacyShipmentForSellerOrder(db, {
          sellerOrderId: so.id,
          fulfilmentId: linkedFul?.id ?? so.id,
          provider,
          carrier,
          trackingNumber: linkedFul?.awb_code || linkedFul?.id || so.reference,
          trackingUrl: linkedFul?.tracking_url ?? null,
          status: 'delivered',
          shippedAt: so.shipped_at ?? nowIso,
          deliveredAt: so.delivered_at ?? nowIso,
          eventDescription: cleanNote,
          eventId: `admin-deliver:${so.id}`,
        });
      }

      if (so.status !== 'delivered') {
        execute(
          db,
          `UPDATE seller_orders
              SET status = 'delivered',
                  shipped_at = COALESCE(shipped_at, ?),
                  delivered_at = COALESCE(delivered_at, ?),
                  updated_at = ?
            WHERE id = ?`,
          so.shipped_at ?? nowIso,
          so.delivered_at ?? nowIso,
          nowIso,
          so.id,
        );
      }

      execute(
        db,
        `UPDATE seller_ledger_entries
            SET status = 'eligible',
                available_at = COALESCE(available_at, ?)
          WHERE seller_order_id = ? AND status = 'pending'`,
        availableAt,
        so.id,
      );

      recordOrderEvent(db, {
        orderId: order.id,
        sellerOrderId: so.id,
        type: 'order.delivered',
        description: cleanNote,
        actor: params.actor,
        metadata: cleanRecipient ? { recipientName: cleanRecipient } : undefined,
      });
    }

    markCodDeliveredIfSettled(db, order.id, nowIso);
    const nextOrderStatus = refreshOrderStatus(db, order.id);

    audit(
      db,
      params.actor,
      'order.marked_delivered',
      'order',
      order.id,
      { status: order.status },
      { status: nextOrderStatus, recipientName: cleanRecipient, note: cleanNote.slice(0, 200) },
    );

    return {
      orderId: order.id,
      orderNumber: order.order_number,
      alreadyDelivered: false,
      status: nextOrderStatus,
      userId: order.user_id,
      email: order.email,
    };
  });

  if (!result.alreadyDelivered) {
    await notify(db, {
      userId: result.userId,
      email: result.email,
      type: 'order_delivered',
      subject: `Order ${result.orderNumber} delivered`,
      body: `<p>Your Dear Hills order <strong>${escapeHtml(result.orderNumber)}</strong> has been marked <strong>Delivered</strong>.</p>
        ${cleanRecipient ? `<p><strong>Received by:</strong> ${escapeHtml(cleanRecipient)}</p>` : ''}
        <p>You can now view your delivered order details and leave a verified review in your Dear Hills account.</p>`,
      dedupeKey: `order-delivered:${result.orderId}`,
    });
  }

  return {
    orderId: result.orderId,
    orderNumber: result.orderNumber,
    alreadyDelivered: result.alreadyDelivered,
    status: result.status,
  };
}

export function markCodDeliveredIfSettled(db: Db, orderId: string, collectedAt = new Date().toISOString()): void {
  const order = queryOne<{ id: string; payment_method: string; paid_at: string | null }>(
    db,
    'SELECT id, payment_method, paid_at FROM orders WHERE id = ?',
    orderId,
  );
  if (!order || order.payment_method !== 'cod' || order.paid_at) return;

  const statuses = queryAll<{ status: string }>(db, 'SELECT status FROM seller_orders WHERE order_id = ?', orderId).map(
    (row) => row.status,
  );
  const allDelivered =
    statuses.length > 0 &&
    statuses.some((s) => s === 'delivered') &&
    statuses.every((s) => ['delivered', 'returned', 'refunded', 'cancelled'].includes(s));
  if (!allDelivered) return;

  execute(
    db,
    `UPDATE payments
        SET status = 'paid', method = 'cod_collected', verified_at = COALESCE(verified_at, ?)
      WHERE order_id = ? AND provider = 'cod' AND status != 'paid'`,
    collectedAt,
    orderId,
  );
  execute(
    db,
    'UPDATE orders SET paid_at = COALESCE(paid_at, ?) WHERE id = ?',
    collectedAt,
    orderId,
  );
  execute(
    db,
    `INSERT OR IGNORE INTO payment_events (id, provider, provider_event_id, order_id, type, summary)
     VALUES (?, 'cod', ?, ?, 'cod.collected', ?)`,
    newId('pev_'),
    `cod-collected:${orderId}`,
    orderId,
    JSON.stringify({ collectedAt }),
  );
}

export async function notifyAdminNewOrder(db: Db, orderId: string): Promise<void> {
  if (!env.email.adminNotificationEmail) return;
  const { escapeHtml, notify } = await import('./email.js');
  const order = queryOne<{
    order_number: string;
    total_paise: number;
    cod_fee_paise: number;
    email: string;
    payment_method: string | null;
    status: string;
    admin_dispatch_status: string | null;
    is_demo: number;
    shipping_address: string;
  }>(
    db,
    `SELECT order_number, total_paise, cod_fee_paise, email, payment_method, status,
            admin_dispatch_status, is_demo, shipping_address
       FROM orders
      WHERE id = ?`,
    orderId,
  );
  if (!order || order.is_demo) return;

  const items = queryAll<{ name: string; quantity: number; line_subtotal_paise: number }>(
    db,
    'SELECT name, quantity, line_subtotal_paise FROM order_items WHERE order_id = ? ORDER BY id ASC',
    orderId,
  );
  const addr = safeJsonParse<Partial<OrderAddress>>(order.shipping_address, {});
  const isCod = order.payment_method === 'cod' || order.status === 'pending_cod_confirmation';
  const paymentLabel = isCod ? 'Cash on Delivery' : 'Online Paid';
  const totalText = `₹${(order.total_paise / 100).toLocaleString('en-IN')}`;
  const itemsHtml = items
    .map(
      (item) =>
        `<li>${item.quantity} × ${escapeHtml(item.name)} — ₹${(item.line_subtotal_paise / 100).toLocaleString('en-IN')}</li>`,
    )
    .join('');
  const locationParts = [addr.city, addr.state, addr.pincode].filter(Boolean).join(', ');
  const dispatchNote =
    order.admin_dispatch_status === 'pending_admin_review' || isCod
      ? 'Action required: Confirm order & dispatch route in Admin Console.'
      : 'Order confirmed and routed for fulfilment.';

  await notify(db, {
    email: env.email.adminNotificationEmail,
    type: 'admin_new_order',
    subject: `[Dear Hills] New ${paymentLabel} Order ${order.order_number} (${totalText})`,
    body: `<p>A customer order has been placed on Dear Hills.</p>
      <p><strong>Order:</strong> ${escapeHtml(order.order_number)}<br/>
      <strong>Payment:</strong> ${escapeHtml(paymentLabel)}<br/>
      <strong>Total:</strong> ${escapeHtml(totalText)}<br/>
      <strong>Customer:</strong> ${escapeHtml(order.email)}<br/>
      ${locationParts ? `<strong>Destination:</strong> ${escapeHtml(locationParts)}<br/>` : ''}
      <strong>Status:</strong> ${escapeHtml(dispatchNote)}</p>
      ${itemsHtml ? `<ul>${itemsHtml}</ul>` : ''}
      <p><a href="${escapeHtml(env.appUrl)}/admin/orders">Open Admin Orders →</a></p>`,
    dedupeKey: `admin-order:${isCod ? 'cod' : 'paid'}:${orderId}`,
  });
}

export async function notifyOrderPaid(db: Db, orderId: string): Promise<void> {
  const { notify } = await import('./email.js');
  const order = queryOne<{
    order_number: string;
    total_paise: number;
    email: string;
    user_id: string;
    admin_dispatch_status: string | null;
  }>(
    db,
    'SELECT order_number, total_paise, email, user_id, admin_dispatch_status FROM orders WHERE id = ?',
    orderId,
  );
  if (!order) return;
  const heldForAdminDispatch =
    order.admin_dispatch_status === 'pending_admin_review' ||
    Boolean(
      queryOne<{ found: number }>(
        db,
        "SELECT 1 AS found FROM order_fulfilments WHERE order_id = ? AND status = 'awaiting_admin_dispatch' LIMIT 1",
        orderId,
      ),
    );
  await notify(db, {
    userId: order.user_id,
    email: order.email,
    type: 'payment_confirmed',
    subject: `Payment received for ${order.order_number}`,
    body: heldForAdminDispatch
      ? `<p>We have received your payment. Our team is reviewing your order before scheduling dispatch.</p>
      <p><strong>Order:</strong> ${order.order_number}<br/><strong>Total:</strong> ₹${(order.total_paise / 100).toLocaleString('en-IN')}</p>`
      : `<p>We have received your payment. Your order is confirmed and the makers have been notified.</p>
      <p><strong>Order:</strong> ${order.order_number}<br/><strong>Total:</strong> ₹${(order.total_paise / 100).toLocaleString('en-IN')}</p>`,
    dedupeKey: `order-paid:${orderId}`,
  });

  if (!heldForAdminDispatch) {
    const sellers = queryAll<{ email: string; user_id: string; seller_order_id: string; reference: string }>(
      db,
      `SELECT u.email, u.id AS user_id, so.id AS seller_order_id, so.reference
         FROM seller_orders so
         JOIN seller_profiles sp ON sp.id = so.seller_id
         JOIN users u ON u.id = sp.user_id
        WHERE so.order_id = ?`,
      orderId,
    );
    for (const seller of sellers) {
      await notify(db, {
        userId: seller.user_id,
        email: seller.email,
        type: 'seller_new_order',
        subject: `New order ${seller.reference} — confirm within 48 hours`,
        body: `<p>A customer order has been paid and is ready for you to confirm.</p>
          <p><strong>Seller order:</strong> ${seller.reference}<br/><strong>Parent order:</strong> ${order.order_number}</p>
          <p>Sign in to your seller dashboard to confirm availability and book dispatch.</p>`,
        dedupeKey: `seller-new-order:${seller.seller_order_id}`,
      });
    }
  }

  await notifyAdminNewOrder(db, orderId);
  await processOrderFulfilments(db, orderId);
}

export function releaseExpiredOrders(db: Db, now = new Date()): number {
  const candidates = queryAll<{ id: string; order_number: string }>(
    db,
    `SELECT id, order_number FROM orders
      WHERE status = 'pending_payment' AND reservation_expires_at IS NOT NULL AND reservation_expires_at < ?`,
    now.toISOString(),
  );
  let count = 0;
  for (const order of candidates) {
    const released = tx(db, () => {
      // Claim the order inside the write transaction first. A concurrent sweep
      // sees changes = 0 and therefore cannot release the same stock twice.
      const claimed = execute(
        db,
        "UPDATE orders SET status = 'expired', cancelled_at = ?, admin_dispatch_status = NULL WHERE id = ? AND status = 'pending_payment'",
        now.toISOString(),
        order.id,
      );
      if (Number(claimed.changes) !== 1) return false;

      const items = queryAll<{ product_id: string; quantity: number }>(
        db,
        'SELECT product_id, quantity FROM order_items WHERE order_id = ?',
        order.id,
      );
      for (const item of items) {
        const releasedRow = execute(
          db,
          `UPDATE inventory SET reserved_quantity = MAX(0, reserved_quantity - ?), updated_at = ?
            WHERE product_id = ?`,
          item.quantity,
          now.toISOString(),
          item.product_id,
        );
        if (Number(releasedRow.changes) !== 1) {
          audit(db, null, 'inventory.release_mismatch', 'product', item.product_id, null, {
            orderId: order.id,
            quantity: item.quantity,
          });
        }
        execute(
          db,
          `INSERT INTO inventory_movements (id, product_id, change, reason, reference, note)
           VALUES (?, ?, ?, 'release', ?, 'Checkout reservation expired')`,
          newId('mov_'),
          item.product_id,
          -item.quantity,
          order.order_number,
        );
      }
      execute(db, "UPDATE payments SET status = 'cancelled' WHERE order_id = ? AND status IN ('created','pending')", order.id);
      execute(
        db,
        "UPDATE seller_orders SET status = 'cancelled', updated_at = ? WHERE order_id = ? AND status = 'pending'",
        now.toISOString(),
        order.id,
      );
      const redemption = queryOne<{ coupon_id: string }>(
        db,
        'SELECT coupon_id FROM coupon_redemptions WHERE order_id = ?',
        order.id,
      );
      if (redemption) {
        execute(db, 'DELETE FROM coupon_redemptions WHERE order_id = ?', order.id);
        execute(db, 'UPDATE coupons SET used_count = MAX(0, used_count - 1) WHERE id = ?', redemption.coupon_id);
      }
      recordOrderEvent(db, {
        orderId: order.id,
        type: 'order.expired',
        description: 'The payment window closed and the stock reservation was released.',
      });
      audit(db, null, 'order.expired', 'order', order.id, { status: 'pending_payment' }, { status: 'expired' });
      return true;
    });
    if (released) count += 1;
  }
  return count;
}

interface OrderRow {
  id: string;
  order_number: string;
  user_id: string;
  email: string;
  status: string;
  payment_method: string;
  subtotal_paise: number;
  discount_paise: number;
  shipping_paise: number;
  cod_fee_paise: number;
  tax_paise: number;
  total_paise: number;
  coupon_code: string | null;
  shipping_address: string;
  placed_at: string;
  confirmed_at: string | null;
  paid_at: string | null;
  reservation_expires_at: string | null;
  admin_dispatch_status: string | null;
  is_demo: number;
}

export function getOrderView(
  db: Db,
  orderId: string,
  options: { includeFinancials?: boolean } = {},
): OrderView {
  const order = queryOne<OrderRow>(db, 'SELECT * FROM orders WHERE id = ?', orderId);
  if (!order) throw notFound('Order not found.');

  const sellers = queryAll<{
    id: string;
    seller_id: string;
    business_name: string;
    reference: string;
    status: string;
    subtotal_paise: number;
    discount_paise: number;
    shipping_paise: number;
    tax_paise: number;
    total_paise: number;
    commission_paise: number;
    seller_earning_paise: number;
    dispatch_by: string | null;
    shipped_at: string | null;
    delivered_at: string | null;
  }>(
    db,
    `SELECT so.*, sp.business_name FROM seller_orders so
       JOIN seller_profiles sp ON sp.id = so.seller_id
      WHERE so.order_id = ? ORDER BY so.created_at`,
    orderId,
  );

  const items = queryAll<{
    id: string;
    seller_order_id: string;
    name: string;
    sku: string;
    image_url: string | null;
    quantity: number;
    unit_price_paise: number;
    original_unit_price_paise: number | null;
    line_subtotal_paise: number;
    status: string;
    fulfilment_method: string | null;
    fulfilment_id: string | null;
    is_sourced: number;
    variant_id: string | null;
    variant_label: string | null;
    source_url?: string | null;
    review_id: string | null;
    seller_name: string;
  }>(
    db,
    `SELECT oi.*, sp.business_name AS seller_name, r.id AS review_id,
            ${options.includeFinancials ? 'ps.source_url AS source_url' : 'NULL AS source_url'}
       FROM order_items oi
       JOIN seller_profiles sp ON sp.id = oi.seller_id
       LEFT JOIN reviews r ON r.order_item_id = oi.id
       ${options.includeFinancials ? 'LEFT JOIN product_sourcing ps ON ps.product_id = oi.product_id' : ''}
      WHERE oi.order_id = ? ORDER BY oi.created_at`,
    orderId,
  );

  const allFulfilments = getFulfilmentsForOrder(db, orderId, {
    includeInternal: options.includeFinancials,
    includeAdminSourceUrls: options.includeFinancials,
  });

  const sellerOrders: SellerOrderView[] = sellers.map((seller) => {
    const shipmentRow = queryOne<{
      id: string;
      carrier: string;
      tracking_number: string;
      tracking_url: string | null;
      status: string;
      shipped_at: string;
      delivered_at: string | null;
    }>(db, 'SELECT * FROM shipments WHERE seller_order_id = ?', seller.id);
    let shipment: ShipmentView | null = null;
    if (shipmentRow) {
      const events = queryAll<{ status: string; description: string | null; occurred_at: string }>(
        db,
        'SELECT status, description, occurred_at FROM shipment_events WHERE shipment_id = ? ORDER BY occurred_at',
        shipmentRow.id,
      );
      shipment = {
        carrier: shipmentRow.carrier,
        trackingNumber: shipmentRow.tracking_number,
        trackingUrl: shipmentRow.tracking_url,
        status: shipmentRow.status,
        shippedAt: shipmentRow.shipped_at,
        deliveredAt: shipmentRow.delivered_at,
        events: events.map((e) => ({ status: e.status, description: e.description, occurredAt: e.occurred_at })),
      };
    }
    const sellerItems: OrderItemSummary[] = items
      .filter((item) => item.seller_order_id === seller.id)
      .map((item) => ({
        id: item.id,
        name: item.name,
        sku: item.sku,
        imageUrl: item.image_url,
        quantity: item.quantity,
        unitPricePaise: item.unit_price_paise,
        originalUnitPricePaise: item.original_unit_price_paise,
        lineSubtotalPaise: item.line_subtotal_paise,
        status: item.status,
        sellerName: item.seller_name,
        sellerOrderId: item.seller_order_id,
        fulfilmentMethod: item.fulfilment_method ?? undefined,
        fulfilmentId: item.fulfilment_id ?? undefined,
        isSourced: Boolean(item.is_sourced),
        variantId: item.variant_id ?? null,
        variantLabel: item.variant_label ?? null,
        ...(options.includeFinancials ? { sourceUrl: item.source_url ?? null } : {}),
        canReview: item.status === 'delivered' && !item.review_id,
        reviewed: Boolean(item.review_id),
      }));
    const sellerFulfilments = allFulfilments.filter((f) => f.sellerOrderId === seller.id);
    return {
      id: seller.id,
      reference: seller.reference,
      status: seller.status,
      sellerName: seller.business_name,
      subtotalPaise: seller.subtotal_paise,
      shippingPaise: seller.shipping_paise,
      discountPaise: seller.discount_paise,
      taxPaise: seller.tax_paise,
      totalPaise: seller.total_paise,
      ...(options.includeFinancials
        ? { commissionPaise: seller.commission_paise, sellerEarningPaise: seller.seller_earning_paise }
        : {}),
      items: sellerItems,
      shipment,
      fulfilments: sellerFulfilments,
      dispatchBy: seller.dispatch_by,
      shippedAt: seller.shipped_at,
      deliveredAt: seller.delivered_at,
    };
  });

  const payment = queryOne<{ provider: string; status: string; provider_payment_id: string | null }>(
    db,
    'SELECT provider, status, provider_payment_id FROM payments WHERE order_id = ? ORDER BY created_at DESC LIMIT 1',
    orderId,
  );

  const timeline = queryAll<{
    type: string;
    description: string;
    actor_role: string | null;
    created_at: string;
  }>(
    db,
    'SELECT type, description, actor_role, created_at FROM order_events WHERE order_id = ? ORDER BY created_at, id',
    orderId,
  ).map((event) => ({
    type: event.type,
    description: event.description,
    actorRole: event.actor_role,
    occurredAt: event.created_at,
  }));

  const cancellable = sellerOrders.some((so) => ['pending', 'confirmed', 'packed'].includes(so.status));
  const returnWindowEnd = Date.now() - 7 * 86400_000;
  const returnable = sellerOrders.some(
    (so) => so.status === 'delivered' && so.deliveredAt && new Date(so.deliveredAt).getTime() > returnWindowEnd,
  );

  return {
    id: order.id,
    orderNumber: order.order_number,
    status: order.status,
    paymentMethod: (order.payment_method as 'razorpay' | 'cod') ?? 'razorpay',
    adminDispatchStatus: (order.admin_dispatch_status as AdminDispatchStatus | null) ?? null,
    email: order.email,
    subtotalPaise: order.subtotal_paise,
    discountPaise: order.discount_paise,
    shippingPaise: order.shipping_paise,
    codFeePaise: order.cod_fee_paise ?? 0,
    taxPaise: order.tax_paise,
    totalPaise: order.total_paise,
    couponCode: order.coupon_code,
    placedAt: order.placed_at,
    confirmedAt: order.confirmed_at ?? order.paid_at,
    paidAt: order.paid_at,
    shippingAddress: safeJsonParse<OrderAddress>(order.shipping_address, {
      fullName: '',
      phone: '',
      line1: '',
      city: '',
      state: '',
      pincode: '',
    }),
    sellerOrders,
    fulfilments: allFulfilments,
    payment: payment ? { provider: payment.provider, status: payment.status, providerPaymentId: payment.provider_payment_id } : null,
    canCancel: ['paid', 'confirmed', 'pending_cod_confirmation'].includes(order.status) && cancellable,
    canRequestReturn: order.status !== 'cancelled' && returnable,
    reservationExpiresAt: order.reservation_expires_at,
    timeline,
    isDemo: order.is_demo === 1,
  };
}

/* ------------------------------------------------------------------ */
/* Fulfilment                                                          */
/* ------------------------------------------------------------------ */

export type SellerAction = 'confirm' | 'pack' | 'ship' | 'deliver' | 'cancel';

export function sellerOrderAction(
  db: Db,
  params: {
    sellerOrderId: string;
    ownerSellerId?: string;
    actor: SessionUser;
    action: SellerAction;
    carrier?: string;
    trackingNumber?: string;
    trackingUrl?: string;
    note?: string;
  },
): void {
  const so = queryOne<{
    id: string;
    order_id: string;
    seller_id: string;
    status: string;
    total_paise: number;
    order_number: string;
    paid_at: string | null;
    confirmed_at: string | null;
    payment_method: string;
    admin_dispatch_status: string | null;
  }>(
    db,
    `SELECT so.*, o.order_number, o.paid_at, o.confirmed_at, o.payment_method, o.admin_dispatch_status FROM seller_orders so
       JOIN orders o ON o.id = so.order_id WHERE so.id = ?`,
    params.sellerOrderId,
  );
  if (!so) throw notFound('Seller order not found.');
  if (params.ownerSellerId && so.seller_id !== params.ownerSellerId) throw notFound('Seller order not found.');
  if (!so.paid_at && !so.confirmed_at) throw conflict('This order has not been paid or confirmed yet.');
  if (so.admin_dispatch_status === 'pending_admin_review' && params.action !== 'cancel') {
    throw conflict('This order is waiting for Administrator dispatch confirmation (Shiprocket vs Own Delivery).');
  }
  if (so.status === 'cancelled') throw conflict('This order is already cancelled.');

  const action = params.action;
  const now = new Date();

  if (action === 'confirm') {
    if (so.status !== 'pending') throw conflict('Only a new order can be confirmed.');
    execute(db, "UPDATE seller_orders SET status = 'confirmed', updated_at = ? WHERE id = ?", now.toISOString(), so.id);
    recordOrderEvent(db, {
      orderId: so.order_id,
      sellerOrderId: so.id,
      type: 'seller_order.confirmed',
      description: 'The maker confirmed the order and started preparing it.',
      actor: params.actor,
    });
  } else if (action === 'pack') {
    if (!['pending', 'confirmed'].includes(so.status)) throw conflict('This order cannot be packed from its current state.');
    execute(db, "UPDATE seller_orders SET status = 'packed', updated_at = ? WHERE id = ?", now.toISOString(), so.id);
    recordOrderEvent(db, {
      orderId: so.order_id,
      sellerOrderId: so.id,
      type: 'seller_order.packed',
      description: 'The order was packed and is ready for handover.',
      actor: params.actor,
    });
  } else if (action === 'ship') {
    if (!['confirmed', 'packed'].includes(so.status)) {
      throw conflict('Confirm the order and prepare it before marking it shipped.');
    }
    const carrier = params.carrier?.trim();
    const tracking = params.trackingNumber?.trim();
    if (!carrier || carrier.length < 2) throw badRequest('Enter the courier or carrier name.', { carrier: 'Required' });
    if (!tracking || tracking.length < 4) throw badRequest('Enter the tracking number.', { trackingNumber: 'Required' });

    tx(db, () => {
      execute(
        db,
        "UPDATE seller_orders SET status = 'shipped', shipped_at = ?, updated_at = ? WHERE id = ?",
        now.toISOString(),
        now.toISOString(),
        so.id,
      );
      const items = queryAll<{ product_id: string; quantity: number }>(
        db,
        'SELECT product_id, quantity FROM order_items WHERE seller_order_id = ?',
        so.id,
      );
      for (const item of items) {
        const moved = execute(
          db,
          `UPDATE inventory SET quantity = quantity - ?, reserved_quantity = reserved_quantity - ?, updated_at = ?
            WHERE product_id = ? AND quantity >= ? AND reserved_quantity >= ?`,
          item.quantity,
          item.quantity,
          now.toISOString(),
          item.product_id,
          item.quantity,
          item.quantity,
        );
        if (Number(moved.changes) !== 1) {
          throw conflict(
            'Stock could not be released for this shipment. Inventory changed after checkout; refresh and contact support before dispatching.',
            'inventory_mismatch',
          );
        }
        execute(
          db,
          `INSERT INTO inventory_movements (id, product_id, change, reason, reference, note)
           VALUES (?, ?, ?, 'sale', ?, 'Dispatched to customer')`,
          newId('mov_'),
          item.product_id,
          -item.quantity,
          so.order_number,
        );
      }
      execute(
        db,
        `INSERT INTO shipments (id, seller_order_id, provider, carrier, tracking_number, tracking_url, status, shipped_at)
         VALUES (?, ?, 'manual', ?, ?, ?, 'shipped', ?)`,
        newId('shp_'),
        so.id,
        carrier,
        tracking,
        params.trackingUrl?.trim() || null,
        now.toISOString(),
      );
      const shipment = queryOne<{ id: string }>(db, 'SELECT id FROM shipments WHERE seller_order_id = ?', so.id);
      execute(
        db,
        `INSERT OR IGNORE INTO shipment_events (id, shipment_id, event_id, status, description, occurred_at)
         VALUES (?, ?, ?, 'shipped', ?, ?)`,
        newId('she_'),
        shipment?.id ?? '',
        `manual-ship:${so.id}`,
        `Handed to ${carrier}`,
        now.toISOString(),
      );
      execute(
        db,
        "UPDATE order_items SET status = 'shipped' WHERE seller_order_id = ? AND status = 'ordered'",
        so.id,
      );
      recordOrderEvent(db, {
        orderId: so.order_id,
        sellerOrderId: so.id,
        type: 'seller_order.shipped',
        description: `Handed to ${carrier} with tracking ${tracking}.`,
        actor: params.actor,
        metadata: { carrier, trackingNumber: tracking },
      });
      audit(db, params.actor, 'seller_order.shipped', 'seller_order', so.id, { status: so.status }, {
        status: 'shipped',
        carrier,
        trackingNumber: tracking,
      });
    });
  } else if (action === 'deliver') {
    if (so.status !== 'shipped') throw conflict('Only a shipped order can be marked delivered.');
    const shipment = queryOne<{ id: string }>(db, 'SELECT id FROM shipments WHERE seller_order_id = ?', so.id);
    if (!shipment) throw conflict('No shipment record exists for this order.');
    tx(db, () => {
      execute(
        db,
        "UPDATE seller_orders SET status = 'delivered', delivered_at = ?, updated_at = ? WHERE id = ?",
        now.toISOString(),
        now.toISOString(),
        so.id,
      );
      execute(
        db,
        "UPDATE shipments SET status = 'delivered', delivered_at = ? WHERE id = ?",
        now.toISOString(),
        shipment.id,
      );
      execute(
        db,
        `INSERT OR IGNORE INTO shipment_events (id, shipment_id, event_id, status, description, occurred_at)
         VALUES (?, ?, ?, 'delivered', 'Delivery recorded via seller portal', ?)`,
        newId('she_'),
        shipment.id,
        `manual-deliver:${so.id}`,
        now.toISOString(),
      );
      execute(db, "UPDATE order_items SET status = 'delivered' WHERE seller_order_id = ? AND status = 'shipped'", so.id);
      const availableAt = new Date(now.getTime() + 7 * 86400_000).toISOString();
      execute(
        db,
        `UPDATE seller_ledger_entries SET status = 'eligible', available_at = ?
          WHERE seller_order_id = ? AND status = 'pending'`,
        availableAt,
        so.id,
      );
      audit(db, params.actor, 'seller_order.delivered', 'seller_order', so.id, { status: 'shipped' }, { status: 'delivered' });
      recordOrderEvent(db, {
        orderId: so.order_id,
        sellerOrderId: so.id,
        type: 'seller_order.delivered',
        description: 'Delivery was recorded. The 7-day return window now applies.',
        actor: params.actor,
      });
    });
  } else if (action === 'cancel') {
    if (!['pending', 'confirmed', 'packed'].includes(so.status)) {
      throw conflict('Shipped or delivered orders must go through the return process.');
    }
    const inTransitFulfilment = queryOne<{ id: string }>(
      db,
      `SELECT id FROM order_fulfilments
        WHERE seller_order_id = ? AND status IN ('picked_up','in_transit','out_for_delivery','delivered')`,
      so.id,
    );
    if (inTransitFulfilment) {
      throw conflict('One or more packages are already in transit or delivered.');
    }
    tx(db, () => {
      const items = queryAll<{ product_id: string; quantity: number; status: string }>(
        db,
        'SELECT product_id, quantity, status FROM order_items WHERE seller_order_id = ?',
        so.id,
      );
      for (const item of items) {
        if (item.status !== 'ordered') continue;
        execute(
          db,
          'UPDATE inventory SET reserved_quantity = MAX(0, reserved_quantity - ?), updated_at = ? WHERE product_id = ?',
          item.quantity,
          now.toISOString(),
          item.product_id,
        );
        execute(
          db,
          `INSERT INTO inventory_movements (id, product_id, change, reason, reference, note)
           VALUES (?, ?, ?, 'release', ?, 'Seller order cancelled')`,
          newId('mov_'),
          item.product_id,
          -item.quantity,
          so.order_number,
        );
      }
      execute(db, "UPDATE seller_orders SET status = 'cancelled', updated_at = ? WHERE id = ?", now.toISOString(), so.id);
      execute(db, "UPDATE order_items SET status = 'cancelled' WHERE seller_order_id = ? AND status != 'cancelled'", so.id);
      execute(
        db,
        "UPDATE order_fulfilments SET status = 'cancelled', cancelled_at = ?, updated_at = ? WHERE seller_order_id = ? AND status != 'cancelled'",
        now.toISOString(),
        now.toISOString(),
        so.id,
      );
      execute(
        db,
        "UPDATE shipping_sync_outbox SET status = 'dead_letter', last_error = 'Seller order cancelled', updated_at = ? WHERE seller_order_id = ? AND status IN ('pending','failed')",
        now.toISOString(),
        so.id,
      );
      execute(
        db,
        `UPDATE seller_ledger_entries SET status = 'reversed'
          WHERE seller_order_id = ? AND status = 'pending'`,
        so.id,
      );
      const existingRefund = queryOne<{ id: string }>(
        db,
        "SELECT id FROM refunds WHERE seller_order_id = ? AND status NOT IN ('rejected','failed')",
        so.id,
      );
      if (!existingRefund) {
        const payment = queryOne<{ id: string }>(
          db,
          "SELECT id FROM payments WHERE order_id = ? AND status = 'paid' ORDER BY created_at DESC LIMIT 1",
          so.order_id,
        );
        if (so.payment_method !== 'cod' || payment) {
          execute(
            db,
            `INSERT OR IGNORE INTO refunds (id, order_id, seller_order_id, payment_id, amount_paise, reason, status, requested_by, dedupe_key)
             VALUES (?, ?, ?, ?, ?, ?, 'requested', ?, ?)`,
            newId('ref_'),
            so.order_id,
            so.id,
            payment?.id ?? null,
            so.total_paise,
            params.note?.trim() || 'Seller order cancelled before dispatch',
            params.actor.id,
            `refund:cancel:${so.id}`,
          );
        }
      }
      recordOrderEvent(db, {
        orderId: so.order_id,
        sellerOrderId: so.id,
        type: 'seller_order.cancelled',
        description: params.note?.trim() || 'The seller cancelled this shipment before dispatch.',
        actor: params.actor,
        metadata: { previousStatus: so.status },
      });
      audit(db, params.actor, 'seller_order.cancelled', 'seller_order', so.id, { status: so.status }, { status: 'cancelled' });
    });
  }

  if (action === 'deliver') {
    markCodDeliveredIfSettled(db, so.order_id, now.toISOString());
  }
  refreshOrderStatus(db, so.order_id);
}

/* ------------------------------------------------------------------ */
/* Refunds                                                             */
/* ------------------------------------------------------------------ */

function applyRefundToLedger(db: Db, refundId: string, orderId: string, sellerOrderId: string | null, amountPaise: number): void {
  if (!sellerOrderId) return;
  const so = queryOne<{
    id: string;
    seller_id: string;
    subtotal_paise: number;
    discount_paise: number;
    total_paise: number;
    commission_paise: number;
    seller_earning_paise: number;
  }>(db, 'SELECT * FROM seller_orders WHERE id = ?', sellerOrderId);
  if (!so || so.total_paise <= 0) return;
  const saleEntry = queryOne<{ status: string }>(
    db,
    "SELECT status FROM seller_ledger_entries WHERE reference = ?",
    `sale:${so.id}`,
  );
  if (saleEntry?.status === 'reversed') return; // cancellation already removed the earning
  const share = Math.min(1, amountPaise / so.total_paise);
  const basis = so.subtotal_paise - so.discount_paise;
  const basisShare = Math.round(basis * share);
  const commissionShare = Math.round(so.commission_paise * share);
  execute(
    db,
    `INSERT OR IGNORE INTO seller_ledger_entries
       (id, seller_id, order_id, seller_order_id, type, amount_paise, status, reference, note, available_at, created_at)
     VALUES (?, ?, ?, ?, 'refund', ?, 'eligible', ?, ?, ?, ?)`,
    newId('led_'),
    so.seller_id,
    orderId,
    so.id,
    -basisShare,
    `refund:${refundId}:value`,
    'Refund deduction against product value',
    new Date().toISOString(),
    new Date().toISOString(),
  );
  execute(
    db,
    `INSERT OR IGNORE INTO seller_ledger_entries
       (id, seller_id, order_id, seller_order_id, type, amount_paise, status, reference, note, available_at, created_at)
     VALUES (?, ?, ?, ?, 'adjustment', ?, 'eligible', ?, ?, ?, ?)`,
    newId('led_'),
    so.seller_id,
    orderId,
    so.id,
    commissionShare,
    `refund:${refundId}:commission`,
    'Proportional commission reversal on refund',
    new Date().toISOString(),
    new Date().toISOString(),
  );
}

export function finalizeRefund(
  db: Db,
  refundId: string,
  providerRefundId: string,
  providerStatus: string,
  actor: SessionUser | null = null,
): void {
  tx(db, () => {
    const refund = queryOne<{
      id: string;
      order_id: string;
      seller_order_id: string | null;
      return_request_id: string | null;
      amount_paise: number;
      status: string;
      requested_by: string;
    }>(db, 'SELECT * FROM refunds WHERE id = ?', refundId);
    if (!refund) throw notFound('Refund not found.');
    if (refund.status === 'completed') return;
    if (refund.status === 'rejected') throw conflict('This refund was rejected.');
    if (!['approved', 'processing', 'failed'].includes(refund.status)) {
      throw conflict('Only an approved or processing refund can be recorded as completed.');
    }
    execute(
      db,
      `UPDATE refunds SET status = 'completed', provider_refund_id = ?, provider_status = ?, completed_at = ?
        WHERE id = ?`,
      providerRefundId,
      providerStatus,
      new Date().toISOString(),
      refundId,
    );
    if (refund.return_request_id) {
      execute(
        db,
        "UPDATE return_requests SET status = 'refunded' WHERE id = ? AND status IN ('approved', 'received')",
        refund.return_request_id,
      );
    }
    applyRefundToLedger(db, refund.id, refund.order_id, refund.seller_order_id, refund.amount_paise);
    if (refund.seller_order_id) {
      const remaining = queryAll<{ amount_paise: number }>(
        db,
        "SELECT amount_paise FROM refunds WHERE seller_order_id = ? AND status = 'completed'",
        refund.seller_order_id,
      ).reduce((sum, row) => sum + row.amount_paise, 0);
      const so = queryOne<{ total_paise: number; status: string }>(
        db,
        'SELECT total_paise, status FROM seller_orders WHERE id = ?',
        refund.seller_order_id,
      );
      if (so && remaining >= so.total_paise) {
        execute(db, "UPDATE seller_orders SET status = 'refunded' WHERE id = ?", refund.seller_order_id);
        execute(db, "UPDATE order_items SET status = 'refunded' WHERE seller_order_id = ?", refund.seller_order_id);
      }
    }
    refreshOrderStatus(db, refund.order_id);
    recordOrderEvent(db, {
      orderId: refund.order_id,
      sellerOrderId: refund.seller_order_id,
      type: 'refund.completed',
      description: `A refund of ₹${(refund.amount_paise / 100).toLocaleString('en-IN')} was recorded with reference ${providerRefundId}.`,
      metadata: { refundId: refund.id, amountPaise: refund.amount_paise, providerStatus },
      actor,
    });
    audit(db, actor, 'refund.completed', 'refund', refund.id, { status: refund.status }, {
      status: 'completed',
      providerRefundId,
      amount: refund.amount_paise,
    });
  });
}

export interface RefundRow {
  id: string;
  order_id: string;
  seller_order_id: string | null;
  payment_id: string | null;
  amount_paise: number;
  reason: string;
  status: string;
  requested_by: string;
  created_at: string;
  order_number?: string;
  seller_name?: string | null;
}

export async function decideRefund(
  db: Db,
  params: {
    refundId: string;
    actor: SessionUser;
    decision: 'approve' | 'reject';
    method?: 'razorpay' | 'manual';
    manualReference?: string;
    note?: string;
  },
): Promise<{ status: string; message: string }> {
  const refund = queryOne<RefundRow & { provider_payment_id: string | null; provider: string | null }>(
    db,
    `SELECT r.*, p.provider_payment_id, p.provider
       FROM refunds r LEFT JOIN payments p ON p.id = r.payment_id
      WHERE r.id = ?`,
    params.refundId,
  );
  if (!refund) throw notFound('Refund not found.');
  if (!['requested', 'failed'].includes(refund.status)) {
    throw conflict(
      refund.status === 'completed'
        ? 'This refund is already completed.'
        : 'This refund has already been reviewed. Use the completion action to record the transfer.',
    );
  }

  const committed = queryOne<{ total: number }>(
    db,
    `SELECT COALESCE(SUM(amount_paise),0) AS total FROM refunds
      WHERE order_id = ? AND id != ? AND status IN ('requested','approved','processing','completed')`,
    refund.order_id,
    refund.id,
  )?.total ?? 0;
  const orderTotal = queryOne<{ total_paise: number }>(
    db,
    'SELECT total_paise FROM orders WHERE id = ?',
    refund.order_id,
  )?.total_paise ?? 0;
  if (refund.amount_paise <= 0 || refund.amount_paise + committed > orderTotal) {
    throw badRequest('The refund amount exceeds the unrefunded balance of this order.', {
      amountPaise: 'Refund cannot exceed the paid order balance.',
    });
  }

  if (params.decision === 'reject') {
    tx(db, () => {
      execute(
        db,
        "UPDATE refunds SET status = 'rejected', decided_by = ?, decided_at = ?, provider_status = ? WHERE id = ?",
        params.actor.id,
        new Date().toISOString(),
        'rejected',
        refund.id,
      );
      audit(db, params.actor, 'refund.rejected', 'refund', refund.id, { status: refund.status }, {
        status: 'rejected',
        note: params.note ?? null,
      });
    });
    return { status: 'rejected', message: 'Refund rejected and recorded.' };
  }

  if (!refund.provider_payment_id || refund.provider !== 'razorpay') {
    if (params.method !== 'manual') {
      throw badRequest(
        'No verified Razorpay payment is attached. Record a manual bank/UPI refund with a reference instead.',
        { method: 'Manual refund required.' },
      );
    }
  }

  if (params.method === 'manual') {
    const reference = params.manualReference?.trim();
    if (!reference || reference.length < 4) {
      throw badRequest('Enter the bank/UPI reference for the manual refund.', {
        manualReference: 'Reference is required.',
      });
    }
    tx(db, () => {
      execute(
        db,
        `UPDATE refunds SET status = 'approved', decided_by = ?, decided_at = ?, provider_status = 'manual-approved'
          WHERE id = ?`,
        params.actor.id,
        new Date().toISOString(),
        refund.id,
      );
      recordOrderEvent(db, {
        orderId: refund.order_id,
        sellerOrderId: refund.seller_order_id,
        type: 'refund.approved',
        description: `A manual bank/UPI refund was approved for ₹${(refund.amount_paise / 100).toLocaleString('en-IN')}. The transfer must still be confirmed.`,
        actor: params.actor,
        metadata: { refundId: refund.id, amountPaise: refund.amount_paise, method: 'manual' },
      });
      audit(db, params.actor, 'refund.manual_approved', 'refund', refund.id, { status: refund.status }, {
        status: 'approved',
        reference,
        note: params.note ?? null,
      });
    });
    return {
      status: 'approved',
      message:
        'Manual refund approved and recorded. No money has moved yet: complete the bank/UPI transfer, then record it with the completion action.',
    };
  }

  if (!refund.provider_payment_id) {
    throw badRequest('This refund has no provider payment to reverse.', { method: 'Manual refund required.' });
  }

  // Claim the refund before calling the provider so a double-click or two
  // concurrent reviewers cannot create two provider refunds.
  const claim = execute(
    db,
    `UPDATE refunds SET status = 'processing', decided_by = ?, decided_at = ?, provider_status = 'submitting'
      WHERE id = ? AND status IN ('requested', 'failed')`,
    params.actor.id,
    new Date().toISOString(),
    refund.id,
  );
  if (Number(claim.changes) !== 1) {
    throw conflict('This refund is already being processed.');
  }

  const { createRazorpayRefund } = await import('./payments.js');
  let providerRefund: import('./payments.js').RazorpayRefund;
  try {
    providerRefund = await createRazorpayRefund(refund.provider_payment_id, refund.amount_paise, {
      refund_id: refund.id,
      reason: 'Marketplace refund',
    });
  } catch (error) {
    execute(
      db,
      "UPDATE refunds SET status = 'failed', provider_status = 'submission_failed' WHERE id = ?",
      refund.id,
    );
    execute(
      db,
      `INSERT OR IGNORE INTO payment_events (id, provider, provider_event_id, order_id, type, summary)
       VALUES (?, 'razorpay', ?, ?, 'refund.submission_failed', ?)`,
      newId('pev_'),
      `refund:${refund.id}:submission_failed`.slice(0, 120),
      refund.order_id,
      JSON.stringify({ refundId: refund.id, error: error instanceof Error ? error.message : String(error) }),
    );
    throw error;
  }
  if (providerRefund.status === 'processed') {
    finalizeRefund(db, refund.id, providerRefund.id, providerRefund.status, params.actor);
    return {
      status: 'completed',
      message: 'Refund processed and confirmed by Razorpay.',
    };
  }
  if (providerRefund.status === 'failed') {
    execute(
      db,
      `UPDATE refunds SET status = 'failed', decided_by = ?, decided_at = ?, provider_refund_id = ?,
              provider_status = ? WHERE id = ?`,
      params.actor.id,
      new Date().toISOString(),
      providerRefund.id,
      providerRefund.status,
      refund.id,
    );
    audit(db, params.actor, 'refund.provider_failed', 'refund', refund.id, { status: refund.status }, {
      status: 'failed',
      providerRefundId: providerRefund.id,
    });
    return {
      status: 'failed',
      message: 'Razorpay rejected this refund request.',
    };
  }
  execute(
    db,
    `UPDATE refunds SET status = 'processing', decided_by = ?, decided_at = ?, provider_refund_id = ?,
            provider_status = ? WHERE id = ?`,
    params.actor.id,
    new Date().toISOString(),
    providerRefund.id,
    providerRefund.status,
    refund.id,
  );
  audit(db, params.actor, 'refund.submitted', 'refund', refund.id, { status: refund.status }, {
    status: 'processing',
    providerRefundId: providerRefund.id,
  });
  return {
    status: 'processing',
    message: 'Refund submitted to Razorpay. It will be marked completed only after the provider webhook confirms it.',
  };
}

/**
 * Record an offline bank/UPI transfer that staff have actually verified. This
 * does not move money — it is an explicit manual attestation, kept separate from
 * approval so an "approved" refund can never look like a completed one.
 */
export function markManualRefundCompleted(
  db: Db,
  params: { refundId: string; actor: SessionUser; manualReference: string; note?: string },
): { status: 'completed' } {
  const reference = params.manualReference.trim();
  if (reference.length < 4) {
    throw badRequest('Enter the bank/UPI reference for the completed transfer.', {
      manualReference: 'Reference is required.',
    });
  }
  return tx(db, () => {
    const refund = queryOne<{ id: string; status: string; provider_refund_id: string | null }>(
      db,
      'SELECT id, status, provider_refund_id FROM refunds WHERE id = ?',
      params.refundId,
    );
    if (!refund) throw notFound('Refund not found.');
    if (refund.status === 'completed') return { status: 'completed' as const };
    if (refund.status !== 'approved') {
      throw conflict('Approve this refund before recording the completed transfer.');
    }
    const providerRefundId = `manual:${reference}`;
    const duplicate = queryOne<{ id: string }>(
      db,
      'SELECT id FROM refunds WHERE provider_refund_id = ? AND id != ?',
      providerRefundId,
      refund.id,
    );
    if (duplicate) throw conflict('That bank/UPI reference is already attached to another refund.');
    finalizeRefund(db, refund.id, providerRefundId, 'manual-confirmed', params.actor);
    audit(db, params.actor, 'refund.manual_completed', 'refund', refund.id, { status: 'approved' }, {
      status: 'completed',
      reference,
      note: params.note ?? null,
    });
    return { status: 'completed' as const };
  });
}

/* ------------------------------------------------------------------ */
/* Account requests                                                    */
/* ------------------------------------------------------------------ */

export function cancelPendingOrderAsAdmin(
  db: Db,
  params: { orderNumber: string; actor: SessionUser; reason?: string },
): { orderId: string; orderNumber: string; status: 'cancelled'; releasedUnits: number } {
  const cleanReason = params.reason?.trim() || 'Cancelled by administrator before payment or dispatch';
  return tx(db, () => {
    const order = queryOne<{
      id: string;
      order_number: string;
      status: string;
      paid_at: string | null;
      payment_method: string;
    }>(
      db,
      'SELECT id, order_number, status, paid_at, payment_method FROM orders WHERE order_number = ?',
      params.orderNumber,
    );
    if (!order) throw notFound('Order not found.');
    if (order.status === 'cancelled') {
      throw conflict('This order is already cancelled.');
    }
    if (order.status === 'expired') {
      throw conflict('This order has already expired and its reserved stock was released.');
    }
    if (!['pending_payment', 'pending_cod_confirmation'].includes(order.status) || order.paid_at) {
      throw conflict('Only unpaid or unconfirmed pending orders can use pending cancellation.');
    }

    const nowIso = new Date().toISOString();
    const claimed = execute(
      db,
      "UPDATE orders SET status = 'cancelled', cancelled_at = ? WHERE id = ? AND status IN ('pending_payment','pending_cod_confirmation') AND paid_at IS NULL",
      nowIso,
      order.id,
    );
    if (Number(claimed.changes) !== 1) {
      throw conflict('Order state changed before cancellation completed.');
    }

    const items = queryAll<{ product_id: string; quantity: number }>(
      db,
      'SELECT product_id, quantity FROM order_items WHERE order_id = ?',
      order.id,
    );
    let releasedUnits = 0;
    for (const item of items) {
      releasedUnits += item.quantity;
      execute(
        db,
        `UPDATE inventory SET reserved_quantity = MAX(0, reserved_quantity - ?), updated_at = ?
          WHERE product_id = ?`,
        item.quantity,
        nowIso,
        item.product_id,
      );
      execute(
        db,
        `INSERT INTO inventory_movements (id, product_id, change, reason, reference, note)
         VALUES (?, ?, ?, 'release', ?, ?)`,
        newId('mov_'),
        item.product_id,
        -item.quantity,
        order.order_number,
        cleanReason.slice(0, 200),
      );
    }

    execute(
      db,
      "UPDATE seller_orders SET status = 'cancelled', updated_at = ? WHERE order_id = ? AND status IN ('pending','confirmed','packed')",
      nowIso,
      order.id,
    );
    execute(
      db,
      "UPDATE order_items SET status = 'cancelled' WHERE order_id = ? AND status != 'cancelled'",
      order.id,
    );
    execute(
      db,
      "UPDATE payments SET status = 'cancelled' WHERE order_id = ? AND status IN ('created','pending','failed')",
      order.id,
    );
    execute(
      db,
      `UPDATE order_fulfilments
          SET status = 'cancelled', updated_at = ?
        WHERE order_id = ? AND status NOT IN ('delivered','cancelled','rto_delivered')`,
      nowIso,
      order.id,
    );
    const redemption = queryOne<{ coupon_id: string }>(
      db,
      'SELECT coupon_id FROM coupon_redemptions WHERE order_id = ?',
      order.id,
    );
    if (redemption) {
      execute(db, 'DELETE FROM coupon_redemptions WHERE order_id = ?', order.id);
      execute(db, 'UPDATE coupons SET used_count = MAX(0, used_count - 1) WHERE id = ?', redemption.coupon_id);
    }
    recordOrderEvent(db, {
      orderId: order.id,
      type: 'order.cancelled',
      description: `Administrator cancelled unpaid/unconfirmed order and released reserved stock. Reason: ${cleanReason.slice(0, 200)}`,
      actor: params.actor,
      metadata: { releasedUnits, previousStatus: order.status },
    });
    audit(db, params.actor, 'order.pending_cancelled_by_admin', 'order', order.id, { status: order.status }, {
      status: 'cancelled',
      releasedUnits,
      reason: cleanReason.slice(0, 200),
    });
    return { orderId: order.id, orderNumber: order.order_number, status: 'cancelled', releasedUnits };
  });
}

export function cancelPendingOrder(
  db: Db,
  params: { orderId: string; userId: string; actor: SessionUser; reason: string },
): { status: string; message: string } {
  return tx(db, () => {
    const order = queryOne<{
      id: string;
      user_id: string;
      order_number: string;
      status: string;
      paid_at: string | null;
      payment_method: string;
    }>(
      db,
      'SELECT id, user_id, order_number, status, paid_at, payment_method FROM orders WHERE id = ?',
      params.orderId,
    );
    if (!order || order.user_id !== params.userId) throw notFound('Order not found.');
    if (!['pending_payment', 'pending_cod_confirmation'].includes(order.status) || order.paid_at) {
      throw conflict('Only orders awaiting payment or COD confirmation can be cancelled directly.');
    }
    const nowIso = new Date().toISOString();
    const claimed = execute(
      db,
      "UPDATE orders SET status = 'cancelled', cancelled_at = ? WHERE id = ? AND status IN ('pending_payment','pending_cod_confirmation') AND paid_at IS NULL",
      nowIso,
      order.id,
    );
    if (Number(claimed.changes) !== 1) {
      throw conflict('Order state changed before cancellation completed.');
    }

    const items = queryAll<{ product_id: string; quantity: number }>(
      db,
      'SELECT product_id, quantity FROM order_items WHERE order_id = ?',
      order.id,
    );
    for (const item of items) {
      execute(
        db,
        `UPDATE inventory SET reserved_quantity = MAX(0, reserved_quantity - ?), updated_at = ?
          WHERE product_id = ?`,
        item.quantity,
        nowIso,
        item.product_id,
      );
      execute(
        db,
        `INSERT INTO inventory_movements (id, product_id, change, reason, reference, note)
         VALUES (?, ?, ?, 'release', ?, ?)`,
        newId('mov_'),
        item.product_id,
        -item.quantity,
        order.order_number,
        order.payment_method === 'cod' ? 'Customer cancelled unconfirmed COD order' : 'Customer cancelled unpaid checkout',
      );
    }

    execute(
      db,
      "UPDATE seller_orders SET status = 'cancelled', updated_at = ? WHERE order_id = ? AND status IN ('pending','confirmed','packed')",
      nowIso,
      order.id,
    );
    execute(
      db,
      "UPDATE order_items SET status = 'cancelled' WHERE order_id = ? AND status != 'cancelled'",
      order.id,
    );
    execute(
      db,
      "UPDATE payments SET status = 'cancelled' WHERE order_id = ? AND status IN ('created','pending','failed')",
      order.id,
    );
    const redemption = queryOne<{ coupon_id: string }>(
      db,
      'SELECT coupon_id FROM coupon_redemptions WHERE order_id = ?',
      order.id,
    );
    if (redemption) {
      execute(db, 'DELETE FROM coupon_redemptions WHERE order_id = ?', order.id);
      execute(db, 'UPDATE coupons SET used_count = MAX(0, used_count - 1) WHERE id = ?', redemption.coupon_id);
    }
    recordOrderEvent(db, {
      orderId: order.id,
      type: 'order.cancelled',
      description:
        order.payment_method === 'cod'
          ? `Customer cancelled unconfirmed COD order. Reason: ${params.reason.trim().slice(0, 200)}`
          : `Customer cancelled unpaid order. Reason: ${params.reason.trim().slice(0, 200)}`,
      actor: params.actor,
    });
    audit(db, params.actor, 'order.pending_cancelled', 'order', order.id, { status: order.status }, {
      status: 'cancelled',
      reason: params.reason.trim().slice(0, 200),
    });
    return {
      status: 'completed',
      message:
        order.payment_method === 'cod'
          ? 'COD order cancelled and stock reservation released.'
          : 'Pending order cancelled and stock reservation released.',
    };
  });
}

export function requestCancellation(
  db: Db,
  params: { orderId: string; sellerOrderId: string; userId: string; actor: SessionUser; reason: string },
): { status: string; message: string } {
  const so = queryOne<{
    id: string;
    order_id: string;
    user_id: string;
    status: string;
    total_paise: number;
    paid_at: string | null;
    confirmed_at: string | null;
    payment_method: string;
  }>(
    db,
    `SELECT so.id, so.order_id, so.status, so.total_paise, o.user_id, o.paid_at, o.confirmed_at, o.payment_method
       FROM seller_orders so JOIN orders o ON o.id = so.order_id
      WHERE so.id = ? AND so.order_id = ?`,
    params.sellerOrderId,
    params.orderId,
  );
  if (!so || so.user_id !== params.userId) throw notFound('Order not found.');
  if (!so.paid_at && !so.confirmed_at) throw conflict('This order has not been paid or confirmed yet.');
  if (!['pending', 'confirmed', 'packed', 'shipped'].includes(so.status)) {
    throw conflict('This shipment can no longer be cancelled. Please request a return after delivery.');
  }

  const id = newId('can_');
  tx(db, () => {
    execute(
      db,
      `INSERT INTO cancellation_requests (id, order_id, seller_order_id, user_id, reason, status)
       VALUES (?, ?, ?, ?, ?, 'requested')`,
      id,
      params.orderId,
      params.sellerOrderId,
      params.userId,
      params.reason.trim().slice(0, 1000),
    );
    recordOrderEvent(db, {
      orderId: params.orderId,
      sellerOrderId: params.sellerOrderId,
      type: 'cancellation.requested',
      description: 'The customer requested cancellation of this shipment.',
      actor: params.actor,
      metadata: { reason: params.reason.trim().slice(0, 200) },
    });
    if (['pending', 'confirmed', 'packed'].includes(so.status)) {
      sellerOrderAction(db, {
        sellerOrderId: params.sellerOrderId,
        actor: params.actor,
        action: 'cancel',
        note: `Customer cancellation: ${params.reason.trim().slice(0, 200)}`,
      });
      execute(
        db,
        `UPDATE cancellation_requests SET status = 'completed', resolution_note = ?, decided_at = ?
          WHERE id = ?`,
        'Cancelled before dispatch under the published policy. A refund request is recorded for review.',
        new Date().toISOString(),
        id,
      );
      return { status: 'completed', message: 'Order cancelled. A refund request was recorded for review; no money has moved yet.' };
    }
    return {
      status: 'requested',
      message: 'Your order has already been handed to the courier. Our team will review the cancellation request.',
    };
  });
  const result = queryOne<{ status: string }>(db, 'SELECT status FROM cancellation_requests WHERE id = ?', id);
  return {
    status: result?.status ?? 'requested',
    message:
      result?.status === 'completed'
        ? 'Order cancelled. A refund request was recorded for review; no money has moved yet.'
        : 'Cancellation request submitted for review.',
  };
}

export function requestReturn(
  db: Db,
  params: {
    orderId: string;
    sellerOrderId: string;
    userId: string;
    reason: string;
    description?: string;
    items?: { orderItemId: string; quantity: number }[];
  },
): { id: string; amountPaise: number } {
  const so = queryOne<{ id: string; status: string; delivered_at: string | null; total_paise: number; shipping_paise: number; user_id: string }>(
    db,
    `SELECT so.id, so.status, so.delivered_at, so.total_paise, so.shipping_paise, o.user_id
       FROM seller_orders so JOIN orders o ON o.id = so.order_id
      WHERE so.id = ? AND so.order_id = ?`,
    params.sellerOrderId,
    params.orderId,
  );
  if (!so || so.user_id !== params.userId) throw notFound('Order not found.');
  if (so.status !== 'delivered' || !so.delivered_at) throw conflict('Returns can only be requested after delivery.');
  if (new Date(so.delivered_at).getTime() < Date.now() - 7 * 86400_000) {
    throw conflict('The 7-day return window has closed for this item.');
  }

  const orderItems = queryAll<{ id: string; name: string; quantity: number; status: string; unit_price_paise: number }>(
    db,
    'SELECT id, name, quantity, status, unit_price_paise FROM order_items WHERE seller_order_id = ? ORDER BY created_at',
    so.id,
  );
  if (orderItems.length === 0) throw conflict('This shipment has no returnable items.');

  const alreadyReturned = new Map<string, number>();
  const priorRows = queryAll<{ order_item_id: string; quantity: number }>(
    db,
    `SELECT ri.order_item_id, COALESCE(SUM(ri.quantity),0) AS quantity
       FROM return_request_items ri
       JOIN return_requests rr ON rr.id = ri.return_request_id
      WHERE rr.seller_order_id = ? AND rr.status NOT IN ('rejected','closed')
      GROUP BY ri.order_item_id`,
    so.id,
  );
  for (const row of priorRows) alreadyReturned.set(row.order_item_id, row.quantity);

  const requested = params.items?.length
    ? params.items
    : orderItems
        .filter((item) => item.status === 'delivered')
        .map((item) => ({ orderItemId: item.id, quantity: item.quantity }));

  if (requested.length === 0) throw conflict('There are no delivered items available to return.');

  const seen = new Set<string>();
  const resolved: { item: (typeof orderItems)[number]; quantity: number; amount: number }[] = [];
  for (const input of requested) {
    if (seen.has(input.orderItemId)) throw badRequest('Each order item may appear only once in a return.');
    seen.add(input.orderItemId);
    if (!Number.isInteger(input.quantity) || input.quantity < 1) {
      throw badRequest('Choose a whole quantity of at least 1 for every returned item.');
    }
    const item = orderItems.find((candidate) => candidate.id === input.orderItemId);
    if (!item) throw badRequest('One of the selected items does not belong to this shipment.');
    if (item.status !== 'delivered') throw conflict(`${item.name} is not eligible for return.`);
    const remaining = item.quantity - (alreadyReturned.get(item.id) ?? 0);
    if (input.quantity > remaining) {
      throw conflict(
        remaining <= 0
          ? `${item.name} has already been returned or is awaiting a return decision.`
          : `Only ${remaining} of ${item.name} can still be returned.`,
        'return_quantity_exceeded',
      );
    }
    resolved.push({ item, quantity: input.quantity, amount: item.unit_price_paise * input.quantity });
  }

  const requestedAmountRaw = resolved.reduce((sum, row) => sum + row.amount, 0);
  const returnsEveryUnit = orderItems.every((item) => {
    const requestedRow = resolved.find((row) => row.item.id === item.id);
    return (requestedRow?.quantity ?? 0) + (alreadyReturned.get(item.id) ?? 0) >= item.quantity;
  });
  const requestedAmount = Math.min(
    so.total_paise,
    requestedAmountRaw + (returnsEveryUnit ? so.shipping_paise : 0),
  );
  if (requestedAmount <= 0) throw conflict('The selected items have no refundable value.');

  const id = newId('ret_');
  tx(db, () => {
    execute(
      db,
      `INSERT INTO return_requests
         (id, order_id, seller_order_id, order_item_id, user_id, reason, description, requested_amount_paise, status)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'requested')`,
      id,
      params.orderId,
      so.id,
      resolved.length === 1 ? resolved[0].item.id : null,
      params.userId,
      params.reason.trim().slice(0, 200),
      params.description?.trim().slice(0, 2000) ?? null,
      requestedAmount,
    );
    for (const row of resolved) {
      execute(
        db,
        `INSERT INTO return_request_items
           (id, return_request_id, order_item_id, quantity, unit_price_paise, line_amount_paise)
         VALUES (?, ?, ?, ?, ?, ?)`,
        newId('rti_'),
        id,
        row.item.id,
        row.quantity,
        row.item.unit_price_paise,
        row.amount,
      );
    }
    recordOrderEvent(db, {
      orderId: params.orderId,
      sellerOrderId: so.id,
      type: 'return.requested',
      description: `A return was requested for ${resolved.length} item${resolved.length === 1 ? '' : 's'} worth ₹${(requestedAmount / 100).toLocaleString('en-IN')}.`,
      actor: { id: params.userId },
      metadata: { returnId: id, amountPaise: requestedAmount },
    });
  });
  return { id, amountPaise: requestedAmount };
}

export function createRefundForReturn(
  db: Db,
  params: { returnId: string; actor: SessionUser; amountPaise?: number; note?: string },
): string {
  const ret = queryOne<{
    id: string;
    order_id: string;
    seller_order_id: string;
    status: string;
    requested_amount_paise: number;
  }>(db, 'SELECT * FROM return_requests WHERE id = ?', params.returnId);
  if (!ret) throw notFound('Return request not found.');
  if (ret.status !== 'requested') throw conflict('This return has already been reviewed.');
  if (!ret.seller_order_id) throw conflict('This return is not linked to a seller shipment.');

  const so = queryOne<{ total_paise: number; status: string }>(
    db,
    'SELECT total_paise, status FROM seller_orders WHERE id = ?',
    ret.seller_order_id,
  );
  if (!so) throw notFound('Seller order not found.');
  if (so.status === 'cancelled') throw conflict('A cancelled shipment cannot produce a return refund.');

  const committed = queryOne<{ total: number }>(
    db,
    `SELECT COALESCE(SUM(amount_paise),0) AS total FROM refunds
      WHERE seller_order_id = ? AND status IN ('requested','approved','processing','completed')`,
    ret.seller_order_id,
  )?.total ?? 0;
  const requestedAmount = ret.requested_amount_paise > 0 ? ret.requested_amount_paise : so.total_paise;
  const maximum = Math.max(0, Math.min(requestedAmount, so.total_paise - committed));
  if (maximum <= 0) throw conflict('This shipment has no refundable balance left.');
  const amount = params.amountPaise ?? maximum;
  if (!Number.isInteger(amount) || amount <= 0 || amount > maximum) {
    throw badRequest(`Refund cannot exceed the eligible return value of ₹${(maximum / 100).toLocaleString('en-IN')}.`, {
      amountPaise: 'Refund exceeds the eligible return value.',
    });
  }

  const payment = queryOne<{ id: string }>(
    db,
    "SELECT id FROM payments WHERE order_id = ? AND status = 'paid' ORDER BY created_at DESC LIMIT 1",
    ret.order_id,
  );
  const refundId = newId('ref_');
  tx(db, () => {
    const inserted = execute(
      db,
      `INSERT OR IGNORE INTO refunds
         (id, order_id, seller_order_id, payment_id, return_request_id, amount_paise, reason, status, requested_by, dedupe_key)
       VALUES (?, ?, ?, ?, ?, ?, ?, 'requested', ?, ?)`,
      refundId,
      ret.order_id,
      ret.seller_order_id,
      payment?.id ?? null,
      ret.id,
      amount,
      params.note ?? 'Return approved',
      params.actor.id,
      `refund:return:${ret.id}`,
    );
    if (Number(inserted.changes) !== 1) {
      throw conflict('A refund record already exists for this return.');
    }
    execute(
      db,
      "UPDATE return_requests SET status = 'approved', decided_by = ?, decided_at = ?, resolution_note = ? WHERE id = ?",
      params.actor.id,
      new Date().toISOString(),
      params.note ?? null,
      ret.id,
    );
    recordOrderEvent(db, {
      orderId: ret.order_id,
      sellerOrderId: ret.seller_order_id,
      type: 'return.approved',
      description: `The return was approved and a refund request for ₹${(amount / 100).toLocaleString('en-IN')} was recorded.`,
      actor: params.actor,
      metadata: { returnId: ret.id, refundId, amountPaise: amount },
    });
    audit(db, params.actor, 'return.approved', 'return_request', ret.id, { status: ret.status }, {
      status: 'approved',
      refundId,
      amountPaise: amount,
    });
  });
  return refundId;
}

/* ------------------------------------------------------------------ */
/* Settlements                                                         */
/* ------------------------------------------------------------------ */

export function generateSettlement(
  db: Db,
  actor: SessionUser,
  sellerId: string,
  periodStart: string,
  periodEnd: string,
): { batchId: string; reference: string; netPaise: number; entryCount: number } {
  return tx(db, () => {
    const seller = queryOne<{ payout_status: string }>(
      db,
      'SELECT payout_status FROM seller_profiles WHERE id = ?',
      sellerId,
    );
    if (!seller) throw notFound('Seller not found.');
    if (seller.payout_status === 'blocked') {
      throw conflict('Payouts are on hold for this seller. Release the payout hold before creating a settlement.');
    }
    if (seller.payout_status !== 'verified') {
      throw conflict(
        'The seller’s payout details are not verified. Review the bank/UPI details before creating a settlement batch.',
      );
    }
    const entries = queryAll<{
      id: string;
      type: string;
      amount_paise: number;
    }>(
      db,
      `SELECT id, type, amount_paise FROM seller_ledger_entries
        WHERE seller_id = ? AND status = 'eligible' AND settlement_id IS NULL
          AND hold_reason IS NULL
          AND (available_at IS NULL OR (available_at >= ? AND available_at <= ?))
          AND (available_at IS NULL OR available_at <= ?)
        ORDER BY created_at`,
      sellerId,
      periodStart,
      periodEnd,
      new Date().toISOString(),
    );
    if (entries.length === 0) throw badRequest('No eligible ledger entries in that period.');

    const gross = entries.filter((e) => e.type === 'sale').reduce((sum, e) => sum + e.amount_paise, 0);
    const commission = -entries.filter((e) => e.type === 'commission').reduce((sum, e) => sum + e.amount_paise, 0);
    const refunds = -entries.filter((e) => e.type === 'refund').reduce((sum, e) => sum + e.amount_paise, 0);
    const adjustments = entries.filter((e) => e.type === 'adjustment').reduce((sum, e) => sum + e.amount_paise, 0);
    const net = entries.reduce((sum, e) => sum + e.amount_paise, 0);

    if (net < 0) throw badRequest('The selected period nets to a negative balance. Use an adjustment workflow instead.');
    if (net === 0) throw badRequest('The selected period nets to zero. Nothing to settle.');

    const id = newId('stl_');
    const reference = `SET-${new Date().toISOString().slice(0, 10).replaceAll('-', '')}-${Math.random().toString(36).slice(2, 8).toUpperCase()}`;
    execute(
      db,
      `INSERT INTO settlement_batches
         (id, seller_id, reference, period_start, period_end, gross_paise, commission_paise,
          refunds_paise, adjustments_paise, net_paise, status, created_by)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'pending', ?)`,
      id,
      sellerId,
      reference,
      periodStart,
      periodEnd,
      gross,
      commission,
      refunds,
      adjustments,
      net,
      actor.id,
    );
    for (const entry of entries) {
      execute(
        db,
        'INSERT INTO settlement_items (id, batch_id, ledger_entry_id) VALUES (?, ?, ?)',
        newId('sti_'),
        id,
        entry.id,
      );
      execute(db, 'UPDATE seller_ledger_entries SET settlement_id = ? WHERE id = ?', id, entry.id);
    }
    audit(db, actor, 'settlement.created', 'settlement', id, null, {
      sellerId,
      reference,
      net,
      periodStart,
      periodEnd,
      entryCount: entries.length,
    });
    return { batchId: id, reference, netPaise: net, entryCount: entries.length };
  });
}

export function markSettlementPaid(
  db: Db,
  actor: SessionUser,
  batchId: string,
  providerReference: string,
  note?: string,
): void {
  const reference = providerReference.trim();
  if (reference.length < 4) {
    throw badRequest('Record the bank/UPI payout reference before marking a settlement paid.', {
      providerReference: 'Reference required.',
    });
  }
  tx(db, () => {
    const batch = queryOne<{ id: string; seller_id: string; status: string; net_paise: number }>(
      db,
      'SELECT id, seller_id, status, net_paise FROM settlement_batches WHERE id = ?',
      batchId,
    );
    if (!batch) throw notFound('Settlement not found.');
    if (batch.status === 'paid') throw conflict('This settlement is already marked paid.');
    if (batch.status === 'reversed') throw conflict('This settlement was reversed.');
    const seller = queryOne<{ payout_status: string }>(
      db,
      'SELECT payout_status FROM seller_profiles WHERE id = ?',
      batch.seller_id,
    );
    if (seller?.payout_status === 'blocked') {
      throw conflict('Payouts are on hold for this seller. Release the payout hold before marking a settlement paid.');
    }
    if (seller?.payout_status !== 'verified') {
      throw conflict(
        'The seller’s payout details are not verified. Verify the bank/UPI details before marking this settlement paid.',
      );
    }
    const held = queryOne<{ count: number }>(
      db,
      `SELECT COUNT(*) AS count FROM seller_ledger_entries
        WHERE settlement_id = ? AND hold_reason IS NOT NULL`,
      batchId,
    );
    if ((held?.count ?? 0) > 0) {
      throw conflict('This settlement includes ledger entries under a payout hold. Release the hold first.');
    }
    execute(
      db,
      `UPDATE settlement_batches SET status = 'paid', provider_reference = ?, paid_at = ?, note = ? WHERE id = ?`,
      reference,
      new Date().toISOString(),
      note ?? null,
      batchId,
    );
    execute(
      db,
      `UPDATE seller_ledger_entries SET status = 'settled'
        WHERE settlement_id = ? AND status = 'eligible'`,
      batchId,
    );
    audit(db, actor, 'settlement.paid', 'settlement', batchId, { status: batch.status }, {
      status: 'paid',
      reference,
      net: batch.net_paise,
    });
  });
}
