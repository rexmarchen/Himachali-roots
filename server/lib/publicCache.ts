import { createHash } from 'node:crypto';
import type { Request, Response } from 'express';
import type { Db } from '../db.js';

interface CachedJsonEntry {
  version: string;
  expiresAt: number;
  json: string;
  etag: string;
}

const MAX_CACHE_ENTRIES = 250;
const cacheByDb = new WeakMap<Db, Map<string, CachedJsonEntry>>();

function readDbVersion(db: Db): string {
  const tcRow = db.prepare('SELECT total_changes() AS tc').get() as { tc: number | bigint } | undefined;
  const dvRow = db.prepare('PRAGMA data_version').get() as { data_version: number | bigint } | undefined;
  return `${tcRow?.tc ?? 0}:${dvRow?.data_version ?? 0}`;
}

function getStore(db: Db): Map<string, CachedJsonEntry> {
  let store = cacheByDb.get(db);
  if (!store) {
    store = new Map();
    cacheByDb.set(db, store);
  }
  return store;
}

export interface SendCachedOptions {
  ttlMs?: number;
  cacheControl?: string;
  contentType?: string;
}

export function getOrComputeCachedString(
  db: Db,
  key: string,
  compute: () => string,
  ttlMs = 30_000,
): { payload: string; etag: string; hit: boolean } {
  const store = getStore(db);
  const now = Date.now();
  const version = readDbVersion(db);
  const existing = store.get(key);
  if (existing && existing.version === version && existing.expiresAt > now) {
    return { payload: existing.json, etag: existing.etag, hit: true };
  }

  const payload = compute();
  const etag = `"${createHash('sha1').update(payload).digest('base64url').slice(0, 16)}"`;

  if (store.size >= MAX_CACHE_ENTRIES && !store.has(key)) {
    const oldestKey = store.keys().next().value;
    if (oldestKey !== undefined) store.delete(oldestKey);
  }
  store.set(key, { version, expiresAt: now + ttlMs, json: payload, etag });
  return { payload, etag, hit: false };
}

export function getOrComputeCachedValue<T>(
  db: Db,
  key: string,
  compute: () => T,
  ttlMs = 30_000,
): T {
  const { payload } = getOrComputeCachedString(db, key, () => JSON.stringify(compute()), ttlMs);
  return JSON.parse(payload) as T;
}

export function sendCachedPublicResponse(
  req: Request,
  res: Response,
  db: Db,
  key: string,
  computePayload: () => unknown,
  options: SendCachedOptions = {},
): void {
  const ttlMs = options.ttlMs ?? 30_000;
  const contentType = options.contentType ?? 'application/json; charset=utf-8';
  const cacheControl = options.cacheControl ?? 'public, max-age=60, stale-while-revalidate=300';

  const { payload, etag } = getOrComputeCachedString(
    db,
    key,
    () => {
      const value = computePayload();
      return typeof value === 'string' ? value : JSON.stringify(value);
    },
    ttlMs,
  );

  res.setHeader('Cache-Control', cacheControl);
  res.setHeader('ETag', etag);
  res.setHeader('Vary', 'Accept-Encoding');

  const ifNoneMatch = req.headers['if-none-match'];
  if (typeof ifNoneMatch === 'string' && ifNoneMatch.split(',').some((token) => token.trim() === etag)) {
    res.status(304).end();
    return;
  }

  res.type(contentType).send(payload);
}
