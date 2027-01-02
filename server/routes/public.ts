import crypto from 'node:crypto';
import { Router, type Request, type Response } from 'express';
import rateLimit from 'express-rate-limit';
import { z } from 'zod';
import { env } from '../env.js';
import { execute, queryAll, queryOne, type Db } from '../db.js';
import { COMBO_GIFT_SKUS, CURATED_GIFT_SKUS, diversifyProductMix, getProduct, getRegions, getSellerStorefront, listCategories, listProducts, listPublicMakers, listBestsellerProducts, listPublicSellers } from '../lib/catalog.js';
import {
  getCraftBySlug,
  getRegionBySlug,
  getRegionCraftCombo,
  listCrafts,
  listIndexableRegionCraftCombos,
  listRegions,
} from '../lib/himalayan.js';
import {
  campaignStats,
  effectiveCampaignStatus,
  getCampaignBySlug,
  getFeaturedCampaign,
  isCampaignPageVisible,
  mapCampaign,
  type CampaignRow,
} from '../lib/campaigns.js';
import { clientIp, notFound, parse } from '../lib/http.js';
import { newId } from '../lib/ids.js';
import { DEFAULT_CONTENT } from '../content/defaults.js';
import { getPolicy, getSiteContent } from '../lib/site.js';
import { buildLlmsFullTxt, buildLlmsTxt, buildRobotsTxt } from '../lib/geo.js';
import { paymentProviderStatus } from '../lib/payments.js';
import { shippingFor } from '../lib/pricing.js';
import { escapeHtml, notify } from '../lib/email.js';
import { parseProductVariants } from '../lib/externalSourcing.js';
import {
  cleanSeoText,
  countRealCampaignProducts,
  DEMO_PRODUCT_SQL,
  DEMO_SELLER_SQL,
} from '../lib/seo.js';
import { buildProductFallbackDescription, withProductImageRevision } from '../../shared/seo.js';
import { getBlogPostBySlug, listBlogPosts } from '../lib/blogStore.js';
import { HIMALAYAN_GUIDES } from '../../shared/guides.js';
import {
  INTENT_HUBS,
  findIntentHub,
  matchProductsForHub,
  type IntentHubKind,
} from '../../shared/intentHubs.js';
import { getMongoSyncStatus } from '../lib/mongoSync.js';
import { checkProductPincodeDelivery, isValidIndianPinShape } from '../lib/pincodeService.js';
import { getOrComputeCachedString, sendCachedPublicResponse } from '../lib/publicCache.js';

function optInt(value: unknown): number | undefined {
  if (value === undefined || value === null || value === '') return undefined;
  const n = Number(Array.isArray(value) ? value[0] : value);
  return Number.isFinite(n) ? Math.round(n) : undefined;
}

function str(value: unknown): string | undefined {
  if (typeof value !== 'string' || !value.trim()) return undefined;
  return value.trim();
}

