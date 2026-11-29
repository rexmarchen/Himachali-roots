import fs from 'node:fs';
import path from 'node:path';
import type {
  AccountNotificationItem,
  AccountSecurityActivity,
  AccountSessionView,
  OrderInvoiceView,
} from '../../shared/types.js';
import { queryAll, queryOne, type Db } from '../db.js';
import { env } from '../env.js';
import { adminSessionToken, maskIpAddress, sessionPublicId, sessionToken, sha256 } from './auth.js';
import { conflict, notFound } from './http.js';
import { getOrderView } from './orders.js';
import type { Request } from 'express';

/** Escapes `%`, `_`, and `\` so LIKE patterns match literal user search input. */
export function escapeLikePattern(value: string): string {
  return value.replaceAll('\\', '\\\\').replaceAll('%', '\\%').replaceAll('_', '\\_');
}

/** Deletes a previous customer avatar only when stored inside local `/uploads/`. */
export function cleanupOldLocalAvatar(oldUrl: string | null | undefined): void {
  if (!oldUrl || !oldUrl.startsWith('/uploads/')) return;
  const baseName = path.basename(oldUrl);
  if (!baseName) return;
  const resolved = path.join(env.uploadDir, baseName);
  try {
    if (fs.existsSync(resolved)) fs.unlinkSync(resolved);
  } catch {
    // Ignore stale/missing files safely.
  }
}

/** Maps internal notification `type` strings to customer inbox filter categories. */
export function classifyNotificationCategory(
  type: string,
): AccountNotificationItem['category'] {
  const t = type.toLowerCase();
  if (t.includes('return') || t.includes('refund') || t.includes('cancel')) return 'returns';
  if (t.includes('ship') || t.includes('deliver') || t.includes('awb') || t.includes('track')) return 'shipping';
  if (t.includes('order') || t.includes('cod') || t.includes('payment')) return 'orders';
  if (
    t.includes('password') ||
    t.includes('mfa') ||
    t.includes('verify') ||
    t.includes('deletion') ||
    t.includes('auth') ||
    t.includes('security')
  ) {
    return 'security';
  }
  if (t.includes('promo') || t.includes('newsletter') || t.includes('campaign') || t.includes('offer')) {
    return 'promotions';
  }
  return 'general';
}

export function notificationCategoryWhereSql(category: string | undefined): string {
  switch (category) {
    case 'returns':
      return "(LOWER(type) LIKE '%return%' OR LOWER(type) LIKE '%refund%' OR LOWER(type) LIKE '%cancel%')";
    case 'shipping':
      return "(LOWER(type) LIKE '%ship%' OR LOWER(type) LIKE '%deliver%' OR LOWER(type) LIKE '%awb%' OR LOWER(type) LIKE '%track%')";
    case 'orders':
      return "(LOWER(type) LIKE '%order%' OR LOWER(type) LIKE '%cod%' OR LOWER(type) LIKE '%payment%')";
    case 'security':
      return "(LOWER(type) LIKE '%password%' OR LOWER(type) LIKE '%mfa%' OR LOWER(type) LIKE '%verify%' OR LOWER(type) LIKE '%deletion%' OR LOWER(type) LIKE '%auth%' OR LOWER(type) LIKE '%security%')";
    case 'promotions':
      return "(LOWER(type) LIKE '%promo%' OR LOWER(type) LIKE '%newsletter%' OR LOWER(type) LIKE '%campaign%' OR LOWER(type) LIKE '%offer%')";
    default:
      return '1 = 1';
  }
}

