import { complianceGroupFor } from './productCompliance.js';

function readEnvBrand(): string {
  try {
    const procEnv = (globalThis as { process?: { env?: Record<string, string | undefined> } }).process?.env;
    const raw = procEnv?.VITE_BRAND_NAME ?? procEnv?.BRAND_NAME;
    if (raw && raw.trim()) return raw.trim();
  } catch {
    // Browser environments without process.env fall back cleanly.
  }
  return 'Dear Hills';
}

export const MARKETPLACE_DEFAULT_ORIGIN = 'https://www.dearhills.in';
export const BRAND_NAME = readEnvBrand();

const VERSIONED_PRODUCT_IMAGES: Record<string, string> = {
  '/images/handmade/macrame-crossbody-bag.jpg': '20261202',
  '/images/handmade/crochet-sunflower-pot.jpg': '20261202',
  '/images/handmade/crochet-evil-eye-pot.jpg': '20261202',
  '/images/handmade/crochet-tulip-pot.jpg': '20261202',
  '/images/handmade/pastel-crochet-bouquet.jpg': '20261202',
  '/images/handmade/crochet-potli-blue-pink.jpg': '20261203',
  '/images/handmade/crochet-potli-pink-brown-flower.jpg': '20261203',
  '/images/handmade/crochet-daisy-flower-pot.jpg': '20261203',
  '/images/handmade/crochet-evil-eye-keychain.jpg': '20261203',
  '/images/handmade/crochet-strawberry-curtain-tieback.jpg': '20261203',
  '/images/handmade/crochet-sunflower-curtain-tiebacks.jpg': '20261203',
  '/images/handmade/handmade-sunflower-storage-box.jpg': '20261203',
  '/images/select/dh-sel-mfl-07-1.jpg': '20261202',
  '/images/select/dh-sel-wjk-08-1.jpg': '20261202',
};

/**
 * Appends a deterministic revision query string to product images whose file bytes
 * were replaced in-place so browsers/CDNs fetch the latest supplier photo
 * instead of serving a stale cached placeholder.
 */
export function withProductImageRevision(url: string): string;
export function withProductImageRevision(url: string | null | undefined): string | null;
export function withProductImageRevision(url: string | null | undefined): string | null {
  if (!url) return null;
  const cleanPath = url.split('?')[0];
  const rev = VERSIONED_PRODUCT_IMAGES[cleanPath];
  return rev ? `${cleanPath}?v=${rev}` : url;
}
export const BRAND_DOMAIN = 'dearhills.in';
export const BRAND_ALTERNATE_NAMES = ['DEAR HILLS', 'DearHills', 'dearhills', 'dearhills.in'] as const;
export const BRAND_LOGO_URL = `${MARKETPLACE_DEFAULT_ORIGIN}/favicon-192x192.png`;
export const MARKETPLACE_HOME_TITLE = 'Crochet Gifts, Shawls & Himachali Goods | DearHills.in';
export const MARKETPLACE_HOME_DESCRIPTION =
  'Shop handmade crochet gifts (₹145+), winter shawls (₹216+), Himachali caps, Kinnaur apples & Chamba walnuts on DearHills.in. COD eligible over ₹249.';
export const SHOP_SEO_TITLE = `Shop Crochet Gifts, Shawls & Produce (₹145+) | ${BRAND_NAME}`;
export const SHOP_SEO_COLLECTION_NAME = 'Dear Hills Catalogue — Winter Shawls, Caps, Crochet Gifts & Produce';
export const SHOP_SEO_DESCRIPTION =
  'Shop 90+ approved items: handmade crochet bouquets & plushies (₹145+), wool shawls (₹216+), Himachali caps, Kinnaur apples & Chamba walnuts. COD over ₹249.';
export const MAKERS_SEO_TITLE = `Meet Our Himalayan Artisans & Makers | ${BRAND_NAME}`;
export const MAKERS_SEO_DESCRIPTION =
  'Meet verified Himachali & Himalayan artisans, weavers, orchardists & craft workshops. Transparent origin records, reviewed sellers & honest pricing.';
export const BECOME_MAKER_SEO_TITLE = `Sell Himachali & Handmade Goods India | ${BRAND_NAME}`;
export const BECOME_MAKER_SEO_DESCRIPTION =
  `Apply to sell Himalayan textiles, orchard fruits, dry fruits & handmade crafts across India with verified storefront setup on ${BRAND_NAME}.`;

