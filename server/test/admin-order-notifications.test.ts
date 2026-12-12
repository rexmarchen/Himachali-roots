import { afterAll, beforeEach, describe, expect, it } from 'vitest';
import { closeDb, execute, queryOne, type Db } from '../db.js';
import { env } from '../env.js';
import { markOrderPaid, notifyOrderPaid } from '../lib/orders.js';
import {
  ADDRESS,
  IDS,
  addToCart,
  checkout,
  login,
  mutate,
  resetDb,
  seedFixtures,
  setupTestApp,
} from './helpers.js';

describe('Admin order notification & email alerts on checkout', () => {
  let ctx: ReturnType<typeof setupTestApp>;
  let db: Db;

  beforeEach(() => {
    ctx = setupTestApp();
    db = ctx.db;
    resetDb(db);
    seedFixtures(db);
  });

  afterAll(() => {
    closeDb();
  });

  it('notifies admin via email and admin overview when a COD order is placed', async () => {
    execute(db, 'UPDATE products SET is_demo = 0, price_paise = 65000 WHERE id = ?', IDS.product);
    const buyer = await login(ctx.app, 'customer@test.local');
    await addToCart(ctx.app, buyer, IDS.product, 1);

    const res = await mutate(buyer.post('/api/checkout')).send({
      address: ADDRESS,
      paymentMethod: 'cod',
      idempotencyKey: 'test-admin-notif-cod-1',
    });
    expect(res.status).toBe(201);

    const orderId = res.body.order.id as string;
    const orderNumber = res.body.order.orderNumber as string;

    const adminNotif = queryOne<{ email: string; type: string; subject: string; dedupe_key: string }>(
      db,
      "SELECT email, type, subject, dedupe_key FROM notifications WHERE type = 'admin_new_order' AND dedupe_key = ?",
      `admin-order:cod:${orderId}`,
    );
    expect(adminNotif).toBeTruthy();
    expect(adminNotif!.email).toBe(env.email.adminNotificationEmail);
    expect(adminNotif!.subject).toContain(orderNumber);
    expect(adminNotif!.subject).toContain('Cash on Delivery');

    const admin = await login(ctx.app, 'admin@test.local');
    const overview = await admin.get('/api/admin/overview').expect(200);
    expect(overview.body.metrics.pending_cod_confirmations).toBeGreaterThanOrEqual(1);
    expect(
      (overview.body.recentOrders as Array<{ orderNumber: string }>).some((o) => o.orderNumber === orderNumber),
    ).toBe(true);
  });

  it('notifies admin via email when an online order payment is confirmed', async () => {
    const buyer = await login(ctx.app, 'customer@test.local');
    await addToCart(ctx.app, buyer, IDS.product, 1);

    const res = await checkout(ctx.app, buyer, { address: ADDRESS });
    expect(res.status).toBe(201);

    const orderId = res.body.order.id as string;
    const orderNumber = res.body.order.orderNumber as string;
    const totalPaise = res.body.order.totalPaise as number;

    markOrderPaid(db, {
      orderId,
      provider: 'razorpay',
      providerEventId: `test-paid:${orderId}`,
      providerPaymentId: `pay_test_${orderId.slice(-8)}`,
      amountPaise: totalPaise,
      method: 'upi',
      summary: { test: true },
    });
    await notifyOrderPaid(db, orderId);

    const adminNotif = queryOne<{ email: string; type: string; subject: string; dedupe_key: string }>(
      db,
      "SELECT email, type, subject, dedupe_key FROM notifications WHERE type = 'admin_new_order' AND dedupe_key = ?",
      `admin-order:paid:${orderId}`,
    );
    expect(adminNotif).toBeTruthy();
    expect(adminNotif!.email).toBe(env.email.adminNotificationEmail);
    expect(adminNotif!.subject).toContain(orderNumber);
    expect(adminNotif!.subject).toContain('Online Paid');
  });
});
