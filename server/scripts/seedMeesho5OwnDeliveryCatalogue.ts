import { fileURLToPath } from 'node:url';
import { execute, openDatabase, queryOne, tx, type Db } from '../db.js';
import { env } from '../env.js';
import { newId, uniqueSlug } from '../lib/ids.js';
import { upsertProductSourcing } from '../lib/externalSourcing.js';
import type { OwnDeliveryProductConfig, ProductVariant } from '../../shared/types.js';

export const POOKI_SELLER_ID = 'sel_5fedb2d7-b75c-405a-8702-253e5230bf49';
export const POOKI_EMAIL = 'pookii2316@gmail.com';
export const OWN_DELIVERY_FIXED_FEE_PAISE = 1200; // ₹12 delivery fee
export const MEESHO_OWN_DELIVERY_MARKUP_PAISE = 5000; // +₹50 markup over actual Meesho selling price

export interface Meesho5ProductSpec {
  sku: string;
  name: string;
  slug: string;
  categorySlug: string;
  categoryFallbackSlug: string;
  sourceUrl: string;
  supplierCatalogId: string;
  supplierPid: string;
  supplierName: string;
  manufacturerInfo: string;
  sourcePricePaise: number;
  sourceShippingPaise: number;
  dearHillsPricePaise: number;
  shortDescription: string;
  description: string;
  unit: string;
  weightG: number | null;
  dimensions: string;
  materials: string;
  careInstructions: string;
  attributes: Record<string, string>;
  variants: ProductVariant[];
  region: string;
  regionSlug: string;
  stock: number;
  imagePendingNote: string;
}

