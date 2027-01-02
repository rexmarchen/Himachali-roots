import { queryAll, queryOne, type Db } from '../db.js';
import { CURATED_GIFT_SKUS, listProducts, listPublicMakers } from './catalog.js';
import { env } from '../env.js';
import { getCategoryGuide } from '../../shared/categoryGuides.js';
import { HIMALAYAN_GUIDES, findJournalPostBySlug, isGuidePost } from '../../shared/guides.js';
import { getBlogPostBySlug, listBlogPosts } from './blogStore.js';
import { POLICY_KEYS } from '../../shared/content.js';
import {
  BULK_ORDERS_META,
  GIFTS_INDEX_META,
  INTENT_HUBS,
  OFFERS_HUB_META,
  findIntentHubByPath,
  matchProductsForHub,
} from '../../shared/intentHubs.js';
import {
  BECOME_MAKER_SEO_DESCRIPTION,
  BECOME_MAKER_SEO_TITLE,
  BRAND_ALTERNATE_NAMES,
  BRAND_NAME,
  buildCategoryFallbackDescription,
  buildCategorySeoTitle,
  buildCraftHubTitle,
  buildProductFallbackDescription,
  buildProductSeoTitle,
  buildRegionCraftTitle,
  buildRegionHubTitle,
  cleanSeoText,
  fitSeoDescription,
  fitSeoTitle,
  isDemoProductInput,
  isValidBreadcrumbCraftSlug,
  resolveCanonicalBreadcrumbRegion,
  withProductImageRevision,
  isDemoSellerInput,
  MAKERS_SEO_DESCRIPTION,
  MAKERS_SEO_TITLE,
  MARKETPLACE_DEFAULT_ORIGIN,
  MARKETPLACE_HOME_DESCRIPTION,
  MARKETPLACE_HOME_TITLE,
  SHOP_SEO_COLLECTION_NAME,
  SHOP_SEO_DESCRIPTION,
  SHOP_SEO_TITLE,
} from '../../shared/seo.js';
import { getCraftBySlug, getRegionBySlug, getRegionCraftCombo, listCrafts, listRegions } from './himalayan.js';

export { cleanSeoText, isDemoProductInput, isDemoSellerInput };
import {
  effectiveCampaignStatus,
  getCampaignBySlug,
  getFeaturedCampaign,
  isCampaignPageVisible,
  type CampaignRow,
} from './campaigns.js';
import { shippingFor } from './pricing.js';
import { getPolicy, getSiteContent } from './site.js';

export interface SeoMetadata {
  title: string;
  description: string;
  canonicalUrl: string;
  imageUrl?: string;
  ogType?: 'website' | 'product' | 'article' | 'profile';
  jsonLd?: Record<string, unknown> | Array<Record<string, unknown>>;
  noindex?: boolean;
  statusCode?: number;
  ssrHtml?: string;
  preloadImage?: string;
}

export interface HtmlPreloadHints {
  fontPreloads?: string[];
  modulePreloads?: string[];
}

const DEFAULT_ORIGIN = MARKETPLACE_DEFAULT_ORIGIN;
const DEFAULT_TITLE = MARKETPLACE_HOME_TITLE;
const DEFAULT_DESCRIPTION = MARKETPLACE_HOME_DESCRIPTION;

/**
 * Authoritative SQL predicates for excluding seeded demo stores, demo SKUs,
 * and ₹1 test listings from search indexing and Google Merchant feeds.
 *
 * Requires table aliases `s` (seller_profiles) and optional `u` (users).
 */
export const DEMO_SELLER_SQL = `(
  LOWER(s.slug) LIKE '%-demo'
  OR LOWER(s.slug) = 'demo'
  OR LOWER(s.business_name) LIKE '%(demo)%'
  OR (u.email IS NOT NULL AND LOWER(u.email) LIKE '%.test')
)`;

/**
 * Requires table aliases `p` (products), `s` (seller_profiles), and `u` (users).
 */
export const DEMO_PRODUCT_SQL = `(
  p.is_demo = 1
  OR UPPER(p.sku) LIKE 'DEMO-%'
  OR p.price_paise <= 100
  OR LOWER(p.short_description) LIKE '%test transaction%'
  OR ${DEMO_SELLER_SQL}
)`;

export function countRealCampaignProducts(db: Db, campaignId: string): number {
  const row = queryOne<{ count: number }>(
    db,
    `SELECT COUNT(*) AS count
       FROM campaign_products cp
       JOIN campaigns c ON c.id = cp.campaign_id
       JOIN products p ON p.id = cp.product_id
       JOIN seller_profiles s ON s.id = p.seller_id
       LEFT JOIN users u ON u.id = s.user_id
      WHERE cp.campaign_id = ?
        AND p.status = 'approved'
        AND s.status = 'approved'
        AND s.store_status = 'active'
        AND cp.promo_price_paise < p.price_paise
        AND (p.price_paise - cp.promo_price_paise) * 10000 <= c.max_discount_bp * p.price_paise
        AND NOT ${DEMO_PRODUCT_SQL}`,
    campaignId,
  );
  return row?.count ?? 0;
}

function escapeHtml(str: string): string {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function resolveOrigin(hostHeader?: string): string {
  if (env.isProduction) return DEFAULT_ORIGIN;
  if (!hostHeader) return env.appUrl.startsWith('http') ? env.appUrl : DEFAULT_ORIGIN;
  if (hostHeader.includes('dearhills.in')) return DEFAULT_ORIGIN;
  return `http://${hostHeader}`;
}

function toAbsoluteUrl(origin: string, url: string | null | undefined, fallback?: string): string {
  const versioned = withProductImageRevision(url);
  if (!versioned) return fallback ?? `${origin}/images/home/kalpa-dawn-1100.jpg`;
  return versioned.startsWith('http') ? versioned : `${origin}${versioned.startsWith('/') ? '' : '/'}${versioned}`;
}

function queryStr(
  queryParams: Record<string, string | string[] | undefined> | undefined,
  key: string,
): string | undefined {
  const val = queryParams?.[key];
  if (typeof val === 'string') return val.trim() || undefined;
  if (Array.isArray(val)) {
    const first = val.find((item): item is string => typeof item === 'string' && item.trim().length > 0);
    return first?.trim() || undefined;
  }
  return undefined;
}

function safeDecodeURIComponent(value: string): string {
  try {
    return decodeURIComponent(value);
  } catch {
    return value;
  }
}

function shippingDetailsJsonLd(
  pricePaise: number,
  fulfilmentMethod?: string | null,
  shippingConfigJson?: string | null,
) {
  let shippingPaise = shippingFor(pricePaise);
  if (fulfilmentMethod === 'OWN_DELIVERY' && shippingConfigJson) {
    try {
      const cfg = JSON.parse(shippingConfigJson) as { deliveryChargePaise?: unknown };
      if (typeof cfg.deliveryChargePaise === 'number' && cfg.deliveryChargePaise >= 0) {
        shippingPaise = Math.round(cfg.deliveryChargePaise);
      }
    } catch {
      // Fallback to default shipping rate
    }
  }
  const rate = (shippingPaise / 100).toFixed(2);
  return {
    '@type': 'OfferShippingDetails',
    shippingRate: {
      '@type': 'MonetaryAmount',
      value: rate,
      currency: 'INR',
    },
    shippingDestination: {
      '@type': 'DefinedRegion',
      addressCountry: 'IN',
    },
    deliveryTime: {
      '@type': 'ShippingDeliveryTime',
      handlingTime: {
        '@type': 'QuantitativeValue',
        minValue: 1,
        maxValue: 2,
        unitCode: 'DAY',
      },
      transitTime: {
        '@type': 'QuantitativeValue',
        minValue: 3,
        maxValue: 7,
        unitCode: 'DAY',
      },
    },
  };
}

function merchantReturnPolicyJsonLd(
  returnWindowDays?: number | null,
  returnShippingBearer?: string | null,
) {
  const days = typeof returnWindowDays === 'number' && Number.isFinite(returnWindowDays) ? Math.max(0, Math.round(returnWindowDays)) : 7;
  if (returnShippingBearer === 'non_returnable' || days === 0) {
    return {
      '@type': 'MerchantReturnPolicy',
      applicableCountry: 'IN',
      returnPolicyCategory: 'https://schema.org/MerchantReturnNotPermitted',
    };
  }
  return {
    '@type': 'MerchantReturnPolicy',
    applicableCountry: 'IN',
    returnPolicyCategory: 'https://schema.org/MerchantReturnFiniteReturnWindow',
    merchantReturnDays: days,
    returnMethod: 'https://schema.org/ReturnByMail',
    returnFees: 'https://schema.org/ReturnFeesCustomerResponsibility',
  };
}

function resolveShippingSummaryText(
  pricePaise: number,
  fulfilmentMethod?: string | null,
  shippingConfigJson?: string | null,
): string {
  if (fulfilmentMethod === 'OWN_DELIVERY' && shippingConfigJson) {
    try {
      const cfg = JSON.parse(shippingConfigJson) as { deliveryChargePaise?: unknown };
      if (typeof cfg.deliveryChargePaise === 'number' && cfg.deliveryChargePaise >= 0) {
        return `₹${Math.round(cfg.deliveryChargePaise / 100)} Pan-India Own Delivery`;
      }
    } catch {
      // Fallback below
    }
  }
  const shippingPaise = shippingFor(pricePaise);
  return shippingPaise === 0 ? 'Free Standard Shipping' : `₹${Math.round(shippingPaise / 100)} Standard Shipping (Free ₹${Math.round(env.freeShippingThresholdPaise / 100)}+)`;
}

function formatStructuredTextToHtml(raw: string, maxChars = 3500): string {
  const truncated = raw.length > maxChars ? `${raw.slice(0, maxChars).trimEnd()}…` : raw;
  const lines = truncated.replace(/\r\n/g, '\n').split('\n');
  const out: string[] = [];
  let inList = false;
  const closeList = () => {
    if (inList) {
      out.push('</ul>');
      inList = false;
    }
  };
  const inlinePlain = (line: string) =>
    escapeHtml(line.replace(/\[([^\]]+)\]\([^)]+\)/g, '$1').replace(/\*\*([^*]+)\*\*/g, '$1').replace(/\*([^*]+)\*/g, '$1'));

  for (const rawLine of lines) {
    const line = rawLine.trim();
    if (!line || line === '---') {
      closeList();
      continue;
    }
    if (line.startsWith('### ')) {
      closeList();
      out.push(`<h3>${inlinePlain(line.slice(4))}</h3>`);
    } else if (line.startsWith('## ')) {
      closeList();
      out.push(`<h2>${inlinePlain(line.slice(3))}</h2>`);
    } else if (line.startsWith('- ') || line.startsWith('* ') || /^\d+\.\s+/.test(line)) {
      if (!inList) {
        out.push('<ul>');
        inList = true;
      }
      const itemText = line.replace(/^(?:[-*]|\d+\.)\s+/, '');
      out.push(`<li>${inlinePlain(itemText)}</li>`);
    } else {
      closeList();
      const isSectionHeading =
        /^[A-Z][A-Za-z0-9 &,'/()-]{3,60}$/.test(line) &&
        !line.endsWith('.') &&
        (line.includes('Overview') ||
          line.includes('Specifications') ||
          line.includes('Suggestions') ||
          line.includes('Care') ||
          line.includes('Why ') ||
          line.includes('Packaging') ||
          line.includes('Storage') ||
          line.includes('Quality') ||
          line.includes('Occasion') ||
          line.includes('Notes') ||
          line.includes('Sizing'));
      if (isSectionHeading) {
        out.push(`<h2>${escapeHtml(line)}</h2>`);
      } else {
        out.push(`<p>${inlinePlain(line)}</p>`);
      }
    }
  }
  closeList();
  return out.join('');
}

function resolveValidRegionCrumb(
  db: Db,
  regionSlug: string | null,
  regionName: string | null,
): Array<{ name: string; path: string }> {
  const candidate = resolveCanonicalBreadcrumbRegion(regionSlug, regionName);
  if (!candidate) return [];
  const slug = candidate.path.slice('/regions/'.length);
  const entity = getRegionBySlug(db, slug);
  return entity ? [{ name: entity.name, path: `/regions/${entity.slug}` }] : [];
}

function resolveValidCraftOrCategoryCrumb(
  db: Db,
  craftSlug: string | null,
  categoryName: string,
  categorySlug: string,
): Array<{ name: string; path: string }> {
  if (isValidBreadcrumbCraftSlug(craftSlug)) {
    const craft = getCraftBySlug(db, craftSlug!);
    if (craft) return [{ name: craft.name, path: `/crafts/${craft.slug}` }];
  }
  return [{ name: categoryName, path: `/categories/${categorySlug}` }];
}

function breadcrumbList(origin: string, items: Array<{ name: string; path?: string }>) {
  return {
    '@type': 'BreadcrumbList',
    itemListElement: items.map((item, idx) => ({
      '@type': 'ListItem',
      position: idx + 1,
      name: item.name,
      ...(item.path !== undefined ? { item: item.path ? `${origin}${item.path}` : origin } : {}),
    })),
  };
}

