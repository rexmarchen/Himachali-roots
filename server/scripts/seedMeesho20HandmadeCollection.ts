/**
 * Seed 20 curated Meesho-sourced handmade crochet floral & boho handbag products into Dear Hills.
 *
 * Pricing: Verified Meesho selling price + ₹50 markup (5000 paise) = Dear Hills price
 * Delivery: ₹19 Pan-India Own Delivery (OWN_DELIVERY_FEE_PAISE = 1900)
 * COD: Enabled platform-wide on orders > ₹400 (₹9 COD fee)
 * Origin & Compliance: Affiliated Indian craft partners (origin_verified = 0, gi_tagged = 0, region = 'India')
 *
 * Run locally/in container: node dist-server/server/scripts/seedMeesho20HandmadeCollection.js [--sync-existing]
 */
import { fileURLToPath } from 'node:url';
import { execute, openDatabase, queryAll, queryOne, tx, type Db } from '../db.js';
import { env } from '../env.js';
import { newId, uniqueSlug } from '../lib/ids.js';
import { upsertProductSourcing } from '../lib/externalSourcing.js';
import { fitSeoDescription, fitSeoTitle } from '../../shared/seo.js';
import type { OwnDeliveryProductConfig } from '../../shared/types.js';
import {
  HANDMADE_CAT_SLUG,
  HANDMADE_SELLER_EMAIL,
  HANDMADE_SELLER_ID,
  MARKUP_PAISE,
  OWN_DELIVERY_FEE_PAISE,
} from './seedHandmadeAffiliatedProducts.js';

export interface Meesho20GalleryImage {
  url: string;
  alt: string;
}

export interface Meesho20Spec {
  sku: string;
  name: string;
  slug: string;
  sourceUrl: string;
  supplierCatalogId: string;
  supplierPid: string;
  supplierName: string;
  manufacturerInfo: string;
  sourcePricePaise: number;
  dearHillsPricePaise: number;
  shortDescription: string;
  description: string;
  unit: string;
  weightG: number;
  dimensions: string;
  materials: string;
  careInstructions: string;
  attributes: Record<string, string>;
  stock: number;
  galleryImages: Meesho20GalleryImage[];
  seoTitle: string;
  seoMetaDescription: string;
  primaryKeyword: string;
}

const AFFILIATED_FOOTER =
  'This product is affiliated. Sourced and fulfilled via our affiliated supplier network, not manufactured in Himachal Pradesh. Delivery is handled by Dear Hills directly. Slight handmade stitch, weave, or shade variations are normal.';

export function makeGallery(prefix: string, count: number, baseAlt: string): Meesho20GalleryImage[] {
  return Array.from({ length: count }, (_, idx) => ({
    url: `/images/handmade/${prefix}-${idx + 1}.jpg`,
    alt: idx === 0 ? baseAlt : `${baseAlt} — angle ${idx + 1}`,
  }));
}