export const MEESHO_5_OWN_DELIVERY_SPECS: Meesho5ProductSpec[] = [
  {
    sku: 'DH-OWN-OWS-01',
    name: 'Cream Wool Winter Shawl with Woven Geometric Border & Fringe Tassels',
    slug: 'cream-wool-winter-shawl-woven-geometric-border-tassels',
    categorySlug: 'shawls-and-weaves',
    categoryFallbackSlug: 'shawls-and-weaves',
    sourceUrl: 'https://www.meesho.com/s/p/iahx4g',
    supplierCatalogId: 'iahx4g',
    supplierPid: '1106023408',
    supplierName: 'MODERN SHOPEE / Optenzer Home Decor (Panipat)',
    manufacturerInfo: 'Optenzer Home Decor, Baljeet Nagar, Panipat 132103',
    sourcePricePaise: 25800, // ₹258 verified selling price
    sourceShippingPaise: 0,
    dearHillsPricePaise: 30800, // ₹258 + ₹50 = ₹308
    shortDescription:
      'Cream-toned wool winter shawl finished with a dark charcoal, terracotta, and olive geometric diamond border and knotted fringe tassels.',
    description: `Short Overview
Designed for everyday winter layering, this cream wool wrap pairs a neutral solid body with a structured geometric border and knotted fringe tassels along the hem.

Appearance & Styling
The plain-weave cream base drapes comfortably over kurtas, sweaters, and coats, while the geometric lozenge border in charcoal, rust-orange, terracotta, and olive tones frames both ends cleanly for daily wear, office layering, and travel.

Verified Specifications
- Material / Fabric: Wool
- Colour: Cream
- Pattern: Solid body with woven geometric diamond border
- Border Finishing: Knotted cream fringe tassels
- Size: Free Size
- Net Weight: 400 g
- Package Contents: 1 Shawl
- Country of Origin: India

Why You'll Love It
- Easy neutral cream shade pairs effortlessly across casual and festive winter outfits
- Classic fringed geometric border adds clean visual contrast without heavy embellishment
- Substantial 400 g winter-weight feel tailored for daily seasonal warmth
- Free-size drape fits multiple shoulder and wrap styling preferences

Care Instructions
Care label measurements were not published by the manufacturer; gentle dry clean or mild cold hand wash and flat shade drying are recommended to preserve texture and fringe finish.`,
    unit: 'piece',
    weightG: 400,
    dimensions: 'Free Size',
    materials: 'Wool (per manufacturer listing specification)',
    careInstructions: 'Gentle dry clean or mild cold hand wash recommended; dry flat in shade.',
    attributes: {
      Colour: 'Cream',
      Material: 'Wool',
      Pattern: 'Solid with Geometric Diamond Border',
      Border: 'Fringed Tassels',
      Size: 'Free Size',
      'Net Weight': '400 g',
      'Package Contents': '1 Winter Shawl',
      Occasion: 'Daily Winter Wear',
      'Country of Origin': 'India',
    },
    variants: [
      {
        id: 'var_iahx4g_cream_free',
        label: 'Cream · Free Size',
        color: 'Cream',
        colorHex: '#F3ECE0',
        size: 'Free Size',
        priceDeltaPaise: 0,
        stockQty: 10,
        available: true,
      },
    ],
    region: 'Panipat / Dear Hills Select Curated',
    regionSlug: 'himachal-pradesh',
    stock: 10,
    imagePendingNote:
      'Manual review required: upload original non-Meesho supplier/brand photos showing exact cream slub wool shawl with charcoal/terracotta/olive diamond geometric border and twisted cream fringe (source PID 1106023408).',
  },
  {
    sku: 'DH-OWN-BWS-02',
    name: 'Classic Black Wool Winter Shawl with Beige Paisley Border',
    slug: 'classic-black-wool-winter-shawl-beige-paisley-border',
    categorySlug: 'shawls-and-weaves',
    categoryFallbackSlug: 'shawls-and-weaves',
    sourceUrl: 'https://www.meesho.com/s/p/jcazbo',
    supplierCatalogId: 'jcazbo',
    supplierPid: '1169525076',
    supplierName: 'GNT Creations / GNT (Panipat)',
    manufacturerInfo: 'GNT, Panipat 132103',
    sourcePricePaise: 30200, // ₹302 verified selling price
    sourceShippingPaise: 0,
    dearHillsPricePaise: 35200, // ₹302 + ₹50 = ₹352
    shortDescription:
      'Versatile black winter wool shawl featuring tonal floral motif detailing framed by a warm beige paisley border and black end fringes.',
    description: `Short Overview
An understated black wool winter shawl combining tonal ethnic motif detailing across the body with a contrasting beige and tan paisley border.

Appearance & Styling
Built for everyday winter warmth as well as thoughtful seasonal gifting, its subtle black-on-black motif body transitions into rich beige scroll borders with solid tan corner accents and neat black edge fringes—pairing cleanly with sarees, ethnic suits, and winter coats.

Verified Specifications
- Material / Fabric: Wool
- Colour: Black with Beige/Tan Border
- Pattern / Style: Printed Ethnic Paisley Motif Border
- Border Finishing: Printed Border with Short Black Fringes
- Size: Free Size
- Net Weight: 400 g
- Package Contents: 1 Shawl
- Country of Origin: India

Why You'll Love It
- Classic black center makes layering effortless with formal, festive, or daily outfits
- Warm beige and tan paisley border brightens the silhouette around shoulders
- Balanced 400 g winter weight offers dependable comfort without excessive bulk
- Rectangular wrap proportions work well for open shoulder drapes or winter gifting

Care Instructions
Spot clean minor marks or opt for dry cleaning; mild cold wash separately if needed and dry in shade away from direct heat.`,
    unit: 'piece',
    weightG: 400,
    dimensions: 'Free Size',
    materials: 'Wool (per manufacturer listing specification)',
    careInstructions: 'Dry clean recommended or mild cold wash separately in shade.',
    attributes: {
      Colour: 'Black with Beige Paisley Border',
      Material: 'Wool',
      Pattern: 'Printed Ethnic Motif',
      Border: 'Beige Paisley Printed Border & Fringes',
      Size: 'Free Size',
      'Net Weight': '400 g',
      'Package Contents': '1 Winter Shawl',
      Occasion: 'Daily Wear & Winter Gifting',
      'Country of Origin': 'India',
    },
    variants: [
      {
        id: 'var_jcazbo_black_free',
        label: 'Black · Free Size',
        color: 'Black',
        colorHex: '#1C1C1E',
        size: 'Free Size',
        priceDeltaPaise: 0,
        stockQty: 10,
        available: true,
      },
    ],
    region: 'Panipat / Dear Hills Select Curated',
    regionSlug: 'himachal-pradesh',
    stock: 10,
    imagePendingNote:
      'Manual review required: upload original non-Meesho supplier/brand photos showing exact tonal-black floral shawl with beige/tan paisley four-sided border, tan corners, and black end fringes (source PID 1169525076).',
  },
  {
    sku: 'DH-OWN-CKS-03',
    name: 'Cream Acrylic Woven Ethnic Border Winter Shawl',
    slug: 'cream-acrylic-woven-ethnic-border-winter-shawl',
    categorySlug: 'shawls-and-weaves',
    categoryFallbackSlug: 'shawls-and-weaves',
    sourceUrl: 'https://www.meesho.com/s/p/j432va',
    supplierCatalogId: 'j432va',
    supplierPid: '1155719494',
    supplierName: 'Vishal Enterprises (Ludhiana)',
    manufacturerInfo: 'Vishal enterprises, Ludhiana 141008',
    sourcePricePaise: 16600, // ₹166 actual Meesho selling price (note source PDP also showed ₹58 shipping separately)
    sourceShippingPaise: 5800,
    dearHillsPricePaise: 21600, // ₹166 + ₹50 = ₹216
    shortDescription:
      'Lightweight cream acrylic winter shawl featuring woven maroon, rust, and mustard diamond border motifs and twisted fringe tassels.',
    description: `Short Overview
A lightweight, accessible everyday winter shawl woven in soft acrylic yarn, finished with traditional hill-inspired geometric border motifs along the hem.

Appearance & Styling
Crafted for daily seasonal comfort, the cream slubbed body incorporates subtle horizontal texture and a colourful maroon, rust-orange, mustard, and dark-brown diamond border band with twisted cream tassels—easy to fold, carry, and style for travel or everyday wear.

Verified Specifications
- Material / Fabric: Acrylic
- Colour: Cream
- Pattern / Style: Woven Ethnic Diamond Border Design
- Border Finishing: Woven Design with Twisted Cream Fringe Tassels
- Size: Free Size
- Net Weight: 300 g
- Package Contents: 1 Shawl
- Country of Origin: India

Why You'll Love It
- Lightweight 300 g acrylic construction folds neatly for commuting and travel
- Crisp maroon, mustard, and rust ethnic motifs add classic hill-winter character
- Easy-care acrylic fibres provide light warmth at an everyday value price
- Twisted cream tassels complete a tidy draped edge

Care Instructions
Gentle cold hand wash with mild liquid detergent; do not wring or bleach; dry flat in shade.`,
    unit: 'piece',
    weightG: 300,
    dimensions: 'Free Size',
    materials: 'Acrylic',
    careInstructions: 'Gentle cold hand wash with mild detergent; dry flat in shade; do not bleach.',
    attributes: {
      Colour: 'Cream',
      Material: 'Acrylic',
      Pattern: 'Woven Ethnic Motif Border',
      Border: 'Woven Diamond Trim & Twisted Tassels',
      Size: 'Free Size',
      'Net Weight': '300 g',
      'Package Contents': '1 Shawl',
      Occasion: 'Daily Winter Wear',
      'Country of Origin': 'India',
    },
    variants: [
      {
        id: 'var_j432va_cream_free',
        label: 'Cream · Free Size',
        color: 'Cream',
        colorHex: '#EFE6D5',
        size: 'Free Size',
        priceDeltaPaise: 0,
        stockQty: 10,
        available: true,
      },
    ],
    region: 'Ludhiana / Dear Hills Select Curated',
    regionSlug: 'himachal-pradesh',
    stock: 10,
    imagePendingNote:
      'Manual review required: upload original non-Meesho supplier/brand photos showing exact cream acrylic slubbed shawl with burgundy/rust/mustard woven diamond border & twisted tassels (source PID 1155719494). Note: source listed ₹58 shipping alongside ₹166 item price.',
  },
  {
    sku: 'DH-OWN-CMM-04',
    name: "Men's Cream Wool Winter Muffler with Geometric Tassel Border (165 × 30 cm)",
    slug: 'mens-cream-wool-winter-muffler-geometric-tassel-border',
    categorySlug: 'winter-accessories',
    categoryFallbackSlug: 'shawls-and-weaves',
    sourceUrl: 'https://www.meesho.com/s/p/j5zqn6',
    supplierCatalogId: 'j5zqn6',
    supplierPid: '1158922914',
    supplierName: 'A&N fashion / ANWAR HOSIERY (Delhi)',
    manufacturerInfo: 'ANWAR HOSIERY, Shastri Nagar Delhi 110052 (Packer: A&N FASHION, North Ghonda 110053)',
    sourcePricePaise: 17500, // ₹175 verified selling price
    sourceShippingPaise: 0,
    dearHillsPricePaise: 22500, // ₹175 + ₹50 = ₹225
    shortDescription:
      'Classic 165 cm × 30 cm cream wool winter muffler for men with crimson, orange, mustard, and dark-brown diamond end borders and fringe tassels.',
    description: `Short Overview
Cut in classic neck-scarf proportions (165 cm × 30 cm), this cream wool winter muffler delivers dependable cold-weather neck coverage with traditional hill-inspired geometric end stripes and tassels.

Appearance & Styling
The soft brushed cream finish sits comfortably under winter jackets, blazers, and sweaters without itching or unnecessary bulk, while crimson, orange, mustard, and dark-brown geometric borders highlight both knotted ends.

Verified Specifications
- Material / Fabric: Wool
- Colour: Cream
- Pattern / Style: Printed Geometric Border with Fringe Tassels
- Dimensions: 165 cm (Length) × 30 cm (Width)
- Net Weight: 200 g
- Package Contents: 1 Muffler
- Size: Free Size
- Country of Origin: India

Why You'll Love It
- Verified 165 cm length provides ample drape for a classic loop or knot around the collar
- Brushed cream surface pairs neatly with dark jackets, coats, and knitwear
- Crimson, mustard, and rust border stripes lend traditional winter character
- Compact 200 g profile packs easily in coat pockets or travel bags

Care Instructions
Hand wash gently in cold water using mild wool detergent or dry clean; squeeze dry in a towel without wringing and air dry flat.`,
    unit: 'piece',
    weightG: 200,
    dimensions: '165 cm × 30 cm',
    materials: 'Wool (per manufacturer listing specification)',
    careInstructions: 'Cold gentle hand wash with mild wool wash or dry clean; air dry flat.',
    attributes: {
      Colour: 'Cream',
      Material: 'Wool',
      Pattern: 'Geometric Border',
      'Surface Styling': 'Fringe Tassels',
      Dimensions: '165 cm × 30 cm',
      'Net Weight': '200 g',
      'Package Contents': '1 Muffler',
      Size: 'Free Size',
      'Country of Origin': 'India',
    },
    variants: [
      {
        id: 'var_j5zqn6_cream_free',
        label: 'Cream · 165 × 30 cm',
        color: 'Cream',
        colorHex: '#F5EFE2',
        size: 'Free Size',
        priceDeltaPaise: 0,
        stockQty: 10,
        available: true,
      },
    ],
    region: 'Delhi / Dear Hills Select Curated',
    regionSlug: 'himachal-pradesh',
    stock: 10,
    imagePendingNote:
      'Manual review required: upload original non-Meesho supplier/brand photos showing exact cream brushed wool muffler with red/orange/mustard/dark-brown geometric end band & cream tassels (source PID 1158922914).',
  },
  {
    sku: 'DH-OWN-BNM-05',
    name: 'Unisex Beige Wool Winter Neck Muffler with Embroidered Border',
    slug: 'unisex-beige-wool-winter-neck-muffler-embroidered-border',
    categorySlug: 'winter-accessories',
    categoryFallbackSlug: 'shawls-and-weaves',
    sourceUrl: 'https://www.meesho.com/s/p/j8igco',
    supplierCatalogId: 'j8igco',
    supplierPid: '1163155272',
    supplierName: 'GaDgEt SuPp / RAM ENTERPRISES (Ludhiana)',
    manufacturerInfo: 'RAM ENTERPRISES, Ludhiana 141007',
    sourcePricePaise: 18600, // ₹186 verified selling price
    sourceShippingPaise: 0,
    dearHillsPricePaise: 23600, // ₹186 + ₹50 = ₹236
    shortDescription:
      'Unisex beige brushed-wool winter neck muffler finished with an embroidered red, orange, and yellow geometric end border and cream tassels.',
    description: `Short Overview
Designed for both men and women, this warm beige wool neck muffler adds understated everyday insulation for chilly commutes, morning walks, and mountain travel.

Appearance & Styling
Finished in a soft beige tone with a solid main body, both ends feature embroidered traditional diamond bands in red, orange, yellow, and dark brown along with twisted cream fringe tassels—pairing cleanly with puffer jackets, overcoats, and everyday sweaters.

Verified Specifications
- Material / Fabric: Wool
- Colour: Beige
- Pattern / Style: Solid Body with Embroidered Border
- Surface Styling: Embroidered Border & Fringe Tassels
- Size: Free Size
- Package Contents: 1 Muffler
- Country of Origin: India
*(Detailed centimeter measurements and gram weight are omitted pending physical measurement verification.)*

Why You'll Love It
- Unisex beige shade complements dark outerwear and casual winter layers alike
- Embroidered geometric border adds vibrant colour near the neckline
- Soft wool-finish texture comfortable for prolonged daily outdoor wear
- Compact scarf silhouette wraps smoothly under coats and collars

Care Instructions
Spot clean or dry clean gently; if hand washing, soak briefly in cold water with mild wool cleanser and dry flat in shade.`,
    unit: 'piece',
    weightG: null,
    dimensions: 'Free Size (measurements awaiting physical verification)',
    materials: 'Wool (per manufacturer listing specification)',
    careInstructions: 'Dry clean or gentle cold hand wash with mild detergent; dry flat in shade.',
    attributes: {
      Colour: 'Beige',
      Material: 'Wool',
      Pattern: 'Solid with Embroidered Border',
      'Surface Styling': 'Embroidered Border & Fringe Tassels',
      Size: 'Free Size',
      'Package Contents': '1 Muffler',
      'Country of Origin': 'India',
    },
    variants: [
      {
        id: 'var_j8igco_beige_free',
        label: 'Beige · Free Size',
        color: 'Beige',
        colorHex: '#E8DEC8',
        size: 'Free Size',
        priceDeltaPaise: 0,
        stockQty: 10,
        available: true,
      },
    ],
    region: 'Ludhiana / Dear Hills Select Curated',
    regionSlug: 'himachal-pradesh',
    stock: 10,
    imagePendingNote:
      'Manual review required: upload original non-Meesho supplier/brand photos showing exact beige wool muffler with embroidered red/orange/yellow/dark-brown diamond border & twisted tassels (source PID 1163155272). Exact dimensions/weight also omitted pending measurement.',
  },
];