export function getSeoMetadata(
  db: Db,
  pathname: string,
  hostHeader?: string,
  queryParams?: Record<string, string | string[] | undefined>,
): SeoMetadata {
  const origin = resolveOrigin(hostHeader);
  const normalizedPath = pathname.replace(/\/+$/, '') || '/';
  const fallbackImage = `${origin}/images/home/kalpa-dawn-1100.jpg`;

  // 1. Private / transactional / auth routes: strictly noindex
  if (
    normalizedPath.startsWith('/account') ||
    normalizedPath.startsWith('/admin') ||
    normalizedPath === '/seller' ||
    normalizedPath.startsWith('/seller/') ||
    normalizedPath.startsWith('/checkout') ||
    normalizedPath.startsWith('/onboarding') ||
    normalizedPath === '/cart' ||
    normalizedPath === '/login' ||
    normalizedPath === '/register' ||
    normalizedPath === '/forgot-password' ||
    normalizedPath === '/reset-password' ||
    normalizedPath === '/verify-email'
  ) {
    return {
      title: 'Dear Hills',
      description: DEFAULT_DESCRIPTION,
      canonicalUrl: `${origin}${normalizedPath}`,
      imageUrl: fallbackImage,
      noindex: true,
    };
  }

  // 2. Single Product Route: /shop/:slug or /products/:slug
  const productMatch = normalizedPath.match(/^\/(?:shop|products)\/([^/]+)$/);
  if (productMatch) {
    const slug = safeDecodeURIComponent(productMatch[1]);
    const product = queryOne<{
      id: string;
      category_id: string;
      name: string;
      slug: string;
      short_description: string | null;
      description: string | null;
      price_paise: number;
      promo_price_paise: number | null;
      sku: string | null;
      weight_g: number | null;
      dimensions: string | null;
      origin_place: string | null;
      origin_verified: number;
      materials: string | null;
      care_instructions: string | null;
      variety_grade: string | null;
      harvest_info: string | null;
      dispatch_conditions: string | null;
      is_demo: number;
      stock: number;
      business_name: string;
      seller_slug: string;
      seller_email: string | null;
      region: string | null;
      region_slug: string | null;
      district_village: string | null;
      craft_type: string | null;
      craft_slug: string | null;
      technique: string | null;
      gi_tagged: number;
      gi_name: string | null;
      gi_registration_ref: string | null;
      fulfilment_method: string | null;
      shipping_config_json: string | null;
      return_window_days: number | null;
      return_shipping_bearer: string | null;
      seo_title: string | null;
      seo_meta_description: string | null;
      primary_keyword: string | null;
      seo_canonical_url: string | null;
      seo_noindex: number;
      category_name: string;
      category_slug: string;
      created_at: string;
      updated_at: string;
      rating_average: number | null;
      rating_count: number;
    }>(
      db,
      `SELECT p.id, p.category_id, p.name, p.slug, p.short_description, p.description, p.price_paise, p.sku, p.weight_g, p.dimensions,
              p.origin_place, p.origin_verified, p.materials, p.care_instructions, p.variety_grade, p.harvest_info,
              p.dispatch_conditions, p.is_demo, p.region_slug, p.district_village,
              p.craft_type, p.craft_slug, p.technique, p.gi_tagged, p.gi_name, p.gi_registration_ref,
              p.fulfilment_method, p.shipping_config_json,
              p.return_window_days, p.return_shipping_bearer,
              p.seo_title, p.seo_meta_description, p.primary_keyword, p.seo_canonical_url, COALESCE(p.seo_noindex, 0) AS seo_noindex,
              p.created_at, p.updated_at,
              i.quantity - i.reserved_quantity AS stock,
              acp.promo_price_paise,
              s.business_name, s.slug AS seller_slug, COALESCE(NULLIF(p.region, ''), s.region) AS region, u.email AS seller_email,
              c.name AS category_name, c.slug AS category_slug,
              (SELECT ROUND(AVG(r.rating), 1) FROM reviews r WHERE r.product_id = p.id AND r.status = 'published') AS rating_average,
              (SELECT COUNT(*) FROM reviews r WHERE r.product_id = p.id AND r.status = 'published') AS rating_count
       FROM products p
       JOIN seller_profiles s ON s.id = p.seller_id
       LEFT JOIN users u ON u.id = s.user_id
       JOIN categories c ON c.id = p.category_id
       JOIN inventory i ON i.product_id = p.id
       LEFT JOIN active_campaign_prices acp ON acp.product_id = p.id
       WHERE p.slug = ? AND p.status = 'approved' AND s.status = 'approved' AND s.store_status = 'active'`,
      slug,
    );

    if (!product) {
      return {
        title: 'Listing not available · Dear Hills',
        description: 'This listing may be paused, awaiting review, or removed.',
        canonicalUrl: `${origin}/shop/${encodeURIComponent(slug)}`,
        imageUrl: fallbackImage,
        noindex: true,
        statusCode: 404,
      };
    }

    const images = queryAll<{ url: string; alt: string | null }>(
      db,
      'SELECT url, alt FROM product_images WHERE product_id = ? ORDER BY sort_order ASC',
      product.id,
    );
    const imageUrls = images.length
      ? images.map((img) => toAbsoluteUrl(origin, img.url, fallbackImage))
      : [fallbackImage];
    const primaryImageAlt =
      (images[0]?.alt ?? '').trim() || `${product.name} — ${product.category_name} on ${BRAND_NAME}`;

    const effectivePricePaise =
      product.promo_price_paise !== null && product.promo_price_paise < product.price_paise
        ? product.promo_price_paise
        : product.price_paise;

    let priceValidUntil = `${Math.max(new Date().getUTCFullYear() + 1, 2027)}-12-31`;
    let offerValidFrom = (product.created_at || product.updated_at || '2026-11-01').slice(0, 10);
    if (product.promo_price_paise !== null && product.promo_price_paise < product.price_paise) {
      const campaignEnd = queryOne<{ starts_at: string | null; ends_at: string | null }>(
        db,
        `SELECT c.starts_at, c.ends_at
         FROM campaign_products cp
         JOIN campaigns c ON c.id = cp.campaign_id
         WHERE cp.product_id = ?
           AND c.status = 'active'
           AND (c.starts_at IS NULL OR c.starts_at <= strftime('%Y-%m-%dT%H:%M:%fZ','now'))
           AND (c.ends_at IS NULL OR c.ends_at >= strftime('%Y-%m-%dT%H:%M:%fZ','now'))
           AND cp.promo_price_paise = ?
         ORDER BY cp.created_at, c.created_at
         LIMIT 1`,
        product.id,
        product.promo_price_paise,
      );
      if (campaignEnd?.starts_at) {
        offerValidFrom = campaignEnd.starts_at.slice(0, 10);
      }
      if (campaignEnd?.ends_at) {
        priceValidUntil = campaignEnd.ends_at.slice(0, 10);
      }
    }

    const availability =
      product.stock <= 0 ? 'https://schema.org/OutOfStock' : 'https://schema.org/InStock';

    const title = buildProductSeoTitle({
      name: product.name,
      categorySlug: product.category_slug,
      categoryName: product.category_name,
      region: product.region,
      craftType: product.craft_type,
      materials: product.materials,
      dimensions: product.dimensions,
      originVerified: product.origin_verified === 1,
      fulfilmentMethod: product.fulfilment_method,
      pricePaise: effectivePricePaise,
      seoTitle: product.seo_title,
    });
    const description =
      cleanSeoText(product.seo_meta_description, 160) ||
      cleanSeoText(product.short_description) ||
      cleanSeoText(product.description) ||
      buildProductFallbackDescription({
        name: product.name,
        categorySlug: product.category_slug,
        categoryName: product.category_name,
        originPlace: product.origin_place,
        region: product.region,
        materials: product.materials,
        dimensions: product.dimensions,
        originVerified: product.origin_verified === 1,
        fulfilmentMethod: product.fulfilment_method,
      });
    const rawCanonical = (product.seo_canonical_url ?? '').trim();
    const canonicalUrl =
      rawCanonical && rawCanonical.startsWith('/')
        ? `${origin}${rawCanonical}`
        : rawCanonical && /^https:\/\//i.test(rawCanonical)
          ? rawCanonical
          : `${origin}/shop/${product.slug}`;

    const isDemo = isDemoProductInput({
      isDemo: product.is_demo === 1,
      sku: product.sku,
      pricePaise: product.price_paise,
      shortDescription: product.short_description,
      sellerSlug: product.seller_slug,
      sellerName: product.business_name,
      sellerEmail: product.seller_email,
    });

    const publishedReviews =
      product.rating_count > 0
        ? queryAll<{
            rating: number;
            title: string | null;
            body: string;
            created_at: string;
            author_name: string;
          }>(
            db,
            `SELECT r.rating, r.title, r.body, r.created_at,
                    COALESCE(NULLIF(pr.full_name, ''), 'Verified customer') AS author_name
             FROM reviews r
             JOIN users ru ON ru.id = r.user_id
             LEFT JOIN profiles pr ON pr.id = ru.id
             WHERE r.product_id = ? AND r.status = 'published'
             ORDER BY r.created_at DESC
             LIMIT 3`,
            product.id,
          )
        : [];

    const additionalProperties: Array<Record<string, unknown>> = [];
    if (product.region) {
      additionalProperties.push({ '@type': 'PropertyValue', name: 'Region', value: product.region });
    }
    if (product.district_village || product.origin_place) {
      additionalProperties.push({
        '@type': 'PropertyValue',
        name: 'District / Village',
        value: product.district_village || product.origin_place,
      });
    }
    if (product.craft_type) {
      additionalProperties.push({ '@type': 'PropertyValue', name: 'Craft', value: product.craft_type });
    }
    if (product.technique) {
      additionalProperties.push({ '@type': 'PropertyValue', name: 'Technique', value: product.technique });
    }
    additionalProperties.push({
      '@type': 'PropertyValue',
      name: 'GI Tagged',
      value:
        product.gi_tagged === 1 && product.fulfilment_method !== 'EXTERNAL_SUPPLIER'
          ? product.gi_name || 'Verified GI Tagged'
          : 'No',
    });
    if (product.gi_tagged === 1 && product.fulfilment_method !== 'EXTERNAL_SUPPLIER' && product.gi_registration_ref) {
      additionalProperties.push({
        '@type': 'PropertyValue',
        name: 'GI Registration Reference',
        value: product.gi_registration_ref,
      });
    }

    const productEntity: Record<string, unknown> = {
      '@type': 'Product',
      '@id': `${canonicalUrl}#product`,
      name: product.name,
      url: canonicalUrl,
      image: imageUrls,
      description,
      sku: product.sku || product.id,
      mpn: product.sku || product.id,
      category: product.category_name,
      ...(product.materials ? { material: product.materials } : {}),
      ...(product.weight_g && product.weight_g >= 20
        ? {
            weight: {
              '@type': 'QuantitativeValue',
              value: product.weight_g,
              unitCode: 'GRM',
            },
          }
        : {}),
      additionalProperty: additionalProperties,
      brand: {
        '@type': 'Brand',
        name: BRAND_NAME,
        alternateName: [...BRAND_ALTERNATE_NAMES],
      },
      countryOfOrigin: {
        '@type': 'Country',
        name: 'India',
      },
      offers: {
        '@type': 'Offer',
        url: canonicalUrl,
        priceCurrency: 'INR',
        price: (effectivePricePaise / 100).toFixed(2),
        validFrom: offerValidFrom,
        priceValidUntil,
        availability,
        itemCondition: 'https://schema.org/NewCondition',
        seller: {
          '@type': 'Organization',
          name: product.business_name,
          url: `${origin}/makers/${product.seller_slug}`,
        },
        shippingDetails: shippingDetailsJsonLd(
          effectivePricePaise,
          product.fulfilment_method,
          product.shipping_config_json,
        ),
        hasMerchantReturnPolicy: merchantReturnPolicyJsonLd(
          product.return_window_days,
          product.return_shipping_bearer,
        ),
      },
    };

    if (product.rating_count > 0 && product.rating_average !== null) {
      productEntity.aggregateRating = {
        '@type': 'AggregateRating',
        ratingValue: product.rating_average,
        reviewCount: product.rating_count,
        bestRating: 5,
        worstRating: 1,
      };
      if (publishedReviews.length > 0) {
        productEntity.review = publishedReviews.map((review) => ({
          '@type': 'Review',
          author: {
            '@type': 'Person',
            name: review.author_name,
          },
          datePublished: review.created_at.slice(0, 10),
          reviewRating: {
            '@type': 'Rating',
            ratingValue: review.rating,
            bestRating: 5,
            worstRating: 1,
          },
          ...(review.title ? { name: review.title } : {}),
          reviewBody: review.body,
        }));
      }
    }

    const regionCrumb = resolveValidRegionCrumb(db, product.region_slug, product.region);
    const craftCrumb = resolveValidCraftOrCategoryCrumb(
      db,
      product.craft_slug,
      product.category_name,
      product.category_slug,
    );

    const relatedSiblings = queryAll<{
      name: string;
      slug: string;
      price_paise: number;
      promo_price_paise: number | null;
    }>(
      db,
      `SELECT p.name, p.slug, p.price_paise, acp.promo_price_paise
         FROM products p
         JOIN seller_profiles s ON s.id = p.seller_id
         LEFT JOIN users u ON u.id = s.user_id
         LEFT JOIN active_campaign_prices acp ON acp.product_id = p.id
        WHERE p.id != ?
          AND p.category_id = ?
          AND p.status = 'approved'
          AND COALESCE(p.seo_noindex, 0) = 0
          AND s.status = 'approved'
          AND s.store_status = 'active'
          AND NOT ${DEMO_PRODUCT_SQL}
        ORDER BY p.is_featured DESC, p.updated_at DESC, p.rowid ASC
        LIMIT 4`,
      product.id,
      product.category_id,
    );
    if (relatedSiblings.length < 4) {
      const seenSlugs = new Set([product.slug, ...relatedSiblings.map((s) => s.slug)]);
      const crossShelves = queryAll<{
        name: string;
        slug: string;
        price_paise: number;
        promo_price_paise: number | null;
      }>(
        db,
        `SELECT p.name, p.slug, p.price_paise, acp.promo_price_paise
           FROM products p
           JOIN seller_profiles s ON s.id = p.seller_id
           LEFT JOIN users u ON u.id = s.user_id
           LEFT JOIN active_campaign_prices acp ON acp.product_id = p.id
          WHERE p.id != ?
            AND p.status = 'approved'
            AND COALESCE(p.seo_noindex, 0) = 0
            AND s.status = 'approved'
            AND s.store_status = 'active'
            AND NOT ${DEMO_PRODUCT_SQL}
          ORDER BY p.is_featured DESC, p.updated_at DESC, p.rowid ASC
          LIMIT 8`,
        product.id,
      );
      for (const candidate of crossShelves) {
        if (relatedSiblings.length >= 4) break;
        if (seenSlugs.has(candidate.slug)) continue;
        seenSlugs.add(candidate.slug);
        relatedSiblings.push(candidate);
      }
    }
    const matchingProductGuides = listBlogPosts(db)
      .filter(
        (post) =>
          !post.seoNoindex &&
          (post.relatedProductSlugs.includes(product.slug) ||
            post.relatedCategorySlugs.includes(product.category_slug)),
      )
      .sort((a, b) => {
        const aExact = a.relatedProductSlugs.includes(product.slug) ? 1 : 0;
        const bExact = b.relatedProductSlugs.includes(product.slug) ? 1 : 0;
        if (bExact !== aExact) return bExact - aExact;
        return b.publishedAt.localeCompare(a.publishedAt);
      })
      .slice(0, 3);

    const shippingText = resolveShippingSummaryText(
      effectivePricePaise,
      product.fulfilment_method,
      product.shipping_config_json,
    );
    const codMinInrPdp = Math.round(env.cod.minOrderPaise / 100);
    const codText =
      effectivePricePaise > env.cod.minOrderPaise
        ? `Eligible for Cash on Delivery (> ₹${codMinInrPdp}) & Razorpay online payments.`
        : `Add ₹${codMinInrPdp}+ to unlock Cash on Delivery or pay instantly via UPI & cards.`;

    const productSsrHtml = `<article>
      <p><a href="/">Home</a> / <a href="/shop">Shop</a> / <a href="/categories/${escapeHtml(product.category_slug)}">${escapeHtml(product.category_name)}</a></p>
      <h1>${escapeHtml(product.name)}</h1>
      <p><strong>Price: ₹${(effectivePricePaise / 100).toFixed(2)}</strong> · ${product.stock > 0 ? 'In Stock' : 'Out of Stock'} · ${escapeHtml(shippingText)} · 7-day returns · Sold by <a href="/makers/${escapeHtml(product.seller_slug)}">${escapeHtml(product.business_name)}</a></p>
      <img src="${escapeHtml(imageUrls[0])}" alt="${escapeHtml(primaryImageAlt)}" width="800" height="800" loading="eager" fetchpriority="high" decoding="async" />
      <p>${escapeHtml(cleanSeoText(product.short_description, 260) || description)}</p>
      <p>${escapeHtml(codText)}</p>
      <h2>Product Details &amp; Specifications</h2>
      <ul>
        <li>Category: <a href="/categories/${escapeHtml(product.category_slug)}">${escapeHtml(product.category_name)}</a></li>
        ${product.materials ? `<li>Materials: ${escapeHtml(product.materials)}</li>` : ''}
        ${product.dimensions ? `<li>Dimensions: ${escapeHtml(product.dimensions)}</li>` : ''}
        ${product.weight_g && product.weight_g >= 20 ? `<li>Net Weight: ${product.weight_g} g</li>` : ''}
        ${product.origin_place || product.region ? `<li>Origin / Dispatch: ${escapeHtml(product.origin_place || product.region || 'India')}${product.origin_verified === 1 ? ' (Origin Verified)' : ''}</li>` : ''}
        ${product.variety_grade ? `<li>Grade / Style: ${escapeHtml(product.variety_grade)}</li>` : ''}
        ${product.harvest_info ? `<li>Batch / Craft Note: ${escapeHtml(product.harvest_info)}</li>` : ''}
        ${product.dispatch_conditions ? `<li>Dispatch: ${escapeHtml(product.dispatch_conditions)}</li>` : ''}
        ${product.care_instructions ? `<li>Care: ${escapeHtml(product.care_instructions)}</li>` : ''}
      </ul>
      ${product.description ? `<div>${formatStructuredTextToHtml(product.description, 2800)}</div>` : ''}
      ${
        matchingProductGuides.length > 0
          ? `<section><h2>Buying &amp; Styling Guides</h2><ul>${matchingProductGuides
              .map(
                (guide) =>
                  `<li><a href="/blog/${escapeHtml(guide.slug)}">${escapeHtml(guide.title)}</a></li>`,
              )
              .join('')}</ul></section>`
          : ''
      }
      ${
        relatedSiblings.length > 0
          ? `<section><h2>More in ${escapeHtml(product.category_name)}</h2><ul>${relatedSiblings
              .map((s) => {
                const eff = s.promo_price_paise !== null && s.promo_price_paise < s.price_paise ? s.promo_price_paise : s.price_paise;
                return `<li><a href="/shop/${escapeHtml(s.slug)}">${escapeHtml(s.name)}</a> — ₹${Math.round(eff / 100)}</li>`;
              })
              .join('')}</ul></section>`
          : ''
      }
    </article>`;

    return {
      title,
      description,
      canonicalUrl,
      imageUrl: imageUrls[0],
      preloadImage: imageUrls[0],
      ogType: 'product',
      noindex: isDemo || product.seo_noindex === 1,
      ssrHtml: productSsrHtml,
      jsonLd: {
        '@context': 'https://schema.org',
        '@graph': [
          productEntity,
          breadcrumbList(origin, [
            { name: 'Home', path: '' },
            ...regionCrumb,
            ...craftCrumb,
            { name: product.name, path: `/shop/${product.slug}` },
          ]),
        ],
      },
    };
  }

  // 2a. Pillar Page: /himalayan-handmade-products
  if (normalizedPath === '/himalayan-handmade-products') {
    const canonicalUrl = `${origin}/himalayan-handmade-products`;
    const activeRegions = listRegions(db);
    const activeCrafts = listCrafts(db);
    const title = fitSeoTitle(`Himalayan Handicrafts, Gifts & Produce | ${BRAND_NAME}`, 60, BRAND_NAME);
    const description = fitSeoDescription(
      `Shop Himalayan handicrafts, crochet gifts (₹145+), woven shawls (₹216+), Himachali caps, Kinnaur apples & Chamba walnuts. Free ship ₹${Math.round(env.freeShippingThresholdPaise / 100)}+ & COD > ₹${Math.round(env.cod.minOrderPaise / 100)}.`,
      158,
    );
    const pillarFaqs = [
      {
        question: 'What Himalayan handicrafts and mountain goods can I buy online on Dear Hills?',
        answer:
          'You can shop Himachal orchard produce (Kinnaur apples, Kangra Santra oranges, Chamba thin-shell walnuts from ₹429–₹649), winter shawls, stoles, mufflers and Himachali-style caps (₹216–₹814), plus handmade crochet bouquets, plushies, and bags from partner studios (₹145–₹757).',
      },
      {
        question: 'How does Dear Hills disclose Himachal-origin vs partner-studio products?',
        answer:
          'Every product page states its sourcing honestly: regional produce originates from Himachal Pradesh valleys, while curated apparel and crochet gifts from partner Indian craft studios are labelled separately without false GI or handloom claims.',
      },
      {
        question: 'What are shipping charges and Cash on Delivery rules across India?',
        answer:
          `Standard courier items ship free on orders of ₹${Math.round(env.freeShippingThresholdPaise / 100)}+ (flat ₹${Math.round(env.flatShippingPaise / 100)} below ₹${Math.round(env.freeShippingThresholdPaise / 100)}). Cash on Delivery is available on eligible orders above ₹${Math.round(env.cod.minOrderPaise / 100)} with a ₹9 handling fee, alongside Razorpay UPI, cards, and net-banking.`,
      },
      {
        question: 'Are regional craft traditions like Chamba Rumal and Arunachal handlooms covered?',
        answer:
          'Yes. Alongside live products, Dear Hills publishes 30 heritage buying guides covering Kullu–Kinnauri shawls, Chamba Rumal embroidery, Arunachal Apatani & Adi weaves, Kalimpong cheese, Darjeeling tea, and Ladakh sea buckthorn.',
      },
    ];
    const pillarSsrHtml = `<section>
      <p><a href="/">Home</a> / Himalayan Handmade Products &amp; Crafts</p>
      <h1>Himalayan Handicrafts, Handmade Gifts &amp; Mountain Harvests</h1>
      <p><strong>${escapeHtml(BRAND_NAME)}</strong> brings together regional Himachal Pradesh produce, Himalayan-inspired winter shawls, stoles and caps, and handmade gifts from reviewed sellers and partner studios across India — with transparent pricing (₹145–₹814) and honest origin disclosures.</p>
      <p>Direct Himalayan orders are primarily dispatched from Jaisinghpur, District Kangra, Himachal Pradesh 176095, India. Affiliated studio-crafted crochet bouquets, plushies, and select winter accessories are clearly labelled with exact material specifications and sourcing details.</p>
      <h2>Top Collections</h2>
      <ul>
        <li><a href="/categories/crafts-and-handicrafts">Handmade Crochet Plushies, Bouquets &amp; Bags (₹145+)</a></li>
        <li><a href="/categories/gifting">Curated Gift Hampers &amp; Everlasting Bouquets (₹145+)</a></li>
        <li><a href="/categories/shawls-and-weaves">Winter Wool Shawls &amp; Black Woven Stoles (₹216–₹625)</a></li>
        <li><a href="/categories/womens-winter-clothing">Women’s Hooded Winter Jackets &amp; Layers (₹814)</a></li>
        <li><a href="/categories/caps-and-headwear">Himachali Topis &amp; Green Makhmal Caps (₹274–₹619)</a></li>
        <li><a href="/categories/fruits-and-fresh-produce">Kinnaur Apples &amp; Kangra Santra Oranges (₹429–₹600)</a></li>
        <li><a href="/categories/dry-fruit-and-nuts">Chamba Thin-Shell Kagzi Walnuts 1 kg (₹649)</a></li>
      </ul>
      <h2>Explore Regional Heritage Hubs</h2>
      <ul>${activeRegions.map((r) => `<li><a href="/regions/${escapeHtml(r.slug)}">${escapeHtml(r.name)}</a>${r.productCount ? ` (${r.productCount} products)` : ''}</li>`).join('')}</ul>
      <h2>Craft Traditions &amp; GI Guides</h2>
      <ul>${activeCrafts.map((c) => `<li><a href="/crafts/${escapeHtml(c.slug)}">${escapeHtml(c.name)}</a></li>`).join('')}</ul>
      <h2>Regional Heritage &amp; Origin Comparison</h2>
      <table>
        <thead><tr><th>Collection Type</th><th>Origin Status</th><th>Typical Price</th><th>Shipping &amp; COD</th></tr></thead>
        <tbody>
          <tr><td>Orchard Harvests (Kinnaur, Kangra, Chamba)</td><td>Regional Himachal Produce</td><td>₹429–₹649</td><td>Free at ₹${Math.round(env.freeShippingThresholdPaise / 100)}+ · COD &gt; ₹${Math.round(env.cod.minOrderPaise / 100)}</td></tr>
          <tr><td>Winter Shawls, Stoles &amp; Himachali Caps</td><td>Select &amp; Regional Partner Looms</td><td>₹216–₹814</td><td>Flat ₹${Math.round(env.flatShippingPaise / 100)} below ₹${Math.round(env.freeShippingThresholdPaise / 100)}</td></tr>
          <tr><td>Handmade Crochet Flowers, Plushies &amp; Bags</td><td>Affiliated Indian Craft Studios</td><td>₹145–₹757</td><td>Own Delivery / Pan-India Courier</td></tr>
        </tbody>
      </table>
      <h2>Featured Reading &amp; Buying Guides</h2>
      <ul>
        <li><a href="/guides/chamba-rumal-hand-embroidery-heritage-guide">Chamba Rumal &amp; Embroidery Stitch Guide</a></li>
        <li><a href="/guides/arunachal-pradesh-apatani-mishmi-adi-handlooms">Arunachal Pradesh Apatani, Mishmi &amp; Adi Handlooms</a></li>
        <li><a href="/guides/darjeeling-first-flush-vs-second-flush-muscatel">Darjeeling First Flush vs Second Flush Tea Guide</a></li>
        <li><a href="/guides/kinnaur-spiti-chuli-wild-apricot-kernel-oil">Chuli Wild Apricot Kernel Oil Guide</a></li>
        <li><a href="/blog/himachal-pradesh-famous-items-souvenirs-complete-list">12 Famous Items to Buy from Himachal Pradesh</a></li>
        <li><a href="/shop/dear-hills-select-classic-black-woven-winter-stole">Classic Black Woven Winter Stole (₹471)</a></li>
      </ul>
      <h2>Frequently Asked Questions</h2>
      <dl>${pillarFaqs.map((f) => `<dt>${escapeHtml(f.question)}</dt><dd>${escapeHtml(f.answer)}</dd>`).join('')}</dl>
      <h2>Popular Gift Hubs</h2>
      <p><a href="/gifts">All Gift Ideas</a> · <a href="/gifts/under-199">Under ₹199</a> · <a href="/gifts/under-299">Under ₹299</a> · <a href="/gifts/under-499">Under ₹499</a> · <a href="/gifts/valentines">Valentine’s Day</a> · <a href="/gifts/birthday">Birthdays</a> · <a href="/gifts/winter-gifts">Winter Gifts</a> · <a href="/offers">Active Coupons</a> · <a href="/bulk-orders">Bulk Return Gifts</a></p>
      <p><a href="/shop">Browse Full Catalogue →</a> · <a href="/gi-tagged">Verified GI Hub</a> · <a href="/makers">Meet Our Makers</a> · <a href="/sourcing">How We Source</a> · <a href="/guides">Read All 30 Himalayan Guides</a> · <a href="/contact#legal">Dispatch &amp; Legal Info</a></p>
    </section>`;
    return {
      title,
      description,
      canonicalUrl,
      imageUrl: fallbackImage,
      ogType: 'website',
      ssrHtml: pillarSsrHtml,
      jsonLd: {
        '@context': 'https://schema.org',
        '@graph': [
          {
            '@type': 'CollectionPage',
            name: 'Himalayan Handicrafts, Gifts & Mountain Harvests',
            url: canonicalUrl,
            description,
          },
          {
            '@type': 'ItemList',
            name: 'Indian Himalayan Regions & Crafts',
            itemListElement: [
              ...activeRegions.map((r, idx) => ({
                '@type': 'ListItem',
                position: idx + 1,
                name: r.name,
                url: `${origin}/regions/${r.slug}`,
              })),
              ...activeCrafts.map((c, idx) => ({
                '@type': 'ListItem',
                position: activeRegions.length + idx + 1,
                name: c.name,
                url: `${origin}/crafts/${c.slug}`,
              })),
            ],
          },
          {
            '@type': 'FAQPage',
            mainEntity: pillarFaqs.map((f) => ({
              '@type': 'Question',
              name: f.question,
              acceptedAnswer: { '@type': 'Answer', text: f.answer },
            })),
          },
          breadcrumbList(origin, [
            { name: 'Home', path: '' },
            { name: 'Himalayan Handmade Products', path: '/himalayan-handmade-products' },
          ]),
        ],
      },
    };
  }

  // 2b. GI-Tagged Hub: /gi-tagged
  if (normalizedPath === '/gi-tagged') {
    const canonicalUrl = `${origin}/gi-tagged`;
    const giItems = queryAll<{ name: string; slug: string }>(
      db,
      `SELECT p.name, p.slug
         FROM products p
         JOIN seller_profiles s ON s.id = p.seller_id
         LEFT JOIN users u ON u.id = s.user_id
        WHERE p.status = 'approved'
          AND s.status = 'approved'
          AND s.store_status = 'active'
          AND p.gi_tagged = 1
          AND p.origin_verified = 1
          AND NOT ${DEMO_PRODUCT_SQL}
        ORDER BY p.is_featured DESC, p.updated_at DESC, p.rowid ASC
        LIMIT 24`,
    );
    const hasFilter = Boolean(queryStr(queryParams, 'q') || queryStr(queryParams, 'sort') || Number(queryStr(queryParams, 'page')) > 1);
    const title = fitSeoTitle(`GI-Tagged Himalayan Products | ${BRAND_NAME}`, 60, BRAND_NAME);
    const description = fitSeoDescription(
      'Explore verified Geographical Indication (GI) tagged Himalayan shawls, teas, and artisan crafts backed by approved origin documentation.',
      158,
    );
    const giSsrHtml = `<article>
      <p><a href="/">Home</a> / GI-Tagged Himalayan Products</p>
      <h1>Verified GI-Tagged Himalayan Products</h1>
      <p>${escapeHtml(description)}</p>
      <h2>How ${escapeHtml(BRAND_NAME)} Verifies GI Claims</h2>
      <p>Geographical Indication (GI) tags legally protect traditional mountain crafts and agricultural harvests tied to specific Indian Himalayan territories such as Kullu, Kinnaur, Kangra, and Chamba. On ${escapeHtml(BRAND_NAME)}, a GI badge is displayed solely after administrators review supporting registration proof and seller origin records.</p>
      <p>We never place blanket GI, organic, or government certification badges across partner-sourced or unverified products. When documentation is pending, the listing omits the badge and states exact material and sourcing details plainly.</p>
      <h2>Major Registered Himalayan GI Traditions</h2>
      <table>
        <thead><tr><th>GI Heritage Tradition</th><th>Region</th><th>What Buyers Should Check</th></tr></thead>
        <tbody>
          <tr><td><a href="/crafts/kullu-kinnauri-shawls">Kullu &amp; Kinnauri Shawls</a></td><td>Himachal Pradesh</td><td>Handloom selvedge, geometric motifs, woven wool vs acrylic disclosure</td></tr>
          <tr><td><a href="/crafts/himalayan-tea">Kangra Tea</a></td><td>Kangra, Himachal Pradesh</td><td>Orthodox whole-leaf grades, harvest flush, estate or cooperative lot</td></tr>
          <tr><td><a href="/crafts/chamba-rumal">Chamba Rumal</a></td><td>Chamba, Himachal Pradesh</td><td>Double-sided satin-stitch embroidery with identical front and back motifs</td></tr>
          <tr><td><a href="/crafts/pashmina-shawls">Kashmiri &amp; Ladakh Pashmina</a></td><td>J&amp;K / Ladakh</td><td>Changthangi fleece micron count, GI hologram, hand-spun warp clarity</td></tr>
        </tbody>
      </table>
      <h2>Recommended Origin Guides</h2>
      <ul>
        <li><a href="/guides/what-is-gi-tag-in-india-himalayan-crafts-list">Complete Guide to GI-Tagged Himalayan Crafts</a></li>
        <li><a href="/guides/how-to-spot-fake-powerloom-kullu-shawls">How to Spot Fake Powerloom Kullu Shawls</a></li>
        <li><a href="/guides/how-to-identify-real-kashmiri-pashmina-shawl">How to Identify Real Kashmiri Pashmina</a></li>
        <li><a href="/guides/kangra-tea-gi-tag-orthodox-brewing-guide">Kangra Tea GI Tag &amp; Orthodox Brewing Guide</a></li>
      </ul>
      ${
        giItems.length > 0
          ? `<h2>Currently Verified GI-Tagged Listings</h2><ul>${giItems.map((item) => `<li><a href="/shop/${escapeHtml(item.slug)}">${escapeHtml(item.name)}</a></li>`).join('')}</ul>`
          : `<h2>Explore Regional Heritage Collections</h2><p>Browse our active Himalayan craft and produce hubs while additional GI documentation records are being reviewed: <a href="/shop">All Products</a>, <a href="/categories/shawls-and-weaves">Shawls &amp; Stoles</a>, <a href="/categories/caps-and-headwear">Himachali Caps</a>, <a href="/categories/fruits-and-fresh-produce">Kinnaur Apples &amp; Kangra Oranges</a>, and <a href="/categories/dry-fruit-and-nuts">Chamba Kagzi Walnuts</a>.</p>`
      }
      <p><a href="/guides/what-is-gi-tag-in-india-himalayan-crafts-list">Read: Complete Guide to GI-Tagged Himalayan Crafts →</a> · <a href="/sourcing">Our Sourcing Standard</a></p>
    </article>`;
    return {
      title,
      description,
      canonicalUrl,
      imageUrl: `${origin}/images/product-shawl.jpg`,
      ogType: 'website',
      noindex: hasFilter,
      ssrHtml: giSsrHtml,
      jsonLd: {
        '@context': 'https://schema.org',
        '@graph': [
          {
            '@type': 'CollectionPage',
            name: 'Verified GI-Tagged Products of the Indian Himalayas',
            url: canonicalUrl,
            description,
          },
          {
            '@type': 'ItemList',
            itemListElement: giItems.map((item, idx) => ({
              '@type': 'ListItem',
              position: idx + 1,
              name: item.name,
              url: `${origin}/shop/${item.slug}`,
            })),
          },
          breadcrumbList(origin, [
            { name: 'Home', path: '' },
            { name: 'GI-Tagged Products', path: '/gi-tagged' },
          ]),
        ],
      },
    };
  }

  // 2c. Region + Craft Combination Hub: /regions/:region/:subject (strict anti-doorway gate)
  const regionComboMatch = normalizedPath.match(/^\/regions\/([^/]+)\/([^/]+)$/);
  if (regionComboMatch) {
    const regionSlug = safeDecodeURIComponent(regionComboMatch[1]);
    const subjectSlug = safeDecodeURIComponent(regionComboMatch[2]);
    const combo = getRegionCraftCombo(db, regionSlug, subjectSlug);
    if (!combo) {
      return {
        title: fitSeoTitle(`Collection not found | ${BRAND_NAME}`, 60, BRAND_NAME),
        description: SHOP_SEO_DESCRIPTION,
        canonicalUrl: `${origin}/regions/${encodeURIComponent(regionSlug)}`,
        imageUrl: fallbackImage,
        noindex: true,
        statusCode: 404,
      };
    }
    const hasFilter = Boolean(
      queryStr(queryParams, 'q') ||
        queryStr(queryParams, 'sort') ||
        queryStr(queryParams, 'minPrice') ||
        queryStr(queryParams, 'maxPrice') ||
        Number(queryStr(queryParams, 'page')) > 1,
    );
    const canonicalUrl = `${origin}/regions/${combo.region.slug}/${combo.subjectSlug}`;
    const title = buildRegionCraftTitle(combo.subjectName, combo.region.name, BRAND_NAME);
    const description = fitSeoDescription(
      `Buy authentic ${combo.subjectName} from ${combo.region.name}. Direct from verified Himalayan artisans with transparent origin and nationwide delivery.`,
      155,
    );
    const comboProducts = queryAll<{ name: string; slug: string }>(
      db,
      `SELECT p.name, p.slug
         FROM products p
         JOIN seller_profiles s ON s.id = p.seller_id
         LEFT JOIN users u ON u.id = s.user_id
         JOIN categories c ON c.id = p.category_id
        WHERE p.status = 'approved'
          AND s.status = 'approved'
          AND s.store_status = 'active'
          AND NOT ${DEMO_PRODUCT_SQL}
          AND (LOWER(COALESCE(p.region_slug, '')) = LOWER(?) OR LOWER(COALESCE(p.region, '')) = LOWER(?))
          AND (LOWER(COALESCE(p.craft_slug, '')) = LOWER(?) OR LOWER(c.slug) = LOWER(?))
        LIMIT 12`,
      combo.region.slug,
      combo.region.name,
      combo.subjectSlug,
      combo.subjectSlug,
    );
    const graph: Array<Record<string, unknown>> = [
      {
        '@type': 'CollectionPage',
        name: `${combo.subjectName} from ${combo.region.name}`,
        url: canonicalUrl,
        description,
      },
      {
        '@type': 'ItemList',
        itemListElement: comboProducts.map((item, idx) => ({
          '@type': 'ListItem',
          position: idx + 1,
          name: item.name,
          url: `${origin}/shop/${item.slug}`,
        })),
      },
      breadcrumbList(origin, [
        { name: 'Home', path: '' },
        { name: combo.region.name, path: `/regions/${combo.region.slug}` },
        { name: combo.subjectName, path: `/regions/${combo.region.slug}/${combo.subjectSlug}` },
      ]),
    ];
    if (combo.faqs.length > 0) {
      graph.push({
        '@type': 'FAQPage',
        mainEntity: combo.faqs.map((f) => ({
          '@type': 'Question',
          name: f.question,
          acceptedAnswer: { '@type': 'Answer', text: f.answer },
        })),
      });
    }
    return {
      title,
      description,
      canonicalUrl,
      imageUrl: toAbsoluteUrl(origin, combo.craft?.heroImage || combo.region.heroImage, fallbackImage),
      ogType: 'website',
      noindex: hasFilter,
      jsonLd: { '@context': 'https://schema.org', '@graph': graph },
    };
  }

  // 2d. Region Hub: /regions/:region
  const regionMatch = normalizedPath.match(/^\/regions\/([^/]+)$/);
  if (regionMatch) {
    const slug = safeDecodeURIComponent(regionMatch[1]);
    const region = getRegionBySlug(db, slug);
    if (!region) {
      return {
        title: fitSeoTitle(`Region not found | ${BRAND_NAME}`, 60, BRAND_NAME),
        description: SHOP_SEO_DESCRIPTION,
        canonicalUrl: `${origin}/himalayan-handmade-products`,
        imageUrl: fallbackImage,
        noindex: true,
        statusCode: 404,
      };
    }
    const hasFilter = Boolean(
      queryStr(queryParams, 'q') ||
        queryStr(queryParams, 'sort') ||
        queryStr(queryParams, 'craft') ||
        queryStr(queryParams, 'minPrice') ||
        queryStr(queryParams, 'maxPrice') ||
        Number(queryStr(queryParams, 'page')) > 1,
    );
    const canonicalUrl = `${origin}/regions/${region.slug}`;
    const title =
      region.slug === 'darjeeling-kalimpong'
        ? `Darjeeling & Kalimpong: Tea, Cheese & Crafts | ${BRAND_NAME}`
        : region.slug === 'arunachal-pradesh'
          ? `Arunachal Pradesh Textiles & Crafts Guide | ${BRAND_NAME}`
          : buildRegionHubTitle(region.name, BRAND_NAME);
    const description =
      region.slug === 'darjeeling-kalimpong'
        ? `Explore Darjeeling tea, Kalimpong cheese, Dalle Khursani & Lepcha handloom crafts. Honest buying notes, origin guides & Himalayan gifts on ${BRAND_NAME}.`
        : region.slug === 'arunachal-pradesh'
          ? `Explore Arunachal Pradesh handloom textiles (Apatani, Adi & Mishmi backstrap weaves), Monpa handmade paper & bamboo basketry on ${BRAND_NAME}.`
          : fitSeoDescription(
              `Shop authentic handmade crafts, handloom wool & mountain foods from ${region.name}. Verified origin & direct artisan dispatch on ${BRAND_NAME}.`,
              155,
            );
    const regionProducts = queryAll<{ name: string; slug: string; price_paise: number; promo_price_paise: number | null }>(
      db,
      `SELECT p.name, p.slug, p.price_paise, acp.promo_price_paise
         FROM products p
         JOIN seller_profiles s ON s.id = p.seller_id
         LEFT JOIN users u ON u.id = s.user_id
         LEFT JOIN active_campaign_prices acp ON acp.product_id = p.id
        WHERE p.status = 'approved'
          AND s.status = 'approved'
          AND s.store_status = 'active'
          AND NOT ${DEMO_PRODUCT_SQL}
          AND (LOWER(COALESCE(p.region_slug, '')) = LOWER(?) OR LOWER(COALESCE(p.region, '')) = LOWER(?))
        LIMIT 24`,
      region.slug,
      region.name,
    );
    const graph: Array<Record<string, unknown>> = [
      {
        '@type': 'CollectionPage',
        name: `Handmade Products from ${region.name}`,
        url: canonicalUrl,
        description,
      },
      {
        '@type': 'ItemList',
        itemListElement: regionProducts.map((item, idx) => ({
          '@type': 'ListItem',
          position: idx + 1,
          name: item.name,
          url: `${origin}/shop/${item.slug}`,
        })),
      },
      breadcrumbList(origin, [
        { name: 'Home', path: '' },
        { name: 'Himalayan Regions', path: '/himalayan-handmade-products' },
        { name: region.name, path: `/regions/${region.slug}` },
      ]),
    ];
    if (region.faqs.length > 0) {
      graph.push({
        '@type': 'FAQPage',
        mainEntity: region.faqs.map((f) => ({
          '@type': 'Question',
          name: f.question,
          acceptedAnswer: { '@type': 'Answer', text: f.answer },
        })),
      });
    }
    const regionSsrHtml = `<section>
      <p><a href="/">Home</a> / <a href="/himalayan-handmade-products">Himalayan Regions</a> / ${escapeHtml(region.name)}</p>
      <h1>Handmade Crafts &amp; Products from ${escapeHtml(region.name)}</h1>
      <p>${escapeHtml(description)}</p>
      ${region.introText ? `<div>${formatStructuredTextToHtml(region.introText, 1800)}</div>` : ''}
      ${
        regionProducts.length > 0
          ? `<h2>Available Products from ${escapeHtml(region.name)}</h2><ul>${regionProducts
              .map((item) => {
                const eff = item.promo_price_paise !== null && item.promo_price_paise < item.price_paise ? item.promo_price_paise : item.price_paise;
                return `<li><a href="/shop/${escapeHtml(item.slug)}">${escapeHtml(item.name)}</a> — ₹${Math.round(eff / 100)}</li>`;
              })
              .join('')}</ul>`
          : `<p><a href="/shop">Explore available shawls, caps, crochet gifts &amp; orchard boxes on Dear Hills →</a></p>`
      }
      ${region.faqs.length > 0 ? `<h2>Frequently Asked Questions</h2><dl>${region.faqs.map((f) => `<dt>${escapeHtml(f.question)}</dt><dd>${escapeHtml(f.answer)}</dd>`).join('')}</dl>` : ''}
      <h2>Pan-India Shipping, Origin Clarity &amp; Related Guides</h2>
      <p>Every product ordered on ${escapeHtml(BRAND_NAME)} is backed by honest origin disclosures, GST-inclusive pricing, flat ₹${Math.round(env.flatShippingPaise / 100)} shipping below ₹${Math.round(env.freeShippingThresholdPaise / 100)} (free at ₹${Math.round(env.freeShippingThresholdPaise / 100)}+), Cash on Delivery over ₹${Math.round(env.cod.minOrderPaise / 100)}, and a 7-day return window on eligible unused items. Direct Himalayan stock ships from Jaisinghpur, District Kangra, Himachal Pradesh 176095.</p>
      <p>Explore more: <a href="/himalayan-handmade-products">All Himalayan Regions</a> · <a href="/gi-tagged">GI-Tagged Verification</a> · <a href="/guides">30 Craft &amp; Origin Guides</a> · <a href="/gifts">Handmade Gift Hubs</a> · <a href="/offers">Active Coupons</a>${region.slug === 'darjeeling-kalimpong' ? ' · <a href="/guides/kalimpong-artisanal-craft-and-cheese-traditions">Kalimpong Cheese &amp; Craft Guide</a> · <a href="/blog/himalayan-local-cheeses-kalimpong-chhurpi-pairing-guide">Kalimpong Cheese &amp; Chhurpi Pairing</a> · <a href="/guides/darjeeling-first-flush-vs-second-flush-muscatel">Darjeeling First vs Second Flush Tea</a> · <a href="/makers">Meet Himalayan Makers</a>' : ''}${region.slug === 'arunachal-pradesh' ? ' · <a href="/guides/arunachal-pradesh-apatani-mishmi-adi-handlooms">Apatani, Mishmi &amp; Adi Handlooms Guide</a> · <a href="/guides/arunachal-cane-bamboo-basketry-buying-guide">Arunachal Cane &amp; Bamboo Basketry Guide</a> · <a href="/crafts/lepcha-weaving">Backstrap Weaving Showcase</a> · <a href="/makers">Meet Himalayan Makers</a>' : ''}</p>
    </section>`;
    return {
      title,
      description,
      canonicalUrl,
      imageUrl: toAbsoluteUrl(origin, region.heroImage, fallbackImage),
      ogType: 'website',
      noindex: hasFilter,
      ssrHtml: regionSsrHtml,
      jsonLd: { '@context': 'https://schema.org', '@graph': graph },
    };
  }

  // 2e. Craft Hub: /crafts/:craft
  const craftMatch = normalizedPath.match(/^\/crafts\/([^/]+)$/);
  if (craftMatch) {
    const slug = safeDecodeURIComponent(craftMatch[1]);
    const craft = getCraftBySlug(db, slug);
    if (!craft) {
      return {
        title: fitSeoTitle(`Craft not found | ${BRAND_NAME}`, 60, BRAND_NAME),
        description: SHOP_SEO_DESCRIPTION,
        canonicalUrl: `${origin}/himalayan-handmade-products`,
        imageUrl: fallbackImage,
        noindex: true,
        statusCode: 404,
      };
    }
    const hasFilter = Boolean(
      queryStr(queryParams, 'q') ||
        queryStr(queryParams, 'sort') ||
        queryStr(queryParams, 'region') ||
        Number(queryStr(queryParams, 'page')) > 1,
    );
    const canonicalUrl = `${origin}/crafts/${craft.slug}`;
    const title =
      craft.slug === 'kullu-kinnauri-shawls'
        ? 'Kullu & Kinnauri Shawls: Price & Guide | Dear Hills'
        : craft.slug === 'chamba-rumal'
          ? 'Chamba Rumal Embroidery: History & Guide | Dear Hills'
          : buildCraftHubTitle(craft.name, BRAND_NAME);
    const description =
      craft.slug === 'kullu-kinnauri-shawls'
        ? 'Compare genuine handloom Kullu & Kinnauri shawls vs everyday woven wraps (₹216–₹625). Reverse-side patti checks, motif meanings & honest buying guide.'
        : craft.slug === 'chamba-rumal'
          ? 'What is genuine Chamba Rumal embroidery? Check double-sided dorukha silk stitch, unbleached malmal cotton, GI craft history & framing care on Dear Hills.'
          : fitSeoDescription(
              `Buy authentic Himalayan ${craft.name} direct from verified artisans. Learn genuineness checks & workshop heritage on ${BRAND_NAME}.`,
              155,
            );
    const craftProducts = queryAll<{ name: string; slug: string; price_paise: number; promo_price_paise: number | null }>(
      db,
      `SELECT p.name, p.slug, p.price_paise, acp.promo_price_paise
         FROM products p
         JOIN seller_profiles s ON s.id = p.seller_id
         LEFT JOIN users u ON u.id = s.user_id
         LEFT JOIN active_campaign_prices acp ON acp.product_id = p.id
        WHERE p.status = 'approved'
          AND s.status = 'approved'
          AND s.store_status = 'active'
          AND NOT ${DEMO_PRODUCT_SQL}
          AND (LOWER(COALESCE(p.craft_slug, '')) = LOWER(?) OR LOWER(COALESCE(p.craft_type, '')) = LOWER(?))
        LIMIT 24`,
      craft.slug,
      craft.name,
    );
    const graph: Array<Record<string, unknown>> = [
      {
        '@type': 'CollectionPage',
        name: `${craft.name} from the Himalayas`,
        url: canonicalUrl,
        description,
      },
      {
        '@type': 'ItemList',
        itemListElement: craftProducts.map((item, idx) => ({
          '@type': 'ListItem',
          position: idx + 1,
          name: item.name,
          url: `${origin}/shop/${item.slug}`,
        })),
      },
      breadcrumbList(origin, [
        { name: 'Home', path: '' },
        { name: 'Himalayan Crafts', path: '/himalayan-handmade-products' },
        { name: craft.name, path: `/crafts/${craft.slug}` },
      ]),
    ];
    if (craft.faqs.length > 0) {
      graph.push({
        '@type': 'FAQPage',
        mainEntity: craft.faqs.map((f) => ({
          '@type': 'Question',
          name: f.question,
          acceptedAnswer: { '@type': 'Answer', text: f.answer },
        })),
      });
    }
    const craftSsrHtml = `<section>
      <p><a href="/">Home</a> / <a href="/himalayan-handmade-products">Himalayan Crafts</a> / ${escapeHtml(craft.name)}</p>
      <h1>${escapeHtml(craft.name)} from the Himalayas</h1>
      <p>${escapeHtml(description)}</p>
      ${craft.introText ? `<div>${formatStructuredTextToHtml(craft.introText, 1200)}</div>` : ''}
      ${craft.history ? `<h2>Craft History</h2><div>${formatStructuredTextToHtml(craft.history, 1200)}</div>` : ''}
      ${craft.howToIdentify ? `<h2>How to Identify Authenticity</h2><div>${formatStructuredTextToHtml(craft.howToIdentify, 1200)}</div>` : ''}
      ${
        craftProducts.length > 0
          ? `<h2>Shop ${escapeHtml(craft.name)}</h2><ul>${craftProducts
              .map((item) => {
                const eff = item.promo_price_paise !== null && item.promo_price_paise < item.price_paise ? item.promo_price_paise : item.price_paise;
                return `<li><a href="/shop/${escapeHtml(item.slug)}">${escapeHtml(item.name)}</a> — ₹${Math.round(eff / 100)}</li>`;
              })
              .join('')}</ul>`
          : `<p><a href="/shop">Browse All Live Winter Woollens, Caps &amp; Crafts →</a></p>`
      }
      ${craft.faqs.length > 0 ? `<h2>Frequently Asked Questions</h2><dl>${craft.faqs.map((f) => `<dt>${escapeHtml(f.question)}</dt><dd>${escapeHtml(f.answer)}</dd>`).join('')}</dl>` : ''}
      <h2>Buying, Verification &amp; Pan-India Delivery</h2>
      <p>Before buying ${escapeHtml(craft.name)} online in India, check exact fibre or raw-material specifications, honest origin vs partner-sourcing labels, dimensions, and care instructions. Dear Hills ships across India with flat ₹${Math.round(env.flatShippingPaise / 100)} shipping below ₹${Math.round(env.freeShippingThresholdPaise / 100)} (free at ₹${Math.round(env.freeShippingThresholdPaise / 100)}+), COD over ₹${Math.round(env.cod.minOrderPaise / 100)}, and 7-day returns on eligible unused items. Direct Himalayan stock ships from Jaisinghpur, District Kangra, Himachal Pradesh 176095, with GST-inclusive pricing and WhatsApp support at +91 9317932859 for bulk inquiries or authenticity checks prior to purchase.</p>
      <p>Continue exploring: <a href="/himalayan-handmade-products">All Himalayan Crafts</a> · <a href="/gi-tagged">GI Verification Standards</a> · <a href="/guides">Read All 30 Heritage Guides</a> · <a href="/gifts">Shop Gift Collections</a> · <a href="/sourcing">How We Source</a>${craft.slug === 'kullu-kinnauri-shawls' ? ' · <a href="/shop/dear-hills-select-classic-black-woven-winter-stole">Classic Black Woven Winter Stole (₹471)</a> · <a href="/categories/caps-and-headwear">Handmade Himachali Caps</a> · <a href="/blog/meaningful-himachali-winter-gift-ideas-shawls-caps-walnuts">Winter Gift Ideas Under ₹700</a> · <a href="/makers">Meet Verified Makers</a>' : ''}${craft.slug === 'chamba-rumal' ? ' · <a href="/guides/chamba-rumal-hand-embroidery-heritage-guide">Chamba Rumal &amp; Dorukha Stitch Guide</a> · <a href="/regions/himachal-pradesh">Himachal Pradesh Craft Hub</a> · <a href="/gi-tagged">GI-Tagged Himalayan Crafts</a>' : ''}</p>
    </section>`;
    return {
      title,
      description,
      canonicalUrl,
      imageUrl: toAbsoluteUrl(origin, craft.heroImage, fallbackImage),
      ogType: 'website',
      noindex: hasFilter,
      ssrHtml: craftSsrHtml,
      jsonLd: { '@context': 'https://schema.org', '@graph': graph },
    };
  }

  // 3. Category Collection Route: /category/:slug, /categories/:slug, or /shop?category=:slug
  const categoryMatch = normalizedPath.match(/^\/(?:category|categories)\/([^/]+)$/);
  const categorySlug = categoryMatch
    ? safeDecodeURIComponent(categoryMatch[1])
    : normalizedPath === '/shop'
      ? queryStr(queryParams, 'category')
      : null;

  if (categorySlug) {
    const category = queryOne<{
      id: string;
      name: string;
      slug: string;
      description: string | null;
      image_url: string | null;
      seo_title: string | null;
      seo_meta_description: string | null;
      primary_keyword: string | null;
      seo_intro_copy: string | null;
    }>(
      db,
      'SELECT id, name, slug, description, image_url, seo_title, seo_meta_description, primary_keyword, seo_intro_copy FROM categories WHERE slug = ? AND is_active = 1',
      categorySlug,
    );

    if (!category) {
      return {
        title: 'Category not found · Dear Hills',
        description: SHOP_SEO_DESCRIPTION,
        canonicalUrl: `${origin}/shop`,
        imageUrl: fallbackImage,
        noindex: true,
        statusCode: 404,
      };
    }

    const childIds = queryAll<{ id: string }>(
      db,
      'SELECT id FROM categories WHERE parent_id = ? AND is_active = 1',
      category.id,
    ).map((child) => child.id);
    const categoryIds = [category.id, ...childIds];
    const placeholders = categoryIds.map(() => '?').join(',');
    const isCuratedGifting = category.slug === 'gifting';
    const giftPlaceholders = CURATED_GIFT_SKUS.map(() => '?').join(',');
    const categoryFilterSql = isCuratedGifting
      ? `(p.category_id IN (${placeholders}) OR p.sku IN (${giftPlaceholders}))`
      : `p.category_id IN (${placeholders})`;
    const categoryFilterParams = isCuratedGifting ? [...categoryIds, ...CURATED_GIFT_SKUS] : categoryIds;

    const counts = queryOne<{ real_count: number; total_count: number }>(
      db,
      `SELECT
         COALESCE(SUM(CASE WHEN NOT ${DEMO_PRODUCT_SQL} THEN 1 ELSE 0 END), 0) AS real_count,
         COUNT(*) AS total_count
       FROM products p
       JOIN seller_profiles s ON s.id = p.seller_id
       LEFT JOIN users u ON u.id = s.user_id
       WHERE ${categoryFilterSql}
         AND p.status = 'approved'
         AND s.status = 'approved'
         AND s.store_status = 'active'`,
      ...categoryFilterParams,
    );

    const pageNum = Number(queryStr(queryParams, 'page')) || 1;
    const hasFilteredQuery = Boolean(
      queryStr(queryParams, 'q') ||
        queryStr(queryParams, 'sort') ||
        queryStr(queryParams, 'region') ||
        queryStr(queryParams, 'seller') ||
        queryStr(queryParams, 'minPrice') ||
        queryStr(queryParams, 'maxPrice') ||
        queryStr(queryParams, 'inStock') ||
        queryStr(queryParams, 'featured') ||
        pageNum > 1,
    );

    const realProductCount = counts?.real_count ?? 0;
    const title = buildCategorySeoTitle({
      name: category.name,
      slug: category.slug,
      seoTitle: category.seo_title,
    });
    const description =
      cleanSeoText(category.seo_meta_description, 160) ||
      cleanSeoText(category.description, 160) ||
      buildCategoryFallbackDescription({ name: category.name, slug: category.slug });
    const canonicalUrl = `${origin}/categories/${category.slug}`;
    const imageUrl = toAbsoluteUrl(origin, category.image_url, `${origin}/images/product-shawl.jpg`);
    const categoryItems = queryAll<{
      name: string;
      slug: string;
      price_paise: number;
      promo_price_paise: number | null;
      short_description: string | null;
    }>(
      db,
      `SELECT p.name, p.slug, p.price_paise, acp.promo_price_paise, p.short_description
         FROM products p
         JOIN seller_profiles s ON s.id = p.seller_id
         LEFT JOIN users u ON u.id = s.user_id
         LEFT JOIN active_campaign_prices acp ON acp.product_id = p.id
        WHERE ${categoryFilterSql}
          AND p.status = 'approved'
          AND COALESCE(p.seo_noindex, 0) = 0
          AND s.status = 'approved'
          AND s.store_status = 'active'
          AND NOT ${DEMO_PRODUCT_SQL}
        ORDER BY p.is_featured DESC, p.updated_at DESC, p.rowid ASC
        LIMIT 120`,
      ...categoryFilterParams,
    );

    const categoryGuide = getCategoryGuide(category.slug);
    const categoryGraph: Array<Record<string, unknown>> = [
      {
        '@type': 'CollectionPage',
        name: `${category.name} | Dear Hills`,
        url: canonicalUrl,
        description,
      },
      ...(categoryItems.length > 0
        ? [
            {
              '@type': 'ItemList',
              itemListElement: categoryItems.map((item, idx) => ({
                '@type': 'ListItem',
                position: idx + 1,
                name: item.name,
                url: `${origin}/shop/${item.slug}`,
              })),
            },
          ]
        : []),
      breadcrumbList(origin, [
        { name: 'Home', path: '' },
        { name: 'Shop', path: '/shop' },
        { name: category.name, path: `/categories/${category.slug}` },
      ]),
    ];

    if (categoryGuide && categoryGuide.faqs.length > 0) {
      categoryGraph.push({
        '@type': 'FAQPage',
        mainEntity: categoryGuide.faqs.map((faq) => ({
          '@type': 'Question',
          name: faq.question,
          acceptedAnswer: { '@type': 'Answer', text: faq.answer },
        })),
      });
    }

    const categorySsrHtml = `<section>
      <p><a href="/">Home</a> / <a href="/shop">Shop</a> / ${escapeHtml(category.name)}</p>
      <h1>${escapeHtml(category.name)}</h1>
      <p>${escapeHtml(cleanSeoText(category.seo_intro_copy || category.description, 450) || description)}</p>
      ${
        categoryItems.length > 0
          ? `<ul>${categoryItems
              .map((item) => {
                const eff = item.promo_price_paise !== null && item.promo_price_paise < item.price_paise ? item.promo_price_paise : item.price_paise;
                const snippet = cleanSeoText(item.short_description, 120);
                return `<li><a href="/shop/${escapeHtml(item.slug)}">${escapeHtml(item.name)}</a> — ₹${Math.round(eff / 100)}${snippet ? `: ${escapeHtml(snippet)}` : ''}</li>`;
              })
              .join('')}</ul>`
          : ''
      }
      ${
        categoryGuide
          ? `<h2>${escapeHtml(categoryGuide.sectionHeading)}</h2><ul>${categoryGuide.highlights
              .map((h) => `<li>${escapeHtml(h)}</li>`)
              .join('')}</ul><h3>Frequently Asked Questions</h3><dl>${categoryGuide.faqs
              .map((f) => `<dt>${escapeHtml(f.question)}</dt><dd>${escapeHtml(f.answer)}</dd>`)
              .join('')}</dl><p>Related Collections: ${categoryGuide.relatedCategories
              .map((rc) => `<a href="/categories/${escapeHtml(rc.slug)}">${escapeHtml(rc.label)}</a>`)
              .join(' · ')}</p>`
          : ''
      }
      <h2>Pan-India Shipping, COD &amp; Curated Gift Hubs</h2>
      <p>Every order on ${escapeHtml(BRAND_NAME)} carries GST-inclusive pricing, flat ₹${Math.round(env.flatShippingPaise / 100)} standard shipping below ₹${Math.round(env.freeShippingThresholdPaise / 100)} (free at ₹${Math.round(env.freeShippingThresholdPaise / 100)}+), Cash on Delivery on eligible orders strictly over ₹${Math.round(env.cod.minOrderPaise / 100)} (+₹${Math.round(env.cod.feePaise / 100)} fee), and 7-day returns on eligible unused items. Explore <a href="/gifts">All Gift Hubs</a>, <a href="/collections/himachali-caps-and-topis">Himachali Caps</a>, <a href="/collections/shawls-and-stoles">Shawls &amp; Stoles</a>, <a href="/collections/crochet-bouquets">Crochet Bouquets</a>, <a href="/offers">Active Coupons</a>, and <a href="/bulk-orders">Bulk Orders</a>.</p>
    </section>`;

    const leadCategoryProduct = !hasFilteredQuery
      ? listProducts(db, { category: category.slug, pageSize: 1, sort: 'relevance' }).items[0]
      : undefined;

    return {
      title,
      description,
      canonicalUrl,
      imageUrl,
      preloadImage: leadCategoryProduct?.imageUrl ?? undefined,
      ogType: 'website',
      noindex: realProductCount === 0 || hasFilteredQuery,
      ssrHtml: categorySsrHtml,
      jsonLd: {
        '@context': 'https://schema.org',
        '@graph': categoryGraph,
      },
    };
  }

  // 4. Shop Catalog: /shop
  if (normalizedPath === '/shop') {
    const canonicalUrl = `${origin}/shop`;
    const q = queryStr(queryParams, 'q');
    const pageNum = Number(queryStr(queryParams, 'page')) || 1;
    const hasSearchOrFilters = Boolean(
      q ||
        queryStr(queryParams, 'sort') ||
        queryStr(queryParams, 'region') ||
        queryStr(queryParams, 'craft') ||
        queryStr(queryParams, 'technique') ||
        queryStr(queryParams, 'gi') ||
        queryStr(queryParams, 'seller') ||
        queryStr(queryParams, 'minPrice') ||
        queryStr(queryParams, 'maxPrice') ||
        queryStr(queryParams, 'inStock') ||
        queryStr(queryParams, 'featured') ||
        pageNum > 1,
    );

    const shopItems = queryAll<{ name: string; slug: string; price_paise: number; promo_price_paise: number | null }>(
      db,
      `SELECT p.name, p.slug, p.price_paise, acp.promo_price_paise
         FROM products p
         JOIN seller_profiles s ON s.id = p.seller_id
         LEFT JOIN users u ON u.id = s.user_id
         LEFT JOIN active_campaign_prices acp ON acp.product_id = p.id
        WHERE p.status = 'approved'
          AND COALESCE(p.seo_noindex, 0) = 0
          AND s.status = 'approved'
          AND s.store_status = 'active'
          AND NOT ${DEMO_PRODUCT_SQL}
        ORDER BY p.is_featured DESC, p.updated_at DESC, p.rowid ASC
        LIMIT 120`,
    );

    const dynamicShopDescription =
      shopItems.length >= 20
        ? `Shop ${shopItems.length} approved items: handmade crochet gifts (₹145+), wool shawls (₹216+), Himachali caps, Kinnaur apples & Chamba walnuts. COD over ₹${Math.round(env.cod.minOrderPaise / 100)}.`
        : SHOP_SEO_DESCRIPTION;

    const shopSsrHtml = `<section>
      <h1>${escapeHtml(SHOP_SEO_COLLECTION_NAME)}</h1>
      <p>${escapeHtml(dynamicShopDescription)}</p>
      ${
        shopItems.length > 0
          ? `<ul>${shopItems
              .map((item) => {
                const eff = item.promo_price_paise !== null && item.promo_price_paise < item.price_paise ? item.promo_price_paise : item.price_paise;
                return `<li><a href="/shop/${escapeHtml(item.slug)}">${escapeHtml(item.name)}</a> — ₹${Math.round(eff / 100)}</li>`;
              })
              .join('')}</ul>`
          : ''
      }
    </section>`;

    const leadShopProduct = !hasSearchOrFilters
      ? listProducts(db, { pageSize: 1, sort: 'relevance' }).items[0]
      : undefined;

    return {
      title: q ? fitSeoTitle(`Search “${q}” | ${BRAND_NAME}`, 60, BRAND_NAME) : SHOP_SEO_TITLE,
      description: dynamicShopDescription,
      canonicalUrl,
      imageUrl: `${origin}/images/product-shawl.jpg`,
      preloadImage: leadShopProduct?.imageUrl ?? undefined,
      ogType: 'website',
      noindex: hasSearchOrFilters,
      ssrHtml: shopSsrHtml,
      jsonLd: {
        '@context': 'https://schema.org',
        '@graph': [
          {
            '@type': 'CollectionPage',
            name: SHOP_SEO_COLLECTION_NAME,
            url: canonicalUrl,
            description: dynamicShopDescription,
          },
          {
            '@type': 'ItemList',
            itemListElement: shopItems.map((item, idx) => ({
              '@type': 'ListItem',
              position: idx + 1,
              name: item.name,
              url: `${origin}/shop/${item.slug}`,
            })),
          },
          breadcrumbList(origin, [
            { name: 'Home', path: '' },
            { name: 'Shop', path: '/shop' },
          ]),
        ],
      },
    };
  }

  // 5. Seasonal Offers: /offers/:slug (exact /offers renders the Coupons & Offers Hub below)
  const offerMatch = normalizedPath.match(/^\/offers\/([^/]+)$/);
  if (offerMatch) {
    const requestedSlug = offerMatch[1] ? safeDecodeURIComponent(offerMatch[1]) : 'pahadi-festive-glow';
    const offerPageNum = Number(queryStr(queryParams, 'page')) || 1;
    const hasOfferFilter = Boolean(
      queryStr(queryParams, 'category') ||
        queryStr(queryParams, 'seller') ||
        queryStr(queryParams, 'sort') ||
        offerPageNum > 1,
    );
    let campaign = getCampaignBySlug(db, requestedSlug);
    if (
      !campaign &&
      ['seasonal', 'seasonal-collection', 'festive', 'festive-glow', 'pahadi-festive', 'pahadi-festive-glow'].includes(
        requestedSlug.toLowerCase(),
      )
    ) {
      campaign =
        getFeaturedCampaign(db) ??
        queryOne<CampaignRow>(db, "SELECT * FROM campaigns WHERE status = 'active' ORDER BY created_at DESC LIMIT 1");
    }

    if (!campaign && requestedSlug === 'pahadi-festive-glow') {
      const canonicalUrl = `${origin}/offers/pahadi-festive-glow`;
      const posterUrl = `${origin}/images/campaigns/dearhills-christmas-campaign-1672.webp`;
      const description =
        'A curated seasonal collection from Himachali makers: handwoven wool, Kangra tea, orchard walnuts, wildflower honey and Chamba embroidery.';
      return {
        title: 'Pahadi Festive Glow — Seasonal Mountain Collection | Dear Hills',
        description,
        canonicalUrl,
        imageUrl: posterUrl,
        ogType: 'website',
        noindex: true,
        jsonLd: {
          '@context': 'https://schema.org',
          '@graph': [
            {
              '@type': 'CollectionPage',
              name: 'Pahadi Festive Glow',
              url: canonicalUrl,
              description,
            },
            breadcrumbList(origin, [
              { name: 'Home', path: '' },
              { name: 'Pahadi Festive Glow', path: '/offers/pahadi-festive-glow' },
            ]),
          ],
        },
      };
    }

    if (!campaign || !isCampaignPageVisible(campaign)) {
      return {
        title: 'Offer not available · Dear Hills',
        description: 'This seasonal offer is not available.',
        canonicalUrl: `${origin}/offers/${encodeURIComponent(requestedSlug)}`,
        imageUrl: fallbackImage,
        noindex: true,
        statusCode: 404,
      };
    }

    const status = effectiveCampaignStatus(campaign);
    const canonicalUrl = `${origin}/offers/${campaign.slug}`;
    const description =
      cleanSeoText(campaign.description) ||
      `${campaign.name} — curated collection of authentic Himachali products from reviewed makers.`;
    const imageUrl = toAbsoluteUrl(
      origin,
      campaign.poster_url,
      `${origin}/images/campaigns/dearhills-christmas-campaign-1672.webp`,
    );

    return {
      title: `${campaign.name} — Seasonal Mountain Collection | Dear Hills`,
      description,
      canonicalUrl,
      imageUrl,
      ogType: 'website',
      noindex: status === 'expired' || hasOfferFilter || countRealCampaignProducts(db, campaign.id) === 0,
      jsonLd: {
        '@context': 'https://schema.org',
        '@graph': [
          {
            '@type': 'CollectionPage',
            name: campaign.name,
            url: canonicalUrl,
            description,
            image: imageUrl,
          },
          breadcrumbList(origin, [
            { name: 'Home', path: '' },
            { name: campaign.name, path: `/offers/${campaign.slug}` },
          ]),
        ],
      },
    };
  }

  // 6. Blog / Guide Post: /blog/:slug or /guides/:slug
  const blogMatch = normalizedPath.match(/^\/(?:blog|guides)\/([^/]+)$/);
  if (blogMatch) {
    const isGuideRoute = normalizedPath.startsWith('/guides/');
    const slug = safeDecodeURIComponent(blogMatch[1]);
    const post = isGuideRoute
      ? findJournalPostBySlug(slug)
      : (getBlogPostBySlug(db, slug) ?? findJournalPostBySlug(slug));
    if (!post) {
      return {
        title: `Story not found · ${BRAND_NAME}`,
        description: 'The requested Himalayan heritage guide could not be found.',
        canonicalUrl: `${origin}${isGuideRoute ? '/guides' : '/blog'}/${encodeURIComponent(slug)}`,
        imageUrl: fallbackImage,
        noindex: true,
        statusCode: 404,
      };
    }

    const useGuideCanonical = isGuideRoute && isGuidePost(post);
    const canonicalPrefix = useGuideCanonical ? 'guides' : 'blog';
    const canonicalUrl = `${origin}/${canonicalPrefix}/${post.slug}`;
    const imageUrl = toAbsoluteUrl(origin, post.coverImage, fallbackImage);
    const modifiedAt = ('updatedAt' in post && post.updatedAt ? post.updatedAt : post.publishedAt);
    const postNoindex = 'seoNoindex' in post ? Boolean(post.seoNoindex) : false;

    const graph: Array<Record<string, unknown>> = [
      {
        '@type': 'BlogPosting',
        headline: post.title,
        description: fitSeoDescription(post.metaDescription, 158),
        image: [imageUrl],
        datePublished: post.publishedAt,
        dateModified: modifiedAt,
        inLanguage: 'en-IN',
        keywords: post.tags.join(', '),
        speakable: {
          '@type': 'SpeakableSpecification',
          cssSelector: ['h1', 'article p:first-of-type'],
        },
        author: post.author.name.startsWith('Dear Hills')
          ? {
              '@type': 'Organization',
              name: post.author.name,
              url: origin,
            }
          : {
              '@type': 'Person',
              name: post.author.name,
              jobTitle: post.author.role,
            },
        publisher: {
          '@type': 'Organization',
          name: BRAND_NAME,
          logo: {
            '@type': 'ImageObject',
            url: `${origin}/favicon-192x192.png`,
            width: 192,
            height: 192,
          },
        },
        mainEntityOfPage: {
          '@type': 'WebPage',
          '@id': canonicalUrl,
        },
      },
      breadcrumbList(origin, [
        { name: 'Home', path: '' },
        { name: useGuideCanonical ? 'Himalayan Guides' : 'Mountain Journal', path: `/${canonicalPrefix}` },
        { name: post.title, path: `/${canonicalPrefix}/${post.slug}` },
      ]),
    ];

    if (post.faqs && post.faqs.length > 0) {
      graph.push({
        '@type': 'FAQPage',
        mainEntity: post.faqs.map((faq) => ({
          '@type': 'Question',
          name: faq.question,
          acceptedAnswer: {
            '@type': 'Answer',
            text: faq.answer,
          },
        })),
      });
    }

    const resolvedRelatedProducts =
      post.relatedProductSlugs.length > 0
        ? queryAll<{ name: string; slug: string; price_paise: number; promo_price_paise: number | null }>(
            db,
            `SELECT p.name, p.slug, p.price_paise, acp.promo_price_paise
               FROM products p
               JOIN seller_profiles s ON s.id = p.seller_id
               LEFT JOIN users u ON u.id = s.user_id
               LEFT JOIN active_campaign_prices acp ON acp.product_id = p.id
              WHERE p.slug IN (${post.relatedProductSlugs.map(() => '?').join(',')})
                AND p.status = 'approved'
                AND s.status = 'approved'
                AND s.store_status = 'active'
                AND NOT ${DEMO_PRODUCT_SQL}`,
            ...post.relatedProductSlugs,
          )
        : [];
    const activeRelatedCategories =
      post.relatedCategorySlugs.length > 0
        ? queryAll<{ name: string; slug: string }>(
            db,
            `SELECT c.name, c.slug
               FROM categories c
              WHERE c.slug IN (${post.relatedCategorySlugs.map(() => '?').join(',')})
                AND c.is_active = 1
                AND EXISTS (
                  SELECT 1 FROM products p
                  JOIN seller_profiles s ON s.id = p.seller_id
                  LEFT JOIN users u ON u.id = s.user_id
                  WHERE (p.category_id = c.id OR c.slug = 'gifting')
                    AND p.status = 'approved' AND s.status = 'approved' AND s.store_status = 'active'
                    AND NOT ${DEMO_PRODUCT_SQL}
                )`,
            ...post.relatedCategorySlugs,
          )
        : [];

    const blogSsrHtml = `<article>
      <p><a href="/">Home</a> / <a href="/${canonicalPrefix}">${useGuideCanonical ? 'Himalayan Guides' : 'Mountain Journal'}</a></p>
      <h1>${escapeHtml(post.title)}</h1>
      <p>By ${escapeHtml(post.author.name)} (${escapeHtml(post.author.role)}) · Published ${escapeHtml(post.publishedAt)}</p>
      <img src="${escapeHtml(imageUrl)}" alt="${escapeHtml(post.title)}" width="1200" height="675" loading="eager" fetchpriority="high" decoding="async" />
      <p>${escapeHtml(post.summary)}</p>
      <div>${formatStructuredTextToHtml(post.content, 4200)}</div>
      ${
        resolvedRelatedProducts.length > 0
          ? `<section><h2>Shop Featured Picks</h2><ul>${resolvedRelatedProducts
              .map((rp) => {
                const eff = rp.promo_price_paise !== null && rp.promo_price_paise < rp.price_paise ? rp.promo_price_paise : rp.price_paise;
                return `<li><a href="/shop/${escapeHtml(rp.slug)}">${escapeHtml(rp.name)}</a> — ₹${Math.round(eff / 100)}</li>`;
              })
              .join('')}</ul></section>`
          : ''
      }
      ${
        activeRelatedCategories.length > 0
          ? `<p>Related Categories: ${activeRelatedCategories
              .map((cat) => `<a href="/categories/${escapeHtml(cat.slug)}">${escapeHtml(cat.name)}</a>`)
              .join(' · ')}</p>`
          : ''
      }
      <section><h2>Shop Related Dear Hills Collections &amp; Offers</h2><p>Explore live in-stock <a href="/shop">Shawls, Caps, Orchard Boxes &amp; Handmade Crafts</a> · <a href="/gifts">Gift Hubs (Under ₹199–₹999)</a> · <a href="/collections/shawls-and-stoles">Shawls &amp; Stoles</a> · <a href="/collections/himachali-caps-and-topis">Himachali Caps</a> · <a href="/collections/crochet-bouquets">Crochet Bouquets</a> · <a href="/offers">Active Coupons (WELCOME10, VALENTINE15, HIMALAYA250)</a> · <a href="/bulk-orders">Bulk Return Gifts</a>. Free standard shipping at ₹${Math.round(env.freeShippingThresholdPaise / 100)}+ &amp; COD strictly over ₹${Math.round(env.cod.minOrderPaise / 100)}.</p></section>
      ${post.faqs && post.faqs.length > 0 ? `<section><h2>Frequently Asked Questions</h2><dl>${post.faqs.map((f) => `<dt>${escapeHtml(f.question)}</dt><dd>${escapeHtml(f.answer)}</dd>`).join('')}</dl></section>` : ''}
    </article>`;

    return {
      title: fitSeoTitle(post.metaTitle, 60, BRAND_NAME),
      description: fitSeoDescription(post.metaDescription, 158),
      canonicalUrl,
      imageUrl,
      ogType: 'article',
      noindex: postNoindex,
      ssrHtml: blogSsrHtml,
      jsonLd: {
        '@context': 'https://schema.org',
        '@graph': graph,
      },
    };
  }

  // 7. Blog / Guides Index: /blog, /journal, or /guides
  if (normalizedPath === '/blog' || normalizedPath === '/journal' || normalizedPath === '/guides') {
    const isGuides = normalizedPath === '/guides';
    const canonicalUrl = isGuides ? `${origin}/guides` : `${origin}/blog`;
    const indexTitle = isGuides
      ? `Himalayan Craft & Heritage Guides | ${BRAND_NAME}`
      : `Mountain Journal & Buying Guides | ${BRAND_NAME}`;
    const indexDesc = isGuides
      ? 'Comprehensive craft, origin and GI verification guides across Kullu, Kinnaur, Kangra, Chamba, Ladakh, Uttarakhand, Sikkim and Darjeeling.'
      : 'Buying guides for winter shawls, Kinnaur apples & Chamba walnuts, crochet flower bouquets, macrame bags & Himachali topis on Dear Hills.';
    const blogIndexEntries = isGuides
      ? HIMALAYAN_GUIDES.map((g) => ({ title: g.title, slug: g.slug, summary: g.summary, prefix: 'guides' }))
      : listBlogPosts(db)
          .filter((p) => !p.seoNoindex)
          .map((p) => ({
            title: p.title,
            slug: p.slug,
            summary: p.summary,
            prefix: HIMALAYAN_GUIDES.some((g) => g.slug === p.slug) ? 'guides' : 'blog',
          }));
    const blogIndexSsrHtml = `<section>
      <p><a href="/">Home</a> / ${escapeHtml(isGuides ? 'Himalayan Guides' : 'Mountain Journal')}</p>
      <h1>${escapeHtml(isGuides ? 'Himalayan Craft & Origin Buying Guides' : 'Dear Hills Mountain Journal & Buying Guides')}</h1>
      <p>${escapeHtml(indexDesc)}</p>
      <ul>${blogIndexEntries
        .map(
          (entry) =>
            `<li><a href="/${escapeHtml(entry.prefix)}/${escapeHtml(entry.slug)}">${escapeHtml(entry.title)}</a> — ${escapeHtml(cleanSeoText(entry.summary, 140))}</li>`,
        )
        .join('')}</ul>
      <p><a href="/shop">Explore the Dear Hills Storefront &rarr;</a> · <a href="/gifts">Browse All Gift Hubs &rarr;</a> · <a href="/${isGuides ? 'blog' : 'guides'}">${isGuides ? 'Read Mountain Journal &amp; Buying Guides' : 'Read 30 Himalayan Heritage Guides'} &rarr;</a> · <a href="/himalayan-handmade-products">Himalayan Regional Crafts Pillar &rarr;</a></p>
    </section>`;
    return {
      title: fitSeoTitle(indexTitle, 60, BRAND_NAME),
      description: fitSeoDescription(indexDesc, 158),
      canonicalUrl,
      imageUrl: fallbackImage,
      ogType: 'website',
      ssrHtml: blogIndexSsrHtml,
      jsonLd: {
        '@context': 'https://schema.org',
        '@graph': [
          {
            '@type': 'Blog',
            name: isGuides ? 'Dear Hills Himalayan Guides' : 'Dear Hills Mountain Journal',
            url: canonicalUrl,
            description: fitSeoDescription(indexDesc, 158),
            publisher: {
              '@type': 'Organization',
              name: BRAND_NAME,
              logo: {
                '@type': 'ImageObject',
                url: `${origin}/favicon-192x192.png`,
                width: 192,
                height: 192,
              },
            },
          },
          breadcrumbList(origin, [
            { name: 'Home', path: '' },
            { name: isGuides ? 'Himalayan Guides' : 'Mountain Journal', path: isGuides ? '/guides' : '/blog' },
          ]),
        ],
      },
    };
  }

  // 8. Maker Profile: /makers/:slug or /sellers/:slug
  const makerMatch = normalizedPath.match(/^\/(?:makers|sellers)\/([^/]+)$/);
  if (makerMatch) {
    const slug = safeDecodeURIComponent(makerMatch[1]);
    const seller = queryOne<{
      business_name: string;
      slug: string;
      tagline: string | null;
      story: string | null;
      region: string | null;
      village: string | null;
      craft_specialty: string | null;
      years_of_practice: number | null;
      seller_category: string | null;
      logo_url: string | null;
      cover_url: string | null;
      email: string | null;
    }>(
      db,
      `SELECT s.business_name, s.slug, s.tagline, s.story, s.region, s.village,
              s.craft_specialty, s.years_of_practice, s.seller_category, s.logo_url, s.cover_url, u.email
       FROM seller_profiles s
       LEFT JOIN users u ON u.id = s.user_id
       WHERE s.slug = ? AND s.status = 'approved' AND s.store_status = 'active'`,
      slug,
    );

    if (!seller) {
      return {
        title: fitSeoTitle(`Maker not available · ${BRAND_NAME}`, 60, BRAND_NAME),
        description: 'This maker storefront may not exist or may not be published yet.',
        canonicalUrl: `${origin}/makers/${encodeURIComponent(slug)}`,
        imageUrl: fallbackImage,
        noindex: true,
        statusCode: 404,
      };
    }

    const title = fitSeoTitle(`${seller.business_name} — Maker Store & Crafts | ${BRAND_NAME}`, 60, BRAND_NAME);
    const rawMakerDesc = cleanSeoText(seller.tagline) || cleanSeoText(seller.story) || '';
    const enrichedMakerDesc =
      rawMakerDesc.length >= 120
        ? rawMakerDesc
        : `${rawMakerDesc ? `${rawMakerDesc.replace(/[.]+$/, '')}. ` : ''}Shop reviewed crafts, winter wear & gifts from ${seller.business_name} in ${seller.region || 'Himachal Pradesh'} on ${BRAND_NAME}. COD & 7-day returns.`;
    const description = fitSeoDescription(enrichedMakerDesc, 158);
    const canonicalUrl = `${origin}/makers/${seller.slug}`;
    const imageUrl = toAbsoluteUrl(origin, seller.cover_url ?? seller.logo_url, fallbackImage);
    const isDemo = isDemoSellerInput({
      slug: seller.slug,
      name: seller.business_name,
      email: seller.email,
    });
    const makerProducts = queryAll<{ name: string; slug: string; price_paise: number; promo_price_paise: number | null }>(
      db,
      `SELECT p.name, p.slug, p.price_paise, acp.promo_price_paise
         FROM products p
         JOIN seller_profiles s ON s.id = p.seller_id
         LEFT JOIN users u ON u.id = s.user_id
         LEFT JOIN active_campaign_prices acp ON acp.product_id = p.id
        WHERE s.slug = ?
          AND p.status = 'approved'
          AND COALESCE(p.seo_noindex, 0) = 0
          AND NOT ${DEMO_PRODUCT_SQL}
        ORDER BY p.is_featured DESC, p.updated_at DESC
        LIMIT 100`,
      seller.slug,
    );
    const makerSsrHtml = `<article>
      <p><a href="/">Home</a> / <a href="/makers">Makers</a> / ${escapeHtml(seller.business_name)}</p>
      <h1>${escapeHtml(seller.business_name)} — ${escapeHtml(seller.region || 'Indian Himalayas')}</h1>
      ${seller.tagline ? `<p><strong>${escapeHtml(seller.tagline)}</strong></p>` : ''}
      ${seller.story ? `<p>${escapeHtml(cleanSeoText(seller.story, 500))}</p>` : `<p>${escapeHtml(description)}</p>`}
      ${
        makerProducts.length > 0
          ? `<section><h2>Approved Products by ${escapeHtml(seller.business_name)} (${makerProducts.length})</h2><ul>${makerProducts
              .map((mp) => {
                const eff = mp.promo_price_paise !== null && mp.promo_price_paise < mp.price_paise ? mp.promo_price_paise : mp.price_paise;
                return `<li><a href="/shop/${escapeHtml(mp.slug)}">${escapeHtml(mp.name)}</a> — ₹${Math.round(eff / 100)}</li>`;
              })
              .join('')}</ul></section>`
          : ''
      }
      <p><a href="/shop">Browse Full Catalogue &rarr;</a> · <a href="/sourcing">Dear Hills Sourcing Standard</a></p>
    </article>`;

    return {
      title,
      description,
      canonicalUrl,
      imageUrl,
      preloadImage: imageUrl,
      ogType: 'profile',
      noindex: isDemo,
      ssrHtml: makerSsrHtml,
      jsonLd: {
        '@context': 'https://schema.org',
        '@graph': [
          {
            '@type': 'Organization',
            name: seller.business_name,
            url: canonicalUrl,
            image: imageUrl,
            description,
            ...(seller.craft_specialty ? { knowsAbout: seller.craft_specialty } : {}),
            address: {
              '@type': 'PostalAddress',
              addressLocality: seller.village || seller.region || 'Indian Himalayas',
              addressRegion: seller.region || 'Indian Himalayas',
              addressCountry: 'IN',
            },
          },
          breadcrumbList(origin, [
            { name: 'Home', path: '' },
            { name: 'Makers', path: '/makers' },
            { name: seller.business_name, path: `/makers/${seller.slug}` },
          ]),
        ],
      },
    };
  }

  // 9. Makers List: /makers
  if (normalizedPath === '/makers') {
    const canonicalUrl = `${origin}/makers`;
    const makerPageNum = Number(queryStr(queryParams, 'page')) || 1;
    const hasMakerFilter = Boolean(
      queryStr(queryParams, 'q') ||
        queryStr(queryParams, 'category') ||
        queryStr(queryParams, 'region') ||
        queryStr(queryParams, 'verified') ||
        queryStr(queryParams, 'sort') ||
        makerPageNum > 1,
    );
    const publicMakers = listPublicMakers(db, { pageSize: 24 }).makers.filter(
      (m) => !isDemoSellerInput({ slug: m.slug, name: m.name }),
    );
    const makersSsrHtml = `<section>
      <p><a href="/">Home</a> / Himalayan Makers &amp; Workshops</p>
      <h1>Meet the Mountain Makers &amp; Verified Sellers of ${escapeHtml(BRAND_NAME)}</h1>
      <p>${escapeHtml(MAKERS_SEO_DESCRIPTION)}</p>
      ${
        publicMakers.length > 0
          ? `<ul>${publicMakers
              .map(
                (m) =>
                  `<li><a href="/makers/${escapeHtml(m.slug)}">${escapeHtml(m.name)}</a> (${escapeHtml(m.region || 'Himalayas')})${m.tagline ? ` — ${escapeHtml(cleanSeoText(m.tagline, 120))}` : ''}</li>`,
              )
              .join('')}</ul>`
          : `<p><a href="/shop">Explore curated Himalayan crafts &amp; orchard produce &rarr;</a></p>`
      }
      <h2>How Sellers Are Reviewed Before Listing</h2>
      <ul>
        <li>Identity, business address, and payout bank details are verified prior to storefront approval.</li>
        <li>Every product listing undergoes material, dimension, weight, and pricing review before going live.</li>
        <li>Origin badges appear only where regional documentation is reviewed; affiliated Indian studio products are disclosed plainly on each product page.</li>
      </ul>
      <h2>Primary Dispatch Origin &amp; Key Collections</h2>
      <p>Direct Himalayan orders are primarily dispatched from Jaisinghpur, District Kangra, Himachal Pradesh 176095, India. Browse <a href="/categories/crafts-and-handicrafts">Handmade Crochet &amp; Crafts</a>, <a href="/categories/shawls-and-weaves">Winter Shawls &amp; Stoles</a>, <a href="/categories/caps-and-headwear">Himachali Caps</a>, <a href="/categories/fruits-and-fresh-produce">Kinnaur Apples &amp; Kangra Oranges</a>, and <a href="/categories/dry-fruit-and-nuts">Chamba Kagzi Walnuts</a>.</p>
      <h2>Frequently Asked Questions for Shoppers &amp; Artisans</h2>
      <dl>
        <dt>How do I verify a seller before placing a bulk order?</dt>
        <dd>Email anshuar9065@gmail.com or message WhatsApp +91 9317932859 for live photos, origin details, dispatch location, and GST-inclusive invoice quotes prior to paying.</dd>
        <dt>Are all items on Dear Hills made in Himachal Pradesh?</dt>
        <dd>No. Orchard boxes and verified Himalayan listings carry explicit regional proof, while curated crochet flowers, plushies, and select woollens are honestly labelled as affiliated Indian partner products.</dd>
        <dt>Can independent Himalayan makers apply to sell online?</dt>
        <dd>Yes. We welcome weavers, farms, SHGs, and handmade studios across Himachal Pradesh and India. Read our <a href="/blog/himachali-handmade-products-online-kaise-beche">seller onboarding guide (Hinglish)</a> or start at <a href="/become-a-maker">Become a Maker</a>.</dd>
      </dl>
      <p>Are you an orchardist, weaver, or artisan? <a href="/become-a-maker">Apply to become a seller on Dear Hills</a> · <a href="/sourcing">Read our Sourcing Standard</a> · <a href="/policies/seller-terms">Seller Terms &amp; KYC</a>.</p>
    </section>`;
    return {
      title: MAKERS_SEO_TITLE,
      description: MAKERS_SEO_DESCRIPTION,
      canonicalUrl,
      imageUrl: fallbackImage,
      ogType: 'website',
      noindex: hasMakerFilter,
      ssrHtml: makersSsrHtml,
      jsonLd: {
        '@context': 'https://schema.org',
        '@graph': [
          {
            '@type': 'CollectionPage',
            name: 'Meet the Mountain Makers & Artisans of Himachal Pradesh',
            url: canonicalUrl,
            description: MAKERS_SEO_DESCRIPTION,
          },
          breadcrumbList(origin, [
            { name: 'Home', path: '' },
            { name: 'Makers', path: '/makers' },
          ]),
        ],
      },
    };
  }

  // 10. About / Our Story
  if (normalizedPath === '/about' || normalizedPath === '/our-story') {
    const canonicalUrl = `${origin}/about`;
    const aboutContent = getSiteContent(db).about;
    const description = fitSeoDescription(
      `${BRAND_NAME} connects Indian shoppers directly with reviewed Himalayan growers & handmade creators — clear origin labels, 7-day returns & COD.`,
      155,
    );
    const aboutSsrHtml = `<article>
      <p><a href="/">Home</a> / About ${escapeHtml(BRAND_NAME)}</p>
      <h1>${escapeHtml(aboutContent.title || `About ${BRAND_NAME}`)}</h1>
      <p>${escapeHtml(cleanSeoText(aboutContent.intro, 400) || description)}</p>
      ${aboutContent.sections
        .map((s) => `<section><h2>${escapeHtml(s.heading)}</h2><p>${escapeHtml(s.body)}</p></section>`)
        .join('')}
      <p><a href="/shop">Explore the Catalogue →</a> · <a href="/sourcing">How We Source</a> · <a href="/contact#legal">Dispatch &amp; Grievance Info</a></p>
    </article>`;
    return {
      title: fitSeoTitle(`Our Story — Himalayan Heritage Marketplace | ${BRAND_NAME}`, 60, BRAND_NAME),
      description,
      canonicalUrl,
      imageUrl: `${origin}/images/editorial-terrace.jpg`,
      ogType: 'article',
      ssrHtml: aboutSsrHtml,
      jsonLd: {
        '@context': 'https://schema.org',
        '@graph': [
          {
            '@type': 'AboutPage',
            name: `About ${BRAND_NAME}`,
            url: canonicalUrl,
            description,
          },
          breadcrumbList(origin, [
            { name: 'Home', path: '' },
            { name: 'About', path: '/about' },
          ]),
        ],
      },
    };
  }

  // 11. How We Source
  if (normalizedPath === '/sourcing') {
    const canonicalUrl = `${origin}/sourcing`;
    const sourcingContent = getSiteContent(db).sourcing;
    const description = fitSeoDescription(
      'See how Dear Hills checks seller KYC, materials, origin claims & product photos before listing — honest Himalayan & partner-sourced disclosures.',
      158,
    );
    const sourcingSsrHtml = `<article>
      <p><a href="/">Home</a> / How We Source</p>
      <h1>${escapeHtml(sourcingContent.title || 'How We Source')}</h1>
      <p>${escapeHtml(cleanSeoText(sourcingContent.intro, 400) || description)}</p>
      ${sourcingContent.sections
        .map((s) => `<section><h2>${escapeHtml(s.heading)}</h2><p>${escapeHtml(s.body)}</p></section>`)
        .join('')}
      <p><a href="/policies/authenticity">Read Authenticity &amp; Sourcing Policy →</a> · <a href="/gi-tagged">GI Verification Hub</a> · <a href="/shop">Shop All Products</a></p>
    </article>`;
    return {
      title: fitSeoTitle(`How We Source — Verified Himalayan Origin | ${BRAND_NAME}`, 60, BRAND_NAME),
      description,
      canonicalUrl,
      imageUrl: `${origin}/images/weaving.jpg`,
      ogType: 'article',
      ssrHtml: sourcingSsrHtml,
      jsonLd: {
        '@context': 'https://schema.org',
        '@graph': [
          {
            '@type': 'WebPage',
            name: 'How We Source',
            url: canonicalUrl,
            description,
          },
          breadcrumbList(origin, [
            { name: 'Home', path: '' },
            { name: 'How we source', path: '/sourcing' },
          ]),
        ],
      },
    };
  }

  // 12. FAQ Page with FAQPage Structured Data
  if (normalizedPath === '/faq') {
    const canonicalUrl = `${origin}/faq`;
    const faqContent = getSiteContent(db).faq;
    const faqItems = faqContent.items;
    const description = fitSeoDescription(
      `Answers about India-wide shipping, 7-day returns, origin checks, GI verification, and authentic Himalayan crafts on ${BRAND_NAME}.`,
      158,
    );
    const faqSsrHtml = `<article>
      <p><a href="/">Home</a> / Frequently Asked Questions</p>
      <h1>${escapeHtml(faqContent.title || 'Questions, answered plainly')}</h1>
      <p>${escapeHtml(cleanSeoText(faqContent.intro, 300) || description)}</p>
      <dl>
        ${faqItems.map((item) => `<dt><h2>${escapeHtml(item.question)}</h2></dt><dd><p>${escapeHtml(item.answer)}</p></dd>`).join('')}
      </dl>
      <p>Still have a question? <a href="/contact">Contact our Kangra support desk →</a> · <a href="/policies/shipping">Shipping Policy</a> · <a href="/policies/returns">Returns &amp; Refunds</a></p>
    </article>`;

    return {
      title: fitSeoTitle(`FAQ — Shipping, Returns & Authenticity | ${BRAND_NAME}`, 60, BRAND_NAME),
      description,
      canonicalUrl,
      imageUrl: fallbackImage,
      ogType: 'website',
      ssrHtml: faqSsrHtml,
      jsonLd: {
        '@context': 'https://schema.org',
        '@graph': [
          {
            '@type': 'FAQPage',
            mainEntity: faqItems.map((item) => ({
              '@type': 'Question',
              name: item.question,
              acceptedAnswer: {
                '@type': 'Answer',
                text: item.answer,
              },
            })),
          },
          breadcrumbList(origin, [
            { name: 'Home', path: '' },
            { name: 'FAQ', path: '/faq' },
          ]),
        ],
      },
    };
  }

  // 12b. Gifts Master Hub: /gifts
  if (normalizedPath === '/gifts') {
    const canonicalUrl = `${origin}/gifts`;
    const allReal = listProducts(db, { excludeDemo: true, pageSize: 200, sort: 'popular' }).items.filter(
      (p) => !p.isDemo && p.stock > 0,
    );
    const activeHubs = INTENT_HUBS.filter((h) => matchProductsForHub(h, allReal).length >= 3);
    const giftsSsrHtml = `<article>
      <p><a href="/">Home</a> / Gifts</p>
      <h1>${escapeHtml(GIFTS_INDEX_META.h1)}</h1>
      <p>${escapeHtml(GIFTS_INDEX_META.intro)}</p>
      <h2>Browse Gifts by Budget, Occasion, Recipient &amp; Collection</h2>
      <ul>${activeHubs.map((h) => `<li><a href="${escapeHtml(h.path)}">${escapeHtml(h.h1)}</a> (${escapeHtml(h.groupLabel)})</li>`).join('')}</ul>
      <h2>Extra Savings &amp; Bulk Gifting</h2>
      <p>Use <strong>WELCOME10</strong> (10% off ₹299+), <strong>VALENTINE15</strong> (15% off ₹599+), or <strong>HIMALAYA250</strong> (₹250 off ₹1,199+). Cash on Delivery unlocks on eligible orders over ₹${Math.round(env.cod.minOrderPaise / 100)}. See <a href="/offers">all active offers</a> or request custom wedding/corporate quotes at <a href="/bulk-orders">Bulk Orders</a>.</p>
      <h2>Frequently Asked Questions</h2>
      ${GIFTS_INDEX_META.faqs.map((f) => `<h3>${escapeHtml(f.question)}</h3><p>${escapeHtml(f.answer)}</p>`).join('')}
    </article>`;
    return {
      title: fitSeoTitle(GIFTS_INDEX_META.title, 60, BRAND_NAME),
      description: fitSeoDescription(GIFTS_INDEX_META.description, 158),
      canonicalUrl,
      imageUrl: `${origin}/images/handmade/handmade-pink-rose-pearl-net-bouquet-1.jpg`,
      ogType: 'website',
      ssrHtml: giftsSsrHtml,
      jsonLd: {
        '@context': 'https://schema.org',
        '@graph': [
          {
            '@type': 'CollectionPage',
            name: GIFTS_INDEX_META.h1,
            url: canonicalUrl,
            description: GIFTS_INDEX_META.description,
          },
          {
            '@type': 'ItemList',
            name: 'Dear Hills Gift Hubs & Collections',
            itemListElement: activeHubs.map((h, i) => ({
              '@type': 'ListItem',
              position: i + 1,
              name: h.label,
              url: `${origin}${h.path}`,
            })),
          },
          {
            '@type': 'FAQPage',
            mainEntity: GIFTS_INDEX_META.faqs.map((f) => ({
              '@type': 'Question',
              name: f.question,
              acceptedAnswer: { '@type': 'Answer', text: f.answer },
            })),
          },
          breadcrumbList(origin, [
            { name: 'Home', path: '' },
            { name: 'Gifts', path: '/gifts' },
          ]),
        ],
      },
    };
  }

  // 12c. Active Offers & Coupons Hub: /offers
  if (normalizedPath === '/offers') {
    const canonicalUrl = `${origin}/offers`;
    const now = new Date().toISOString();
    const liveCoupons = queryAll<{
      code: string;
      description: string | null;
      type: 'percent' | 'fixed';
      value: number;
      min_order_paise: number;
    }>(
      db,
      `SELECT code, description, type, value, min_order_paise
         FROM coupons
        WHERE is_active = 1
          AND (starts_at IS NULL OR starts_at <= ?)
          AND (ends_at IS NULL OR ends_at >= ?)
        ORDER BY min_order_paise ASC`,
      now,
      now,
    );
    const offersSsrHtml = `<article>
      <p><a href="/">Home</a> / Offers &amp; Coupons</p>
      <h1>${escapeHtml(OFFERS_HUB_META.h1)}</h1>
      <p>${escapeHtml(OFFERS_HUB_META.intro)}</p>
      <h2>Active Coupon Codes</h2>
      <ul>
        ${
          liveCoupons.length > 0
            ? liveCoupons
                .map(
                  (c) =>
                    `<li><strong>${escapeHtml(c.code)}</strong> — ${c.type === 'percent' ? `${c.value}% off` : `₹${Math.round(c.value / 100)} off`} on orders ₹${Math.round(c.min_order_paise / 100)}+${c.description ? ` (${escapeHtml(c.description)})` : ''}</li>`,
                )
                .join('')
            : '<li>Check checkout for active seasonal discounts.</li>'
        }
      </ul>
      <h2>Shipping &amp; Cash on Delivery Perks</h2>
      <ul>
        <li>Free standard courier shipping on orders ₹${Math.round(env.freeShippingThresholdPaise / 100)}+ (flat ₹${Math.round(env.flatShippingPaise / 100)} below).</li>
        <li>Cash on Delivery (COD) available on eligible orders strictly over ₹${Math.round(env.cod.minOrderPaise / 100)} (+₹${Math.round(env.cod.feePaise / 100)} handling fee).</li>
        <li>Fast guest checkout with Razorpay UPI, cards &amp; netbanking — zero password needed.</li>
      </ul>
      <h2>Shop Popular Deal Collections</h2>
      <ul>
        <li><a href="/gifts/under-199">Gifts Under ₹199</a></li>
        <li><a href="/gifts/under-299">Gifts Under ₹299</a></li>
        <li><a href="/gifts/under-499">Gifts Under ₹499</a></li>
        <li><a href="/gifts/valentines">Valentine’s Day Crochet Gifts (15% Off ₹599+)</a></li>
        <li><a href="/bulk-orders">Bulk, Wedding &amp; Corporate Orders</a></li>
      </ul>
      <h2>Frequently Asked Questions</h2>
      ${OFFERS_HUB_META.faqs.map((f) => `<h3>${escapeHtml(f.question)}</h3><p>${escapeHtml(f.answer)}</p>`).join('')}
    </article>`;
    return {
      title: fitSeoTitle(OFFERS_HUB_META.title, 60, BRAND_NAME),
      description: fitSeoDescription(OFFERS_HUB_META.description, 158),
      canonicalUrl,
      imageUrl: fallbackImage,
      ogType: 'website',
      ssrHtml: offersSsrHtml,
      jsonLd: {
        '@context': 'https://schema.org',
        '@graph': [
          {
            '@type': 'CollectionPage',
            name: OFFERS_HUB_META.h1,
            url: canonicalUrl,
            description: OFFERS_HUB_META.description,
          },
          {
            '@type': 'FAQPage',
            mainEntity: OFFERS_HUB_META.faqs.map((f) => ({
              '@type': 'Question',
              name: f.question,
              acceptedAnswer: { '@type': 'Answer', text: f.answer },
            })),
          },
          breadcrumbList(origin, [
            { name: 'Home', path: '' },
            { name: 'Offers & Coupons', path: '/offers' },
          ]),
        ],
      },
    };
  }

  // 12d. Bulk, Wedding Return Gifts & Corporate Hampers: /bulk-orders & /custom-order
  if (normalizedPath === '/bulk-orders' || normalizedPath === '/custom-order') {
    const canonicalUrl = `${origin}/bulk-orders`;
    const returnItems = listProducts(db, { excludeDemo: true, pageSize: 100, sort: 'price_asc' }).items.filter(
      (p) => !p.isDemo && p.stock > 0 && p.pricePaise <= 30000,
    ).slice(0, 12);
    const bulkSsrHtml = `<article>
      <p><a href="/">Home</a> / Bulk Orders &amp; Wedding Return Gifts</p>
      <h1>${escapeHtml(BULK_ORDERS_META.h1)}</h1>
      <p>${escapeHtml(BULK_ORDERS_META.intro)}</p>
      <h2>How to Get a Custom Bulk Quote</h2>
      <ol>
        <li>Shortlist your favourite favors, bouquets, potli bags, shawls, or walnut boxes (10+ pieces or ₹3,000+ mixed hamper).</li>
        <li>WhatsApp <a href="https://wa.me/919317932859">+91 9317932859</a> or email <a href="mailto:anshuar9065@gmail.com">anshuar9065@gmail.com</a> with product name(s), quantity, and delivery PIN code.</li>
        <li>Receive real photos, stock availability, lead time, honest sourcing note, and GST-inclusive quote before paying.</li>
      </ol>
      <h2>Primary Dispatch &amp; Verification</h2>
      <p>Support &amp; primary Himalayan dispatch hub: <strong>Jaisinghpur, District Kangra, Himachal Pradesh 176095, India</strong>. Review full policies at <a href="/contact#legal">Contact &amp; Legal Info</a>.</p>
      <h2>Popular Under-₹300 Return-Gift Picks</h2>
      <ul>${returnItems.map((p) => `<li><a href="/shop/${escapeHtml(p.slug)}">${escapeHtml(p.name)}</a> — ₹${Math.round(p.pricePaise / 100).toLocaleString('en-IN')}</li>`).join('')}</ul>
      <h2>Frequently Asked Questions</h2>
      ${BULK_ORDERS_META.faqs.map((f) => `<h3>${escapeHtml(f.question)}</h3><p>${escapeHtml(f.answer)}</p>`).join('')}
    </article>`;
    return {
      title: fitSeoTitle(BULK_ORDERS_META.title, 60, BRAND_NAME),
      description: fitSeoDescription(BULK_ORDERS_META.description, 158),
      canonicalUrl,
      imageUrl: `${origin}/images/handmade/crochet-potli-pink-brown-flower.jpg`,
      ogType: 'website',
      ssrHtml: bulkSsrHtml,
      jsonLd: {
        '@context': 'https://schema.org',
        '@graph': [
          {
            '@type': 'WebPage',
            name: BULK_ORDERS_META.h1,
            url: canonicalUrl,
            description: BULK_ORDERS_META.description,
          },
          {
            '@type': 'FAQPage',
            mainEntity: BULK_ORDERS_META.faqs.map((f) => ({
              '@type': 'Question',
              name: f.question,
              acceptedAnswer: { '@type': 'Answer', text: f.answer },
            })),
          },
          breadcrumbList(origin, [
            { name: 'Home', path: '' },
            { name: 'Bulk Orders', path: '/bulk-orders' },
          ]),
        ],
      },
    };
  }

  // 12e. Programmatic Intent Hubs (/gifts/:slug, /gifts/for/:slug, /collections/:slug, /himachali-gifts/:city)
  const intentHub = findIntentHubByPath(normalizedPath);
  if (intentHub) {
    const canonicalUrl = `${origin}${intentHub.path}`;
    const allReal = listProducts(db, { excludeDemo: true, pageSize: 200, sort: 'popular' }).items.filter(
      (p) => !p.isDemo && p.stock > 0,
    );
    const matched = matchProductsForHub(intentHub, allReal);
    const topProducts = matched.slice(0, 16);
    const parentCrumb =
      intentHub.kind === 'gifts' || intentHub.kind === 'gifts-for'
        ? { name: 'Gifts', path: '/gifts' }
        : intentHub.kind === 'collections'
          ? { name: 'Shop', path: '/shop' }
          : { name: 'Himalayan Products', path: '/himalayan-handmade-products' };
    const siblingLinks = intentHub.relatedHubPaths
      .map((p) => INTENT_HUBS.find((h) => h.path === p))
      .filter((h): h is NonNullable<typeof h> => Boolean(h));
    const blogLinks = intentHub.relatedBlogSlugs
      .map((slug) => getBlogPostBySlug(db, slug))
      .filter((b): b is NonNullable<typeof b> => Boolean(b));

    const hubSsrHtml = `<article>
      <p><a href="/">Home</a> / <a href="${escapeHtml(parentCrumb.path)}">${escapeHtml(parentCrumb.name)}</a> / ${escapeHtml(intentHub.label)}</p>
      <h1>${escapeHtml(intentHub.h1)}</h1>
      <img src="${escapeHtml(toAbsoluteUrl(origin, intentHub.heroImage))}" alt="${escapeHtml(intentHub.heroAlt)}" width="800" height="800" loading="eager" fetchpriority="high" decoding="async" />
      <p>${escapeHtml(intentHub.intro)}</p>
      <h2>Featured Picks (${matched.length} in stock)</h2>
      <ul>${topProducts.map((p) => `<li><a href="/shop/${escapeHtml(p.slug)}">${p.imageUrl ? `<img src="${escapeHtml(toAbsoluteUrl(origin, p.imageUrl))}" alt="${escapeHtml(p.name)}" width="240" height="240" loading="lazy" decoding="async" /> ` : ''}${escapeHtml(p.name)}</a> — ₹${Math.round(p.pricePaise / 100).toLocaleString('en-IN')}</li>`).join('')}</ul>
      ${intentHub.buyingGuide.map((sec) => `<h2>${escapeHtml(sec.heading)}</h2><p>${escapeHtml(sec.body)}</p>`).join('')}
      <h2>Frequently Asked Questions</h2>
      ${intentHub.faqs.map((f) => `<h3>${escapeHtml(f.question)}</h3><p>${escapeHtml(f.answer)}</p>`).join('')}
      ${siblingLinks.length > 0 ? `<h2>Explore Related Hubs</h2><ul>${siblingLinks.map((h) => `<li><a href="${escapeHtml(h.path)}">${escapeHtml(h.label)}</a></li>`).join('')}</ul>` : ''}
      ${blogLinks.length > 0 ? `<h2>Buying Guides</h2><ul>${blogLinks.map((b) => `<li><a href="/blog/${escapeHtml(b.slug)}">${escapeHtml(b.title)}</a></li>`).join('')}</ul>` : ''}
      <p>Questions? WhatsApp <a href="https://wa.me/919317932859">+91 9317932859</a> · <a href="/offers">View Coupons (WELCOME10, VALENTINE15)</a> · <a href="/bulk-orders">Bulk Quotes</a>.</p>
    </article>`;

    return {
      title: fitSeoTitle(intentHub.seoTitle, 60, BRAND_NAME),
      description: fitSeoDescription(intentHub.metaDescription, 158),
      canonicalUrl,
      imageUrl: toAbsoluteUrl(origin, intentHub.heroImage),
      ogType: 'website',
      noindex: matched.length < 3 || Boolean(intentHub.cityMeta),
      ssrHtml: hubSsrHtml,
      jsonLd: {
        '@context': 'https://schema.org',
        '@graph': [
          {
            '@type': 'CollectionPage',
            name: intentHub.h1,
            url: canonicalUrl,
            description: fitSeoDescription(intentHub.metaDescription, 158),
            image: toAbsoluteUrl(origin, intentHub.heroImage),
          },
          {
            '@type': 'ItemList',
            name: intentHub.h1,
            numberOfItems: topProducts.length,
            itemListElement: topProducts.slice(0, 12).map((p, idx) => ({
              '@type': 'ListItem',
              position: idx + 1,
              url: `${origin}/shop/${p.slug}`,
              name: p.name,
            })),
          },
          {
            '@type': 'FAQPage',
            mainEntity: intentHub.faqs.map((f) => ({
              '@type': 'Question',
              name: f.question,
              acceptedAnswer: { '@type': 'Answer', text: f.answer },
            })),
          },
          breadcrumbList(origin, [
            { name: 'Home', path: '' },
            parentCrumb,
            { name: intentHub.label, path: intentHub.path },
          ]),
        ],
      },
    };
  }

  // 13. Contact Page (Explicitly scoped to Dear Hills India orders, bulk inquiries & legal/grievance trust)
  if (normalizedPath === '/contact') {
    const canonicalUrl = `${origin}/contact`;
    const description =
      'Contact Dear Hills for order tracking, 7-day returns, bulk inquiries & maker support. Dispatched from Jaisinghpur, Kangra, Himachal Pradesh, India.';
    const contactSsrHtml = `<article>
      <p><a href="/">Home</a> / Contact ${escapeHtml(BRAND_NAME)}</p>
      <h1>Contact Dear Hills — Orders, Bulk Inquiries &amp; Support</h1>
      <p>${escapeHtml(description)}</p>
      <h2>Dispatch Address &amp; Grievance Redressal</h2>
      <ul>
        <li><strong>Platform:</strong> Dear Hills (<a href="/">www.dearhills.in</a>)</li>
        <li><strong>Primary Seller &amp; Dispatch Location:</strong> Jaisinghpur, District Kangra, Himachal Pradesh 176095, India</li>
        <li><strong>Phone &amp; WhatsApp Support:</strong> <a href="https://wa.me/919317932859">+91 9317932859</a></li>
        <li><strong>Support &amp; Bulk Order Email:</strong> <a href="mailto:anshuar9065@gmail.com">anshuar9065@gmail.com</a></li>
        <li><strong>Grievance Officer (Consumer Protection E-Commerce Rules, 2020):</strong> Founder &amp; Grievance Desk, Dear Hills — complaints acknowledged within 48 hours and resolved within 30 days of receipt.</li>
        <li><strong>Payments &amp; Buyer Protection:</strong> Razorpay-verified UPI, cards &amp; net-banking (zero card/UPI PIN storage), COD on eligible orders over ₹${Math.round(env.cod.minOrderPaise / 100)}, and 7-day returns on eligible unused items.</li>
      </ul>
      <h2>Bulk Order &amp; Verification Inquiries</h2>
      <p>For wedding favors, festive gift hampers, corporate orders, or wholesale quantities, email <a href="mailto:anshuar9065@gmail.com">anshuar9065@gmail.com</a> with the product name(s), approximate quantity, and delivery city/PIN code. We share exact dispatch details, bulk pricing, photos, and shipping timelines before you place any order.</p>
      <h2>Support Channels &amp; SLA Overview</h2>
      <table>
        <thead><tr><th>Inquiry Type</th><th>Channel</th><th>Typical Response</th></tr></thead>
        <tbody>
          <tr><td>Order tracking, returns &amp; exchanges</td><td>Contact form / WhatsApp +91 9317932859</td><td>Same business day</td></tr>
          <tr><td>Bulk, wedding &amp; corporate return quotes</td><td>Email anshuar9065@gmail.com or <a href="/bulk-orders">Bulk Orders</a></td><td>Within 24 hours</td></tr>
          <tr><td>Grievance Officer (E-Commerce Rules, 2020)</td><td>Founder &amp; Grievance Desk, Dear Hills</td><td>Ack 48 hrs · Resolve 30 days</td></tr>
          <tr><td>Seller onboarding &amp; KYC help</td><td><a href="/become-a-maker">Become a Maker</a> / anshuar9065@gmail.com</td><td>Within 24–48 hours</td></tr>
        </tbody>
      </table>
      <h2>Order Help &amp; Legal Policies</h2>
      <ul>
        <li><a href="/policies/shipping">India Shipping, Dispatch &amp; COD Policy</a></li>
        <li><a href="/policies/returns">7-Day Returns, Refunds &amp; Cancellations Policy</a></li>
        <li><a href="/policies/authenticity">Authenticity &amp; Sourcing Disclosures</a></li>
        <li><a href="/policies/privacy">Privacy Policy &amp; DPDPA 2023 Data Rights</a></li>
        <li><a href="/policies/terms">Terms of Service &amp; Buyer Rights</a></li>
        <li><a href="/become-a-maker">Apply as a Himalayan Maker or Regional Seller</a></li>
      </ul>
    </article>`;
    return {
      title: 'Contact & Bulk Order Helpdesk — Kangra | Dear Hills',
      description,
      canonicalUrl,
      imageUrl: fallbackImage,
      ogType: 'website',
      ssrHtml: contactSsrHtml,
      jsonLd: {
        '@context': 'https://schema.org',
        '@graph': [
          {
            '@type': 'ContactPage',
            name: 'Contact Dear Hills — Helpdesk & Bulk Orders',
            url: canonicalUrl,
            description,
          },
          breadcrumbList(origin, [
            { name: 'Home', path: '' },
            { name: 'Contact', path: '/contact' },
          ]),
        ],
      },
    };
  }

  // 14. Become a Maker / Sell landing page
  if (normalizedPath === '/become-a-maker' || normalizedPath === '/sell') {
    const canonicalUrl = `${origin}/become-a-maker`;
    const becomeMakerSsrHtml = `<article>
      <p><a href="/">Home</a> / Become a Maker</p>
      <h1>Sell Himachali &amp; Handmade Goods Across India on ${escapeHtml(BRAND_NAME)}</h1>
      <p>${escapeHtml(BECOME_MAKER_SEO_DESCRIPTION)}</p>
      <h2>Who Can Apply</h2>
      <ul>
        <li>Himalayan weavers, woolloom collectives, and traditional craft workshops (shawls, stoles, caps, woodwork).</li>
        <li>Mountain orchardists and small farms offering Kinnaur apples, Kangra citrus, Chamba walnuts, honey, and teas.</li>
        <li>Independent Indian handmade creators crafting crochet decor, gifting boxes, and macrame accessories.</li>
      </ul>
      <h2>How Seller Onboarding Works</h2>
      <ol>
        <li>Create your maker account and share your workshop or orchard origin story.</li>
        <li>Complete payout bank details and verification documents so customer trust stays protected.</li>
        <li>Publish approved listings with clear materials, origin classification, and pan-India dispatch.</li>
      </ol>
      <h2>Transparent Fees, Settlements &amp; Compliance</h2>
      <ul>
        <li><strong>Platform fee:</strong> Default 12% of product value after discounts (excluding shipping and taxes), snapshotted transparently on every order.</li>
        <li><strong>Payout schedule:</strong> Delivered order earnings become eligible for settlement after the 7-day return window and are paid via bank/UPI with a recorded reference.</li>
        <li><strong>Compliance &amp; honesty:</strong> Food sellers must hold registrations legally required for their scale of operation, and sellers must back origin, GI, or organic claims with verifiable documentation.</li>
        <li><strong>Seller support:</strong> Write to <a href="mailto:anshuar9065@gmail.com">anshuar9065@gmail.com</a> for onboarding help from our Jaisinghpur, Kangra team.</li>
      </ul>
      <p><a href="/seller/onboarding">Start Seller Application &rarr;</a> · <a href="/policies/seller-terms">Read Seller Terms</a> · <a href="/makers">Explore Verified Makers</a> · <a href="/blog/himachali-handmade-products-online-kaise-beche">Seller Guide (Hinglish)</a></p>
      <h2>Seller FAQs</h2>
      <dl>
        <dt>Is there a monthly listing fee to join Dear Hills?</dt>
        <dd>No monthly listing fee. A default 12% platform fee applies only when an order is completed (excluding shipping and taxes).</dd>
        <dt>How are shipping and Cash on Delivery handled?</dt>
        <dd>Approved sellers ship via courier or configured local delivery across India. Eligible orders over ₹${Math.round(env.cod.minOrderPaise / 100)} support Cash on Delivery automatically.</dd>
      </dl>
    </article>`;
    return {
      title: BECOME_MAKER_SEO_TITLE,
      description: BECOME_MAKER_SEO_DESCRIPTION,
      canonicalUrl,
      imageUrl: fallbackImage,
      ogType: 'website',
      ssrHtml: becomeMakerSsrHtml,
      jsonLd: {
        '@context': 'https://schema.org',
        '@graph': [
          {
            '@type': 'WebPage',
            name: 'Become a Maker on Dear Hills',
            url: canonicalUrl,
            description: BECOME_MAKER_SEO_DESCRIPTION,
          },
          breadcrumbList(origin, [
            { name: 'Home', path: '' },
            { name: 'Become a Maker', path: '/become-a-maker' },
          ]),
        ],
      },
    };
  }

  // 15. Policy Pages: /policies/:key
  const policyMatch = normalizedPath.match(/^\/policies\/([^/]+)$/);
  if (policyMatch) {
    const key = safeDecodeURIComponent(policyMatch[1]);
    if (!(POLICY_KEYS as readonly string[]).includes(key)) {
      return {
        title: 'Policy not found · Dear Hills',
        description: 'Shipping, returns, privacy and marketplace policy documents for Dear Hills.',
        canonicalUrl: `${origin}/policies`,
        imageUrl: fallbackImage,
        noindex: true,
        statusCode: 404,
      };
    }
    const policy = getPolicy(db, key);
    const canonicalUrl = `${origin}/policies/${key}`;
    const policySsrHtml = `<article>
      <h1>${escapeHtml(policy.title)}</h1>
      <p>${escapeHtml(cleanSeoText(policy.summary))}</p>
      <p><small>Last updated: ${escapeHtml(policy.lastUpdated)}</small></p>
      ${policy.sections
        .map(
          (sec) =>
            `<section><h2>${escapeHtml(sec.heading)}</h2><p>${escapeHtml(sec.body)}</p></section>`,
        )
        .join('')}
      ${
        key === 'cookies'
          ? `<section><h2>Summary of Essential Cookies Used on Dear Hills</h2><table><thead><tr><th>Cookie / Storage</th><th>Purpose</th><th>Duration</th></tr></thead><tbody><tr><td><code>pr_session</code></td><td>Signed-in account authentication (HttpOnly, Secure)</td><td>Session / 30 days</td></tr><tr><td><code>pr_cart</code></td><td>Keeps guest and customer shopping cart items intact</td><td>30 days</td></tr><tr><td>CSRF &amp; Preferences</td><td>Protects checkout forms and stores UI/theme choices</td><td>Session</td></tr></tbody></table><p>We do not sell personal browsing profiles to third-party ad brokers. Most modern browsers let you clear or restrict stored site cookies anytime via privacy settings; disabling essential session or cart cookies will prevent login and guest checkout from keeping items saved across steps. Manage account privacy rights anytime under our <a href="/policies/privacy">Privacy Policy</a> or reach <a href="mailto:anshuar9065@gmail.com">anshuar9065@gmail.com</a>.</p></section>`
          : ''
      }
      <p>All Policies: <a href="/policies/shipping">Shipping</a> · <a href="/policies/returns">Returns</a> · <a href="/policies/privacy">Privacy</a> · <a href="/policies/terms">Terms</a> · <a href="/policies/authenticity">Authenticity</a> · <a href="/policies/seller-terms">Seller Terms</a> · <a href="/policies/cookies">Cookies</a></p>
    </article>`;
    return {
      title: fitSeoTitle(`${policy.title} | Dear Hills`, 60, BRAND_NAME),
      description: fitSeoDescription(cleanSeoText(policy.summary) || 'Shipping, returns, privacy and marketplace policy documents for Dear Hills.', 158),
      canonicalUrl,
      imageUrl: fallbackImage,
      ogType: 'article',
      ssrHtml: policySsrHtml,
      jsonLd: {
        '@context': 'https://schema.org',
        '@graph': [
          {
            '@type': 'WebPage',
            name: policy.title,
            url: canonicalUrl,
            description: cleanSeoText(policy.summary),
          },
          breadcrumbList(origin, [
            { name: 'Home', path: '' },
            { name: policy.title, path: `/policies/${key}` },
          ]),
        ],
      },
    };
  }

  // 16. Image Credits (utility attribution page: keep accessible, exclude from search index)
  if (normalizedPath === '/credits') {
    const canonicalUrl = `${origin}/credits`;
    const description = 'Photography attribution and licences for images used on Dear Hills.';
    return {
      title: 'Image Credits & Attribution | Dear Hills',
      description,
      canonicalUrl,
      imageUrl: fallbackImage,
      ogType: 'website',
      noindex: true,
      jsonLd: {
        '@context': 'https://schema.org',
        '@graph': [
          {
            '@type': 'WebPage',
            name: 'Image Credits & Attribution',
            url: canonicalUrl,
            description,
          },
          breadcrumbList(origin, [
            { name: 'Home', path: '' },
            { name: 'Image credits', path: '/credits' },
          ]),
        ],
      },
    };
  }

  // 17. Homepage
  if (normalizedPath === '/') {
    const canonicalUrl = `${origin}/`;
    const organization: Record<string, unknown> = {
      '@type': 'Organization',
      '@id': `${origin}/#organization`,
      name: BRAND_NAME,
      legalName: 'DEAR HILLS',
      alternateName: [...BRAND_ALTERNATE_NAMES],
      url: origin,
      logo: {
        '@type': 'ImageObject',
        url: `${origin}/favicon-192x192.png`,
        width: 192,
        height: 192,
      },
      description: DEFAULT_DESCRIPTION,
      foundingLocation: {
        '@type': 'Place',
        name: 'Himachal Pradesh, India',
      },
      areaServed: {
        '@type': 'Country',
        name: 'India',
      },
      knowsAbout: [
        'Himachali Handloom Shawls',
        'Kullu & Kinnauri Woolens',
        'Handmade Crochet Flower Bouquets',
        'Traditional Himachali Topis',
        'Kinnaur Apples',
        'Chamba Kagzi Walnuts',
        'Indian Artisan Gifting',
      ],
      publishingPrinciples: `${origin}/sourcing`,
      address: {
        '@type': 'PostalAddress',
        addressLocality: 'Jaisinghpur',
        addressRegion: 'Himachal Pradesh',
        postalCode: '176095',
        addressCountry: 'IN',
      },
      telephone: '+91-9317932859',
      email: 'anshuar9065@gmail.com',
      ...(env.seo.sameAs.length > 0 ? { sameAs: env.seo.sameAs } : {}),
    };
    if (env.smtp.supportEmail && !env.smtp.supportEmail.endsWith('.example')) {
      organization.contactPoint = {
        '@type': 'ContactPoint',
        telephone: '+91-9317932859',
        email: 'anshuar9065@gmail.com',
        contactType: 'customer service',
        areaServed: 'IN',
        availableLanguage: ['en', 'hi'],
      };
    }

    const homeProducts = queryAll<{
      name: string;
      slug: string;
      price_paise: number;
      promo_price_paise: number | null;
      img_url: string | null;
    }>(
      db,
      `SELECT p.name, p.slug, p.price_paise, acp.promo_price_paise,
              (SELECT pi.url FROM product_images pi WHERE pi.product_id = p.id ORDER BY pi.sort_order ASC LIMIT 1) AS img_url
         FROM products p
         JOIN seller_profiles s ON s.id = p.seller_id
         LEFT JOIN users u ON u.id = s.user_id
         LEFT JOIN active_campaign_prices acp ON acp.product_id = p.id
        WHERE p.status = 'approved'
          AND COALESCE(p.seo_noindex, 0) = 0
          AND s.status = 'approved'
          AND s.store_status = 'active'
          AND NOT ${DEMO_PRODUCT_SQL}
        ORDER BY p.is_featured DESC, p.updated_at DESC, p.rowid ASC
        LIMIT 100`,
    );
    const homeCategories = queryAll<{ name: string; slug: string }>(
      db,
      `SELECT c.name, c.slug
         FROM categories c
        WHERE c.is_active = 1
          AND (
            c.slug = 'gifting'
            OR EXISTS (
              SELECT 1 FROM products p
              JOIN seller_profiles s ON s.id = p.seller_id
              LEFT JOIN users u ON u.id = s.user_id
              WHERE p.category_id = c.id
                AND p.status = 'approved' AND s.status = 'approved' AND s.store_status = 'active'
                AND NOT ${DEMO_PRODUCT_SQL}
            )
          )
        ORDER BY c.sort_order ASC`,
    );
    const homeBlogs = listBlogPosts(db).filter((post) => !post.seoNoindex).slice(0, 8);
    const liveHomePrices = homeProducts.map((p) =>
      p.promo_price_paise !== null && p.promo_price_paise < p.price_paise ? p.promo_price_paise : p.price_paise,
    );
    const minHomePriceInr = liveHomePrices.length > 0 ? Math.round(Math.min(...liveHomePrices) / 100) : 145;
    const maxHomePriceInr = liveHomePrices.length > 0 ? Math.round(Math.max(...liveHomePrices) / 100) : 2500;
    const liveCodFeeInr = Math.round(env.cod.feePaise / 100);
    const liveFlatShipInr = Math.round(env.flatShippingPaise / 100);
    const liveFreeShipInr = Math.round(env.freeShippingThresholdPaise / 100);
    const homeFaqs = [
      {
        question: 'What is DearHills (dearhills.in)?',
        answer:
          'DearHills is an Indian marketplace connecting buyers across India with Himachal Pradesh artisans, handloom weavers, mountain orchards, and vetted Indian handmade gift partners, primarily dispatched from Jaisinghpur, District Kangra, Himachal Pradesh.',
      },
      {
        question: 'What are the prices, shipping rates, and COD rules on DearHills?',
        answer: `Live approved products start from ₹${minHomePriceInr.toLocaleString('en-IN')} up to ₹${maxHomePriceInr.toLocaleString('en-IN')} (GST included). Standard courier shipping is ₹${liveFlatShipInr} below ₹${liveFreeShipInr} (free above ₹${liveFreeShipInr}), Own Delivery handmade gifts carry their listed flat fee, and Cash on Delivery (COD) is available on eligible orders over ₹${Math.round(env.cod.minOrderPaise / 100)} (₹${liveCodFeeInr} COD fee).`,
      },
      {
        question: 'How does DearHills verify product origin and handmade claims?',
        answer:
          'GI-tagged and verified Himachal-origin items carry explicit origin verification and regional proof, while affiliated handmade crochet flowers, bags, and gift accessories are labeled as sourced from partner Indian studios.',
      },
      {
        question: 'What is the return policy for orders placed on DearHills?',
        answer:
          'Eligible items include a 7-day return window from delivery per item return terms, with UPI, cards, and netbanking processed via Razorpay.',
      },
    ];
    const productListsHtml =
      homeProducts.length > 0
        ? (() => {
            const chunks: Array<typeof homeProducts> = [];
            for (let i = 0; i < homeProducts.length; i += 48) {
              chunks.push(homeProducts.slice(i, i + 48));
            }
            return chunks
              .map((chunk, idx) => {
                const heading = idx === 0 ? 'Featured &amp; Handmade Selections' : 'More Approved Selections';
                const items = chunk
                  .map((p, pIdx) => {
                    const eff =
                      p.promo_price_paise !== null && p.promo_price_paise < p.price_paise
                        ? p.promo_price_paise
                        : p.price_paise;
                    const imgHtml =
                      idx === 0 && pIdx < 12 && p.img_url
                        ? `<img src="${escapeHtml(toAbsoluteUrl(origin, p.img_url))}" alt="${escapeHtml(p.name)}" width="240" height="240" loading="lazy" decoding="async" /> `
                        : '';
                    return `<li><a href="/shop/${escapeHtml(p.slug)}">${imgHtml}${escapeHtml(p.name)}</a> — ₹${Math.round(eff / 100)}</li>`;
                  })
                  .join('');
                return `<h2>${heading}</h2><ul>${items}</ul>`;
              })
              .join('');
          })()
        : '';
    const homeSsrHtml = `<section>
      <h1>From the Himalayas, with heart.</h1>
      <p>${escapeHtml(DEFAULT_DESCRIPTION)}</p>
      <h2>Quick Facts &amp; Direct Answers</h2>
      <dl>
        ${homeFaqs.map((f) => `<dt>${escapeHtml(f.question)}</dt><dd>${escapeHtml(f.answer)}</dd>`).join('')}
      </dl>
      ${homeCategories.length > 0 ? `<h2>Shop by Category</h2><ul>${homeCategories.map((c) => `<li><a href="/categories/${escapeHtml(c.slug)}">${escapeHtml(c.name)}</a></li>`).join('')}</ul>` : ''}
      <h2>Popular Gift Hubs, Collections &amp; Offers</h2>
      <ul>
        <li><a href="/gifts">All Handmade &amp; Himalayan Gift Ideas</a></li>
        <li><a href="/gifts/under-199">Gifts Under ₹199</a> · <a href="/gifts/under-299">Under ₹299</a> · <a href="/gifts/under-499">Under ₹499</a> · <a href="/gifts/under-999">Under ₹999</a></li>
        <li><a href="/gifts/valentines">Valentine’s Day Crochet Gifts</a> · <a href="/gifts/womens-day">Women’s Day</a> · <a href="/gifts/mothers-day">Mother’s Day</a> · <a href="/gifts/rakhi">Rakhi</a> · <a href="/gifts/diwali">Diwali</a> · <a href="/gifts/christmas">Christmas</a> · <a href="/gifts/birthday">Birthdays</a> · <a href="/gifts/anniversary">Anniversaries</a> · <a href="/gifts/secret-santa">Secret Santa</a> · <a href="/gifts/wedding-return-gifts">Wedding Return Gifts</a> · <a href="/gifts/winter-gifts">Winter Gifts</a></li>
        <li><a href="/gifts/for/her">Gifts for Her</a> · <a href="/gifts/for/him">For Him</a> · <a href="/gifts/for/girlfriend">For Girlfriend</a> · <a href="/gifts/for/boyfriend">For Boyfriend</a> · <a href="/gifts/for/wife">For Wife</a> · <a href="/gifts/for/sister">For Sister</a> · <a href="/gifts/for/mom">For Mom</a> · <a href="/gifts/for/best-friend">For Best Friend</a> · <a href="/gifts/for/friends">For Friends</a></li>
        <li><a href="/collections/crochet-bouquets">Crochet Bouquets</a> · <a href="/collections/rose-bouquets">Rose Bouquets</a> · <a href="/collections/sunflower-gifts">Sunflower Gifts</a> · <a href="/collections/evil-eye-gifts">Evil Eye Gifts</a> · <a href="/collections/crochet-and-beaded-bags">Crochet &amp; Beaded Bags</a> · <a href="/collections/pearl-and-beaded-bags">Pearl Bags</a> · <a href="/collections/crochet-plushies">Plushies</a> · <a href="/collections/crochet-keychains">Keychains</a> · <a href="/collections/crochet-home-decor">Home Decor</a> · <a href="/collections/gift-hampers-and-boxes">Gift Hampers</a> · <a href="/collections/himachali-caps-and-topis">Himachali Caps</a> · <a href="/collections/shawls-and-stoles">Shawls &amp; Stoles</a> · <a href="/collections/mufflers-and-winter-wear">Mufflers &amp; Winter Wear</a></li>
        <li><a href="/offers">Active Coupons &amp; Offers (WELCOME10, VALENTINE15, HIMALAYA250)</a> · <a href="/bulk-orders">Bulk &amp; Wedding Return Gifts</a></li>
        <li><a href="/himachali-gifts/delhi-ncr">Delhi NCR</a> · <a href="/himachali-gifts/chandigarh">Chandigarh</a> · <a href="/himachali-gifts/mumbai">Mumbai</a> · <a href="/himachali-gifts/bengaluru">Bengaluru</a> · <a href="/himachali-gifts/pune">Pune</a> · <a href="/himachali-gifts/hyderabad">Hyderabad</a> · <a href="/himachali-gifts/kolkata">Kolkata</a> · <a href="/himachali-gifts/jaipur">Jaipur</a> · <a href="/himachali-gifts/lucknow">Lucknow</a></li>
      </ul>
      ${productListsHtml}
      ${homeBlogs.length > 0 ? `<h2>Mountain Journal &amp; Buying Guides</h2><ul>${homeBlogs.map((b) => `<li><a href="/blog/${escapeHtml(b.slug)}">${escapeHtml(b.title)}</a></li>`).join('')}</ul>` : ''}
    </section>`;

    return {
      title: DEFAULT_TITLE,
      description: DEFAULT_DESCRIPTION,
      canonicalUrl,
      imageUrl: fallbackImage,
      ogType: 'website',
      ssrHtml: homeSsrHtml,
      jsonLd: {
        '@context': 'https://schema.org',
        '@graph': [
          organization,
          {
            '@type': 'WebSite',
            '@id': `${origin}/#website`,
            url: origin,
            name: BRAND_NAME,
            alternateName: [...BRAND_ALTERNATE_NAMES],
            publisher: {
              '@id': `${origin}/#organization`,
            },
            potentialAction: {
              '@type': 'SearchAction',
              target: {
                '@type': 'EntryPoint',
                urlTemplate: `${origin}/shop?q={search_term_string}`,
              },
              'query-input': 'required name=search_term_string',
            },
          },
          {
            '@type': 'FAQPage',
            '@id': `${origin}/#faq`,
            mainEntity: homeFaqs.map((faq) => ({
              '@type': 'Question',
              name: faq.question,
              acceptedAnswer: {
                '@type': 'Answer',
                text: faq.answer,
              },
            })),
          },
        ],
      },
    };
  }

  // 18. Unknown / 404 routes: guard against Soft 404 indexing
  return {
    title: 'Page not found · Dear Hills',
    description: DEFAULT_DESCRIPTION,
    canonicalUrl: `${origin}${normalizedPath}`,
    imageUrl: fallbackImage,
    noindex: true,
    statusCode: 404,
  };
}