export const MEESHO_20_SPECS: Meesho20Spec[] = [
  {
    sku: 'DH-HMD-DLB-13',
    name: 'Handmade Crochet Daisy & Lavender Mini Flower Bouquet (Pack of 1)',
    slug: 'handmade-crochet-daisy-lavender-mini-bouquet-pack-1',
    sourceUrl:
      'https://www.meesho.com/handmade-crochet-daisy-lavender-flower-bouquet-woolen-mini-arrangement-for-gifting-home-decor-pack-of-1/p/glaris',
    supplierCatalogId: 'glaris',
    supplierPid: '1003232980',
    supplierName: 'Maruti@mart (via Meesho)',
    manufacturerInfo: 'Maruti@mart, Katargam 395004, India',
    sourcePricePaise: 13500,
    dearHillsPricePaise: 18500,
    shortDescription:
      'Charming handmade woolen mini crochet floral bouquet wrapped with star-accent mesh and ribbon—a lasting gift and shelf decor piece that never wilts.',
    description: `Product Overview
This mini handmade crochet floral arrangement blends crisp yarn petal texture with translucent star-printed wrapping and a satin bow. Compact enough for bedside trays, office desks, or gift hampers, it stays bright year-round without watering.

Design & Details
- Hand-knitted yellow daisy/sunflower and lavender-inspired floral styling with green foliage sprigs
- Wrapped in neat layered kraft/mesh sleeves tied with a decorative ribbon
- Lightweight 100 g arrangement suited for birthdays, Secret Santa, and thank-you gestures

Specifications & Care
- Net Quantity: Pack of 1 mini bouquet
- Approximate Dimensions: 10 cm (L) × 1.5 cm (B) × 1.5 cm (H) | Weight: 100 g
- Keep dry and dust lightly with a soft dry brush.

${AFFILIATED_FOOTER}`,
    unit: 'piece',
    weightG: 100,
    dimensions: '10 × 1.5 × 1.5 cm (Mini Arrangement)',
    materials: 'Wool-blend knitting yarn, floral stem wire, decorative gift wrap',
    careInstructions: 'Keep dry; dust gently with a soft dry cloth.',
    attributes: {
      Material: 'Wool-Blend Yarn',
      Type: 'Artificial Handmade Bouquet',
      Colour: 'Yellow & Cream Wrap',
      'Net Quantity': '1',
      Occasion: 'Birthday, Desk Decor, Gifting',
      'Country of Origin': 'India',
    },
    stock: 10,
    galleryImages: makeGallery(
      'crochet-daisy-lavender-bouquet',
      4,
      'Handmade woolen crochet flower mini bouquet wrapped with ribbon for gifting',
    ),
    seoTitle: 'Handmade Mini Crochet Flower Bouquet (₹185) | Dear Hills',
    seoMetaDescription:
      'Gift this miniature handmade woolen crochet flower bouquet with satin ribbon wrap at ₹185 on Dear Hills. Long-lasting decor with ₹19 pan-India dispatch.',
    primaryKeyword: 'mini crochet flower bouquet',
  },
  {
    sku: 'DH-HMD-LVT-14',
    name: 'Handmade Lavender Yarn Tulip Crochet Flower Stem with Green Leaf',
    slug: 'handmade-lavender-yarn-tulip-crochet-flower-stem',
    sourceUrl:
      'https://www.meesho.com/handmade-lavender-yarn-tulip-crochet-flower-with-green-leaf-stem-single-floral-gift-bouquet-for-her/p/htssmm',
    supplierCatalogId: 'htssmm',
    supplierPid: '1077977326',
    supplierName: 'YarnBasket.in (via Meesho)',
    manufacturerInfo: 'SS Creation, Shastri Nagar, Piro, Bhojpur 802207, India',
    sourcePricePaise: 18900,
    dearHillsPricePaise: 23900,
    shortDescription:
      'Single hand-crocheted lavender cotton-yarn tulip bud with structured green stem and folded leaves—ready to style in bud vases or gift as a forever bloom.',
    description: `Product Overview
Crafted stitch by stitch from soft lavender cotton yarn, this single tulip flower stem captures a cupped bloom paired with fresh green leaves on a sturdy wire-supported stalk. Zero watering required—place it in a slim ceramic vase or bundle two stems for bedside table charm.

Design & Details
- Cupped lavender cotton-yarn tulip head with textured ribbing
- Hand-wrapped green stem and dual shaped tulip leaves
- Featherlight 50 g build measuring approx. 12 × 4 × 3 inches

Care & Handling
Dust softly with a clean microfiber cloth and keep out of soaking dampness.

${AFFILIATED_FOOTER}`,
    unit: 'piece',
    weightG: 50,
    dimensions: '12 × 4 × 3 in (Single Stem)',
    materials: 'Cotton crochet yarn with wrapped flexible stem',
    careInstructions: 'Keep dry; spot dust with a soft cloth or brush.',
    attributes: {
      Material: 'Cotton Yarn',
      Colour: 'Lavender Purple & Green',
      Type: 'Single Artificial Crochet Tulip',
      Dimensions: '12 × 4 × 3 in',
      'Net Quantity': '1',
      'Country of Origin': 'India',
    },
    stock: 10,
    galleryImages: makeGallery(
      'lavender-yarn-tulip-stem',
      3,
      'Handmade lavender cotton yarn crochet tulip flower stem with green leaf',
    ),
    seoTitle: 'Lavender Crochet Tulip Flower Stem (₹239) | Dear Hills',
    seoMetaDescription:
      'Shop this handmade lavender cotton yarn crochet tulip stem with green leaf at ₹239 on Dear Hills. Evergreen floral gift for bud vases & desks.',
    primaryKeyword: 'crochet tulip flower stem',
  },
  {
    sku: 'DH-HMD-MCT-15',
    name: 'Handwoven Cotton Macrame Boho Tote & Shoulder Bag (White)',
    slug: 'handwoven-cotton-macrame-boho-tote-shoulder-bag-white',
    sourceUrl:
      'https://www.meesho.com/nobel-handicraft-macrame-cotton-tote-bag-handwoven-boho-shoulder-bag/p/8zd01e',
    supplierCatalogId: '8zd01e',
    supplierPid: '543122546',
    supplierName: 'NOBEL HANDICRAFTS (via Meesho)',
    manufacturerInfo: 'NOBEL HANDICRAFT, India',
    sourcePricePaise: 18200,
    dearHillsPricePaise: 23200,
    shortDescription:
      'Breathable white handwoven macrame cotton tote bag featuring braided shoulder handles, open diamond knotting, and a push-lock closure for college, beach & daily errands.',
    description: `Product Overview
This crisp white macrame tote showcases classic diamond hand-knotting paired with comfortable braided dual straps. Light yet structured enough for a tablet, sunglasses, water bottle, and everyday pouch, it complements linen kurtas, sundresses, and casual denim.

Design & Specifications
- Openwork braided-lattice cotton macrame craft
- Size: Medium spacious carryall | 1 main compartment with push-lock closure
- Weight: Approx. 300 g | Colour: Pure White

Care Instructions
Spot clean in lukewarm soapy water, reshape on a flat towel, and dry in shade.

${AFFILIATED_FOOTER}`,
    unit: 'piece',
    weightG: 300,
    dimensions: 'Medium Free Size (Tote Silhouette)',
    materials: 'Handwoven braided cotton cord',
    careInstructions: 'Gentle cold spot wash only; do not wring; dry flat in shade.',
    attributes: {
      Material: 'Cotton Cord Fabric',
      Colour: 'White',
      Closure: 'Push Lock',
      Compartments: '1',
      Size: 'Medium',
      'Country of Origin': 'India',
    },
    stock: 10,
    galleryImages: makeGallery(
      'macrame-cotton-boho-tote-white',
      4,
      'Handwoven white cotton macrame diamond-knit boho tote shoulder bag',
    ),
    seoTitle: 'White Handwoven Macrame Boho Tote Bag (₹232) | Dear Hills',
    seoMetaDescription:
      'Carry effortless boho style with this handwoven white cotton macrame shoulder tote bag at ₹232 on Dear Hills. Push-lock closure, ₹19 delivery.',
    primaryKeyword: 'macrame cotton tote bag',
  },
  {
    sku: 'DH-HMD-BCB-16',
    name: 'Pure Cotton Boho Basket Tote Shoulder Bag for Women (Cream)',
    slug: 'pure-cotton-boho-basket-tote-shoulder-bag-cream',
    sourceUrl:
      'https://www.meesho.com/babeliene-lover-pure-cotton-boho-fancy-handbag-stylish-handmade-bag-basket-bohemian-tote-bags-shoulder-purse-for-ladies-girls-college-office-shopping-travel-1pcs/p/7yq50b',
    supplierCatalogId: '7yq50b',
    supplierPid: '481589723',
    supplierName: 'BABELIENE LOVER GALLERY (via Meesho)',
    manufacturerInfo: 'Godown T-2, Behind Halli Park, Panipat 132103, Haryana, India',
    sourcePricePaise: 26400,
    dearHillsPricePaise: 31400,
    shortDescription:
      'Roomy cream bohemian woven cotton basket tote bag with dual handles and button closure—built for college notebooks, office commutes, shopping & weekend travel.',
    description: `Product Overview
Textured self-design cotton weave meets structured basket-tote capacity in this warm cream bohemian shoulder handbag. Dual reinforced handles carry weight evenly while keeping your wallet, makeup kit, and essentials neat.

Design & Specifications
- Style: Bohemian Basket Tote with Two Handles & Button Closure
- Medium generous silhouette | 1 spacious compartment | 400 g weight
- Neutral cream palette that pairs with ethnic and everyday western outfits

Care Instructions
Spot clean with damp cloth and mild soap; air dry flat out of harsh sun.

${AFFILIATED_FOOTER}`,
    unit: 'piece',
    weightG: 400,
    dimensions: 'Medium Tote (Two Handles)',
    materials: 'Woven cotton textile fabric',
    careInstructions: 'Spot clean only; air dry away from direct heat.',
    attributes: {
      Material: 'Pure Cotton Fabric',
      Colour: 'Cream',
      Closure: 'Button',
      Handles: 'Two',
      Occasion: 'College, Office, Travel, Shopping',
      'Country of Origin': 'India',
    },
    stock: 10,
    galleryImages: makeGallery(
      'pure-cotton-boho-basket-tote-cream',
      4,
      'Cream pure cotton woven bohemian basket tote shoulder handbag for women',
    ),
    seoTitle: 'Cream Cotton Boho Basket Tote Bag (₹314) | Dear Hills',
    seoMetaDescription:
      'Shop this roomy cream cotton bohemian basket tote handbag with twin handles and button closure at ₹314 on Dear Hills. Great for college & travel.',
    primaryKeyword: 'boho cotton basket tote bag',
  },
  {
    sku: 'DH-HMD-KMB-17',
    name: 'Hand-Knotted Pure Cotton Macrame Bucket Shoulder Bag (White)',
    slug: 'hand-knotted-cotton-macrame-bucket-shoulder-bag-white',
    sourceUrl:
      'https://www.meesho.com/macrame-handbag-100-pure-cotton-bag-macrame-shoulder-bag-hand-knotted-macrame-bag/p/7lshsx',
    supplierCatalogId: '7lshsx',
    supplierPid: '459864609',
    supplierName: 'Sohaib store (via Meesho)',
    manufacturerInfo: 'Sohaib store, Ghaziabad 201206, Uttar Pradesh, India',
    sourcePricePaise: 20900,
    dearHillsPricePaise: 25900,
    shortDescription:
      'Artisanal white cotton hand-knotted macrame bucket shoulder bag (10 × 8 in) with twist closure, two braided straps, and featherlight 100 g carry.',
    description: `Product Overview
Hand-knotted in clean ivory-white cotton cord, this compact bucket shoulder bag blends patterned knotwork with sturdy dual straps and a secure twist closure. At just 100 g, it folds cleanly in suitcases for holidays.

Design & Specifications
- Size: 10 in (L) × 8 in (W) × 1 in profile (Onesize Bucket Silhouette)
- Twist closure with dual carry straps | Included straps
- Lightweight cotton textile build

Care Instructions
Hand wash gently in cool mild detergent and air dry horizontally.

${AFFILIATED_FOOTER}`,
    unit: 'piece',
    weightG: 100,
    dimensions: '10 × 8 × 1 in (Bucket Bag)',
    materials: 'Cotton macrame cord',
    careInstructions: 'Gentle cold hand wash; do not tumble dry; dry flat in shade.',
    attributes: {
      Material: 'Cotton Cord',
      Colour: 'White',
      Closure: 'Twist',
      Handles: 'Two',
      Trends: 'Bucket Bag',
      'Country of Origin': 'India',
    },
    stock: 10,
    galleryImages: makeGallery(
      'hand-knotted-cotton-macrame-bucket-bag',
      4,
      'White hand-knotted cotton macrame bucket shoulder handbag for women',
    ),
    seoTitle: 'Hand-Knotted Cotton Macrame Bucket Bag (₹259) | Dear Hills',
    seoMetaDescription:
      'Buy this featherlight white cotton hand-knotted macrame bucket shoulder bag (10×8 in) at ₹259 on Dear Hills with pan-India delivery.',
    primaryKeyword: 'hand knotted macrame bag',
  },
  {
    sku: 'DH-HMD-WFM-18',
    name: 'Handmade Colorful Woolen Floral Door & Floor Mat (Set of 2)',
    slug: 'handmade-woolen-floral-door-floor-mat-set-2',
    sourceUrl:
      'https://www.meesho.com/handcrafted-woolen-flower-mat-set-of-2-handmade-colorful-floral-floor-mats-decorative-home-door-entrance-decor/p/ihglea',
    supplierCatalogId: 'ihglea',
    supplierPid: '1117718866',
    supplierName: 'No.1 Enterprises (via Meesho)',
    manufacturerInfo: 'Komal, Sambhajinagar 431001, India',
    sourcePricePaise: 23000,
    dearHillsPricePaise: 28000,
    shortDescription:
      'Vibrant set of 2 handmade purple, magenta, and golden-yellow semi-circular floral tufted door & entrance mats—adds festive warmth to doorsteps and pooja corners.',
    description: `Product Overview
Brighten home entrances, balconies, or pooja spaces with this coordinated pair of petal-shaped handmade woolen floral mats. Deep violet-plum outer petals, bright fuchsia arches, and golden-yellow cores bring joyful festive color underfoot.

Design & Specifications
- Net Quantity: Set of 2 matching half-round floral floor mats
- Plush tufted colorful petal texture with neat border binding
- Lightweight indoor/covered doorway placement | Approx. 45 g total

Care Instructions
Shake clean outdoors or gently hand wash with cold mild soap; dry flat in shade.

${AFFILIATED_FOOTER}`,
    unit: 'set of 2',
    weightG: 45,
    dimensions: 'Free Size Half-Round Set of 2',
    materials: 'Handmade tufted woolen/acrylic pile yarn on backing base',
    careInstructions: 'Shake out dust regularly; cold gentle hand wash; dry flat.',
    attributes: {
      Material: 'Handmade Woolen Pile Yarn',
      Colour: 'Purple, Pink & Yellow Floral',
      'Net Quantity': '2 Mats',
      Occasion: 'Entrance, Pooja Room, Festive Decor',
      'Country of Origin': 'India',
    },
    stock: 10,
    galleryImages: makeGallery(
      'woolen-floral-floor-mat-set-2',
      4,
      'Set of 2 purple, pink and yellow handmade woolen floral door mats',
    ),
    seoTitle: 'Handmade Floral Door & Floor Mat Set of 2 (₹280)',
    seoMetaDescription:
      'Brighten your entrance with this handmade purple and yellow woolen floral floor mat set of 2 at ₹280 on Dear Hills. Festive home decor across India.',
    primaryKeyword: 'handmade woolen flower floor mat set',
  },
  {
    sku: 'DH-HMD-CMH-19',
    name: 'Handmade Cotton Yarn Crochet Mini Handbag with Chain Strap (Red)',
    slug: 'handmade-cotton-crochet-mini-handbag-chain-strap-red',
    sourceUrl:
      'https://www.meesho.com/premium-handmade-crochet-mini-handbag-for-women-cotton-yarn-knitted-purse-elegant-chain-strap-sling-bag-designer-fashion-shoulder-bag/p/g34ja6',
    supplierCatalogId: 'g34ja6',
    supplierPid: '972709278',
    supplierName: 'SLSCRAFT (via Meesho)',
    manufacturerInfo: 'BMS Collection, Karnal 132001, Haryana, India',
    sourcePricePaise: 62500,
    dearHillsPricePaise: 67500,
    shortDescription:
      'Rich crimson hand-crocheted cotton-yarn box sling mini handbag (16 × 12 cm) with metallic chain-detail strap and push-lock clasp for evening weddings & festive outings.',
    description: `Product Overview
Knitted in thick textured red cotton yarn into a structured box-sling silhouette (16 × 12 × 2 cm, 490 g), this evening mini purse elevates festive ethnicwear and party looks with a crisp push-lock clasp and metallic chain-accent shoulder strap.

Design & Specifications
- Pattern: Structured Textured Crochet Box Sling
- 1 Main Compartment with secure Push Lock closure
- Weight: 490 g (substantial structured build) | Occasion: Party / Bridal

Care Instructions
Brush lightly with soft bristles; wipe hardware clean with dry microfiber cloth.

${AFFILIATED_FOOTER}`,
    unit: 'piece',
    weightG: 490,
    dimensions: '16 × 2 × 12 cm (Structured Mini Sling)',
    materials: 'Heavy cotton crochet yarn with metallic chain hardware',
    careInstructions: 'Wipe dry cleanly; store inside dust pouch away from moisture.',
    attributes: {
      Material: 'Cotton Crochet Yarn',
      Colour: 'Red',
      Closure: 'Push Lock',
      Dimensions: '16 × 12 × 2 cm',
      Occasion: 'Party, Wedding, Festive',
      'Country of Origin': 'India',
    },
    stock: 10,
    galleryImages: makeGallery(
      'crochet-mini-chain-sling-handbag-red',
      4,
      'Handmade red cotton crochet mini structured box sling handbag with chain strap',
    ),
    seoTitle: 'Red Crochet Mini Box Sling Handbag (₹675) | Dear Hills',
    seoMetaDescription:
      'Carry festive elegance with this structured red cotton crochet mini sling purse & chain strap (₹675, COD available over ₹400) on Dear Hills.',
    primaryKeyword: 'handmade crochet mini handbag',
  },
  {
    sku: 'DH-HMD-MHP-20',
    name: 'Ahava Handmade Beaded Mini Heart Drawstring Handbag (Dark Pink)',
    slug: 'ahava-handmade-beaded-mini-heart-handbag-dark-pink',
    sourceUrl:
      'https://www.meesho.com/whimsy-weaves-ahava-mini-heart-handbag-dark-pink-only-the-product-mentioned-is-included-all-other-items-shown-are-for-illustration-purposes-only/p/hlimaq',
    supplierCatalogId: 'hlimaq',
    supplierPid: '1064065634',
    supplierName: 'Whimsy Weaves (via Meesho)',
    manufacturerInfo: 'WHIMSY WEAVES, 11A Sarojini Naidu Sarani, Kolkata 700017, West Bengal, India',
    sourcePricePaise: 48300,
    dearHillsPricePaise: 53300,
    shortDescription:
      'Statement dark-pink hand-beaded mini heart handbag trimmed with lustrous faux-pearl edge beads, satin bow detail, and a beaded sling strap for weddings & date nights.',
    description: `Product Overview
Hand-strung bead by bead into a crisp heart silhouette (15 × 15 cm), the Ahava Dark Pink Mini Heart Purse pairs faceted rose-pink beads with creamy pearl borders, a delicate ribbon bow, and an all-beaded crossbody sling handle. Ideal for mehendi brunches, date nights, or thoughtful romantic gifting.

Notice on Studio Props
Only the single dark pink beaded mini heart handbag is included; decorative props shown in styled photos are for illustration only.

Specifications & Care
- Dimensions: 15 × 15 × 2 cm | Weight: 165 g | Closure: Drawstring pouch lining
- Wipe beads softly with a clean damp cloth and store flat.

${AFFILIATED_FOOTER}`,
    unit: 'piece',
    weightG: 165,
    dimensions: '15 × 15 × 2 cm (Mini Heart Bag)',
    materials: 'Hand-woven glossy acrylic & faux-pearl beads, satin ribbon bow',
    careInstructions: 'Wipe with dry/slightly damp soft cloth; store flat in pouch.',
    attributes: {
      Material: 'Hand-Strung Acrylic & Pearl Beads',
      Colour: 'Dark Pink',
      Shape: 'Mini Heart',
      Dimensions: '15 × 15 × 2 cm',
      Occasion: 'Wedding, Party, Gifting',
      'Country of Origin': 'India',
    },
    stock: 10,
    galleryImages: makeGallery(
      'ahava-mini-heart-handbag-dark-pink',
      4,
      'Dark pink handmade beaded mini heart handbag with faux-pearl trim and bow',
    ),
    seoTitle: 'Dark Pink Handmade Beaded Mini Heart Bag (₹533) | Dear Hills',
    seoMetaDescription:
      'Shop the dark pink handmade pearl-trimmed beaded mini heart sling bag (₹533, COD eligible) at Dear Hills. Gorgeous wedding & romantic gift pick.',
    primaryKeyword: 'handmade beaded heart handbag pink',
  },
  {
    sku: 'DH-HMD-MHR-21',
    name: 'Ahava Handmade Beaded Mini Heart Drawstring Handbag (Red)',
    slug: 'ahava-handmade-beaded-mini-heart-handbag-red',
    sourceUrl:
      'https://www.meesho.com/whimsy-weaves-ahava-mini-heart-handbag-red-only-the-product-mentioned-is-included-all-other-items-shown-are-for-illustration-purposes-only/p/fuu1q4',
    supplierCatalogId: 'fuu1q4',
    supplierPid: '958783036',
    supplierName: 'Whimsy Weaves (via Meesho)',
    manufacturerInfo: 'WHIMSY WEAVES, 11A Sarojini Naidu Sarani, Kolkata 700017, West Bengal, India',
    sourcePricePaise: 34600,
    dearHillsPricePaise: 39600,
    shortDescription:
      'Crimson-red hand-beaded mini heart shoulder purse framed with creamy pearl bead edging and a matching strap—statement festive and Valentine gifting under ₹400.',
    description: `Product Overview
Crafted by hand in Kolkata from lustrous ruby-red acrylic beads edged cleanly with pearl trim (15 × 15 cm, 165 g), this sculptural mini heart purse adds playful glamour to festive sarees, bridal events, and party ensembles.

Notice on Studio Props
Only the single red beaded mini heart handbag is included; background studio props are shown for styling illustration only.

Specifications & Care
- Closure: Inner drawstring | Occasion: Party / Bridal / Valentine Gifting
- Wipe softly with a microfiber cloth and store flat out of sharp pressure.

${AFFILIATED_FOOTER}`,
    unit: 'piece',
    weightG: 165,
    dimensions: '15 × 15 × 2 cm (Mini Heart)',
    materials: 'Hand-strung acrylic & faux-pearl beads',
    careInstructions: 'Wipe lightly with soft dry cloth; store padded cleanly.',
    attributes: {
      Material: 'Hand-Strung Acrylic & Pearl Beads',
      Colour: 'Ruby Red',
      Shape: 'Mini Heart',
      Dimensions: '15 × 15 × 2 cm',
      Occasion: 'Party, Bridal, Romantic Gift',
      'Country of Origin': 'India',
    },
    stock: 10,
    galleryImages: makeGallery(
      'ahava-mini-heart-handbag-red',
      4,
      'Ruby red handmade beaded mini heart handbag with pearl trim and beaded handle',
    ),
    seoTitle: 'Red Handmade Beaded Mini Heart Purse (₹396) | Dear Hills',
    seoMetaDescription:
      'Carry festive charm with this ruby-red pearl-trimmed handmade beaded mini heart bag at ₹396 on Dear Hills. Pan-India ₹19 delivery.',
    primaryKeyword: 'red handmade beaded heart bag',
  },
  {
    sku: 'DH-HMD-SYP-22',
    name: 'Sunshine Yellow Woven Rope Mini Sling Purse with Colourful Beads',
    slug: 'sunshine-yellow-woven-rope-mini-sling-purse-beads',
    sourceUrl:
      'https://www.meesho.com/sunshine-yellow-woven-mini-purse-for-women-handmade-rope-sling-bag-with-colourful-bead-embellishments-for-casual-party-wear/p/izj71j',
    supplierCatalogId: 'izj71j',
    supplierPid: '1148073319',
    supplierName: 'Khushi Krafts (via Meesho)',
    manufacturerInfo: 'Khushi Panipat, Panipat 132103, Haryana, India',
    sourcePricePaise: 38400,
    dearHillsPricePaise: 43400,
    shortDescription:
      'Vibrant sunshine-yellow handmade rope mini circular sling bag (6 × 6 × 2 in) accented with cheerful colourful beads and secure zip closure for casual brunches & holidays.',
    description: `Product Overview
Handwoven from sturdy yellow textile cord into a neat 6 × 6 inch round mini sling purse, this sunny accessory stands out with colourful artisan bead accents along the front edge and a zip closure that holds keys, lip balm, cards, and cash securely.

Design & Specifications
- Dimensions: 6 × 6 × 2 inches | Weight: 350 g
- 1 Main Zippered Compartment | Comfortable single sling strap
- Colour: Sunshine Yellow with Multicolour Bead Trim

Care Instructions
Spot clean with damp cloth and mild soap; avoid soaking beads; air dry in shade.

${AFFILIATED_FOOTER}`,
    unit: 'piece',
    weightG: 350,
    dimensions: '6 × 6 × 2 in (Mini Zip Sling)',
    materials: 'Woven textile rope cord & decorative beads',
    careInstructions: 'Spot clean lightly; keep hardware and beads dry.',
    attributes: {
      Material: 'Woven Cord & Beads',
      Colour: 'Sunshine Yellow',
      Closure: 'Zip',
      Dimensions: '6 × 6 × 2 in',
      Occasion: 'Casual, Brunch, Party, Resort',
      'Country of Origin': 'India',
    },
    stock: 10,
    galleryImages: makeGallery(
      'sunshine-yellow-beaded-rope-sling-purse',
      4,
      'Sunshine yellow handmade woven rope mini sling purse with colourful bead accents',
    ),
    seoTitle: 'Yellow Woven Rope Mini Sling Purse (₹434) | Dear Hills',
    seoMetaDescription:
      'Add a cheerful pop with this sunshine-yellow handmade woven rope mini sling bag with colourful beads & zip closure (₹434, COD available) on Dear Hills.',
    primaryKeyword: 'woven rope mini sling bag',
  },
  {
    sku: 'DH-HMD-GFH-23',
    name: 'Embellished Multicolor Handmade Fancy Handbag for Women',
    slug: 'embellished-multicolor-handmade-fancy-handbag-women',
    sourceUrl: 'https://www.meesho.com/graceful-fancy-women-handbags/p/7myb53',
    supplierCatalogId: '7myb53',
    supplierPid: '461815527',
    supplierName: 'CRAFTED CREATIONS & DECOR (via Meesho)',
    manufacturerInfo: 'Crafted Creations and Decor, India',
    sourcePricePaise: 70700,
    dearHillsPricePaise: 75700,
    shortDescription:
      'Structured two-compartment multicolor embellished handmade ethnic/bridal handbag with twin handles and zipper closure—styled to complete wedding and festive wear.',
    description: `Product Overview
Built for sangeet nights, weddings, and festive gatherings, this embellished multicolor handmade handbag features rich decorative needlework across structured fabric panels, supported by twin handles, 2 organised zip compartments, and a 480 g durable build.

Specifications & Care
- Compartments: 2 Zippered Sections | Handles: Two
- Weight: 480 g | Free Size Structured Ethnic Handbag
- Dust gently with dry cloth; store upright inside protective cloth cover.

${AFFILIATED_FOOTER}`,
    unit: 'piece',
    weightG: 480,
    dimensions: 'Free Size (2 Zippered Compartments)',
    materials: 'Embellished decorative textile fabric',
    careInstructions: 'Wipe dry cleanly; avoid direct moisture or rough abrasion.',
    attributes: {
      Material: 'Embellished Fabric',
      Colour: 'Multicolor',
      Compartments: '2',
      Closure: 'Zip',
      Occasion: 'Ethnic, Bridal, Festive',
      'Country of Origin': 'India',
    },
    stock: 10,
    galleryImages: makeGallery(
      'embellished-multicolor-fancy-handbag',
      1,
      'Multicolor embellished handmade festive & bridal women handbag with two handles',
    ),
    seoTitle: 'Embellished Multicolor Bridal Handbag (₹757) | Dear Hills',
    seoMetaDescription:
      'Complete festive looks with this structured 2-compartment embellished multicolor handmade handbag at ₹757 (COD eligible) on Dear Hills India.',
    primaryKeyword: 'handmade fancy women handbag',
  },
  {
    sku: 'DH-HMD-MCS-24',
    name: 'Boho Chic Fringe Macrame Crossbody Sling Bag (Off White)',
    slug: 'boho-fringe-macrame-crossbody-sling-bag-off-white',
    sourceUrl:
      'https://www.meesho.com/alfa-handmade-cotton-macrame-crossbody-sling-bag-for-women-with-fringe-boho-chic-handwoven-shoulder-purse-color-off-white/p/es1o9e',
    supplierCatalogId: 'es1o9e',
    supplierPid: '893633810',
    supplierName: 'ALFA KNOTS (via Meesho)',
    manufacturerInfo: 'Craft plus, Kalchhina, Modinagar, Ghaziabad 245304, UP, India',
    sourcePricePaise: 22200,
    dearHillsPricePaise: 27200,
    shortDescription:
      'Handwoven off-white boho macrame crossbody sling bag finished with flowing fringe tassels and zip closure—stylish everyday companion for concerts, campuses & beach getaways.',
    description: `Product Overview
Combining structured hand-knotted front panels with soft cascading fringe trim, this off-white boho crossbody sling bag keeps phone, keys, sunglasses, and mini wallet securely zipped up hands-free.

Specifications & Care
- Approximate Profile: 10 × 7 × 30 in (overall drop with fringe & strap) | Weight: 300 g
- 1 Main Compartment with smooth Zip Closure
- Comb fringe softly by hand; spot clean cool and hang dry in shade.

${AFFILIATED_FOOTER}`,
    unit: 'piece',
    weightG: 300,
    dimensions: '10 × 7 in Body (With Fringe Drop)',
    materials: 'Hand-knotted polyester/cotton macrame cord',
    careInstructions: 'Spot clean gently; finger-comb fringe; air dry out of direct sun.',
    attributes: {
      Material: 'Handwoven Macrame Cord',
      Colour: 'Off White / Multi Fringe',
      Closure: 'Zip',
      Compartments: '1',
      Occasion: 'Casual, Travel, Festival',
      'Country of Origin': 'India',
    },
    stock: 10,
    galleryImages: makeGallery(
      'boho-fringe-macrame-crossbody-offwhite',
      4,
      'Off-white handwoven boho chic macrame crossbody sling bag with flowing fringe tassels',
    ),
    seoTitle: 'Off-White Fringe Macrame Crossbody Bag (₹272) | Dear Hills',
    seoMetaDescription:
      'Carry effortless bohemian charm with this off-white fringe macrame crossbody zip sling purse at ₹272 on Dear Hills. ₹19 pan-India dispatch.',
    primaryKeyword: 'fringe macrame crossbody bag',
  },
  {
    sku: 'DH-HMD-BWS-25',
    name: 'Handmade Blue & White Woven Canvas Crossbody Sling Bag with Tassels',
    slug: 'handmade-blue-white-woven-canvas-sling-bag-tassels',
    sourceUrl:
      'https://www.meesho.com/handcrafted-blue-white-woven-crossbody-sling-bag-for-women-girls-with-tassels/p/iv6jc2',
    supplierCatalogId: 'iv6jc2',
    supplierPid: '1140764258',
    supplierName: 'M.JStore (via Meesho)',
    manufacturerInfo: 'M.JStore Supplier Unit, Panipat 132103, India',
    sourcePricePaise: 17800,
    dearHillsPricePaise: 22800,
    shortDescription:
      'Artisanal indigo-blue and ivory textured woven canvas crossbody sling bag with twin zip compartments and corner tassels—ideal lightweight companion under ₹230.',
    description: `Product Overview
Textured blue-and-ivory woven canvas meets crisp functionality in this compact 9 × 11 inch crossbody sling purse. Two separate zip compartments keep phones safe from keys, accented playfully by handmade yarn corner tassels.

Specifications & Care
- Material: Textured Woven Canvas | Weight: 300 g
- 2 Compartments with Zip Closure | Single Shoulder Strap
- Spot clean in cool water; air dry in shade.

${AFFILIATED_FOOTER}`,
    unit: 'piece',
    weightG: 300,
    dimensions: '9 × 11 × 1 in (2-Zip Crossbody)',
    materials: 'Woven canvas & fabric jute-blend sling strap',
    careInstructions: 'Spot wash cold with gentle detergent; dry flat in shade.',
    attributes: {
      Material: 'Textured Woven Canvas',
      Colour: 'Blue & White',
      Compartments: '2',
      Closure: 'Zip',
      Dimensions: '9 × 11 × 1 in',
      'Country of Origin': 'India',
    },
    stock: 10,
    galleryImages: makeGallery(
      'blue-white-woven-tassel-sling-bag',
      4,
      'Handmade blue and white textured woven canvas crossbody sling bag with corner tassels',
    ),
    seoTitle: 'Blue & White Woven Canvas Sling Bag (₹228) | Dear Hills',
    seoMetaDescription:
      'Shop this 2-compartment blue & white handmade woven canvas crossbody sling purse with tassels at ₹228 on Dear Hills. Everyday value!',
    primaryKeyword: 'woven canvas crossbody sling bag',
  },
  {
    sku: 'DH-HMD-TWS-26',
    name: 'Teal & Off-White Tribal Geometric Woven Sling Bag with Tassels',
    slug: 'teal-offwhite-tribal-geometric-woven-sling-bag-tassels',
    sourceUrl:
      'https://www.meesho.com/teal-blue-off-white-tribal-woven-sling-bag-for-women-geometric-pattern-handcrafted-style-shoulder-bag-with-tassel-fringe-detailing/p/id2hub',
    supplierCatalogId: 'id2hub',
    supplierPid: '1110342611',
    supplierName: 'Mattrica Home Furnishings (via Meesho)',
    manufacturerInfo: 'Mattrica Home Furnishing, Purewal Colony, Panipat 132102, India',
    sourcePricePaise: 23700,
    dearHillsPricePaise: 28700,
    shortDescription:
      'Striped teal-blue and off-white tribal geometric woven canvas sling bag with bottom tassel fringe, single crossbody strap, and full top zip for daily casual wear.',
    description: `Product Overview
Eye-catching tribal geometric motifs woven into crisp teal and off-white canvas make this 200 g shoulder sling an easy upgrade to denim and kurtis. Features smooth zip closure and dense lower tassel-fringe detailing.

Specifications & Care
- 1 Main Zippered Compartment | Medium Capacity | Weight: 200 g
- Included: 1 Teal Tribal Woven Fringe Tassel Sling Bag
- Spot clean cold and dry in shade.

${AFFILIATED_FOOTER}`,
    unit: 'piece',
    weightG: 200,
    dimensions: '20 × 30 cm Body (Approx. 45 cm Total with Fringe/Drop)',
    materials: 'Textured tribal woven canvas with cotton tassels',
    careInstructions: 'Spot clean gently; dry naturally away from direct sunlight.',
    attributes: {
      Material: 'Woven Canvas',
      Colour: 'Teal Blue & Off-White',
      Pattern: 'Tribal Geometric',
      Closure: 'Zip',
      'Country of Origin': 'India',
    },
    stock: 10,
    galleryImages: makeGallery(
      'teal-offwhite-tribal-fringe-sling-bag',
      4,
      'Teal blue and off-white tribal geometric woven canvas shoulder sling bag with tassels',
    ),
    seoTitle: 'Teal Tribal Geometric Woven Sling Bag (₹287) | Dear Hills',
    seoMetaDescription:
      'Carry bold tribal patterns with this teal & off-white woven canvas fringe sling bag at ₹287 on Dear Hills. Lightweight & zip secured.',
    primaryKeyword: 'tribal woven sling bag',
  },
  {
    sku: 'DH-HMD-LRP-27',
    name: 'Handmade Knitted Lavender & White Crochet Rose Stems (Set of 2)',
    slug: 'handmade-knitted-lavender-white-crochet-rose-set-2',
    sourceUrl:
      'https://www.meesho.com/woolzy-handmade-crochet-lavender-white-rose-flower-set-of-2-lavender-white-woolen-knitted-artificial-rose-stems-with-leaves-for-home-decor-bouquet-gift/p/j7k45t',
    supplierCatalogId: 'j7k45t',
    supplierPid: '1161553169',
    supplierName: 'Woolzy (via Meesho)',
    manufacturerInfo: 'Woolzy, Faridabad 121005, Haryana, India',
    sourcePricePaise: 19200,
    dearHillsPricePaise: 24200,
    shortDescription:
      'Paired set of 2 hand-knitted crochet rose stems—one soft lavender and one classic cream-white rose with sculpted green leaves for romantic gifting and bud vases.',
    description: `Product Overview
This duo from Woolzy combines a pastel lavender knitted rose stem with a matching ivory-white rose, each built with layered swirled petals and wired leaves so you can bend stems cleanly into tabletop vases or gift wraps.

Specifications & Care
- Net Quantity: Set of 2 Rose Stems | Weight: 100 g
- Dimensions: Approx. 5 in Height × 2.5 in Bloom Spread
- Dust softly with a dry brush; keep dry.

${AFFILIATED_FOOTER}`,
    unit: 'set of 2',
    weightG: 100,
    dimensions: '2.5 × 2.5 × 5 in (Set of 2 Stems)',
    materials: 'Soft knitted polyester/wool-blend crochet yarn with stem leaves',
    careInstructions: 'Keep dry; gently remove dust with soft cloth.',
    attributes: {
      Material: 'Knitted Crochet Yarn',
      Colour: 'Lavender & Cream White',
      'Net Quantity': '2 Rose Stems',
      Occasion: 'Anniversary, Valentine, Home Vase Decor',
      'Country of Origin': 'India',
    },
    stock: 10,
    galleryImages: makeGallery(
      'crochet-lavender-white-rose-set-2',
      1,
      'Set of 2 handmade knitted crochet lavender and white rose stems with green leaves',
    ),
    seoTitle: 'Lavender & White Crochet Rose Set of 2 (₹242) | Dear Hills',
    seoMetaDescription:
      'Gift everlasting knitted blooms with this set of 2 handmade lavender & white crochet rose stems at ₹242 on Dear Hills. Ideal keepsake gift.',
    primaryKeyword: 'crochet lavender white rose stems',
  },
  {
    sku: 'DH-HMD-RRS-28',
    name: 'Handmade Knitted Red Crochet Rose Flowers Bouquet (Pack of 6)',
    slug: 'handmade-knitted-red-crochet-6-roses-bouquet',
    sourceUrl:
      'https://www.meesho.com/handmade-crochet-6-rose-flowers-for-decoration-artificial-wool-knitted-red-roses-diy-craft-gift-home-decor-flowers/p/j20yjv',
    supplierCatalogId: 'j20yjv',
    supplierPid: '1152261355',
    supplierName: 'Knit fab by Aimee. (via Meesho)',
    manufacturerInfo: 'Knit Fab, 939 G Block, Shaheed Bhagat Singh Nagar, Ludhiana 141012, India',
    sourcePricePaise: 39800,
    dearHillsPricePaise: 44800,
    shortDescription:
      'Six lush crimson-red handmade knitted cotton-yarn roses crafted for timeless anniversary bouquets, DIY vase arrangements, and zero-wilt home centerpieces.',
    description: `Product Overview
Crafted carefully from soft red cotton crochet yarn, this generous Pack of 6 red roses brings classic romance without wilting petals. Arrange all six together as an anniversary centerpiece, tuck individual stems into gift hampers, or style on bedroom vanities.

Specifications & Care
- Net Quantity: 6 Red Crochet Roses | Weight: 100 g
- Dimensions: Approx. 10 × 3 × 3 in | Type: Forever Artificial Blooms
- Keep dry and fluff petals by hand.

${AFFILIATED_FOOTER}`,
    unit: 'pack of 6',
    weightG: 100,
    dimensions: '10 × 3 × 3 in (6 Rose Stems)',
    materials: 'Hand-crocheted soft cotton yarn, stem wire & foliage',
    careInstructions: 'Do not submerge in water; dust with soft dry cloth.',
    attributes: {
      Material: 'Cotton Crochet Yarn',
      Colour: 'Classic Crimson Red',
      'Net Quantity': '6 Roses',
      Occasion: 'Anniversary, Valentine, Home Centerpiece',
      'Country of Origin': 'India',
    },
    stock: 10,
    galleryImages: makeGallery(
      'knitted-red-crochet-6-roses-bouquet',
      4,
      'Pack of 6 handmade knitted red cotton crochet rose stems for anniversary gifting',
    ),
    seoTitle: 'Handmade 6 Red Crochet Rose Bouquet (₹448) | Dear Hills',
    seoMetaDescription:
      'Surprise loved ones with 6 evergreen handmade knitted red crochet roses (₹448, COD eligible) on Dear Hills India. Zero-wilt romantic gifting.',
    primaryKeyword: 'handmade 6 crochet red roses',
  },
  {
    sku: 'DH-HMD-RRB-29',
    name: 'Handmade Red, Pink & White Knitted Crochet Rose Bunch (Pack of 6)',
    slug: 'handmade-red-pink-white-crochet-rose-bunch-6',
    sourceUrl:
      'https://www.meesho.com/crochet-rose-bouquet-pack-of-6-handmade-woolen-knitted-artificial-flowers-red-pink-white-rose-bunch-for-birthday-anniversary-valentines-day-home-decoration-gift/p/j7s6eu',
    supplierCatalogId: 'j7s6eu',
    supplierPid: '1161929334',
    supplierName: 'Knit fab by Aimee. (via Meesho)',
    manufacturerInfo: 'Knit Fab, 939 G Block, Shaheed Bhagat Singh Nagar, Ludhiana 141012, India',
    sourcePricePaise: 36300,
    dearHillsPricePaise: 41300,
    shortDescription:
      'Vibrant Pack of 6 red, blush-pink, and ivory-white knitted woolen crochet roses bundled with green leaves for effortless birthdays, anniversaries & room decor.',
    description: `Product Overview
A cheerful trio-toned flower bunch uniting ruby red, soft rose pink, and ivory cream knitted crochet roses (Pack of 6) with shaped leaves. Designed as an evergreen alternative to fresh flowers that keeps bedrooms, dining tables, and work desks welcoming.

Specifications & Care
- Net Quantity: Pack of 6 Tricolour Roses | Weight: 100 g
- Dimensions: Approx. 14.5 × 15 × 15 cm
- Store out of direct water; gently shake clean.

${AFFILIATED_FOOTER}`,
    unit: 'pack of 6',
    weightG: 100,
    dimensions: '14.5 × 15 × 15 cm (Pack of 6)',
    materials: 'Hand-knitted woolen crochet yarn with flexible stem wire',
    careInstructions: 'Keep dry; dust lightly with a soft brush.',
    attributes: {
      Material: 'Hand-Knitted Crochet Yarn',
      Colour: 'Red, Pink & White',
      'Net Quantity': '6 Roses',
      Occasion: 'Birthday, Anniversary, Housewarming',
      'Country of Origin': 'India',
    },
    stock: 10,
    galleryImages: makeGallery(
      'crochet-red-pink-white-rose-bouquet-6',
      4,
      'Pack of 6 red, blush pink and white handmade woolen knitted crochet rose bouquet',
    ),
    seoTitle: '6 Red, Pink & White Crochet Roses (₹413) | Dear Hills',
    seoMetaDescription:
      'Gift this evergreen Pack of 6 red, pink & white knitted crochet roses at ₹413 (COD available) on Dear Hills India. Crafted forever blooms.',
    primaryKeyword: 'crochet rose bouquet pack of 6',
  },
  {
    sku: 'DH-HMD-PTL-30',
    name: 'Handmade Pink Tulip & Lily Forever Bouquet with Satin Ribbon',
    slug: 'handmade-pink-tulip-lily-forever-bouquet-satin-ribbon',
    sourceUrl:
      'https://www.meesho.com/beautiful-handmade-pink-tulip-lily-pipe-cleaner-flower-bouquet-artificial-forever-flowers-with-satin-ribbon/p/jiu6ji',
    supplierCatalogId: 'jiu6ji',
    supplierPid: '1180498590',
    supplierName: 'Gold Vibes (via Meesho)',
    manufacturerInfo: 'Golden Vibe, Malakpet, Hyderabad 500036, Telangana, India',
    sourcePricePaise: 41500,
    dearHillsPricePaise: 46500,
    shortDescription:
      'Hand-sculpted blush-pink tulip and lily forever bouquet finished with soft fuzzy petals, lush green foliage, layered wrapping paper, and a satin ribbon bow.',
    description: `Product Overview
Built carefully by hand from plush velvet chenille pipe-cleaner blooms and cotton yarn accents, this pink lily and tulip arrangement captures soft full petals and delicate stamens wrapped in gift presentation paper with a gleaming satin bow—zero wilting, 100% keepsake joy.

Specifications & Care
- Dimensions: 26 × 28 × 26 cm | Weight: 120 g | Pack of 1 Bouquet
- Keep away from damp moisture; reshape bendable petals gently by hand.

${AFFILIATED_FOOTER}`,
    unit: 'piece',
    weightG: 120,
    dimensions: '26 × 28 × 26 cm (Wrapped Bouquet)',
    materials: 'Plush velvet chenille stems, cotton accents, satin ribbon & gift wrap',
    careInstructions: 'Keep completely dry; dust softly using cool dry air or clean brush.',
    attributes: {
      Material: 'Chenille Stems & Cotton Accents',
      Colour: 'Blush Pink & White',
      Presentation: 'Wrapped Bouquet with Satin Ribbon',
      Dimensions: '26 × 28 × 26 cm',
      'Country of Origin': 'India',
    },
    stock: 10,
    galleryImages: makeGallery(
      'pink-tulip-lily-pipe-cleaner-bouquet',
      4,
      'Handmade pink tulip and lily plush forever flower bouquet wrapped with satin ribbon',
    ),
    seoTitle: 'Pink Tulip & Lily Forever Bouquet (₹465) | Dear Hills',
    seoMetaDescription:
      'Order this handmade pink tulip and lily plush forever bouquet with satin ribbon at ₹465 (COD eligible) on Dear Hills India. Ready-to-gift floral art.',
    primaryKeyword: 'handmade pink tulip lily bouquet',
  },
  {
    sku: 'DH-HMD-DBG-31',
    name: 'Knitted Crochet Daisy Flower Bouquet in Gift Box (Pink & White)',
    slug: 'knitted-crochet-daisy-flower-bouquet-gift-box-pink',
    sourceUrl:
      'https://www.meesho.com/crochet-daisy-flower-bouquet-with-gift-box-artificial-knitted-wool-flowers-arrangement-for-birthday-gift-wedding-room-decor/p/jgbvi9',
    supplierCatalogId: 'jgbvi9',
    supplierPid: '1176285249',
    supplierName: 'DONKIT (via Meesho)',
    manufacturerInfo: 'Doknit, Katargam, Surat 395004, Gujarat, India',
    sourcePricePaise: 16400,
    dearHillsPricePaise: 21400,
    shortDescription:
      'Ready-to-gift knitted wool daisy flower bouquet in a tidy pink-accented gift box—sweet budget keepsake at ₹214 for birthdays, weddings & bedside room decor.',
    description: `Product Overview
Arriving neatly arranged inside a presentation gift box (14.5 × 10 × 1.5 cm, 200 g), this knitted wool daisy bouquet pairs fluffy golden-center blooms with warm pink accents so you can hand it straight to friends, teachers, or loved ones without extra wrapping.

Specifications & Care
- Net Quantity: 1 Boxed Crochet Daisy Bouquet | Weight: 200 g
- Dust box and blooms cleanly with dry tissue or brush.

${AFFILIATED_FOOTER}`,
    unit: 'piece',
    weightG: 200,
    dimensions: '14.5 × 10 × 1.5 cm (Gift Boxed)',
    materials: 'Knitted wool crochet yarn & presentation gift box',
    careInstructions: 'Keep away from dampness; dust softly with a dry brush.',
    attributes: {
      Material: 'Knitted Wool Yarn',
      Colour: 'Pink & Ivory',
      Presentation: 'Included Gift Box',
      'Net Quantity': '1',
      Occasion: 'Birthday Gift, Wedding Favor, Desk Decor',
      'Country of Origin': 'India',
    },
    stock: 10,
    galleryImages: makeGallery(
      'crochet-daisy-bouquet-gift-box-pink',
      4,
      'Knitted crochet daisy flower bouquet inside pink gift box for birthdays and decor',
    ),
    seoTitle: 'Crochet Daisy Bouquet in Gift Box (₹214) | Dear Hills',
    seoMetaDescription:
      'Gift this charming knitted crochet daisy flower bouquet in a neat presentation box at ₹214 on Dear Hills. Ready for birthdays & favors.',
    primaryKeyword: 'crochet daisy bouquet gift box',
  },
  {
    sku: 'DH-HMD-BDB-32',
    name: 'Handmade Knitted Blue Daisy Flower Bouquet with Gift Wrapping',
    slug: 'handmade-knitted-blue-daisy-flower-bouquet-gift-wrapped',
    sourceUrl:
      'https://www.meesho.com/handmade-crochet-flower-bouquet-knitted-blue-daisy-flower-bouquet-with-gift-wrapping-artificial-flower-bouquet-for-birthday-anniversary-valentines-gift/p/fy8w9t',
    supplierCatalogId: 'fy8w9t',
    supplierPid: '964514657',
    supplierName: 'SHREE RADHEY GIFT GALLERY (via Meesho)',
    manufacturerInfo: 'Shree Radhey Gift Gallery, Delhi 110006 / Ambala 134003, India',
    sourcePricePaise: 62100,
    dearHillsPricePaise: 67100,
    shortDescription:
      'Grand 40 cm sky-blue knitted cotton crochet daisy bouquet layered with realistic eucalyptus foliage, sheer organza ribbon, and pastel blue gift wrap.',
    description: `Product Overview
Sized generously at 40 cm height × 22 cm breadth for statement unboxings, this sky-blue knitted cotton daisy bouquet blends puffy light-blue crochet petals and a sunny golden center with lush textured foliage sprays, crisp sky-blue florist paper, and a translucent white organza bow.

Specifications & Care
- Dimensions: 40 × 22 × 12 cm | Weight: 200 g | Full-size Wrapped Bouquet
- Store upright out of direct sunlight to retain crisp paper folds and yarn colour.

${AFFILIATED_FOOTER}`,
    unit: 'piece',
    weightG: 200,
    dimensions: '40 × 22 × 12 cm (Statement Bouquet)',
    materials: 'Cotton crochet yarn, artificial eucalyptus foliage, florist wrap & organza bow',
    careInstructions: 'Keep dry away from heat; lightly dust petals with soft dry brush.',
    attributes: {
      Material: 'Cotton Crochet Yarn',
      Colour: 'Sky Blue & Ivory',
      Dimensions: '40 × 22 × 12 cm',
      Presentation: 'Deluxe Gift Wrap & Organza Bow',
      Occasion: 'Birthday, Anniversary, Valentine Gift',
      'Country of Origin': 'India',
    },
    stock: 10,
    galleryImages: makeGallery(
      'knitted-blue-daisy-gift-wrapped-bouquet',
      3,
      'Large handmade sky-blue knitted crochet daisy flower bouquet with gift wrapping and white organza bow',
    ),
    seoTitle: 'Knitted Blue Daisy Crochet Bouquet (₹671) | Dear Hills',
    seoMetaDescription:
      'Impress with this 40 cm sky-blue knitted cotton crochet daisy bouquet in deluxe gift wrap at ₹671 (COD eligible) on Dear Hills India.',
    primaryKeyword: 'knitted blue daisy flower bouquet',
  },
];