export function publicRouter(db: Db): Router {
  const router = Router();

  router.get('/home', (req, res) => {
    sendCachedPublicResponse(
      req,
      res,
      db,
      'home:v2',
      () => {
        const content = getSiteContent(db);
        const categories = listCategories(db).filter((category) => !category.parentId);
        const makers = listPublicSellers(db).slice(0, 3);
        const featuredPool = listProducts(db, { featured: true, pageSize: 40, sort: 'newest' });
        const products = {
          ...featuredPool,
          items: diversifyProductMix(featuredPool.items).slice(0, 12),
        };
        const newArrivals = listProducts(db, { pageSize: 12, sort: 'newest' });
        const catalogPreview = listProducts(db, { pageSize: 12, sort: 'popular' });
        const giftingPool =
          content.homepage.gifting.categorySlug
            ? listProducts(db, { category: content.homepage.gifting.categorySlug, pageSize: 60 })
            : { items: [] };
        const gifting = {
          ...giftingPool,
          items: diversifyProductMix(giftingPool.items).slice(0, 12),
        };

        const handmadePool = listProducts(db, { category: 'crafts-and-handicrafts', pageSize: 60, sort: 'newest' });
        const handmade = {
          ...handmadePool,
          items: diversifyProductMix(handmadePool.items).slice(0, 12),
        };
        const comboSkuOrder = new Map<string, number>(COMBO_GIFT_SKUS.map((sku, idx) => [sku, idx]));
        const comboPool = listProducts(db, { pageSize: 100 });
        const comboGifts = diversifyProductMix(
          comboPool.items
            .filter((item) => item.sku && comboSkuOrder.has(item.sku))
            .sort((a, b) => (comboSkuOrder.get(a.sku!) ?? 999) - (comboSkuOrder.get(b.sku!) ?? 999)),
        ).slice(0, 10);
        const bestsellers = listBestsellerProducts(db, 90, 4);

        const reviews = queryAll<{
          id: string;
          rating: number;
          body: string;
          created_at: string;
          full_name: string;
          product_name: string;
          product_slug: string;
        }>(
          db,
          `SELECT r.id, r.rating, r.body, r.created_at, p.full_name, pr.name AS product_name, pr.slug AS product_slug
             FROM reviews r
             JOIN products pr ON pr.id = r.product_id AND pr.status = 'approved'
             JOIN seller_profiles sr ON sr.id = pr.seller_id AND sr.status = 'approved' AND sr.store_status = 'active'
             JOIN users u ON u.id = r.user_id
             LEFT JOIN profiles p ON p.id = u.id
            WHERE r.status = 'published'
            ORDER BY r.created_at DESC LIMIT 3`,
        );

        const counts = queryOne<{ products: number; sellers: number; regions: number }>(
          db,
          `SELECT
             (SELECT COUNT(*) FROM products p JOIN seller_profiles s ON s.id = p.seller_id
               WHERE p.status = 'approved' AND s.status = 'approved' AND s.store_status = 'active') AS products,
             (SELECT COUNT(*) FROM seller_profiles WHERE status = 'approved' AND store_status = 'active') AS sellers,
             (SELECT COUNT(DISTINCT p.region) FROM products p JOIN seller_profiles s ON s.id = p.seller_id
               WHERE p.status = 'approved' AND s.status = 'approved' AND s.store_status = 'active'
                 AND p.region IS NOT NULL) AS regions`,
        );

        const featuredCampaignRow = getFeaturedCampaign(db);
        const featuredStats = featuredCampaignRow ? campaignStats(db, featuredCampaignRow.id) : null;

        return {
          // Policies are loaded lazily on /policies/:key; omit them from /api/home to save ~21 KB per request.
          content: { ...content, policies: {} },
          categories,
          makers,
          campaign: featuredCampaignRow
            ? mapCampaign(featuredCampaignRow, featuredStats!.productCount, featuredStats!.maxDiscountPercent)
            : null,
          bestsellers,
          featured: products.items,
          newArrivals: newArrivals.items,
          catalogPreview: catalogPreview.items,
          gifting: gifting.items,
          handmade: handmade.items,
          comboGifts,
          regions: getRegions(db).slice(0, 6),
          reviews: reviews.map((review) => ({
            id: review.id,
            rating: review.rating,
            body: review.body,
            createdAt: review.created_at,
            authorName: (review.full_name || 'Verified customer').split(' ')[0],
            productName: review.product_name,
            productSlug: review.product_slug,
          })),
          counts: counts ?? { products: 0, sellers: 0, regions: 0 },
          generatedAt: new Date().toISOString(),
        };
      },
      { ttlMs: 30_000, cacheControl: 'public, max-age=60, stale-while-revalidate=300' },
    );
  });

  router.get('/categories', (req, res) => {
    sendCachedPublicResponse(
      req,
      res,
      db,
      'categories:v1',
      () => {
        const categories = listCategories(db);
        return {
          categories: categories.filter((category) => !category.parentId),
          subcategories: categories.filter((category) => category.parentId),
        };
      },
      { ttlMs: 60_000, cacheControl: 'public, max-age=120, stale-while-revalidate=600' },
    );
  });

  const searchLimiter = rateLimit({
    windowMs: 60_000,
    limit: env.isTest ? 10_000 : 120,
    standardHeaders: 'draft-8',
    legacyHeaders: false,
    message: { error: { code: 'rate_limited', message: 'Too many search requests. Please wait a moment.' } },
  });

  router.get(['/products', '/shop/products'], searchLimiter, (req, res) => {
    const sortRaw = str(req.query.sort);
    const sort = (['relevance', 'newest', 'price_asc', 'price_desc', 'popular'] as const).includes(
      sortRaw as 'newest',
    )
      ? (sortRaw as 'newest' | 'price_asc' | 'price_desc' | 'popular' | 'relevance')
      : 'relevance';
    const filterKey = {
      q: str(req.query.q),
      category: str(req.query.category),
      seller: str(req.query.seller),
      region: str(req.query.region),
      regionSlug: str(req.query.regionSlug),
      craft: str(req.query.craft),
      technique: str(req.query.technique),
      giTagged: req.query.gi === 'true' || req.query.giTagged === 'true',
      minPricePaise: optInt(req.query.minPrice),
      maxPricePaise: optInt(req.query.maxPrice),
      inStock: req.query.inStock === 'true',
      featured: req.query.featured === 'true',
      sort,
      page: optInt(req.query.page) ?? 1,
      pageSize: optInt(req.query.pageSize) ?? 24,
    };
    sendCachedPublicResponse(
      req,
      res,
      db,
      `products:${JSON.stringify(filterKey)}`,
      () => {
        const result = listProducts(db, filterKey);
        return {
          ...result,
          filters: {
            categories: listCategories(db),
            sellers: listPublicSellers(db).map((seller) => ({ name: seller.name, slug: seller.slug })),
            regions: getRegions(db),
            himalayanRegions: listRegions(db),
            crafts: listCrafts(db),
            priceRangePaise: queryOne<{ min: number | null; max: number | null }>(
              db,
              `SELECT MIN(p.price_paise) AS min, MAX(p.price_paise) AS max
                 FROM products p
                 JOIN seller_profiles s ON s.id = p.seller_id
                WHERE p.status = 'approved' AND s.status = 'approved' AND s.store_status = 'active'`,
            ),
          },
        };
      },
      { ttlMs: 30_000, cacheControl: 'public, max-age=60, stale-while-revalidate=300' },
    );
  });

  router.get(['/products/:slug', '/shop/products/:slug'], (req, res) => {
    const slug = String(req.params.slug);
    sendCachedPublicResponse(
      req,
      res,
      db,
      `product:${slug}`,
      () => ({ product: getProduct(db, slug) }),
      { ttlMs: 30_000, cacheControl: 'public, max-age=60, stale-while-revalidate=300' },
    );
  });

  const pincodeLimiter = rateLimit({
    windowMs: 60_000,
    limit: env.isTest ? 10_000 : 60,
    standardHeaders: 'draft-8',
    legacyHeaders: false,
    message: { error: { code: 'rate_limited', message: 'Too many PIN checks. Please wait a moment.' } },
  });

  router.get(['/products/:slug/delivery-check', '/shop/products/:slug/delivery-check'], pincodeLimiter, async (req, res) => {
    const query = parse(
      z.object({
        pincode: z
          .string()
          .trim()
          .refine((val) => isValidIndianPinShape(val), 'Enter a valid 6-digit Indian PIN code.'),
        quantity: z.coerce.number().int().min(1).max(20).optional(),
        variantId: z.string().trim().max(80).optional(),
      }),
      {
        pincode: str(req.query.pincode) ?? '',
        quantity: req.query.quantity,
        variantId: str(req.query.variantId),
      },
    );
    const delivery = await checkProductPincodeDelivery(db, {
      productSlugOrId: String(req.params.slug),
      pincode: query.pincode,
      quantity: query.quantity,
      variantId: query.variantId ?? null,
    });
    res.setHeader(
      'Cache-Control',
      delivery.verificationSource === 'seller_rules_fallback'
        ? 'no-store'
        : 'public, max-age=120, stale-while-revalidate=300',
    );
    res.json({ delivery });
  });

  router.get('/campaigns/:slug', (req, res) => {
    const rawSlug = String(req.params.slug).toLowerCase();
    let campaign = getCampaignBySlug(db, String(req.params.slug));
    if (!campaign && ['seasonal', 'seasonal-collection', 'festive', 'festive-glow', 'pahadi-festive'].includes(rawSlug)) {
      campaign =
        getFeaturedCampaign(db) ??
        queryOne<CampaignRow>(db, "SELECT * FROM campaigns WHERE status = 'active' ORDER BY created_at DESC LIMIT 1");
    }
    // Draft and archived campaigns are editorial work in progress: they are not
    // publicly addressable at all. Scheduled and expired campaigns are visible
    // so a shared link does not silently break, but nothing is purchasable.
    if (!campaign || !isCampaignPageVisible(campaign)) {
      throw notFound('That offer is not available.');
    }
    const status = effectiveCampaignStatus(campaign);
    const purchasable = status === 'active';

    const sortRaw = str(req.query.sort);
    const sort = (['relevance', 'newest', 'price_asc', 'price_desc', 'popular'] as const).includes(
      sortRaw as 'newest',
    )
      ? (sortRaw as 'newest' | 'price_asc' | 'price_desc' | 'popular' | 'relevance')
      : 'newest';

    const result = purchasable
      ? listProducts(db, {
          category: str(req.query.category),
          seller: str(req.query.seller),
          sort,
          page: optInt(req.query.page) ?? 1,
          pageSize: optInt(req.query.pageSize) ?? 12,
          campaignId: campaign.id,
        })
      : { items: [], page: 1, pageSize: 12, total: 0, totalPages: 0 };

    const categories = purchasable
      ? queryAll<{ id: string; name: string; slug: string; productCount: number }>(
          db,
          `SELECT c.id, c.name, c.slug, COUNT(*) AS productCount
             FROM campaign_products cp
             JOIN active_campaign_prices acp ON acp.product_id = cp.product_id
             JOIN products p ON p.id = cp.product_id AND p.status = 'approved'
             JOIN seller_profiles s ON s.id = p.seller_id AND s.status = 'approved' AND s.store_status = 'active'
             JOIN categories c ON c.id = p.category_id
            WHERE cp.campaign_id = ?
            GROUP BY c.id
            ORDER BY c.name`,
          campaign.id,
        )
      : [];

    const sellers = purchasable
      ? queryAll<{ name: string; slug: string }>(
          db,
          `SELECT DISTINCT s.business_name AS name, s.slug
             FROM campaign_products cp
             JOIN active_campaign_prices acp ON acp.product_id = cp.product_id
             JOIN products p ON p.id = cp.product_id AND p.status = 'approved'
             JOIN seller_profiles s ON s.id = p.seller_id AND s.status = 'approved' AND s.store_status = 'active'
            WHERE cp.campaign_id = ?
            ORDER BY s.business_name`,
          campaign.id,
        )
      : [];

    const priceRange = purchasable
      ? queryOne<{ min: number | null; max: number | null }>(
          db,
          `SELECT MIN(acp.promo_price_paise) AS min, MAX(acp.promo_price_paise) AS max
             FROM campaign_products cp
             JOIN active_campaign_prices acp ON acp.product_id = cp.product_id
            WHERE cp.campaign_id = ?`,
          campaign.id,
        )
      : undefined;

    res.json({
      campaign: (() => {
        const stats = campaignStats(db, campaign.id);
        return mapCampaign(campaign, stats.productCount, stats.maxDiscountPercent);
      })(),
      purchasable,
      ...result,
      filters: {
        categories,
        sellers,
        priceRangePaise: priceRange ?? { min: null, max: null },
      },
    });
  });

  router.get('/makers', (req, res) => {
    const query = {
      q: str(req.query.q),
      category: str(req.query.category),
      region: str(req.query.region),
      verified: req.query.verified === 'true' ? true : req.query.verified === 'false' ? false : undefined,
      sort: str(req.query.sort) as 'products' | 'name_asc' | 'name_desc' | 'newest' | undefined,
      page: optInt(req.query.page),
      limit: optInt(req.query.limit) ?? optInt(req.query.pageSize),
    };
    sendCachedPublicResponse(
      req,
      res,
      db,
      `makers:${JSON.stringify(query)}`,
      () => {
        const result = listPublicMakers(db, query);
        return {
          success: true,
          data: result,
          makers: result.makers,
          sellers: result.makers,
          pagination: result.pagination,
          filters: result.filters,
        };
      },
      { ttlMs: 30_000, cacheControl: 'public, max-age=60, stale-while-revalidate=300' },
    );
  });

  router.get('/makers/:slug', (req, res) => {
    const slug = String(req.params.slug);
    sendCachedPublicResponse(
      req,
      res,
      db,
      `maker:${slug}`,
      () => {
        const seller = getSellerStorefront(db, slug);
        const products = listProducts(db, { seller: seller.slug, pageSize: 24, sort: 'newest' });
        return {
          success: true,
          data: { seller, products },
          seller,
          products,
        };
      },
      { ttlMs: 30_000, cacheControl: 'public, max-age=60, stale-while-revalidate=300' },
    );
  });

  router.get('/sellers', (req, res) => {
    const query = {
      q: str(req.query.q),
      category: str(req.query.category),
      region: str(req.query.region),
      verified: req.query.verified === 'true' ? true : req.query.verified === 'false' ? false : undefined,
      sort: str(req.query.sort) as 'products' | 'name_asc' | 'name_desc' | 'newest' | undefined,
      page: optInt(req.query.page),
      limit: optInt(req.query.limit) ?? optInt(req.query.pageSize) ?? 48,
    };
    sendCachedPublicResponse(
      req,
      res,
      db,
      `sellers:${JSON.stringify(query)}`,
      () => {
        const result = listPublicMakers(db, query);
        return {
          success: true,
          data: result,
          sellers: result.makers,
          makers: result.makers,
          pagination: result.pagination,
          filters: result.filters,
        };
      },
      { ttlMs: 30_000, cacheControl: 'public, max-age=60, stale-while-revalidate=300' },
    );
  });

  router.get('/sellers/:slug', (req, res) => {
    const slug = String(req.params.slug);
    sendCachedPublicResponse(
      req,
      res,
      db,
      `seller:${slug}`,
      () => {
        const seller = getSellerStorefront(db, slug);
        const products = listProducts(db, { seller: seller.slug, pageSize: 24, sort: 'newest' });
        return {
          success: true,
          data: { seller, products },
          seller,
          products,
        };
      },
      { ttlMs: 30_000, cacheControl: 'public, max-age=60, stale-while-revalidate=300' },
    );
  });

  router.get('/regions', (req, res) => {
    const isSummary = req.query.summary === '1' || req.query.summary === 'true';
    sendCachedPublicResponse(
      req,
      res,
      db,
      isSummary ? 'regions:summary:v1' : 'regions:full:v1',
      () => {
        if (isSummary) {
          return {
            himalayanRegions: listRegions(db).map((r) => ({
              id: r.id,
              name: r.name,
              slug: r.slug,
              shortName: r.shortName,
              productCount: r.productCount,
            })),
            crafts: listCrafts(db).map((c) => ({
              id: c.id,
              name: c.name,
              slug: c.slug,
              productCount: c.productCount,
            })),
          };
        }
        return {
          regions: getRegions(db),
          himalayanRegions: listRegions(db),
          crafts: listCrafts(db),
        };
      },
      { ttlMs: 60_000, cacheControl: 'public, max-age=120, stale-while-revalidate=600' },
    );
  });

  router.get('/regions/:slug', (req, res) => {
    const region = getRegionBySlug(db, String(req.params.slug));
    if (!region) throw notFound('That Himalayan region was not found.');
    const products = listProducts(db, {
      regionSlug: region.slug,
      regionName: region.name,
      excludeDemo: true,
      pageSize: 24,
      sort: 'newest',
    });
    const combos = listIndexableRegionCraftCombos(db).filter((c) => c.region.slug === region.slug);
    res.json({
      region,
      products,
      crafts: listCrafts(db),
      combos: combos.map((c) => ({
        name: c.subjectName,
        slug: c.subjectSlug,
        productCount: c.productCount,
      })),
    });
  });

  router.get('/regions/:region/:subject', (req, res) => {
    const combo = getRegionCraftCombo(db, String(req.params.region), String(req.params.subject));
    if (!combo) throw notFound('This regional craft collection is not available.');
    const products = listProducts(db, {
      regionSlug: combo.region.slug,
      regionName: combo.region.name,
      ...(combo.craft ? { craft: combo.craft.slug } : { category: combo.category!.slug }),
      excludeDemo: true,
      pageSize: 24,
      sort: 'newest',
    });
    res.json({
      region: combo.region,
      craft: combo.craft ?? null,
      category: combo.category ?? null,
      introText: combo.introText,
      faqs: combo.faqs,
      products,
    });
  });

  router.get('/crafts', (req, res) => {
    sendCachedPublicResponse(
      req,
      res,
      db,
      'crafts:v1',
      () => ({ crafts: listCrafts(db), regions: listRegions(db) }),
      { ttlMs: 60_000, cacheControl: 'public, max-age=120, stale-while-revalidate=600' },
    );
  });

  router.get('/crafts/:slug', (req, res) => {
    const slug = String(req.params.slug);
    sendCachedPublicResponse(
      req,
      res,
      db,
      `craft:${slug}`,
      () => {
        const craft = getCraftBySlug(db, slug);
        if (!craft) throw notFound('That Himalayan craft was not found.');
        const products = listProducts(db, {
          craft: craft.slug,
          excludeDemo: true,
          pageSize: 24,
          sort: 'newest',
        });
        const combos = listIndexableRegionCraftCombos(db).filter((c) => c.craft?.slug === craft.slug);
        return {
          craft,
          products,
          regions: listRegions(db),
          combos: combos.map((c) => ({
            regionName: c.region.name,
            regionSlug: c.region.slug,
            productCount: c.productCount,
          })),
        };
      },
      { ttlMs: 30_000, cacheControl: 'public, max-age=60, stale-while-revalidate=300' },
    );
  });

  router.get('/gi-tagged', (req, res) => {
    sendCachedPublicResponse(
      req,
      res,
      db,
      'gi-tagged:v1',
      () => {
        const products = listProducts(db, {
          giTagged: true,
          excludeDemo: true,
          pageSize: 48,
          sort: 'newest',
        });
        return {
          products,
          regions: listRegions(db),
          crafts: listCrafts(db),
        };
      },
      { ttlMs: 30_000, cacheControl: 'public, max-age=60, stale-while-revalidate=300' },
    );
  });

  router.get('/himalayan-handmade-products', (req, res) => {
    sendCachedPublicResponse(
      req,
      res,
      db,
      'himalayan-hub:v1',
      () => {
        const regions = listRegions(db);
        const crafts = listCrafts(db);
        const categories = listCategories(db);
        const featured = listProducts(db, { excludeDemo: true, pageSize: 12, sort: 'popular' });
        const combos = listIndexableRegionCraftCombos(db);
        return {
          regions,
          crafts,
          categories,
          featured,
          combos: combos.map((c) => ({
            regionName: c.region.name,
            regionSlug: c.region.slug,
            subjectName: c.subjectName,
            subjectSlug: c.subjectSlug,
            productCount: c.productCount,
          })),
        };
      },
      { ttlMs: 30_000, cacheControl: 'public, max-age=60, stale-while-revalidate=300' },
    );
  });

  router.get('/site', (req, res) => {
    const includeFull = req.query.full === '1' || req.query.full === 'true';
    sendCachedPublicResponse(
      req,
      res,
      db,
      includeFull ? 'site:full:v1' : 'site:public:v1',
      () => {
        const content = getSiteContent(db);
        return { content: includeFull ? content : { ...content, policies: {} } };
      },
      { ttlMs: 60_000, cacheControl: 'public, max-age=120, stale-while-revalidate=600' },
    );
  });

  router.get('/policies/:key', (req, res) => {
    const key = String(req.params.key);
    sendCachedPublicResponse(
      req,
      res,
      db,
      `policy:${key}`,
      () => ({ policy: getPolicy(db, key) }),
      { ttlMs: 60_000, cacheControl: 'public, max-age=120, stale-while-revalidate=600' },
    );
  });

  router.get('/blog', (req, res) => {
    const category = str(req.query.category);
    const search = str(req.query.q);
    sendCachedPublicResponse(
      req,
      res,
      db,
      `blog:list:${category || ''}:${search || ''}`,
      () => ({ posts: listBlogPosts(db, { category, search }) }),
      { ttlMs: 60_000, cacheControl: 'public, max-age=120, stale-while-revalidate=600' },
    );
  });

  router.get('/blog/:slug', (req, res) => {
    const slug = String(req.params.slug);
    sendCachedPublicResponse(
      req,
      res,
      db,
      `blog:post:${slug}`,
      () => {
        const post = getBlogPostBySlug(db, slug);
        if (!post) throw notFound('Blog article not found.');
        return { post };
      },
      { ttlMs: 60_000, cacheControl: 'public, max-age=120, stale-while-revalidate=600' },
    );
  });

  router.get('/hubs/overview', (req, res) => {
    sendCachedPublicResponse(
      req,
      res,
      db,
      'hubs:overview:v1',
      () => {
        const allProducts = listProducts(db, { excludeDemo: true, pageSize: 200, sort: 'popular' }).items.filter(
          (p) => !p.isDemo && p.stock > 0,
        );
        const hubs = INTENT_HUBS.map((hub) => {
          const matched = matchProductsForHub(hub, allProducts);
          return {
            kind: hub.kind,
            slug: hub.slug,
            path: hub.path,
            groupLabel: hub.groupLabel,
            eyebrow: hub.eyebrow,
            label: hub.label,
            h1: hub.h1,
            heroImage: hub.heroImage,
            heroAlt: hub.heroAlt,
            productCount: matched.length,
            minPricePaise: matched.length ? Math.min(...matched.map((p) => p.pricePaise)) : null,
            cityMeta: hub.cityMeta ?? null,
          };
        }).filter((h) => h.productCount >= 3);
        return { hubs };
      },
      { ttlMs: 60_000, cacheControl: 'public, max-age=120, stale-while-revalidate=600' },
    );
  });

  router.get('/hubs/:kind/:slug', (req, res) => {
    const kind = String(req.params.kind) as IntentHubKind;
    const slug = String(req.params.slug);
    const sort = str(req.query.sort) ?? 'popular';
    const maxPriceInr = Number(req.query.maxPrice ?? 0) || 0;
    if (!['gifts', 'gifts-for', 'collections', 'cities'].includes(kind)) {
      throw notFound('Hub not found.');
    }
    const hub = findIntentHub(kind, slug);
    if (!hub) throw notFound('Hub not found.');

    sendCachedPublicResponse(
      req,
      res,
      db,
      `hub:${kind}:${slug}:${sort}:${maxPriceInr}`,
      () => {
        const allProducts = listProducts(db, { excludeDemo: true, pageSize: 200, sort: 'popular' }).items.filter(
          (p) => !p.isDemo && p.stock > 0,
        );
        let matched = matchProductsForHub(hub, allProducts);
        if (maxPriceInr > 0) {
          matched = matched.filter((p) => p.pricePaise <= maxPriceInr * 100);
        }
        const sorted = [...matched];
        if (sort === 'price_asc') sorted.sort((a, b) => a.pricePaise - b.pricePaise);
        else if (sort === 'price_desc') sorted.sort((a, b) => b.pricePaise - a.pricePaise);
        else if (sort === 'newest') sorted.sort((a, b) => (b.id > a.id ? 1 : -1));

        const relatedHubs = hub.relatedHubPaths
          .map((p) => INTENT_HUBS.find((h) => h.path === p))
          .filter((h): h is NonNullable<typeof h> => Boolean(h))
          .map((h) => ({ path: h.path, label: h.label, groupLabel: h.groupLabel, heroImage: h.heroImage }));

        const allBlogs = listBlogPosts(db);
        const relatedPosts = hub.relatedBlogSlugs
          .map((bSlug) => allBlogs.find((b) => b.slug === bSlug))
          .filter((b): b is NonNullable<typeof b> => Boolean(b))
          .map((b) => ({
            slug: b.slug,
            title: b.title,
            summary: b.summary,
            coverImage: b.coverImage,
            readTime: b.readTime,
          }));

        return {
          hub,
          products: sorted,
          total: sorted.length,
          minPricePaise: matched.length ? Math.min(...matched.map((p) => p.pricePaise)) : null,
          maxPricePaise: matched.length ? Math.max(...matched.map((p) => p.pricePaise)) : null,
          relatedHubs,
          relatedPosts,
        };
      },
      { ttlMs: 60_000, cacheControl: 'public, max-age=120, stale-while-revalidate=600' },
    );
  });

  router.get('/offers/summary', (req, res) => {
    sendCachedPublicResponse(
      req,
      res,
      db,
      'offers:summary:v1',
      () => {
        const now = new Date().toISOString();
        const coupons = queryAll<{
          code: string;
          description: string | null;
          type: 'percent' | 'fixed';
          value: number;
          min_order_paise: number;
          max_discount_paise: number | null;
          ends_at: string | null;
        }>(
          db,
          `SELECT code, description, type, value, min_order_paise, max_discount_paise, ends_at
             FROM coupons
            WHERE is_active = 1
              AND (starts_at IS NULL OR starts_at <= ?)
              AND (ends_at IS NULL OR ends_at >= ?)
            ORDER BY min_order_paise ASC`,
          now,
          now,
        ).map((c) => ({
          code: c.code,
          description: c.description,
          type: c.type,
          value: c.value,
          minOrderPaise: c.min_order_paise,
          maxDiscountPaise: c.max_discount_paise,
          endsAt: c.ends_at,
        }));

        const featured = diversifyProductMix(
          listProducts(db, { excludeDemo: true, pageSize: 60, sort: 'popular' }).items.filter(
            (p) => !p.isDemo && p.stock > 0,
          ),
        ).slice(0, 12);

        return {
          coupons,
          shipping: {
            flatRatePaise: env.flatShippingPaise,
            freeThresholdPaise: env.freeShippingThresholdPaise,
          },
          cod: env.cod,
          products: featured,
        };
      },
      { ttlMs: 60_000, cacheControl: 'public, max-age=120, stale-while-revalidate=600' },
    );
  });

  router.get('/config', (_req, res) => {
    const payments = paymentProviderStatus();
    res.setHeader('Cache-Control', 'public, max-age=300, stale-while-revalidate=600');
    res.json({
      brand: env.brand,
      features: env.features,
      payments,
      shipping: {
        freeThresholdPaise: env.freeShippingThresholdPaise,
        flatRatePaise: env.flatShippingPaise,
      },
      cod: env.cod,
      analytics: {
        gaMeasurementId: env.seo.gaMeasurementId || null,
      },
      supportEmail: env.smtp.supportEmail,
      supportEmailIsPlaceholder: env.smtp.supportEmail.endsWith('.example'),
      devMode: !env.isProduction,
      devAuthHelpers: env.allowDevAuthHelpers,
      googleClientId: env.googleClientId || null,
      googleEnabled: Boolean(env.googleClientId),
      legalReviewRequired: true,
      commissionBasisNote:
        'Commission is calculated on product value after discounts, excluding shipping and taxes.',
    });
  });

  router.post(
    '/newsletter',
    rateLimit({
      windowMs: 60 * 60_000,
      limit: env.isTest ? 1000 : 10,
      message: { error: { code: 'rate_limited', message: 'Too many attempts. Try again later.' } },
      standardHeaders: 'draft-8',
      legacyHeaders: false,
    }),
    (req, res) => {
      const input = parse(
        z.object({
          email: z.string().trim().toLowerCase().email('Enter a valid email address.').max(254),
          consent: z.literal(true, { message: 'Please confirm you want to receive occasional emails.' }),
          source: z.string().max(40).optional(),
        }),
        req.body,
      );
      const existing = queryOne<{ id: string; unsubscribed_at: string | null }>(
        db,
        'SELECT id, unsubscribed_at FROM newsletter_subscribers WHERE email = ?',
        input.email,
      );
      if (existing && !existing.unsubscribed_at) {
        res.json({ ok: true, status: 'already_subscribed', message: 'You are already on the list.' });
        return;
      }
      if (existing) {
        execute(
          db,
          'UPDATE newsletter_subscribers SET unsubscribed_at = NULL, consent_at = ? WHERE id = ?',
          new Date().toISOString(),
          existing.id,
        );
      } else {
        execute(
          db,
          'INSERT INTO newsletter_subscribers (id, email, consent_at, source) VALUES (?, ?, ?, ?)',
          newId('nws_'),
          input.email,
          new Date().toISOString(),
          input.source?.slice(0, 40) ?? 'footer',
        );
      }
      res.status(201).json({
        ok: true,
        status: 'subscribed',
        message: 'Thank you. We will write only when there is something worth sharing.',
      });
    },
  );

  router.post(
    '/contact',
    rateLimit({
      windowMs: 60 * 60_000,
      limit: env.isTest ? 1000 : 8,
      message: { error: { code: 'rate_limited', message: 'Too many messages. Please email us directly.' } },
      standardHeaders: 'draft-8',
      legacyHeaders: false,
    }),
    async (req, res) => {
      const input = parse(
        z.object({
          name: z.string().trim().min(2, 'Enter your name.').max(120),
          email: z.string().trim().toLowerCase().email('Enter a valid email address.').max(254),
          subject: z.string().trim().min(3, 'Add a subject.').max(160),
          message: z.string().trim().min(20, 'Please add a little more detail.').max(4000),
          orderNumber: z.string().trim().max(40).optional(),
          website: z.string().max(0).optional(),
        }),
        req.body,
      );
      if (input.website) {
        res.json({ ok: true, reference: 'SUP-IGNORED' });
        return;
      }
      const id = newId('sup_');
      execute(
        db,
        `INSERT INTO support_tickets (id, user_id, email, name, subject, message, order_number)
         VALUES (?, ?, ?, ?, ?, ?, ?)`,
        id,
        req.user?.id ?? null,
        input.email,
        input.name,
        input.subject,
        input.message,
        input.orderNumber ?? null,
      );
      await notify(db, {
        email: env.smtp.supportEmail,
        type: 'support_ticket',
        subject: `Support: ${input.subject}`,
        body: `<p><strong>From:</strong> ${escapeHtml(input.name)} &lt;${escapeHtml(input.email)}&gt;<br/><strong>Order:</strong> ${escapeHtml(input.orderNumber ?? '—')}</p><p>${escapeHtml(input.message)}</p>`,
        dedupeKey: `support:${id}`,
      });
      const reference = id.replace('sup_', 'SUP-').slice(0, 14).toUpperCase();
      auditSupport(db, id, input.email, clientIp(req));
      res.status(201).json({
        ok: true,
        reference,
        message:
          'Your message has been recorded. If email delivery is not configured on this deployment, the team will still see it in the support queue.',
      });
    },
  );

  // Liveness must not touch dependencies: it only answers "is this process up?".
  router.get('/health/live', (_req, res) => {
    res.json({ status: 'ok', uptimeSeconds: Math.round(process.uptime()), timestamp: new Date().toISOString() });
  });

  // Readiness checks the only essential dependency: SQLite and the schema that
  // authentication and sessions actually query. A migration row alone did not
  // catch an auth-schema mismatch in production.
  const readiness = (_req: Request, res: Response) => {
    let databaseOk = true;
    let authOk = true;
    let migration = 0;
    try {
      queryOne(db, 'SELECT 1 AS ok');
      migration = queryOne<{ version: number }>(db, 'SELECT MAX(version) AS version FROM schema_migrations')?.version ?? 0;
      queryOne(
        db,
        `SELECT u.id, u.email, u.password_hash, u.is_disabled, u.email_verified,
                u.mfa_secret, u.mfa_enabled_at,
                COALESCE(p.full_name, '') AS full_name
           FROM users u LEFT JOIN profiles p ON p.id = u.id LIMIT 1`,
      );
      queryOne(db, 'SELECT token_hash, user_id, expires_at, last_seen_at FROM sessions LIMIT 1');
      queryOne(db, 'SELECT id, user_id, token_hash, attempts, expires_at FROM mfa_challenges LIMIT 1');
      queryOne(db, 'SELECT id, payout_status, payout_status_before_hold FROM seller_profiles LIMIT 1');
      if (typeof crypto.argon2Sync !== 'function') authOk = false;
    } catch {
      databaseOk = false;
      authOk = false;
    }
    const ready = databaseOk && authOk && migration >= 13;
    const mongo = getMongoSyncStatus();
    res.status(ready ? 200 : 503).json({
      status: ready ? 'ok' : 'degraded',
      ready,
      database: databaseOk ? 'up' : 'down',
      schema: migration >= 13 && authOk ? 'current' : 'outdated',
      auth: authOk ? 'ok' : 'mismatch',
      mongodb: !mongo.configured ? 'unconfigured' : mongo.connected ? 'connected' : mongo.lastError ? 'error' : 'initializing',
      timestamp: new Date().toISOString(),
    });
  };
  router.get(['/health', '/health/ready'], readiness);

  return router;
}

