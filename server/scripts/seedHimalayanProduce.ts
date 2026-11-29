import { fileURLToPath } from 'node:url';
import { execute, openDatabase, queryAll, queryOne, tx, type Db } from '../db.js';
import { env } from '../env.js';
import { newId, uniqueSlug } from '../lib/ids.js';

export const POOKI_SELLER_ID = 'sel_5fedb2d7-b75c-405a-8702-253e5230bf49';
export const POOKI_EMAIL = 'pookii2316@gmail.com';

export interface HimalayanProduceSpec {
  sku: string;
  name: string;
  slug: string;
  categorySlug: string;
  categoryFallbackName: string;
  pricePaise: number;
  compareAtPricePaise: number;
  shortDescription: string;
  description: string;
  unit: string;
  weightG: number;
  dimensions: string;
  packageLengthCm: number;
  packageBreadthCm: number;
  packageHeightCm: number;
  handlingDays: number;
  returnWindowDays: number;
  materials: string;
  careInstructions: string;
  attributes: Record<string, string>;
  region: string;
  regionSlug: string;
  districtVillage: string;
  stock: number;
  images: Array<{ url: string; alt: string; credit: string }>;
}

export const HIMALAYAN_PRODUCE_SPECS: HimalayanProduceSpec[] = [
  {
    sku: 'DH-PRD-APL-02',
    name: 'Kinnaur Royal Gala Apples — 2 kg Orchard Box',
    slug: 'kinnaur-royal-gala-apples-2kg-orchard-box',
    categorySlug: 'fruits-and-fresh-produce',
    categoryFallbackName: 'Fruits & Fresh Produce',
    pricePaise: 49900,
    compareAtPricePaise: 59900,
    shortDescription:
      'Crisp, high-altitude Kinnaur apples with deep crimson blush and natural orchard sweetness, packed in ventilated 2 kg protective trays.',
    description: `Orchard Harvest Overview
Hand-picked from high-elevation terraced orchards in the Kinnaur valley, these medium-large crimson-red apples offer dense crisp flesh, natural juiciness, and balanced sweet-tart flavour suited for fresh eating and gifting.

Grading & Protective Packaging
- Uniformly sorted orchard-grade apples packed in cushioned ventilated cardboard sleeves to protect skin finish in transit
- Zero artificial wax coating; rinsed and inspected prior to dispatch
- Net Weight: 2 kg (approx. 10–14 apples depending on orchard size)

Why Customers Choose Kinnaur Apples
- Grown in crisp mountain air above 7,000 ft for firm bite and concentrated flavour
- Rich crimson coloration with warm golden undertones
- Safely cushioned for courier and local hill-route delivery

Storage Instructions
Store unwashed in a cool, ventilated place or refrigerate inside the vegetable crisper drawer; rinse under running water before slicing.`,
    unit: '2 kg box',
    weightG: 2000,
    dimensions: '28 x 22 x 16 cm',
    packageLengthCm: 28,
    packageBreadthCm: 22,
    packageHeightCm: 16,
    handlingDays: 1,
    returnWindowDays: 3,
    materials: 'Fresh Kinnaur Himalayan Apples (Grade A)',
    careInstructions: 'Keep dry in a cool room or refrigerate at 2–4 °C; wash just before consumption.',
    attributes: {
      Origin: 'Kinnaur, Himachal Pradesh',
      'Net Weight': '2 kg',
      Grade: 'Hand-Selected Orchard Box',
      'Package Type': 'Cushioned Ventilated Box',
      'Shelf Life': '14–21 days refrigerated',
    },
    region: 'Kinnaur',
    regionSlug: 'kinnaur',
    districtVillage: 'Kinnaur Valley',
    stock: 25,
    images: [
      {
        url: '/images/produce/apples.jpg',
        alt: 'Kinnaur Royal Gala Apples in woven mountain orchard basket',
        credit: 'Dear Hills Harvest Studio',
      },
      {
        url: '/images/home/apple-orchard-1100.jpg',
        alt: 'High-altitude Himachali apple orchard harvest',
        credit: 'Dear Hills Orchards',
      },
    ],
  },
  {
    sku: 'DH-PRD-ORG-01',
    name: 'Kangra Fresh Santra Mandarin Oranges — 2 kg Box',
    slug: 'kangra-fresh-santra-mandarin-oranges-2kg',
    categorySlug: 'fruits-and-fresh-produce',
    categoryFallbackName: 'Fruits & Fresh Produce',
    pricePaise: 42900,
    compareAtPricePaise: 49900,
    shortDescription:
      'Sun-ripened Kangra foothills Santra mandarin oranges with loose easy-peel skin and bright citrus aroma, packed fresh in a 2 kg harvest box.',
    description: `Orchard Harvest Overview
Sourced from sunlit foothills around Kangra Valley, these fresh Himalayan Santra mandarin oranges feature thin, easy-peel saffron-orange skin and sweet, juicy segments ideal for everyday winter fruit bowls and fresh juice.

Grading & Packaging
- Carefully graded for natural bright peel and firm juicy weight
- Packed in breathable multi-layer ventilated transit trays
- Net Weight: 2 kg (approx. 14–18 mandarins)

Why Customers Choose Kangra Oranges
- Thin loose-skin Santra mandarins that peel cleanly by hand
- Balanced sweet citrus taste with refreshing natural vitamin C
- Harvested fresh to order in seasonal winter batches

Storage Instructions
Keep out of direct harsh sunlight in an airy basket for 4–5 days, or refrigerate dry for up to 10–12 days.`,
    unit: '2 kg box',
    weightG: 2000,
    dimensions: '28 x 22 x 15 cm',
    packageLengthCm: 28,
    packageBreadthCm: 22,
    packageHeightCm: 15,
    handlingDays: 1,
    returnWindowDays: 3,
    materials: 'Fresh Kangra Santra Mandarin Oranges',
    careInstructions: 'Store in a cool airy basket away from moisture, or refrigerate dry in crisper drawer.',
    attributes: {
      Origin: 'Kangra, Himachal Pradesh',
      Variety: 'Himalayan Santra Mandarin',
      'Net Weight': '2 kg',
      'Package Contents': 'Approx. 14–18 fresh oranges in ventilated box',
      'Storage': 'Cool airy place or refrigerator',
    },
    region: 'Kangra',
    regionSlug: 'kangra',
    districtVillage: 'Kangra Valley',
    stock: 25,
    images: [
      {
        url: '/images/produce/oranges.jpg',
        alt: 'Fresh Kangra Santra Mandarin Oranges with natural orchard leaves',
        credit: 'Dear Hills Harvest Studio',
      },
    ],
  },
  {
    sku: 'DH-PRD-AKR-01',
    name: 'Chamba Thin-Shell Kagzi Akhroat (Walnuts) — 1 kg',
    slug: 'chamba-thin-shell-kagzi-akhroat-walnuts-1kg',
    categorySlug: 'dry-fruit-and-nuts',
    categoryFallbackName: 'Dry Fruit & Nuts',
    pricePaise: 64900,
    compareAtPricePaise: 74900,
    shortDescription:
      'Sun-dried Himachali thin-shell Kagzi Akhroat (whole in-shell walnuts) prized for plump oil-rich kernels and effortless hand cracking.',
    description: `Mountain Harvest Overview
Collected from mature walnut groves across Chamba and upper Himachal ridges, these sun-dried Kagzi Akhroat (thin-shell whole walnuts) are selected for pale amber shells, clean mild earthy aroma, and plump golden-ivory halves inside.

Specifications & Quality Checks
- Variety: Himachali Kagzi Thin-Shell Whole Walnuts (In-Shell)
- Net Weight: 1 kg sealed food-grade pack
- Unbleached and naturally sun-dried to preserve natural walnut oils and sweetness
- Easily cracked by gentle hand pressure or household nutcracker

Why You'll Love It
- Thin Kagzi shell keeps kernels protected cleanly until you crack them fresh
- Rich, non-bitter kernel flavour suited for winter snacking, laddoos, kheer, and breakfast bowls
- High natural plant omega-3 and antioxidant content

Storage Instructions
Transfer to an airtight glass or steel jar in a cool, dark pantry away from humidity; refrigerate for extended summer freshness.`,
    unit: '1 kg pack',
    weightG: 1000,
    dimensions: '24 x 18 x 12 cm',
    packageLengthCm: 24,
    packageBreadthCm: 18,
    packageHeightCm: 12,
    handlingDays: 2,
    returnWindowDays: 7,
    materials: '100% Whole Sun-Dried Himachali Kagzi Akhroat (In-Shell Walnuts)',
    careInstructions: 'Keep sealed in a dry, cool, airtight container away from direct heat and moisture.',
    attributes: {
      Origin: 'Chamba, Himachal Pradesh',
      Variety: 'Kagzi Thin-Shell In-Shell Akhroat',
      'Net Weight': '1 kg',
      Form: 'Whole In-Shell Sun-Dried Walnuts',
      Processing: 'Unbleached, Naturally Sun-Dried',
    },
    region: 'Chamba',
    regionSlug: 'chamba',
    districtVillage: 'Chamba Ridges',
    stock: 30,
    images: [
      {
        url: '/images/produce/akhroat.jpg',
        alt: 'Chamba Thin-Shell Kagzi Akhroat whole walnuts and cracked kernel halves',
        credit: 'Dear Hills Harvest Studio',
      },
      {
        url: '/images/product-walnut.jpg',
        alt: 'Himachali sun-dried Kagzi walnuts closeup',
        credit: 'Dear Hills Produce Archive',
      },
    ],
  },
];

