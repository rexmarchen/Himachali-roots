import type { Db } from '../db.js';
import { listBlogPosts } from './blogStore.js';
import { listCategories, listProducts, listPublicMakers } from './catalog.js';
import { env } from '../env.js';

export const AI_SEARCH_BOT_USER_AGENTS = [
  'OAI-SearchBot',
  'ChatGPT-User',
  'PerplexityBot',
  'Perplexity-User',
  'ClaudeBot',
  'Claude-SearchBot',
  'Claude-User',
  'Google-Extended',
  'Applebot-Extended',
] as const;

const DISALLOWED_PATHS = [
  '/api/auth/',
  '/api/account/',
  '/api/admin/',
  '/api/seller/',
  '/api/cart',
  '/api/checkout',
  '/api/guest/',
  '/api/orders/',
  '/api/coupons/',
  '/api/webhooks/',
  '/api/payments/',
  '/api/dev/',
  '/api/newsletter',
  '/api/support',
  '/api/health',
  '/account',
  '/admin',
  '/seller$',
  '/seller/',
  '/checkout',
  '/onboarding',
  '/cart',
  '/login',
  '/register',
  '/forgot-password',
  '/reset-password',
  '/verify-email',
];

const PUBLIC_ALLOW_PATHS = [
  '/',
  '/llms.txt',
  '/llms-full.txt',
  '/sitemap.xml',
  '/rss.xml',
  '/feeds/google-merchant.xml',
  '/shop',
  '/gifts',
  '/gifts/',
  '/collections/',
  '/offers',
  '/bulk-orders',
  '/himachali-gifts/',
  '/categories/',
  '/regions/',
  '/crafts/',
  '/gi-tagged',
  '/himalayan-handmade-products',
  '/guides/',
  '/blog/',
  '/makers',
  '/sellers/',
  '/about',
  '/sourcing',
  '/faq',
  '/policies/',
];

export function buildRobotsTxt(baseUrl: string): string {
  const cleanBase = baseUrl.replace(/\/+$/, '');
  const apiAllowPaths = [
    '/api/home',
    '/api/products',
    '/api/shop/',
    '/api/categories',
    '/api/hubs',
    '/api/offers/',
    '/api/regions',
    '/api/crafts',
    '/api/gi-tagged',
    '/api/himalayan-handmade-products',
    '/api/makers',
    '/api/sellers/',
    '/api/campaigns/',
    '/api/site',
    '/api/policies/',
    '/api/config',
  ];

  const defaultBlock = [
    'User-agent: *',
    ...PUBLIC_ALLOW_PATHS.map((p) => `Allow: ${p}`),
    ...apiAllowPaths.map((p) => `Allow: ${p}`),
    ...DISALLOWED_PATHS.map((p) => `Disallow: ${p}`),
  ].join('\n');

  const aiBlocks = AI_SEARCH_BOT_USER_AGENTS.map((ua) =>
    [
      `User-agent: ${ua}`,
      ...PUBLIC_ALLOW_PATHS.map((p) => `Allow: ${p}`),
      ...DISALLOWED_PATHS.map((p) => `Disallow: ${p}`),
    ].join('\n'),
  ).join('\n\n');

  return `${defaultBlock}\n\n${aiBlocks}\n\nSitemap: ${cleanBase}/sitemap.xml\n`;
}

function formatRupees(paise: number): string {
  return `₹${Math.round(paise / 100).toLocaleString('en-IN')}`;
}

function cleanLine(text: string | null | undefined, maxLen = 200): string {
  const cleaned = (text ?? '').replace(/\s+/g, ' ').trim();
  if (!cleaned) return '';
  return cleaned.length > maxLen ? `${cleaned.slice(0, maxLen - 1).trim()}…` : cleaned;
}

