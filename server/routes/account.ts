import path from 'node:path';
import { Router } from 'express';
import rateLimit from 'express-rate-limit';
import { z } from 'zod';
import type {
  AccountCouponItem,
  AccountCouponRedemption,
  AccountOrderItemPreview,
  AccountOrderSummary,
  AccountPaymentTransaction,
  AccountRefundSummary,
  AccountReturnEligibleOrder,
} from '../../shared/types.js';
import { PUBLIC_FULFILMENT_METHOD_LABELS } from '../../shared/types.js';
import { execute, queryAll, queryOne, tx, type Db } from '../db.js';
import { env } from '../env.js';
import {
  clearAdminSessionCookie,
  clearSessionCookie,
  destroyAllUserSessions,
  destroySession,
  hasUsablePassword,
  hashPassword,
  normalizeEmail,
  requireAuth,
  rotateSession,
  sessionPublicId,
  verifyPassword,
} from '../lib/auth.js';
import { addToCart, CART_COOKIE, ensureCart, getCartView, setCartCookie } from '../lib/cart.js';
import {
  buildCustomerOrderInvoice,
  classifyNotificationCategory,
  cleanupOldLocalAvatar,
  escapeLikePattern,
  listCustomerSessionsAndActivity,
  notificationCategoryWhereSql,
  orderTabFilterSql,
} from '../lib/accountHelpers.js';
import { audit } from '../lib/audit.js';
import { escapeHtml, notify } from '../lib/email.js';
import { parseProductVariants } from '../lib/externalSourcing.js';
import { cancelShiprocketOrdersForSellerOrder } from '../lib/fulfilmentRouter.js';
import { badRequest, clientIp, conflict, notFound, parse, unauthorized } from '../lib/http.js';
import { newId } from '../lib/ids.js';
import { cancelPendingOrder, getOrderView, requestCancellation, requestReturn, validateAddress } from '../lib/orders.js';
import { cleanupUploadedFile, imageUpload } from '../lib/uploads.js';
import { issueVerification } from './auth.js';

const addressBody = z.object({
  label: z.string().trim().min(1).max(30).optional(),
  fullName: z.string().trim().min(2).max(120),
  phone: z.string().trim().min(10).max(15),
  line1: z.string().trim().min(4).max(200),
  line2: z.string().trim().max(200).optional(),
  landmark: z.string().trim().max(150).optional(),
  city: z.string().trim().min(2).max(100),
  state: z.string().trim().min(2).max(100),
  pincode: z.string().trim().regex(/^[1-9]\d{5}$/, 'Enter a valid 6-digit Indian PIN code.'),
  country: z.string().trim().min(2).max(60).optional(),
  isDefault: z.boolean().optional(),
});