export function ensureOwnDeliveryCategories(db: Db): Map<string, string> {
  const required = [
    {
      name: 'Shawls & Handlooms',
      slug: 'shawls-and-weaves',
      description: 'Traditional and contemporary winter shawls, stoles, and woven wraps.',
      sortOrder: 15,
    },
    {
      name: 'Winter Accessories',
      slug: 'winter-accessories',
      description: 'Mufflers, neck warmers, gloves, and mountain-inspired cold-weather accessories.',
      sortOrder: 35,
    },
  ];
  const now = new Date().toISOString();
  for (const cat of required) {
    const existing = queryOne<{ id: string }>(db, 'SELECT id FROM categories WHERE slug = ?', cat.slug);
    if (!existing) {
      execute(
        db,
        `INSERT INTO categories (id, name, slug, parent_id, description, image_url, sort_order, is_active, created_at)
         VALUES (?, ?, ?, NULL, ?, NULL, ?, 1, ?)`,
        newId('cat_'),
        cat.name,
        cat.slug,
        cat.description,
        cat.sortOrder,
        now,
      );
    }
  }
  const map = new Map<string, string>();
  const rows = db.prepare('SELECT id, slug FROM categories WHERE is_active = 1').all() as Array<{
    id: string;
    slug: string;
  }>;
  for (const r of rows) map.set(r.slug, r.id);
  return map;
}

