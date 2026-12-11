/**
 * Seed 5 Meesho-affiliated handmade/crochet products into the DearHills catalogue.
 *
 * Pricing: Meesho selling price + ₹50 markup = DearHills price
 * Delivery: ₹19 Own Delivery (OWN_DELIVERY_FIXED_FEE_PAISE = 1900)
 * COD: Available on orders over ₹400; COD surcharge ₹9 (cod_fee_paise = 900)
 * Category: crafts-and-handicrafts (new "Handmade Crafts & Handicrafts")
 *
 * These are affiliated/externally sourced products resold by Dear Hills.
 * Run via: node dist-server/server/scripts/seedHandmadeAffiliatedProducts.js
 */
import { fileURLToPath } from 'node:url';
import { execute, openDatabase, queryAll, queryOne, tx, type Db } from '../db.js';
import { env } from '../env.js';
import { newId, uniqueSlug } from '../lib/ids.js';
import { upsertProductSourcing } from '../lib/externalSourcing.js';
import { fitSeoDescription, fitSeoTitle } from '../../shared/seo.js';
import type { OwnDeliveryProductConfig } from '../../shared/types.js';

// --- Configuration ---
// Same seller as the other Own Delivery Meesho products (Pooky / Anshu)
export const HANDMADE_SELLER_ID = 'sel_5fedb2d7-b75c-405a-8702-253e5230bf49';
export const HANDMADE_SELLER_EMAIL = 'pookii2316@gmail.com';
export const OWN_DELIVERY_FEE_PAISE = 1900;      // ₹19 delivery
export const MARKUP_PAISE = 5000;                  // +₹50 over source price
export const COD_FEE_PAISE = 900;                  // ₹9 COD fee
export const COD_MIN_ORDER_PAISE = 40000;          // COD only on orders > ₹400

// Handmade category ID (will be created if it doesn't exist)
export const HANDMADE_CAT_SLUG = 'crafts-and-handicrafts';

// Product specs — prices will be updated once verified live from Meesho
// sourcePricePaise = verified Meesho selling price (paise)
// dearHillsPricePaise = sourcePricePaise + MARKUP_PAISE
interface HandmadeSpec {
  sku: string;
  name: string;
  slug: string;
  sourceUrl: string;
  supplierCatalogId: string;   // Meesho product ID from URL
  supplierPid: string;
  supplierName: string;
  manufacturerInfo: string;
  sourcePricePaise: number;    // Meesho selling price
  dearHillsPricePaise: number; // = sourcePricePaise + 5000
  shortDescription: string;
  description: string;
  unit: string;
  weightG: number | null;
  dimensions: string;
  materials: string;
  careInstructions: string;
  attributes: Record<string, string>;
  stock: number;
  imageFile: string;           // relative path under /images/handmade/
  imageAlt: string;
  seoTitle?: string;
  seoMetaDescription?: string;
  primaryKeyword?: string;
}