function ensureProduceCategories(db: Db): Map<string, string> {
  const rows = queryAll<{ id: string; slug: string }>(db, 'SELECT id, slug FROM categories WHERE is_active = 1');
  const map = new Map(rows.map((r) => [r.slug, r.id]));

  const required: Array<{ id: string; slug: string; name: string; description: string; sortOrder: number }> = [
    {
      id: 'cat_fruits_produce',
      slug: 'fruits-and-fresh-produce',
      name: 'Fruits & Fresh Produce',
      description: 'Seasonal Himalayan orchard apples, citrus mandarins, and mountain harvests.',
      sortOrder: 1,
    },
    {
      id: 'cat_dry_fruit_nuts',
      slug: 'dry-fruit-and-nuts',
      name: 'Dry Fruit & Nuts',
      description: 'Kagzi thin-shell akhroat, chilgoza, and sun-dried Himalayan kernels.',
      sortOrder: 4,
    },
  ];

  for (const cat of required) {
    if (!map.has(cat.slug)) {
      const existingInactive = queryOne<{ id: string }>(db, 'SELECT id FROM categories WHERE slug = ?', cat.slug);
      if (existingInactive) {
        execute(db, 'UPDATE categories SET is_active = 1 WHERE id = ?', existingInactive.id);
        map.set(cat.slug, existingInactive.id);
      } else {
        execute(
          db,
          `INSERT INTO categories (id, slug, name, description, sort_order, is_active)
           VALUES (?, ?, ?, ?, ?, 1)`,
          cat.id,
          cat.slug,
          cat.name,
          cat.description,
          cat.sortOrder,
        );
        map.set(cat.slug, cat.id);
      }
    }
  }

  return map;
}