export function seedMeesho5OwnDeliveryCatalogue(
  db: Db,
  options: { sellerId?: string } = {},
): {
  sellerId: string;
  createdIds: string[];
  updatedIds: string[];
  skippedSkus: string[];
} {
  const seller = options.sellerId
    ? queryOne<{ id: string; status: string; business_name: string; full_name: string | null; phone: string | null }>(
        db,
        `SELECT sp.id, sp.status, sp.business_name, p.full_name, p.phone
           FROM seller_profiles sp
           JOIN users u ON u.id = sp.user_id
           LEFT JOIN profiles p ON p.id = u.id
          WHERE sp.id = ?
          LIMIT 1`,
        options.sellerId,
      )
    : queryOne<{ id: string; status: string; business_name: string; full_name: string | null; phone: string | null }>(
        db,
        `SELECT sp.id, sp.status, sp.business_name, p.full_name, p.phone
           FROM seller_profiles sp
           JOIN users u ON u.id = sp.user_id
           LEFT JOIN profiles p ON p.id = u.id
          WHERE sp.id = ? OR LOWER(u.email) = LOWER(?)
          LIMIT 1`,
        POOKI_SELLER_ID,
        POOKI_EMAIL,
      );

  if (!seller) {
    throw new Error(`Target seller (${options.sellerId ?? POOKI_SELLER_ID}) not found.`);
  }
  if (seller.status !== 'approved') {
    throw new Error(`Seller ${seller.id} is "${seller.status}" and cannot host listings.`);
  }

  const categoryMap = ensureOwnDeliveryCategories(db);
  const fallbackCatId = categoryMap.values().next().value as string | undefined;
  if (!fallbackCatId) {
    throw new Error('No active categories available.');
  }

  const contactName = seller.full_name?.trim() || `${seller.business_name} Dispatch`;
  const contactPhone = /^[6-9]\d{9}$/.test((seller.phone ?? '').replace(/\D/g, ''))
    ? (seller.phone ?? '').replace(/\D/g, '')
    : '9317932859';

  const ownDeliveryCfg: OwnDeliveryProductConfig = {
    fulfilmentMethod: 'OWN_DELIVERY',
    deliveryArea: 'Pan-India (Own Delivery)',
    serviceablePincodes: [],
    deliveryRadiusKm: null,
    deliveryChargePaise: OWN_DELIVERY_FIXED_FEE_PAISE,
    estimatedDeliveryDays: '4–6 days',
    contactName,
    contactPhone,
    deliveryInstructions: 'Dispatched via Dear Hills own delivery network. Zero Shiprocket routing.',
  };
  const shippingConfigJson = JSON.stringify(ownDeliveryCfg);

  const createdIds: string[] = [];
  const updatedIds: string[] = [];
  const skippedSkus: string[] = [];
  const now = new Date().toISOString();

  tx(db, () => {
    for (const spec of MEESHO_5_OWN_DELIVERY_SPECS) {
      const existing = queryOne<{ id: string; status: string }>(
        db,
        'SELECT id, status FROM products WHERE seller_id = ? AND sku = ?',
        seller.id,
        spec.sku,
      );

      if (existing) {
        skippedSkus.push(spec.sku);
        continue;
      }

      const categoryId =
        categoryMap.get(spec.categorySlug) ?? categoryMap.get(spec.categoryFallbackSlug) ?? fallbackCatId;
      const productId = newId('prd_');
      const slug = queryOne(db, 'SELECT 1 FROM products WHERE slug = ?', spec.slug)
        ? uniqueSlug(spec.name, (candidate) => Boolean(queryOne(db, 'SELECT 1 FROM products WHERE slug = ?', candidate)))
        : spec.slug;

      execute(
        db,
        `INSERT INTO products (
           id, seller_id, category_id, name, slug, short_description, description,
           price_paise, compare_at_price_paise, sku, unit, weight_g, dimensions,
           fulfilment_method, pickup_location_id, handling_days, shipping_config_json,
           is_select_curated, availability_policy, max_order_quantity, variants_json,
           return_window_days, return_shipping_bearer,
           materials, care_instructions, attributes, region, region_slug,
           origin_verified, gi_tagged, status, is_demo, created_at, updated_at
         ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, NULL, ?, ?, ?, ?, 'OWN_DELIVERY', NULL, 1, ?, 0, 'stock_tracked', 10, ?, 7, 'seller', ?, ?, ?, ?, ?, 0, 0, 'draft', 0, ?, ?)`,
        productId,
        seller.id,
        categoryId,
        spec.name,
        slug,
        spec.shortDescription,
        spec.description,
        spec.dearHillsPricePaise,
        spec.sku,
        spec.unit,
        spec.weightG,
        spec.dimensions,
        shippingConfigJson,
        JSON.stringify(spec.variants),
        spec.materials,
        spec.careInstructions,
        JSON.stringify(spec.attributes),
        spec.region,
        spec.regionSlug,
        now,
        now,
      );

      execute(
        db,
        'INSERT INTO inventory (product_id, quantity, reserved_quantity, low_stock_threshold) VALUES (?, ?, 0, 2)',
        productId,
        spec.stock,
      );

      execute(
        db,
        `INSERT INTO inventory_movements (id, product_id, change, reason, reference, note)
         VALUES (?, ?, ?, 'restock', 'meesho_5_own_delivery_seed', ?)`,
        newId('mov_'),
        productId,
        spec.stock,
        `Initial stock recorded from verified listing ${spec.supplierCatalogId}; pending authorized non-Meesho photography.`,
      );

      upsertProductSourcing(db, productId, {
        sourcingChannel: 'external',
        sourceUrl: spec.sourceUrl,
        supplierName: spec.supplierName,
        supplierCatalogId: spec.supplierCatalogId,
        supplierSkuRef: spec.supplierPid,
        supplierPricePaise: spec.sourcePricePaise,
        supplierShippingPaise: spec.sourceShippingPaise,
        otherSourcingCostPaise: 0,
        markupPaise: MEESHO_OWN_DELIVERY_MARKUP_PAISE,
        priceFloorLocked: true,
        priceVerified: true,
        supplierAvailable: true,
        availabilityVerified: true,
        imageAuthorizationStatus: 'pending_authorization',
        imageAuthorizationNote: spec.imagePendingNote,
        supplierReturnPolicyNote: '7-day return window shown on source listing.',
        internalNotes: `Manufacturer/Packer: ${spec.manufacturerInfo}. DearHills Selling Price = Source Selling Price (${spec.sourcePricePaise}p) + ₹50 (${MEESHO_OWN_DELIVERY_MARKUP_PAISE}p) = ${spec.dearHillsPricePaise}p; Own Delivery fee = ₹12 (${OWN_DELIVERY_FIXED_FEE_PAISE}p). Zero Shiprocket.`,
      });

      createdIds.push(productId);
    }
  });

  return { sellerId: seller.id, createdIds, updatedIds, skippedSkus };
}

const isEntrypoint = process.argv[1] && pathEquals(fileURLToPath(import.meta.url), process.argv[1]);

function pathEquals(a: string, b: string): boolean {
  return a.replace(/\\/g, '/').toLowerCase() === b.replace(/\\/g, '/').toLowerCase();
}

if (isEntrypoint) {
  const db = openDatabase(env.databasePath);
  const result = seedMeesho5OwnDeliveryCatalogue(db);
  console.log(JSON.stringify(result, null, 2));
}
