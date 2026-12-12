import request from 'supertest';
import { afterAll, beforeEach, describe, expect, it } from 'vitest';
import { closeDb, execute, queryAll, queryOne, type Db } from '../db.js';
import { ADDRESS, IDS, addToCart, login, mutate, resetDb, seedFixtures, setupTestApp } from './helpers.js';

describe('Scalability, SQLite PRAGMAs, hot-path indexes, and heavy-load concurrency', () => {
  let ctx: ReturnType<typeof setupTestApp>;
  let db: Db;

  beforeEach(() => {
    ctx = setupTestApp();
    db = ctx.db;
    resetDb(db);
    seedFixtures(db);
    execute(db, 'UPDATE products SET is_demo = 0, price_paise = 65000 WHERE id = ?', IDS.product);
    execute(db, 'UPDATE inventory SET quantity = 100, reserved_quantity = 0 WHERE product_id = ?', IDS.product);
  });

  afterAll(() => {
    closeDb();
  });

  it('configures SQLite concurrency PRAGMAs and Migration 23 hot-path indexes', () => {
    const busyTimeout = queryOne<{ timeout: number }>(db, 'PRAGMA busy_timeout');
    expect(busyTimeout?.timeout).toBeGreaterThanOrEqual(10_000);

    const indexes = queryAll<{ name: string }>(
      db,
      "SELECT name FROM sqlite_master WHERE type = 'index' AND name LIKE 'idx_%'",
    ).map((r) => r.name);

    expect(indexes).toEqual(
      expect.arrayContaining([
        'idx_carts_user_status',
        'idx_carts_token_status',
        'idx_cart_items_cart_prod_var',
        'idx_product_images_prod_sort',
        'idx_products_status_featured_upd',
        'idx_products_cat_status',
        'idx_notifications_status_created',
      ]),
    );
  });

  it('handles 60 concurrent catalog reads and sequential rapid cart add/update/remove bursts cleanly', async () => {
    const t0 = performance.now();
    const readBurst = await Promise.all(
      Array.from({ length: 60 }, (_, idx) => {
        const path = idx % 3 === 0 ? '/api/products' : idx % 3 === 1 ? '/api/categories' : '/api/home';
        return request(ctx.app).get(path);
      }),
    );
    const readElapsedMs = performance.now() - t0;

    expect(readBurst.every((r) => r.status === 200)).toBe(true);
    expect(readElapsedMs).toBeLessThan(3000);

    const buyer = await login(ctx.app, 'customer@test.local');
    const c0 = performance.now();
    await addToCart(ctx.app, buyer, IDS.product, 1);
    const patched = await mutate(buyer.patch(`/api/cart/items/${IDS.product}`)).send({ quantity: 2 });
    expect(patched.status).toBe(200);
    expect(patched.body.cart.itemCount).toBe(2);

    const removed = await mutate(buyer.delete(`/api/cart/items/${IDS.product}`));
    expect(removed.status).toBe(200);
    expect(removed.body.cart.lines).toHaveLength(0);
    const cartElapsedMs = performance.now() - c0;
    expect(cartElapsedMs).toBeLessThan(1000);
  });

  it('prevents overselling under concurrent COD checkout bursts', async () => {
    execute(db, 'UPDATE inventory SET quantity = 2, reserved_quantity = 0 WHERE product_id = ?', IDS.product);
    const buyer1 = await login(ctx.app, 'customer@test.local');
    const buyer2 = await login(ctx.app, 'other@test.local');
    await addToCart(ctx.app, buyer1, IDS.product, 2);
    await addToCart(ctx.app, buyer2, IDS.product, 2);

    const [r1, r2] = await Promise.all([
      mutate(buyer1.post('/api/checkout')).send({
        address: ADDRESS,
        paymentMethod: 'cod',
        idempotencyKey: 'concurrent-cod-checkout-1',
      }),
      mutate(buyer2.post('/api/checkout')).send({
        address: ADDRESS,
        paymentMethod: 'cod',
        idempotencyKey: 'concurrent-cod-checkout-2',
      }),
    ]);

    const statuses = [r1.status, r2.status].sort((a, b) => a - b);
    expect(statuses, `bodies: ${JSON.stringify([r1.body, r2.body])}`).toEqual([201, 409]);

    const inv = queryOne<{ quantity: number; reserved_quantity: number }>(
      db,
      'SELECT quantity, reserved_quantity FROM inventory WHERE product_id = ?',
      IDS.product,
    );
    expect(inv!.quantity - inv!.reserved_quantity).toBe(0);
  });
});
