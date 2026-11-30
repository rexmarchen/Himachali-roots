import { afterAll, beforeEach, describe, expect, it } from 'vitest';
import { closeDb, execute, queryAll, queryOne, type Db } from '../db.js';
import {
  HANDMADE_PRODUCT_SPECS,
  HANDMADE_SELLER_EMAIL,
  HANDMADE_SELLER_ID,
  seedHandmadeAffiliatedProducts,
} from '../scripts/seedHandmadeAffiliatedProducts.js';
import { IDS, resetDb, seedFixtures, setupTestApp } from './helpers.js';

describe('Handmade affiliated product images', () => {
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

  function primaryImage(sku: string): string | null {
    const row = queryOne<{ url: string }>(
      db,
      `SELECT pi.url
         FROM products p JOIN product_images pi ON pi.product_id = p.id
        WHERE p.sku = ?
        ORDER BY pi.sort_order ASC
        LIMIT 1`,
      sku,
    );
    return row?.url ?? null;
  }

  beforeEach(() => {
    ({ db } = setupTestApp());
    resetDb(db);
    seedFixtures(db);
    seedHandmadeSeller();
  });

  afterAll(() => {
    closeDb();
  });

  it('attaches the bundled JPG photo to every newly seeded listing', () => {
    const result = seedHandmadeAffiliatedProducts(db);
    expect(result.createdIds).toHaveLength(HANDMADE_PRODUCT_SPECS.length);
    for (const spec of HANDMADE_PRODUCT_SPECS) {
      expect(primaryImage(spec.sku)).toBe(spec.imageFile);
      expect(primaryImage(spec.sku)).toMatch(/\.jpg$/);
    }
  });

  it('rewrites a legacy SVG image row in place when the seed is re-run', () => {
    seedHandmadeAffiliatedProducts(db);
    const product = queryOne<{ id: string }>(db, 'SELECT id FROM products WHERE sku = ?', 'DH-HMD-CSP-02')!;
    execute(
      db,
      "UPDATE product_images SET url = '/images/handmade/crochet-sunflower-pot.svg' WHERE product_id = ?",
      product.id,
    );

    const secondRun = seedHandmadeAffiliatedProducts(db);
    expect(secondRun.skippedSkus).toContain('DH-HMD-CSP-02');
    expect(secondRun.imageUpdatedSkus).toContain('DH-HMD-CSP-02');
    expect(primaryImage('DH-HMD-CSP-02')).toBe('/images/handmade/crochet-sunflower-pot.jpg');
    expect(queryAll(db, 'SELECT id FROM product_images WHERE product_id = ?', product.id)).toHaveLength(1);
  });

  it('never overwrites a seller-uploaded custom photo', () => {
    seedHandmadeAffiliatedProducts(db);
    const product = queryOne<{ id: string }>(db, 'SELECT id FROM products WHERE sku = ?', 'DH-HMD-MCR-01')!;
    execute(db, 'UPDATE product_images SET url = ? WHERE product_id = ?', '/uploads/custom-bag.jpg', product.id);

    const secondRun = seedHandmadeAffiliatedProducts(db);
    expect(secondRun.imageUpdatedSkus).not.toContain('DH-HMD-MCR-01');
    expect(primaryImage('DH-HMD-MCR-01')).toBe('/uploads/custom-bag.jpg');
  });
});
