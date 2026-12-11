import fs from 'node:fs';
import path from 'node:path';
import type { Express } from 'express';
import request from 'supertest';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { closeDb, execute, queryAll, queryOne, type Db } from '../db.js';
import { getSeoMetadata, injectSeoIntoHtml } from '../lib/seo.js';
import { buildProductFallbackDescription, buildProductSeoTitle, isWeakProductAlt } from '../../shared/seo.js';
import { ensureProductAutoSeo } from '../lib/productSeo.js';
import { IDS, login, mutate, resetDb, seedFixtures, setupTestApp } from './helpers.js';

let app: Express;
let db: Db;

beforeAll(() => {
  ({ app, db } = setupTestApp());
});

afterAll(() => {
  closeDb();
});

beforeEach(() => {
  resetDb(db);
  seedFixtures(db);
});

describe('Automatic product SEO lifecycle, compliance & SSR/feed synchronization', () => {
  it('auto-generates unique SEO title, meta description, keyword & non-generic image alt across seller create -> upload -> admin approve -> unpublish', async () => {
    // Seed crafts category for non-Himalayan crochet item
    execute(
      db,
      `INSERT INTO categories (id, name, slug, description, sort_order, is_active)
       VALUES ('cat_craft_auto', 'Handmade Crafts & Handicrafts', 'crafts-and-handicrafts', 'Craft shelf', 2, 1)`,
    );

    const seller = await login(app, 'seller@test.local');
    const admin = await login(app, 'admin@test.local');

    // 1. Seller creates a product with NO explicit SEO fields
    const createdRes = await mutate(seller.post('/api/seller/products')).send({
      categoryId: 'cat_craft_auto',
      name: 'Pastel Crochet Sunflower Coaster Set',
      shortDescription:
        'Hand-crocheted pastel sunflower coaster set of four for dining tables and coffee mugs.',
      description:
        'A neat set of four pastel crocheted sunflower coasters designed for mugs and glasses. Easy dry-brush cleaning with structured cotton yarn petals for daily home tabletop styling.',
      pricePaise: 24900,
      sku: 'AUTO-COASTER-1',
      unit: 'set',
      weightG: 160,
      dimensions: '11 cm diameter each',
      materials: 'Soft combed cotton yarn',
      fulfilmentMethod: 'OWN_DELIVERY',
      shippingConfig: {
        fulfilmentMethod: 'OWN_DELIVERY',
        deliveryArea: 'Pan India',
        deliveryChargePaise: 1900,
        estimatedDeliveryDays: '4-7 days',
        contactName: 'Test Loom',
        contactPhone: '9876543210',
      },
      originPlace: 'India',
      region: 'India',
    });
    expect(createdRes.status).toBe(201);
    const productId = createdRes.body.id as string;
    const productSlug = createdRes.body.slug as string;

    // Auto SEO populated on creation without manual entry
    const draftRow = queryOne<{
      seo_title: string | null;
      seo_meta_description: string | null;
      primary_keyword: string | null;
    }>(db, 'SELECT seo_title, seo_meta_description, primary_keyword FROM products WHERE id = ?', productId);
    expect(draftRow?.seo_title).toBeTruthy();
    expect(draftRow!.seo_title!.length).toBeLessThanOrEqual(60);
    expect(draftRow?.seo_meta_description).toBeTruthy();
    expect(draftRow!.seo_meta_description!.length).toBeLessThanOrEqual(160);
    expect(draftRow?.primary_keyword).toBe('pastel crochet sunflower coaster set');
    // Must not falsely claim "Handcrafted Himachal" on origin=India / unverified product
    expect(draftRow!.seo_title!.toLowerCase()).not.toContain('himachal');
    expect(draftRow!.seo_meta_description!.toLowerCase()).not.toContain('himachal');

    // Draft must NOT be in sitemap or Merchant feed before approval
    const draftSitemap = await request(app).get('/sitemap.xml').set('Host', 'www.dearhills.in');
    expect(draftSitemap.text).not.toContain(`/shop/${productSlug}`);
    const draftFeed = await request(app).get('/feeds/google-merchant.xml').set('Host', 'www.dearhills.in');
    expect(draftFeed.text).not.toContain(`/shop/${productSlug}`);

    // 2. Attach image via API with blank alt => auto-generates non-generic descriptive alt
    const minimalPng = Buffer.from(
      'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==',
      'base64',
    );
    const uploadRes = await mutate(seller.post(`/api/seller/products/${productId}/images`)).attach(
      'image',
      minimalPng,
      { filename: 'coaster.png', contentType: 'image/png' },
    );
    expect(uploadRes.status).toBe(201);
    expect(isWeakProductAlt(uploadRes.body.alt)).toBe(false);
    expect(uploadRes.body.alt).toContain('Pastel Crochet Sunflower Coaster Set');

    // Set stock & submit for moderation
    const stockRes = await mutate(seller.post(`/api/seller/inventory/${productId}`)).send({
      quantity: 12,
      lowStockThreshold: 2,
    });
    expect(stockRes.status).toBe(200);
    const submitRes = await mutate(seller.post(`/api/seller/products/${productId}/submit`)).send({});
    expect(submitRes.status).toBe(200);

    // 3. Simulate missing SEO before approval, then approve => auto-SEO runs automatically
    execute(db, 'UPDATE products SET seo_title = NULL, seo_meta_description = NULL WHERE id = ?', productId);
    const approveRes = await mutate(admin.post(`/api/admin/products/${productId}/decision`)).send({
      decision: 'approve',
    });
    expect(approveRes.status).toBe(200);

    const liveRow = queryOne<{
      status: string;
      seo_title: string | null;
      seo_meta_description: string | null;
    }>(db, 'SELECT status, seo_title, seo_meta_description FROM products WHERE id = ?', productId);
    expect(liveRow?.status).toBe('approved');
    expect(liveRow?.seo_title).toBeTruthy();
    expect(liveRow?.seo_meta_description).toBeTruthy();

    // 4. Verify initial HTML SSR rendering, JSON-LD, sitemap & Merchant feed inclusion
    const baseHtml = fs.readFileSync(path.resolve(process.cwd(), 'index.html'), 'utf8');
    const pdpSeo = getSeoMetadata(db, `/shop/${productSlug}`, 'www.dearhills.in');
    expect(pdpSeo.noindex).toBe(false);
    expect(pdpSeo.canonicalUrl).toBe(`https://www.dearhills.in/shop/${productSlug}`);
    const pdpHtml = injectSeoIntoHtml(baseHtml, pdpSeo);
    expect(pdpHtml).toContain(`<h1>Pastel Crochet Sunflower Coaster Set</h1>`);
    expect(pdpHtml).toContain(`<link rel="canonical" href="https://www.dearhills.in/shop/${productSlug}" />`);
    expect(pdpHtml).toContain('"@type":"Product"');
    expect(pdpHtml).toContain('"price":"249.00"');
    expect(pdpHtml).toContain('"value":"19.00"');

    const liveSitemap = await request(app).get('/sitemap.xml').set('Host', 'www.dearhills.in');
    expect(liveSitemap.text).toContain(`/shop/${productSlug}`);
    expect(liveSitemap.text).toContain('/categories/crafts-and-handicrafts');

    const liveFeed = await request(app).get('/feeds/google-merchant.xml').set('Host', 'www.dearhills.in');
    expect(liveFeed.text).toContain(`<g:id>AUTO-COASTER-1</g:id>`);
    expect(liveFeed.text).toContain('<g:price>249.00 INR</g:price>');
    expect(liveFeed.text).toContain('<g:availability>in_stock</g:availability>');

    // 5. Seller pauses listing (unpublish) => immediately removed from sitemap, Merchant feed & PDP returns 404 noindex
    const pauseRes = await mutate(seller.post(`/api/seller/products/${productId}/pause`)).send({});
    expect(pauseRes.status).toBe(200);

    const afterPauseSeo = getSeoMetadata(db, `/shop/${productSlug}`, 'www.dearhills.in');
    expect(afterPauseSeo.statusCode).toBe(404);
    expect(afterPauseSeo.noindex).toBe(true);

    const pausedSitemap = await request(app).get('/sitemap.xml').set('Host', 'www.dearhills.in');
    expect(pausedSitemap.text).not.toContain(`/shop/${productSlug}`);
    const pausedFeed = await request(app).get('/feeds/google-merchant.xml').set('Host', 'www.dearhills.in');
    expect(pausedFeed.text).not.toContain('AUTO-COASTER-1');
  });

  it('prevents duplicate auto-generated SEO titles across similarly named listings and handles missing info safely', () => {
    execute(
      db,
      `INSERT INTO products (id, seller_id, category_id, name, slug, short_description, description, price_paise, sku, origin_place, region, origin_verified, fulfilment_method, status)
       VALUES
         ('prd_dup_1', ?, ?, 'Pastel Crochet Tulip Desk Bouquet', 'pastel-tulip-1', '', 'Soft knitted tulip floral decor.', 22000, 'TULIP-A', 'India', 'India', 0, 'OWN_DELIVERY', 'approved'),
         ('prd_dup_2', ?, ?, 'Pastel Crochet Tulip Desk Bouquet', 'pastel-tulip-2', '', 'Soft knitted tulip floral decor.', 24000, 'TULIP-B', 'India', 'India', 0, 'OWN_DELIVERY', 'approved')`,
      IDS.seller,
      IDS.category,
      IDS.seller,
      IDS.category,
    );
    execute(db, "INSERT INTO inventory (product_id, quantity) VALUES ('prd_dup_1', 5), ('prd_dup_2', 5)");

    const r1 = ensureProductAutoSeo(db, 'prd_dup_1');
    const r2 = ensureProductAutoSeo(db, 'prd_dup_2');
    expect(r1?.seoTitle).toBeTruthy();
    expect(r2?.seoTitle).toBeTruthy();
    expect(r1!.seoTitle).not.toBe(r2!.seoTitle);
    expect(r2!.seoTitle.length).toBeLessThanOrEqual(60);

    // Fallback metadata with missing origin/material info must remain factual without Himachal claims on external goods
    const safeTitle = buildProductSeoTitle({
      name: 'Pastel Crochet Flower Bouquet Gift Box',
      categorySlug: 'crafts-and-handicrafts',
      originVerified: false,
      fulfilmentMethod: 'EXTERNAL_SUPPLIER',
    });
    const safeDesc = buildProductFallbackDescription({
      name: 'Pastel Crochet Flower Bouquet in Gift Box',
      categorySlug: 'crafts-and-handicrafts',
      originVerified: false,
      fulfilmentMethod: 'EXTERNAL_SUPPLIER',
    });
    expect(safeTitle.length).toBeLessThanOrEqual(60);
    expect(safeTitle.toLowerCase()).not.toContain('himachal');
    expect(safeDesc.length).toBeGreaterThan(40);
    expect(safeDesc.toLowerCase()).not.toContain('himachal');
  });

  it('serves split sitemap endpoints (/sitemap-core.xml, /sitemap-products.xml, /sitemap-editorial.xml) with valid XML', async () => {
    const core = await request(app).get('/sitemap-core.xml').set('Host', 'www.dearhills.in');
    const prods = await request(app).get('/sitemap-products.xml').set('Host', 'www.dearhills.in');
    const edit = await request(app).get('/sitemap-editorial.xml').set('Host', 'www.dearhills.in');
    expect(core.status).toBe(200);
    expect(prods.status).toBe(200);
    expect(edit.status).toBe(200);
    expect(core.text).toContain('https://www.dearhills.in/</loc>');
    expect(prods.text).toContain('/shop/test-shawl');
    expect(edit.text).toContain('/blog/forever-crochet-flower-bouquets-roses-tulips-gifting-guide-india');
    const allAltRows = queryAll<{ alt: string }>(db, 'SELECT alt FROM product_images');
    expect(allAltRows.length).toBeGreaterThan(0);
  });
});