function trimAtWordBoundary(value: string, maxChars: number): string {
  const clean = value.replace(/\s+/g, ' ').trim();
  if (clean.length <= maxChars) return clean;
  const slice = clean.slice(0, maxChars).trimEnd();
  const lastSpace = slice.lastIndexOf(' ');
  const candidate = lastSpace >= Math.floor(maxChars * 0.45) ? slice.slice(0, lastSpace) : slice;
  return candidate.replace(/[\s\-—:|,;.&]+$/u, '').trim() || clean.slice(0, maxChars).trim();
}

export function fitSeoTitle(rawTitle: string, maxLength = 60, brand = BRAND_NAME): string {
  const clean = rawTitle.replace(/\s+/g, ' ').trim();
  if (!clean) return `Shop Mountain Goods | ${brand}`;
  if (clean.length <= maxLength) return clean;
  const suffix = ` | ${brand}`;
  if (clean.endsWith(suffix)) {
    const budget = maxLength - suffix.length;
    if (budget > 12) {
      const head = clean.slice(0, clean.length - suffix.length).trim();
      const shortened = head.length <= budget ? head : trimAtWordBoundary(head, budget);
      return `${shortened}${suffix}`;
    }
  }
  return trimAtWordBoundary(clean, maxLength);
}

export function fitSeoDescription(rawDescription: string, maxLength = 158): string {
  return cleanSeoText(rawDescription, maxLength);
}

export function buildRegionHubTitle(regionName: string, brand = BRAND_NAME): string {
  const full = `Handmade Products from ${regionName} | ${brand}`;
  if (full.length <= 60) return full;
  return fitSeoTitle(`${regionName} Handmade Products | ${brand}`, 60, brand);
}

export function buildCraftHubTitle(craftName: string, brand = BRAND_NAME): string {
  const full = `${craftName} from the Himalayas: Authentic & Handmade | ${brand}`;
  if (full.length <= 60) return full;
  const medium = `${craftName}: Authentic Himalayan Craft | ${brand}`;
  if (medium.length <= 60) return medium;
  return fitSeoTitle(`${craftName} | ${brand}`, 60, brand);
}

export function buildRegionCraftTitle(craftName: string, regionName: string, brand = BRAND_NAME): string {
  const full = `${craftName} from ${regionName}: Buy Direct from Artisans | ${brand}`;
  if (full.length <= 60) return full;
  const medium = `${craftName} from ${regionName} | ${brand}`;
  if (medium.length <= 60) return medium;
  return fitSeoTitle(`${craftName} · ${regionName} | ${brand}`, 60, brand);
}

export function buildProductImageAlt(
  productName: string,
  regionName: string | null | undefined,
  makerName: string | null | undefined,
  options?: {
    categorySlug?: string | null;
    originVerified?: boolean;
    materials?: string | null;
    fulfilmentMethod?: string | null;
    imageIndex?: number;
  },
): string {
  const region = cleanSeoText(regionName) || 'India';
  const maker = cleanSeoText(makerName);
  const mats = cleanSeoText(options?.materials);
  const slug = (options?.categorySlug ?? '').toLowerCase();
  const isVerifiedCraft = Boolean(
    options?.originVerified &&
      options?.fulfilmentMethod !== 'EXTERNAL_SUPPLIER' &&
      (slug.includes('craft') || slug.includes('handicraft') || slug.includes('handloom')),
  );
  const viewSuffix =
    typeof options?.imageIndex === 'number' && options.imageIndex > 0 ? ` — view ${options.imageIndex + 1}` : '';
  if (isVerifiedCraft) {
    return cleanSeoText(`${productName} handmade in ${region}${maker ? ` by ${maker}` : ''}${viewSuffix}`, 140);
  }
  return cleanSeoText(
    `${productName}${mats ? ` (${mats})` : ''} from ${region}${maker ? ` — ${maker}` : ''} on ${BRAND_NAME}${viewSuffix}`,
    140,
  );
}

export function isDemoSellerInput(seller: {
  slug?: string | null;
  name?: string | null;
  email?: string | null;
}): boolean {
  const slug = (seller.slug ?? '').trim().toLowerCase();
  const name = (seller.name ?? '').trim().toLowerCase();
  const email = (seller.email ?? '').trim().toLowerCase();
  return (
    slug === 'demo' ||
    slug.endsWith('-demo') ||
    name.includes('(demo)') ||
    email.endsWith('.test')
  );
}