function auditSupport(db: Db, id: string, email: string, ip: string): void {
  try {
    execute(
      db,
      `INSERT INTO audit_logs (id, actor_id, actor_email, action, entity_type, entity_id, after_json)
       VALUES (?, NULL, ?, 'support.created', 'support_ticket', ?, ?)`,
      newId('aud_'),
      email,
      id,
      JSON.stringify({ channel: 'web', ipHint: ip.split('.').slice(0, 2).join('.') + '.x.x' }),
    );
  } catch {
    // Support submission must not fail because audit insertion failed.
  }
}

const GOOGLE_PRODUCT_CATEGORIES: Record<string, string> = {
  'shawls-and-weaves': 'Apparel & Accessories > Clothing Accessories > Scarves & Shawls',
  'winter-accessories': 'Apparel & Accessories > Clothing Accessories > Scarves & Shawls',
  'womens-winter-clothing': 'Apparel & Accessories > Clothing > Outerwear > Coats & Jackets',
  knitwear: 'Apparel & Accessories > Clothing',
  'caps-and-headwear': 'Apparel & Accessories > Clothing Accessories > Hats',
  'tea-and-infusions': 'Food, Beverages & Tobacco > Beverages > Tea & Infusions',
  'fruits-and-fresh-produce': 'Food, Beverages & Tobacco > Food Items > Fruits & Vegetables',
  'dry-fruit-and-nuts': 'Food, Beverages & Tobacco > Food Items > Nuts & Seeds',
  'pantry-and-preserves': 'Food, Beverages & Tobacco > Food Items > Condiments & Sauces',
  'cold-pressed-oils': 'Food, Beverages & Tobacco > Food Items > Cooking & Baking Ingredients > Cooking Oils',
  'pulses-and-staples': 'Food, Beverages & Tobacco > Food Items > Grains, Rice & Cereal',
  'crafts-and-handicrafts': 'Home & Garden > Decor',
  'traditional-goods-and-essentials': 'Home & Garden > Decor',
  gifting: 'Arts & Entertainment > Party & Celebration > Gift Giving > Gift Baskets',
};