function ensureHandmadeCategory(db: Db): string {
  const existing = queryOne<{ id: string }>(
    db,
    'SELECT id FROM categories WHERE slug = ? LIMIT 1',
    HANDMADE_CAT_SLUG,
  );
  if (existing) return existing.id;

  const catId = 'cat_crafts_handicrafts';
  execute(
    db,
    `INSERT OR IGNORE INTO categories (id, slug, name, description, sort_order, is_active)
     VALUES (?, ?, ?, ?, 10, 1)`,
    catId,
    HANDMADE_CAT_SLUG,
    'Handmade Crafts & Handicrafts',
    'Artisan-crafted home decor, bags, crochet flowers, macrame, and handmade gifting pieces sourced from verified Indian craft suppliers.',
  );
  return catId;
}

function ensureGiftingCategory(db: Db): void {
  const existing = queryOne<{ id: string }>(db, 'SELECT id FROM categories WHERE slug = ? LIMIT 1', 'gifting');
  if (existing) return;
  execute(
    db,
    `INSERT OR IGNORE INTO categories (id, slug, name, description, sort_order, is_active)
     VALUES (?, ?, ?, ?, 11, 1)`,
    'cat_be34e127-d28a-468d-a997-444dba2cf43a',
    'gifting',
    'Curated Gifting',
    'Handpicked gifts for every occasion — crochet flowers, shawls, dry fruits, and artisan crafts from the Himalayas.',
  );
}

