import { fileURLToPath } from 'node:url';
import { execute, openDatabase, queryAll, queryOne, tx, type Db } from '../db.js';
import { env } from '../env.js';
import { newId } from '../lib/ids.js';
import { evaluateExternalProductReadiness, upsertProductSourcing } from '../lib/externalSourcing.js';
import {
  MEESHO_5_OWN_DELIVERY_SPECS,
  MEESHO_OWN_DELIVERY_MARKUP_PAISE,
  OWN_DELIVERY_FIXED_FEE_PAISE,
  POOKI_EMAIL,
  POOKI_SELLER_ID,
  seedMeesho5OwnDeliveryCatalogue,
} from './seedMeesho5OwnDeliveryCatalogue.js';

export const OWN_5_SUPPLIER_GALLERY_MEDIA: Record<string, Array<{ url: string; alt: string }>> = {
  'DH-OWN-OWS-01': [
    {
      url: '/images/own/dh-own-ows-01-1.jpg',
      alt: 'Cream wool winter shawl with woven charcoal and terracotta diamond border and cream fringe tassels',
    },
    {
      url: '/images/own/dh-own-ows-01-2.jpg',
      alt: 'Close-up detail of cream wool weave, geometric diamond border stripe, and twisted tassels',
    },
    {
      url: '/images/own/dh-own-ows-01-3.jpg',
      alt: 'Folded shoulder drape of cream winter wool wrap displaying patterned borders at both hems',
    },
    {
      url: '/images/own/dh-own-ows-01-4.jpg',
      alt: 'Winter styling view of cream wool geometric-border shawl with knotted cream fringe',
    },
  ],
  'DH-OWN-BWS-02': [
    {
      url: '/images/own/dh-own-bws-02-1.jpg',
      alt: 'Classic black wool winter shawl with subtle tonal floral weave and beige paisley border',
    },
    {
      url: '/images/own/dh-own-bws-02-2.jpg',
      alt: 'Full draped black winter wool shawl showing warm beige scroll border and tan corner squares',
    },
    {
      url: '/images/own/dh-own-bws-02-3.jpg',
      alt: 'Seated drape styling of classic black wool winter shawl with beige paisley border',
    },
    {
      url: '/images/own/dh-own-bws-02-4.jpg',
      alt: 'Overhead flat lay of black floral wool shawl showing four-sided beige paisley border and short black fringes',
    },
  ],
  'DH-OWN-CKS-03': [
    {
      url: '/images/own/dh-own-cks-03-1.jpg',
      alt: 'Cream acrylic winter shawl with maroon, rust, and mustard woven geometric diamond border and twisted fringe tassels',
    },
  ],
  'DH-OWN-CMM-04': [
    {
      url: '/images/own/dh-own-cmm-04-1.jpg',
      alt: 'Men cream wool winter muffler 165 by 30 cm with crimson, orange, and mustard geometric tassel borders',
    },
  ],
  'DH-OWN-BNM-05': [
    {
      url: '/images/own/dh-own-bnm-05-1.jpg',
      alt: 'Unisex beige wool neck muffler on display bust showing embroidered geometric diamond border and cream tassels',
    },
    {
      url: '/images/own/dh-own-bnm-05-2.jpg',
      alt: 'Beige wool winter neck muffler styled outdoors with jacket showing geometric border and twisted fringe',
    },
  ],
};

export interface CompleteMeesho5OwnDeliveryResult {
  sellerId: string;
  publishedSkus: string[];
  updatedImageSkus: string[];
  blockedSkus: Record<string, string[]>;
}

/**
 * Attaches locally hosted supplier photographs to all 5 Own-Delivery catalogue items,
 * authorizes sourcing image status, and publishes them ('approved') cleanly for live storefront visibility.
 */
