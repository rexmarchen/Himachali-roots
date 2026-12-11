import fs from 'node:fs';
import path from 'node:path';
import request from 'supertest';
import { afterAll, beforeEach, describe, expect, it } from 'vitest';
import { closeDb, execute, queryAll, queryOne, type Db } from '../db.js';
import { evaluateExternalProductReadiness } from '../lib/externalSourcing.js';
import { HANDMADE_SELLER_EMAIL, HANDMADE_SELLER_ID, seedHandmadeAffiliatedProducts } from '../scripts/seedHandmadeAffiliatedProducts.js';
import { MEESHO_20_SPECS, seedMeesho20HandmadeCollection } from '../scripts/seedMeesho20HandmadeCollection.js';
import { BLOG_POSTS } from '../../shared/blog.js';
import { IDS, resetDb, seedFixtures, setupTestApp } from './helpers.js';

describe('Meesho 20 handmade crochet & bag collection seed', () => {
  let ctx: ReturnType<typeof setupTestApp>;
  let db: Db;

  function seedHandmadeSeller(): void {
    const now = new Date().toISOString();
    execute(
      db,
      `INSERT INTO users (id, email, password_hash, email_verified, is_disabled, created_at)
       VALUES ('usr_handmade_test', ?, (SELECT password_hash FROM users WHERE id = ?), 1, 0, ?)`,
      HANDMADE_SELLER_EMAIL,
      IDS.sellerUser,
      now,
    );
    execute(db, "INSERT INTO profiles (id, full_name) VALUES ('usr_handmade_test', 'Anshu Pooki')");
    execute(
      db,
      "INSERT INTO user_roles (user_id, role) VALUES ('usr_handmade_test', 'customer'), ('usr_handmade_test', 'seller')",
    );
    execute(
      db,
      `INSERT INTO seller_profiles (id, user_id, business_name, slug, seller_type, seller_category, region, village, status, store_status, approved_at, created_at, updated_at)
       VALUES (?, 'usr_handmade_test', 'Anshu', 'new-maker', 'home_business', 'home_business', 'Kangra', 'jaisinghpur', 'approved', 'active', ?, ?, ?)`,
      HANDMADE_SELLER_ID,
      now,
      now,
      now,
    );
  }

  beforeEach(() => {
    ctx = setupTestApp();
    db = ctx.db;
    resetDb(db);
    seedFixtures(db);
    seedHandmadeSeller();
  });

  afterAll(() => {
    closeDb();
  });

  it('seeds all 20 products idempotently with exact +₹50 markup, ₹19 OWN_DELIVERY, local JPG galleries, and sourcing compliance', async () => {
    expect(MEESHO_20_SPECS).toHaveLength(20);

    const first = seedMeesho20HandmadeCollection(db);
    expect(first.createdIds).toHaveLength(20);
    expect(first.skippedSkus).toHaveLength(0);

    const second = seedMeesho20HandmadeCollection(db);
    expect(second.createdIds).toHaveLength(0);
    expect(second.skippedSkus).toHaveLength(20);

    for (const spec of MEESHO_20_SPECS) {
      const prod = queryOne<{
        id: string;
        price_paise: number;
        fulfilment_method: string;
        shipping_config_json: string;
        origin_verified: number;
        gi_tagged: number;
        status: string;
        description: string;
      }>(
        db,
        'SELECT id, price_paise, fulfilment_method, shipping_config_json, origin_verified, gi_tagged, status, description FROM products WHERE sku = ?',
        spec.sku,
      )!;
      expect(prod).toBeTruthy();
      expect(prod.price_paise).toBe(spec.sourcePricePaise + 5000);
      expect(prod.fulfilment_method).toBe('OWN_DELIVERY');
      expect(JSON.parse(prod.shipping_config_json).deliveryChargePaise).toBe(1900);
      expect(prod.origin_verified).toBe(0);
      expect(prod.gi_tagged).toBe(0);
      expect(prod.status).toBe('approved');
      expect(prod.description.toLowerCase()).not.toContain('meesho');

      const imgs = queryAll<{ url: string }>(
        db,
        'SELECT url FROM product_images WHERE product_id = ? ORDER BY sort_order ASC',
        prod.id,
      );
      expect(imgs).toHaveLength(spec.galleryImages.length);
      for (const img of imgs) {
        expect(img.url).toMatch(/^\/images\/handmade\/.+\.jpg$/);
        const diskPath = path.resolve(process.cwd(), 'public', img.url.replace(/^\//, ''));
        expect(fs.existsSync(diskPath), `Missing image asset ${diskPath}`).toBe(true);
      }

      const readiness = evaluateExternalProductReadiness(db, prod.id);
      expect(readiness.ready, `Readiness blockers for ${spec.sku}: ${readiness.blockers.join(', ')}`).toBe(true);
    }

    const giftRes = await request(ctx.app).get('/api/categories');
    const giftCat = (giftRes.body.categories as Array<{ slug: string; productCount: number }>).find(
      (c) => c.slug === 'gifting',
    );
    expect(giftCat?.productCount).toBeGreaterThanOrEqual(11);

    // Seed initial 12 handmade items too & verify every /shop/<slug> link inside post_12 and post_13 resolves to a live approved product
    seedHandmadeAffiliatedProducts(db);
    const liveSlugs = new Set(
      queryAll<{ slug: string }>(db, "SELECT slug FROM products WHERE status = 'approved'").map((r) => r.slug),
    );
    for (const postId of ['post_12', 'post_13']) {
      const post = BLOG_POSTS.find((p) => p.id === postId)!;
      expect(post).toBeTruthy();
      expect(post.metaTitle.length).toBeLessThanOrEqual(60);
      expect(post.metaDescription.length).toBeLessThanOrEqual(160);
      for (const rel of post.relatedProductSlugs) {
        expect(liveSlugs.has(rel), `${postId} missing relatedProductSlug: ${rel}`).toBe(true);
      }
      const inlineLinks = [...post.content.matchAll(/\]\(\/shop\/([^)]+)\)/g)].map((m) => m[1]);
      expect(inlineLinks.length).toBeGreaterThanOrEqual(8);
      for (const slug of inlineLinks) {
        expect(liveSlugs.has(slug), `${postId} broken inline link /shop/${slug}`).toBe(true);
      }
    }
  });
});
