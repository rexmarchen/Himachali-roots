import request from 'supertest';
import { afterAll, beforeEach, describe, expect, it } from 'vitest';
import { closeDb, execute, type Db } from '../db.js';
import { AI_SEARCH_BOT_USER_AGENTS } from '../lib/geo.js';
import { getSeoMetadata, injectSeoIntoHtml } from '../lib/seo.js';
import { IDS, resetDb, seedFixtures, setupTestApp } from './helpers.js';

describe('GEO & AIO readiness (llms.txt, AI crawler robots.txt, entity graphs & SSR)', () => {
  let ctx: ReturnType<typeof setupTestApp>;
  let db: Db;

  beforeEach(() => {
    ctx = setupTestApp();
    db = ctx.db;
    resetDb(db);
    seedFixtures(db);
    execute(db, 'UPDATE products SET is_demo = 0 WHERE id = ?', IDS.product);
    execute(db, 'UPDATE products SET is_demo = 1 WHERE id = ?', IDS.product2);
  });

  afterAll(() => {
    closeDb();
  });

  it('serves cached /llms.txt and /llms-full.txt with real non-demo products, categories & policies', async () => {
    const llms = await request(ctx.app).get('/llms.txt').set('x-forwarded-host', 'www.dearhills.in').expect(200);
    expect(llms.headers['content-type']).toContain('text/markdown');
    expect(llms.headers['etag']).toBeTruthy();
    expect(llms.text).toContain('# DearHills (Dear Hills)');
    expect(llms.text).toContain('https://www.dearhills.in/shop/test-shawl');
    expect(llms.text).toContain('₹1,000');
    expect(llms.text).not.toContain('/shop/second-shawl'); // still marked is_demo = 1

    await request(ctx.app)
      .get('/llms.txt')
      .set('x-forwarded-host', 'www.dearhills.in')
      .set('if-none-match', llms.headers['etag'] as string)
      .expect(304);

    const llmsFull = await request(ctx.app)
      .get('/llms-full.txt')
      .set('x-forwarded-host', 'www.dearhills.in')
      .expect(200);
    expect(llmsFull.headers['content-type']).toContain('text/markdown');
    expect(llmsFull.text).toContain('# DearHills Complete Live Product & Knowledge Catalog');
    expect(llmsFull.text).toContain('### Test Shawl');
    expect(llmsFull.text).toContain('- SKU: TEST-SHAWL');
    expect(llmsFull.text).toContain('Frequently Asked Questions');
  });

  it('welcomes AI search & citation bots in /robots.txt while protecting private routes', async () => {
    const res = await request(ctx.app).get('/robots.txt').expect(200);
    for (const bot of AI_SEARCH_BOT_USER_AGENTS) {
      expect(res.text).toContain(`User-agent: ${bot}`);
    }
    expect(res.text).toContain('Allow: /llms.txt');
    expect(res.text).toContain('Allow: /llms-full.txt');
    expect(res.text).toContain('Disallow: /admin');
    expect(res.text).toContain('Disallow: /checkout');
    expect(res.text).toContain('Disallow: /api/auth/');
  });

  it('emits Organization knowsAbout, Homepage FAQPage, llms.txt alternate link & BlogPosting speakable schema', () => {
    const homeSeo = getSeoMetadata(db, '/', 'www.dearhills.in');
    const graph = (homeSeo.jsonLd as { '@graph': Array<Record<string, unknown>> })['@graph'];

    const org = graph.find((n) => n['@type'] === 'Organization')!;
    expect(org.legalName).toBe('DEAR HILLS');
    expect(Array.isArray(org.knowsAbout)).toBe(true);
    expect(org.publishingPrinciples).toBe('https://www.dearhills.in/sourcing');

    const faq = graph.find((n) => n['@type'] === 'FAQPage') as { mainEntity: unknown[] };
    expect(faq).toBeTruthy();
    expect(faq.mainEntity.length).toBeGreaterThanOrEqual(4);
    expect(homeSeo.ssrHtml).toContain('Quick Facts &amp; Direct Answers');

    const injected = injectSeoIntoHtml(
      '<!doctype html><html><head><title>x</title></head><body><div id="root"></div></body></html>',
      homeSeo,
    );
    expect(injected).toContain('href="https://www.dearhills.in/llms.txt"');

    const blogSeo = getSeoMetadata(
      db,
      '/blog/how-to-choose-winter-shawl-or-stole-india-guide',
      'www.dearhills.in',
    );
    const blogGraph = (blogSeo.jsonLd as { '@graph': Array<Record<string, unknown>> })['@graph'];
    const article = blogGraph.find((n) => n['@type'] === 'BlogPosting')!;
    expect(article.inLanguage).toBe('en-IN');
    expect(article.speakable).toEqual({
      '@type': 'SpeakableSpecification',
      cssSelector: ['h1', 'article p:first-of-type'],
    });
  });
});