export function isDemoProductInput(product: {
  isDemo?: boolean | number | null;
  sku?: string | null;
  pricePaise?: number | null;
  shortDescription?: string | null;
  sellerSlug?: string | null;
  sellerName?: string | null;
  sellerEmail?: string | null;
}): boolean {
  const sku = (product.sku ?? '').trim().toUpperCase();
  const short = (product.shortDescription ?? '').trim().toLowerCase();
  return (
    Boolean(product.isDemo) ||
    sku.startsWith('DEMO-') ||
    (typeof product.pricePaise === 'number' && product.pricePaise <= 100) ||
    short.includes('test transaction') ||
    isDemoSellerInput({
      slug: product.sellerSlug,
      name: product.sellerName,
      email: product.sellerEmail,
    })
  );
}

export interface ProductSeoInput {
  name: string;
  categorySlug?: string | null;
  categoryName?: string | null;
  originPlace?: string | null;
  region?: string | null;
  craftType?: string | null;
  materials?: string | null;
  dimensions?: string | null;
  originVerified?: boolean | null;
  fulfilmentMethod?: string | null;
}

export interface CategorySeoInput {
  name: string;
  slug?: string | null;
}

const NON_HIMALAYAN_REGIONS = new Set(['india', 'panipat', 'delhi', 'new delhi', 'jaipur', 'surat', 'ludhiana', 'mumbai', 'bengaluru']);

function isHimalayanOriginEligible(input: ProductSeoInput): boolean {
  if (input.fulfilmentMethod === 'EXTERNAL_SUPPLIER') return false;
  if (input.originVerified === true) return true;
  const combinedOrigin = `${input.originPlace ?? ''} ${input.region ?? ''}`.trim().toLowerCase();
  if (combinedOrigin && Array.from(NON_HIMALAYAN_REGIONS).some((token) => combinedOrigin === token || combinedOrigin.includes(`${token} /`) || combinedOrigin.startsWith(`${token},`))) {
    return false;
  }
  return input.originVerified !== false || Boolean(combinedOrigin);
}

export function cleanSeoText(text: string | null | undefined, maxLength = 160): string {
  if (!text) return '';
  const clean = text
    .replace(/<[^>]*>/g, '')
    .replace(/\*\*([^*]+)\*\*/g, '$1')
    .replace(/\s+/g, ' ')
    .trim();
  if (clean.length <= maxLength) return clean;
  const sliced = clean.slice(0, maxLength - 1);
  const lastSpace = sliced.lastIndexOf(' ');
  const trimmed = (lastSpace > Math.floor(maxLength * 0.65) ? sliced.slice(0, lastSpace) : sliced)
    .replace(/[,:;.\-–—]+$/, '')
    .trim();
  return `${trimmed}…`;
}

export function productTitleSuffix(
  categorySlug?: string | null,
  categoryName?: string | null,
  options?: { originEligible?: boolean },
): string {
  const slug = (categorySlug ?? '').trim().toLowerCase();
  const group = complianceGroupFor(categorySlug, categoryName);
  const originEligible = options?.originEligible ?? true;

  if (group === 'raw_produce') {
    return 'Fresh Himachal Harvest';
  }
  if (group === 'food') {
    if (slug === 'tea-and-infusions') return 'Authentic Himachal Tea';
    if (slug === 'pantry-and-preserves') return 'Pure Himachal Pantry';
    if (slug === 'cold-pressed-oils') return 'Pure Himachal Harvest';
    return 'Authentic Himalayan Harvest';
  }
  if (group === 'textile') {
    return originEligible ? 'Authentic Handloom Himachal' : 'Winter Shawls & Wraps';
  }
  if (group === 'clothing') {
    return originEligible ? 'Authentic Himachali Craft' : 'Winter Accessories';
  }
  if (group === 'craft') {
    return originEligible ? 'Authentic Handcrafted Himachal' : 'Handmade Decor & Gifts';
  }
  return originEligible ? 'Authentic Himachal Origin' : 'Handcrafted Marketplace';
}

