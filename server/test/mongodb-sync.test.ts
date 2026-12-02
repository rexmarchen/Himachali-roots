import type { Express } from 'express';
import request from 'supertest';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { closeDb, execute, type Db } from '../db.js';
import {
  buildMongoSnapshots,
  syncAllToMongo,
  type MongoCollectionTarget,
  type MongoDatabaseTarget,
} from '../lib/mongoSync.js';
import { IDS, login, resetDb, seedFixtures, setupTestApp } from './helpers.js';

function createMemoryMongo(): {
  target: MongoDatabaseTarget;
  store: Map<string, Map<string, Record<string, unknown>>>;
  indexes: Map<string, Array<Record<string, 1 | -1>>>;
  bulkWriteCalls: number;
} {
  const store = new Map<string, Map<string, Record<string, unknown>>>();
  const indexes = new Map<string, Array<Record<string, 1 | -1>>>();
  const counters = { bulkWriteCalls: 0 };

  const collection = (name: string): MongoCollectionTarget => {
    if (!store.has(name)) store.set(name, new Map());
    const colMap = store.get(name)!;

    return {
      async createIndex(indexSpec) {
        const list = indexes.get(name) ?? [];
        list.push(indexSpec);
        indexes.set(name, list);
        return 'ok';
      },
      async bulkWrite(operations) {
        counters.bulkWriteCalls += 1;
        for (const op of operations) {
          const updateOne = op.updateOne as
            | { filter: { id: string }; update: { $set: Record<string, unknown> } }
            | undefined;
          if (updateOne) {
            colMap.set(String(updateOne.filter.id), { ...updateOne.update.$set });
          }
        }
        return { ok: 1 };
      },
      async deleteMany(filter) {
        const nin = (filter?.id as { $nin?: string[] } | undefined)?.$nin;
        if (!nin) {
          colMap.clear();
          return { deletedCount: 0 };
        }
        const keep = new Set(nin.map(String));
        for (const key of [...colMap.keys()]) {
          if (!keep.has(key)) colMap.delete(key);
        }
        return { ok: 1 };
      },
    };
  };

  return {
    target: { collection },
    store,
    indexes,
    get bulkWriteCalls() {
      return counters.bulkWriteCalls;
    },
  };
}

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

describe('MongoDB live mirror sync & privacy safeguards', () => {
  it('builds sanitized snapshots omitting passwords, MFA secrets, bank keys, and supplier margins', () => {
    execute(
      db,
      "UPDATE users SET mfa_secret = 'JBSWY3DPEHPK3PXP', password_hash = 'secret_argon2_hash' WHERE id = ?",
      IDS.sellerUser,
    );
    execute(db, "UPDATE seller_profiles SET gstin = '02AABCU9603R1ZM', pan_last4 = '9999' WHERE id = ?", IDS.seller);

    const snapshots = buildMongoSnapshots(db);
    expect(snapshots.products.length).toBeGreaterThan(0);
    expect(snapshots.categories.length).toBeGreaterThan(0);
    expect(snapshots.sellers.length).toBeGreaterThan(0);

    const jsonText = JSON.stringify(snapshots);
    expect(jsonText).not.toContain('JBSWY3DPEHPK3PXP');
    expect(jsonText).not.toContain('secret_argon2_hash');
    expect(jsonText).not.toContain('02AABCU9603R1ZM');
    expect(jsonText).not.toContain('supplier_name');

    const firstProd = snapshots.products[0];
    expect(firstProd).toHaveProperty('sku');
    expect(firstProd).toHaveProperty('categorySlug');
    expect(firstProd).toHaveProperty('images');
  });

  it('upserts collections, skips unchanged syncs, detects mutations, and prunes deleted rows', async () => {
    const mockMongo = createMemoryMongo();

    const first = await syncAllToMongo(db, { targetDb: mockMongo.target, force: true, reason: 'test-init' });
    expect(first.connected).toBe(true);
    expect(first.lastError).toBeNull();
    expect(mockMongo.store.get('products')?.size).toBeGreaterThan(0);
    expect(mockMongo.store.get('sync_metadata')?.get('dearhills_snapshot')).toBeTruthy();
    expect(mockMongo.indexes.get('products')?.some((idx) => idx.slug === 1)).toBe(true);

    const callsAfterFirst = mockMongo.bulkWriteCalls;
    // Unchanged snapshot with force:false skips redundant MongoDB bulkWrites
    await syncAllToMongo(db, { targetDb: mockMongo.target, force: false, reason: 'idle-poll' });
    expect(mockMongo.bulkWriteCalls).toBe(callsAfterFirst);

    // Mutate one product and delete another, then confirm upsert + prune
    const prodsBefore = [...(mockMongo.store.get('products')?.values() ?? [])];
    const targetId = String(prodsBefore[0].id);
    execute(db, "UPDATE products SET name = 'Updated Mongo Sync Product' WHERE id = ?", targetId);
    if (prodsBefore.length > 1) {
      execute(db, 'DELETE FROM products WHERE id = ?', String(prodsBefore[1].id));
    }

    const afterMutate = await syncAllToMongo(db, { targetDb: mockMongo.target, force: false, reason: 'mutation' });
    expect(afterMutate.lastError).toBeNull();
    expect(afterMutate.syncing).toBe(false);
    expect(mockMongo.bulkWriteCalls).toBeGreaterThan(callsAfterFirst);
    expect(mockMongo.store.get('products')?.get(targetId)?.name).toBe('Updated Mongo Sync Product');
    if (prodsBefore.length > 1) {
      expect(mockMongo.store.get('products')?.has(String(prodsBefore[1].id))).toBe(false);
    }
    expect(afterMutate.counts.products).toBe(prodsBefore.length > 1 ? prodsBefore.length - 1 : prodsBefore.length);
  });

  it('reports mongodb status cleanly in /api/health/ready and /api/admin/integrations/mongodb/status', async () => {
    const health = await request(app).get('/api/health/ready');
    expect(health.status).toBe(200);
    expect(health.body.mongodb).toBe('unconfigured');

    const adminAgent = await login(app, 'admin@test.local');
    const statusRes = await adminAgent.get('/api/admin/integrations/mongodb/status');
    expect(statusRes.status).toBe(200);
    expect(statusRes.body.dbName).toBe('dearhills');
    expect(statusRes.body.configured).toBe(false);
  });
});