function sourcingPayload(spec: Meesho20Spec) {
  return {
    sourcingChannel: 'external',
    sourceUrl: spec.sourceUrl,
    supplierName: spec.supplierName,
    supplierCatalogId: spec.supplierCatalogId,
    supplierSkuRef: spec.supplierPid,
    supplierPricePaise: spec.sourcePricePaise,
    supplierShippingPaise: 0,
    otherSourcingCostPaise: 0,
    markupPaise: MARKUP_PAISE,
    priceFloorLocked: true,
    priceVerified: true,
    supplierAvailable: true,
    availabilityVerified: true,
    imageAuthorizationStatus: 'authorized' as const,
    imageAuthorizationNote:
      'Exact supplier product gallery photographs imported locally per merchant instruction from sourcing reference.',
    supplierReturnPolicyNote: '7-day return window per Meesho listing.',
    internalNotes: `DearHills Price = Meesho (${spec.sourcePricePaise}p) + ₹50 markup (${MARKUP_PAISE}p) = ${spec.dearHillsPricePaise}p. Own Delivery ₹19. COD ₹9 on orders > ₹400. Manufacturer: ${spec.manufacturerInfo}`,
  };
}

function syncProductGallery(db: Db, productId: string, spec: Meesho20Spec, now: string): boolean {
  const existing = queryAll<{ id: string; url: string }>(
    db,
    'SELECT id, url FROM product_images WHERE product_id = ? ORDER BY sort_order ASC',
    productId,
  );
  const expectedUrls = spec.galleryImages.map((g) => g.url);
  if (
    existing.length === expectedUrls.length &&
    existing.every((row, idx) => row.url === expectedUrls[idx])
  ) {
    return false;
  }

  execute(db, 'DELETE FROM product_images WHERE product_id = ?', productId);
  spec.galleryImages.forEach((img, idx) => {
    execute(
      db,
      `INSERT INTO product_images (id, product_id, url, alt, credit, sort_order, created_at)
       VALUES (?, ?, ?, ?, 'Dear Hills / Affiliated Supplier', ?, ?)`,
      newId('img_'),
      productId,
      img.url,
      img.alt,
      idx,
      now,
    );
  });
  return true;
}

