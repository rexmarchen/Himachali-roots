import fs from 'node:fs';
import path from 'node:path';
import type { Express } from 'express';
import request from 'supertest';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { closeDb, execute, queryOne, type Db } from '../db.js';
import { getSeoMetadata, injectSeoIntoHtml } from '../lib/seo.js';
import { buildProductImageAlt, evaluateProductSeo, fitSeoTitle } from '../../shared/seo.js';
import { BLOG_POSTS } from '../../shared/blog.js';
import { getCategoryGuide } from '../../shared/categoryGuides.js';
import { applyProductionSeoOptimizations } from '../scripts/applyProductionSeo.js';
import { seedHandmadeAffiliatedProducts } from '../scripts/seedHandmadeAffiliatedProducts.js';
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

describe('Production SEO system, schema overrides, blog CMS, redirects & compliance guards', () => {
  it('trims long SEO titles cleanly at word boundaries without mid-word ellipsis artifacts', () => {
    const fitted = fitSeoTitle(
      'Cream Wool Winter Shawl with Woven Geometric Border & Fringe Tassels | Dear Hills',
      60,
    );
    expect(fitted.length).toBeLessThanOrEqual(60);
    expect(fitted).toContain('| Dear Hills');
    expect(fitted).not.toMatch(/B…|\s…|…/);
  });

  it('prevents false handmade claims in product image alt text for produce or unverified items', () => {
    const orchardAlt = buildProductImageAlt('Kinnaur Royal Gala Apples', 'Kinnaur', 'Anshu', {
      categorySlug: 'fruits-and-fresh-produce',
      originVerified: true,
    });
    expect(orchardAlt.toLowerCase()).not.toContain('handmade');

    const panipatAlt = buildProductImageAlt('Cream Wool Winter Shawl', 'Panipat', 'Anshu', {
      categorySlug: 'shawls-and-weaves',
      originVerified: false,
      materials: 'Wool',
    });
    expect(panipatAlt.toLowerCase()).not.toContain('handmade');
    expect(panipatAlt).toContain('Wool');

    const craftAlt = buildProductImageAlt('Carved Cedar Box', 'Chamba', 'Chamba Studio', {
      categorySlug: 'crafts-and-handicrafts',
      originVerified: true,
    });
    expect(craftAlt.toLowerCase()).toContain('handmade in chamba');
  });

  it('honors custom product/category SEO fields, OWN_DELIVERY shippingDetails ₹12, and seo_noindex exclusion', async () => {
    const baseHtml = fs.readFileSync(path.resolve(process.cwd(), 'index.html'), 'utf8');

    execute(
      db,
      `UPDATE products
          SET seo_title = 'Custom Shawl Title Under 60 Chars | Dear Hills',
              seo_meta_description = 'Custom search description tailored for real wool winter shawl shoppers across India.',
              primary_keyword = 'winter wool shawl India',
              fulfilment_method = 'OWN_DELIVERY',
              shipping_config_json = '{"fulfilmentMethod":"OWN_DELIVERY","deliveryChargePaise":1200}'
        WHERE id = ?`,
      IDS.product,
    );

    const pdpSeo = getSeoMetadata(db, '/shop/test-shawl', 'www.dearhills.in');
    expect(pdpSeo.title).toBe('Custom Shawl Title Under 60 Chars | Dear Hills');
    expect(pdpSeo.description).toBe(
      'Custom search description tailored for real wool winter shawl shoppers across India.',
    );
    const pdpHtml = injectSeoIntoHtml(baseHtml, pdpSeo);
    const ldMatch = pdpHtml.match(/id="seo-structured-data">([\s\S]*?)<\/script>/i);
    const ld = JSON.parse(ldMatch![1]) as { '@graph': Array<Record<string, unknown>> };
    const productNode = ld['@graph'].find((n) => n['@type'] === 'Product') as {
      offers: { shippingDetails: { shippingRate: { value: string; currency: string } } };
    };
    expect(productNode.offers.shippingDetails.shippingRate.value).toBe('12.00');
    expect(productNode.offers.shippingDetails.shippingRate.currency).toBe('INR');

    // Marking seo_noindex excludes product from sitemap & Merchant feed
    execute(db, 'UPDATE products SET seo_noindex = 1 WHERE id = ?', IDS.product);
    expect(getSeoMetadata(db, '/shop/test-shawl', 'www.dearhills.in').noindex).toBe(true);
    const sitemap = await request(app).get('/sitemap.xml').set('Host', 'www.dearhills.in');
    expect(sitemap.text).not.toContain('/shop/test-shawl');
    const feed = await request(app).get('/feeds/google-merchant.xml').set('Host', 'www.dearhills.in');
    expect(feed.text).not.toContain('/shop/test-shawl');
  });

  it('gives distinct metadata to /blog vs /guides, preloads hero WebP on /, and serves valid SSR category links', () => {
    const blogSeo = getSeoMetadata(db, '/blog', 'www.dearhills.in');
    const guidesSeo = getSeoMetadata(db, '/guides', 'www.dearhills.in');
    expect(blogSeo.title).not.toBe(guidesSeo.title);
    expect(blogSeo.description).not.toBe(guidesSeo.description);

    const baseHtml = fs.readFileSync(path.resolve(process.cwd(), 'index.html'), 'utf8');
    const homeSeo = getSeoMetadata(db, '/', 'www.dearhills.in');
    const homeHtml = injectSeoIntoHtml(baseHtml, homeSeo);
    expect(homeHtml).toContain('type="image/webp" fetchpriority="high"');
    expect(homeHtml).toContain('/categories/shawls-and-weaves');
    expect(homeHtml).toContain('/categories/fruits-and-fresh-produce');
    expect(homeHtml).not.toContain('/categories/tea-and-infusions');
  });

  it('supports Admin Blog CMS CRUD, product SEO audit endpoint, image alt editing, and idempotent catalog SEO seeding', async () => {
    const admin = await login(app, 'admin@test.local');

    // Admin updates product SEO fields & image alt
    const patchProd = await mutate(admin.patch(`/api/admin/products/${IDS.product}`)).send({
      seoTitle: 'Admin Updated Shawl Title | Dear Hills',
      seoMetaDescription: 'Admin edited SEO meta description covering verified wool wrap attributes cleanly.',
      primaryKeyword: 'admin wool shawl',
    });
    expect(patchProd.status).toBe(200);

    const imgRow = queryOne<{ id: string }>(db, 'SELECT id FROM product_images WHERE product_id = ? LIMIT 1', IDS.product);
    if (imgRow) {
      const patchImg = await mutate(admin.patch(`/api/admin/products/${IDS.product}/images/${imgRow.id}`)).send({
        alt: 'Updated descriptive alt text for cream wool geometric border shawl',
      });
      expect(patchImg.status).toBe(200);
    }

    // Create a custom blog post via Admin Blog CMS
    const createdPost = await mutate(admin.post('/api/admin/blog')).send({
      title: 'How to Care for High-Altitude Winter Mufflers & Wool Caps in India',
      slug: 'how-to-care-for-winter-mufflers-and-wool-caps',
      metaTitle: 'Care for Winter Mufflers & Wool Caps | Dear Hills',
      metaDescription: 'Learn simple steps to brush, air, fold, and store winter wool mufflers and velvet-band Himachali caps without warping.',
      primaryKeyword: 'winter muffler care guide',
      category: 'Fabric Care & Styling',
      publishedAt: '2026-11-28',
      coverImage: '/images/own/dh-own-cmm-04-1.jpg',
      coverAlt: 'Cream winter wool muffler with geometric tassel borders laid flat',
      summary: 'A step-by-step wool and velvet-band cleaning checklist to preserve winter scarves and caps season after season.',
      content:
        'Keeping winter wool scarves and caps crisp relies on cold gentle soaking and shaded flat drying. '.repeat(12),
      relatedProductSlugs: ['test-shawl'],
      relatedCategorySlugs: ['test-weaves'],
      tags: ['winter muffler care guide', 'wool cap storage'],
      status: 'published',
    });
    expect(createdPost.status).toBe(201);

    const publicBlogRes = await request(app).get('/api/blog/how-to-care-for-winter-mufflers-and-wool-caps');
    expect(publicBlogRes.status).toBe(200);
    expect(publicBlogRes.body.post.primaryKeyword).toBe('winter muffler care guide');

    const sitemapWithCustomPost = await request(app).get('/sitemap.xml').set('Host', 'www.dearhills.in');
    expect(sitemapWithCustomPost.text).toContain('/blog/how-to-care-for-winter-mufflers-and-wool-caps');

    // Audit endpoint returns structured score
    const auditRes = await admin.get('/api/admin/seo/audit');
    expect(auditRes.status).toBe(200);
    expect(Array.isArray(auditRes.body.products)).toBe(true);
    const localAudit = evaluateProductSeo({
      name: 'Test',
      seoTitle: 'Optimal Title Under Sixty Characters | Dear Hills',
      seoMetaDescription: 'Unique factual description exceeding one hundred and ten characters with authentic product highlights for Indian shoppers.',
      description: 'word '.repeat(130),
      primaryKeyword: 'optimal title',
      imageAlts: ['Descriptive photo of product on plain table'],
    });
    expect(localAudit.score).toBe(100);

    // Idempotent production script applies cleanly even on fixture DB (0 crashes, seeds blogs)
    const firstRun = applyProductionSeoOptimizations(db);
    const secondRun = applyProductionSeoOptimizations(db);
    expect(firstRun.productsUpdated).toBe(secondRun.productsUpdated);
  });

  it('optimizes handmade products, gifting category indexability, weight schema & craft blog post to 100/100 SEO score', async () => {
    seedHandmadeAffiliatedProducts(db, { sellerId: IDS.seller });
    applyProductionSeoOptimizations(db);

    const hmdProducts = db
      .prepare(
        `SELECT p.sku, p.name, p.seo_title, p.seo_meta_description, p.short_description, p.description, p.primary_keyword, p.seo_noindex
           FROM products p WHERE p.sku LIKE 'DH-HMD-%' ORDER BY p.sku`,
      )
      .all() as Array<{
      sku: string;
      name: string;
      seo_title: string | null;
      seo_meta_description: string | null;
      short_description: string | null;
      description: string;
      primary_keyword: string | null;
      seo_noindex: number;
    }>;

    expect(hmdProducts).toHaveLength(12);
    for (const prod of hmdProducts) {
      const alts = (
        db
          .prepare('SELECT alt FROM product_images WHERE product_id = (SELECT id FROM products WHERE sku = ?)')
          .all(prod.sku) as Array<{ alt: string }>
      ).map((r) => r.alt);
      const result = evaluateProductSeo({
        name: prod.name,
        seoTitle: prod.seo_title,
        seoMetaDescription: prod.seo_meta_description,
        shortDescription: prod.short_description,
        description: prod.description,
        primaryKeyword: prod.primary_keyword,
        imageAlts: alts,
        seoNoindex: prod.seo_noindex === 1,
      });
      expect(result.warnings, `${prod.sku} warnings: ${result.warnings.join('; ')}`).toEqual([]);
      expect(result.score).toBe(100);
    }

    // Curated gifting category must be indexable with ItemList JSON-LD and present in /sitemap.xml
    const giftingSeo = getSeoMetadata(db, '/categories/gifting', 'www.dearhills.in');
    expect(giftingSeo.noindex).toBe(false);
    expect(giftingSeo.title).toContain('Dear Hills');
    const giftingGraph = (giftingSeo.jsonLd as { '@graph': Array<Record<string, unknown>> })['@graph'];
    const itemList = giftingGraph.find((n) => n['@type'] === 'ItemList') as { itemListElement: unknown[] };
    expect(itemList.itemListElement.length).toBeGreaterThanOrEqual(4);

    // Product JSON-LD emits QuantitativeValue weight when weight_g > 0
    const bagSeo = getSeoMetadata(db, '/shop/macrame-crossbody-bag-women-handmade', 'www.dearhills.in');
    const bagGraph = (bagSeo.jsonLd as { '@graph': Array<Record<string, unknown>> })['@graph'];
    const bagEntity = bagGraph.find((n) => n['@type'] === 'Product') as {
      image?: string[];
      weight?: { '@type': string; value: number; unitCode: string };
    };
    expect(bagEntity.weight?.unitCode).toBe('GRM');
    expect(bagEntity.weight?.value).toBeGreaterThan(0);
    expect(bagEntity.image?.[0]).toContain('/images/handmade/macrame-crossbody-bag.jpg?v=');

    const sitemap = await request(app).get('/sitemap.xml').set('Host', 'www.dearhills.in');
    expect(sitemap.text).toContain('/categories/gifting');
    expect(sitemap.text).toContain('/categories/crafts-and-handicrafts');
    expect(sitemap.text).toContain('/blog/handmade-crochet-flowers-macrame-bags-gift-decor-guide');
    expect(sitemap.text).toContain('/blog/handmade-birthday-gift-ideas-crochet-flowers-bags-india');
    expect(sitemap.text).toContain('/blog/indian-winter-layering-womens-jacket-mufflers-shawls-guide');
  });

  it('renders rich first-byte SSR HTML, category FAQPage schemas, weight>=20g guard & 8 verified guides', async () => {
    seedHandmadeAffiliatedProducts(db, { sellerId: IDS.seller });
    applyProductionSeoOptimizations(db);

    const shell =
      '<!doctype html><html><head><title>Dear Hills</title><meta name="description" content="" /><link rel="canonical" href="" /></head><body><div id="root"></div></body></html>';

    // Product SSR HTML includes price, product heading, and link back to category (with single H1)
    const bagSeo = getSeoMetadata(db, '/shop/macrame-crossbody-bag-women-handmade', 'www.dearhills.in');
    const bagHtml = injectSeoIntoHtml(shell, bagSeo);
    expect(bagHtml.match(/<h1[\s>]/g)?.length).toBe(1);
    expect(bagHtml).toContain('₹253');
    expect(bagHtml).toContain('/categories/crafts-and-handicrafts');
    expect(bagHtml).toContain('"@type":"Product"');
    expect(bagHtml).toContain('"price":"253.00"');

    // Category SSR HTML includes product links, H2 highlights, FAQPage JSON-LD, and Related Collections
    const craftSeo = getSeoMetadata(db, '/categories/crafts-and-handicrafts', 'www.dearhills.in');
    const craftHtml = injectSeoIntoHtml(shell, craftSeo);
    expect(craftHtml.match(/<h1[\s>]/g)?.length).toBe(1);
    expect(craftHtml).toContain('"@type":"FAQPage"');
    expect(craftHtml).toContain('/shop/macrame-crossbody-bag-women-handmade');
    expect(craftHtml).toContain('/categories/gifting');
    expect(getCategoryGuide('crafts-and-handicrafts')?.faqs.length).toBeGreaterThanOrEqual(2);

    // Blog SSR HTML includes full article prose and FAQPage schema
    const birthdayBlogSlug = 'handmade-birthday-gift-ideas-crochet-flowers-bags-india';
    const blogSeo = getSeoMetadata(db, `/blog/${birthdayBlogSlug}`, 'www.dearhills.in');
    const blogHtml = injectSeoIntoHtml(shell, blogSeo);
    expect(blogHtml.match(/<h1[\s>]/g)?.length).toBe(1);
    expect(blogHtml).toContain('"@type":"BlogPosting"');
    expect(blogHtml).toContain('"@type":"FAQPage"');
    expect(blogHtml).toContain('Crochet Sunflower Pot');

    expect(BLOG_POSTS.length).toBeGreaterThanOrEqual(8);
    const giftPost = BLOG_POSTS.find((p) => p.slug === birthdayBlogSlug);
    const winterPost = BLOG_POSTS.find(
      (p) => p.slug === 'indian-winter-layering-womens-jacket-mufflers-shawls-guide',
    );
    expect(giftPost?.content.trim().split(/\s+/).length ?? 0).toBeGreaterThanOrEqual(500);
    expect(winterPost?.content.trim().split(/\s+/).length ?? 0).toBeGreaterThanOrEqual(500);

    // Sub-20g weight placeholder guard in JSON-LD and Google Merchant XML feed
    execute(db, "UPDATE products SET weight_g = 1 WHERE sku = 'DH-HMD-CSP-02'");
    const potSeo = getSeoMetadata(db, '/shop/crochet-sunflower-pot-handmade-home-decor', 'www.dearhills.in');
    const potGraph = (potSeo.jsonLd as { '@graph': Array<Record<string, unknown>> })['@graph'];
    const potEntity = potGraph.find((n) => n['@type'] === 'Product') as { weight?: unknown };
    expect(potEntity.weight).toBeUndefined();

    const feedRes = await request(app).get('/feeds/google-merchant.xml').set('Host', 'www.dearhills.in');
    expect(feedRes.status).toBe(200);
    expect(feedRes.text).toContain('<g:shipping_weight>');
    expect(feedRes.text).not.toContain('<g:shipping_weight>1 g</g:shipping_weight>');
    expect(feedRes.text).not.toContain('<g:shipping_weight>10 g</g:shipping_weight>');
  });

  it('serves updated published Privacy Policy and Authenticity & Affiliated Sourcing disclosure across API & SSR', async () => {
    const privacyApi = await request(app).get('/api/policies/privacy');
    expect(privacyApi.status).toBe(200);
    expect(privacyApi.body.policy.status).toBe('published');
    expect(privacyApi.body.policy.lastUpdated).toBe('2 December 2026');
    const privacyBody = JSON.stringify(privacyApi.body.policy);
    expect(privacyBody).toContain('Digital Personal Data Protection Act, 2023');
    expect(privacyBody).toContain('8 financial years');
    expect(privacyBody).toContain('MongoDB Atlas');

    const authApi = await request(app).get('/api/policies/authenticity');
    expect(authApi.status).toBe(200);
    expect(authApi.body.policy.status).toBe('published');
    expect(authApi.body.policy.lastUpdated).toBe('2 December 2026');
    const authBody = JSON.stringify(authApi.body.policy);
    expect(authBody).toContain('not all products sold on DEAR HILLS are original');
    expect(authBody).toContain('Affiliated');

    const shell =
      '<!doctype html><html><head><title>Dear Hills</title><meta name="description" content="" /><link rel="canonical" href="" /></head><body><div id="root"></div></body></html>';
    const privacyHtml = injectSeoIntoHtml(shell, getSeoMetadata(db, '/policies/privacy', 'www.dearhills.in'));
    expect(privacyHtml.match(/<h1[\s>]/g)?.length).toBe(1);
    expect(privacyHtml).toContain('2 December 2026');
    expect(privacyHtml).toContain('Personal data we collect');

    const authHtml = injectSeoIntoHtml(shell, getSeoMetadata(db, '/policies/authenticity', 'www.dearhills.in'));
    expect(authHtml.match(/<h1[\s>]/g)?.length).toBe(1);
    expect(authHtml).toContain('not every product is original');
  });

  it('fixes 404 breadcrumb URLs, emits Offer.validFrom & hreflang en-in, disambiguates /contact, and filters dead guide links', () => {
    seedHandmadeAffiliatedProducts(db, { sellerId: IDS.seller });
    applyProductionSeoOptimizations(db);

    const shell =
      '<!doctype html><html><head><title>Dear Hills</title><meta name="description" content="" /><link rel="canonical" href="" /></head><body><div id="root"></div></body></html>';

    // 1. Affiliated craft (region='India', region_slug='india') must NOT emit 404 /regions/india breadcrumb & must emit Offer.validFrom + mpn
    const bagSeo = getSeoMetadata(db, '/shop/macrame-crossbody-bag-women-handmade', 'www.dearhills.in');
    const bagHtml = injectSeoIntoHtml(shell, bagSeo);
    const bagGraph = (bagSeo.jsonLd as { '@graph': Array<Record<string, unknown>> })['@graph'];
    const prodEntity = bagGraph.find((n) => n['@type'] === 'Product') as {
      mpn?: string;
      offers?: { validFrom?: string; price?: string };
    };
    const crumbEntity = bagGraph.find((n) => n['@type'] === 'BreadcrumbList') as {
      itemListElement: Array<{ item?: string }>;
    };
    expect(prodEntity.mpn).toBeTruthy();
    expect(prodEntity.offers?.validFrom).toMatch(/^\d{4}-\d{2}-\d{2}$/);
    expect(crumbEntity.itemListElement.some((c) => c.item?.includes('/regions/india'))).toBe(false);
    expect(bagHtml).toContain('hreflang="en-in"');
    expect(bagHtml).toContain('hreflang="x-default"');
    expect(bagHtml).toContain('<h2>More in');
    expect(bagHtml).toContain('/shop/crochet-sunflower-pot-handmade-home-decor');

    // 2. Himachal valley product (region_slug='kullu') maps cleanly to /regions/himachal-pradesh instead of 404 /regions/kullu
    execute(db, "UPDATE products SET region = 'Kullu Valley', region_slug = 'kullu' WHERE id = ?", IDS.product);
    const shawlSeo = getSeoMetadata(db, '/shop/test-shawl', 'www.dearhills.in');
    const shawlCrumbs = (shawlSeo.jsonLd as { '@graph': Array<Record<string, unknown>> })['@graph'].find(
      (n) => n['@type'] === 'BreadcrumbList',
    ) as { itemListElement: Array<{ item?: string }> };
    expect(shawlCrumbs.itemListElement.some((c) => c.item === 'https://www.dearhills.in/regions/himachal-pradesh')).toBe(true);
    expect(shawlCrumbs.itemListElement.some((c) => c.item?.includes('/regions/kullu'))).toBe(false);

    // 3. Noindex pages omit hreflang tags
    const cartHtml = injectSeoIntoHtml(shell, getSeoMetadata(db, '/cart', 'www.dearhills.in'));
    expect(cartHtml).not.toContain('hreflang=');

    // 4. /contact removes generic Customer Support clash while staying clear for Dear Hills shoppers
    const contactSeo = getSeoMetadata(db, '/contact', 'www.dearhills.in');
    expect(contactSeo.title).toContain('Dear Hills Helpdesk');
    expect(contactSeo.title).not.toContain('Customer Support');
    expect(contactSeo.title.length).toBeLessThanOrEqual(60);
    expect(contactSeo.ssrHtml).toContain('www.dearhills.in');

    // 5. Winter hamper guide renders stocked product links and omits empty tea-and-infusions link
    const hamperSeo = getSeoMetadata(db, '/guides/himalayan-gifting-authentic-winter-hamper-guide', 'www.dearhills.in');
    expect(hamperSeo.ssrHtml).toContain('/shop/pastel-crochet-flower-bouquet-gift-box-handmade');
    expect(hamperSeo.ssrHtml).not.toContain('/categories/tea-and-infusions');
  });
});