/** Maps the 8 customer Orders tabs strictly onto real order + fulfilment states. */
export function orderTabFilterSql(statusTab: string | undefined): string {
  switch (statusTab) {
    case 'processing':
      return "o.status IN ('pending_payment','pending_cod_confirmation')";
    case 'confirmed':
      return "(o.status IN ('paid','confirmed') AND NOT EXISTS (SELECT 1 FROM seller_orders so WHERE so.order_id = o.id AND so.status IN ('shipped','delivered')))";
    case 'shipped':
      return "((o.status = 'partially_fulfilled' OR EXISTS (SELECT 1 FROM order_fulfilments ofu WHERE ofu.order_id = o.id AND ofu.status IN ('shipped','picked_up','in_transit','shiprocket_order_created','ready_to_ship','awb_assigned','pickup_scheduled','external_order_placed')) OR EXISTS (SELECT 1 FROM seller_orders so WHERE so.order_id = o.id AND so.status = 'shipped')) AND NOT EXISTS (SELECT 1 FROM order_fulfilments ofu WHERE ofu.order_id = o.id AND ofu.status = 'out_for_delivery'))";
    case 'out_for_delivery':
      return "EXISTS (SELECT 1 FROM order_fulfilments ofu WHERE ofu.order_id = o.id AND ofu.status = 'out_for_delivery')";
    case 'delivered':
      return "o.status = 'fulfilled'";
    case 'cancelled':
      return "o.status IN ('cancelled','expired')";
    case 'returns':
      return "(o.status IN ('partially_refunded','refunded') OR EXISTS (SELECT 1 FROM return_requests rr WHERE rr.order_id = o.id))";
    default:
      return '1 = 1';
  }
}

export function parseDeviceLabel(userAgent: string | null | undefined): string {
  if (!userAgent || !userAgent.trim()) return 'Web session';
  const ua = userAgent;
  if (ua.includes('Expo') || ua.includes('okhttp') || ua.includes('DearHillsMobile')) return 'Dear Hills Android App';

  let browser = 'Browser';
  if (ua.includes('Edg/')) browser = 'Microsoft Edge';
  else if (ua.includes('OPR/') || ua.includes('Opera')) browser = 'Opera';
  else if (ua.includes('Chrome/') && !ua.includes('Edg/')) browser = 'Chrome';
  else if (ua.includes('Firefox/')) browser = 'Firefox';
  else if (ua.includes('Safari/') && !ua.includes('Chrome/')) browser = 'Safari';

  let os = '';
  if (ua.includes('Windows')) os = 'Windows';
  else if (ua.includes('Android')) os = 'Android';
  else if (ua.includes('iPhone') || ua.includes('iPad')) os = 'iOS';
  else if (ua.includes('Macintosh') || ua.includes('Mac OS')) os = 'macOS';
  else if (ua.includes('Linux')) os = 'Linux';

  return os ? `${browser} on ${os}` : browser;
}

const AUDIT_ACTIVITY_LABELS: Record<string, string> = {
  'auth.signin': 'Signed in with email and password',
  'auth.signin.failed': 'Failed sign-in attempt',
  'auth.signin.disabled': 'Blocked sign-in on disabled account',
  'auth.signout': 'Signed out',
  'auth.mfa.signin': 'Signed in with two-step verification',
  'auth.mfa.step_up': 'Completed security step-up verification',
  'auth.mfa.enabled': 'Enabled two-step verification',
  'auth.mfa.disabled': 'Disabled two-step verification',
  'auth.google.signin': 'Signed in with Google',
  'auth.google.register': 'Account created with Google',
  'auth.google.link': 'Linked Google sign-in',
  'auth.google.unlink': 'Removed Google sign-in',
  'auth.password.changed': 'Password updated',
  'auth.password.reset': 'Password reset',
  'auth.email.changed': 'Confirmed updated email address',
  'auth.session.revoked': 'Revoked an active device session',
  'auth.sessions.revoked_all': 'Signed out of all devices',
  'account.email.change_requested': 'Requested email address change',
  'account.avatar.updated': 'Updated profile photograph',
  'account.deletion_requested': 'Recorded account deletion request',
};