export function buildLlmsTxt(db: Db, origin: string): string {
  const cleanOrigin = origin.replace(/\/+$/, '');
  const categories = listCategories(db).filter((c) => (c.productCount ?? 0) > 0);
  const catalog = listProducts(db, { excludeDemo: true, pageSize: 120, sort: 'popular' });
  const inStockProducts = catalog.items.filter((p) => !p.isDemo && p.stock > 0);
  const makers = listPublicMakers(db).makers.filter((m) => (m.productCount ?? 0) > 0);
  const guides = listBlogPosts(db).filter((b) => !b.seoNoindex);

  const minPricePaise = inStockProducts.length > 0 ? Math.min(...inStockProducts.map((p) => p.pricePaise)) : 0;
  const maxPricePaise = inStockProducts.length > 0 ? Math.max(...inStockProducts.map((p) => p.pricePaise)) : 0;

  const codMinInr = Math.round(env.cod.minOrderPaise / 100);
  const codFeeInr = Math.round(env.cod.feePaise / 100);
  const flatShipInr = Math.round(env.flatShippingPaise / 100);
  const freeShipInr = Math.round(env.freeShippingThresholdPaise / 100);

  const lines: string[] = [
    '# DearHills (Dear Hills)',
    '',
    '> Indian e-commerce marketplace connecting shoppers across India directly with Himachal Pradesh makers, orchards, and vetted Indian handmade gift partners.',
    '',
    '## Store & Fulfilment Facts',
    `- Canonical Website: ${cleanOrigin}/`,
    `- Active Live Products: ${inStockProducts.length} in-stock listings (${formatRupees(minPricePaise)} to ${formatRupees(maxPricePaise)} INR)`,
    `- Primary Dispatch Hub: Jaisinghpur, District Kangra, Himachal Pradesh 176095, India`,
    `- WhatsApp & Phone Support: +91 9317932859`,
    `- Currency: INR (₹); GST included in listed prices`,
    `- Shipping: Pan-India courier delivery — flat ₹${flatShipInr} below ₹${freeShipInr}, free standard shipping at ₹${freeShipInr}+ (${cleanOrigin}/policies/shipping)`,
    `- Cash on Delivery (COD): Available across India on eligible orders over ₹${codMinInr} (+₹${codFeeInr} COD fee)`,
    `- Active Coupons: WELCOME10 (10% off ₹299+), VALENTINE15 (15% off ₹599+), HIMALAYA250 (₹250 off ₹1,199+) — see ${cleanOrigin}/offers`,
    `- Online Payments: UPI, Debit/Credit Cards, and Netbanking via Razorpay`,
    `- Guest Checkout: Enabled (no password required to order)`,
    `- Returns: 7-day return window from delivery per item policy (${cleanOrigin}/policies/returns)`,
    `- Bulk & Wedding Return Gifts: Custom quotes & direct support via ${cleanOrigin}/bulk-orders`,
    `- Origin & Authenticity Standard: GI-tagged and Himachal-made goods are strictly verified and distinguished from affiliated Indian handmade supplier items (${cleanOrigin}/sourcing)`,
    ...(env.smtp.supportEmail && !env.smtp.supportEmail.endsWith('.example')
      ? [`- Customer Support: ${env.smtp.supportEmail}`]
      : []),
    '',
    '## Gift, Budget & Collection Hubs',
    `- [All Gift Ideas](${cleanOrigin}/gifts): Browse by budget, occasion, recipient & handmade collection`,
    `- [Gifts Under ₹199](${cleanOrigin}/gifts/under-199) · [Under ₹299](${cleanOrigin}/gifts/under-299) · [Under ₹499](${cleanOrigin}/gifts/under-499) · [Under ₹999](${cleanOrigin}/gifts/under-999)`,
    `- [Valentine's Day Gifts](${cleanOrigin}/gifts/valentines) · [Birthday Gifts](${cleanOrigin}/gifts/birthday) · [Anniversary Gifts](${cleanOrigin}/gifts/anniversary) · [Wedding Return Gifts](${cleanOrigin}/gifts/wedding-return-gifts) · [Housewarming](${cleanOrigin}/gifts/housewarming) · [Himalayan Winter Gifts](${cleanOrigin}/gifts/winter-gifts)`,
    `- [Gifts for Her](${cleanOrigin}/gifts/for/her) · [For Him](${cleanOrigin}/gifts/for/him) · [For Girlfriend](${cleanOrigin}/gifts/for/girlfriend) · [For Mom](${cleanOrigin}/gifts/for/mom) · [For Friends](${cleanOrigin}/gifts/for/friends)`,
    `- [Crochet Bouquets](${cleanOrigin}/collections/crochet-bouquets) · [Crochet & Beaded Bags](${cleanOrigin}/collections/crochet-and-beaded-bags) · [Crochet Keychains](${cleanOrigin}/collections/crochet-keychains) · [Crochet Plushies & Teddies](${cleanOrigin}/collections/crochet-plushies) · [Crochet Flower Pots & Home Decor](${cleanOrigin}/collections/crochet-home-decor) · [Gift Hampers & Boxes](${cleanOrigin}/collections/gift-hampers-and-boxes) · [Winter Shawl, Cap & Muffler Gifts](${cleanOrigin}/collections/winter-combo-gifts)`,
    `- [Offers & Coupon Codes](${cleanOrigin}/offers) · [Bulk, Wedding & Corporate Orders](${cleanOrigin}/bulk-orders)`,
    `- [City Delivery Guides](${cleanOrigin}/himachali-gifts/delhi-ncr): [Delhi NCR](${cleanOrigin}/himachali-gifts/delhi-ncr) · [Chandigarh](${cleanOrigin}/himachali-gifts/chandigarh) · [Mumbai](${cleanOrigin}/himachali-gifts/mumbai) · [Bengaluru](${cleanOrigin}/himachali-gifts/bengaluru) · [Pune](${cleanOrigin}/himachali-gifts/pune)`,
    '',
    '## Product Categories',
    ...categories.map((cat) => {
      const catItems = inStockProducts.filter(
        (p) => p.categorySlug === cat.slug || (cat.slug === 'gifting' && p.sku?.startsWith('DH-HMD-')),
      );
      const priceNote =
        catItems.length > 0
          ? ` (${formatRupees(Math.min(...catItems.map((p) => p.pricePaise)))}–${formatRupees(Math.max(...catItems.map((p) => p.pricePaise)))})`
          : '';
      return `- [${cat.name}](${cleanOrigin}/categories/${cat.slug}): ${cat.productCount ?? 0} listings${priceNote}${cat.description ? ` — ${cleanLine(cat.description, 150)}` : ''}`;
    }),
    '',
    '## Featured In-Stock Products',
    ...inStockProducts.slice(0, 25).map((p) => {
      const originLabel = p.originVerified ? 'Verified Himachal origin' : 'Affiliated Indian craft partner';
      return `- [${p.name}](${cleanOrigin}/shop/${p.slug}) — ${formatRupees(p.pricePaise)} (${p.categoryName}; ${originLabel})`;
    }),
    '',
  ];

  if (makers.length > 0) {
    lines.push(
      '## Makers & Studios',
      ...makers.map(
        (m) =>
          `- [${m.name}](${cleanOrigin}/makers/${m.slug}): ${m.productCount ?? 0} products${m.region ? ` · Region: ${m.region}` : ''}`,
      ),
      '',
    );
  }

  if (guides.length > 0) {
    lines.push(
      '## Buying Guides & Mountain Journal',
      ...guides.map(
        (g) =>
          `- [${g.title}](${cleanOrigin}/blog/${g.slug}): ${cleanLine(g.metaDescription || g.summary, 160)}`,
      ),
      '',
    );
  }

  lines.push(
    '## Machine-Readable Endpoints & Policies',
    `- [Complete Product Catalog for LLMs (llms-full.txt)](${cleanOrigin}/llms-full.txt)`,
    `- [XML Sitemap](${cleanOrigin}/sitemap.xml)`,
    `- [Google Merchant Product Feed](${cleanOrigin}/feeds/google-merchant.xml)`,
    `- [Mountain Journal RSS Feed](${cleanOrigin}/rss.xml)`,
    `- [About DearHills](${cleanOrigin}/about)`,
    `- [Our Sourcing & Authenticity Standard](${cleanOrigin}/sourcing)`,
    `- [FAQ](${cleanOrigin}/faq)`,
  );

  return lines.join('\n');
}