export function accountRouter(db: Db): Router {
  const router = Router();
  router.use(requireAuth);

  router.get('/', (req, res) => {
    const profile = queryOne<{
      full_name: string;
      phone: string | null;
      avatar_url: string | null;
      marketing_consent: number;
      deletion_requested_at: string | null;
    }>(
      db,
      'SELECT full_name, phone, avatar_url, marketing_consent, deletion_requested_at FROM profiles WHERE id = ?',
      req.user!.id,
    );
    const counts = queryOne<{
      orders: number;
      active_orders: number;
      wishlist: number;
      addresses: number;
      returns: number;
      unread_notifications: number;
      open_support: number;
      recently_viewed: number;
    }>(
      db,
      `SELECT
        (SELECT COUNT(*) FROM orders WHERE user_id = ?) AS orders,
        (SELECT COUNT(*) FROM orders WHERE user_id = ? AND status IN ('pending_payment','pending_cod_confirmation','confirmed','paid','partially_fulfilled')) AS active_orders,
        (SELECT COUNT(*) FROM wishlist_items WHERE user_id = ?) AS wishlist,
        (SELECT COUNT(*) FROM addresses WHERE user_id = ?) AS addresses,
        (SELECT COUNT(*) FROM return_requests WHERE user_id = ?) AS returns,
        (SELECT COUNT(*) FROM notifications WHERE user_id = ? AND read_at IS NULL) AS unread_notifications,
        (SELECT COUNT(*) FROM support_tickets WHERE user_id = ? AND status IN ('open','in_progress')) AS open_support,
        (SELECT COUNT(*) FROM recently_viewed_products rvp JOIN products p ON p.id = rvp.product_id WHERE rvp.user_id = ? AND p.status = 'approved') AS recently_viewed`,
      req.user!.id,
      req.user!.id,
      req.user!.id,
      req.user!.id,
      req.user!.id,
      req.user!.id,
      req.user!.id,
      req.user!.id,
    );
    res.json({
      profile: {
        fullName: profile?.full_name ?? '',
        email: req.user!.email,
        pendingEmail: req.user!.pendingEmail ?? null,
        phone: profile?.phone ?? null,
        phoneVerified: false,
        avatarUrl: profile?.avatar_url ?? req.user!.avatarUrl ?? null,
        marketingConsent: profile?.marketing_consent === 1,
        emailVerified: req.user!.emailVerified,
        deletionRequestedAt: profile?.deletion_requested_at ?? null,
        createdAt: req.user!.createdAt ?? null,
        roles: req.user!.roles,
        hasPassword: req.user!.hasPassword ?? true,
        authProviders: req.user!.authProviders ?? [],
        mfaEnabled: req.user!.mfaEnabled ?? false,
      },
      counts: {
        orders: counts?.orders ?? 0,
        activeOrders: counts?.active_orders ?? 0,
        wishlist: counts?.wishlist ?? 0,
        addresses: counts?.addresses ?? 0,
        returns: counts?.returns ?? 0,
        unreadNotifications: counts?.unread_notifications ?? 0,
        openSupportTickets: counts?.open_support ?? 0,
        recentlyViewed: counts?.recently_viewed ?? 0,
      },
    });
  });

  router.patch('/', (req, res) => {
    const input = parse(
      z.object({
        fullName: z.string().trim().min(2).max(120),
        phone: z
          .union([z.string().trim().regex(/^[6-9]\d{9}$/, 'Enter a 10-digit Indian mobile number.'), z.literal('')])
          .optional(),
        marketingConsent: z.boolean(),
      }),
      req.body,
    );
    const now = new Date().toISOString();
    execute(
      db,
      'UPDATE profiles SET full_name = ?, phone = ?, marketing_consent = ?, updated_at = ? WHERE id = ?',
      input.fullName,
      input.phone || null,
      input.marketingConsent ? 1 : 0,
      now,
      req.user!.id,
    );
    const email = req.user!.email;
    if (input.marketingConsent) {
      execute(
        db,
        `INSERT INTO newsletter_subscribers (id, email, consent_at, source) VALUES (?, ?, ?, 'account')
         ON CONFLICT(email) DO UPDATE SET consent_at = excluded.consent_at, unsubscribed_at = NULL`,
        newId('nws_'),
        email,
        now,
      );
    } else {
      execute(
        db,
        'UPDATE newsletter_subscribers SET unsubscribed_at = ? WHERE email = ? AND unsubscribed_at IS NULL',
        now,
        email,
      );
    }
    res.json({ ok: true });
  });

  router.post('/avatar', imageUpload().single('file'), (req, res) => {
    if (!req.file) throw badRequest('Choose an image file to upload.');
    const url = `/uploads/${path.basename(req.file.filename)}`;
    try {
      const existing = queryOne<{ avatar_url: string | null }>(
        db,
        'SELECT avatar_url FROM profiles WHERE id = ?',
        req.user!.id,
      );
      execute(
        db,
        'UPDATE profiles SET avatar_url = ?, updated_at = ? WHERE id = ?',
        url,
        new Date().toISOString(),
        req.user!.id,
      );
      cleanupOldLocalAvatar(existing?.avatar_url);
      audit(db, req.user!, 'account.avatar.updated', 'user', req.user!.id);
      res.status(201).json({ ok: true, avatarUrl: url });
    } catch (error) {
      cleanupUploadedFile(req.file.path);
      throw error;
    }
  });

  router.delete('/avatar', (req, res) => {
    const existing = queryOne<{ avatar_url: string | null }>(
      db,
      'SELECT avatar_url FROM profiles WHERE id = ?',
      req.user!.id,
    );
    execute(
      db,
      'UPDATE profiles SET avatar_url = NULL, updated_at = ? WHERE id = ?',
      new Date().toISOString(),
      req.user!.id,
    );
    cleanupOldLocalAvatar(existing?.avatar_url);
    audit(db, req.user!, 'account.avatar.updated', 'user', req.user!.id, null, { removed: true });
    res.json({ ok: true });
  });

  const passwordLimiter = rateLimit({
    windowMs: 15 * 60_000,
    limit: env.isTest ? 1000 : 8,
    keyGenerator: (req) => req.user?.id ?? clientIp(req),
    standardHeaders: 'draft-8',
    legacyHeaders: false,
    message: { error: { code: 'rate_limited', message: 'Too many sensitive attempts. Please wait and try again.' } },
  });

  router.post('/email-change', passwordLimiter, async (req, res) => {
    const input = parse(
      z.object({
        newEmail: z.string().trim().toLowerCase().email('Enter a valid email address.').max(254),
        currentPassword: z.string().max(200).optional().default(''),
      }),
      req.body,
    );
    const targetEmail = normalizeEmail(input.newEmail);
    if (targetEmail === normalizeEmail(req.user!.email)) {
      throw badRequest('Enter a different email address from your current one.', {
        newEmail: 'Must be different from current email.',
      });
    }
    const user = queryOne<{ id: string; password_hash: string; email: string }>(
      db,
      'SELECT id, password_hash, email FROM users WHERE id = ?',
      req.user!.id,
    );
    if (!user) throw unauthorized();
    if (hasUsablePassword(user.password_hash) && !verifyPassword(input.currentPassword, user.password_hash)) {
      throw unauthorized('Confirm your current password before changing your email.');
    }
    const existing = queryOne<{ id: string }>(
      db,
      'SELECT id FROM users WHERE email = ? AND id != ?',
      targetEmail,
      req.user!.id,
    );
    if (existing) {
      throw conflict('That email address is already registered to another account.', 'email_in_use');
    }
    execute(
      db,
      'UPDATE users SET pending_email = ?, updated_at = ? WHERE id = ?',
      targetEmail,
      new Date().toISOString(),
      req.user!.id,
    );
    audit(db, req.user!, 'account.email.change_requested', 'user', req.user!.id, null, { targetEmail });
    const devVerifyUrl = await issueVerification(
      db,
      { id: req.user!.id, email: req.user!.email, fullName: req.user!.fullName },
      { targetEmail },
    );
    res.json({
      ok: true,
      pendingEmail: targetEmail,
      devVerifyUrl,
      message: `Confirmation link generated for ${targetEmail}. Confirm it before your login email switches.`,
    });
  });

  router.post('/password', passwordLimiter, (req, res) => {
    const input = parse(
      z.object({
        currentPassword: z.string().max(200).optional().default(''),
        newPassword: z
          .string()
          .min(10, 'Use at least 10 characters.')
          .max(200, 'That password is too long.')
          .refine((value) => /[a-zA-Z]/.test(value) && /[0-9]/.test(value), 'Include at least one letter and one number.'),
      }),
      req.body,
    );
    const user = queryOne<{ password_hash: string }>(db, 'SELECT password_hash FROM users WHERE id = ?', req.user!.id);
    if (!user) throw unauthorized();
    const hasPassword = hasUsablePassword(user.password_hash);
    if (hasPassword && !verifyPassword(input.currentPassword, user.password_hash)) {
      throw unauthorized('Your current password is not correct.');
    }
    if (!hasPassword && input.currentPassword) {
      throw badRequest('This account has no password yet. Leave the current password blank to set one.');
    }
    tx(db, () => {
      execute(
        db,
        'UPDATE users SET password_hash = ?, password_changed_at = ?, updated_at = ? WHERE id = ?',
        hashPassword(input.newPassword),
        new Date().toISOString(),
        new Date().toISOString(),
        req.user!.id,
      );
      // Invalidate all existing standard & admin sessions across devices, then rotate caller session.
      destroyAllUserSessions(db, req.user!.id);
      audit(db, req.user!, 'auth.password.changed', 'user', req.user!.id);
    });
    rotateSession(db, req, res, req.user!.id);
    res.json({ ok: true, message: 'Password updated.' });
  });

  router.post('/deletion-request', async (req, res) => {
    const input = parse(
      z.object({
        reason: z.string().trim().max(1000).optional(),
        currentPassword: z.string().max(200).optional(),
        confirmation: z.string().trim().max(40).optional(),
      }),
      req.body,
    );
    if (input.confirmation !== undefined && input.confirmation.toUpperCase() !== 'DELETE') {
      throw badRequest('Type DELETE to confirm your account deletion request.', {
        confirmation: 'Type DELETE to confirm.',
      });
    }
    if (input.currentPassword !== undefined) {
      const user = queryOne<{ password_hash: string }>(db, 'SELECT password_hash FROM users WHERE id = ?', req.user!.id);
      if (user && hasUsablePassword(user.password_hash) && !verifyPassword(input.currentPassword, user.password_hash)) {
        throw unauthorized('Your current password is not correct.');
      }
    }
    const now = new Date().toISOString();
    execute(db, 'UPDATE profiles SET deletion_requested_at = COALESCE(deletion_requested_at, ?) WHERE id = ?', now, req.user!.id);
    audit(db, req.user!, 'account.deletion_requested', 'user', req.user!.id, null, { reason: input.reason ?? null });
    await notify(db, {
      email: env.email.supportEmail,
      type: 'account_deletion_request',
      subject: `Account deletion request — ${req.user!.email}`,
      body: `<p>The customer requested account deletion.</p><p><strong>Account:</strong> ${escapeHtml(req.user!.email)}<br/><strong>Reason:</strong> ${escapeHtml(input.reason ?? 'Not provided')}</p>`,
      dedupeKey: `deletion:${req.user!.id}`,
    });
    res.json({
      ok: true,
      message:
        'Your request has been recorded. We will review it against record-retention obligations and contact you before deleting anything.',
    });
  });

  /* --------------------------- Sessions & Security -------------------------- */

  router.get('/sessions', (req, res) => {
    res.json(listCustomerSessionsAndActivity(db, req.user!.id, req));
  });

  router.delete('/sessions/:sessionId', (req, res) => {
    const targetId = String(req.params.sessionId || '').trim();
    const rows = queryAll<{ token_hash: string }>(
      db,
      'SELECT token_hash FROM sessions WHERE user_id = ?',
      req.user!.id,
    );
    const match = rows.find((row) => sessionPublicId(row.token_hash) === targetId);
    if (!match) throw notFound('Session not found.');
    execute(db, 'DELETE FROM sessions WHERE token_hash = ? AND user_id = ?', match.token_hash, req.user!.id);
    audit(db, req.user!, 'auth.session.revoked', 'user', req.user!.id, null, { sessionId: targetId });
    res.json({ ok: true });
  });

  router.post('/sessions/logout-all', (req, res) => {
    const input = parse(z.object({ keepCurrent: z.boolean().optional().default(true) }), req.body ?? {});
    tx(db, () => {
      destroyAllUserSessions(db, req.user!.id);
      audit(db, req.user!, 'auth.sessions.revoked_all', 'user', req.user!.id, null, {
        keepCurrent: input.keepCurrent,
      });
    });
    if (input.keepCurrent) {
      rotateSession(db, req, res, req.user!.id);
      res.json({ ok: true, signedOutCurrent: false, message: 'Signed out of all other devices.' });
      return;
    }
    destroySession(db, undefined);
    clearSessionCookie(req, res);
    clearAdminSessionCookie(req, res);
    res.json({ ok: true, signedOutCurrent: true, message: 'Signed out of all devices.' });
  });

  /* ------------------------------- Addresses -------------------------------- */

  router.get('/addresses', (req, res) => {
    const rows = queryAll<{
      id: string;
      label: string;
      full_name: string;
      phone: string;
      line1: string;
      line2: string | null;
      landmark: string | null;
      city: string;
      state: string;
      pincode: string;
      country: string | null;
      is_default: number;
    }>(db, 'SELECT * FROM addresses WHERE user_id = ? ORDER BY is_default DESC, created_at DESC', req.user!.id);
    res.json({
      addresses: rows.map((row) => ({
        id: row.id,
        label: row.label,
        fullName: row.full_name,
        phone: row.phone,
        line1: row.line1,
        line2: row.line2,
        landmark: row.landmark ?? null,
        city: row.city,
        state: row.state,
        pincode: row.pincode,
        country: row.country ?? 'India',
        isDefault: row.is_default === 1,
      })),
    });
  });

  router.post('/addresses', (req, res) => {
    const input = parse(addressBody, req.body);
    validateAddress({ ...input, line2: input.line2 });
    const count = queryOne<{ count: number }>(db, 'SELECT COUNT(*) AS count FROM addresses WHERE user_id = ?', req.user!.id);
    const isDefault = input.isDefault || (count?.count ?? 0) === 0;
    const id = newId('adr_');
    tx(db, () => {
      if (isDefault) execute(db, 'UPDATE addresses SET is_default = 0 WHERE user_id = ?', req.user!.id);
      execute(
        db,
        `INSERT INTO addresses (id, user_id, label, full_name, phone, line1, line2, landmark, city, state, pincode, country, is_default)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        id,
        req.user!.id,
        input.label || 'Home',
        input.fullName,
        input.phone,
        input.line1,
        input.line2 || null,
        input.landmark || null,
        input.city,
        input.state,
        input.pincode,
        input.country || 'India',
        isDefault ? 1 : 0,
      );
    });
    res.status(201).json({ id });
  });

  router.patch('/addresses/:id', (req, res) => {
    const input = parse(addressBody, req.body);
    validateAddress({ ...input, line2: input.line2 });
    const existing = queryOne<{ id: string }>(
      db,
      'SELECT id FROM addresses WHERE id = ? AND user_id = ?',
      req.params.id,
      req.user!.id,
    );
    if (!existing) throw notFound('Address not found.');
    tx(db, () => {
      if (input.isDefault) execute(db, 'UPDATE addresses SET is_default = 0 WHERE user_id = ?', req.user!.id);
      execute(
        db,
        `UPDATE addresses SET label = ?, full_name = ?, phone = ?, line1 = ?, line2 = ?, landmark = ?, city = ?, state = ?, pincode = ?, country = ?,
                is_default = CASE WHEN ? = 1 THEN 1 ELSE is_default END
          WHERE id = ? AND user_id = ?`,
        input.label || 'Home',
        input.fullName,
        input.phone,
        input.line1,
        input.line2 || null,
        input.landmark || null,
        input.city,
        input.state,
        input.pincode,
        input.country || 'India',
        input.isDefault ? 1 : 0,
        req.params.id,
        req.user!.id,
      );
    });
    res.json({ ok: true });
  });

  router.delete('/addresses/:id', (req, res) => {
    tx(db, () => {
      const existing = queryOne<{ id: string; is_default: number }>(
        db,
        'SELECT id, is_default FROM addresses WHERE id = ? AND user_id = ?',
        req.params.id,
        req.user!.id,
      );
      if (!existing) throw notFound('Address not found.');
      execute(db, 'DELETE FROM addresses WHERE id = ? AND user_id = ?', existing.id, req.user!.id);
      if (existing.is_default === 1) {
        const remaining = queryOne<{ id: string }>(
          db,
          'SELECT id FROM addresses WHERE user_id = ? ORDER BY created_at DESC LIMIT 1',
          req.user!.id,
        );
        if (remaining) execute(db, 'UPDATE addresses SET is_default = 1 WHERE id = ?', remaining.id);
      }
    });
    res.json({ ok: true });
  });

  router.post('/addresses/:id/default', (req, res) => {
    tx(db, () => {
      execute(db, 'UPDATE addresses SET is_default = 0 WHERE user_id = ?', req.user!.id);
      const result = execute(
        db,
        'UPDATE addresses SET is_default = 1 WHERE id = ? AND user_id = ?',
        req.params.id,
        req.user!.id,
      );
      if (Number(result.changes) === 0) throw notFound('Address not found.');
    });
    res.json({ ok: true });
  });

  /* --------------------------------- Orders --------------------------------- */

  router.get('/orders', (req, res) => {
    const page = Math.max(1, Number.parseInt(String(req.query.page ?? '1'), 10) || 1);
    const requestedSize = Number.parseInt(String(req.query.pageSize ?? '10'), 10) || 10;
    const pageSize = Math.min(25, Math.max(1, requestedSize));
    const q = typeof req.query.q === 'string' ? req.query.q.trim() : '';
    const statusTab = typeof req.query.status === 'string' ? req.query.status.trim() : 'all';
    const range = typeof req.query.range === 'string' ? req.query.range.trim() : 'all';
    const sort = typeof req.query.sort === 'string' ? req.query.sort.trim() : 'newest';

    const clauses: string[] = ['o.user_id = ?'];
    const params: (string | number)[] = [req.user!.id];

    const tabSql = orderTabFilterSql(statusTab);
    if (tabSql !== '1 = 1') clauses.push(tabSql);

    if (q) {
      const pattern = `%${escapeLikePattern(q)}%`;
      clauses.push(
        "(o.order_number LIKE ? ESCAPE '\\' OR EXISTS (SELECT 1 FROM order_items oi WHERE oi.order_id = o.id AND (oi.name LIKE ? ESCAPE '\\' OR oi.sku LIKE ? ESCAPE '\\')))",
      );
      params.push(pattern, pattern, pattern);
    }

    if (range === '30d') {
      clauses.push('o.placed_at >= ?');
      params.push(new Date(Date.now() - 30 * 86400_000).toISOString());
    } else if (range === '6m') {
      clauses.push('o.placed_at >= ?');
      params.push(new Date(Date.now() - 180 * 86400_000).toISOString());
    } else if (range === 'this_year' || range === 'year') {
      clauses.push('o.placed_at >= ?');
      params.push(`${new Date().getUTCFullYear()}-01-01T00:00:00.000Z`);
    }

    const whereClause = `WHERE ${clauses.join(' AND ')}`;
    let orderBySql = 'o.placed_at DESC';
    if (sort === 'oldest') orderBySql = 'o.placed_at ASC';
    else if (sort === 'amount_desc' || sort === 'highest') orderBySql = 'o.total_paise DESC, o.placed_at DESC';
    else if (sort === 'amount_asc' || sort === 'lowest') orderBySql = 'o.total_paise ASC, o.placed_at DESC';

    const total =
      queryOne<{ count: number }>(db, `SELECT COUNT(*) AS count FROM orders o ${whereClause}`, ...params)?.count ?? 0;

    const rows = queryAll<{
      id: string;
      order_number: string;
      status: string;
      total_paise: number;
      placed_at: string;
      paid_at: string | null;
      item_count: number;
      image_url: string | null;
      title: string;
      seller_count: number;
      shipment_status: string | null;
      payment_method: string;
      payment_status: string | null;
      cod_fee_paise: number;
      has_return_or_refund: number;
    }>(
      db,
      `SELECT o.id, o.order_number, o.status, o.total_paise, o.placed_at, o.paid_at,
              o.payment_method, o.cod_fee_paise,
              (SELECT SUM(quantity) FROM order_items WHERE order_id = o.id) AS item_count,
              (SELECT name FROM order_items WHERE order_id = o.id LIMIT 1) AS title,
              (SELECT image_url FROM order_items WHERE order_id = o.id LIMIT 1) AS image_url,
              (SELECT COUNT(*) FROM seller_orders WHERE order_id = o.id) AS seller_count,
              COALESCE(
                (SELECT ofu.status FROM order_fulfilments ofu WHERE ofu.order_id = o.id ORDER BY ofu.updated_at DESC LIMIT 1),
                (SELECT s.status FROM shipments s JOIN seller_orders so ON so.id = s.seller_order_id
                  WHERE so.order_id = o.id ORDER BY s.shipped_at DESC LIMIT 1)
              ) AS shipment_status,
              (SELECT p.status FROM payments p WHERE p.order_id = o.id ORDER BY p.created_at DESC LIMIT 1) AS payment_status,
              CASE WHEN EXISTS (SELECT 1 FROM return_requests rr WHERE rr.order_id = o.id)
                     OR EXISTS (SELECT 1 FROM refunds rf WHERE rf.order_id = o.id)
                   THEN 1 ELSE 0 END AS has_return_or_refund
         FROM orders o
        ${whereClause}
        ORDER BY ${orderBySql}
        LIMIT ? OFFSET ?`,
      ...params,
      pageSize,
      (page - 1) * pageSize,
    );

    const orderIds = rows.map((r) => r.id);
    const itemsByOrder = new Map<string, AccountOrderItemPreview[]>();
    const trackingByOrder = new Map<
      string,
      { courierName: string | null; trackingNumber: string | null; trackingUrl: string | null; estimatedDeliveryText: string | null }
    >();
    const actionFlagsByOrder = new Map<string, { canCancel: boolean; canRequestReturn: boolean }>();

    if (orderIds.length > 0) {
      const ph = orderIds.map(() => '?').join(',');
      const itemRows = queryAll<{
        id: string;
        order_id: string;
        product_id: string;
        slug: string | null;
        name: string;
        sku: string;
        image_url: string | null;
        quantity: number;
        unit_price_paise: number;
        seller_name: string;
        variant_id: string | null;
        variant_label: string | null;
      }>(
        db,
        `SELECT oi.id, oi.order_id, oi.product_id, p.slug, oi.name, oi.sku, oi.image_url, oi.quantity,
                oi.unit_price_paise, sp.business_name AS seller_name, oi.variant_id, oi.variant_label
           FROM order_items oi
           LEFT JOIN products p ON p.id = oi.product_id
           JOIN seller_profiles sp ON sp.id = oi.seller_id
          WHERE oi.order_id IN (${ph})
          ORDER BY oi.created_at ASC`,
        ...orderIds,
      );
      for (const item of itemRows) {
        const list = itemsByOrder.get(item.order_id) ?? [];
        list.push({
          id: item.id,
          productId: item.product_id,
          slug: item.slug,
          name: item.name,
          sku: item.sku,
          imageUrl: item.image_url,
          quantity: item.quantity,
          unitPricePaise: item.unit_price_paise,
          sellerName: item.seller_name,
          variantId: item.variant_id,
          variantLabel: item.variant_label,
        });
        itemsByOrder.set(item.order_id, list);
      }

      const fulfilRows = queryAll<{
        order_id: string;
        fulfilment_method: string;
        courier_name: string | null;
        tracking_number: string | null;
        awb_code: string | null;
        tracking_url: string | null;
        estimated_delivery_text: string | null;
      }>(
        db,
        `SELECT order_id, fulfilment_method, courier_name, tracking_number, awb_code, tracking_url, estimated_delivery_text
           FROM order_fulfilments
          WHERE order_id IN (${ph})
          ORDER BY updated_at DESC`,
        ...orderIds,
      );
      for (const f of fulfilRows) {
        if (trackingByOrder.has(f.order_id)) continue;
        trackingByOrder.set(f.order_id, {
          courierName:
            f.courier_name ||
            PUBLIC_FULFILMENT_METHOD_LABELS[f.fulfilment_method as keyof typeof PUBLIC_FULFILMENT_METHOD_LABELS] ||
            null,
          trackingNumber: f.tracking_number ?? f.awb_code ?? null,
          trackingUrl: f.tracking_url ?? null,
          estimatedDeliveryText: f.estimated_delivery_text ?? null,
        });
      }

      const returnWindowEnd = Date.now() - 7 * 86400_000;
      const soRows = queryAll<{ order_id: string; status: string; delivered_at: string | null }>(
        db,
        `SELECT order_id, status, delivered_at FROM seller_orders WHERE order_id IN (${ph})`,
        ...orderIds,
      );
      for (const so of soRows) {
        const cur = actionFlagsByOrder.get(so.order_id) ?? { canCancel: false, canRequestReturn: false };
        if (['pending', 'confirmed', 'packed'].includes(so.status)) cur.canCancel = true;
        if (so.status === 'delivered' && so.delivered_at && new Date(so.delivered_at).getTime() > returnWindowEnd) {
          cur.canRequestReturn = true;
        }
        actionFlagsByOrder.set(so.order_id, cur);
      }
    }

    const items: AccountOrderSummary[] = rows.map((row) => {
      const flags = actionFlagsByOrder.get(row.id) ?? { canCancel: false, canRequestReturn: false };
      const canCancel =
        ['pending_payment', 'pending_cod_confirmation'].includes(row.status) ||
        (['paid', 'confirmed'].includes(row.status) && flags.canCancel);
      const canDownloadInvoice = !['pending_payment', 'expired'].includes(row.status);
      return {
        id: row.id,
        orderNumber: row.order_number,
        status: row.status,
        paymentMethod: (row.payment_method as 'razorpay' | 'cod') ?? 'razorpay',
        paymentStatus: row.payment_status ?? null,
        codFeePaise: row.cod_fee_paise ?? 0,
        totalPaise: row.total_paise,
        placedAt: row.placed_at,
        paidAt: row.paid_at,
        itemCount: row.item_count ?? 0,
        title: row.title ?? '',
        imageUrl: row.image_url,
        sellerCount: row.seller_count,
        shipmentStatus: row.shipment_status,
        trackingSummary: trackingByOrder.get(row.id) ?? null,
        itemsPreview: (itemsByOrder.get(row.id) ?? []).slice(0, 4),
        canCancel,
        canRequestReturn: row.status !== 'cancelled' && flags.canRequestReturn,
        canDownloadInvoice,
        hasReturnOrRefund: row.has_return_or_refund === 1,
      };
    });

    res.json({
      items,
      page,
      pageSize,
      total,
      totalPages: Math.ceil(total / pageSize),
    });
  });

  router.get('/orders/:orderNumber', (req, res) => {
    const order = queryOne<{ id: string; user_id: string }>(
      db,
      'SELECT id, user_id FROM orders WHERE order_number = ?',
      req.params.orderNumber,
    );
    if (!order || order.user_id !== req.user!.id) throw notFound('Order not found.');
    res.json({ order: getOrderView(db, order.id) });
  });

  router.get('/orders/:orderNumber/invoice', (req, res) => {
    const order = queryOne<{ id: string; user_id: string }>(
      db,
      'SELECT id, user_id FROM orders WHERE order_number = ?',
      req.params.orderNumber,
    );
    if (!order || order.user_id !== req.user!.id) throw notFound('Order not found.');
    res.json({ invoice: buildCustomerOrderInvoice(db, order.id, req.user!.id) });
  });

  router.post('/orders/:orderNumber/buy-again', (req, res) => {
    const order = queryOne<{ id: string; user_id: string }>(
      db,
      'SELECT id, user_id FROM orders WHERE order_number = ?',
      req.params.orderNumber,
    );
    if (!order || order.user_id !== req.user!.id) throw notFound('Order not found.');
    const lines = queryAll<{ product_id: string; name: string; quantity: number; variant_id: string | null }>(
      db,
      'SELECT product_id, name, quantity, variant_id FROM order_items WHERE order_id = ?',
      order.id,
    );
    const cookies = req.cookies as Record<string, string> | undefined;
    const { cart, token } = ensureCart(db, req.user!.id, cookies?.[CART_COOKIE] ?? null);
    setCartCookie(res, token, req);

    let addedCount = 0;
    const skipped: Array<{ name: string; reason: string }> = [];
    for (const line of lines) {
      try {
        addToCart(db, cart.id, line.product_id, Math.max(1, line.quantity), line.variant_id || undefined);
        addedCount += 1;
      } catch (error) {
        skipped.push({
          name: line.name,
          reason: error instanceof Error ? error.message : 'Item currently unavailable.',
        });
      }
    }
    res.json({
      ok: addedCount > 0,
      addedCount,
      skipped,
      cart: getCartView(db, cart.id),
    });
  });

  router.post('/orders/:orderNumber/cancel', async (req, res) => {
    const input = parse(
      z.object({
        sellerOrderId: z.string().min(3).max(80).optional(),
        reason: z.string().trim().min(10, 'Tell us briefly why.').max(1000),
      }),
      req.body,
    );
    const order = queryOne<{
      id: string;
      user_id: string;
      email: string;
      order_number: string;
      status: string;
      paid_at: string | null;
    }>(
      db,
      'SELECT id, user_id, email, order_number, status, paid_at FROM orders WHERE order_number = ?',
      req.params.orderNumber,
    );
    if (!order || order.user_id !== req.user!.id) throw notFound('Order not found.');
    if (['pending_payment', 'pending_cod_confirmation'].includes(order.status) && !order.paid_at) {
      const isCodPending = order.status === 'pending_cod_confirmation';
      const result = cancelPendingOrder(db, {
        orderId: order.id,
        userId: req.user!.id,
        actor: req.user!,
        reason: input.reason,
      });
      await notify(db, {
        userId: order.user_id,
        email: order.email,
        type: 'order_cancelled',
        subject: `Order ${order.order_number} cancelled`,
        body: isCodPending
          ? `<p>Your Cash on Delivery order was cancelled before confirmation and reserved stock has been released.</p><p><strong>Reason:</strong> ${escapeHtml(input.reason)}</p>`
          : `<p>Your unpaid order was cancelled and reserved stock has been released.</p><p><strong>Reason:</strong> ${escapeHtml(input.reason)}</p>`,
        dedupeKey: `cust-cancel-pending:${order.id}`,
      });
      res.json(result);
      return;
    }
    if (!input.sellerOrderId) {
      throw badRequest('Select the seller shipment to cancel.', { sellerOrderId: 'Required for paid orders.' });
    }
    const result = requestCancellation(db, {
      orderId: order.id,
      sellerOrderId: input.sellerOrderId,
      userId: req.user!.id,
      actor: req.user!,
      reason: input.reason,
    });
    if (result.status === 'completed') {
      await cancelShiprocketOrdersForSellerOrder(db, input.sellerOrderId, req.user!);
    }
    await notify(db, {
      userId: order.user_id,
      email: order.email,
      type: result.status === 'completed' ? 'order_cancelled' : 'cancellation_requested',
      subject:
        result.status === 'completed'
          ? `Order ${order.order_number} cancelled`
          : `Cancellation requested for order ${order.order_number}`,
      body: `<p>${
        result.status === 'completed'
          ? 'Your cancellation request was processed. A refund request has been recorded for review; no money has moved yet.'
          : 'Your cancellation request has been received by our support team and is being reviewed.'
      }</p><p><strong>Reason:</strong> ${escapeHtml(input.reason)}</p>`,
      dedupeKey: `cust-cancel:${order.id}:${input.sellerOrderId}`,
    });
    res.json(result);
  });

  router.post('/orders/:orderNumber/returns', async (req, res) => {
    const input = parse(
      z.object({
        sellerOrderId: z.string().min(3).max(80),
        reason: z.string().trim().min(3).max(200),
        description: z.string().trim().max(2000).optional(),
        items: z
          .array(
            z.object({
              orderItemId: z.string().min(3).max(80),
              quantity: z.number().int().min(1).max(99),
            }),
          )
          .min(1)
          .max(50)
          .optional(),
      }),
      req.body,
    );
    const order = queryOne<{ id: string; user_id: string; email: string; order_number: string }>(
      db,
      'SELECT id, user_id, email, order_number FROM orders WHERE order_number = ?',
      req.params.orderNumber,
    );
    if (!order || order.user_id !== req.user!.id) throw notFound('Order not found.');
    const result = requestReturn(db, {
      orderId: order.id,
      sellerOrderId: input.sellerOrderId,
      userId: req.user!.id,
      reason: input.reason,
      description: input.description,
      items: input.items,
    });

    await notify(db, {
      userId: order.user_id,
      email: order.email,
      type: 'return_requested',
      subject: `Return request received for ${order.order_number}`,
      body: `<p>We have received your return request for <strong>₹${(result.amountPaise / 100).toLocaleString('en-IN')}</strong>. Our team will review it within the published returns policy.</p><p>Approval records a refund request only; no money has moved at this stage.</p><p><strong>Reason:</strong> ${escapeHtml(input.reason)}</p>`,
      dedupeKey: `return-requested:${result.id}`,
    });

    const seller = queryOne<{ email: string; user_id: string; business_name: string }>(
      db,
      `SELECT u.email, u.id AS user_id, sp.business_name
         FROM seller_orders so
         JOIN seller_profiles sp ON sp.id = so.seller_id
         JOIN users u ON u.id = sp.user_id
        WHERE so.id = ?`,
      input.sellerOrderId,
    );
    if (seller) {
      await notify(db, {
        userId: seller.user_id,
        email: seller.email,
        type: 'seller_return_requested',
        subject: `Return request for ${order.order_number}`,
        body: `<p>A customer requested a return for part of this shipment.</p><p><strong>Reason:</strong> ${escapeHtml(input.reason)}</p><p>Review the request in your seller dashboard and wait for the marketplace team's decision.</p>`,
        dedupeKey: `seller-return-requested:${result.id}`,
      });
    }

    await notify(db, {
      email: env.email.adminNotificationEmail,
      type: 'admin_return_requested',
      subject: `Return review needed — ${order.order_number}`,
      body: `<p>A return request was submitted for <strong>₹${(result.amountPaise / 100).toLocaleString('en-IN')}</strong>.</p><p><strong>Order:</strong> ${escapeHtml(order.order_number)}<br/><strong>Reason:</strong> ${escapeHtml(input.reason)}</p>`,
      dedupeKey: `admin-return-requested:${result.id}`,
    });

    res.status(201).json({
      id: result.id,
      amountPaise: result.amountPaise,
      message: 'Return request submitted for review. No refund has been issued yet.',
    });
  });

  /* --------------------------- Payments & Returns --------------------------- */

  router.get('/payments', (req, res) => {
    const paymentRows = queryAll<{
      id: string;
      order_number: string;
      order_status: string;
      payment_method: string;
      provider: string;
      provider_payment_id: string | null;
      amount_paise: number;
      currency: string;
      status: string;
      method: string | null;
      verified_at: string | null;
      created_at: string;
    }>(
      db,
      `SELECT p.id, o.order_number, o.status AS order_status, o.payment_method, p.provider,
              p.provider_payment_id, p.amount_paise, p.currency, p.status, p.method, p.verified_at, p.created_at
         FROM payments p
         JOIN orders o ON o.id = p.order_id
        WHERE o.user_id = ?
        ORDER BY p.created_at DESC
        LIMIT 50`,
      req.user!.id,
    );

    const refundRows = queryAll<{
      id: string;
      order_number: string;
      seller_name: string | null;
      amount_paise: number;
      reason: string;
      status: string;
      provider_refund_id: string | null;
      completed_at: string | null;
      created_at: string;
    }>(
      db,
      `SELECT rf.id, o.order_number, sp.business_name AS seller_name, rf.amount_paise, rf.reason,
              rf.status, rf.provider_refund_id, rf.completed_at, rf.created_at
         FROM refunds rf
         JOIN orders o ON o.id = rf.order_id
         LEFT JOIN seller_orders so ON so.id = rf.seller_order_id
         LEFT JOIN seller_profiles sp ON sp.id = so.seller_id
        WHERE o.user_id = ?
        ORDER BY rf.created_at DESC
        LIMIT 50`,
      req.user!.id,
    );

    const payments: AccountPaymentTransaction[] = paymentRows.map((row) => ({
      id: row.id,
      orderNumber: row.order_number,
      orderStatus: row.order_status,
      paymentMethod: (row.payment_method as 'razorpay' | 'cod') ?? 'razorpay',
      provider: row.provider,
      providerPaymentId: row.provider_payment_id,
      amountPaise: row.amount_paise,
      currency: row.currency,
      status: row.status,
      method: row.method,
      verifiedAt: row.verified_at,
      createdAt: row.created_at,
    }));

    const refunds: AccountRefundSummary[] = refundRows.map((row) => ({
      id: row.id,
      orderNumber: row.order_number,
      sellerName: row.seller_name,
      amountPaise: row.amount_paise,
      reason: row.reason,
      status: row.status,
      providerRefundId: row.provider_refund_id,
      completedAt: row.completed_at,
      createdAt: row.created_at,
    }));

    res.json({ payments, refunds });
  });

  router.get('/requests', (req, res) => {
    const returns = queryAll<{
      id: string;
      order_number: string;
      seller_name: string | null;
      reason: string;
      description: string | null;
      requested_amount_paise: number;
      status: string;
      resolution_note: string | null;
      created_at: string;
    }>(
      db,
      `SELECT r.id, o.order_number, sp.business_name AS seller_name, r.reason, r.description,
              r.requested_amount_paise, r.status, r.resolution_note, r.created_at
         FROM return_requests r
         JOIN orders o ON o.id = r.order_id
         LEFT JOIN seller_orders so ON so.id = r.seller_order_id
         LEFT JOIN seller_profiles sp ON sp.id = so.seller_id
        WHERE r.user_id = ? ORDER BY r.created_at DESC LIMIT 50`,
      req.user!.id,
    );
    const cancellations = queryAll<{
      id: string;
      order_number: string;
      reason: string;
      status: string;
      created_at: string;
      resolution_note: string | null;
    }>(
      db,
      `SELECT c.id, o.order_number, c.reason, c.status, c.created_at, c.resolution_note
         FROM cancellation_requests c JOIN orders o ON o.id = c.order_id
        WHERE c.user_id = ? ORDER BY c.created_at DESC LIMIT 50`,
      req.user!.id,
    );
    const refunds = queryAll<{
      id: string;
      order_number: string;
      seller_name: string | null;
      amount_paise: number;
      reason: string;
      status: string;
      provider_refund_id: string | null;
      completed_at: string | null;
      created_at: string;
    }>(
      db,
      `SELECT rf.id, o.order_number, sp.business_name AS seller_name, rf.amount_paise, rf.reason,
              rf.status, rf.provider_refund_id, rf.completed_at, rf.created_at
         FROM refunds rf
         JOIN orders o ON o.id = rf.order_id
         LEFT JOIN seller_orders so ON so.id = rf.seller_order_id
         LEFT JOIN seller_profiles sp ON sp.id = so.seller_id
        WHERE o.user_id = ? ORDER BY rf.created_at DESC LIMIT 50`,
      req.user!.id,
    );

    const windowCutoff = new Date(Date.now() - 7 * 86400_000).toISOString();
    const eligibleRows = queryAll<{
      order_number: string;
      seller_order_id: string;
      seller_name: string;
      delivered_at: string | null;
      total_paise: number;
      item_count: number;
      first_item_name: string | null;
    }>(
      db,
      `SELECT o.order_number, so.id AS seller_order_id, sp.business_name AS seller_name,
              so.delivered_at, so.total_paise,
              (SELECT COALESCE(SUM(oi.quantity), 0) FROM order_items oi WHERE oi.seller_order_id = so.id) AS item_count,
              (SELECT oi.name FROM order_items oi WHERE oi.seller_order_id = so.id LIMIT 1) AS first_item_name
         FROM seller_orders so
         JOIN orders o ON o.id = so.order_id
         JOIN seller_profiles sp ON sp.id = so.seller_id
        WHERE o.user_id = ?
          AND o.status != 'cancelled'
          AND so.status = 'delivered'
          AND so.delivered_at IS NOT NULL
          AND so.delivered_at > ?
          AND NOT EXISTS (
            SELECT 1 FROM return_requests rr
             WHERE rr.seller_order_id = so.id AND rr.status != 'rejected'
          )
        ORDER BY so.delivered_at DESC
        LIMIT 20`,
      req.user!.id,
      windowCutoff,
    );

    const eligibleOrders: AccountReturnEligibleOrder[] = eligibleRows.map((row) => ({
      orderNumber: row.order_number,
      sellerOrderId: row.seller_order_id,
      sellerName: row.seller_name,
      deliveredAt: row.delivered_at,
      returnDeadline: row.delivered_at
        ? new Date(new Date(row.delivered_at).getTime() + 7 * 86400_000).toISOString()
        : null,
      totalPaise: row.total_paise,
      itemCount: row.item_count,
      firstItemName: row.first_item_name ?? 'Order item',
    }));

    res.json({
      returns: returns.map((row) => ({
        id: row.id,
        orderNumber: row.order_number,
        sellerName: row.seller_name,
        reason: row.reason,
        description: row.description,
        requestedAmountPaise: row.requested_amount_paise,
        status: row.status,
        resolutionNote: row.resolution_note,
        createdAt: row.created_at,
      })),
      cancellations: cancellations.map((row) => ({
        id: row.id,
        orderNumber: row.order_number,
        reason: row.reason,
        status: row.status,
        resolutionNote: row.resolution_note,
        createdAt: row.created_at,
      })),
      refunds: refunds.map((row) => ({
        id: row.id,
        orderNumber: row.order_number,
        sellerName: row.seller_name,
        amountPaise: row.amount_paise,
        reason: row.reason,
        status: row.status,
        providerRefundId: row.provider_refund_id,
        completedAt: row.completed_at,
        createdAt: row.created_at,
      })),
      eligibleOrders,
    });
  });

  /* --------------------------- Wishlist & Recently Viewed ------------------- */

  router.get('/wishlist', (req, res) => {
    const rows = queryAll<{
      product_id: string;
      slug: string;
      name: string;
      price_paise: number;
      image_url: string | null;
      image_alt: string | null;
      seller_name: string;
      stock: number;
      product_status: string;
      variant_id: string | null;
      variant_label: string | null;
    }>(
      db,
      `SELECT w.product_id, p.slug, p.name, p.price_paise, p.status AS product_status,
              w.variant_id, w.variant_label, s.business_name AS seller_name,
              i.quantity - i.reserved_quantity AS stock,
              (SELECT url FROM product_images pi WHERE pi.product_id = p.id ORDER BY sort_order LIMIT 1) AS image_url,
              (SELECT alt FROM product_images pi WHERE pi.product_id = p.id ORDER BY sort_order LIMIT 1) AS image_alt
         FROM wishlist_items w
         JOIN products p ON p.id = w.product_id
         JOIN seller_profiles s ON s.id = p.seller_id
         JOIN inventory i ON i.product_id = p.id
        WHERE w.user_id = ? ORDER BY w.created_at DESC`,
      req.user!.id,
    );
    res.json({
      items: rows.map((row) => ({
        productId: row.product_id,
        slug: row.slug,
        name: row.name,
        pricePaise: row.price_paise,
        imageUrl: row.image_url,
        imageAlt: row.image_alt,
        sellerName: row.seller_name,
        stock: row.stock,
        available: row.product_status === 'approved' && row.stock > 0,
        variantId: row.variant_id ?? null,
        variantLabel: row.variant_label ?? null,
      })),
    });
  });

  router.post('/wishlist/:productId', (req, res) => {
    const body = parse(
      z
        .object({
          variantId: z.string().trim().max(80).optional(),
          variantLabel: z.string().trim().max(120).optional(),
        })
        .optional()
        .default({}),
      req.body ?? {},
    );
    const product = queryOne<{ id: string; variants_json: string | null }>(
      db,
      `SELECT p.id, p.variants_json FROM products p JOIN seller_profiles s ON s.id = p.seller_id
        WHERE p.id = ? AND p.status = 'approved' AND s.status = 'approved' AND s.store_status = 'active'`,
      req.params.productId,
    );
    if (!product) throw notFound('Product not found.');

    let variantId: string | null = null;
    let variantLabel: string | null = null;
    if (body.variantId) {
      const variants = parseProductVariants(product.variants_json);
      const matched = variants.find((v) => v.id === body.variantId);
      if (matched) {
        variantId = matched.id;
        variantLabel = matched.label;
      } else {
        variantId = body.variantId;
        variantLabel = body.variantLabel || null;
      }
    }

    execute(
      db,
      `INSERT INTO wishlist_items (id, user_id, product_id, variant_id, variant_label)
       VALUES (?, ?, ?, ?, ?)
       ON CONFLICT(user_id, product_id) DO UPDATE SET
         variant_id = COALESCE(excluded.variant_id, wishlist_items.variant_id),
         variant_label = COALESCE(excluded.variant_label, wishlist_items.variant_label)`,
      newId('wsh_'),
      req.user!.id,
      product.id,
      variantId,
      variantLabel,
    );
    res.status(201).json({ ok: true });
  });

  router.delete('/wishlist/:productId', (req, res) => {
    execute(db, 'DELETE FROM wishlist_items WHERE user_id = ? AND product_id = ?', req.user!.id, req.params.productId);
    res.json({ ok: true });
  });

  router.get('/recently-viewed', (req, res) => {
    const rows = queryAll<{
      id: string;
      slug: string;
      name: string;
      price_paise: number;
      compare_at_price_paise: number | null;
      image_url: string | null;
      image_alt: string | null;
      seller_name: string;
      stock: number;
      viewed_at: string;
    }>(
      db,
      `SELECT p.id, p.slug, p.name, p.price_paise, p.compare_at_price_paise, rvp.viewed_at,
              s.business_name AS seller_name, (i.quantity - i.reserved_quantity) AS stock,
              (SELECT url FROM product_images pi WHERE pi.product_id = p.id ORDER BY sort_order LIMIT 1) AS image_url,
              (SELECT alt FROM product_images pi WHERE pi.product_id = p.id ORDER BY sort_order LIMIT 1) AS image_alt
         FROM recently_viewed_products rvp
         JOIN products p ON p.id = rvp.product_id AND p.status = 'approved'
         JOIN seller_profiles s ON s.id = p.seller_id AND s.status = 'approved' AND s.store_status = 'active'
         JOIN inventory i ON i.product_id = p.id
        WHERE rvp.user_id = ?
        ORDER BY rvp.viewed_at DESC
        LIMIT 16`,
      req.user!.id,
    );
    res.json({
      items: rows.map((row) => ({
        id: row.id,
        slug: row.slug,
        name: row.name,
        pricePaise: row.price_paise,
        compareAtPricePaise: row.compare_at_price_paise,
        imageUrl: row.image_url,
        imageAlt: row.image_alt,
        sellerName: row.seller_name,
        stock: row.stock,
        available: row.stock > 0,
        viewedAt: row.viewed_at,
      })),
    });
  });

  router.post('/recently-viewed/:productId', (req, res) => {
    const prod = queryOne<{ id: string }>(
      db,
      `SELECT p.id FROM products p JOIN seller_profiles s ON s.id = p.seller_id
        WHERE p.id = ? AND p.status = 'approved' AND s.status = 'approved' AND s.store_status = 'active'`,
      req.params.productId,
    );
    if (!prod) {
      res.json({ ok: false });
      return;
    }
    const now = new Date().toISOString();
    tx(db, () => {
      execute(
        db,
        `INSERT INTO recently_viewed_products (user_id, product_id, viewed_at) VALUES (?, ?, ?)
         ON CONFLICT(user_id, product_id) DO UPDATE SET viewed_at = excluded.viewed_at`,
        req.user!.id,
        prod.id,
        now,
      );
      execute(
        db,
        `DELETE FROM recently_viewed_products
          WHERE user_id = ? AND product_id NOT IN (
            SELECT product_id FROM recently_viewed_products WHERE user_id = ? ORDER BY viewed_at DESC LIMIT 20
          )`,
        req.user!.id,
        req.user!.id,
      );
    });
    res.status(201).json({ ok: true });
  });

  router.delete('/recently-viewed', (req, res) => {
    execute(db, 'DELETE FROM recently_viewed_products WHERE user_id = ?', req.user!.id);
    res.json({ ok: true });
  });

  /* ----------------------------- Coupons & Offers --------------------------- */

  router.get('/coupons', (req, res) => {
    const now = new Date().toISOString();
    const rows = queryAll<{
      id: string;
      code: string;
      description: string;
      type: 'percent' | 'fixed';
      value: number;
      min_order_paise: number;
      max_discount_paise: number | null;
      starts_at: string | null;
      ends_at: string | null;
      per_user_limit: number | null;
      user_used: number;
    }>(
      db,
      `SELECT c.id, c.code, c.description, c.type, c.value, c.min_order_paise, c.max_discount_paise,
              c.starts_at, c.ends_at, c.per_user_limit,
              (SELECT COUNT(*) FROM coupon_redemptions cr WHERE cr.coupon_id = c.id AND cr.user_id = ?) AS user_used
         FROM coupons c
        WHERE c.is_active = 1
          AND (c.starts_at IS NULL OR c.starts_at <= ?)
          AND (c.ends_at IS NULL OR c.ends_at >= ?)
          AND (c.usage_limit IS NULL OR c.used_count < c.usage_limit)
        ORDER BY c.created_at DESC
        LIMIT 20`,
      req.user!.id,
      now,
      now,
    );

    const coupons: AccountCouponItem[] = rows.map((row) => ({
      id: row.id,
      code: row.code,
      description: row.description,
      type: row.type,
      value: row.value,
      minOrderPaise: row.min_order_paise,
      maxDiscountPaise: row.max_discount_paise,
      startsAt: row.starts_at,
      endsAt: row.ends_at,
      perUserLimit: row.per_user_limit,
      userUsedCount: row.user_used,
      remainingForUser: row.per_user_limit !== null ? Math.max(0, row.per_user_limit - row.user_used) : null,
    }));

    const redemptionRows = queryAll<{
      id: string;
      code: string;
      description: string;
      order_number: string;
      discount_paise: number;
      redeemed_at: string;
    }>(
      db,
      `SELECT cr.id, c.code, c.description, o.order_number, o.discount_paise, cr.created_at AS redeemed_at
         FROM coupon_redemptions cr
         JOIN coupons c ON c.id = cr.coupon_id
         JOIN orders o ON o.id = cr.order_id
        WHERE cr.user_id = ?
        ORDER BY cr.created_at DESC
        LIMIT 20`,
      req.user!.id,
    );

    const redemptions: AccountCouponRedemption[] = redemptionRows.map((row) => ({
      id: row.id,
      code: row.code,
      description: row.description,
      orderNumber: row.order_number,
      discountPaise: row.discount_paise,
      redeemedAt: row.redeemed_at,
    }));

    res.json({ coupons, redemptions });
  });

  /* --------------------------------- Reviews -------------------------------- */

  router.post('/reviews', async (req, res) => {
    const input = parse(
      z.object({
        orderItemId: z.string().min(3).max(80),
        rating: z.number().int().min(1).max(5),
        title: z.string().trim().max(120).optional(),
        body: z.string().trim().min(20, 'Write at least 20 characters.').max(2000),
      }),
      req.body,
    );
    const item = queryOne<{
      id: string;
      product_id: string;
      status: string;
      user_id: string;
      order_number: string;
      product_slug: string;
      seller_user: string;
    }>(
      db,
      `SELECT oi.id, oi.product_id, oi.status, o.user_id, o.order_number, p.slug AS product_slug,
              sp.user_id AS seller_user
         FROM order_items oi
         JOIN orders o ON o.id = oi.order_id
         JOIN products p ON p.id = oi.product_id
         JOIN seller_profiles sp ON sp.id = oi.seller_id
        WHERE oi.id = ?`,
      input.orderItemId,
    );
    if (!item || item.user_id !== req.user!.id) throw notFound('Order item not found.');
    if (item.status !== 'delivered') throw conflict('Reviews open after delivery.');
    const existing = queryOne<{ id: string }>(db, 'SELECT id FROM reviews WHERE order_item_id = ?', item.id);
    if (existing) throw conflict('You have already reviewed this item.');
    const id = newId('rev_');
    execute(
      db,
      `INSERT INTO reviews (id, product_id, user_id, order_item_id, rating, title, body)
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
      id,
      item.product_id,
      req.user!.id,
      item.id,
      input.rating,
      input.title || null,
      input.body,
    );
    await notify(db, {
      email: env.email.supportEmail,
      type: 'review_submitted',
      subject: `New ${input.rating}-star review`,
      body: `<p>A verified purchase review was published for ${escapeHtml(item.product_slug)}.</p><p>It can be removed from the admin review queue if it breaches the review policy.</p>`,
      dedupeKey: `review:${id}`,
    });
    res.status(201).json({ id, message: 'Thank you — your review is published with a verified-purchase marker.' });
  });

  /* ------------------------------ Notifications ----------------------------- */

  router.get('/notifications', (req, res) => {
    const category = typeof req.query.category === 'string' ? req.query.category.trim() : 'all';
    const catSql = notificationCategoryWhereSql(category);
    const rows = queryAll<{
      id: string;
      type: string;
      subject: string;
      status: string;
      read_at: string | null;
      created_at: string;
      sent_at: string | null;
    }>(
      db,
      `SELECT id, type, subject, status, read_at, created_at, sent_at
         FROM notifications
        WHERE user_id = ? AND ${catSql}
        ORDER BY created_at DESC
        LIMIT 40`,
      req.user!.id,
    );
    const unreadCount =
      queryOne<{ count: number }>(
        db,
        'SELECT COUNT(*) AS count FROM notifications WHERE user_id = ? AND read_at IS NULL',
        req.user!.id,
      )?.count ?? 0;
    res.json({
      notifications: rows.map((row) => ({
        id: row.id,
        type: row.type,
        category: classifyNotificationCategory(row.type),
        subject: row.subject,
        status: row.status,
        isRead: Boolean(row.read_at),
        readAt: row.read_at,
        createdAt: row.created_at,
        sentAt: row.sent_at,
      })),
      unreadCount,
    });
  });

  router.post('/notifications/:id/read', (req, res) => {
    const row = queryOne<{ id: string; read_at: string | null }>(
      db,
      'SELECT id, read_at FROM notifications WHERE id = ? AND user_id = ?',
      req.params.id,
      req.user!.id,
    );
    if (!row) throw notFound('Notification not found.');
    const now = row.read_at ?? new Date().toISOString();
    if (!row.read_at) {
      execute(db, 'UPDATE notifications SET read_at = ? WHERE id = ? AND user_id = ?', now, row.id, req.user!.id);
    }
    res.json({ ok: true, readAt: now });
  });

  router.post('/notifications/read-all', (req, res) => {
    const now = new Date().toISOString();
    const result = execute(
      db,
      'UPDATE notifications SET read_at = ? WHERE user_id = ? AND read_at IS NULL',
      now,
      req.user!.id,
    );
    res.json({ ok: true, updated: Number(result.changes) });
  });

  /* -------------------------------- Support -------------------------------- */

  router.get('/support', (req, res) => {
    const rows = queryAll<{
      id: string;
      subject: string;
      message: string;
      order_number: string | null;
      status: string;
      created_at: string;
    }>(
      db,
      `SELECT id, subject, message, order_number, status, created_at
         FROM support_tickets
        WHERE user_id = ?
        ORDER BY created_at DESC
        LIMIT 50`,
      req.user!.id,
    );
    res.json({
      tickets: rows.map((row) => ({
        id: row.id,
        reference: row.id.replace('sup_', 'SUP-').slice(0, 14).toUpperCase(),
        subject: row.subject,
        message: row.message,
        orderNumber: row.order_number,
        status: row.status,
        createdAt: row.created_at,
      })),
    });
  });

  const supportLimiter = rateLimit({
    windowMs: 60 * 60_000,
    limit: env.isTest ? 1000 : 12,
    keyGenerator: (req) => req.user?.id ?? clientIp(req),
    standardHeaders: 'draft-8',
    legacyHeaders: false,
    message: { error: { code: 'rate_limited', message: 'Too many support requests. Please email support directly.' } },
  });

  router.post('/support', supportLimiter, async (req, res) => {
    const input = parse(
      z.object({
        subject: z.string().trim().min(3, 'Enter a concise subject.').max(160),
        message: z.string().trim().min(15, 'Add at least 15 characters so the team can help.').max(4000),
        orderNumber: z.string().trim().max(40).optional(),
      }),
      req.body,
    );
    let verifiedOrderNumber: string | null = null;
    if (input.orderNumber) {
      const ownedOrder = queryOne<{ order_number: string }>(
        db,
        'SELECT order_number FROM orders WHERE order_number = ? AND user_id = ?',
        input.orderNumber,
        req.user!.id,
      );
      if (!ownedOrder) {
        throw notFound('Referenced order was not found on this account.');
      }
      verifiedOrderNumber = ownedOrder.order_number;
    }

    const id = newId('sup_');
    const now = new Date().toISOString();
    execute(
      db,
      `INSERT INTO support_tickets (id, user_id, email, name, subject, message, order_number, status, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, 'open', ?)`,
      id,
      req.user!.id,
      req.user!.email,
      req.user!.fullName || req.user!.email,
      input.subject,
      input.message,
      verifiedOrderNumber,
      now,
    );
    await notify(db, {
      email: env.email.supportEmail,
      type: 'support_ticket',
      subject: `Support: ${input.subject}`,
      body: `<p><strong>From:</strong> ${escapeHtml(req.user!.fullName || req.user!.email)} &lt;${escapeHtml(req.user!.email)}&gt;<br/><strong>Order:</strong> ${escapeHtml(verifiedOrderNumber ?? '—')}</p><p>${escapeHtml(input.message)}</p>`,
      dedupeKey: `support:${id}`,
    });
    const reference = id.replace('sup_', 'SUP-').slice(0, 14).toUpperCase();
    res.status(201).json({
      ok: true,
      ticket: {
        id,
        reference,
        subject: input.subject,
        message: input.message,
        orderNumber: verifiedOrderNumber,
        status: 'open',
        createdAt: now,
      },
    });
  });

  return router;
}
