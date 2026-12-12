import assert from 'node:assert';

const BASE = process.env.SEO_VERIFY_URL ?? 'http://localhost:8787';

async function runTests() {
  console.log(`--- Starting Live SEO Verification (${BASE}) ---`);

  // 1. Health
  const health = await fetch(`${BASE}/api/health/ready`).then((r) => r.json());
  assert.strictEqual(health.status, 'ok', 'Health status should be ok');
  console.log('✓ Health ready check passed');

  // 2. Robots.txt & API X-Robots-Tag
  const robotsRes = await fetch(`${BASE}/robots.txt`);
  assert.strictEqual(robotsRes.status, 200, 'Robots.txt status 200');
  const robotsText = await robotsRes.text();
  assert.ok(robotsText.includes('User-agent: *'), 'Robots.txt has user-agent');
  assert.ok(robotsText.includes('Allow: /api/products'), 'Robots.txt allows public /api/products for Googlebot WRS');
  assert.ok(!/^Disallow:\s*\/api\/\s*$/m.test(robotsText), 'Robots.txt does not blanket-block /api/');
  assert.ok(robotsText.includes('Disallow: /admin'), 'Robots.txt disallows admin');
  assert.ok(robotsText.includes('Disallow: /checkout'), 'Robots.txt disallows checkout');
  assert.ok(!robotsText.includes('\nDisallow: /sell\n'), 'Robots.txt does not block /sell landing page');
  assert.ok(robotsText.includes('Sitemap:'), 'Robots.txt has Sitemap directive');
  const apiProductsRes = await fetch(`${BASE}/api/products`);
  assert.strictEqual(apiProductsRes.status, 200, 'Public /api/products returns 200');
  assert.strictEqual(apiProductsRes.headers.get('x-robots-tag'), 'noindex, nofollow', '/api/products returns X-Robots-Tag noindex');
  console.log('✓ /robots.txt and API X-Robots-Tag verified');

  // 3. Sitemap.xml
  const sitemapRes = await fetch(`${BASE}/sitemap.xml`);
  assert.strictEqual(sitemapRes.status, 200, 'Sitemap.xml status 200');
  assert.ok(sitemapRes.headers.get('content-type')?.includes('xml'), 'Sitemap content-type is xml');
  const sitemapXml = await sitemapRes.text();
  assert.ok(sitemapXml.includes('<loc>'), 'Sitemap has loc tags');
  assert.ok(sitemapXml.includes('/shop'), 'Sitemap has /shop');
  assert.ok(sitemapXml.includes('/faq'), 'Sitemap has /faq');
  assert.ok(
    sitemapXml.includes('/blog/how-to-choose-winter-shawl-or-stole-india-guide'),
    'Sitemap has Mountain Journal blog articles',
  );
  assert.ok(
    sitemapXml.includes('/blog/handmade-crochet-flowers-macrame-bags-gift-decor-guide'),
    'Sitemap has handmade crochet & macrame gifting blog article',
  );
  assert.ok(sitemapXml.includes('/categories/crafts-and-handicrafts'), 'Sitemap has crafts category');
  assert.ok(sitemapXml.includes('/categories/gifting'), 'Sitemap has curated gifting category');
  assert.ok(!sitemapXml.includes('-demo</loc>'), 'Sitemap excludes demo sellers');
  assert.ok(!sitemapXml.includes('/shop/fresh-banana</loc>'), 'Sitemap excludes ₹1 test listing');
  assert.ok(sitemapXml.includes('xmlns:image="http://www.google.com/schemas/sitemap-image/1.1"'), 'Sitemap has image namespace');
  console.log('✓ /sitemap.xml verified (length: ' + sitemapXml.length + ' chars)');

  // 4. Google Merchant Feed
  const feedRes = await fetch(`${BASE}/feeds/google-merchant.xml`);
  assert.strictEqual(feedRes.status, 200, 'Merchant feed status 200');
  assert.ok(feedRes.headers.get('content-type')?.includes('xml'), 'Merchant feed content-type is xml');
  const feedXml = await feedRes.text();
  assert.ok(feedXml.includes('xmlns:g="http://base.google.com/ns/1.0"'), 'Merchant feed has Google namespace');
  assert.ok(!feedXml.includes('DEMO-'), 'Merchant feed excludes demo SKUs');
  assert.ok(!feedXml.includes('fresh-banana'), 'Merchant feed excludes ₹1 test listing');
  console.log('✓ /feeds/google-merchant.xml verified');

  // 5. Homepage Pre-rendered HTML
  const homeRes = await fetch(`${BASE}/`, { headers: { 'x-forwarded-host': 'www.dearhills.in' } });
  assert.strictEqual(homeRes.status, 200, 'Homepage status 200');
  const homeHtml = await homeRes.text();
  assert.ok(homeHtml.includes('Dear Hills — Winter Shawls, Caps &amp; Produce'), 'Home has title');
  assert.ok(homeHtml.includes('DearHills.in'), 'Home includes DearHills.in brand token');
  assert.ok(homeHtml.includes('favicon-192x192.png'), 'Home references raster PNG icon/logo');
  assert.ok(homeHtml.includes('"alternateName":["DEAR HILLS","DearHills","dearhills","dearhills.in"]'), 'Home includes dearhills alternateName');
  assert.ok(homeHtml.includes('<link rel="canonical" href="https://www.dearhills.in/" />'), 'Home has canonical');
  assert.ok(homeHtml.includes('id="seo-structured-data"'), 'Home has JSON-LD');
  assert.ok(homeHtml.includes('"@type":"Organization"'), 'Home has Organization schema');
  assert.ok(homeHtml.includes('"@type":"WebSite"'), 'Home has WebSite schema');
  assert.ok(homeHtml.includes('<h1>Dear Hills'), 'Home has first-byte semantic H1');
  console.log('✓ Homepage SEO Pre-rendering & Organization Schema verified');

  // 5b. PNG Favicon & Web App Manifest
  const iconRes = await fetch(`${BASE}/favicon-192x192.png`);
  assert.strictEqual(iconRes.status, 200, 'favicon-192x192.png reachable');
  const manifestRes = await fetch(`${BASE}/site.webmanifest`);
  assert.strictEqual(manifestRes.status, 200, 'site.webmanifest reachable');
  console.log('✓ Raster favicons & manifest verified');

  // 6. Product & Category Structured Data Checks
  const handmadeRes = await fetch(`${BASE}/shop/pastel-crochet-flower-bouquet-gift-box-handmade`, {
    headers: { 'x-forwarded-host': 'www.dearhills.in' },
  });
  assert.strictEqual(handmadeRes.status, 200, 'Handmade bouquet product page status 200');
  const handmadeHtml = await handmadeRes.text();
  assert.ok(handmadeHtml.includes('"@type":"Product"'), 'Handmade product has Product schema');
  assert.ok(handmadeHtml.includes('"@type":"BreadcrumbList"'), 'Handmade product has BreadcrumbList');
  assert.ok(handmadeHtml.includes('Pastel Crochet Flower Bouquet Gift Box | Dear Hills'), 'Handmade product has clean SEO title');
  assert.ok(handmadeHtml.includes('₹') && handmadeHtml.includes('/categories/crafts-and-handicrafts'), 'Handmade product SSR HTML renders price and category internal link');

  const craftCatRes = await fetch(`${BASE}/categories/crafts-and-handicrafts`, {
    headers: { 'x-forwarded-host': 'www.dearhills.in' },
  });
  assert.strictEqual(craftCatRes.status, 200, 'Handmade crafts category page status 200');
  const craftCatHtml = await craftCatRes.text();
  assert.ok(craftCatHtml.includes('"@type":"ItemList"'), 'Handmade crafts category has ItemList schema');
  assert.ok(craftCatHtml.includes('"@type":"FAQPage"'), 'Handmade crafts category has FAQPage schema');
  assert.ok(
    craftCatHtml.includes('/shop/pastel-crochet-flower-bouquet-gift-box'),
    'Handmade crafts category SSR HTML exposes crawlable product links',
  );

  const giftingCatRes = await fetch(`${BASE}/categories/gifting`, {
    headers: { 'x-forwarded-host': 'www.dearhills.in' },
  });
  assert.strictEqual(giftingCatRes.status, 200, 'Gifting category page status 200');
  const giftingCatHtml = await giftingCatRes.text();
  assert.ok(!giftingCatHtml.includes('<meta name="robots" content="noindex, nofollow" />'), 'Gifting category is indexable');
  assert.ok(giftingCatHtml.includes('"@type":"ItemList"'), 'Gifting category has ItemList schema');

  const applesRes = await fetch(`${BASE}/shop/apples`, {
    headers: { 'x-forwarded-host': 'www.dearhills.in' },
  });
  if (applesRes.status === 200) {
    const applesHtml = await applesRes.text();
    assert.ok(
      applesHtml.includes('Fresh Himalayan Red Apples Box Online | Dear Hills') && !applesHtml.includes('Handcrafted'),
      'Apples produce page uses orchard SEO title without Handcrafted',
    );
    console.log('✓ /shop/apples produce SEO title verified');
  }
  console.log('✓ Product & category SEO metadata verified');

  // 7. FAQ Page & FAQPage Structured Data
  const faqRes = await fetch(`${BASE}/faq`, { headers: { 'x-forwarded-host': 'www.dearhills.in' } });
  assert.strictEqual(faqRes.status, 200, 'FAQ status 200');
  const faqHtml = await faqRes.text();
  assert.ok(faqHtml.includes('<link rel="canonical" href="https://www.dearhills.in/faq" />'), 'FAQ has canonical');
  assert.ok(faqHtml.includes('"@type":"FAQPage"'), 'FAQ has FAQPage schema');
  console.log('✓ FAQPage Schema verified');

  // 8. Blog Post FAQPage Schema
  const blogRes = await fetch(`${BASE}/blog/handmade-crochet-flowers-macrame-bags-gift-decor-guide`, {
    headers: { 'x-forwarded-host': 'www.dearhills.in' },
  });
  assert.strictEqual(blogRes.status, 200, 'Blog post status 200');
  const blogHtml = await blogRes.text();
  assert.ok(blogHtml.includes('"@type":"BlogPosting"'), 'Blog post has BlogPosting schema');
  assert.ok(blogHtml.includes('"@type":"FAQPage"'), 'Blog post has FAQPage schema');
  for (const newGuideSlug of [
    'handmade-birthday-gift-ideas-crochet-flowers-bags-india',
    'indian-winter-layering-womens-jacket-mufflers-shawls-guide',
  ]) {
    const newBlogRes = await fetch(`${BASE}/blog/${newGuideSlug}`, {
      headers: { 'x-forwarded-host': 'www.dearhills.in' },
    });
    assert.strictEqual(newBlogRes.status, 200, `Blog guide /blog/${newGuideSlug} returns HTTP 200`);
    const newBlogHtml = await newBlogRes.text();
    assert.ok(newBlogHtml.includes('"@type":"BlogPosting"'), `${newGuideSlug} has BlogPosting schema`);
    assert.ok(newBlogHtml.includes('"@type":"FAQPage"'), `${newGuideSlug} has FAQPage schema`);
    assert.ok(sitemapXml.includes(`/blog/${newGuideSlug}`), `${newGuideSlug} appears in sitemap.xml`);
  }
  console.log('✓ Blog Post BlogPosting & FAQPage Schema verified (all guides)');

  // Google Merchant XML feed guard against bogus < 20g placeholder weights
  const merchantRes = await fetch(`${BASE}/feeds/google-merchant.xml`, {
    headers: { 'x-forwarded-host': 'www.dearhills.in' },
  });
  assert.strictEqual(merchantRes.status, 200, 'Google Merchant feed returns HTTP 200');
  const merchantXml = await merchantRes.text();
  assert.ok(!merchantXml.includes('<g:shipping_weight>1 g</g:shipping_weight>'), 'Merchant feed omits 1g placeholder weight');
  assert.ok(!merchantXml.includes('<g:shipping_weight>10 g</g:shipping_weight>'), 'Merchant feed omits 10g placeholder weight');
  console.log('✓ Google Merchant XML feed verified');

  // 9. Private Route Noindex
  const accountRes = await fetch(`${BASE}/account`, { headers: { 'x-forwarded-host': 'www.dearhills.in' } });
  assert.strictEqual(accountRes.status, 200, 'Account page status 200');
  const accountHtml = await accountRes.text();
  assert.ok(accountHtml.includes('<meta name="robots" content="noindex, nofollow" />'), 'Account has noindex');
  console.log('✓ Private Account Route Noindex verified');

  // 10. Repeated Query Params, Malformed URLs & 404 Soft-404 Guard
  const dupQRes = await fetch(`${BASE}/shop?q=shawl&q=honey`, {
    headers: { 'x-forwarded-host': 'www.dearhills.in' },
  });
  assert.strictEqual(dupQRes.status, 200, 'Repeated query param status 200');
  assert.strictEqual(dupQRes.headers.get('x-robots-tag'), 'noindex, nofollow', 'Repeated query param has X-Robots-Tag noindex');

  const makersQRes = await fetch(`${BASE}/makers?q=kullu`, {
    headers: { 'x-forwarded-host': 'www.dearhills.in' },
  });
  assert.strictEqual(makersQRes.headers.get('x-robots-tag'), 'noindex, nofollow', 'Filtered makers has X-Robots-Tag noindex');

  const featuredCatRes = await fetch(`${BASE}/categories/shawls-and-weaves?featured=true`, {
    headers: { 'x-forwarded-host': 'www.dearhills.in' },
  });
  assert.strictEqual(
    featuredCatRes.headers.get('x-robots-tag'),
    'noindex, nofollow',
    'Featured-filtered category has X-Robots-Tag noindex',
  );

  // 11. Demo-only active campaign must stay excluded from sitemap and marked noindex
  const offerApiRes = await fetch(`${BASE}/api/campaigns/pahadi-festive-glow`);
  if (offerApiRes.status === 200) {
    const offerApi = await offerApiRes.json();
    const offerItems = offerApi.items || [];
    const hasRealOfferProduct = offerItems.some((item) => {
      const sku = (item.sku || '').trim().toUpperCase();
      const shortDesc = (item.shortDescription || '').trim().toLowerCase();
      const sellerSlug = (item.sellerSlug || '').trim().toLowerCase();
      const sellerName = (item.sellerName || '').trim().toLowerCase();
      return (
        !item.isDemo &&
        !sku.startsWith('DEMO-') &&
        typeof item.pricePaise === 'number' &&
        item.pricePaise > 100 &&
        !shortDesc.includes('test transaction') &&
        sellerSlug !== 'demo' &&
        !sellerSlug.endsWith('-demo') &&
        !sellerName.includes('(demo)')
      );
    });
    const campaignSlug = offerApi.campaign?.slug || 'pahadi-festive-glow';
    const offerHtmlRes = await fetch(`${BASE}/offers/${campaignSlug}`, {
      headers: { 'x-forwarded-host': 'www.dearhills.in' },
    });
    assert.strictEqual(offerHtmlRes.status, 200, 'Offer SSR status 200');
    const offerHtml = await offerHtmlRes.text();
    if (!hasRealOfferProduct) {
      assert.ok(
        !sitemapXml.includes(`/offers/${campaignSlug}`),
        `Demo-only campaign /offers/${campaignSlug} must be excluded from sitemap.xml`,
      );
      assert.ok(
        offerHtml.includes('<meta name="robots" content="noindex, nofollow" />'),
        `Demo-only campaign /offers/${campaignSlug} must carry noindex, nofollow`,
      );
      console.log(`✓ Demo-only campaign /offers/${campaignSlug} excluded from sitemap & marked noindex`);
    } else {
      assert.ok(
        sitemapXml.includes(`/offers/${campaignSlug}`),
        `Active campaign with real products /offers/${campaignSlug} should be included in sitemap.xml`,
      );
      console.log(`✓ Active campaign /offers/${campaignSlug} with real products verified in sitemap`);
    }
  }

  const badPctRes = await fetch(`${BASE}/shop/%E0%A4%A`, {
    headers: { 'x-forwarded-host': 'www.dearhills.in' },
  });
  assert.ok(
    badPctRes.status === 404 || badPctRes.status === 400,
    `Malformed percent encoding returns 400 (proxy) or 404 (app), got ${badPctRes.status}`,
  );
  if (badPctRes.status === 404) {
    assert.strictEqual(badPctRes.headers.get('x-robots-tag'), 'noindex, nofollow', 'Malformed percent encoding has noindex');
  }

  const missingProdRes = await fetch(`${BASE}/shop/nonexistent-seo-check-item`, {
    headers: { 'x-forwarded-host': 'www.dearhills.in' },
  });
  assert.strictEqual(missingProdRes.status, 404, 'Missing product returns 404');
  assert.strictEqual(missingProdRes.headers.get('x-robots-tag'), 'noindex, nofollow', 'Missing product has noindex');
  console.log('✓ Query filter, malformed URL & 404 noindex guards verified');

  // 13. GEO / AIO Readiness (/llms.txt, /llms-full.txt, AI crawler rules & FAQPage)
  assert.ok(robotsText.includes('User-agent: OAI-SearchBot'), 'Robots.txt allows OAI-SearchBot');
  assert.ok(robotsText.includes('User-agent: PerplexityBot'), 'Robots.txt allows PerplexityBot');
  assert.ok(robotsText.includes('User-agent: Google-Extended'), 'Robots.txt allows Google-Extended');
  assert.ok(robotsText.includes('Allow: /llms.txt'), 'Robots.txt allows /llms.txt');

  const llmsRes = await fetch(`${BASE}/llms.txt`);
  assert.strictEqual(llmsRes.status, 200, '/llms.txt returns 200');
  assert.ok(llmsRes.headers.get('content-type')?.includes('text/markdown'), '/llms.txt is markdown');
  const llmsText = await llmsRes.text();
  assert.ok(llmsText.includes('# DearHills (Dear Hills)'), '/llms.txt contains DearHills header');
  assert.ok(llmsText.includes('/shop/'), '/llms.txt links live products');

  const llmsFullRes = await fetch(`${BASE}/llms-full.txt`);
  assert.strictEqual(llmsFullRes.status, 200, '/llms-full.txt returns 200');
  const llmsFullText = await llmsFullRes.text();
  assert.ok(llmsFullText.includes('# DearHills Complete Live Product & Knowledge Catalog'), '/llms-full.txt contains full catalog');

  assert.ok(homeHtml.includes('llms.txt'), 'Homepage HTML advertises llms.txt alternate link');
  assert.ok(homeHtml.includes('FAQPage'), 'Homepage JSON-LD includes FAQPage schema for AIO');
  console.log('✓ GEO & AIO (/llms.txt, /llms-full.txt, AI crawler rules & Homepage FAQPage) verified');

  console.log('\n🌟 ALL LIVE SEO & INDEXING TESTS PASSED! 🌟');
}

runTests().catch((e) => {
  console.error('Test failed:', e);
  process.exit(1);
});
