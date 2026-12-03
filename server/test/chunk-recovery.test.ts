import fs from 'node:fs';
import path from 'node:path';
import type { Express } from 'express';
import request from 'supertest';
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  CHUNK_RELOAD_COOLDOWN_MS,
  CHUNK_RELOAD_STORAGE_KEY,
  coordinateChunkReload,
  isChunkLoadError,
  loadWithChunkRecovery,
  type StorageLike,
} from '../../shared/chunkRecovery.js';
import { closeDb, type Db } from '../db.js';
import { resetDb, seedFixtures, setupTestApp } from './helpers.js';

function createMemoryStorage(): StorageLike & { store: Map<string, string> } {
  const store = new Map<string, string>();
  return {
    store,
    getItem(key: string) {
      return store.get(key) ?? null;
    },
    setItem(key: string, value: string) {
      store.set(key, value);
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

describe('stale chunk mismatch detection and server /assets 404 guard', () => {
  it('detects dynamic import and preload errors across Chromium, Firefox, Safari, and CSS preload failures', () => {
    expect(isChunkLoadError(new TypeError('Failed to fetch dynamically imported module: https://www.dearhills.in/assets/ProductPage-HjLlx6sn.js'))).toBe(true);
    expect(isChunkLoadError(new TypeError('error loading dynamically imported module'))).toBe(true);
    expect(isChunkLoadError(new TypeError('Importing a module script failed.'))).toBe(true);
    expect(isChunkLoadError(new Error('Unable to preload CSS for /assets/ProductPage-abc.css'))).toBe(true);
    const chunkErr = new Error('Loading chunk 42 failed');
    chunkErr.name = 'ChunkLoadError';
    expect(isChunkLoadError(chunkErr)).toBe(true);

    expect(isChunkLoadError(new Error('Network request failed: 500'))).toBe(false);
    expect(isChunkLoadError(new TypeError("Cannot read properties of undefined (reading 'name')"))).toBe(false);
    expect(isChunkLoadError(null)).toBe(false);
  });

  it('triggers a single guarded reload per runtime and enforces cooldown across repeated failures', () => {
    const storage = createMemoryStorage();
    const reload = vi.fn();
    const inFlight = { value: false };
    const t0 = 1_700_000_000_000;

    // First failure triggers reload and marks runtime in-flight
    expect(
      coordinateChunkReload({
        currentPath: '/shop/crochet-drawstring-potli-bag-blue-pink-handmade',
        storage,
        reload,
        now: t0,
        inFlight,
      }),
    ).toBe('reloaded');
    expect(reload).toHaveBeenCalledTimes(1);
    expect(storage.getItem(CHUNK_RELOAD_STORAGE_KEY)).toContain('/shop/crochet-drawstring-potli-bag-blue-pink-handmade');

    // Parallel lazy chunk or vite:preloadError in same runtime reports in_flight without double reload
    expect(
      coordinateChunkReload({
        currentPath: '/shop/crochet-drawstring-potli-bag-blue-pink-handmade',
        storage,
        reload,
        now: t0 + 5,
        inFlight,
      }),
    ).toBe('in_flight');
    expect(reload).toHaveBeenCalledTimes(1);

    // Fresh runtime right after reload (within cooldown) refuses loop
    expect(
      coordinateChunkReload({
        currentPath: '/shop/crochet-drawstring-potli-bag-blue-pink-handmade',
        storage,
        reload,
        now: t0 + 1_000,
        inFlight: { value: false },
      }),
    ).toBe('cooldown');
    expect(reload).toHaveBeenCalledTimes(1);

    // Navigating to a different route or after cooldown recovers again
    expect(
      coordinateChunkReload({
        currentPath: '/categories/crafts-and-handicrafts',
        storage,
        reload,
        now: t0 + 1_500,
        inFlight: { value: false },
      }),
    ).toBe('reloaded');
    expect(reload).toHaveBeenCalledTimes(2);

    expect(
      coordinateChunkReload({
        currentPath: '/categories/crafts-and-handicrafts',
        storage,
        reload,
        now: t0 + 1_500 + CHUNK_RELOAD_COOLDOWN_MS + 1,
        inFlight: { value: false },
      }),
    ).toBe('reloaded');
    expect(reload).toHaveBeenCalledTimes(3);
  });

  it('refuses reload when sessionStorage throws so private contexts cannot enter reload loops', () => {
    const reload = vi.fn();
    const brokenStorage: StorageLike = {
      getItem() {
        throw new Error('SecurityError');
      },
      setItem() {
        throw new Error('SecurityError');
      },
    };
    expect(
      coordinateChunkReload({
        currentPath: '/shop/item',
        storage: brokenStorage,
        reload,
        inFlight: { value: false },
      }),
    ).toBe('cooldown');
    expect(reload).not.toHaveBeenCalled();
  });

  it('holds Suspense resolution while reload is triggered and rethrows non-chunk or cooled-down errors', async () => {
    const loaded = await loadWithChunkRecovery(
      async () => ({ default: 'ok' }),
      () => true,
    );
    expect(loaded).toEqual({ default: 'ok' });

    const chunkPending = loadWithChunkRecovery(
      async () => {
        throw new TypeError('Failed to fetch dynamically imported module: https://www.dearhills.in/assets/ProductPage-HjLlx6sn.js');
      },
      () => true,
    );
    const raceOutcome = await Promise.race([
      chunkPending.then(() => 'resolved', () => 'rejected'),
      new Promise<string>((resolve) => setTimeout(() => resolve('pending'), 25)),
    ]);
    expect(raceOutcome).toBe('pending');

    await expect(
      loadWithChunkRecovery(
        async () => {
          throw new TypeError('Failed to fetch dynamically imported module: https://www.dearhills.in/assets/ProductPage-HjLlx6sn.js');
        },
        () => false,
      ),
    ).rejects.toThrow('Failed to fetch dynamically imported module');

    await expect(
      loadWithChunkRecovery(
        async () => {
          throw new Error('Component render bug');
        },
        () => true,
      ),
    ).rejects.toThrow('Component render bug');
  });

  it('returns plain 404 (not SPA HTML) for missing /assets/* chunks and no-cache max-age=0 for public HTML', async () => {
    const distIndex = path.resolve(process.cwd(), 'dist', 'index.html');
    if (!fs.existsSync(distIndex)) {
      return;
    }

    const missingChunk = await request(app).get('/assets/ProductPage-HjLlx6sn.js');
    expect(missingChunk.status).toBe(404);
    expect(String(missingChunk.headers['content-type'])).toContain('text/plain');
    expect(String(missingChunk.headers['content-type'])).not.toContain('text/html');
    expect(String(missingChunk.headers['cache-control'])).toContain('no-store');
    expect(missingChunk.text).toBe('Asset not found.');

    const htmlRes = await request(app).get('/');
    expect(htmlRes.status).toBe(200);
    expect(String(htmlRes.headers['cache-control'])).toContain('no-cache');
    expect(String(htmlRes.headers['cache-control'])).toContain('max-age=0');
    expect(String(htmlRes.headers['cache-control'])).toContain('must-revalidate');
  });
});
