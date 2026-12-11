import { execute, queryAll, queryOne, type Db } from '../db.js';
import {
  buildProductImageAlt,
  cleanSeoText,
  fitSeoTitle,
  generateProductAutoSeoFields,
  isWeakProductAlt,
  BRAND_NAME,
} from '../../shared/seo.js';

export interface AutoSeoResult {
  productId: string;
  seoTitle: string;
  seoMetaDescription: string;
  primaryKeyword: string;
  imagesUpdated: number;
}

interface ProductSeoRecord {
  id: string;
  name: string;
  sku: string;
  price_paise: number;
  short_description: string;
  description: string;
  materials: string | null;
  dimensions: string | null;
  origin_place: string | null;
  origin_verified: number;
  region: string | null;
  craft_type: string | null;
  fulfilment_method: string | null;
  seo_title: string | null;
  seo_meta_description: string | null;
  primary_keyword: string | null;
  category_slug: string | null;
  category_name: string | null;
  seller_name: string | null;
  seller_region: string | null;
}

function loadProductForSeo(db: Db, productId: string): ProductSeoRecord | undefined {
  return queryOne<ProductSeoRecord>(
    db,
    `SELECT p.id, p.name, p.sku, p.price_paise, p.short_description, p.description,
            p.materials, p.dimensions, p.origin_place, p.origin_verified,
            COALESCE(NULLIF(p.region, ''), s.region) AS region,
            p.craft_type, p.fulfilment_method,
            p.seo_title, p.seo_meta_description, p.primary_keyword,
            c.slug AS category_slug, c.name AS category_name,
            s.business_name AS seller_name, s.region AS seller_region
       FROM products p
       LEFT JOIN categories c ON c.id = p.category_id
       LEFT JOIN seller_profiles s ON s.id = p.seller_id
      WHERE p.id = ?`,
    productId,
  );
}

function disambiguateUniqueTitle(db: Db, productId: string, candidate: string, sku: string): string {
  const existing = queryOne<{ id: string }>(
    db,
    'SELECT id FROM products WHERE seo_title = ? AND id != ?',
    candidate,
    productId,
  );
  if (!existing) return candidate;
  const suffix = ` | ${BRAND_NAME}`;
  const head = candidate.endsWith(suffix) ? candidate.slice(0, -suffix.length).trim() : candidate;
  const skuTag = sku.replace(/[^A-Za-z0-9-]/g, '').slice(-6);
  const disambiguated = fitSeoTitle(`${head} (${skuTag})${suffix}`, 60, BRAND_NAME);
  return disambiguated;
}

function disambiguateUniqueDescription(db: Db, productId: string, candidate: string, pricePaise: number, sku: string): string {
  const existing = queryOne<{ id: string }>(
    db,
    'SELECT id FROM products WHERE seo_meta_description = ? AND id != ?',
    candidate,
    productId,
  );
  if (!existing) return candidate;
  const tag = `₹${Math.round(pricePaise / 100)} (${sku.slice(-6)})`;
  return cleanSeoText(`${candidate.replace(/\.$/, '')} — ${tag}.`, 160);
}

/**
 * Automatically populates missing or weak SEO metadata (`seo_title`, `seo_meta_description`,
 * `primary_keyword`) and generic/blank `product_images.alt` entries using verified database fields.
 * Preserves any manually curated non-blank SEO values unless `force` is true.
 */
export function ensureProductAutoSeo(
  db: Db,
  productId: string,
  options: { force?: boolean } = {},
): AutoSeoResult | null {
  const row = loadProductForSeo(db, productId);
  if (!row) return null;

  const generated = generateProductAutoSeoFields({
    name: row.name,
    categorySlug: row.category_slug,
    categoryName: row.category_name,
    originPlace: row.origin_place,
    region: row.region,
    craftType: row.craft_type,
    materials: row.materials,
    dimensions: row.dimensions,
    originVerified: row.origin_verified === 1,
    fulfilmentMethod: row.fulfilment_method,
    pricePaise: row.price_paise,
    shortDescription: row.short_description,
    description: row.description,
  });

  const hasTitle = Boolean(row.seo_title && row.seo_title.trim().length >= 15);
  const hasDesc = Boolean(row.seo_meta_description && row.seo_meta_description.trim().length >= 50);
  const hasKw = Boolean(row.primary_keyword && row.primary_keyword.trim().length >= 3);

  const nextTitle =
    options.force || !hasTitle
      ? disambiguateUniqueTitle(db, row.id, generated.seoTitle, row.sku)
      : fitSeoTitle(row.seo_title!.trim(), 60, BRAND_NAME);
  const nextDesc =
    options.force || !hasDesc
      ? disambiguateUniqueDescription(db, row.id, generated.seoMetaDescription, row.price_paise, row.sku)
      : cleanSeoText(row.seo_meta_description!.trim(), 160);
  const nextKw = options.force || !hasKw ? generated.primaryKeyword : row.primary_keyword!.trim();

  if (nextTitle !== row.seo_title || nextDesc !== row.seo_meta_description || nextKw !== row.primary_keyword) {
    execute(
      db,
      'UPDATE products SET seo_title = ?, seo_meta_description = ?, primary_keyword = ? WHERE id = ?',
      nextTitle,
      nextDesc,
      nextKw,
      row.id,
    );
  }

  const imgs = queryAll<{ id: string; alt: string | null; sort_order: number }>(
    db,
    'SELECT id, alt, sort_order FROM product_images WHERE product_id = ? ORDER BY sort_order ASC',
    row.id,
  );
  let imagesUpdated = 0;
  for (let i = 0; i < imgs.length; i += 1) {
    const img = imgs[i];
    if (options.force || isWeakProductAlt(img.alt)) {
      const descriptiveAlt = buildProductImageAlt(row.name, row.region || row.seller_region, row.seller_name, {
        categorySlug: row.category_slug,
        originVerified: row.origin_verified === 1,
        materials: row.materials,
        fulfilmentMethod: row.fulfilment_method,
        imageIndex: i,
      });
      if (descriptiveAlt !== img.alt) {
        execute(db, 'UPDATE product_images SET alt = ? WHERE id = ?', descriptiveAlt.slice(0, 200), img.id);
        imagesUpdated += 1;
      }
    }
  }

  return {
    productId: row.id,
    seoTitle: nextTitle,
    seoMetaDescription: nextDesc,
    primaryKeyword: nextKw,
    imagesUpdated,
  };
}

/**
 * Resolves safe, descriptive alt text at image upload time when a seller or admin
 * omits alt text or passes a too-short/generic value.
 */
export function resolveUploadedImageAlt(
  db: Db,
  productId: string,
  suppliedAlt: string | null | undefined,
  imageIndex: number,
): string {
  const cleanSupplied = (suppliedAlt ?? '').trim();
  if (!isWeakProductAlt(cleanSupplied)) {
    return cleanSupplied.slice(0, 200);
  }
  const row = loadProductForSeo(db, productId);
  if (!row) {
    return cleanSupplied.length >= 5 ? cleanSupplied.slice(0, 200) : 'Product gallery image on Dear Hills';
  }
  return buildProductImageAlt(row.name, row.region || row.seller_region, row.seller_name, {
    categorySlug: row.category_slug,
    originVerified: row.origin_verified === 1,
    materials: row.materials,
    fulfilmentMethod: row.fulfilment_method,
    imageIndex,
  }).slice(0, 200);
}