export function seedHimalayanProduce(
  db: Db,
  options: { sellerId?: string } = {},
): {
  sellerId: string;
  pickupLocationId: string | null;
  createdIds: string[];
  updatedIds: string[];
} {
  const seller = options.sellerId
    ? queryOne<{ id: string; status: string }>(db, 'SELECT id, status FROM seller_profiles WHERE id = ? LIMIT 1', options.sellerId)
    : queryOne<{ id: string; status: string }>(
        db,
        `SELECT sp.id, sp.status
           FROM seller_profiles sp
           JOIN users u ON u.id = sp.user_id
          WHERE sp.id = ? OR LOWER(u.email) = LOWER(?)
          LIMIT 1`,
        POOKI_SELLER_ID,
        POOKI_EMAIL,
      );

  if (!seller) {
    throw new Error(`Target seller (${options.sellerId ?? POOKI_SELLER_ID}) not found.`);
  }
  if (seller.status !== 'approved') {
    throw new Error(`Seller ${seller.id} has status '${seller.status}' and cannot publish listings.`);
  }

  const pickup =
    queryOne<{ id: string }>(
      db,
      `SELECT id FROM seller_pickup_locations
        WHERE seller_id = ? AND is_active = 1 AND is_verified = 1 AND is_approved = 1
        ORDER BY is_default DESC, created_at ASC LIMIT 1`,
      seller.id,
    ) ??
    queryOne<{ id: string }>(
      db,
      `SELECT id FROM seller_pickup_locations
        WHERE seller_id = ? AND is_active = 1
        ORDER BY is_default DESC, created_at ASC LIMIT 1`,
      seller.id,
    );

  const categoryMap = ensureProduceCategories(db);
  const createdIds: string[] = [];
  const updatedIds: string[] = [];
  const now = new Date().toISOString();

  tx(db, () => {
    for (const spec of HIMALAYAN_PRODUCE_SPECS) {
      const categoryId = categoryMap.get(spec.categorySlug);
      if (!categoryId) {
        throw new Error(`Category '${spec.categorySlug}' could not be resolved.`);
      }

      const existing = queryOne<{ id: string }>(
        db,
        'SELECT id FROM products WHERE seller_id = ? AND sku = ?',
        seller.id,
        spec.sku,
      );

      if (existing) {
        execute(
          db,
          `UPDATE products
              SET category_id = ?,
                  name = ?,
                  short_description = ?,
                  description = ?,
                  price_paise = ?,
                  compare_at_price_paise = ?,
                  unit = ?,
                  weight_g = ?,
                  dimensions = ?,
                  fulfilment_method = 'SHIPROCKET',
                  pickup_location_id = COALESCE(pickup_location_id, ?),
                  package_length_cm = ?,
                  package_breadth_cm = ?,
                  package_height_cm = ?,
                  handling_days = ?,
                  return_window_days = ?,
                  return_shipping_bearer = 'seller',
                  materials = ?,
                  care_instructions = ?,
                  attributes = ?,
                  region = ?,
                  region_slug = ?,
                  district_village = ?,
                  origin_verified = 1,
                  status = 'approved',
                  is_demo = 0,
                  approved_at = COALESCE(approved_at, ?),
                  published_at = COALESCE(published_at, ?),
                  updated_at = ?
            WHERE id = ?`,
          categoryId,
          spec.name,
          spec.shortDescription,
          spec.description,
          spec.pricePaise,
          spec.compareAtPricePaise,
          spec.unit,
          spec.weightG,
          spec.dimensions,
          pickup?.id ?? null,
          spec.packageLengthCm,
          spec.packageBreadthCm,
          spec.packageHeightCm,
          spec.handlingDays,
          spec.returnWindowDays,
          spec.materials,
          spec.careInstructions,
          JSON.stringify(spec.attributes),
          spec.region,
          spec.regionSlug,
          spec.districtVillage,
          now,
          now,
          now,
          existing.id,
        );

        const imgCount =
          queryOne<{ c: number }>(db, 'SELECT COUNT(*) AS c FROM product_images WHERE product_id = ?', existing.id)?.c ?? 0;
        if (imgCount === 0) {
          spec.images.forEach((img, index) => {
            execute(
              db,
              'INSERT INTO product_images (id, product_id, url, alt, credit, sort_order) VALUES (?, ?, ?, ?, ?, ?)',
              newId('img_'),
              existing.id,
              img.url,
              img.alt,
              img.credit,
              index,
            );
          });
        }

        const inv = queryOne<{ quantity: number }>(db, 'SELECT quantity FROM inventory WHERE product_id = ?', existing.id);
        if (!inv) {
          execute(
            db,
            'INSERT INTO inventory (product_id, quantity, reserved_quantity, low_stock_threshold) VALUES (?, ?, 0, 3)',
            existing.id,
            spec.stock,
          );
        }

        updatedIds.push(existing.id);
        continue;
      }

      const productId = newId('prd_');
      const slug = queryOne(db, 'SELECT 1 FROM products WHERE slug = ?', spec.slug)
        ? uniqueSlug(spec.name, (candidate) => Boolean(queryOne(db, 'SELECT 1 FROM products WHERE slug = ?', candidate)))
        : spec.slug;

      execute(
        db,
        `INSERT INTO products (
           id, seller_id, category_id, name, slug, short_description, description,
           price_paise, compare_at_price_paise, sku, unit, weight_g, dimensions,
           fulfilment_method, pickup_location_id, package_length_cm, package_breadth_cm, package_height_cm,
           handling_days, shipping_config_json, is_select_curated, availability_policy, max_order_quantity,
           variants_json, return_window_days, return_shipping_bearer,
           materials, care_instructions, attributes, region, region_slug, district_village,
           origin_verified, gi_tagged, status, is_featured, is_demo,
           submitted_at, approved_at, published_at, created_at, updated_at
         ) VALUES (
           ?, ?, ?, ?, ?, ?, ?,
           ?, ?, ?, ?, ?, ?,
           'SHIPROCKET', ?, ?, ?, ?,
           ?, NULL, 0, 'stock_tracked', 10,
           '[]', ?, 'seller',
           ?, ?, ?, ?, ?, ?,
           1, 0, 'approved', 1, 0,
           ?, ?, ?, ?, ?
         )`,
        productId,
        seller.id,
        categoryId,
        spec.name,
        slug,
        spec.shortDescription,
        spec.description,
        spec.pricePaise,
        spec.compareAtPricePaise,
        spec.sku,
        spec.unit,
        spec.weightG,
        spec.dimensions,
        pickup?.id ?? null,
        spec.packageLengthCm,
        spec.packageBreadthCm,
        spec.packageHeightCm,
        spec.handlingDays,
        spec.returnWindowDays,
        spec.materials,
        spec.careInstructions,
        JSON.stringify(spec.attributes),
        spec.region,
        spec.regionSlug,
        spec.districtVillage,
        now,
        now,
        now,
        now,
        now,
      );

      spec.images.forEach((img, index) => {
        execute(
          db,
          'INSERT INTO product_images (id, product_id, url, alt, credit, sort_order) VALUES (?, ?, ?, ?, ?, ?)',
          newId('img_'),
          productId,
          img.url,
          img.alt,
          img.credit,
          index,
        );
      });

      execute(
        db,
        'INSERT INTO inventory (product_id, quantity, reserved_quantity, low_stock_threshold) VALUES (?, ?, 0, 3)',
        productId,
        spec.stock,
      );

      execute(
        db,
        `INSERT INTO inventory_movements (id, product_id, change, reason, reference, note)
         VALUES (?, ?, ?, 'restock', 'himalayan_produce_seed', ?)`,
        newId('mov_'),
        productId,
        spec.stock,
        `Initial orchard batch seeded for ${spec.sku}.`,
      );

      createdIds.push(productId);
    }
  });

  return {
    sellerId: seller.id,
    pickupLocationId: pickup?.id ?? null,
    createdIds,
    updatedIds,
  };
}

function pathEquals(a: string, b: string): boolean {
  return a.replace(/\\/g, '/').toLowerCase() === b.replace(/\\/g, '/').toLowerCase();
}

const isEntrypoint = process.argv[1] && pathEquals(fileURLToPath(import.meta.url), process.argv[1]);

if (isEntrypoint) {
  const db = openDatabase(env.databasePath);
  const result = seedHimalayanProduce(db);
  console.log(JSON.stringify(result, null, 2));
}
