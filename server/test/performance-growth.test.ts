import type { Express } from 'express';
import request from 'supertest';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { BLOG_POSTS } from '../../shared/blog.js';
import { closeDb, execute, type Db } from '../db.js';
import { getOrComputeCachedString } from '../lib/publicCache.js';
import { injectSeoIntoHtml } from '../lib/seo.js';
import { IDS, resetDb, seedFixtures, setupTestApp } from './helpers.js';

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

describe('public caching, payload slimming, preloads & RSS growth feed', () => {
  it('hits in-process cache on repeated reads and invalidates immediately when SQLite mutates', async () => {
    let calls = 0;
    const first = getOrComputeCachedString(
      db,
      'test:key',
      () => {
        calls += 1;
        return JSON.stringify({ count: calls });
      },
      60_000,
    );
    expect(first.hit).toBe(false);
    expect(calls).toBe(1);

    const second = getOrComputeCachedString(
      db,
      'test:key',
      () => {
        calls += 1;
        return JSON.stringify({ count: calls });
      },
      60_000,
    );
    expect(second.hit).toBe(true);
    expect(calls).toBe(1);
    expect(second.etag).toBe(first.etag);

    execute(db, "UPDATE products SET name = 'Mutated Shawl' WHERE id = ?", IDS.product);

    const third = getOrComputeCachedString(
      db,
      'test:key',
      () => {
        calls += 1;
        return JSON.stringify({ count: calls });
      },
      60_000,
    );
    expect(third.hit).toBe(false);
    expect(calls).toBe(2);
  });

  it('sets HTTP Cache-Control + ETag on public GET endpoints and returns 304 on matching If-None-Match', async () => {
    const res1 = await request(app).get('/api/home');
    expect(res1.status).toBe(200);
    expect(String(res1.headers['cache-control'])).toContain('public');
    expect(res1.headers.etag).toBeTruthy();
    expect(res1.body.content.policies).toEqual({});

    const res304 = await request(app)
      .get('/api/home')
      .set('If-None-Match', String(res1.headers.etag));
    expect(res304.status).toBe(304);
  });

  it('serves slim /api/site by default and compact /api/regions?summary=1 for footer navigation', async () => {
    const siteSlim = await request(app).get('/api/site');
    expect(siteSlim.status).toBe(200);
    expect(siteSlim.body.content.homepage).toBeTruthy();
    expect(siteSlim.body.content.policies).toEqual({});

    const siteFull = await request(app).get('/api/site?full=1');
    expect(siteFull.status).toBe(200);
    expect(siteFull.body.content.policies.privacy).toBeTruthy();

    const regionsSummary = await request(app).get('/api/regions?summary=1');
    expect(regionsSummary.status).toBe(200);
    expect(Array.isArray(regionsSummary.body.himalayanRegions)).toBe(true);
    expect(regionsSummary.body.himalayanRegions[0].introText).toBeUndefined();
    expect(regionsSummary.body.himalayanRegions[0].faqs).toBeUndefined();
  });

  it('injects font preloads, image preload, and route modulepreload hints cleanly without breaking HTML SEO tags', () => {
    const baseHtml = '<!doctype html><html><head><title>x</title></head><body><div id="root"></div></body></html>';
    const out = injectSeoIntoHtml(
      baseHtml,
      {
        title: 'Dear Hills',
        description: 'Himalayan crafts and harvests',
        canonicalUrl: 'https://www.dearhills.in/shop',
        preloadImage: '/images/produce/apples.jpg',
      },
      {
        fontPreloads: ['/assets/manrope-latin-wght-normal-abc.woff2'],
        modulePreloads: ['/assets/ShopPage-xyz.js'],
      },
    );
    expect(out).toContain('<link rel="preload" as="image" href="/images/produce/apples.jpg" fetchpriority="high" />');
    expect(out).toContain('<link rel="preload" as="font" type="font/woff2" href="/assets/manrope-latin-wght-normal-abc.woff2" crossorigin="anonymous" />');
    expect(out).toContain('<link rel="modulepreload" href="/assets/ShopPage-xyz.js" />');
    expect(out).toContain('<link rel="canonical" href="https://www.dearhills.in/shop" />');
  });

  it('serves a valid RSS 2.0 feed at /rss.xml including new evergreen SEO guides', async () => {
    const rss = await request(app).get('/rss.xml');
    expect(rss.status).toBe(200);
    expect(String(rss.headers['content-type'])).toContain('application/rss+xml');
    expect(rss.text).toContain('<rss version="2.0"');
    expect(rss.text).toContain('handmade-return-gifts-under-300-500-india');
    expect(rss.text).toContain('chamba-kagzi-walnuts-kinnaur-apples-nutrition-buying-guide');
    expect(rss.text).toContain('winter-shawls-mufflers-himachali-caps-under-500-guide');
    expect(BLOG_POSTS.length).toBeGreaterThanOrEqual(11);
  });
});