export function buildLlmsFullTxt(db: Db, origin: string): string {
  const cleanOrigin = origin.replace(/\/+$/, '');
  const catalog = listProducts(db, { excludeDemo: true, pageSize: 120, sort: 'popular' });
  const products = catalog.items.filter((p) => !p.isDemo);

  const byCategory = new Map<string, typeof products>();
  for (const p of products) {
    const key = p.categoryName || 'Catalogue';
    const list = byCategory.get(key) ?? [];
    list.push(p);
    byCategory.set(key, list);
  }

  const codMinInr = Math.round(env.cod.minOrderPaise / 100);
  const codFeeInr = Math.round(env.cod.feePaise / 100);
  const flatShipInr = Math.round(env.flatShippingPaise / 100);
  const freeShipInr = Math.round(env.freeShippingThresholdPaise / 100);

  const lines: string[] = [
    '# DearHills Complete Live Product & Knowledge Catalog',
    '',
    `Source: ${cleanOrigin}/ | Currency: INR (₹) | Pan-India Shipping & COD (> ₹${codMinInr}) | Coupons: WELCOME10, VALENTINE15, HIMALAYA250`,
    `Dispatch: Jaisinghpur, District Kangra, Himachal Pradesh 176095 | WhatsApp: +91 9317932859`,
    `Total Active Approved Non-Demo Products: ${products.length}`,
    '',
  ];

  for (const [categoryName, items] of byCategory.entries()) {
    lines.push(`## ${categoryName} (${items.length})`);
    for (const p of items) {
      const stockLabel = p.stock > 0 ? `In Stock (${p.stock})` : 'Out of Stock';
      const originLabel = p.originVerified
        ? `Verified Origin: ${p.region || 'Himachal Pradesh'}`
        : 'Sourced via Affiliated Indian Craft Partner (Non-Himachal origin)';
      lines.push(
        `### ${p.name}`,
        `- URL: ${cleanOrigin}/shop/${p.slug}`,
        `- SKU: ${p.sku || p.id}`,
        `- Price: ${formatRupees(p.pricePaise)}${p.compareAtPricePaise && p.compareAtPricePaise > p.pricePaise ? ` (Compare at ${formatRupees(p.compareAtPricePaise)})` : ''}`,
        `- Availability: ${stockLabel}`,
        `- Origin: ${originLabel}`,
        `- Seller: ${p.sellerName}`,
        ...(p.shortDescription ? [`- Summary: ${cleanLine(p.shortDescription, 260)}`] : []),
        '',
      );
    }
  }

  lines.push(
    '## Frequently Asked Questions (Direct Answers)',
    '- **What is DearHills (dearhills.in)?** DearHills is an Indian e-commerce marketplace connecting buyers with artisans and orchards across Himachal Pradesh alongside vetted Indian handmade gift partners.',
    `- **How much is delivery on DearHills?** Standard pan-India courier shipping is ₹${flatShipInr} below ₹${freeShipInr} and free at ₹${freeShipInr}+ after discounts (check product page for Own Delivery items).`,
    `- **Does DearHills offer Cash on Delivery (COD)?** Yes, Cash on Delivery is available across India on orders with product subtotal over ₹${codMinInr} (+₹${codFeeInr} COD fee). Orders ₹${codMinInr} or under use online UPI, card, or netbanking via Razorpay.`,
    '- **What coupon codes are active on DearHills?** WELCOME10 (10% off ₹299+), VALENTINE15 (15% off ₹599+), and HIMALAYA250 (₹250 off ₹1,199+) — see ' + cleanOrigin + '/offers.',
    '- **Can I checkout as a guest?** Yes, guest checkout is live at dearhills.in/checkout without needing to create a password.',
    '- **Does DearHills accept bulk & wedding return gift orders?** Yes — visit ' + cleanOrigin + '/bulk-orders, message +91 9317932859 on WhatsApp, or email anshuar9065@gmail.com.',
    '- **How does DearHills verify product origin?** Verified Himachal-origin and GI-tagged listings carry explicit origin verification; affiliated handmade gifts are honestly labeled as sourced from partner Indian studios.',
  );

  return lines.join('\n');
}
