import fs from 'node:fs';
import path from 'node:path';
import sharp from 'sharp';
import request from 'supertest';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { execute, queryOne } from '../db.js';
import { env } from '../env.js';
import { hashPassword, NO_PASSWORD_MARKER, verifyPassword } from '../lib/auth.js';
import { ADDRESS, IDS, login, mutate, paidOrder, resetDb, seedFixtures, setupTestApp, TEST_PASSWORD } from './helpers.js';

describe('customer account dashboard APIs & security', () => {
  let ctx: ReturnType<typeof setupTestApp>;
  const uploadedFilesToCleanup: string[] = [];

  beforeEach(() => {
    ctx = setupTestApp();
    resetDb(ctx.db);
    seedFixtures(ctx.db);
  });

  afterEach(() => {
    for (const url of uploadedFilesToCleanup.splice(0)) {
      if (!url.startsWith('/uploads/')) continue;
      const diskPath = path.join(env.uploadDir, path.basename(url));
      try {
        if (fs.existsSync(diskPath)) fs.unlinkSync(diskPath);
      } catch {
        // ignore cleanup errors in tests
      }
    }
  });

  it('rejects unauthenticated requests across all customer account routes', async () => {
    const endpoints: Array<['get' | 'post' | 'patch' | 'delete', string]> = [
      ['get', '/api/account'],
      ['patch', '/api/account'],
      ['get', '/api/account/orders'],
      ['get', '/api/account/orders/PR-FAKE/invoice'],
      ['post', '/api/account/orders/PR-FAKE/buy-again'],
      ['get', '/api/account/payments'],
      ['get', '/api/account/requests'],
      ['get', '/api/account/recently-viewed'],
      ['delete', '/api/account/recently-viewed'],
      ['get', '/api/account/coupons'],
      ['get', '/api/account/notifications'],
      ['post', '/api/account/notifications/read-all'],
      ['get', '/api/account/support'],
      ['post', '/api/account/support'],
      ['get', '/api/account/sessions'],
      ['post', '/api/account/sessions/logout-all'],
      ['post', '/api/account/email-change'],
    ];

    for (const [method, url] of endpoints) {
      const req = request(ctx.app)[method](url);
      if (method !== 'get') mutate(req);
      const res = await req.send({});
      expect(res.status, `${method.toUpperCase()} ${url} should reject guest`).toBe(401);
    }
  });

  it('updates personal profile, validates Indian mobile numbers, and manages avatar upload cleanup', async () => {
    const agent = await login(ctx.app, 'customer@test.local');

    const badPhone = await mutate(agent.patch('/api/account')).send({
      fullName: 'Aarav Sharma',
      phone: '12345',
      marketingConsent: true,
    });
    expect(badPhone.status).toBe(400);

    const updated = await mutate(agent.patch('/api/account')).send({
      fullName: 'Aarav Sharma',
      phone: '9876543210',
      marketingConsent: true,
    });
    expect(updated.status).toBe(200);

    const png1 = await sharp({
      create: { width: 8, height: 8, channels: 3, background: { r: 16, g: 25, b: 24 } },
    })
      .png()
      .toBuffer();

    const upload1 = await mutate(agent.post('/api/account/avatar')).attach('file', png1, 'avatar1.png');
    expect(upload1.status).toBe(201);
    expect(upload1.body.avatarUrl).toMatch(/^\/uploads\//);
    const firstUrl = upload1.body.avatarUrl as string;
    uploadedFilesToCleanup.push(firstUrl);
    const firstDisk = path.join(env.uploadDir, path.basename(firstUrl));
    expect(fs.existsSync(firstDisk)).toBe(true);

    const overview = await agent.get('/api/account');
    expect(overview.status).toBe(200);
    expect(overview.body.profile.fullName).toBe('Aarav Sharma');
    expect(overview.body.profile.phone).toBe('9876543210');
    expect(overview.body.profile.phoneVerified).toBe(false);
    expect(overview.body.profile.avatarUrl).toBe(firstUrl);
    expect(overview.body.profile.hasPassword).toBe(true);
    expect(overview.body.profile.authProviders).toEqual([]);

    // Uploading a second avatar cleans up the first local file
    const upload2 = await mutate(agent.post('/api/account/avatar')).attach('file', png1, 'avatar2.png');
    expect(upload2.status).toBe(201);
    const secondUrl = upload2.body.avatarUrl as string;
    uploadedFilesToCleanup.push(secondUrl);
    expect(secondUrl).not.toBe(firstUrl);
    expect(fs.existsSync(firstDisk)).toBe(false);
    expect(fs.existsSync(path.join(env.uploadDir, path.basename(secondUrl)))).toBe(true);

    // Deleting avatar removes file & clears profile column
    const delRes = await mutate(agent.delete('/api/account/avatar')).send();
    expect(delRes.status).toBe(200);
    expect(fs.existsSync(path.join(env.uploadDir, path.basename(secondUrl)))).toBe(false);

    const afterDel = await agent.get('/api/account');
    expect(afterDel.body.profile.avatarUrl).toBeNull();
  });

  it('completes verified email change cleanly and blocks wrong password or duplicate email', async () => {
    const agent = await login(ctx.app, 'customer@test.local');

    const badPass = await mutate(agent.post('/api/account/email-change')).send({
      newEmail: 'new.customer@test.local',
      currentPassword: 'WrongPassword1!',
    });
    expect(badPass.status).toBe(401);

    const dupEmail = await mutate(agent.post('/api/account/email-change')).send({
      newEmail: 'other@test.local',
      currentPassword: TEST_PASSWORD,
    });
    expect(dupEmail.status).toBe(409);

    const changeRes = await mutate(agent.post('/api/account/email-change')).send({
      newEmail: 'updated.customer@test.local',
      currentPassword: TEST_PASSWORD,
    });
    expect(changeRes.status).toBe(200);
    expect(changeRes.body.pendingEmail).toBe('updated.customer@test.local');
    expect(typeof changeRes.body.devVerifyUrl).toBe('string');

    const overviewBefore = await agent.get('/api/account');
    expect(overviewBefore.body.profile.email).toBe('customer@test.local');
    expect(overviewBefore.body.profile.pendingEmail).toBe('updated.customer@test.local');

    const verifyToken = new URL(changeRes.body.devVerifyUrl as string).searchParams.get('token');
    expect(verifyToken).toBeTruthy();

    const verifyRes = await mutate(agent.post('/api/auth/verify-email')).send({ token: verifyToken });
    expect(verifyRes.status).toBe(200);

    const overviewAfter = await agent.get('/api/account');
    expect(overviewAfter.body.profile.email).toBe('updated.customer@test.local');
    expect(overviewAfter.body.profile.pendingEmail).toBeNull();
    expect(overviewAfter.body.profile.emailVerified).toBe(true);
  });

  it('supports password updates with session rotation and Google-only initial password setup', async () => {
    const session1 = await login(ctx.app, 'customer@test.local');
    const session2 = await login(ctx.app, 'customer@test.local');

    const res = await mutate(session1.post('/api/account/password')).send({
      currentPassword: TEST_PASSWORD,
      newPassword: 'BrandNewPassword2026',
    });
    expect(res.status).toBe(200);

    // session1 stays signed in cleanly while session2 is invalidated
    const check1 = await session1.get('/api/account');
    const check2 = await session2.get('/api/account');
    expect(check1.status).toBe(200);
    expect(check2.status).toBe(401);

    // Google-only user (NO_PASSWORD_MARKER) can set initial password without supplying currentPassword
    const googleUserId = 'usr_google_only_acct';
    execute(
      ctx.db,
      'INSERT INTO users (id, email, password_hash, email_verified) VALUES (?, ?, ?, 1)',
      googleUserId,
      'googleuser@test.local',
      NO_PASSWORD_MARKER,
    );
    execute(ctx.db, 'INSERT INTO profiles (id, full_name) VALUES (?, ?)', googleUserId, 'Google Shopper');
    execute(ctx.db, "INSERT INTO user_roles (user_id, role) VALUES (?, 'customer')", googleUserId);
    execute(
      ctx.db,
      `INSERT INTO auth_identities (id, user_id, provider, provider_user_id, provider_email)
       VALUES ('aid_test_1', ?, 'google', 'sub_test_google', 'googleuser@test.local')`,
      googleUserId,
    );

    const gAgent = request.agent(ctx.app);
    const { createSession, SESSION_COOKIE } = await import('../lib/auth.js');
    const rawToken = createSession(ctx.db, googleUserId, { scope: 'standard' });
    gAgent.jar.setCookie(`${SESSION_COOKIE}=${rawToken}; Path=/`);

    const gOverview = await gAgent.get('/api/account');
    expect(gOverview.status).toBe(200);
    expect(gOverview.body.profile.hasPassword).toBe(false);
    expect(gOverview.body.profile.authProviders).toContain('google');

    const setPw = await mutate(gAgent.post('/api/account/password')).send({
      newPassword: 'GoogleFallback2026!',
    });
    expect(setPw.status).toBe(200);

    const stored = queryOne<{ password_hash: string }>(ctx.db, 'SELECT password_hash FROM users WHERE id = ?', googleUserId);
    expect(verifyPassword('GoogleFallback2026!', stored!.password_hash)).toBe(true);
  });

  it('enforces address validation, default toggle, landmark/country support, and strict ownership IDOR', async () => {
    const custA = await login(ctx.app, 'customer@test.local');
    const custB = await login(ctx.app, 'other@test.local');

    const invalidPin = await mutate(custA.post('/api/account/addresses')).send({
      ...ADDRESS,
      pincode: '000123',
    });
    expect(invalidPin.status).toBe(400);

    const created1 = await mutate(custA.post('/api/account/addresses')).send({
      ...ADDRESS,
      label: 'Home',
      landmark: 'Near Mall Road Gate',
    });
    expect(created1.status).toBe(201);
    const id1 = created1.body.id as string;

    const created2 = await mutate(custA.post('/api/account/addresses')).send({
      ...ADDRESS,
      label: 'Work',
      line1: '18 Ridge Complex',
      pincode: '171001',
      isDefault: false,
    });
    expect(created2.status).toBe(201);
    const id2 = created2.body.id as string;

    // Customer B cannot modify or delete Customer A's address
    const bPatch = await mutate(custB.patch(`/api/account/addresses/${id1}`)).send({ ...ADDRESS, label: 'Hacked' });
    const bDel = await mutate(custB.delete(`/api/account/addresses/${id1}`)).send();
    const bDef = await mutate(custB.post(`/api/account/addresses/${id1}/default`)).send();
    expect(bPatch.status).toBe(404);
    expect(bDel.status).toBe(404);
    expect(bDef.status).toBe(404);

    // Switch default to Work address
    const setDef = await mutate(custA.post(`/api/account/addresses/${id2}/default`)).send();
    expect(setDef.status).toBe(200);

    const list = await custA.get('/api/account/addresses');
    expect(list.status).toBe(200);
    expect(list.body.addresses).toHaveLength(2);
    const workAddr = list.body.addresses.find((a: { id: string }) => a.id === id2);
    const homeAddr = list.body.addresses.find((a: { id: string }) => a.id === id1);
    expect(workAddr.isDefault).toBe(true);
    expect(homeAddr.isDefault).toBe(false);
    expect(homeAddr.landmark).toBe('Near Mall Road Gate');
    expect(homeAddr.country).toBe('India');
  });

  it('tracks wishlist with variant labels and manages recently viewed history privately', async () => {
    const custA = await login(ctx.app, 'customer@test.local');
    const custB = await login(ctx.app, 'other@test.local');

    const saveWish = await mutate(custA.post(`/api/account/wishlist/${IDS.product}`)).send({
      variantId: 'var_indigo',
      variantLabel: 'Indigo / Free Size',
    });
    expect(saveWish.status).toBe(201);

    const wishList = await custA.get('/api/account/wishlist');
    expect(wishList.status).toBe(200);
    expect(wishList.body.items).toHaveLength(1);
    expect(wishList.body.items[0].variantLabel).toBe('Indigo / Free Size');

    // Record recently viewed for A and B separately
    expect((await mutate(custA.post(`/api/account/recently-viewed/${IDS.product}`)).send()).status).toBe(201);
    expect((await mutate(custA.post(`/api/account/recently-viewed/${IDS.product2}`)).send()).status).toBe(201);
    expect((await mutate(custB.post(`/api/account/recently-viewed/${IDS.product}`)).send()).status).toBe(201);

    const rvA = await custA.get('/api/account/recently-viewed');
    expect(rvA.body.items).toHaveLength(2);

    // Clearing A's browsing history does not touch B's history
    expect((await mutate(custA.delete('/api/account/recently-viewed')).send()).status).toBe(200);
    expect((await custA.get('/api/account/recently-viewed')).body.items).toHaveLength(0);
    expect((await custB.get('/api/account/recently-viewed')).body.items).toHaveLength(1);
  });

  it('filters/paginates orders, generates safe invoices, executes buy-again, and enforces IDOR boundaries', async () => {
    const custA = await login(ctx.app, 'customer@test.local');
    const custB = await login(ctx.app, 'other@test.local');

    const ordA1 = await paidOrder(ctx.app, custA, IDS.product);
    const ordA2 = await paidOrder(ctx.app, custA, IDS.product2);
    const ordB1 = await paidOrder(ctx.app, custB, IDS.product);

    // Add internal external source URL on item to ensure customer invoice never exposes supplier metadata
    execute(
      ctx.db,
      `UPDATE order_items SET sourcing_cost_snapshot_paise = 9182736 WHERE order_id IN (SELECT id FROM orders WHERE order_number = ?)`, ordA1.orderNumber);
    execute(ctx.db, `UPDATE seller_orders SET commission_paise = 7182936 WHERE order_id IN (SELECT id FROM orders WHERE order_number = ?)`, ordA1.orderNumber);
    execute(ctx.db, `UPDATE order_fulfilments SET external_supplier_name = 'SecretSupplierCorp' WHERE order_id IN (SELECT id FROM orders WHERE order_number = ?)`, ordA1.orderNumber);

    const allOrdersA = await custA.get('/api/account/orders?page=1&pageSize=1&sort=highest');
    expect(allOrdersA.status).toBe(200);
    expect(allOrdersA.body.total).toBe(2);
    expect(allOrdersA.body.totalPages).toBe(2);
    expect(allOrdersA.body.items[0].orderNumber).toBe(ordA1.orderNumber);
    expect(allOrdersA.body.items[0].itemsPreview.length).toBeGreaterThan(0);

    // Escaped LIKE query with % should return zero accidental wildcard matches
    const likeEscape = await custA.get('/api/account/orders?q=%25');
    expect(likeEscape.status).toBe(200);
    expect(likeEscape.body.items).toHaveLength(0);

    // Search by exact order number
    const byNum = await custA.get(`/api/account/orders?q=${encodeURIComponent(ordA2.orderNumber)}`);
    expect(byNum.body.items).toHaveLength(1);
    expect(byNum.body.items[0].orderNumber).toBe(ordA2.orderNumber);

    // Invoice check (never exposes supplier links)
    const invoiceRes = await custA.get(`/api/account/orders/${ordA1.orderNumber}/invoice`);
    expect(invoiceRes.status).toBe(200);
    expect(invoiceRes.body.invoice.orderNumber).toBe(ordA1.orderNumber);
    const invStr = JSON.stringify(invoiceRes.body);
    expect(invStr).not.toContain('SecretSupplierCorp');
    expect(invStr).not.toContain('9182736');
    expect(invStr).not.toContain('7182936');

    // IDOR: Customer B cannot access Customer A's order, invoice, or buy-again
    expect((await custB.get(`/api/account/orders/${ordA1.orderNumber}`)).status).toBe(404);
    expect((await custB.get(`/api/account/orders/${ordA1.orderNumber}/invoice`)).status).toBe(404);
    expect((await mutate(custB.post(`/api/account/orders/${ordA1.orderNumber}/buy-again`)).send()).status).toBe(404);
    // And Customer A does not see B's order in lists
    const listA = await custA.get('/api/account/orders?page=1&pageSize=25');
    expect(listA.body.items.some((x: { orderNumber: string }) => x.orderNumber === ordB1.orderNumber)).toBe(false);

    // Buy again re-adds items to customer cart
    const buyAgain = await mutate(custA.post(`/api/account/orders/${ordA1.orderNumber}/buy-again`)).send();
    expect(buyAgain.status).toBe(200);
    expect(buyAgain.body.ok).toBe(true);
    expect(buyAgain.body.addedCount).toBe(1);
  });

  it('surfaces payments, return eligibility, return requests, refunds, coupons, notifications, sessions, support, and deletion checks', async () => {
    const custA = await login(ctx.app, 'customer@test.local');
    const custB = await login(ctx.app, 'other@test.local');

    const ord = await paidOrder(ctx.app, custA, IDS.product);
    // Deliver seller order so return eligibility opens
    const row = queryOne<{ id: string }>(
      ctx.db,
      `SELECT so.id FROM seller_orders so JOIN orders o ON o.id = so.order_id WHERE o.order_number = ?`,
      ord.orderNumber,
    );
    execute(
      ctx.db,
      `UPDATE orders SET status = 'fulfilled' WHERE order_number = ?`,
      ord.orderNumber,
    );
    execute(
      ctx.db,
      `UPDATE seller_orders SET status = 'delivered', delivered_at = datetime('now') WHERE id = ?`,
      row!.id,
    );
    execute(
      ctx.db,
      `UPDATE order_items SET status = 'delivered' WHERE seller_order_id = ?`,
      row!.id,
    );

    // Eligible order appears in /requests
    const reqsBefore = await custA.get('/api/account/requests');
    expect(reqsBefore.status).toBe(200);
    expect(reqsBefore.body.eligibleOrders).toHaveLength(1);
    expect(reqsBefore.body.eligibleOrders[0].orderNumber).toBe(ord.orderNumber);

    // Submit return request
    const retRes = await mutate(custA.post(`/api/account/orders/${ord.orderNumber}/returns`)).send({
      sellerOrderId: row!.id,
      reason: 'Damaged weaving edge',
      description: 'Loose thread along border on unboxing.',
    });
    expect(retRes.status).toBe(201);

    const payments = await custA.get('/api/account/payments');
    expect(payments.status).toBe(200);
    expect(payments.body.payments).toHaveLength(1);
    expect(payments.body.payments[0].orderNumber).toBe(ord.orderNumber);

    // Coupons & user-specific redemptions
    execute(
      ctx.db,
      `INSERT INTO coupons (id, code, description, type, value, min_order_paise, is_active, starts_at, ends_at, per_user_limit)
       VALUES ('cpn_live', 'HIMALAYA10', '10% off winter loom collection', 'percent', 10, 50000, 1, '2020-01-01T00:00:00.000Z', '2099-01-01T00:00:00.000Z', 2)`,
    );
    execute(
      ctx.db,
      `INSERT INTO coupons (id, code, description, type, value, min_order_paise, is_active, ends_at)
       VALUES ('cpn_dead', 'OLDEXPIRED', 'Expired code', 'fixed', 5000, 0, 1, '2020-01-01T00:00:00.000Z')`,
    );
    const cpnRes = await custA.get('/api/account/coupons');
    expect(cpnRes.status).toBe(200);
    expect(cpnRes.body.coupons.map((c: { code: string }) => c.code)).toEqual(['HIMALAYA10']);

    // Notifications category filters + mark read + IDOR
    execute(
      ctx.db,
      `INSERT INTO notifications (id, user_id, email, type, subject, body, status)
       VALUES ('ntf_a1', ?, 'customer@test.local', 'order_shipped', 'Order shipped', '<p>Dispatched</p>', 'sent'),
              ('ntf_a2', ?, 'customer@test.local', 'password_reset', 'Password changed', '<p>Security alert</p>', 'sent'),
              ('ntf_b1', ?, 'other@test.local', 'order_paid', 'Other customer', '<p>Private</p>', 'sent')`,
      IDS.customer,
      IDS.customer,
      IDS.otherCustomer,
    );
    const secNotifs = await custA.get('/api/account/notifications?category=security');
    expect(secNotifs.status).toBe(200);
    expect(secNotifs.body.notifications.every((n: { category: string }) => n.category === 'security')).toBe(true);

    expect((await mutate(custB.post('/api/account/notifications/ntf_a1/read')).send()).status).toBe(404);
    expect((await mutate(custA.post('/api/account/notifications/ntf_a1/read')).send()).status).toBe(200);
    expect((await mutate(custA.post('/api/account/notifications/read-all')).send()).status).toBe(200);

    const afterReadAll = await custA.get('/api/account/notifications?category=all');
    expect(afterReadAll.body.unreadCount).toBe(0);

    // Support tickets & order ownership validation
    const badOrderTicket = await mutate(custB.post('/api/account/support')).send({
      subject: 'Trying another customer order',
      orderNumber: ord.orderNumber,
      message: 'Attempting to view order owned by customer A.',
    });
    expect(badOrderTicket.status).toBe(404);

    const goodTicket = await mutate(custA.post('/api/account/support')).send({
      subject: 'Question about return pickup',
      orderNumber: ord.orderNumber,
      message: 'Please share when courier pickup for my return will happen.',
    });
    expect(goodTicket.status).toBe(201);
    expect(goodTicket.body.ticket.reference).toMatch(/^SUP-/);
    expect((await custB.get('/api/account/support')).body.tickets).toHaveLength(0);

    // Active sessions never expose token_hash; revoke & logout-all work
    const extraSession = await login(ctx.app, 'customer@test.local');
    const sessRes = await custA.get('/api/account/sessions');
    expect(sessRes.status).toBe(200);
    expect(sessRes.body.sessions.length).toBeGreaterThanOrEqual(2);
    expect(JSON.stringify(sessRes.body)).not.toContain('token_hash');
    const otherSess = sessRes.body.sessions.find((s: { isCurrent: boolean }) => !s.isCurrent);
    expect(otherSess).toBeTruthy();
    expect((await mutate(custA.delete(`/api/account/sessions/${otherSess.id}`)).send()).status).toBe(200);
    expect((await extraSession.get('/api/account')).status).toBe(401);

    // Deletion request enforces password & DELETE confirmation when provided
    const badDel = await mutate(custA.post('/api/account/deletion-request')).send({
      confirmation: 'NOPE',
      currentPassword: TEST_PASSWORD,
    });
    expect(badDel.status).toBe(400);

    const wrongPwDel = await mutate(custA.post('/api/account/deletion-request')).send({
      confirmation: 'DELETE',
      currentPassword: 'WrongPassword1!',
    });
    expect(wrongPwDel.status).toBe(401);

    const okDel = await mutate(custA.post('/api/account/deletion-request')).send({
      confirmation: 'DELETE',
      currentPassword: TEST_PASSWORD,
      reason: 'Closing test account',
    });
    expect(okDel.status).toBe(200);
    expect(okDel.body.ok).toBe(true);
    const afterDelOverview = await custA.get('/api/account');
    expect(afterDelOverview.body.profile.deletionRequestedAt).toBeTruthy();

    // Ensure session still signs out cleanly on logout-all keepCurrent=false
    const outAll = await mutate(custA.post('/api/account/sessions/logout-all')).send({ keepCurrent: false });
    expect(outAll.status).toBe(200);
    expect(outAll.body.signedOutCurrent).toBe(true);
    expect((await custA.get('/api/account')).status).toBe(401);

    void hashPassword;
  });
});