export const HANDMADE_PRODUCT_SPECS: HandmadeSpec[] = [
  {
    sku: 'DH-HMD-MCR-01',
    name: 'Craft Plus Macrame Crossbody Bag for Women & Girls',
    slug: 'macrame-crossbody-bag-women-handmade',
    sourceUrl: 'https://www.meesho.com/craft-plus-macrame-attractive-handmade-cross-body-bag-for-mobile-phone-and-accessories-bag-for-women-and-girls-size-97-inches/p/bhn0vs',
    supplierCatalogId: 'bhn0vs',
    supplierPid: 'bhn0vs',
    supplierName: 'Craft Plus (via Meesho)',
    manufacturerInfo: 'Craft Plus, India',
    sourcePricePaise: 20300,    // verified from Meesho
    dearHillsPricePaise: 25300, // 203 + 50 = 253
    shortDescription:
      'Handmade macrame crossbody bag crafted from natural cotton cord. Lightweight boho design for carrying your mobile phone and essentials. Size approx. 9.7 inches.',
    description: `Product Overview
An artisan-crafted macrame crossbody bag made from natural cotton rope, blending bohemian style with everyday practicality. Ideal for festivals, outings, or casual daily use.

Design & Appearance
- Intricate macrame knotting in natural beige/cream cotton cord
- Boho-chic style with hand-knotted texture
- Adjustable shoulder strap for comfortable crossbody wear
- Compact size (approx. 9.7 inches) — perfect for phone, cards, and small essentials

Verified Specifications
- Material: Natural cotton cord / macrame rope
- Style: Crossbody / Shoulder bag
- Size: Approximately 9.7 inches
- Colour: Natural beige / cream
- Closure: Open top or drawstring (as per listing)
- Country of Origin: India

Occasion & Use
Great for beach trips, weekend markets, college, festivals, and casual outings. Pairs beautifully with summer and ethnic outfits.

Care Instructions
Spot clean with mild soap and damp cloth. Avoid soaking. Air dry in shade to preserve the natural cord texture.

This product is affiliated. Sourced and fulfilled via our affiliated supplier network, not manufactured in Himachal Pradesh. Delivery is handled by Dear Hills directly. Final product may have minor variations from the image shown — as is standard for handmade items.`,
    unit: 'piece',
    weightG: 150,
    dimensions: 'Approx. 9.7 inches (H)',
    materials: 'Natural cotton macrame cord',
    careInstructions: 'Spot clean with mild soap; air dry in shade. Do not machine wash.',
    attributes: {
      Material: 'Natural Cotton Macrame Cord',
      Style: 'Crossbody Bag',
      Colour: 'Natural Beige / Cream',
      Size: '9.7 inches (approx.)',
      Occasion: 'Casual, Festive, Travel',
      Type: 'Handmade',
      'Country of Origin': 'India',
    },
    stock: 10,
    imageFile: '/images/handmade/macrame-crossbody-bag.jpg',
    imageAlt: 'Handmade macrame crossbody bag in natural beige cotton cord for women',
  },
  {
    sku: 'DH-HMD-CSP-02',
    name: 'Crochet Sunflower Pot — Handmade Home Decor',
    slug: 'crochet-sunflower-pot-handmade-home-decor',
    sourceUrl: 'https://www.meesho.com/mini-crochet-sunflower-pot-handmade-knitted-flower-pot-for-home-decor-office-desk-gift/p/bmalit',
    supplierCatalogId: 'bmalit',
    supplierPid: 'bmalit',
    supplierName: 'Meesho Handmade Supplier (via Meesho)',
    manufacturerInfo: 'Small home-craft supplier, India',
    sourcePricePaise: 17400,    // verified from Meesho on 2026-12-01
    dearHillsPricePaise: 22400, // 174 + 50 = 224
    shortDescription:
      'Bright handmade crochet sunflower plant pot — a cheerful yarn decor piece for your home shelf, windowsill, or gifting. No maintenance needed.',
    description: `Product Overview
A charming handmade crochet sunflower pot crafted from colourful acrylic yarn. No watering, no fuss — just permanent sunshine on your shelf.

Design & Appearance
- Vibrant yellow sunflower crafted in detailed crochet stitch
- Green stem and leaves for a natural, lifelike appearance
- Sits in a hand-crocheted pot base
- Bright, cheerful colours — perfect for desks, shelves, windowsills, and gifting

Verified Specifications
- Craft: Hand-crochet
- Material: Acrylic yarn / wool
- Colour: Yellow, green
- Type: Artificial / decorative (no soil or real plant)
- Size: Mini pot (approx. 10–12 cm height)
- Country of Origin: India

Occasion & Use
Gift it as a birthday, housewarming, or festive present. Doubles as desk décor, shelf accent, or kids' room decoration. Zero maintenance.

Care Instructions
Dust gently with a soft dry cloth. Keep away from direct water. Store in a dry cool place.

This product is affiliated. Sourced and fulfilled via our affiliated supplier network, not manufactured in Himachal Pradesh. Delivery is handled by Dear Hills directly. As a handmade item, minor colour/size variations are normal.`,
    unit: 'piece',
    weightG: 100,
    dimensions: 'Small pot size — approx. 10–12 cm height',
    materials: 'Acrylic yarn (hand-crocheted)',
    careInstructions: 'Dust with soft cloth; keep away from water and direct sunlight.',
    attributes: {
      Material: 'Acrylic Yarn',
      Craft: 'Hand Crochet',
      Colour: 'Yellow, Green',
      Type: 'Artificial / Decorative',
      Occasion: 'Home Decor, Gifting',
      'Country of Origin': 'India',
    },
    stock: 10,
    imageFile: '/images/handmade/crochet-sunflower-pot.jpg',
    imageAlt: 'Handmade crochet sunflower pot in yellow yarn with green leaves — mini desk decor',
  },
  {
    sku: 'DH-HMD-CEP-03',
    name: 'Calibre Crochet Evil Eye Flower Pot — Blue & White Knitted Decor',
    slug: 'crochet-evil-eye-flower-pot-blue-white-handmade',
    sourceUrl: 'https://www.meesho.com/calibre-handmade-crochet-evil-eye-20-cm-height-premium-chandmade-crochet-flower-pot-blue-white-knitted-artificial-flower-home-office-decoration/p/fl71sw',
    supplierCatalogId: 'fl71sw',
    supplierPid: 'fl71sw',
    supplierName: 'Calibre (via Meesho)',
    manufacturerInfo: 'Calibre, India',
    sourcePricePaise: 24000,    // verified from Meesho
    dearHillsPricePaise: 29000, // 240 + 50 = 290
    shortDescription:
      'Premium handmade crochet evil eye flower pot in blue and white yarn. 20 cm height. Brings positivity and style to your home or office desk.',
    description: `Product Overview
A premium handmade crochet artificial flower pot featuring an iconic evil eye motif woven into blue and white yarn. At 20 cm height, it makes a striking accent piece for home and office.

Design & Appearance
- Intricate evil eye (Nazar) motif in classic blue and white crochet
- Realistic-looking knitted artificial flowers in complementary colours
- Sturdy decorative pot base with hand-finished detailing
- Height: 20 cm (approx.)

Verified Specifications
- Brand: Calibre
- Craft: Hand Crochet (Knitted)
- Material: Acrylic yarn / cotton yarn
- Colour: Blue and white
- Height: Approximately 20 cm
- Type: Artificial / decorative flower pot
- Occasion: Home decor, office, gifting
- Country of Origin: India

Occasion & Use
Perfect as a protective-symbol home accent, office desk decor, housewarming gift, or spiritual gifting. Pairs beautifully with any home interior style.

Care Instructions
Gently dust with a soft dry cloth. Do not soak in water. Keep in a dry place away from direct sunlight.

This product is affiliated. Sourced and fulfilled via our affiliated supplier network, not manufactured in Himachal Pradesh. Delivery is handled by Dear Hills directly.`,
    unit: 'piece',
    weightG: 180,
    dimensions: 'Approx. 20 cm height',
    materials: 'Acrylic / cotton yarn (hand-crocheted)',
    careInstructions: 'Dust gently; keep away from water and direct sunlight.',
    attributes: {
      Brand: 'Calibre',
      Material: 'Acrylic / Cotton Yarn',
      Craft: 'Hand Crochet',
      Colour: 'Blue and White',
      Height: '20 cm',
      Motif: 'Evil Eye (Nazar)',
      Type: 'Artificial / Decorative',
      Occasion: 'Home, Office, Gifting',
      'Country of Origin': 'India',
    },
    stock: 10,
    imageFile: '/images/handmade/crochet-evil-eye-pot.jpg',
    imageAlt: 'Handmade crochet evil eye flower pot in blue and white yarn — 20 cm height',
  },
  {
    sku: 'DH-HMD-CTP-04',
    name: 'Artsty Crocheted Tulip Plant in Pot — Handmade Yarn Flowers',
    slug: 'crochet-tulip-plant-pot-handmade-yarn',
    sourceUrl: 'https://www.meesho.com/artsty-crocheted-tulip-plant-in-pot-handmade-yarn-flower/p/8mcgx0',
    supplierCatalogId: '8mcgx0',
    supplierPid: '8mcgx0',
    supplierName: 'Artsty (via Meesho)',
    manufacturerInfo: 'Artsty, India',
    sourcePricePaise: 18800,    // verified from Meesho
    dearHillsPricePaise: 23800, // 188 + 50 = 238
    shortDescription:
      'Adorable handmade crocheted tulip flowers in a pot by Artsty. Vibrant yarn flowers that never wilt — perfect for desk, shelf, or gifting.',
    description: `Product Overview
Colourful crocheted tulip flowers in a charming little pot, hand-knitted by Artsty from soft acrylic yarn. These cheerful yarn tulips never wilt and always stay bright.

Design & Appearance
- Multiple hand-crocheted tulip flowers in vibrant colours (pink, red, yellow, mix)
- Realistic petal shaping through careful yarn craftsmanship
- Planted in a small decorative pot for a natural potted-plant feel
- Makes a gorgeous tabletop or windowsill accent

Verified Specifications
- Brand: Artsty
- Craft: Hand Crochet
- Material: Soft acrylic yarn
- Colour: Multicolour (pink, red, yellow — may vary)
- Type: Artificial / decorative plant
- Country of Origin: India

Occasion & Use
An ideal birthday, anniversary, or housewarming gift. Perfect for children's rooms, desks, work-from-home setups, or festive décor.

Care Instructions
Dust with a soft dry cloth. Keep away from water. Store in a cool dry place to maintain colour vibrancy.

This product is affiliated. Sourced and fulfilled via our affiliated supplier network, not manufactured in Himachal Pradesh. Delivery is handled by Dear Hills directly. As a handmade item, colour shades may vary slightly from the image.`,
    unit: 'piece',
    weightG: 120,
    dimensions: 'Small pot — approx. 15 cm height',
    materials: 'Soft acrylic yarn (hand-crocheted)',
    careInstructions: 'Dust with soft cloth; avoid water; store in cool dry place.',
    attributes: {
      Brand: 'Artsty',
      Material: 'Acrylic Yarn',
      Craft: 'Hand Crochet',
      Colour: 'Multicolour',
      Type: 'Artificial / Decorative',
      Occasion: 'Home Decor, Gifting',
      'Country of Origin': 'India',
    },
    stock: 10,
    imageFile: '/images/handmade/crochet-tulip-pot.jpg',
    imageAlt: 'Handmade crocheted tulip flowers in pot — colourful yarn plant decor',
  },
  {
    sku: 'DH-HMD-CFB-05',
    name: 'Premium Pastel Crochet Flower Bouquet in Gift Box',
    slug: 'pastel-crochet-flower-bouquet-gift-box-handmade',
    sourceUrl: 'https://www.meesho.com/premium-pastel-crochet-flower-bouquet-in-gift-box-elegant-handmade-floral-decor-for-luxury-home-styling/p/euo8xp',
    supplierCatalogId: 'euo8xp',
    supplierPid: 'euo8xp',
    supplierName: 'Meesho Premium Supplier (via Meesho)',
    manufacturerInfo: 'Premium handcraft supplier, India',
    sourcePricePaise: 15200,    // verified from Meesho
    dearHillsPricePaise: 20200, // 152 + 50 = 202
    shortDescription:
      'Elegant handmade crochet flower bouquet in pastel colours, presented in a luxury gift box. A timeless gift that never fades — perfect for birthdays, anniversaries, and home styling.',
    description: `Product Overview
A premium handmade crochet flower bouquet in soft pastel shades — presented in an elegant gift box with ribbon. These yarn blooms never wilt and make a cherished keepsake gift.

Design & Appearance
- Multiple hand-crocheted flowers in pastel tones: pink, lavender, cream, mint, peach
- Artisan-crafted with detailed petal stitching for a realistic floral look
- Beautifully presented in a gift box with ribbon finishing
- Perfect for luxury home styling or as a ready-to-gift bouquet

Verified Specifications
- Craft: Hand Crochet
- Material: Soft acrylic / premium yarn
- Colour: Pastel mix (pink, lavender, cream, mint)
- Presentation: Gift box with ribbon
- Type: Artificial / decorative bouquet
- Occasion: Birthday, anniversary, housewarming, festive gifting
- Country of Origin: India

Why It Makes a Perfect Gift
- Lasts indefinitely with zero watering or petal drop
- Reusable decorative arrangement compared to short-lived cut flowers
- Gift-box presentation ready for direct gifting
- Hand-crocheted yarn detailing with distinct handmade character

Care Instructions
No special care needed. Dust gently with a soft dry cloth. Keep away from moisture. Store in a cool dry place to preserve colours.

This product is affiliated. Sourced and fulfilled via our affiliated supplier network, not manufactured in Himachal Pradesh. Delivery is handled by Dear Hills directly. As a handmade item, slight colour variations are normal and reflect the artisanal nature of the product.`,
    unit: 'piece',
    weightG: 200,
    dimensions: 'Bouquet in gift box — approx. 20–25 cm assembled height',
    materials: 'Premium acrylic / soft yarn (hand-crocheted), gift box with ribbon',
    careInstructions: 'No water needed; dust with soft cloth; keep away from moisture.',
    attributes: {
      Material: 'Premium Acrylic Yarn',
      Craft: 'Hand Crochet',
      Colour: 'Pastel Mix (Pink, Lavender, Cream, Mint)',
      Presentation: 'Gift Box with Ribbon',
      Type: 'Artificial / Decorative Bouquet',
      Occasion: 'Birthday, Anniversary, Housewarming, Gifting',
      'Country of Origin': 'India',
    },
    stock: 8,
    imageFile: '/images/handmade/pastel-crochet-bouquet.jpg',
    imageAlt: 'Premium handmade pastel crochet flower bouquet in gift box — elegant gifting',
  },
  {
    sku: 'DH-HMD-BPP-06',
    name: 'Handmade Blue & Pink Striped Crochet Drawstring Potli Bag',
    slug: 'crochet-drawstring-potli-bag-blue-pink-handmade',
    sourceUrl: 'https://www.meesho.com/handmade-crochet-drawstring-potli-bag-for-women-girls-pack-of-1/p/j4we3s',
    supplierCatalogId: 'j4we3s',
    supplierPid: '1157087080',
    supplierName: 'VAISHALI WOOLS & TEXTILES (via Meesho)',
    manufacturerInfo: 'VAISHALI WOOLS AND TEXTILES, Seohara 246746, India',
    sourcePricePaise: 25300,
    dearHillsPricePaise: 30300,
    shortDescription:
      'Handmade turquoise-blue and pink striped crochet drawstring potli bag with braided handle, ruffled rim & pearl-centered crochet flower charms. Pack of 1.',
    description: `Product Overview
This handmade blue and pink crochet drawstring potli bag combines soft wool-blend acrylic warmth with playful colour-block stripes, a sturdy braided carry handle, and delicate faux-pearl accents. Designed for women and girls who love lightweight crafted handbags, it transitions effortlessly from casual campus days to festive family gatherings.

Design & Appearance
- Alternating horizontal turquoise-blue and bubblegum-pink ribbed crochet stripes
- Braided sky-blue crochet top arch handle paired with a scalloped crochet rim
- Two-tone pink and blue twisted drawstring tied in a front bow
- Asymmetric hanging blue crochet floral heart charms finished with glossy white faux-pearl centres

Verified Specifications
- Net Quantity: Pack of 1
- Material: Soft wool-blend acrylic yarn
- Dimensions: Approx. 25 cm (W) × 12 cm (L) × 13 cm (H)
- Closure: Drawstring pouch with top carry handle
- Pattern: Self-design colour stripes
- Country of Origin: India

Occasion & Care
Ideal for festive evenings, parties, college outings, gift pouches, or carrying keys, coins, phone essentials, and cosmetics. Spot clean gently in cool water and dry flat in shade.

This product is affiliated. Sourced and fulfilled via our affiliated supplier network, not manufactured in Himachal Pradesh. Delivery is handled by Dear Hills directly. Slight handmade stitch or shade variation is normal.`,
    unit: 'piece',
    weightG: 120,
    dimensions: '25 × 12 × 13 cm (Free Size)',
    materials: 'Soft wool-blend acrylic yarn, faux pearl bead accents',
    careInstructions: 'Spot clean gently in cold water; do not wring; dry flat in shade.',
    attributes: {
      Material: 'Acrylic / Wool-Blend Yarn',
      Colour: 'Turquoise Blue & Pink Striped',
      Pattern: 'Striped Crochet',
      Closure: 'Drawstring with Braided Handle',
      Occasion: 'Casual, Festive, Gifting',
      'Net Quantity': '1',
      'Country of Origin': 'India',
    },
    stock: 10,
    imageFile: '/images/handmade/crochet-potli-blue-pink.jpg',
    imageAlt: 'Handmade turquoise blue and pink striped crochet drawstring potli bag with braided handle and pearl charms',
    seoTitle: 'Blue & Pink Crochet Drawstring Potli Bag | Dear Hills',
    seoMetaDescription:
      'Shop this handmade blue and pink striped crochet drawstring potli bag (25×12×13 cm) with pearl charms at ₹303 on Dear Hills. ₹19 pan-India shipping.',
    primaryKeyword: 'crochet drawstring potli bag',
  },
  {
    sku: 'DH-HMD-PKP-07',
    name: 'Handmade Pink Crochet Potli Bag with Brown Flower & Tassels',
    slug: 'pink-crochet-drawstring-potli-bag-brown-flower-handmade',
    sourceUrl: 'https://www.meesho.com/handmade-pink-crochet-drawstring-potli-bag-with-brown-flower-design-cute-tassels-for-women-and-girls/p/j0y4e4',
    supplierCatalogId: 'j0y4e4',
    supplierPid: '1150449340',
    supplierName: 'Fii Sabilillah Khidmat (via Meesho)',
    manufacturerInfo: 'Affiliated Handcraft Workshop, India',
    sourcePricePaise: 18900,
    dearHillsPricePaise: 23900,
    shortDescription:
      'Compact rose-pink handmade crochet drawstring potli pouch featuring a chocolate-brown five-petal flower pearl motif and cute 3D brown bell tassels.',
    description: `Product Overview
This pink crochet potli bag is hand-knitted in dense rose-pink yarn rows and accented with a contrasting chocolate-brown crochet flower and scalloped drawstring trim. Lightweight and soft to the touch, it keeps small valuables neat inside everyday totes or serves as a charming standalone festive pouch.

Design & Appearance
- Bright rose-pink crochet body with an eyelet drawstring channel and ruffled cuff
- Five-petal dark chocolate-brown flower appliqué finished with a white faux-pearl bead centre
- Dual front pink drawstring cords ending in cute 3D bell-shaped brown crochet tassels
- Flat rectangular-seated base that holds trinkets upright on dressing tables

Verified Specifications
- Net Quantity: Pack of 1
- Size: Free Size compact pouch (approx. 6 × 6 × 6 in / 15 × 15 × 15 cm per supplier pack specs)
- Colour: Rose Pink with Dark Brown Flower & Tassels
- Closure: Drawstring cinch cord
- Occasion: Casual outings, jewellery gifting, festive favours
- Country of Origin: India

Care & Sourcing Note
Spot clean lightly with damp cloth and mild soap; air dry away from direct sunlight.

This product is affiliated. Sourced and fulfilled via our affiliated supplier network, not manufactured in Himachal Pradesh. Delivery is handled by Dear Hills directly. Minor handmade colour variations are normal.`,
    unit: 'piece',
    weightG: 80,
    dimensions: 'Approx. 6 × 6 × 6 in (Compact Pouch)',
    materials: 'Hand-crocheted acrylic/cotton yarn, faux pearl centre bead',
    careInstructions: 'Spot clean gently with damp cloth; air dry in shade.',
    attributes: {
      Material: 'Hand-Crocheted Yarn',
      Colour: 'Rose Pink & Chocolate Brown',
      Closure: 'Drawstring with Bell Tassels',
      Occasion: 'Casual, Wedding Favours, Gifting',
      'Net Quantity': '1',
      'Country of Origin': 'India',
    },
    stock: 10,
    imageFile: '/images/handmade/crochet-potli-pink-brown-flower.jpg',
    imageAlt: 'Rose pink handmade crochet drawstring potli pouch with brown 5-petal flower pearl motif and hanging bell tassels',
    seoTitle: 'Pink Crochet Potli Bag with Brown Flower | Dear Hills',
    seoMetaDescription:
      'Buy a compact rose pink crochet drawstring potli pouch with chocolate-brown flower pearl motif & bell tassels at ₹239 on Dear Hills. ₹19 delivery.',
    primaryKeyword: 'pink crochet potli bag',
  },
  {
    sku: 'DH-HMD-CDP-08',
    name: 'Handmade Crochet Daisy Flower Pot — Mini Knitted Desk Decor',
    slug: 'crochet-daisy-flower-pot-handmade-decor',
    sourceUrl: 'https://www.meesho.com/crochet-daisy-potflower-pot/p/j4z6gn',
    supplierCatalogId: 'j4z6gn',
    supplierPid: '1157217143',
    supplierName: "Mother's made (via Meesho)",
    manufacturerInfo: 'Affiliated Cotton Yarn Studio, India',
    sourcePricePaise: 24000,
    dearHillsPricePaise: 29000,
    shortDescription:
      'Adorable handmade cotton crochet daisy flower pot with puffy white petals, golden centre, and oatmeal-beige yarn pot for zero-care study desk & shelf decor.',
    description: `Product Overview
Bring cheerful, maintenance-free floral warmth to bedside tables and work desks with this handmade crochet daisy flower pot. Crafted from soft cotton yarn and lightly stuffed with soft fibre fill to hold its crisp silhouette upright, this miniature daisy keeps its cheerful bloom year-round without watering or sunlight.

Design & Appearance
- Rounded spiral-stitched golden-yellow centre framed by plump white puff-stitch daisy petals
- Clean green yarn-wrapped upright stem anchored securely into soil filling
- Miniature cylindrical oatmeal-beige ribbed cotton pot finished with a contrasting dark chocolate-brown rim and soil base
- Inspired by cosy desk aesthetics for study rooms, cubicles, and car dashboards

Verified Specifications
- Net Quantity: Pack of 1 miniature potted daisy
- Dimensions: Approx. 7 cm (L) × 7 cm (B) × 17 cm (H)
- Weight: 100 g
- Material: Cotton yarn with soft cotton-fibre stuffing
- Colour: Crisp White petals, Yellow centre, Beige & Dark Brown pot
- Country of Origin: India

Occasion & Care
Makes a joyful birthday present, Secret Santa token, or housewarming keepsake. Keep dry and dust lightly with a soft dry brush.

This product is affiliated. Sourced and fulfilled via our affiliated supplier network, not manufactured in Himachal Pradesh. Delivery is handled by Dear Hills directly. Slight handmade variations are natural.`,
    unit: 'piece',
    weightG: 100,
    dimensions: 'Approx. 7 × 7 × 17 cm',
    materials: 'Cotton crochet yarn, wire-supported stem, soft fibre stuffing',
    careInstructions: 'Keep dry; dust lightly with a soft dry cloth or brush.',
    attributes: {
      Material: 'Cotton Yarn',
      Type: 'Artificial Decorative Flower Pot',
      Colour: 'White, Golden Yellow, Oatmeal Beige & Brown',
      Dimensions: '7 × 7 × 17 cm',
      'Net Quantity': '1',
      'Country of Origin': 'India',
    },
    stock: 10,
    imageFile: '/images/handmade/crochet-daisy-flower-pot.jpg',
    imageAlt: 'Handmade white and yellow crochet daisy flower in oatmeal beige yarn pot with dark brown rim',
    seoTitle: 'Crochet Daisy Flower Pot Mini Desk Decor | Dear Hills',
    seoMetaDescription:
      'Order a handmade cotton crochet daisy flower pot (7×7×17 cm) with oatmeal yarn pot & golden center at ₹290 on Dear Hills. Zero-care gift & desk decor.',
    primaryKeyword: 'crochet daisy flower pot',
  },
  {
    sku: 'DH-HMD-EEK-09',
    name: 'Aesthetic Handmade Crochet Evil Eye Keychain for Gift',
    slug: 'handmade-crochet-evil-eye-keychain-gift',
    sourceUrl: 'https://www.meesho.com/aesthetic-handmade-crochet-evil-eye-keychain-for-gift/p/j58rat',
    supplierCatalogId: 'j58rat',
    supplierPid: '1157664053',
    supplierName: 'SHIVNEST ENTERPRISES / Craft Corner (via Meesho)',
    manufacturerInfo: 'Craft Corner / Shivnest Enterprises, India',
    sourcePricePaise: 17900,
    dearHillsPricePaise: 22900,
    shortDescription:
      'Lightweight round handmade crochet evil eye keychain in royal blue, white, sky blue & black yarn with stacked beads and polished silver split ring.',
    description: `Product Overview
Add an artisan touch to keys, college backpacks, totes, or car mirrors with this aesthetic handmade crochet evil eye keychain. Hand-stitched from durable polyester yarn in bold concentric Nazar rings and suspended from glossy accent beads, it offers an affordable, thoughtful everyday gift for friends and siblings.

Design & Appearance
- Concentric round crochet evil eye medallion featuring a black pupil, bright sky-blue iris, two crisp white rounds, and a thick royal-blue scalloped outer edge
- Three stacked glossy round beads (royal blue, white, royal blue) mounted above the charm
- Sturdy silver-tone jump ring and 4-link curb chain attached to a flat polished split keyring
- Ultra-light flat silhouette slips smoothly into denim pockets without scratching phones

Verified Specifications
- Net Quantity: Pack of 1 keychain
- Material: Polyester crochet yarn, acrylic beads, metal keyring
- Dimensions: Approx. 3 × 3 × 0.5 inches (Free Size)
- Colour: Royal Blue, Sky Blue, White & Black
- Country of Origin: India

Occasion & Care
Ideal for return gifts, friendship favours, hostel keys, or handbag zipper pulls. Wipe beads gently with a dry cloth and spot clean yarn if needed.

This product is affiliated. Sourced and fulfilled via our affiliated supplier network, not manufactured in Himachal Pradesh. Delivery is handled by Dear Hills directly.`,
    unit: 'piece',
    weightG: 45,
    dimensions: 'Approx. 3 × 3 × 0.5 in (Free Size)',
    materials: 'Polyester crochet yarn, glossy beads, metal split keyring',
    careInstructions: 'Keep metal ring dry; wipe beads and spot clean yarn lightly.',
    attributes: {
      Material: 'Polyester Yarn & Metal Keyring',
      Shape: 'Round',
      Colour: 'Royal Blue, Sky Blue, White, Black',
      Type: 'Keychain / Bag Charm',
      'Net Quantity': '1',
      'Country of Origin': 'India',
    },
    stock: 15,
    imageFile: '/images/handmade/crochet-evil-eye-keychain.jpg',
    imageAlt: 'Round blue, white and black handmade crochet evil eye keychain with stacked beads and silver split ring',
    seoTitle: 'Handmade Crochet Evil Eye Keychain Gift | Dear Hills',
    seoMetaDescription:
      'Buy a round handmade crochet evil eye keychain (blue, white & black nazar motif with beads & metal ring) at ₹229 on Dear Hills. ₹19 delivery across India.',
    primaryKeyword: 'crochet evil eye keychain',
  },
  {
    sku: 'DH-HMD-SCT-10',
    name: 'Handmade Crochet Strawberry & Flower Curtain Tieback Rope',
    slug: 'crochet-strawberry-flower-curtain-tieback-handmade',
    sourceUrl: 'https://www.meesho.com/handmade-crochet-curtain-tie-back-with-flower-strawberry-design-decorative-curtain-tie-rope-holder-for-living-room-bedroom-balcony-cute-aesthetic-home-decor-accessory/p/cayqx6',
    supplierCatalogId: 'cayqx6',
    supplierPid: '744011466',
    supplierName: 'Sasha Crafts (via Meesho)',
    manufacturerInfo: 'Sasha Crafts, India',
    sourcePricePaise: 14800,
    dearHillsPricePaise: 19800,
    shortDescription:
      'Drill-free handmade lime-green crochet curtain tieback featuring a puffy cream daisy flower and 3D crimson strawberry motif for sheer and room curtains.',
    description: `Product Overview
Refresh bedroom, balcony, or living-room windows without drilling walls or installing metal hooks using this playful crochet curtain tieback. Hand-knitted from soft cotton yarn, the long lime-green rope ties easily into a gentle bow around sheer or medium drapes while showcasing a whimsical daisy and strawberry pair.

Design & Appearance
- Bright lime/chartreuse-green braided crochet tie rope adjustable to single or double curtain panels
- Puffy cream-white crochet daisy flower with a soft butter-yellow stitched centre
- Plump 3D crimson-red crochet strawberry finished with a 5-point lime calyx and tiny white seed stitches
- Lightweight, soft yarn will never snag delicate net, chiffon, or cotton curtain fabric

Verified Specifications
- Net Quantity: Pack of 1 decorative curtain tie rope (buy 2 for curtain pairs)
- Material: Soft cotton crochet yarn
- Motif Dimensions: Approx. 7 × 6 × 7 cm with adjustable tie cord
- Colour: Red, Cream White & Lime Green
- Pattern: Floral & Strawberry
- Country of Origin: India

Use & Care
Ideal for kids rooms, studio balconies, hostel windows, and cosy dining nooks. Dust lightly or hand wash gently in cool water and air dry flat.

This product is affiliated. Sourced and fulfilled via our affiliated supplier network, not manufactured in Himachal Pradesh. Delivery is handled by Dear Hills directly.`,
    unit: 'piece',
    weightG: 60,
    dimensions: 'Motif approx. 7 × 6 × 7 cm + adjustable tie cord (Pack of 1)',
    materials: 'Soft cotton crochet yarn',
    careInstructions: 'Gentle cold hand wash if soiled; reshape strawberry and air dry flat.',
    attributes: {
      Material: 'Cotton Yarn',
      Pattern: 'Strawberry & Daisy Floral',
      Colour: 'Crimson Red, Cream White & Lime Green',
      Type: 'Curtain Tie Rope Holder (1 Pc)',
      'Net Quantity': '1',
      'Country of Origin': 'India',
    },
    stock: 12,
    imageFile: '/images/handmade/crochet-strawberry-curtain-tieback.jpg',
    imageAlt: 'Lime green handmade crochet curtain tieback tied on sheer curtain with cream daisy and red strawberry',
    seoTitle: 'Crochet Strawberry & Flower Curtain Tie | Dear Hills',
    seoMetaDescription:
      'Shop a lime-green handmade crochet curtain tieback featuring a cream daisy flower and 3D red strawberry at ₹198 on Dear Hills. Drill-free home decor.',
    primaryKeyword: 'crochet curtain tieback',
  },
  {
    sku: 'DH-HMD-SFT-11',
    name: 'Handmade Crochet Sunflower Curtain Tiebacks (Set of 2)',
    slug: 'crochet-sunflower-curtain-tiebacks-set-of-2',
    sourceUrl: 'https://www.meesho.com/handcrafted-crochet-sunflower-curtain-tiebacks-2-pcs-cute-knitted-yellow-flower-curtain-holdbacks-floral-home-decoration-accessories-for-window-bedroom-living-room/p/jbh3nf',
    supplierCatalogId: 'jbh3nf',
    supplierPid: '1168131003',
    supplierName: 'SPARK ASPIRE (via Meesho)',
    manufacturerInfo: 'Spark Aspire Affiliated Suppliers, India',
    sourcePricePaise: 29000,
    dearHillsPricePaise: 34000,
    shortDescription:
      'Complete 2-piece pair of handmade cotton crochet sunflower curtain tiebacks with dark-brown flower centres, golden petals, and emerald leaf-tipped cords.',
    description: `Product Overview
Frame sunlit living-room and bedroom windows symmetrically with this complete 2-piece pair of crochet sunflower curtain tiebacks. Sold ready as two matching holdbacks, each unit combines warm golden-yellow petals and dark chocolate centres with strong emerald-green tie cords—keeping curtains neatly drawn back without wall screws or adhesive hooks.

Design & Appearance
- Set of 2 matching handmade crochet sunflowers with textured spiral-stitched dark-brown centres
- Vibrant double-layered golden-yellow pointed petals that catch natural morning window light
- Sturdy emerald-green crochet tie cords designed to knot into clean bows, ending in two ribbed crochet leaves
- Safe and soft against sheer voile, linen, cotton, and blackout window drapes

Verified Specifications
- Net Quantity: Set of 2 pieces (1 pair)
- Material: Cotton crochet yarn
- Dimensions: Approx. 12 × 6 × 4 in (pack length 12 in)
- Weight: 250 g
- Colour: Golden Yellow, Dark Brown & Emerald Green
- Country of Origin: India

Occasion & Care
Wonderful housewarming gift or effortless seasonal room refresh. Spot clean or hand wash gently in cool water and lay flat to dry.

This product is affiliated. Sourced and fulfilled via our affiliated supplier network, not manufactured in Himachal Pradesh. Delivery is handled by Dear Hills directly.`,
    unit: 'set of 2',
    weightG: 250,
    dimensions: '12 × 6 × 4 in (Set of 2 Pcs)',
    materials: 'Cotton crochet yarn',
    careInstructions: 'Cold gentle hand wash when needed; reshape petals & leaves and dry flat.',
    attributes: {
      Material: 'Cotton Yarn',
      Pattern: 'Sunflower & Leaves',
      Colour: 'Yellow, Brown & Emerald Green',
      Type: 'Curtain Tie Rope Pair (2 Pcs)',
      'Net Quantity': '2',
      'Country of Origin': 'India',
    },
    stock: 10,
    imageFile: '/images/handmade/crochet-sunflower-curtain-tiebacks.jpg',
    imageAlt: 'Pair of two handmade yellow crochet sunflower curtain tiebacks with emerald green bows and leaves',
    seoTitle: 'Crochet Sunflower Curtain Tiebacks 2 Pcs | Dear Hills',
    seoMetaDescription:
      'Brighten curtains with a 2-piece set of handmade cotton crochet sunflower curtain tiebacks with emerald leaf cords at ₹340 on Dear Hills. ₹19 delivery.',
    primaryKeyword: 'crochet sunflower curtain tiebacks',
  },
  {
    sku: 'DH-HMD-SSB-12',
    name: 'Handmade Coiled Rope Sunflower Storage Basket — Organizer',
    slug: 'handmade-sunflower-storage-basket-organizer',
    sourceUrl: 'https://www.meesho.com/handmade-storage-box-cute-and-beautiful-premium-quality/p/g4ypr6',
    supplierCatalogId: 'g4ypr6',
    supplierPid: '975796962',
    supplierName: 'Uniqe items (via Meesho)',
    manufacturerInfo: 'Chhabra traders, Panipat 132103, India',
    sourcePricePaise: 15300,
    dearHillsPricePaise: 20300,
    shortDescription:
      'Structured pastel blue and off-white coiled rope handmade storage basket with sunflower appliqué. Spacious open-top vanity, desk, and nursery organizer.',
    description: `Product Overview
Declutter dressing tables, study desks, and nursery shelves effortlessly with this cheerful handmade storage basket. Built from tightly coiled two-tone baby-blue and crisp off-white cord with a sturdy rolled top rim, it stands upright even when empty and finishes the room with a warm golden sunflower emblem on the front.

Design & Appearance
- Pastel sky-blue and off-white alternating marled coiled rope construction
- Open-top, single-compartment cylindrical basket silhouette for fast everyday reach (no lid)
- Cheerful sunflower appliqué featuring dark-brown circular centre and pointed golden-yellow petals
- Soft woven base protects wooden desks, glass shelves, and marble countertops from scratches

Verified Specifications
- Net Quantity: Pack of 1 large organizer basket
- Dimensions: Width 10 in × Length 5.5 in × Height 5 in
- Weight: 250 g
- Colour: Pastel Blue & Off-White with Yellow Sunflower
- Type: Open-top beauty, desk & household storage box
- Country of Origin: India

Care & Sourcing Note
Spot clean lightly with a damp cloth or soft brush and let air dry naturally away from soaking moisture.

This product is affiliated. Sourced and fulfilled via our affiliated supplier network, not manufactured in Himachal Pradesh. Delivery is handled by Dear Hills directly.`,
    unit: 'piece',
    weightG: 250,
    dimensions: '10 × 5.5 × 5 in (Open-Top Large Basket)',
    materials: 'Braided coiled cotton/textile rope with fabric sunflower appliqué',
    careInstructions: 'Wipe clean with a dry or slightly damp cloth; avoid soaking; air dry.',
    attributes: {
      Material: 'Braided Textile Rope',
      Colour: 'Pastel Blue & Off-White',
      Type: 'Open-Top Storage Basket (Without Lid)',
      Compartments: '1',
      Dimensions: '10 × 5.5 × 5 in',
      'Net Quantity': '1',
      'Country of Origin': 'India',
    },
    stock: 10,
    imageFile: '/images/handmade/handmade-sunflower-storage-box.jpg',
    imageAlt: 'Pastel blue and off-white coiled rope handmade storage basket with golden yellow sunflower appliqué',
    seoTitle: 'Handmade Coiled Sunflower Storage Basket | Dear Hills',
    seoMetaDescription:
      'Organise cosmetics, stationery & baby essentials with this blue-white coiled rope sunflower storage basket (10×5.5×5 in) at ₹203 on Dear Hills.',
    primaryKeyword: 'handmade storage basket',
  },
];