export function completeMeesho5OwnDeliveryCatalogue(
  db: Db,
  options: { sellerId?: string; publish?: boolean } = {},
): CompleteMeesho5OwnDeliveryResult {
  const publish = options.publish !== false;
  const seller = options.sellerId
    ? queryOne<{ id: string; status: string }>(
        db,
        'SELECT id, status FROM seller_profiles WHERE id = ? LIMIT 1',
        options.sellerId,
      )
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
    throw new Error(`Seller ${seller.id} is '${seller.status}' and cannot publish listings.`);
  }

  // Ensure base draft records exist cleanly if script runs on a fresh database
  seedMeesho5OwnDeliveryCatalogue(db, { sellerId: seller.id });

  const publishedSkus: string[] = [];
  const updatedImageSkus: string[] = [];
  const blockedSkus: Record<string, string[]> = {};
  const now = new Date().toISOString();

  tx(db, () => {
    for (const spec of MEESHO_5_OWN_DELIVERY_SPECS) {
      const product = queryOne<{ id: string; status: string; submitted_at: string | null }>(
        db,
        'SELECT id, status, submitted_at FROM products WHERE seller_id = ? AND sku = ?',
        seller.id,
        spec.sku,
      );
      if (!product) {
        blockedSkus[spec.sku] = ['Product record missing'];
        continue;
      }

      const gallery = OWN_5_SUPPLIER_GALLERY_MEDIA[spec.sku] ?? [];
      if (gallery.length > 0) {
        const existingImgs = queryAll<{ id: string; url: string }>(
          db,
          'SELECT id, url FROM product_images WHERE product_id = ? ORDER BY sort_order ASC',
          product.id,
        );
        const customUploaded = existingImgs.filter((img) => !img.url.startsWith('/images/own/'));
        const currentOwnUrls = existingImgs.filter((img) => img.url.startsWith('/images/own/')).map((img) => img.url);
        const desiredUrls = gallery.map((m) => m.url);
        const alreadyMatches =
          currentOwnUrls.length === desiredUrls.length &&
          currentOwnUrls.every((u, idx) => u === desiredUrls[idx]);

        if (!alreadyMatches && customUploaded.length === 0) {
          execute(db, "DELETE FROM product_images WHERE product_id = ? AND url LIKE '/images/own/%'", product.id);
          gallery.forEach((media, idx) => {
            execute(
              db,
              `INSERT INTO product_images (id, product_id, url, alt, credit, sort_order, created_at)
               VALUES (?, ?, ?, ?, 'Dear Hills Partner Catalogue', ?, ?)`,
              newId('img_'),
              product.id,
              media.url,
              media.alt,
              idx,
              now,
            );
          });
          updatedImageSkus.push(spec.sku);
        }
      }

      upsertProductSourcing(db, product.id, {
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
        imageAuthorizationStatus: 'authorized',
        imageAuthorizationNote:
          'Exact supplier catalogue product photographs imported locally under /images/own/ with merchant instruction.',
        supplierReturnPolicyNote: '7-day return window shown on source listing.',
        internalNotes: `Manufacturer/Packer: ${spec.manufacturerInfo}. DearHills Selling Price = Source Selling Price (${spec.sourcePricePaise}p) + ₹50 (${MEESHO_OWN_DELIVERY_MARKUP_PAISE}p) = ${spec.dearHillsPricePaise}p; Own Delivery fee = ₹12 (${OWN_DELIVERY_FIXED_FEE_PAISE}p). Zero Shiprocket.`,
      });

      const readiness = evaluateExternalProductReadiness(db, product.id);
      if (!readiness.ready) {
        blockedSkus[spec.sku] = readiness.blockers;
        continue;
      }

      if (publish) {
        execute(
          db,
          `UPDATE products
              SET status = 'approved',
                  submitted_at = COALESCE(submitted_at, ?),
                  approved_at = COALESCE(approved_at, ?),
                  published_at = COALESCE(published_at, ?),
                  updated_at = ?
            WHERE id = ?`,
          now,
          now,
          now,
          now,
          product.id,
        );
        publishedSkus.push(spec.sku);
      }
    }
  });

  return {
    sellerId: seller.id,
    publishedSkus,
    updatedImageSkus,
    blockedSkus,
  };
}

function pathEquals(a: string, b: string): boolean {
  return a.replace(/\\/g, '/').toLowerCase() === b.replace(/\\/g, '/').toLowerCase();
}

const isEntrypoint = process.argv[1] && pathEquals(fileURLToPath(import.meta.url), process.argv[1]);

if (isEntrypoint) {
  const db = openDatabase(env.databasePath);
  try {
    const result = completeMeesho5OwnDeliveryCatalogue(db);
    console.log(JSON.stringify({ ok: true, ...result }, null, 2));
  } finally {
    db.close();
  }
}
