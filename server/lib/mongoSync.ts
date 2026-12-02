import crypto from 'node:crypto';
import { MongoClient } from 'mongodb';
import { env } from '../env.js';
import { queryAll, type Db } from '../db.js';
import { appLogger } from '../core/telemetry/logger.js';

export interface MongoCollectionTarget {
  bulkWrite(operations: Array<Record<string, unknown>>, options?: { ordered?: boolean }): Promise<unknown>;
  deleteMany(filter: Record<string, unknown>): Promise<unknown>;
  createIndex(indexSpec: Record<string, 1 | -1>, options?: { unique?: boolean }): Promise<unknown>;
}

export interface MongoDatabaseTarget {
  collection(name: string): MongoCollectionTarget;
}

export interface MongoSyncSnapshots {
  categories: Array<Record<string, unknown>>;
  products: Array<Record<string, unknown>>;
  sellers: Array<Record<string, unknown>>;
  blog_posts: Array<Record<string, unknown>>;
  campaigns: Array<Record<string, unknown>>;
  regions: Array<Record<string, unknown>>;
  crafts: Array<Record<string, unknown>>;
  orders: Array<Record<string, unknown>>;
}

export type MongoSyncCollectionName = keyof MongoSyncSnapshots | 'sync_metadata';

export interface MongoSyncStatus {
  configured: boolean;
  dbName: string;
  connected: boolean;
  syncing: boolean;
  lastSyncedAt: string | null;
  lastDurationMs: number | null;
  lastFingerprint: string | null;
  lastError: string | null;
  counts: Record<string, number>;
}

const state: MongoSyncStatus = {
  configured: env.mongodb.configured,
  dbName: env.mongodb.dbName,
  connected: false,
  syncing: false,
  lastSyncedAt: null,
  lastDurationMs: null,
  lastFingerprint: null,
  lastError: null,
  counts: {},
};

let sharedClient: MongoClient | null = null;
let sharedIndexesReady = false;
let syncTimer: ReturnType<typeof setInterval> | null = null;
let debouncedTimer: ReturnType<typeof setTimeout> | null = null;
let inFlightSync: Promise<MongoSyncStatus> | null = null;