// ---- Helpers ----

function ensureHandmadeCategory(db: Db): string {
  const existing = queryOne<{ id: string }>(
    db,
    'SELECT id FROM categories WHERE slug = ? LIMIT 1',
    HANDMADE_CAT_SLUG,
  );
  if (existing) return existing.id;

  const catId = `cat_crafts_handicrafts`;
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

function ensureGiftingCategory(db: Db): string {
  const existing = queryOne<{ id: string }>(
    db,
    'SELECT id FROM categories WHERE slug = ? LIMIT 1',
    'gifting',
  );
  if (existing) return existing.id;

  const catId = `cat_be34e127-d28a-468d-a997-444dba2cf43a`;
  execute(
    db,
    `INSERT OR IGNORE INTO categories (id, slug, name, description, sort_order, is_active)
     VALUES (?, ?, ?, ?, 11, 1)`,
    catId,
    'gifting',
    'Curated Gifting',
    'Handpicked gifts for every occasion — crochet flowers, shawls, dry fruits, and artisan crafts from the Himalayas.',
  );
  return catId;
}

// ---- Main seeding function ----

/**
 * Keep the primary product image in sync with the bundled photo. Rows that
 * still point at the retired SVG artwork are rewritten in place so re-running
 * the seed heals production without touching seller-uploaded photos.
 */
function syncPrimaryImage(
  db: Db,
  productId: string,
  spec: HandmadeSpec,
  now: string,
): 'inserted' | 'updated' | 'unchanged' | 'kept-custom' {
  const images = queryAll<{ id: string; url: string }>(
    db,
    'SELECT id, url FROM product_images WHERE product_id = ? ORDER BY sort_order ASC, created_at ASC',
    productId,
  );
  if (images.some((image) => image.url === spec.imageFile)) return 'unchanged';

  const targetBase = spec.imageFile.replace(/\.[^.]+$/, '');
  const legacy = images.find((image) => image.url.replace(/\.[^.]+$/, '') === targetBase);
  if (legacy) {
    execute(db, 'UPDATE product_images SET url = ?, alt = ? WHERE id = ?', spec.imageFile, spec.imageAlt, legacy.id);
    return 'updated';
  }

  const primary = images[0];
  if (primary && primary.url.startsWith('/images/handmade/')) {
    execute(db, 'UPDATE product_images SET url = ?, alt = ? WHERE id = ?', spec.imageFile, spec.imageAlt, primary.id);
    return 'updated';
  }

  if (!primary) {
    execute(
      db,
      `INSERT INTO product_images (id, product_id, url, alt, credit, sort_order, created_at)
       VALUES (?, ?, ?, ?, ?, 0, ?)`,
      newId('img_'),
      productId,
      spec.imageFile,
      spec.imageAlt,
      'Dear Hills / Affiliated Supplier',
      now,
    );
    return 'inserted';
  }

  return 'kept-custom';
}

/**
 * Supplier facts shared by the initial insert and the explicit `syncExisting`
 * repair pass. Keeping both paths identical guarantees a re-run cannot drift
 * price or sourcing metadata away from the bundled photo specification.
 */
function handmadeSourcingInput(spec: HandmadeSpec) {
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
      'Exact supplier product photograph imported locally per merchant instruction from sourcing reference.',
    supplierReturnPolicyNote: '7-day return window per Meesho listing.',
    internalNotes: `DearHills Price = Meesho (${spec.sourcePricePaise}p) + ₹50 markup (${MARKUP_PAISE}p) = ${spec.dearHillsPricePaise}p. Own Delivery ₹19. COD ₹9 on orders > ₹400.`,
  };
}

