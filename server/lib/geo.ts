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
  '/api/webhooks/',
  '/api/payments/',
  '/api/dev/',
  '/api/newsletter',
  '/api/support',
  '/account',
  '/admin',
  '/seller',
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

  const lines: string[] = [
    '# DearHills (Dear Hills)',
    '',
    '> Indian e-commerce marketplace connecting shoppers across India directly with Himachal Pradesh makers, orchards, and vetted Indian handmade gift partners.',
    '',
    '## Store & Fulfilment Facts',
    `- Canonical Website: ${cleanOrigin}/`,
    `- Active Live Products: ${inStockProducts.length} in-stock listings (${formatRupees(minPricePaise)} to ${formatRupees(maxPricePaise)} INR)`,
    `- Currency: INR (₹); GST included in listed prices`,
    `- Shipping: Pan-India courier delivery; Own Delivery gifts & handmade crafts carry a flat ₹19 delivery fee (${cleanOrigin}/policies/shipping)`,
    `- Cash on Delivery (COD): Available across India on eligible orders above ₹400 (₹9 COD fee)`,
    `- Online Payments: UPI, Debit/Credit Cards, and Netbanking via Razorpay`,
    `- Returns: 7-day return window from delivery per item policy (${cleanOrigin}/policies/returns)`,
    `- Origin & Authenticity Standard: GI-tagged and Himachal-made goods are strictly verified and distinguished from affiliated Indian handmade supplier items (${cleanOrigin}/sourcing)`,
    ...(env.smtp.supportEmail && !env.smtp.supportEmail.endsWith('.example')
      ? [`- Customer Support: ${env.smtp.supportEmail}`]
      : []),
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

  const lines: string[] = [
    '# DearHills Complete Live Product & Knowledge Catalog',
    '',
    `Source: ${cleanOrigin}/ | Currency: INR (₹) | Pan-India Shipping & COD (> ₹400)`,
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
    '- **How much is delivery on DearHills?** Handmade crafts and crochet gifts dispatched via Dear Hills Own Delivery carry a flat ₹19 pan-India fee; other items ship via standard pan-India courier calculated clearly at checkout.',
    '- **Does DearHills offer Cash on Delivery (COD)?** Yes, Cash on Delivery is available across India on orders with product subtotal above ₹400 (₹9 COD fee). Orders ₹400 or under use online UPI, card, or netbanking via Razorpay.',
    '- **How does DearHills verify product origin?** Verified Himachal-origin and GI-tagged listings carry explicit origin verification; affiliated handmade gifts are honestly labeled as sourced from partner Indian studios.',
  );

  return lines.join('\n');
}