export function buildProductSeoTitle(
  input: ProductSeoInput & { seoTitle?: string | null; pricePaise?: number | null },
): string {
  if (input.seoTitle?.trim()) {
    return fitSeoTitle(input.seoTitle.trim(), 60, BRAND_NAME);
  }
  const originEligible = isHimalayanOriginEligible(input);
  const priceBadge =
    typeof input.pricePaise === 'number' && input.pricePaise >= 100
      ? ` (₹${Math.round(input.pricePaise / 100)})`
      : '';
  const cleanedName = input.name.replace(/\s+/g, ' ').trim();
  if (priceBadge && `${cleanedName}${priceBadge} | ${BRAND_NAME}`.length <= 60) {
    return `${cleanedName}${priceBadge} | ${BRAND_NAME}`;
  }
  const craftOrMaterial = (input.craftType || input.materials || '').trim();
  const region = (input.region || '').trim();
  if (
    originEligible &&
    craftOrMaterial &&
    region &&
    `${cleanedName} | ${craftOrMaterial} from ${region} | ${BRAND_NAME}`.length <= 60
  ) {
    return `${cleanedName} | ${craftOrMaterial} from ${region} | ${BRAND_NAME}`;
  }
  const suffix = productTitleSuffix(input.categorySlug, input.categoryName, { originEligible });
  const full = `${cleanedName} — ${suffix} | ${BRAND_NAME}`;
  if (full.length <= 60) return full;
  const compactSuffix = suffix.replace(/^(?:Authentic|Fresh|Pure)\s+/i, '').trim();
  const compact = `${cleanedName} — ${compactSuffix} | ${BRAND_NAME}`;
  if (compact.length <= 60) return compact;
  const plain = `${cleanedName} | ${BRAND_NAME}`;
  if (plain.length <= 60) return plain;
  const trimmedHead = trimAtWordBoundary(cleanedName, 60 - (`${priceBadge} | ${BRAND_NAME}`).length);
  if (priceBadge && `${trimmedHead}${priceBadge} | ${BRAND_NAME}`.length <= 60) {
    return `${trimmedHead}${priceBadge} | ${BRAND_NAME}`;
  }
  return fitSeoTitle(plain, 60, BRAND_NAME);
}

export function buildProductFallbackDescription(input: ProductSeoInput): string {
  const originEligible = isHimalayanOriginEligible(input);
  const origin = (input.originPlace || input.region || '').trim() || (originEligible ? 'Himachal Pradesh' : 'India');
  const materialClause = cleanSeoText(input.materials, 48);
  const group = complianceGroupFor(input.categorySlug, input.categoryName);
  let text: string;
  switch (group) {
    case 'raw_produce':
      text = `Fresh ${input.name} harvested in ${origin}, packed in cushioned trays for crisp doorstep delivery across India on Dear Hills.`;
      break;
    case 'food':
      text = `Natural ${input.name} from ${origin} with transparent net weight, batch notes & 7-day support on Dear Hills India.`;
      break;
    case 'textile':
      text = `${input.name}${materialClause ? ` in ${materialClause}` : ''} sourced via ${origin}. Check weave weight, wash care & India delivery on Dear Hills.`;
      break;
    case 'clothing':
      text = `${input.name}${materialClause ? ` (${materialClause})` : ''} from ${origin} — warm fit details, care notes & India courier delivery on Dear Hills.`;
      break;
    case 'craft':
      text = originEligible
        ? `${input.name} handcrafted in ${origin} with verified maker provenance, transparent specs & India delivery on Dear Hills.`
        : `${input.name}${materialClause ? ` (${materialClause})` : ''}${input.dimensions ? `, ${cleanSeoText(input.dimensions, 34)}` : ''} — shipped across India with 7-day returns.`;
      break;
    default:
      text = `${input.name}${materialClause ? ` (${materialClause})` : ''} from ${origin} — clear sizing, honest sourcing & India delivery on Dear Hills.`;
      break;
  }
  return cleanSeoText(text, 160);
}