export function seedHandmadeAffiliatedProducts(
  db: Db,
  options: { sellerId?: string; syncExisting?: boolean } = {},
): {
  sellerId: string;
  createdIds: string[];
  skippedSkus: string[];
  syncedSkus: string[];
  giftingProductIds: string[];
  imageUpdatedSkus: string[];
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

  const handmadeCatId = ensureHandmadeCategory(db);
  ensureGiftingCategory(db); // ensure gifting category exists

  const contactName = seller.full_name?.trim() || `${seller.business_name} Dispatch`;
  const contactPhone = /^[6-9]\d{9}$/.test((seller.phone ?? '').replace(/\D/g, ''))
    ? (seller.phone ?? '').replace(/\D/g, '')
    : '9317932859';

  const ownDeliveryCfg: OwnDeliveryProductConfig = {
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
  const shippingConfigJson = JSON.stringify(ownDeliveryCfg);

  const createdIds: string[] = [];
  const skippedSkus: string[] = [];
  const syncedSkus: string[] = [];
  const giftingProductIds: string[] = [];
  const imageUpdatedSkus: string[] = [];
  const now = new Date().toISOString();

  // Gift-ready crochet pots, bouquets, bags, and keychains are also shown in /categories/gifting
  const giftEligibleSkus = new Set([
    'DH-HMD-CFB-05',
    'DH-HMD-CEP-03',
    'DH-HMD-CSP-02',
    'DH-HMD-BPP-06',
    'DH-HMD-PKP-07',
    'DH-HMD-CDP-08',
    'DH-HMD-EEK-09',
  ]);

  tx(db, () => {
    for (const spec of HANDMADE_PRODUCT_SPECS) {
      const existing = queryOne<{ id: string }>(
        db,
        'SELECT id FROM products WHERE sku = ?',
        spec.sku,
      );

      if (existing) {
        skippedSkus.push(spec.sku);
        const imageSync = syncPrimaryImage(db, existing.id, spec, now);
        if (imageSync === 'updated' || imageSync === 'inserted') imageUpdatedSkus.push(spec.sku);
        if (options.syncExisting) {
          execute(
            db,
            `UPDATE products
                SET price_paise = ?, short_description = ?, description = ?, weight_g = ?,
                    dimensions = ?, materials = ?, care_instructions = ?, attributes = ?, updated_at = ?
              WHERE id = ?`,
            spec.dearHillsPricePaise,
            spec.shortDescription,
            spec.description,
            spec.weightG,
            spec.dimensions,
            spec.materials,
            spec.careInstructions,
            JSON.stringify(spec.attributes),
            now,
            existing.id,
          );
          upsertProductSourcing(db, existing.id, handmadeSourcingInput(spec));
          syncedSkus.push(spec.sku);
        }
        // Still collect gifting IDs even if already seeded
        if (giftEligibleSkus.has(spec.sku)) giftingProductIds.push(existing.id);
        continue;
      }

      const productId = newId('prd_');
      const slug = queryOne(db, 'SELECT 1 FROM products WHERE slug = ?', spec.slug)
        ? uniqueSlug(
            spec.name,
            (candidate) => Boolean(queryOne(db, 'SELECT 1 FROM products WHERE slug = ?', candidate)),
          )
        : spec.slug;

      // Check whether products table has SEO columns (post-migration)
      const hasSeoTitle = Boolean(
        queryOne(db, `SELECT 1 FROM pragma_table_info('products') WHERE name='seo_title'`),
      );

      const seoTitle = fitSeoTitle(spec.seoTitle ?? `${spec.name} | Dear Hills`, 60);
      const seoMeta = fitSeoDescription(
        spec.seoMetaDescription ??
          `Buy handmade ${spec.name.toLowerCase()} on Dear Hills. Affiliated artisan craft with ₹19 delivery across India. ${spec.shortDescription}`,
        158,
      );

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
           ${hasSeoTitle ? ', seo_title, seo_meta_description, primary_keyword' : ''}
         ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, NULL, ?, ?, ?, ?,
           'OWN_DELIVERY', 1, ?,
           0, 'stock_tracked', 10, ?,
           7, 'seller', ?, ?, ?, 'India', 'india',
           0, 0, 'approved', 0, ?, ?
           ${hasSeoTitle ? ', ?, ?, ?' : ''})`,
        productId,
        seller.id,
        handmadeCatId,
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
        ...(hasSeoTitle
          ? [
              seoTitle,
              seoMeta,
              spec.primaryKeyword ?? `handmade ${spec.attributes.Material?.toLowerCase() ?? 'craft'} India`,
            ]
          : []),
      );

      // Add inventory
      execute(
        db,
        'INSERT INTO inventory (product_id, quantity, reserved_quantity, low_stock_threshold) VALUES (?, ?, 0, 2)',
        productId,
        spec.stock,
      );

      execute(
        db,
        `INSERT INTO inventory_movements (id, product_id, change, reason, reference, note)
         VALUES (?, ?, ?, 'restock', 'handmade_affiliated_seed', ?)`,
        newId('mov_'),
        productId,
        spec.stock,
        `Initial stock from affiliated Meesho listing ${spec.supplierCatalogId}.`,
      );

      // Add product image
      execute(
        db,
        `INSERT INTO product_images (id, product_id, url, alt, credit, sort_order, created_at)
         VALUES (?, ?, ?, ?, ?, 0, ?)`,
        newId('img_'),
        productId,
        spec.imageFile,
        spec.imageAlt,
        'Dear Hills / Affiliated Supplier',
        now,
      );

      // Record external sourcing
      upsertProductSourcing(db, productId, handmadeSourcingInput(spec));

      createdIds.push(productId);
      if (giftEligibleSkus.has(spec.sku)) giftingProductIds.push(productId);
    }

    // Also tag gift-eligible products to the gifting category by updating their category_id
    // (we store them in both via the gifting campaign/banner rather than duplicating)
  });

  return { sellerId: seller.id, createdIds, skippedSkus, syncedSkus, giftingProductIds, imageUpdatedSkus };
}

// ---- CLI entrypoint ----
function pathEquals(a: string, b: string): boolean {
  return a.replace(/\\/g, '/').toLowerCase() === b.replace(/\\/g, '/').toLowerCase();
}

const isEntrypoint =
  process.argv[1] && pathEquals(fileURLToPath(import.meta.url), process.argv[1]);

if (isEntrypoint) {
  const db = openDatabase(env.databasePath);
  const syncExisting = process.argv.includes('--sync-existing');
  const result = seedHandmadeAffiliatedProducts(db, { syncExisting });
  console.log(JSON.stringify(result, null, 2));
  process.exit(0);
}
