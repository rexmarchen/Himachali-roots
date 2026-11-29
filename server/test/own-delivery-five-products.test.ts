import request from 'supertest';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { execute, queryAll, queryOne } from '../db.js';
import { newId } from '../lib/ids.js';
import {
  MEESHO_5_OWN_DELIVERY_SPECS,
  OWN_DELIVERY_FIXED_FEE_PAISE,
  seedMeesho5OwnDeliveryCatalogue,
} from '../scripts/seedMeesho5OwnDeliveryCatalogue.js';
import {
  OWN_5_SUPPLIER_GALLERY_MEDIA,
  completeMeesho5OwnDeliveryCatalogue,
} from '../scripts/completeMeesho5OwnDeliveryCatalogue.js';
import { calculateCartShippingPaise } from '../../shared/shipping.js';
import { ADDRESS, IDS, login, mutate, resetDb, seedFixtures, setupTestApp } from './helpers.js';

describe('5 Meesho-referenced Own Delivery products (+₹50 price, ₹12 delivery fee, zero Shiprocket)', () => {
  let ctx: ReturnType<typeof setupTestApp>;

  beforeEach(() => {
    ctx = setupTestApp();
    resetDb(ctx.db);
    seedFixtures(ctx.db);
  });

  it('idempotently seeds all 5 draft products with exact +₹50 prices, OWN_DELIVERY (₹12), and blocks unverified publishing', async () => {
    const first = seedMeesho5OwnDeliveryCatalogue(ctx.db, { sellerId: IDS.seller });
    expect(first.createdIds).toHaveLength(5);
    expect(first.skippedSkus).toHaveLength(0);

    // Re-running creates zero duplicate records
    const second = seedMeesho5OwnDeliveryCatalogue(ctx.db, { sellerId: IDS.seller });
    expect(second.createdIds).toHaveLength(0);
    expect(second.skippedSkus).toEqual(MEESHO_5_OWN_DELIVERY_SPECS.map((s) => s.sku));

    // Verify exact database values & status='draft' + image_authorization_status='pending_authorization'
    for (const spec of MEESHO_5_OWN_DELIVERY_SPECS) {
      const prod = queryOne<{
        id: string;
        price_paise: number;
        fulfilment_method: string;
        shipping_config_json: string;
        status: string;
      }>(ctx.db, 'SELECT id, price_paise, fulfilment_method, shipping_config_json, status FROM products WHERE sku = ?', spec.sku);
      expect(prod).toBeTruthy();
      expect(prod!.price_paise).toBe(spec.sourcePricePaise + 5000);
      expect(prod!.fulfilment_method).toBe('OWN_DELIVERY');
      expect(prod!.status).toBe('draft');
      const cfg = JSON.parse(prod!.shipping_config_json) as { deliveryChargePaise: number };
      expect(cfg.deliveryChargePaise).toBe(1200);

      const sourcing = queryOne<{
        supplier_price_paise: number;
        markup_paise: number;
        image_authorization_status: string;
      }>(
        ctx.db,
        'SELECT supplier_price_paise, markup_paise, image_authorization_status FROM product_sourcing WHERE product_id = ?',
        prod!.id,
      );
      expect(sourcing?.supplier_price_paise).toBe(spec.sourcePricePaise);
      expect(sourcing?.markup_paise).toBe(5000);
      expect(sourcing?.image_authorization_status).toBe('pending_authorization');
    }

    // Storefront hides draft items cleanly
    const publicList = await request(ctx.app).get('/api/products?pageSize=48');
    expect(publicList.status).toBe(200);
    for (const spec of MEESHO_5_OWN_DELIVERY_SPECS) {
      expect(publicList.body.items.some((p: { sku: string }) => p.sku === spec.sku)).toBe(false);
    }

    // Admin CANNOT accidentally approve/publish any of the 5 while images are missing/unverified or Meesho CDN URLs are used
    const admin = await login(ctx.app, 'admin@test.local');
    const targetId = first.createdIds[0];
    const blockedNoImg = await mutate(admin.patch(`/api/admin/products/${targetId}`)).send({ status: 'approved' });
    expect(blockedNoImg.status).toBe(400);

    // Even if a Meesho CDN URL is inserted, publish gate rejects it cleanly
    execute(
      ctx.db,
      `INSERT INTO product_images (id, product_id, url, alt, sort_order)
       VALUES (?, ?, 'https://images.meesho.com/images/products/1106023408/y5rec_512.jpg', 'Bad external image', 0)`,
      newId('img_'),
      targetId,
    );
    const blockedMeeshoImg = await mutate(admin.patch(`/api/admin/products/${targetId}`)).send({ status: 'approved' });
    expect(blockedMeeshoImg.status).toBe(400);
  });

  it('publishes only with authorized non-Meesho media, enforces +₹50 & ₹12 delivery across Cart & Checkout, and runs Own Delivery end-to-end with zero Shiprocket calls', async () => {
    const seedRes = seedMeesho5OwnDeliveryCatalogue(ctx.db, { sellerId: IDS.seller });
    const admin = await login(ctx.app, 'admin@test.local');
    const customer = await login(ctx.app, 'customer@test.local');
    const seller = await login(ctx.app, 'seller@test.local');

    const firstSpec = MEESHO_5_OWN_DELIVERY_SPECS[0];
    const prodId = seedRes.createdIds[0];

    // Attach non-Meesho authorized product image & authorize in sourcing
    execute(
      ctx.db,
      `INSERT INTO product_images (id, product_id, url, alt, sort_order)
       VALUES (?, ?, '/images/product-shawl.jpg', ?, 0)`,
      newId('img_'),
      prodId,
      firstSpec.name,
    );
    execute(
      ctx.db,
      `UPDATE product_sourcing SET image_authorization_status = 'authorized', image_authorization_note = 'Authorized manufacturer asset' WHERE product_id = ?`,
      prodId,
    );

    const publishRes = await mutate(admin.patch(`/api/admin/products/${prodId}`)).send({ status: 'approved' });
    expect(publishRes.status).toBe(200);

    // Verify price floor guard blocks underpricing below source + ₹50
    const underprice = await mutate(admin.patch(`/api/admin/products/${prodId}`)).send({
      pricePaise: firstSpec.sourcePricePaise + 2000,
    });
    expect(underprice.status).toBe(400);

    // Verify public PDP & ZERO Meesho leaks
    const pdp = await request(ctx.app).get(`/api/products/${firstSpec.slug}`);
    expect(pdp.status).toBe(200);
    expect(pdp.body.product.pricePaise).toBe(firstSpec.dearHillsPricePaise);
    expect(pdp.body.product.fulfilmentMethod).toBe('OWN_DELIVERY');
    expect(pdp.body.product.shippingSummary.deliveryChargePaise).toBe(OWN_DELIVERY_FIXED_FEE_PAISE);
    expect(JSON.stringify(pdp.body).toLowerCase()).not.toContain('meesho');

    // Add quantity 3 (subtotal ₹924 > ₹699 standard free threshold!) -> OWN_DELIVERY ₹12 fee MUST still apply
    const addCart = await mutate(customer.post('/api/cart/items')).send({
      productId: prodId,
      quantity: 3,
      variantId: firstSpec.variants[0].id,
    });
    expect(addCart.status).toBe(201);
    expect(addCart.body.cart.subtotalPaise).toBe(firstSpec.dearHillsPricePaise * 3);
    expect(addCart.body.cart.shippingEstimatePaise).toBe(1200);
    expect(addCart.body.cart.lines[0].deliveryChargePaise).toBe(1200);

    // Shared calculation parity check
    const sharedCalc = calculateCartShippingPaise(addCart.body.cart.lines, 0, 2900, 69900);
    expect(sharedCalc.totalShippingPaise).toBe(1200);

    // Spy fetch so any accidental Shiprocket HTTP request throws loudly
    const fetchSpy = vi.spyOn(globalThis, 'fetch');

    const checkoutRes = await mutate(customer.post('/api/checkout')).send({
      address: ADDRESS,
      idempotencyKey: `key-own-del-${Date.now()}-1234`,
      paymentMethod: 'razorpay',
    });
    expect(checkoutRes.status).toBe(201);
    const orderNumber = checkoutRes.body.order.orderNumber as string;
    expect(checkoutRes.body.order.shippingPaise).toBe(1200);
    expect(checkoutRes.body.order.totalPaise).toBe(firstSpec.dearHillsPricePaise * 3 + 1200);

    // Simulate payment confirmation (dev mode payment endpoint in test harness)
    const payRes = await mutate(customer.post(`/api/dev/orders/${orderNumber}/pay`)).send({});
    expect(payRes.status).toBe(200);

    // Confirm ZERO Shiprocket API calls & ZERO Shiprocket sync outbox jobs
    const shiprocketCalls = fetchSpy.mock.calls.filter(([u]) => String(u).includes('shiprocket'));
    expect(shiprocketCalls).toHaveLength(0);
    const outboxJobs = queryAll(
      ctx.db,
      `SELECT id FROM shipping_sync_outbox WHERE order_id = (SELECT id FROM orders WHERE order_number = ?)`,
      orderNumber,
    );
    expect(outboxJobs).toHaveLength(0);

    const heldFul = queryOne<{ id: string; fulfilment_method: string; status: string; provider: string }>(
      ctx.db,
      `SELECT id, fulfilment_method, status, provider FROM order_fulfilments WHERE order_id = (SELECT id FROM orders WHERE order_number = ?)`,
      orderNumber,
    );
    expect(heldFul).toBeTruthy();
    expect(heldFul!.fulfilment_method).toBe('OWN_DELIVERY');
    expect(heldFul!.status).toBe('awaiting_admin_dispatch');

    // Admin reviews paid Meesho-sourced order and confirms Own Delivery ("Shipping Confirmed")
    const dispatchRes = await mutate(admin.post(`/api/admin/orders/${orderNumber}/dispatch/confirm`)).send({
      dispatchMethod: 'OWN_DELIVERY',
    });
    expect(dispatchRes.status).toBe(200);
    expect(dispatchRes.body.dispatchMethod).toBe('OWN_DELIVERY');

    const ful = queryOne<{ id: string; fulfilment_method: string; status: string; provider: string }>(
      ctx.db,
      `SELECT id, fulfilment_method, status, provider FROM order_fulfilments WHERE order_id = (SELECT id FROM orders WHERE order_number = ?)`,
      orderNumber,
    );
    expect(ful).toBeTruthy();
    expect(ful!.fulfilment_method).toBe('OWN_DELIVERY');
    expect(ful!.provider).toBe('own_delivery');
    expect(ful!.status).toBe('accepted');

    // Run remaining Own Delivery workflow through seller routes: preparing -> out_for_delivery -> delivered
    for (const action of ['preparing', 'out_for_delivery', 'delivered'] as const) {
      const stepRes = await mutate(seller.post(`/api/seller/fulfilments/${ful!.id}/own-delivery`)).send({
        action,
        note: `Stage ${action}`,
        ...(action === 'delivered' ? { recipientName: 'Test Customer' } : {}),
      });
      expect(stepRes.status).toBe(200);
    }

    const deliveredOrder = await customer.get(`/api/account/orders/${orderNumber}`);
    expect(deliveredOrder.status).toBe(200);
    expect(deliveredOrder.body.order.shippingPaise).toBe(1200);
    expect(deliveredOrder.body.order.fulfilments[0].status).toBe('delivered');

    fetchSpy.mockRestore();
  });

  it('idempotently attaches local /images/own galleries and publishes all 5 Own-Delivery products live with zero public Meesho exposure', async () => {
    const first = completeMeesho5OwnDeliveryCatalogue(ctx.db, { sellerId: IDS.seller });
    expect(first.blockedSkus).toEqual({});
    expect(first.publishedSkus).toEqual(MEESHO_5_OWN_DELIVERY_SPECS.map((s) => s.sku));
    expect(first.updatedImageSkus).toEqual(MEESHO_5_OWN_DELIVERY_SPECS.map((s) => s.sku));

    const replay = completeMeesho5OwnDeliveryCatalogue(ctx.db, { sellerId: IDS.seller });
    expect(replay.blockedSkus).toEqual({});
    expect(replay.publishedSkus).toEqual(MEESHO_5_OWN_DELIVERY_SPECS.map((s) => s.sku));
    expect(replay.updatedImageSkus).toEqual([]);

    const catalogRes = await request(ctx.app).get('/api/products?pageSize=48');
    expect(catalogRes.status).toBe(200);
    const bySlug = new Map<string, { pricePaise: number; imageUrl: string | null }>(
      catalogRes.body.items.map((p: { slug: string; pricePaise: number; imageUrl: string | null }) => [p.slug, p]),
    );
    for (const spec of MEESHO_5_OWN_DELIVERY_SPECS) {
      const card = bySlug.get(spec.slug);
      expect(card).toBeTruthy();
      expect(card!.pricePaise).toBe(spec.dearHillsPricePaise);
      expect(card!.imageUrl).toBe(OWN_5_SUPPLIER_GALLERY_MEDIA[spec.sku][0].url);
      expect(card!.imageUrl).not.toMatch(/meesho/i);
    }
    expect(JSON.stringify(catalogRes.body)).not.toMatch(/meesho/i);
  });
});