export function generateProductAutoSeoFields(
  input: ProductSeoInput & {
    pricePaise?: number | null;
    shortDescription?: string | null;
    description?: string | null;
  },
): {
  seoTitle: string;
  seoMetaDescription: string;
  primaryKeyword: string;
} {
  const cleanedName = input.name
    .replace(/^(?:Premium|Luxury|Exclusive)\s+/i, '')
    .trim();
  const titleCandidate = buildProductSeoTitle({
    ...input,
    name: cleanedName.length >= 10 ? cleanedName : input.name,
  });

  const mats = cleanSeoText(input.materials, 42);
  const dims = cleanSeoText(input.dimensions, 32);
  const priceNum =
    typeof input.pricePaise === 'number' && input.pricePaise >= 100
      ? Math.round(input.pricePaise / 100)
      : null;
  const priceText = priceNum !== null ? ` — ₹${priceNum}` : '';
  const originEligible = isHimalayanOriginEligible(input);
  const origin = cleanSeoText(input.originPlace || input.region, 32);

  let descCandidate = '';
  const specBits = [
    mats || '',
    dims || '',
    originEligible && origin ? `from ${origin}` : '',
  ].filter(Boolean);
  const codClause = priceNum !== null && priceNum > 249 ? ' · COD available' : '';

  if (specBits.length > 0) {
    descCandidate = `${input.name}${priceText} (${specBits.join(', ')}). Ships across India with 7-day returns${codClause} on Dear Hills.`;
  } else if (cleanSeoText(input.shortDescription, 120).length >= 75) {
    const shortClean = cleanSeoText(input.shortDescription, 114).replace(/\.$/, '');
    descCandidate = `${shortClean}${priceText}. Pan-India shipping${codClause} & 7-day returns on Dear Hills.`;
  } else {
    descCandidate = buildProductFallbackDescription(input);
  }

  const seoMetaDescription = cleanSeoText(descCandidate, 160);

  const keywordBase = input.name
    .replace(/^(?:Premium|Luxury|Handcrafted|Handmade)\s+/i, '')
    .replace(/\([^)]*\)/g, '')
    .replace(/\s+/g, ' ')
    .trim()
    .toLowerCase();
  const keywordWords = keywordBase.split(' ').filter(Boolean).slice(0, 5).join(' ');
  const primaryKeyword = cleanSeoText(keywordWords || input.name.toLowerCase(), 70);

  return {
    seoTitle: titleCandidate,
    seoMetaDescription,
    primaryKeyword,
  };
}

export function buildCategorySeoTitle(input: CategorySeoInput & { seoTitle?: string | null }): string {
  if (input.seoTitle?.trim()) {
    return fitSeoTitle(input.seoTitle.trim(), 60, BRAND_NAME);
  }
  const group = complianceGroupFor(input.slug, input.name);
  switch (group) {
    case 'raw_produce':
      return fitSeoTitle(`${input.name} — Fresh Himachal Harvest | Dear Hills`, 60, BRAND_NAME);
    case 'food':
      return fitSeoTitle(`${input.name} — Authentic Himalayan Harvest | Dear Hills`, 60, BRAND_NAME);
    case 'textile':
      return fitSeoTitle(`${input.name} — Winter Shawls & Stoles | Dear Hills`, 60, BRAND_NAME);
    case 'clothing':
      return fitSeoTitle(`${input.name} — Authentic Himachali Woollens & Apparel | Dear Hills`, 60, BRAND_NAME);
    case 'craft':
      return fitSeoTitle(`${input.name} — Authentic Handcrafted Himachal | Dear Hills`, 60, BRAND_NAME);
    default:
      return fitSeoTitle(`${input.name} — Authentic Himachal Origin | Dear Hills`, 60, BRAND_NAME);
  }
}

export function buildCategoryFallbackDescription(input: CategorySeoInput): string {
  const group = complianceGroupFor(input.slug, input.name);
  let text: string;
  switch (group) {
    case 'raw_produce':
      text = `Shop fresh ${input.name} harvested across Himachal Pradesh. Direct from verified mountain orchards and growers on Dear Hills.`;
      break;
    case 'food':
      text = `Buy pure ${input.name} sourced from Himachal Pradesh. Direct from verified mountain growers and food producers on Dear Hills.`;
      break;
    case 'textile':
      text = `Shop winter ${input.name}, wool shawls, stoles, and textured weaves on Dear Hills with transparent material notes and India-wide delivery.`;
      break;
    case 'clothing':
      text = `Shop ${input.name}, warm winter mufflers, and traditional mountain headwear on Dear Hills with verified seller dispatch across India.`;
      break;
    case 'craft':
      text = `Shop authentic ${input.name} handcrafted across Himachal Pradesh. Direct from verified mountain artisans on Dear Hills.`;
      break;
    default:
      text = `Explore curated ${input.name} with clear specifications and direct seller dispatch across India on Dear Hills.`;
      break;
  }
  return cleanSeoText(text, 160);
}

