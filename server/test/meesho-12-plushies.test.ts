import fs from 'node:fs';
import path from 'node:path';
import { afterAll, beforeEach, describe, expect, it } from 'vitest';
import { closeDb, execute, queryAll, queryOne, type Db } from '../db.js';
import { evaluateExternalProductReadiness } from '../lib/externalSourcing.js';
import { evaluateProductSeo } from '../../shared/seo.js';
import { HANDMADE_SELLER_EMAIL, HANDMADE_SELLER_ID } from '../scripts/seedHandmadeAffiliatedProducts.js';
import {
  MEESHO_12_PLUSHIES_SPECS,
  seedMeesho12PlushiesCollection,
} from '../scripts/seedMeesho12PlushiesCollection.js';
import { IDS, resetDb, seedFixtures, setupTestApp } from './helpers.js';

describe('Meesho 12 handmade crochet plushies, penguins, bunnies & teddy bears seed', () => {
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

  it('seeds all 12 plushie products idempotently with exact +₹50 markup, ₹19 OWN_DELIVERY, local JPG galleries, and 100/100 SEO compliance', () => {
    expect(MEESHO_12_PLUSHIES_SPECS).toHaveLength(12);

    const first = seedMeesho12PlushiesCollection(db);
    expect(first.createdIds).toHaveLength(12);
    expect(first.skippedSkus).toHaveLength(0);

    const second = seedMeesho12PlushiesCollection(db);
    expect(second.createdIds).toHaveLength(0);
    expect(second.skippedSkus).toHaveLength(12);

    for (const spec of MEESHO_12_PLUSHIES_SPECS) {
      const prod = queryOne<{
        id: string;
        price_paise: number;
        fulfilment_method: string;
        shipping_config_json: string;
        origin_verified: number;
        gi_tagged: number;
        status: string;
        description: string;
        seo_title: string;
        seo_meta_description: string;
        primary_keyword: string;
        materials: string;
        dimensions: string;
        weight_g: number;
      }>(
        db,
        `SELECT id, price_paise, fulfilment_method, shipping_config_json, origin_verified, gi_tagged, status,
                description, seo_title, seo_meta_description, primary_keyword, materials, dimensions, weight_g
           FROM products WHERE sku = ?`,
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
      expect(prod.seo_title.length).toBeLessThanOrEqual(60);
      expect(prod.seo_title).toContain('₹');
      expect(prod.seo_meta_description.length).toBeLessThanOrEqual(160);
      expect(prod.seo_meta_description.toLowerCase()).not.toContain('meesho');

      const imgs = queryAll<{ url: string; alt: string | null }>(
        db,
        'SELECT url, alt FROM product_images WHERE product_id = ? ORDER BY sort_order ASC',
        prod.id,
      );
      expect(imgs).toHaveLength(spec.galleryImages.length);
      for (const img of imgs) {
        expect(img.url).toMatch(/^\/images\/handmade\/.+\.jpg$/);
        expect((img.alt || '').toLowerCase()).not.toContain('meesho');
        const diskPath = path.resolve(process.cwd(), 'public', img.url.replace(/^\//, ''));
        expect(fs.existsSync(diskPath), `Missing image asset ${diskPath}`).toBe(true);
      }

      const readiness = evaluateExternalProductReadiness(db, prod.id);
      expect(readiness.ready, `Readiness blockers for ${spec.sku}: ${readiness.blockers.join(', ')}`).toBe(true);

      const seoAudit = evaluateProductSeo({
        name: spec.name,
        shortDescription: spec.shortDescription,
        description: prod.description,
        seoTitle: prod.seo_title,
        seoMetaDescription: prod.seo_meta_description,
        primaryKeyword: prod.primary_keyword,
        imageAlts: imgs.map((img) => img.alt),
        seoNoindex: false,
      });
      expect(seoAudit.warnings, `${spec.sku} SEO warnings: ${seoAudit.warnings.join(', ')}`).toEqual([]);
      expect(seoAudit.score).toBe(100);
    }
  });
});