export function listCustomerSessionsAndActivity(
  db: Db,
  userId: string,
  req: Request,
): { sessions: AccountSessionView[]; activity: AccountSecurityActivity[] } {
  const now = new Date().toISOString();
  const currentStdHash = sessionToken(req) ? sha256(sessionToken(req)!) : null;
  const currentAdmHash = adminSessionToken(req) ? sha256(adminSessionToken(req)!) : null;

  const sessionRows = queryAll<{
    token_hash: string;
    scope: 'standard' | 'admin';
    mfa_verified_at: string | null;
    user_agent: string | null;
    ip_masked: string | null;
    created_at: string;
    last_seen_at: string;
    expires_at: string;
  }>(
    db,
    `SELECT token_hash, scope, mfa_verified_at, user_agent, ip_masked, created_at,
            COALESCE(last_seen_at, created_at) AS last_seen_at, expires_at
       FROM sessions
      WHERE user_id = ? AND expires_at > ?
      ORDER BY COALESCE(last_seen_at, created_at) DESC
      LIMIT 25`,
    userId,
    now,
  );

  const sessions: AccountSessionView[] = sessionRows.map((row) => ({
    id: sessionPublicId(row.token_hash),
    scope: row.scope,
    isCurrent: row.token_hash === currentStdHash || row.token_hash === currentAdmHash,
    deviceLabel: parseDeviceLabel(row.user_agent),
    ipMasked: row.ip_masked ?? null,
    mfaVerified: Boolean(row.mfa_verified_at),
    createdAt: row.created_at,
    lastSeenAt: row.last_seen_at,
    expiresAt: row.expires_at,
  }));

  const auditRows = queryAll<{
    id: string;
    action: string;
    ip_address: string | null;
    created_at: string;
  }>(
    db,
    `SELECT id, action, ip_address, created_at
       FROM audit_logs
      WHERE entity_type = 'user' AND entity_id = ?
        AND (action LIKE 'auth.%' OR action LIKE 'account.%')
      ORDER BY created_at DESC
      LIMIT 15`,
    userId,
  );

  const activity: AccountSecurityActivity[] = auditRows.map((row) => ({
    id: row.id,
    action: row.action,
    label: AUDIT_ACTIVITY_LABELS[row.action] ?? row.action.replaceAll('.', ' '),
    ipMasked: maskIpAddress(row.ip_address),
    createdAt: row.created_at,
  }));

  return { sessions, activity };
}

export function buildCustomerOrderInvoice(
  db: Db,
  orderId: string,
  userId: string,
): OrderInvoiceView {
  const row = queryOne<{ id: string; user_id: string }>(
    db,
    'SELECT id, user_id FROM orders WHERE id = ?',
    orderId,
  );
  if (!row || row.user_id !== userId) throw notFound('Order not found.');
  const view = getOrderView(db, row.id);
  if (view.status === 'pending_payment' || view.status === 'expired') {
    throw conflict('Invoice is available once an order is paid or confirmed.');
  }
  return {
    invoiceNumber: `DH-INV-${view.orderNumber}`,
    orderNumber: view.orderNumber,
    issuedAt: view.confirmedAt ?? view.paidAt ?? view.placedAt,
    status: view.status,
    paymentMethod: view.paymentMethod ?? 'razorpay',
    paymentStatus: view.payment?.status ?? null,
    providerPaymentId: view.payment?.providerPaymentId ?? null,
    billingName: view.shippingAddress.fullName || 'Dear Hills Customer',
    billingEmail: view.email,
    shippingAddress: view.shippingAddress,
    sellerSections: view.sellerOrders.map((so) => ({
      reference: so.reference,
      sellerName: so.sellerName,
      items: so.items.map((item) => ({
        name: item.name,
        sku: item.sku,
        variantLabel: item.variantLabel ?? null,
        quantity: item.quantity,
        unitPricePaise: item.unitPricePaise,
        lineSubtotalPaise: item.lineSubtotalPaise,
        taxPaise: 0,
      })),
      subtotalPaise: so.subtotalPaise,
      shippingPaise: so.shippingPaise,
      discountPaise: so.discountPaise,
      taxPaise: so.taxPaise,
      totalPaise: so.totalPaise,
    })),
    subtotalPaise: view.subtotalPaise,
    discountPaise: view.discountPaise,
    shippingPaise: view.shippingPaise,
    codFeePaise: view.codFeePaise ?? 0,
    taxPaise: view.taxPaise,
    totalPaise: view.totalPaise,
    couponCode: view.couponCode,
  };
}