export interface SeoQualityCheckResult {
  score: number;
  warnings: string[];
  passed: string[];
}

export function evaluateProductSeo(input: {
  name: string;
  seoTitle?: string | null;
  seoMetaDescription?: string | null;
  shortDescription?: string | null;
  description: string;
  primaryKeyword?: string | null;
  imageAlts?: (string | null | undefined)[];
  seoNoindex?: boolean;
}): SeoQualityCheckResult {
  const warnings: string[] = [];
  const passed: string[] = [];
  let score = 100;

  const effectiveTitle = (input.seoTitle || `${input.name} | ${BRAND_NAME}`).trim();
  if (effectiveTitle.length < 25) {
    warnings.push(`SEO title is short (${effectiveTitle.length} chars; aim for 40–60 chars).`);
    score -= 12;
  } else if (effectiveTitle.length > 60) {
    warnings.push(`SEO title exceeds 60 chars (${effectiveTitle.length} chars) and may truncate in SERPs.`);
    score -= 10;
  } else {
    passed.push(`SEO title length optimal (${effectiveTitle.length}/60 chars).`);
  }

  const effectiveDesc = (input.seoMetaDescription || input.shortDescription || '').trim();
  if (effectiveDesc.length < 110) {
    warnings.push(`Meta description is brief (${effectiveDesc.length} chars; aim for 130–158 chars).`);
    score -= 12;
  } else if (effectiveDesc.length > 160) {
    warnings.push(`Meta description exceeds 160 chars (${effectiveDesc.length} chars).`);
    score -= 8;
  } else {
    passed.push(`Meta description length optimal (${effectiveDesc.length}/160 chars).`);
  }

  const words = input.description.trim().split(/\s+/).filter(Boolean).length;
  if (words < 120) {
    warnings.push(`Product description has ${words} words (target 150+ unique descriptive words).`);
    score -= 20;
  } else {
    passed.push(`Rich product description (${words} words).`);
  }

  if (!input.primaryKeyword?.trim()) {
    warnings.push('No primary target keyword assigned.');
    score -= 8;
  } else {
    const kw = input.primaryKeyword.trim().toLowerCase();
    const haystack = `${effectiveTitle} ${effectiveDesc} ${input.description}`.toLowerCase();
    if (!haystack.includes(kw)) {
      warnings.push(`Primary keyword "${input.primaryKeyword}" not present in title/description.`);
      score -= 10;
    } else {
      passed.push(`Primary keyword "${input.primaryKeyword}" covered naturally.`);
    }
  }

  const alts = input.imageAlts ?? [];
  if (alts.length === 0) {
    warnings.push('No product images uploaded yet.');
    score -= 15;
  } else if (alts.some((alt) => !alt || alt.trim().length < 12 || /photograph$/i.test(alt.trim()))) {
    warnings.push('One or more product image alt attributes are missing or too generic.');
    score -= 12;
  } else {
    passed.push(`All ${alts.length} product image alt attributes are descriptive.`);
  }

  if (input.seoNoindex) {
    warnings.push('Marked noindex — excluded from XML sitemap and search results.');
  }

  return { score: Math.max(0, Math.min(100, score)), warnings, passed };
}

export function isWeakProductAlt(alt: string | null | undefined): boolean {
  const clean = (alt ?? '').trim();
  return clean.length < 12 || /(?:photograph|photo)$/i.test(clean);
}