export function seedMeeshoSpecsCollection(
  db: Db,
  specs: Meesho20Spec[],
  movementRef: string,
  options: { sellerId?: string; syncExisting?: boolean } = {},
): {
  sellerId: string;
  createdIds: string[];
  skippedSkus: string[];
  syncedSkus: string[];
  gallerySyncedSkus: string[];
} {
  const targetSellerId = options.sellerId ?? HANDMADE_SELLER_ID;
  const seller = queryOne<{
    id: string;
    status: string;
    business_name: string;
    full_name: string | null;
    phone: string | null;
  }>(
    db,
    `SELECT sp.id, sp.status, sp.business_name, p.full_name, p.phone
       FROM seller_profiles sp
       JOIN users u ON u.id = sp.user_id
       LEFT JOIN profiles p ON p.id = u.id
      WHERE sp.id = ? OR LOWER(u.email) = LOWER(?)
      LIMIT 1`,
    targetSellerId,
    HANDMADE_SELLER_EMAIL,
  );

  if (!seller) throw new Error(`Seller not found: ${targetSellerId}`);
  if (seller.status !== 'approved') throw new Error(`Seller ${seller.id} status is "${seller.status}".`);

  const categoryId = ensureHandmadeCategory(db);
  ensureGiftingCategory(db);
  const contactName = seller.full_name?.trim() || `${seller.business_name} Dispatch`;
  const contactPhone = /^[6-9]\d{9}$/.test((seller.phone ?? '').replace(/\D/g, ''))
    ? (seller.phone ?? '').replace(/\D/g, '')
    : '9317932859';

  const shippingConfig: OwnDeliveryProductConfig = {
    fulfilmentMethod: 'OWN_DELIVERY',
    deliveryArea: 'Pan-India (Own Delivery)',
    serviceablePincodes: [],
    deliveryRadiusKm: null,
    deliveryChargePaise: OWN_DELIVERY_FEE_PAISE,
    estimatedDeliveryDays: '4–7 days',
    contactName,
    contactPhone,
    deliveryInstructions:
      'Dispatched via Dear Hills own delivery network. Affiliated products from verified Indian suppliers.',
  };
  const shippingConfigJson = JSON.stringify(shippingConfig);

  const hasSeoCols = Boolean(queryOne(db, "SELECT 1 FROM pragma_table_info('products') WHERE name='seo_title'"));
  const createdIds: string[] = [];
  const skippedSkus: string[] = [];
  const syncedSkus: string[] = [];
  const gallerySyncedSkus: string[] = [];
  const now = new Date().toISOString();

  tx(db, () => {
    for (const spec of specs) {
      const existing = queryOne<{ id: string }>(db, 'SELECT id FROM products WHERE sku = ?', spec.sku);
      if (existing) {
        skippedSkus.push(spec.sku);
        if (syncProductGallery(db, existing.id, spec, now)) {
          gallerySyncedSkus.push(spec.sku);
        }
        if (options.syncExisting) {
          execute(
            db,
            `UPDATE products
                SET name = ?, price_paise = ?, short_description = ?, description = ?, weight_g = ?,
                    dimensions = ?, materials = ?, care_instructions = ?, attributes = ?,
                    shipping_config_json = ?, updated_at = ?
                    ${hasSeoCols ? ', seo_title = ?, seo_meta_description = ?, primary_keyword = ?' : ''}
              WHERE id = ?`,
            spec.name,
            spec.dearHillsPricePaise,
            spec.shortDescription,
            spec.description,
            spec.weightG,
            spec.dimensions,
            spec.materials,
            spec.careInstructions,
            JSON.stringify(spec.attributes),
            shippingConfigJson,
            now,
            ...(hasSeoCols
              ? [
                  fitSeoTitle(spec.seoTitle, 60),
                  fitSeoDescription(spec.seoMetaDescription, 158),
                  spec.primaryKeyword,
                ]
              : []),
            existing.id,
          );
          upsertProductSourcing(db, existing.id, sourcingPayload(spec));
          syncedSkus.push(spec.sku);
        }
        continue;
      }

      const productId = newId('prd_');
      const slug = queryOne(db, 'SELECT 1 FROM products WHERE slug = ?', spec.slug)
        ? uniqueSlug(spec.name, (c) => Boolean(queryOne(db, 'SELECT 1 FROM products WHERE slug = ?', c)))
        : spec.slug;

      execute(
        db,
        `INSERT INTO products (
           id, seller_id, category_id, name, slug, short_description, description,
           price_paise, compare_at_price_paise, sku, unit, weight_g, dimensions,
           fulfilment_method, handling_days, shipping_config_json,
           is_select_curated, availability_policy, max_order_quantity, variants_json,
           return_window_days, return_shipping_bearer,
           materials, care_instructions, attributes, region, region_slug,
           origin_verified, gi_tagged, status, is_demo, created_at, updated_at
           ${hasSeoCols ? ', seo_title, seo_meta_description, primary_keyword' : ''}
         ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, NULL, ?, ?, ?, ?,
           'OWN_DELIVERY', 1, ?,
           0, 'stock_tracked', 10, ?,
           7, 'seller', ?, ?, ?, 'India', 'india',
           0, 0, 'approved', 0, ?, ?
           ${hasSeoCols ? ', ?, ?, ?' : ''})`,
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
        JSON.stringify([]),
        spec.materials,
        spec.careInstructions,
        JSON.stringify(spec.attributes),
        now,
        now,
        ...(hasSeoCols
          ? [
              fitSeoTitle(spec.seoTitle, 60),
              fitSeoDescription(spec.seoMetaDescription, 158),
              spec.primaryKeyword,
            ]
          : []),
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
         VALUES (?, ?, ?, 'restock', ?, ?)`,
        newId('mov_'),
        productId,
        spec.stock,
        movementRef,
        `Initial stock from affiliated Meesho listing ${spec.supplierCatalogId} (PID ${spec.supplierPid}).`,
      );

      spec.galleryImages.forEach((img, idx) => {
        execute(
          db,
          `INSERT INTO product_images (id, product_id, url, alt, credit, sort_order, created_at)
           VALUES (?, ?, ?, ?, 'Dear Hills / Affiliated Supplier', ?, ?)`,
          newId('img_'),
          productId,
          img.url,
          img.alt,
          idx,
          now,
        );
      });

      upsertProductSourcing(db, productId, sourcingPayload(spec));
      createdIds.push(productId);
    }
  });

  return { sellerId: seller.id, createdIds, skippedSkus, syncedSkus, gallerySyncedSkus };
}

export function seedMeesho20HandmadeCollection(
  db: Db,
  options: { sellerId?: string; syncExisting?: boolean } = {},
): {
  sellerId: string;
  createdIds: string[];
  skippedSkus: string[];
  syncedSkus: string[];
  gallerySyncedSkus: string[];
} {
  return seedMeeshoSpecsCollection(db, MEESHO_20_SPECS, 'meesho_20_handmade_seed', options);
}

function pathEquals(a: string, b: string): boolean {
  return a.replace(/\\/g, '/').toLowerCase() === b.replace(/\\/g, '/').toLowerCase();
}

const isEntrypoint = process.argv[1] && pathEquals(fileURLToPath(import.meta.url), process.argv[1]);

if (isEntrypoint) {
  const db = openDatabase(env.databasePath);
  const syncExisting = process.argv.includes('--sync-existing');
  const result = seedMeesho20HandmadeCollection(db, { syncExisting });
  console.log(JSON.stringify(result, null, 2));
  process.exit(0);
}