function safeJsonParse<T>(raw: string | null | undefined, fallback: T): T {
  if (!raw || typeof raw !== 'string') return fallback;
  try {
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function parseShippingLocation(raw: string | null | undefined): {
  city: string | null;
  state: string | null;
  pincode: string | null;
} {
  const parsed = safeJsonParse<Record<string, unknown> | null>(raw, null);
  if (!parsed || typeof parsed !== 'object') {
    return { city: null, state: null, pincode: null };
  }
  return {
    city: typeof parsed.city === 'string' && parsed.city.trim() ? parsed.city.trim() : null,
    state: typeof parsed.state === 'string' && parsed.state.trim() ? parsed.state.trim() : null,
    pincode: typeof parsed.pincode === 'string' && parsed.pincode.trim() ? parsed.pincode.trim() : null,
  };
}

/**
 * Extract privacy-safe, query-ready document snapshots from SQLite without
 * leaking passwords, TOTP MFA secrets, session tokens, private KYC docs, or payout keys.
 */
export function buildMongoSnapshots(db: Db, syncedAt = new Date().toISOString()): MongoSyncSnapshots {
  const categoriesRows = queryAll<{
    id: string;
    name: string;
    slug: string;
    parent_id: string | null;
    description: string | null;
    image_url: string | null;
    seo_title: string | null;
    seo_meta_description: string | null;
    primary_keyword: string | null;
    seo_intro_copy: string | null;
    sort_order: number;
    is_active: number;
    created_at: string;
    product_count: number;
  }>(
    db,
    `SELECT c.id, c.name, c.slug, c.parent_id, c.description, c.image_url,
            c.seo_title, c.seo_meta_description, c.primary_keyword, c.seo_intro_copy,
            c.sort_order, c.is_active, c.created_at,
            COUNT(CASE WHEN p.status = 'approved' THEN 1 END) AS product_count
       FROM categories c
       LEFT JOIN products p ON p.category_id = c.id
      GROUP BY c.id
      ORDER BY c.sort_order ASC, c.name ASC`,
  );

  const productImagesById = new Map<string, Array<{ id: string; url: string; alt: string; credit: string | null; sortOrder: number }>>();
  for (const row of queryAll<{
    id: string;
    product_id: string;
    url: string;
    alt: string;
    credit: string | null;
    sort_order: number;
  }>(db, 'SELECT id, product_id, url, alt, credit, sort_order FROM product_images ORDER BY sort_order ASC')) {
    const list = productImagesById.get(row.product_id) ?? [];
    list.push({
      id: row.id,
      url: row.url,
      alt: row.alt,
      credit: row.credit,
      sortOrder: row.sort_order,
    });
    productImagesById.set(row.product_id, list);
  }

  const productRows = queryAll<{
    id: string;
    sku: string;
    name: string;
    slug: string;
    short_description: string;
    description: string;
    price_paise: number;
    compare_at_price_paise: number | null;
    unit: string;
    weight_g: number | null;
    dimensions: string | null;
    fulfilment_method: string;
    handling_days: number;
    availability_policy: string;
    max_order_quantity: number;
    variants_json: string | null;
    materials: string | null;
    care_instructions: string | null;
    food_info: string | null;
    attributes: string | null;
    origin_place: string | null;
    origin_verified: number;
    region: string | null;
    region_slug: string | null;
    craft_type: string | null;
    craft_slug: string | null;
    technique: string | null;
    gi_tagged: number;
    gi_name: string | null;
    seo_title: string | null;
    seo_meta_description: string | null;
    primary_keyword: string | null;
    seo_noindex: number;
    status: string;
    is_featured: number;
    is_demo: number;
    published_at: string | null;
    created_at: string;
    updated_at: string;
    category_id: string;
    category_slug: string | null;
    category_name: string | null;
    seller_id: string;
    seller_slug: string | null;
    seller_name: string | null;
    stock_qty: number | null;
    reserved_qty: number | null;
  }>(
    db,
    `SELECT p.id, p.sku, p.name, p.slug, p.short_description, p.description,
            p.price_paise, p.compare_at_price_paise, p.unit, p.weight_g, p.dimensions,
            p.fulfilment_method, p.handling_days, p.availability_policy, p.max_order_quantity,
            p.variants_json, p.materials, p.care_instructions, p.food_info, p.attributes,
            p.origin_place, p.origin_verified, p.region, p.region_slug,
            p.craft_type, p.craft_slug, p.technique, p.gi_tagged, p.gi_name,
            p.seo_title, p.seo_meta_description, p.primary_keyword, p.seo_noindex,
            p.status, p.is_featured, p.is_demo, p.published_at, p.created_at, p.updated_at,
            p.category_id, c.slug AS category_slug, c.name AS category_name,
            p.seller_id, s.slug AS seller_slug, s.business_name AS seller_name,
            COALESCE(inv.quantity, 0) AS stock_qty,
            COALESCE(inv.reserved_quantity, 0) AS reserved_qty
       FROM products p
       LEFT JOIN categories c ON c.id = p.category_id
       LEFT JOIN seller_profiles s ON s.id = p.seller_id
       LEFT JOIN inventory inv ON inv.product_id = p.id
      ORDER BY p.created_at DESC`,
  );

  const sellerRows = queryAll<{
    id: string;
    business_name: string;
    slug: string;
    seller_type: string;
    seller_category: string | null;
    tagline: string | null;
    story: string | null;
    craft_specialty: string | null;
    region: string | null;
    village: string | null;
    logo_url: string | null;
    cover_url: string | null;
    status: string;
    store_status: string;
    payout_status: string;
    commission_rate_bp: number | null;
    approved_at: string | null;
    verified_at: string | null;
    created_at: string;
    updated_at: string;
    product_count: number;
  }>(
    db,
    `SELECT s.id, s.business_name, s.slug, s.seller_type, s.seller_category,
            s.tagline, s.story, s.craft_specialty, s.region, s.village,
            s.logo_url, s.cover_url, s.status, s.store_status, s.payout_status,
            s.commission_rate_bp, s.approved_at, s.verified_at, s.created_at, s.updated_at,
            COUNT(CASE WHEN p.status = 'approved' THEN 1 END) AS product_count
       FROM seller_profiles s
       LEFT JOIN products p ON p.seller_id = s.id
      GROUP BY s.id
      ORDER BY s.created_at DESC`,
  );

  const blogRows = queryAll<{
    id: string;
    slug: string;
    title: string;
    meta_title: string;
    meta_description: string;
    primary_keyword: string | null;
    category: string;
    author_name: string;
    author_role: string;
    published_at: string;
    read_time: string;
    cover_image: string;
    cover_alt: string;
    summary: string;
    content: string;
    related_product_slugs_json: string;
    related_category_slugs_json: string;
    tags_json: string;
    faqs_json: string;
    status: string;
    is_featured: number;
    seo_noindex: number;
    created_at: string;
    updated_at: string;
  }>(db, 'SELECT * FROM blog_posts ORDER BY published_at DESC');

  const campaignProductMap = new Map<string, Array<{ productId: string; promoPricePaise: number }>>();
  for (const row of queryAll<{ campaign_id: string; product_id: string; promo_price_paise: number }>(
    db,
    'SELECT campaign_id, product_id, promo_price_paise FROM campaign_products',
  )) {
    const list = campaignProductMap.get(row.campaign_id) ?? [];
    list.push({ productId: row.product_id, promoPricePaise: row.promo_price_paise });
    campaignProductMap.set(row.campaign_id, list);
  }

  const campaignRows = queryAll<{
    id: string;
    name: string;
    slug: string;
    description: string;
    poster_url: string | null;
    status: string;
    starts_at: string | null;
    ends_at: string | null;
    max_discount_bp: number;
    created_at: string;
    updated_at: string;
  }>(db, 'SELECT id, name, slug, description, poster_url, status, starts_at, ends_at, max_discount_bp, created_at, updated_at FROM campaigns ORDER BY created_at DESC');

  const regionRows = queryAll<{
    id: string;
    name: string;
    slug: string;
    short_name: string;
    intro_text: string;
    hero_image: string | null;
    famous_crafts_json: string;
    famous_foods_json: string;
    sort_order: number;
    is_active: number;
    updated_at: string;
  }>(db, 'SELECT * FROM regions ORDER BY sort_order ASC');

  const craftRows = queryAll<{
    id: string;
    name: string;
    slug: string;
    intro_text: string;
    history: string;
    how_to_identify: string;
    hero_image: string | null;
    sort_order: number;
    is_active: number;
    updated_at: string;
  }>(db, 'SELECT * FROM crafts ORDER BY sort_order ASC');

  const itemsByOrderId = new Map<string, Array<Record<string, unknown>>>();
  for (const item of queryAll<{
    id: string;
    order_id: string;
    seller_order_id: string;
    product_id: string;
    seller_id: string;
    name: string;
    sku: string;
    unit_price_paise: number;
    quantity: number;
    line_subtotal_paise: number;
    commission_paise: number;
    seller_earning_paise: number;
    fulfilment_method: string;
    variant_label: string | null;
    status: string;
  }>(
    db,
    `SELECT id, order_id, seller_order_id, product_id, seller_id, name, sku,
            unit_price_paise, quantity, line_subtotal_paise, commission_paise,
            seller_earning_paise, fulfilment_method, variant_label, status
       FROM order_items`,
  )) {
    const list = itemsByOrderId.get(item.order_id) ?? [];
    list.push({
      id: item.id,
      sellerOrderId: item.seller_order_id,
      productId: item.product_id,
      sellerId: item.seller_id,
      name: item.name,
      sku: item.sku,
      unitPricePaise: item.unit_price_paise,
      quantity: item.quantity,
      lineSubtotalPaise: item.line_subtotal_paise,
      commissionPaise: item.commission_paise,
      sellerEarningPaise: item.seller_earning_paise,
      fulfilmentMethod: item.fulfilment_method,
      variantLabel: item.variant_label,
      status: item.status,
    });
    itemsByOrderId.set(item.order_id, list);
  }

  const orderRows = queryAll<{
    id: string;
    order_number: string;
    status: string;
    payment_method: string;
    subtotal_paise: number;
    discount_paise: number;
    shipping_paise: number;
    cod_fee_paise: number;
    tax_paise: number;
    total_paise: number;
    coupon_code: string | null;
    shipping_address: string;
    placed_at: string;
    confirmed_at: string | null;
    paid_at: string | null;
    cancelled_at: string | null;
    admin_dispatch_status: string | null;
    is_demo: number;
    created_at: string;
  }>(
    db,
    `SELECT id, order_number, status, payment_method, subtotal_paise, discount_paise,
            shipping_paise, cod_fee_paise, tax_paise, total_paise, coupon_code,
            shipping_address, placed_at, confirmed_at, paid_at, cancelled_at,
            admin_dispatch_status, is_demo, created_at
       FROM orders
      ORDER BY created_at DESC`,
  );

  return {
    categories: categoriesRows.map((c) => ({
      id: c.id,
      name: c.name,
      slug: c.slug,
      parentId: c.parent_id,
      description: c.description,
      imageUrl: c.image_url,
      seoTitle: c.seo_title,
      seoMetaDescription: c.seo_meta_description,
      primaryKeyword: c.primary_keyword,
      seoIntroCopy: c.seo_intro_copy,
      sortOrder: c.sort_order,
      isActive: c.is_active === 1,
      productCount: c.product_count,
      createdAt: c.created_at,
      syncedAt,
    })),
    products: productRows.map((p) => ({
      id: p.id,
      sku: p.sku,
      name: p.name,
      slug: p.slug,
      shortDescription: p.short_description,
      description: p.description,
      pricePaise: p.price_paise,
      compareAtPricePaise: p.compare_at_price_paise,
      unit: p.unit,
      weightG: p.weight_g,
      dimensions: p.dimensions,
      fulfilmentMethod: p.fulfilment_method,
      handlingDays: p.handling_days,
      availabilityPolicy: p.availability_policy,
      maxOrderQuantity: p.max_order_quantity,
      variants: safeJsonParse(p.variants_json, []),
      materials: p.materials,
      careInstructions: p.care_instructions,
      foodInfo: p.food_info,
      attributes: safeJsonParse(p.attributes, {}),
      originPlace: p.origin_place,
      originVerified: p.origin_verified === 1,
      region: p.region,
      regionSlug: p.region_slug,
      craftType: p.craft_type,
      craftSlug: p.craft_slug,
      technique: p.technique,
      giTagged: p.gi_tagged === 1,
      giName: p.gi_name,
      seoTitle: p.seo_title,
      seoMetaDescription: p.seo_meta_description,
      primaryKeyword: p.primary_keyword,
      seoNoindex: p.seo_noindex === 1,
      status: p.status,
      isFeatured: p.is_featured === 1,
      isDemo: p.is_demo === 1,
      categoryId: p.category_id,
      categorySlug: p.category_slug,
      categoryName: p.category_name,
      sellerId: p.seller_id,
      sellerSlug: p.seller_slug,
      sellerName: p.seller_name,
      stockQty: p.stock_qty ?? 0,
      reservedQty: p.reserved_qty ?? 0,
      images: productImagesById.get(p.id) ?? [],
      publishedAt: p.published_at,
      createdAt: p.created_at,
      updatedAt: p.updated_at,
      syncedAt,
    })),
    sellers: sellerRows.map((s) => ({
      id: s.id,
      businessName: s.business_name,
      slug: s.slug,
      sellerType: s.seller_type,
      sellerCategory: s.seller_category,
      tagline: s.tagline,
      story: s.story,
      craftSpecialty: s.craft_specialty,
      region: s.region,
      village: s.village,
      logoUrl: s.logo_url,
      coverUrl: s.cover_url,
      status: s.status,
      storeStatus: s.store_status,
      payoutStatus: s.payout_status,
      commissionRateBp: s.commission_rate_bp,
      productCount: s.product_count,
      approvedAt: s.approved_at,
      verifiedAt: s.verified_at,
      createdAt: s.created_at,
      updatedAt: s.updated_at,
      syncedAt,
    })),
    blog_posts: blogRows.map((b) => ({
      id: b.id,
      slug: b.slug,
      title: b.title,
      metaTitle: b.meta_title,
      metaDescription: b.meta_description,
      primaryKeyword: b.primary_keyword,
      category: b.category,
      authorName: b.author_name,
      authorRole: b.author_role,
      publishedAt: b.published_at,
      readTime: b.read_time,
      coverImage: b.cover_image,
      coverAlt: b.cover_alt,
      summary: b.summary,
      content: b.content,
      relatedProductSlugs: safeJsonParse(b.related_product_slugs_json, []),
      relatedCategorySlugs: safeJsonParse(b.related_category_slugs_json, []),
      tags: safeJsonParse(b.tags_json, []),
      faqs: safeJsonParse(b.faqs_json, []),
      status: b.status,
      isFeatured: b.is_featured === 1,
      seoNoindex: b.seo_noindex === 1,
      createdAt: b.created_at,
      updatedAt: b.updated_at,
      syncedAt,
    })),
    campaigns: campaignRows.map((c) => ({
      id: c.id,
      name: c.name,
      slug: c.slug,
      description: c.description,
      posterUrl: c.poster_url,
      status: c.status,
      startsAt: c.starts_at,
      endsAt: c.ends_at,
      maxDiscountBp: c.max_discount_bp,
      products: campaignProductMap.get(c.id) ?? [],
      createdAt: c.created_at,
      updatedAt: c.updated_at,
      syncedAt,
    })),
    regions: regionRows.map((r) => ({
      id: r.id,
      name: r.name,
      slug: r.slug,
      shortName: r.short_name,
      introText: r.intro_text,
      heroImage: r.hero_image,
      famousCrafts: safeJsonParse(r.famous_crafts_json, []),
      famousFoods: safeJsonParse(r.famous_foods_json, []),
      sortOrder: r.sort_order,
      isActive: r.is_active === 1,
      updatedAt: r.updated_at,
      syncedAt,
    })),
    crafts: craftRows.map((cr) => ({
      id: cr.id,
      name: cr.name,
      slug: cr.slug,
      introText: cr.intro_text,
      history: cr.history,
      howToIdentify: cr.how_to_identify,
      heroImage: cr.hero_image,
      sortOrder: cr.sort_order,
      isActive: cr.is_active === 1,
      updatedAt: cr.updated_at,
      syncedAt,
    })),
    orders: orderRows.map((o) => {
      const addr = parseShippingLocation(o.shipping_address);
      return {
        id: o.id,
        orderNumber: o.order_number,
        status: o.status,
        paymentMethod: o.payment_method,
        subtotalPaise: o.subtotal_paise,
        discountPaise: o.discount_paise,
        shippingPaise: o.shipping_paise,
        codFeePaise: o.cod_fee_paise,
        taxPaise: o.tax_paise,
        totalPaise: o.total_paise,
        couponCode: o.coupon_code,
        shippingCity: addr.city,
        shippingState: addr.state,
        shippingPincode: addr.pincode,
        isDemo: o.is_demo === 1,
        placedAt: o.placed_at,
        confirmedAt: o.confirmed_at,
        paidAt: o.paid_at,
        cancelledAt: o.cancelled_at,
        adminDispatchStatus: o.admin_dispatch_status,
        items: itemsByOrderId.get(o.id) ?? [],
        createdAt: o.created_at,
        syncedAt,
      };
    }),
  };
}

function fingerprintSnapshots(snapshots: MongoSyncSnapshots): string {
  const normalized = Object.fromEntries(
    Object.entries(snapshots).map(([key, docs]) => [
      key,
      (docs as Array<Record<string, unknown>>).map((doc) => {
        const copy = { ...doc };
        delete copy.syncedAt;
        return copy;
      }),
    ]),
  );
  return crypto.createHash('sha256').update(JSON.stringify(normalized)).digest('hex').slice(0, 16);
}

export async function ensureMongoIndexes(mongoDb: MongoDatabaseTarget): Promise<void> {
  await Promise.all([
    mongoDb.collection('categories').createIndex({ id: 1 }, { unique: true }),
    mongoDb.collection('categories').createIndex({ slug: 1 }, { unique: true }),
    mongoDb.collection('products').createIndex({ id: 1 }, { unique: true }),
    mongoDb.collection('products').createIndex({ slug: 1 }, { unique: true }),
    mongoDb.collection('products').createIndex({ categorySlug: 1 }),
    mongoDb.collection('sellers').createIndex({ id: 1 }, { unique: true }),
    mongoDb.collection('sellers').createIndex({ slug: 1 }, { unique: true }),
    mongoDb.collection('blog_posts').createIndex({ id: 1 }, { unique: true }),
    mongoDb.collection('blog_posts').createIndex({ slug: 1 }, { unique: true }),
    mongoDb.collection('campaigns').createIndex({ id: 1 }, { unique: true }),
    mongoDb.collection('regions').createIndex({ id: 1 }, { unique: true }),
    mongoDb.collection('crafts').createIndex({ id: 1 }, { unique: true }),
    mongoDb.collection('orders').createIndex({ id: 1 }, { unique: true }),
    mongoDb.collection('orders').createIndex({ orderNumber: 1 }, { unique: true }),
    mongoDb.collection('sync_metadata').createIndex({ id: 1 }, { unique: true }),
  ]);
}

async function upsertSnapshotCollection(
  mongoDb: MongoDatabaseTarget,
  collectionName: MongoSyncCollectionName,
  docs: Array<Record<string, unknown>>,
): Promise<void> {
  const collection = mongoDb.collection(collectionName);
  const ids = docs.map((d) => String(d.id));
  if (docs.length > 0) {
    await collection.bulkWrite(
      docs.map((doc) => ({
        updateOne: {
          filter: { id: doc.id },
          update: { $set: doc },
          upsert: true,
        },
      })),
      { ordered: false },
    );
  }
  await collection.deleteMany(ids.length > 0 ? { id: { $nin: ids } } : {});
}

async function getTargetMongoDb(overrideDb?: MongoDatabaseTarget): Promise<MongoDatabaseTarget | null> {
  if (overrideDb) return overrideDb;
  if (!env.mongodb.configured) return null;
  if (!sharedClient) {
    sharedClient = new MongoClient(env.mongodb.uri, {
      serverSelectionTimeoutMS: 5000,
      connectTimeoutMS: 5000,
      maxPoolSize: 5,
    });
    await sharedClient.connect();
    sharedIndexesReady = false;
  }
  return sharedClient.db(env.mongodb.dbName) as unknown as MongoDatabaseTarget;
}

export function getMongoSyncStatus(): MongoSyncStatus {
  return {
    ...state,
    configured: env.mongodb.configured,
    dbName: env.mongodb.dbName,
    counts: { ...state.counts },
  };
}

/**
 * Synchronize SQLite snapshots into MongoDB idempotently.
 * Skips network writes if `force !== true` and the snapshot fingerprint matches the last successful sync.
 */
export async function syncAllToMongo(
  sqliteDb: Db,
  options: { targetDb?: MongoDatabaseTarget; force?: boolean; reason?: string } = {},
): Promise<MongoSyncStatus> {
  if (inFlightSync) return inFlightSync;

  const run = async (): Promise<MongoSyncStatus> => {
    state.configured = env.mongodb.configured || Boolean(options.targetDb);
    state.dbName = env.mongodb.dbName;

    if (!options.targetDb && !env.mongodb.configured) {
      return getMongoSyncStatus();
    }

    const startedAt = Date.now();
    state.syncing = true;

    try {
      const syncedAt = new Date().toISOString();
      const snapshots = buildMongoSnapshots(sqliteDb, syncedAt);
      const fingerprint = fingerprintSnapshots(snapshots);

      if (!options.force && state.connected && state.lastFingerprint === fingerprint) {
        state.syncing = false;
        return getMongoSyncStatus();
      }

      const targetDb = await getTargetMongoDb(options.targetDb);
      if (!targetDb) {
        state.syncing = false;
        return getMongoSyncStatus();
      }

      if (!sharedIndexesReady || options.targetDb) {
        await ensureMongoIndexes(targetDb);
        if (!options.targetDb) sharedIndexesReady = true;
      }

      const entries = Object.entries(snapshots) as Array<[keyof MongoSyncSnapshots, Array<Record<string, unknown>>]>;
      for (const [name, docs] of entries) {
        await upsertSnapshotCollection(targetDb, name, docs);
      }

      const counts = Object.fromEntries(entries.map(([name, docs]) => [name, docs.length]));
      await targetDb.collection('sync_metadata').bulkWrite(
        [
          {
            updateOne: {
              filter: { id: 'dearhills_snapshot' },
              update: {
                $set: {
                  id: 'dearhills_snapshot',
                  source: 'sqlite',
                  dbName: env.mongodb.dbName,
                  reason: options.reason ?? 'periodic',
                  fingerprint,
                  counts,
                  syncedAt,
                },
              },
              upsert: true,
            },
          },
        ],
        { ordered: false },
      );

      state.connected = true;
      state.lastError = null;
      state.lastFingerprint = fingerprint;
      state.lastSyncedAt = syncedAt;
      state.lastDurationMs = Date.now() - startedAt;
      state.counts = counts;

      appLogger.info(
        `[MongoSync] Synced ${Object.entries(counts)
          .map(([k, v]) => `${k}=${v}`)
          .join(', ')} (${state.lastDurationMs}ms, reason=${options.reason ?? 'periodic'})`,
      );
    } catch (error) {
      state.connected = false;
      state.lastError = error instanceof Error ? error.message : String(error);
      appLogger.error(`[MongoSync] Sync failed: ${state.lastError}`);
    } finally {
      state.syncing = false;
    }

    return getMongoSyncStatus();
  };

  const promise = run().finally(() => {
    if (inFlightSync === promise) inFlightSync = null;
  });
  inFlightSync = promise;
  return promise;
}

/**
 * Trigger a debounced async MongoDB sync after database mutations (e.g. order/seller outbox events).
 */
export function scheduleMongoSync(db: Db, reason = 'mutation', delayMs = 500): void {
  if (!env.mongodb.configured) return;
  if (debouncedTimer) clearTimeout(debouncedTimer);
  debouncedTimer = setTimeout(() => {
    debouncedTimer = null;
    void syncAllToMongo(db, { reason });
  }, delayMs);
  debouncedTimer.unref();
}

export function startMongoSyncWorker(db: Db): void {
  if (!env.mongodb.configured) {
    appLogger.info('[MongoSync] MONGODB_URI not configured; MongoDB live sync disabled.');
    return;
  }
  if (syncTimer) return;

  void syncAllToMongo(db, { force: true, reason: 'startup' });

  syncTimer = setInterval(() => {
    void syncAllToMongo(db, { reason: 'interval' });
  }, env.mongodb.syncIntervalMs);
  syncTimer.unref();
}

export async function stopMongoSyncWorker(): Promise<void> {
  if (syncTimer) {
    clearInterval(syncTimer);
    syncTimer = null;
  }
  if (debouncedTimer) {
    clearTimeout(debouncedTimer);
    debouncedTimer = null;
  }
  if (sharedClient) {
    try {
      await sharedClient.close();
    } catch {
      // ignore close errors during shutdown
    }
    sharedClient = null;
    sharedIndexesReady = false;
    state.connected = false;
  }
}