function replaceMetaContent(html: string, attr: 'name' | 'property', key: string, value: string): string {
  const escaped = escapeHtml(value);
  const regex = new RegExp(`<meta\\s+[^>]*${attr}=["']${key}["'][^>]*>`, 'i');
  const tag = `<meta ${attr}="${key}" content="${escaped}" />`;
  if (regex.test(html)) {
    return html.replace(regex, () => tag);
  }
  return html.replace('</head>', () => `    ${tag}\n  </head>`);
}

export function injectSeoIntoHtml(html: string, seo: SeoMetadata, preloadHints: HtmlPreloadHints = {}): string {
  let result = html;

  const titleTag = `<title>${escapeHtml(seo.title)}</title>`;
  result = result.replace(/<title>[\s\S]*?<\/title>/i, () => titleTag);
  result = replaceMetaContent(result, 'name', 'description', seo.description);
  result = replaceMetaContent(result, 'property', 'og:title', seo.title);
  result = replaceMetaContent(result, 'property', 'og:description', seo.description);
  result = replaceMetaContent(result, 'name', 'twitter:title', seo.title);
  result = replaceMetaContent(result, 'name', 'twitter:description', seo.description);

  if (seo.imageUrl) {
    result = replaceMetaContent(result, 'property', 'og:image', seo.imageUrl);
    result = replaceMetaContent(result, 'name', 'twitter:image', seo.imageUrl);
  }
  if (seo.ogType) {
    result = replaceMetaContent(result, 'property', 'og:type', seo.ogType);
  }

  // Strip all existing canonical, hreflang alternates, robots, og:url, verification, and structured data tags to avoid duplicates
  result = result.replace(/<link\s+[^>]*rel=["']canonical["'][^>]*>\s*/gi, '');
  result = result.replace(/<link\s+[^>]*rel=["']alternate["'][^>]*hreflang=[^>]*>\s*/gi, '');
  result = result.replace(/<meta\s+[^>]*name=["']robots["'][^>]*>\s*/gi, '');
  result = result.replace(/<meta\s+[^>]*name=["']google-site-verification["'][^>]*>\s*/gi, '');
  result = result.replace(/<meta\s+[^>]*property=["']og:url["'][^>]*>\s*/gi, '');
  result = result.replace(/<script\s+[^>]*id=["']seo-structured-data["'][^>]*>[\s\S]*?<\/script>\s*/gi, '');

  let originForLinks = 'https://www.dearhills.in';
  try {
    originForLinks = new URL(seo.canonicalUrl).origin;
  } catch {
    originForLinks = 'https://www.dearhills.in';
  }

  const extraHeadTags: string[] = [
    `<link rel="canonical" href="${escapeHtml(seo.canonicalUrl)}" />`,
    ...(!seo.noindex
      ? [
          `<link rel="alternate" hreflang="en-in" href="${escapeHtml(seo.canonicalUrl)}" />`,
          `<link rel="alternate" hreflang="x-default" href="${escapeHtml(seo.canonicalUrl)}" />`,
          `<link rel="alternate" type="text/plain" title="DearHills LLM Store Guide" href="${escapeHtml(originForLinks)}/llms.txt" />`,
        ]
      : []),
    `<meta property="og:url" content="${escapeHtml(seo.canonicalUrl)}" />`,
    seo.noindex
      ? '<meta name="robots" content="noindex, nofollow" />'
      : '<meta name="robots" content="index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1" />',
  ];

  let preloadedHomeHero = false;
  if (seo.canonicalUrl) {
    try {
      if (new URL(seo.canonicalUrl).pathname === '/') {
        preloadedHomeHero = true;
        extraHeadTags.push(
          '<link rel="preload" as="image" href="/images/home/himalayan-cottage-sunrise-closing-1024.webp" imagesrcset="/images/home/himalayan-cottage-sunrise-closing-640.webp 640w, /images/home/himalayan-cottage-sunrise-closing-1024.webp 1024w, /images/home/himalayan-cottage-sunrise-closing-1600.webp 1600w" imagesizes="100vw" type="image/webp" fetchpriority="high" />',
        );
      }
    } catch {
      // Ignore malformed canonicalUrl in tests.
    }
  }
  if (!preloadedHomeHero && seo.preloadImage && !seo.noindex) {
    extraHeadTags.push(
      `<link rel="preload" as="image" href="${escapeHtml(seo.preloadImage)}" fetchpriority="high" />`,
    );
  }

  for (const fontHref of preloadHints.fontPreloads ?? []) {
    extraHeadTags.push(
      `<link rel="preload" as="font" type="font/woff2" href="${escapeHtml(fontHref)}" crossorigin="anonymous" />`,
    );
  }
  for (const modHref of preloadHints.modulePreloads ?? []) {
    extraHeadTags.push(`<link rel="modulepreload" href="${escapeHtml(modHref)}" />`);
  }

  if (env.seo.googleSiteVerification) {
    extraHeadTags.push(
      `<meta name="google-site-verification" content="${escapeHtml(env.seo.googleSiteVerification)}" />`,
    );
  }

  if (seo.jsonLd) {
    const safeJson = JSON.stringify(seo.jsonLd).replace(/</g, '\\u003c');
    extraHeadTags.push(
      `<script type="application/ld+json" id="seo-structured-data">${safeJson}</script>`,
    );
  }

  const tagsBlock = '    ' + extraHeadTags.join('\n    ') + '\n  ';
  result = result.replace('</head>', () => `${tagsBlock}</head>`);

  if (!seo.noindex && result.includes('<div id="root"></div>')) {
    const bodyLead = seo.ssrHtml ?? `<h1>${escapeHtml(seo.title)}</h1><p>${escapeHtml(seo.description)}</p>`;
    const ssrFallback = `<div id="root"><main style="max-width:72rem;margin:0 auto;padding:2rem 1.25rem;font-family:system-ui,sans-serif;color:#172321">${bodyLead}<nav aria-label="Dear Hills primary navigation" style="display:flex;flex-wrap:wrap;gap:0.75rem;margin-top:1rem"><a href="/">Home</a><a href="/shop">Shop</a><a href="/gifts">Gifts Hub</a><a href="/offers">Offers &amp; Coupons</a><a href="/bulk-orders">Bulk Orders</a><a href="/himalayan-handmade-products">Himalayan Crafts</a><a href="/gi-tagged">GI Verified</a><a href="/categories/shawls-and-weaves">Shawls &amp; Stoles</a><a href="/categories/winter-accessories">Winter Accessories</a><a href="/categories/womens-winter-clothing">Winter Jackets</a><a href="/categories/caps-and-headwear">Himachali Caps</a><a href="/categories/crafts-and-handicrafts">Handmade Crafts</a><a href="/categories/gifting">Gift Picks</a><a href="/categories/fruits-and-fresh-produce">Orchard Produce</a><a href="/categories/dry-fruit-and-nuts">Walnuts &amp; Dry Fruit</a><a href="/makers">Makers</a><a href="/blog">Mountain Journal</a><a href="/guides">Buying Guides</a><a href="/become-a-maker">Become a Maker</a><a href="/about">About DearHills</a><a href="/sourcing">How We Source</a><a href="/faq">FAQ</a><a href="/contact">Contact</a><a href="/policies/shipping">Shipping Policy</a><a href="/policies/returns">Returns Policy</a><a href="/policies/privacy">Privacy Policy</a><a href="/policies/terms">Terms</a><a href="/policies/authenticity">Authenticity</a><a href="/policies/seller-terms">Seller Terms</a><a href="/policies/cookies">Cookies Policy</a></nav></main></div>`;
    result = result.replace('<div id="root"></div>', () => ssrFallback);
  }

  return result;
}