export function buildProductShortFallback(input: ProductSeoInput): string {
  const originEligible = isHimalayanOriginEligible(input);
  const originRaw = (input.originPlace || input.region || '').trim() || (originEligible ? 'Himachal Pradesh' : 'India');
  const originLocation = originEligible
    ? originRaw.toLowerCase().includes('himachal')
      ? originRaw
      : `${originRaw}, Himachal Pradesh`
    : originRaw;
  const slug = (input.categorySlug ?? '').trim().toLowerCase();
  const group = complianceGroupFor(input.categorySlug, input.categoryName);
  let text: string;
  switch (group) {
    case 'raw_produce':
      text = `Fresh ${input.name} harvested in ${originLocation}.`;
      break;
    case 'food':
      if (slug === 'tea-and-infusions') {
        text = `Orthodox ${input.name} sourced directly from ${originLocation}.`;
      } else if (slug === 'pantry-and-preserves') {
        text = `Pure ${input.name} prepared from ${originRaw} mountain harvests.`;
      } else if (slug === 'cold-pressed-oils') {
        text = `Pure cold-pressed ${input.name} from ${originLocation}.`;
      } else {
        text = `Pure ${input.name} sourced from ${originLocation}.`;
      }
      break;
    case 'textile':
      text = originEligible
        ? `Handwoven ${input.name} crafted on looms in ${originLocation}.`
        : `${input.name} winter wrap curated with transparent material details on ${BRAND_NAME}.`;
      break;
    case 'clothing':
      text = originEligible
        ? `Authentic ${input.name} made in ${originLocation}.`
        : `${input.name} winter headwear & apparel curated on ${BRAND_NAME}.`;
      break;
    case 'craft':
      text = originEligible
        ? `Handcrafted ${input.name} made by artisans in ${originLocation}.`
        : `${input.name}${input.materials ? ` crafted with ${cleanSeoText(input.materials, 48)}` : ''} — delivered across India on ${BRAND_NAME}.`;
      break;
    default:
      text = originEligible
        ? `Authentic ${input.name} sourced from ${originLocation}.`
        : `${input.name} sourced via ${originLocation} on ${BRAND_NAME}.`;
      break;
  }
  return cleanSeoText(text, 160);
}

export const VALID_HIMALAYAN_REGION_SLUGS = new Set([
  'himachal-pradesh',
  'uttarakhand',
  'jammu-and-kashmir',
  'ladakh',
  'sikkim',
  'arunachal-pradesh',
  'darjeeling-kalimpong',
]);

export const VALID_HIMALAYAN_CRAFT_SLUGS = new Set([
  'pashmina-shawls',
  'kullu-kinnauri-shawls',
  'himalayan-tea',
  'himalayan-honey',
  'aipan-art',
  'chamba-rumal',
  'thangka-painting',
  'lepcha-weaving',
  'wood-and-walnut-craft',
]);

const HP_VALLEY_ALIASES = new Set([
  'kullu',
  'kinnaur',
  'kangra',
  'chamba',
  'shimla',
  'lahaul',
  'spiti',
  'mandi',
  'rampur',
  'himachal',
  'himachal-pradesh',
]);

const REGION_DISPLAY_NAMES: Record<string, string> = {
  'himachal-pradesh': 'Himachal Pradesh',
  uttarakhand: 'Uttarakhand',
  'jammu-and-kashmir': 'Jammu & Kashmir',
  ladakh: 'Ladakh',
  sikkim: 'Sikkim',
  'arunachal-pradesh': 'Arunachal Pradesh',
  'darjeeling-kalimpong': 'Darjeeling & Kalimpong',
};

export function resolveCanonicalBreadcrumbRegion(
  regionSlug: string | null | undefined,
  regionName: string | null | undefined,
): { name: string; path: string } | null {
  const slugLower = (regionSlug ?? '').trim().toLowerCase();
  if (slugLower) {
    if (VALID_HIMALAYAN_REGION_SLUGS.has(slugLower)) {
      return {
        name: REGION_DISPLAY_NAMES[slugLower] ?? (regionName?.trim() || 'Himachal Pradesh'),
        path: `/regions/${slugLower}`,
      };
    }
    if (HP_VALLEY_ALIASES.has(slugLower)) {
      return { name: 'Himachal Pradesh', path: '/regions/himachal-pradesh' };
    }
  }
  const regionLower = (regionName ?? '').trim().toLowerCase();
  if (
    regionLower.includes('himachal') ||
    regionLower.includes('kinnaur') ||
    regionLower.includes('kangra') ||
    regionLower.includes('kullu') ||
    regionLower.includes('chamba') ||
    regionLower.includes('shimla')
  ) {
    return { name: 'Himachal Pradesh', path: '/regions/himachal-pradesh' };
  }
  return null;
}

export function isValidBreadcrumbCraftSlug(craftSlug: string | null | undefined): boolean {
  const slugLower = (craftSlug ?? '').trim().toLowerCase();
  return Boolean(slugLower && VALID_HIMALAYAN_CRAFT_SLUGS.has(slugLower));
}