export function sitemapRouter(db: Db): Router {
  const router = Router();

  function resolveSitemapBase(req: Request): string {
    if (env.isProduction) return 'https://www.dearhills.in';
    const host = req.get('x-forwarded-host') || req.get('host') || '';
    if (host.includes('dearhills.in')) return 'https://www.dearhills.in';
    if (host) {
      const proto = req.protocol === 'https' || req.get('x-forwarded-proto') === 'https' ? 'https' : 'http';
      return `${proto}://${host}`;
    }
    return env.appUrl.startsWith('http') ? env.appUrl : 'https://www.dearhills.in';
  }

  const stripXmlControlChars = (value: string): string => {
    let out = '';
    for (let i = 0; i < value.length; i += 1) {
      const code = value.charCodeAt(i);
      if (code === 0x09 || code === 0x0a || code === 0x0d || (code >= 0x20 && code !== 0x7f)) {
        out += value[i];
      }
    }
    return out;
  };

  const escapeXml = (value: string) =>
    stripXmlControlChars(value)
      .replaceAll('&', '&amp;')
      .replaceAll('<', '&lt;')
      .replaceAll('>', '&gt;')
      .replaceAll('"', '&quot;')
      .replaceAll("'", '&apos;');

  const formatIsoNoMs = (iso: string) => iso.replace(/\.\d{3}Z$/, 'Z');

  const toAbsolute = (base: string, url: string) => {
    const versioned = withProductImageRevision(url);
    return versioned.startsWith('http') ? versioned : `${base}${versioned.startsWith('/') ? '' : '/'}${versioned}`;
  };

  const wrapUrlset = (entries: string[]) =>
    `<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:image="http://www.google.com/schemas/sitemap-image/1.1">${entries.join('')}</urlset>`;

  const buildSitemapSections = (base: string) => {
    const staticEntries = [
      { path: '/', priority: '1.0', changefreq: 'daily' },
      { path: '/himalayan-handmade-products', priority: '0.95', changefreq: 'daily' },
      { path: '/shop', priority: '0.9', changefreq: 'daily' },
      { path: '/gifts', priority: '0.92', changefreq: 'daily' },
      { path: '/offers', priority: '0.88', changefreq: 'daily' },
      { path: '/bulk-orders', priority: '0.82', changefreq: 'weekly' },
      { path: '/gi-tagged', priority: '0.85', changefreq: 'weekly' },
      { path: '/blog', priority: '0.8', changefreq: 'daily' },
      { path: '/guides', priority: '0.8', changefreq: 'daily' },
      { path: '/makers', priority: '0.8', changefreq: 'weekly' },
      { path: '/become-a-maker', priority: '0.8', changefreq: 'weekly' },
      { path: '/about', priority: '0.7', changefreq: 'monthly' },
      { path: '/sourcing', priority: '0.7', changefreq: 'monthly' },
      { path: '/contact', priority: '0.6', changefreq: 'monthly' },
      { path: '/faq', priority: '0.6', changefreq: 'monthly' },
    ];

    const policyPaths = ['shipping', 'returns', 'privacy', 'terms', 'seller-terms', 'authenticity', 'cookies'] as const;
    const parseHumanDateToIso = (raw: string | undefined, fallback: string): string => {
      if (!raw) return fallback;
      const parsed = Date.parse(raw);
      if (Number.isFinite(parsed)) {
        return new Date(parsed).toISOString().slice(0, 10);
      }
      return fallback;
    };

    const giftSkuPlaceholders = CURATED_GIFT_SKUS.map(() => '?').join(',');
    const categories = queryAll<{ slug: string; last_updated: string | null }>(
      db,
      `SELECT c.slug,
              (SELECT MAX(p.updated_at)
                 FROM products p
                 JOIN seller_profiles s ON s.id = p.seller_id
                 LEFT JOIN users u ON u.id = s.user_id
                WHERE (
                        p.category_id = c.id
                        OR p.category_id IN (SELECT ch.id FROM categories ch WHERE ch.parent_id = c.id AND ch.is_active = 1)
                        OR (c.slug = 'gifting' AND p.sku IN (${giftSkuPlaceholders}))
                      )
                  AND p.status = 'approved'
                  AND s.status = 'approved'
                  AND s.store_status = 'active'
                  AND NOT ${DEMO_PRODUCT_SQL}) AS last_updated
         FROM categories c
        WHERE c.is_active = 1
          AND EXISTS (
            SELECT 1
              FROM products p
              JOIN seller_profiles s ON s.id = p.seller_id
              LEFT JOIN users u ON u.id = s.user_id
             WHERE (
                     p.category_id = c.id
                     OR p.category_id IN (SELECT ch.id FROM categories ch WHERE ch.parent_id = c.id AND ch.is_active = 1)
                     OR (c.slug = 'gifting' AND p.sku IN (${giftSkuPlaceholders}))
                   )
               AND p.status = 'approved'
               AND s.status = 'approved'
               AND s.store_status = 'active'
               AND NOT ${DEMO_PRODUCT_SQL}
          )
        ORDER BY c.sort_order ASC`,
      ...CURATED_GIFT_SKUS,
      ...CURATED_GIFT_SKUS,
    );

    const products = queryAll<{ id: string; slug: string; name: string; updated_at: string }>(
      db,
      `SELECT p.id, p.slug, p.name, p.updated_at
         FROM products p
         JOIN seller_profiles s ON s.id = p.seller_id
         LEFT JOIN users u ON u.id = s.user_id
        WHERE p.status = 'approved'
          AND COALESCE(p.seo_noindex, 0) = 0
          AND s.status = 'approved'
          AND s.store_status = 'active'
          AND NOT ${DEMO_PRODUCT_SQL}
        ORDER BY p.is_featured DESC, p.updated_at DESC`,
    );

    const productImagesById = new Map<string, { url: string; alt: string }[]>();
    if (products.length > 0) {
      const imageRows = queryAll<{ product_id: string; url: string; alt: string }>(
        db,
        `SELECT product_id, url, alt
           FROM product_images
          WHERE product_id IN (${products.map(() => '?').join(',')})
          ORDER BY sort_order ASC`,
        ...products.map((p) => p.id),
      );
      for (const row of imageRows) {
        const list = productImagesById.get(row.product_id) ?? [];
        list.push({ url: row.url, alt: row.alt });
        productImagesById.set(row.product_id, list);
      }
    }

    const sellers = queryAll<{
      slug: string;
      business_name: string;
      cover_url: string | null;
      logo_url: string | null;
      updated_at: string | null;
    }>(
      db,
      `SELECT s.slug, s.business_name, s.cover_url, s.logo_url,
              COALESCE(s.updated_at, s.created_at) AS updated_at
         FROM seller_profiles s
         LEFT JOIN users u ON u.id = s.user_id
        WHERE s.status = 'approved'
          AND s.store_status = 'active'
          AND NOT ${DEMO_SELLER_SQL}`,
    );

    const campaigns = queryAll<Pick<CampaignRow, 'id' | 'slug' | 'status' | 'starts_at' | 'ends_at'>>(
      db,
      "SELECT id, slug, status, starts_at, ends_at FROM campaigns WHERE status = 'active'",
    ).filter(
      (campaign) =>
        effectiveCampaignStatus(campaign) === 'active' && countRealCampaignProducts(db, campaign.id) > 0,
    );

    const activeRegions = listRegions(db);
    const activeCrafts = listCrafts(db);
    const validCombos = listIndexableRegionCraftCombos(db);

    const latestCatalogUpdate = products.reduce<string>(
      (latest, p) => (p.updated_at && p.updated_at > latest ? p.updated_at : latest),
      '',
    );
    const blogPostsForSitemap = listBlogPosts(db).filter((post) => !post.seoNoindex);
    const latestBlogUpdate = blogPostsForSitemap.reduce<string>(
      (latest, p) => {
        const d = (p.updatedAt || p.publishedAt || '').slice(0, 10);
        return d > latest ? d : latest;
      },
      '',
    );
    const latestGuideUpdate = HIMALAYAN_GUIDES.reduce<string>(
      (latest, g) => {
        const d = (g.publishedAt || '').slice(0, 10);
        return d > latest ? d : latest;
      },
      '',
    );
    const contentRefreshDate = '2026-12-30';
    const maxIso = (a: string, b: string) => (a >= b ? a : b);
    const catalogDateStr = maxIso(latestCatalogUpdate ? latestCatalogUpdate.slice(0, 10) : contentRefreshDate, contentRefreshDate);
    const catalogLastmod = `<lastmod>${escapeXml(catalogDateStr)}</lastmod>`;
    const blogLastmod = `<lastmod>${escapeXml(maxIso(latestBlogUpdate, catalogDateStr))}</lastmod>`;
    const guideLastmod = `<lastmod>${escapeXml(maxIso(latestGuideUpdate, contentRefreshDate))}</lastmod>`;

    const realCatalogForHubs = listProducts(db, { excludeDemo: true, pageSize: 200 }).items.filter(
      (p) => !p.isDemo && p.stock > 0,
    );
    const intentHubEntries = INTENT_HUBS.filter(
      (hub) => !hub.cityMeta && matchProductsForHub(hub, realCatalogForHubs).length >= 3,
    ).map((hub) => {
      const imgTag = hub.heroImage
        ? `<image:image><image:loc>${escapeXml(toAbsolute(base, hub.heroImage))}</image:loc></image:image>`
        : '';
      return `<url><loc>${escapeXml(base + hub.path)}</loc>${catalogLastmod}<changefreq>weekly</changefreq><priority>${hub.priority}</priority>${imgTag}</url>`;
    });

    const staticUrlEntries = [
      ...staticEntries.map((entry) => {
        const lm =
          entry.path === '/blog'
            ? blogLastmod
            : entry.path === '/guides'
              ? guideLastmod
              : catalogLastmod;
        return `<url><loc>${escapeXml(base + entry.path)}</loc>${lm}<changefreq>${entry.changefreq}</changefreq><priority>${entry.priority}</priority></url>`;
      }),
      ...intentHubEntries,
      ...activeRegions.map((region) => {
        const hasStock = (region.productCount ?? 0) > 0;
        const imgTag = region.heroImage
          ? `<image:image><image:loc>${escapeXml(toAbsolute(base, region.heroImage))}</image:loc></image:image>`
          : '';
        return `<url><loc>${escapeXml(`${base}/regions/${region.slug}`)}</loc><lastmod>${contentRefreshDate}</lastmod><changefreq>${hasStock ? 'weekly' : 'monthly'}</changefreq><priority>${hasStock ? '0.80' : '0.50'}</priority>${imgTag}</url>`;
      }),
      ...activeCrafts.map((craft) => {
        const hasStock = (craft.productCount ?? 0) > 0;
        const imgTag = craft.heroImage
          ? `<image:image><image:loc>${escapeXml(toAbsolute(base, craft.heroImage))}</image:loc></image:image>`
          : '';
        return `<url><loc>${escapeXml(`${base}/crafts/${craft.slug}`)}</loc><lastmod>${contentRefreshDate}</lastmod><changefreq>${hasStock ? 'weekly' : 'monthly'}</changefreq><priority>${hasStock ? '0.80' : '0.50'}</priority>${imgTag}</url>`;
      }),
      ...validCombos.map(
        (combo) =>
          `<url><loc>${escapeXml(`${base}/regions/${combo.region.slug}/${combo.subjectSlug}`)}</loc><lastmod>${catalogDateStr}</lastmod><changefreq>weekly</changefreq><priority>0.80</priority></url>`,
      ),
      ...categories.map((category) => {
        const lmDate = maxIso(category.last_updated ? category.last_updated.slice(0, 10) : '', contentRefreshDate);
        return `<url><loc>${escapeXml(`${base}/categories/${category.slug}`)}</loc><lastmod>${escapeXml(lmDate)}</lastmod><changefreq>daily</changefreq><priority>0.90</priority></url>`;
      }),
      ...campaigns.map(
        (campaign) =>
          `<url><loc>${escapeXml(`${base}/offers/${campaign.slug}`)}</loc><lastmod>${catalogDateStr}</lastmod><changefreq>daily</changefreq><priority>0.8</priority></url>`,
      ),
      ...sellers.map((seller) => {
        const lastmod = seller.updated_at ? `<lastmod>${escapeXml(seller.updated_at.slice(0, 10))}</lastmod>` : `<lastmod>${contentRefreshDate}</lastmod>`;
        const imgUrl = seller.cover_url ?? seller.logo_url;
        const imgTag = imgUrl
          ? `<image:image><image:loc>${escapeXml(toAbsolute(base, imgUrl))}</image:loc></image:image>`
          : '';
        return `<url><loc>${escapeXml(`${base}/makers/${seller.slug}`)}</loc>${lastmod}<changefreq>weekly</changefreq><priority>0.7</priority>${imgTag}</url>`;
      }),
      ...policyPaths.map((key) => {
        const policyLastUpdated = parseHumanDateToIso(
          DEFAULT_CONTENT.policies[key]?.lastUpdated,
          contentRefreshDate,
        );
        return `<url><loc>${escapeXml(`${base}/policies/${key}`)}</loc><lastmod>${escapeXml(policyLastUpdated)}</lastmod><changefreq>monthly</changefreq><priority>0.4</priority></url>`;
      }),
    ];

    const productUrlEntries = products.map((product) => {
      const imgs = productImagesById.get(product.id) ?? [];
      const imgTags = imgs
        .map(
          (img) =>
            `<image:image><image:loc>${escapeXml(toAbsolute(base, img.url))}</image:loc></image:image>`,
        )
        .join('');
      return `<url><loc>${escapeXml(`${base}/shop/${product.slug}`)}</loc><lastmod>${escapeXml(product.updated_at.slice(0, 10))}</lastmod><changefreq>daily</changefreq><priority>0.85</priority>${imgTags}</url>`;
    });

    const editorialUrlEntries = [
      ...listBlogPosts(db)
        .filter((post) => !post.seoNoindex)
        .map((post) => {
          const fullImg = toAbsolute(base, post.coverImage);
          const lastmod = (post.updatedAt || post.publishedAt).slice(0, 10);
          return `<url><loc>${escapeXml(`${base}/blog/${post.slug}`)}</loc><lastmod>${escapeXml(lastmod)}</lastmod><changefreq>weekly</changefreq><priority>0.80</priority><image:image><image:loc>${escapeXml(fullImg)}</image:loc></image:image></url>`;
        }),
      ...HIMALAYAN_GUIDES.map((guide) => {
        const fullImg = toAbsolute(base, guide.coverImage);
        return `<url><loc>${escapeXml(`${base}/guides/${guide.slug}`)}</loc><lastmod>${escapeXml(guide.publishedAt)}</lastmod><changefreq>monthly</changefreq><priority>0.55</priority><image:image><image:loc>${escapeXml(fullImg)}</image:loc></image:image></url>`;
      }),
    ];

    return { staticUrlEntries, productUrlEntries, editorialUrlEntries };
  };

  router.get('/sitemap.xml', (req, res) => {
    const base = resolveSitemapBase(req);
    const { payload: xmlPayload } = getOrComputeCachedString(
      db,
      `sitemap:${base}`,
      () => {
        const { staticUrlEntries, productUrlEntries, editorialUrlEntries } = buildSitemapSections(base);
        const totalUrlCount = staticUrlEntries.length + productUrlEntries.length + editorialUrlEntries.length;
        if (totalUrlCount > 2500) {
          return `<?xml version="1.0" encoding="UTF-8"?><sitemapindex xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"><sitemap><loc>${escapeXml(`${base}/sitemap-core.xml`)}</loc></sitemap><sitemap><loc>${escapeXml(`${base}/sitemap-products.xml`)}</loc></sitemap><sitemap><loc>${escapeXml(`${base}/sitemap-editorial.xml`)}</loc></sitemap></sitemapindex>`;
        }
        return wrapUrlset([...staticUrlEntries, ...productUrlEntries, ...editorialUrlEntries]);
      },
      60_000,
    );

    res
      .type('application/xml')
      .set('Cache-Control', 'public, max-age=300, s-maxage=3600')
      .send(xmlPayload);
  });

  for (const section of [
    { route: '/sitemap-core.xml', key: 'staticUrlEntries' },
    { route: '/sitemap-products.xml', key: 'productUrlEntries' },
    { route: '/sitemap-editorial.xml', key: 'editorialUrlEntries' },
  ] as const) {
    router.get(section.route, (req, res) => {
      const base = resolveSitemapBase(req);
      const { payload } = getOrComputeCachedString(
        db,
        `sitemap:${section.route}:${base}`,
        () => wrapUrlset(buildSitemapSections(base)[section.key]),
        60_000,
      );
      res.type('application/xml').set('Cache-Control', 'public, max-age=300, s-maxage=3600').send(payload);
    });
  }

  router.get('/feeds/google-merchant.xml', (req, res) => {
    const base = resolveSitemapBase(req);
    const { payload: feedXml } = getOrComputeCachedString(
      db,
      `merchant-feed:${base}`,
      () => {

    const rows = queryAll<{
      id: string;
      slug: string;
      name: string;
      short_description: string;
      description: string;
      price_paise: number;
      promo_price_paise: number | null;
      sku: string;
      weight_g: number | null;
      fulfilment_method: string | null;
      shipping_config_json: string | null;
      region: string | null;
      craft_type: string | null;
      origin_place: string | null;
      variants_json: string | null;
      origin_verified: number;
      materials: string | null;
      dimensions: string | null;
      stock: number;
      seller_name: string;
      category_name: string;
      category_slug: string;
    }>(
      db,
      `SELECT p.id, p.slug, p.name, p.short_description, p.description, p.price_paise,
              p.sku, p.weight_g, p.fulfilment_method, p.shipping_config_json,
              COALESCE(NULLIF(p.region, ''), s.region) AS region,
              p.craft_type, p.origin_place, p.variants_json,
              p.origin_verified, p.materials, p.dimensions,
              acp.promo_price_paise,
              i.quantity - i.reserved_quantity AS stock,
              s.business_name AS seller_name,
              c.name AS category_name, c.slug AS category_slug
         FROM products p
         JOIN seller_profiles s ON s.id = p.seller_id
         LEFT JOIN users u ON u.id = s.user_id
         JOIN categories c ON c.id = p.category_id
         JOIN inventory i ON i.product_id = p.id
         LEFT JOIN active_campaign_prices acp ON acp.product_id = p.id
        WHERE p.status = 'approved'
          AND COALESCE(p.seo_noindex, 0) = 0
          AND s.status = 'approved'
          AND s.store_status = 'active'
          AND p.price_paise > 0
          AND NOT ${DEMO_PRODUCT_SQL}
        ORDER BY p.is_featured DESC, p.updated_at DESC`,
    );

    const imagesByProduct = new Map<string, string[]>();
    if (rows.length > 0) {
      const imgRows = queryAll<{ product_id: string; url: string }>(
        db,
        `SELECT product_id, url
           FROM product_images
          WHERE product_id IN (${rows.map(() => '?').join(',')})
          ORDER BY sort_order ASC`,
        ...rows.map((r) => r.id),
      );
      for (const img of imgRows) {
        const list = imagesByProduct.get(img.product_id) ?? [];
        list.push(toAbsolute(base, img.url));
        imagesByProduct.set(img.product_id, list);
      }
    }

    const campaignMetaByProduct = new Map<string, { name: string; startsAt: string | null; endsAt: string | null }>();
    const promoIds = rows.filter((r) => r.promo_price_paise !== null && r.promo_price_paise < r.price_paise).map((r) => r.id);
    if (promoIds.length > 0) {
      const campRows = queryAll<{
        product_id: string;
        name: string;
        starts_at: string | null;
        ends_at: string | null;
      }>(
        db,
        `SELECT cp.product_id, c.name, c.starts_at, c.ends_at
           FROM campaign_products cp
           JOIN campaigns c ON c.id = cp.campaign_id
          WHERE cp.product_id IN (${promoIds.map(() => '?').join(',')})
            AND c.status = 'active'
            AND (c.starts_at IS NULL OR c.starts_at <= strftime('%Y-%m-%dT%H:%M:%fZ','now'))
            AND (c.ends_at IS NULL OR c.ends_at >= strftime('%Y-%m-%dT%H:%M:%fZ','now'))
          ORDER BY cp.promo_price_paise ASC`,
        ...promoIds,
      );
      for (const c of campRows) {
        if (!campaignMetaByProduct.has(c.product_id)) {
          campaignMetaByProduct.set(c.product_id, { name: c.name, startsAt: c.starts_at, endsAt: c.ends_at });
        }
      }
    }

    const skuCounts = new Map<string, number>();
    for (const row of rows) {
      const normalizedSku = (row.sku || '').trim().toLowerCase();
      if (normalizedSku) skuCounts.set(normalizedSku, (skuCounts.get(normalizedSku) ?? 0) + 1);
    }

    const itemsXml = rows
      .map((row) => {
        const imgs = imagesByProduct.get(row.id) ?? [];
        const primaryImage = imgs[0] ?? `${base}/images/home/kalpa-dawn-1100.jpg`;
        const additionalImages = imgs.slice(1, 11);
        const hasPromo = row.promo_price_paise !== null && row.promo_price_paise < row.price_paise;
        let customOwnShippingPaise: number | null = null;
        if (row.fulfilment_method === 'OWN_DELIVERY' && row.shipping_config_json) {
          try {
            const cfg = JSON.parse(row.shipping_config_json) as { deliveryChargePaise?: unknown };
            if (
              typeof cfg.deliveryChargePaise === 'number' &&
              Number.isFinite(cfg.deliveryChargePaise) &&
              cfg.deliveryChargePaise >= 0
            ) {
              customOwnShippingPaise = Math.round(cfg.deliveryChargePaise);
            }
          } catch {
            // fallback to standard threshold rate if config JSON is unparseable
          }
        }
        const formatServiceLabel = (shippingPaise: number): string => {
          const rateLabel = (shippingPaise / 100).toFixed(shippingPaise % 100 === 0 ? 0 : 2);
          if (customOwnShippingPaise !== null) {
            return shippingPaise === 0 ? 'Own Delivery' : `Own Delivery (${rateLabel} INR)`;
          }
          return shippingPaise === 0 ? 'Free Standard Shipping' : 'Standard Shipping';
        };
        const description =
          cleanSeoText(row.description, 5000) ||
          cleanSeoText(row.short_description, 5000) ||
          buildProductFallbackDescription({
            name: row.name,
            categorySlug: row.category_slug,
            categoryName: row.category_name,
            originPlace: row.origin_place,
            region: row.region,
            materials: row.materials,
            dimensions: row.dimensions,
            originVerified: row.origin_verified === 1,
            fulfilmentMethod: row.fulfilment_method,
          });
        const googleCat = GOOGLE_PRODUCT_CATEGORIES[row.category_slug];
        const campaignMeta = campaignMetaByProduct.get(row.id);

        const rawSku = (row.sku || '').trim();
        const isDuplicateSku = rawSku ? (skuCounts.get(rawSku.toLowerCase()) ?? 0) > 1 : false;
        const merchantId =
          rawSku && !isDuplicateSku
            ? rawSku.slice(0, 50)
            : rawSku
              ? `${rawSku.slice(0, 30)}-${row.id.replace(/[^A-Za-z0-9]/g, '').slice(-12)}`.slice(0, 50)
              : row.id.slice(0, 50);

        const variants = parseProductVariants(row.variants_json);
        const buildFeedItem = (opts: {
          itemId: string;
          itemGroupId?: string;
          title: string;
          basePricePaise: number;
          salePricePaise: number | null;
          inStock: boolean;
          color?: string | null;
          size?: string | null;
          material?: string | null;
        }) => {
          const effectiveItemPrice =
            opts.salePricePaise !== null && opts.salePricePaise < opts.basePricePaise
              ? opts.salePricePaise
              : opts.basePricePaise;
          const shippingPaise = customOwnShippingPaise !== null ? customOwnShippingPaise : shippingFor(effectiveItemPrice);
          const parts = [
            `<g:id>${escapeXml(opts.itemId.slice(0, 50))}</g:id>`,
            ...(opts.itemGroupId ? [`<g:item_group_id>${escapeXml(opts.itemGroupId.slice(0, 50))}</g:item_group_id>`] : []),
            `<g:title>${escapeXml(opts.title.slice(0, 150))}</g:title>`,
            `<g:description>${escapeXml(description)}</g:description>`,
            `<g:link>${escapeXml(`${base}/shop/${row.slug}`)}</g:link>`,
            `<g:image_link>${escapeXml(primaryImage)}</g:image_link>`,
            ...additionalImages.map((img) => `<g:additional_image_link>${escapeXml(img)}</g:additional_image_link>`),
            `<g:condition>new</g:condition>`,
            `<g:availability>${opts.inStock ? 'in_stock' : 'out_of_stock'}</g:availability>`,
            `<g:price>${(opts.basePricePaise / 100).toFixed(2)} INR</g:price>`,
            ...(opts.salePricePaise !== null && opts.salePricePaise < opts.basePricePaise
              ? [`<g:sale_price>${(opts.salePricePaise / 100).toFixed(2)} INR</g:sale_price>`]
              : []),
            ...(opts.salePricePaise !== null &&
            opts.salePricePaise < opts.basePricePaise &&
            campaignMeta?.startsAt &&
            campaignMeta?.endsAt
              ? [
                  `<g:sale_price_effective_date>${escapeXml(
                    `${formatIsoNoMs(campaignMeta.startsAt)}/${formatIsoNoMs(campaignMeta.endsAt)}`,
                  )}</g:sale_price_effective_date>`,
                ]
              : []),
            `<g:brand>Dear Hills</g:brand>`,
            `<g:mpn>${escapeXml(opts.itemId.slice(0, 70))}</g:mpn>`,
            `<g:identifier_exists>false</g:identifier_exists>`,
            `<g:product_type>${escapeXml(row.category_name)}</g:product_type>`,
            ...(googleCat ? [`<g:google_product_category>${escapeXml(googleCat)}</g:google_product_category>`] : []),
            ...(opts.color ? [`<g:color>${escapeXml(opts.color.slice(0, 100))}</g:color>`] : []),
            ...(opts.size ? [`<g:size>${escapeXml(opts.size.slice(0, 100))}</g:size>`] : []),
            ...(opts.material ? [`<g:material>${escapeXml(opts.material.slice(0, 200))}</g:material>`] : []),
            `<g:shipping><g:country>IN</g:country><g:service>${escapeXml(formatServiceLabel(shippingPaise))}</g:service><g:price>${(shippingPaise / 100).toFixed(2)} INR</g:price></g:shipping>`,
            ...(row.weight_g && row.weight_g >= 20 ? [`<g:shipping_weight>${row.weight_g} g</g:shipping_weight>`] : []),
            ...(row.region ? [`<g:custom_label_0>${escapeXml(row.region)}</g:custom_label_0>`] : []),
            `<g:custom_label_1>${escapeXml(row.craft_type || row.category_name)}</g:custom_label_1>`,
            `<g:custom_label_2>${escapeXml(row.seller_name)}</g:custom_label_2>`,
          ];
          return `<item>${parts.join('')}</item>`;
        };

        if (variants.length > 1) {
          return variants
            .map((variant) => {
              const delta = variant.priceDeltaPaise || 0;
              const basePricePaise = Math.max(100, row.price_paise + delta);
              const salePricePaise = hasPromo ? Math.max(100, row.promo_price_paise! + delta) : null;
              const suffix = (variant.skuSuffix || variant.id).replace(/[^A-Za-z0-9_-]/g, '');
              const variantId = `${merchantId.slice(0, 34)}-${suffix}`.slice(0, 50);
              return buildFeedItem({
                itemId: variantId,
                itemGroupId: merchantId,
                title: `${row.name} (${variant.label})`,
                basePricePaise,
                salePricePaise,
                inStock: row.stock > 0 && variant.available !== false,
                color: variant.color,
                size: variant.size,
                material: variant.material,
              });
            })
            .join('');
        }

        const singleVariant = variants[0];
        return buildFeedItem({
          itemId: merchantId,
          title: row.name,
          basePricePaise: row.price_paise,
          salePricePaise: hasPromo ? row.promo_price_paise! : null,
          inStock: row.stock > 0 && (singleVariant ? singleVariant.available !== false : true),
          color: singleVariant?.color ?? null,
          size: singleVariant?.size ?? null,
          material: singleVariant?.material ?? null,
        });
      })
      .join('');

        const feedXml = `<?xml version="1.0" encoding="UTF-8"?><rss xmlns:g="http://base.google.com/ns/1.0" version="2.0"><channel><title>DEAR HILLS — Himalayan Harvests, Winter Wear &amp; Handmade Goods Feed</title><link>${escapeXml(base)}</link><description>Curated marketplace for Himachali regional produce, winter woollens, and Indian handmade crafts and gifts.</description>${itemsXml}</channel></rss>`;
        return feedXml;
      },
      60_000,
    );

    res
      .type('application/xml')
      .set('Cache-Control', 'public, max-age=900, s-maxage=3600')
      .send(feedXml);
  });

  router.get('/rss.xml', (req, res) => {
    const base = resolveSitemapBase(req);
    const { payload: rssXml } = getOrComputeCachedString(
      db,
      `rss:${base}`,
      () => {
        const items = [
          ...listBlogPosts(db)
            .filter((post) => !post.seoNoindex)
            .map((post) => ({
              title: post.title,
              link: `${base}/blog/${post.slug}`,
              guid: `${base}/blog/${post.slug}`,
              description: post.summary,
              category: post.category,
              pubDate: new Date(post.publishedAt).toUTCString(),
              ts: Date.parse(post.publishedAt) || 0,
              image: toAbsolute(base, post.coverImage),
            })),
          ...HIMALAYAN_GUIDES.map((guide) => ({
            title: guide.title,
            link: `${base}/guides/${guide.slug}`,
            guid: `${base}/guides/${guide.slug}`,
            description: guide.summary,
            category: guide.category,
            pubDate: new Date(guide.publishedAt).toUTCString(),
            ts: Date.parse(guide.publishedAt) || 0,
            image: toAbsolute(base, guide.coverImage),
          })),
        ].sort((a, b) => b.ts - a.ts);

        const itemsXml = items
          .map(
            (item) =>
              `<item><title>${escapeXml(item.title)}</title><link>${escapeXml(item.link)}</link><guid isPermaLink="true">${escapeXml(item.guid)}</guid><pubDate>${escapeXml(item.pubDate)}</pubDate><category>${escapeXml(item.category)}</category><description>${escapeXml(item.description)}</description><enclosure url="${escapeXml(item.image)}" type="image/jpeg" /></item>`,
          )
          .join('');

        return `<?xml version="1.0" encoding="UTF-8"?><rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom"><channel><title>DEAR HILLS Mountain Journal &amp; Buying Guides</title><link>${escapeXml(base)}/blog</link><atom:link href="${escapeXml(base)}/rss.xml" rel="self" type="application/rss+xml" /><description>Evergreen buying guides, gifting inspiration, winter care notes, and authentic harvest dispatches from Himachal Pradesh.</description><language>en-in</language>${itemsXml}</channel></rss>`;
      },
      60_000,
    );

    res
      .type('application/rss+xml; charset=utf-8')
      .set('Cache-Control', 'public, max-age=600, s-maxage=3600')
      .send(rssXml);
  });

  router.get('/llms.txt', (req, res) => {
    const base = resolveSitemapBase(req);
    sendCachedPublicResponse(req, res, db, `llms:${base}`, () => buildLlmsTxt(db, base), {
      ttlMs: 60_000,
      contentType: 'text/markdown; charset=utf-8',
      cacheControl: 'public, max-age=300, stale-while-revalidate=600',
    });
  });

  router.get('/llms-full.txt', (req, res) => {
    const base = resolveSitemapBase(req);
    sendCachedPublicResponse(req, res, db, `llms-full:${base}`, () => buildLlmsFullTxt(db, base), {
      ttlMs: 60_000,
      contentType: 'text/markdown; charset=utf-8',
      cacheControl: 'public, max-age=300, stale-while-revalidate=600',
    });
  });

  router.get('/robots.txt', (req, res) => {
    const base = resolveSitemapBase(req);
    res
      .type('text/plain; charset=utf-8')
      .set('Cache-Control', 'public, max-age=86400')
      .send(buildRobotsTxt(base));
  });

  if (env.seo.indexNowKey && /^[a-zA-Z0-9-]{8,128}$/.test(env.seo.indexNowKey)) {
    router.get(`/${env.seo.indexNowKey}.txt`, (_req, res) => {
      res
        .type('text/plain; charset=utf-8')
        .set('Cache-Control', 'public, max-age=86400')
        .send(env.seo.indexNowKey);
    });
  }

  return router;
}
