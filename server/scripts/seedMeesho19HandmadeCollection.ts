/**
 * Seed 19 curated Meesho-sourced handmade crochet keychains, evil-eye charms, beaded/crochet handbags,
 * bouquets, and woolen toran products into Dear Hills.
 *
 * Pricing: Verified Meesho selling price + ₹50 markup (5000 paise) = Dear Hills price
 * Delivery: ₹19 Pan-India Own Delivery (OWN_DELIVERY_FEE_PAISE = 1900)
 * COD: Enabled platform-wide on orders > ₹400 (₹9 COD fee)
 * Origin & Compliance: Affiliated Indian craft partners (origin_verified = 0, gi_tagged = 0, region = 'India')
 *
 * Run locally/in container: node dist-server/server/scripts/seedMeesho19HandmadeCollection.js [--sync-existing]
 */
import { fileURLToPath } from 'node:url';
import { openDatabase, type Db } from '../db.js';
import { env } from '../env.js';
import {
  makeGallery,
  seedMeeshoSpecsCollection,
  type Meesho20Spec,
} from './seedMeesho20HandmadeCollection.js';

const AFFILIATED_FOOTER =
  'This product is affiliated. Sourced and fulfilled via our affiliated supplier network, not manufactured in Himachal Pradesh. Delivery is handled by Dear Hills directly. Slight handmade stitch, weave, or shade variations are normal.';

export const MEESHO_19_SPECS: Meesho20Spec[] = [
  {
    sku: 'DH-HMD-RPK-33',
    name: 'Hand Knitted Rose Pink Crochet Sunflower Keychain with Pearl Strap',
    slug: 'hand-knitted-rose-pink-crochet-sunflower-keychain-pearl-strap',
    sourceUrl:
      'https://www.meesho.com/hand-knitted-rose-pink-crochet-sunflower-keychain-with-pearl-strap-return-gift/p/jn5ewq',
    supplierCatalogId: 'jn5ewq',
    supplierPid: '1187741114',
    supplierName: 'Trending Item Creators (via Meesho)',
    manufacturerInfo: 'Kumar Enterprises, Ram Nagar Colony, Purdilnagar 204214, India',
    sourcePricePaise: 15400,
    dearHillsPricePaise: 20400,
    shortDescription:
      'Hand-knitted rose pink crochet sunflower charm with a brown centre, green leaf, pearl bead loop, and metal clasp for bags, car keys, and return gifts.',
    description: `Product Overview
Neatly stitched and ready to clip onto handbags, backpacks, or everyday keys. This rose pink hand-crocheted sunflower charm features a brown woven centre, a delicate green leaf, a pearl bead strap loop, and a sturdy metal key ring with clasp.

Design & Details
- Hand-knitted rose pink crochet sunflower charm with pearl bead strap
- Fitted with a metal split ring and swivel clasp for quick attachment
- Popular as a purse charm, car key accessory, or party return gift

Specifications & Care
- Net Quantity: 1 Keychain | Weight: 100 g
- Dimensions: 10 × 6 × 1 cm (L × W × H)
- Spot clean gently and keep dry.

${AFFILIATED_FOOTER}`,
    unit: 'piece',
    weightG: 100,
    dimensions: '10 × 6 × 1 cm',
    materials: 'Fabric knitting yarn, pearl-finish beads, metal key ring clasp',
    careInstructions: 'Keep dry; wipe metal clasp with a soft dry cloth.',
    attributes: {
      Material: 'Fabric & Metal Clasp',
      Shape: 'Round Floral',
      Colour: 'Rose Pink',
      'Net Quantity': '1',
      Occasion: 'Return Gift, Bag Charm, Keychain',
      'Country of Origin': 'India',
    },
    stock: 10,
    galleryImages: makeGallery(
      'rose-pink-crochet-sunflower-keychain',
      4,
      'Hand knitted rose pink crochet sunflower keychain with pearl bead strap and metal clasp',
    ),
    seoTitle: 'Rose Pink Crochet Sunflower Keychain (₹204) | Dear Hills',
    seoMetaDescription:
      'Shop this hand-knitted rose pink crochet sunflower keychain with pearl strap & clasp at ₹204 on Dear Hills. Ideal bag charm or return gift with ₹19 shipping.',
    primaryKeyword: 'rose pink crochet sunflower keychain',
  },
  {
    sku: 'DH-HMD-WSK-34',
    name: 'Mini White Crochet Sunflower Keychain with Pearl Loop',
    slug: 'mini-white-crochet-sunflower-keychain-pearl-loop',
    sourceUrl:
      'https://www.meesho.com/mini-white-crochet-sunflower-keychain-with-pearl-loop-for-bags-and-keys/p/jn5goa',
    supplierCatalogId: 'jn5goa',
    supplierPid: '1187743402',
    supplierName: 'Trending Item Creators (via Meesho)',
    manufacturerInfo: 'Kumar Enterprises, Ram Nagar Colony, Purdilnagar 204214, India',
    sourcePricePaise: 15400,
    dearHillsPricePaise: 20400,
    shortDescription:
      'Cream-white mini hand-crocheted sunflower keychain accented with a brown centre, green leaf, pearl bead loop, and metal clasp for bags and keys.',
    description: `Product Overview
Bright, neat crochet work that stands out effortlessly on totes, slings, and key sets. Crafted in cream white yarn with a textured brown centre and green leaf, this charm hangs from a pearl-beaded loop and metal keyring clasp.

Specifications & Care
- Net Quantity: 1 Keychain | Weight: 100 g
- Dimensions: 10 × 6 × 1 cm (L × W × H)
- Store dry; wipe lightly with a soft cloth.

${AFFILIATED_FOOTER}`,
    unit: 'piece',
    weightG: 100,
    dimensions: '10 × 6 × 1 cm',
    materials: 'Fabric knitting yarn, pearl-finish beads, metal fittings',
    careInstructions: 'Keep dry; dust gently with a dry cloth.',
    attributes: {
      Material: 'Fabric & Metal Fittings',
      Shape: 'Round Floral',
      Colour: 'Cream White',
      'Net Quantity': '1',
      Occasion: 'Everyday Keys, Bag Charm, Gifting',
      'Country of Origin': 'India',
    },
    stock: 10,
    galleryImages: makeGallery(
      'white-crochet-sunflower-keychain',
      4,
      'Mini cream white crochet sunflower keychain with pearl loop and metal ring',
    ),
    seoTitle: 'White Crochet Sunflower Keychain Pearl Loop (₹204) | Dear Hills',
    seoMetaDescription:
      'Add charm to bags & keys with this mini cream-white crochet sunflower keychain featuring a pearl bead loop at ₹204 on Dear Hills India.',
    primaryKeyword: 'white crochet sunflower keychain',
  },
  {
    sku: 'DH-HMD-EEK-35',
    name: 'Handmade Crochet Evil Eye Tassel Keychain with Pearl Beads',
    slug: 'handmade-crochet-evil-eye-tassel-keychain-pearl-beads',
    sourceUrl:
      'https://www.meesho.com/premium-handmade-tassel-keychain-with-evil-eye-design-and-pearl-beads/p/j282o4',
    supplierCatalogId: 'j282o4',
    supplierPid: '1152593284',
    supplierName: 'RUDRANSH TRADERS. (via Meesho)',
    manufacturerInfo: 'Rudransh Traders, Hanuman Pahadiya Kampu, Gwalior 474001, India',
    sourcePricePaise: 14800,
    dearHillsPricePaise: 19800,
    shortDescription:
      'Lightweight handmade crochet Evil Eye keychain finished with pearl beads and a matching hanging tassel for handbags, backpacks, wallets, and keys.',
    description: `Product Overview
Designed with an intricate handmade Evil Eye crochet medallion, pearl bead accents, and a flowing fabric tassel, this lightweight 20 g charm dresses up everyday purses, backpacks, and keys.

Specifications & Care
- Net Quantity: 1 Keychain | Weight: 20 g
- Dimensions: 8 × 6 × 2.5 cm (L × W × H)
- Avoid soaking in water; comb tassel gently with fingers.

${AFFILIATED_FOOTER}`,
    unit: 'piece',
    weightG: 20,
    dimensions: '8 × 6 × 2.5 cm',
    materials: 'Fabric yarn, decorative pearl beads, metal key ring',
    careInstructions: 'Keep dry; spot clean carefully without soaking.',
    attributes: {
      Material: 'Fabric & Pearl Beads',
      Shape: 'Round',
      Colour: 'Maroon & Evil Eye',
      'Net Quantity': '1',
      Occasion: 'Bag Charm, Wallet Charm, Gifting',
      'Country of Origin': 'India',
    },
    stock: 10,
    galleryImages: makeGallery(
      'maroon-evil-eye-pearl-tassel-keychain',
      4,
      'Handmade maroon crochet evil eye tassel keychain with pearl bead accents',
    ),
    seoTitle: 'Handmade Evil Eye Tassel Pearl Keychain (₹198) | Dear Hills',
    seoMetaDescription:
      'Shop this handmade crochet Evil Eye tassel keychain with pearl beads at ₹198 on Dear Hills. Featherlight 20g bag & key charm with ₹19 shipping.',
    primaryKeyword: 'evil eye tassel pearl keychain',
  },
  {
    sku: 'DH-HMD-NEK-36',
    name: 'Handmade Blue White Black Nazar Eye Woven Bag Charm & Tassel Keychain',
    slug: 'handmade-blue-white-black-nazar-eye-bag-charm-tassel',
    sourceUrl:
      'https://www.meesho.com/handcrafted-blue-white-black-nazar-eye-bag-charm-handmade-woven-circular-keychain-tassel-pendant-for-purse-backpack-and-gifting/p/hr5t4o',
    supplierCatalogId: 'hr5t4o',
    supplierPid: '1073545656',
    supplierName: 'Payal Trendy Accessories (via Meesho)',
    manufacturerInfo: 'Kumar Handicraft, 204214, India',
    sourcePricePaise: 10500,
    dearHillsPricePaise: 15500,
    shortDescription:
      'Woven circular blue, white, and black Nazar Eye bag charm with tassel pendant and sturdy metal ring for purses, tote bags, backpacks, and gifting.',
    description: `Product Overview
Featuring a bold blue, white, and black Nazar Eye woven motif with a coordinated tassel pendant, this compact charm adds a boho handmade accent to tote bags, slings, backpacks, and keychains.

Specifications & Care
- Net Quantity: 1 Bag Charm | Weight: 100 g
- Compact circular pendant with sturdy metal ring & chain
- Keep dry and dust lightly.

${AFFILIATED_FOOTER}`,
    unit: 'piece',
    weightG: 100,
    dimensions: '3 × 3 × 1.5 cm Medallion (with Tassel Drop)',
    materials: 'Woven fabric thread, metal key ring & chain',
    careInstructions: 'Keep dry; avoid tugging tassel threads.',
    attributes: {
      Material: 'Woven Fabric',
      Shape: 'Circular',
      Colour: 'Blue, White & Black',
      'Net Quantity': '1',
      Occasion: 'Bag Charm, Birthday Gift, Daily Use',
      'Country of Origin': 'India',
    },
    stock: 10,
    galleryImages: makeGallery(
      'blue-nazar-eye-woven-bag-charm',
      4,
      'Handmade blue white and black Nazar eye woven circular keychain with tassel',
    ),
    seoTitle: 'Blue Nazar Eye Woven Bag Charm Keychain (₹155) | Dear Hills',
    seoMetaDescription:
      'Elevate purses & backpacks with this handmade blue-white-black Nazar Eye woven tassel bag charm at ₹155 on Dear Hills. ₹19 pan-India shipping.',
    primaryKeyword: 'nazar eye woven bag charm',
  },
  {
    sku: 'DH-HMD-CEK-37',
    name: 'Handmade Crochet Evil Eye Charm for Bags & Car Rearview Mirror',
    slug: 'handmade-crochet-evil-eye-charm-bags-car-mirror',
    sourceUrl:
      'https://www.meesho.com/handmade-crochet-evil-eye-keychain-for-bags-car-rearview-mirror-hanging-accessories/p/h0eh3b',
    supplierCatalogId: 'h0eh3b',
    supplierPid: '1028600327',
    supplierName: 'Valuevibe & Trend (via Meesho)',
    manufacturerInfo: 'Shilpa, House No 342-S Housing Board Colony, Dharuhera, Rewari, Haryana 123106, India',
    sourcePricePaise: 18900,
    dearHillsPricePaise: 23900,
    shortDescription:
      'Handmade crochet Evil Eye charm with faux-leather hanging strap and tassel—sized for car rearview mirrors, bike keys, and handbag straps.',
    description: `Product Overview
Crafted in bright multicolor crochet concentric rings, this Evil Eye charm pairs a classic Nazar motif with a stitched strap and hanging tassel—ideal for car rearview mirror decor, bike keys, or handbag accents.

Specifications & Care
- Net Quantity: 1 Hanging Charm | Weight: 50 g
- Dimensions: 6 × 3 × 8 cm (L × W × H)
- Wipe strap with a dry cloth; keep yarn dry.

${AFFILIATED_FOOTER}`,
    unit: 'piece',
    weightG: 50,
    dimensions: '6 × 3 × 8 cm',
    materials: 'Crochet fabric yarn, stitched hanging strap & tassel',
    careInstructions: 'Keep dry; dust lightly with a soft brush.',
    attributes: {
      Material: 'Crochet Fabric',
      Shape: 'Round',
      Colour: 'Multicolor Blue',
      'Net Quantity': '1',
      Use: 'Car Rearview Mirror, Bag & Key Hanging',
      'Country of Origin': 'India',
    },
    stock: 10,
    galleryImages: makeGallery(
      'crochet-evil-eye-mirror-keychain',
      1,
      'Handmade crochet evil eye hanging charm with strap and tassel for car mirror or bag',
    ),
    seoTitle: 'Crochet Evil Eye Car & Bag Hanging Charm (₹239) | Dear Hills',
    seoMetaDescription:
      'Hang this handmade crochet Evil Eye charm with strap & tassel on car rearview mirrors, bags, or keys at ₹239 on Dear Hills India.',
    primaryKeyword: 'crochet evil eye car mirror charm',
  },
  {
    sku: 'DH-HMD-BEK-38',
    name: 'Blue White Black Evil Eye Crochet Round Tassel Keychain',
    slug: 'blue-white-black-evil-eye-crochet-round-tassel-keychain',
    sourceUrl:
      'https://www.meesho.com/blue-white-black-evil-eye-crochet-keychain-handmade-round-tassel-bag-hanging-charm-for-purse-backpack-car-keys-and-gifting/p/hr5t4l',
    supplierCatalogId: 'hr5t4l',
    supplierPid: '1073545653',
    supplierName: 'Payal Trendy Accessories (via Meesho)',
    manufacturerInfo: 'Kumar Handicraft, 204214, India',
    sourcePricePaise: 10500,
    dearHillsPricePaise: 15500,
    shortDescription:
      'Handmade blue, white, and black round Evil Eye crochet keychain with hanging tassel and sturdy metal keyring for purses, backpacks, and car keys.',
    description: `Product Overview
This circular crochet Evil Eye keychain combines concentric blue, white, and black yarn work with a playful tassel drop and metal keyring chain, suited for everyday bags, backpacks, and thoughtful gifting.

Specifications & Care
- Net Quantity: 1 Keychain | Weight: 100 g
- Compact round crochet pendant with metal ring
- Keep away from moisture; store flat.

${AFFILIATED_FOOTER}`,
    unit: 'piece',
    weightG: 100,
    dimensions: '3 × 3 × 1.5 cm Medallion (with Tassel Drop)',
    materials: 'Crochet fabric yarn, metal keyring & chain',
    careInstructions: 'Keep dry; spot clean lightly.',
    attributes: {
      Material: 'Crochet Fabric',
      Shape: 'Round',
      Colour: 'Black, Blue & White',
      'Net Quantity': '1',
      Occasion: 'Purse Charm, Car Keys, Gifting',
      'Country of Origin': 'India',
    },
    stock: 10,
    galleryImages: makeGallery(
      'blue-evil-eye-crochet-tassel-keychain',
      4,
      'Blue white and black handmade crochet evil eye round tassel keychain for bags and keys',
    ),
    seoTitle: 'Blue & Black Evil Eye Crochet Keychain (₹155) | Dear Hills',
    seoMetaDescription:
      'Buy this handmade blue-white-black Evil Eye crochet tassel keychain for purses, backpacks & car keys at ₹155 on Dear Hills.',
    primaryKeyword: 'blue black evil eye crochet keychain',
  },
  {
    sku: 'DH-HMD-YSK-39',
    name: 'Handmade Crochet Sunflower Keychain Bag Charm (Pack of 2)',
    slug: 'handmade-crochet-sunflower-keychain-bag-charm-pack-2',
    sourceUrl:
      'https://www.meesho.com/handmade-crochet-sunflower-keychain-for-women-girls-cute-yellow-flower-key-ring-charm-soft-yarn-knitted-gift-bag-charm-car-key-holder-aesthetic-handmade-floral-accessory/p/f1k3ap',
    supplierCatalogId: 'f1k3ap',
    supplierPid: '909609649',
    supplierName: 'PARVEEN TRADING CO. (via Meesho)',
    manufacturerInfo: 'Parveen Trading Co, Khurana Market 132114, India',
    sourcePricePaise: 14800,
    dearHillsPricePaise: 19800,
    shortDescription:
      'Soft knitted crochet floral keychain duo (Pack of 2) crafted for women and girls as cheerful bag charms, car key holders, and aesthetic handmade gifts.',
    description: `Product Overview
A charming soft-yarn knitted floral keychain set designed to brighten tote straps, sling bags, and car key sets. Supplied as a Pack of 2 for sharing or pairing across bags.

Specifications & Care
- Net Quantity: 2 Keychains | Weight: 100 g
- Dimensions: Approx. 3 × 3 × 3 in
- Keep dry and dust lightly.

${AFFILIATED_FOOTER}`,
    unit: 'pack of 2',
    weightG: 100,
    dimensions: '3 × 3 × 3 in (Pack of 2)',
    materials: 'Soft knitted fabric yarn, metal keyring',
    careInstructions: 'Keep dry; dust gently with soft brush.',
    attributes: {
      Material: 'Soft Knitting Yarn',
      Shape: 'Round Floral',
      'Net Quantity': '2',
      Occasion: 'Return Gift, Friendship Gift, Bag Charm',
      'Country of Origin': 'India',
    },
    stock: 10,
    galleryImages: makeGallery(
      'yellow-crochet-sunflower-keychain',
      1,
      'Handmade knitted crochet floral keychain bag charm pack of 2',
    ),
    seoTitle: 'Handmade Crochet Flower Keychain Pack of 2 (₹198) | Dear Hills',
    seoMetaDescription:
      'Shop a pack of 2 soft knitted handmade crochet flower keychains for bags, car keys & aesthetic gifting at ₹198 on Dear Hills.',
    primaryKeyword: 'crochet sunflower keychain pack of 2',
  },
  {
    sku: 'DH-HMD-DFK-40',
    name: 'Handmade Knitted Crochet Daisy Flower Keychain & Bag Charm',
    slug: 'handmade-knitted-crochet-daisy-flower-keychain-bag-charm',
    sourceUrl:
      'https://www.meesho.com/crochet-flower-keychain-handmade-knitted-floral-key-ring-cute-daisy-bag-charm/p/gmcq4k',
    supplierCatalogId: 'gmcq4k',
    supplierPid: '1005004100',
    supplierName: 'The Custom Studio (via Meesho)',
    manufacturerInfo: 'Lakshya Singh, 10G Gandhi Nagar Near Vishwakarma Chowk, Muzaffarnagar, UP 251001, India',
    sourcePricePaise: 19000,
    dearHillsPricePaise: 24000,
    shortDescription:
      'Featherlight 20 g handmade knitted daisy flower keychain with a puff-petal crochet bloom for handbags, backpacks, and everyday key rings.',
    description: `Product Overview
Hand-knitted with plump puff-stitch daisy petals, this compact 6 cm floral charm adds a soft handmade accent to canvas totes, pouches, and keys without weighing them down.

Specifications & Care
- Net Quantity: 1 Keychain | Weight: 20 g
- Dimensions: 6 × 6 × 6 cm (L × W × H)
- Spot clean gently and air dry.

${AFFILIATED_FOOTER}`,
    unit: 'piece',
    weightG: 20,
    dimensions: '6 × 6 × 6 cm',
    materials: 'Soft knitted fabric yarn, metal keyring',
    careInstructions: 'Spot clean lightly; air dry away from direct heat.',
    attributes: {
      Material: 'Fabric Yarn',
      Shape: 'Round Daisy',
      Colour: 'Pink',
      'Net Quantity': '1',
      Occasion: 'Cute Bag Charm, Gift Add-on',
      'Country of Origin': 'India',
    },
    stock: 10,
    galleryImages: makeGallery(
      'crochet-daisy-flower-keychain',
      4,
      'Handmade knitted crochet puff daisy flower keychain and bag charm',
    ),
    seoTitle: 'Handmade Crochet Daisy Flower Keychain (₹240) | Dear Hills',
    seoMetaDescription:
      'Shop this featherlight 20g handmade knitted crochet daisy flower keychain & bag charm at ₹240 on Dear Hills with ₹19 pan-India shipping.',
    primaryKeyword: 'crochet daisy flower keychain',
  },
  {
    sku: 'DH-HMD-PCH-41',
    name: 'Pink Textured Handmade Crochet Bucket Handbag with Buckle Closure',
    slug: 'pink-textured-handmade-crochet-bucket-handbag-buckle',
    sourceUrl:
      'https://www.meesho.com/handmade-crochet-handbag/p/jav86g',
    supplierCatalogId: 'jav86g',
    supplierPid: '1167110440',
    supplierName: 'GLAMGIFTS (via Meesho)',
    manufacturerInfo: 'Glam Gift, 112211, India',
    sourcePricePaise: 42300,
    dearHillsPricePaise: 47300,
    shortDescription:
      'Spacious textured pink handmade crochet bucket handbag featuring a single top handle, main compartment, and secure front buckle closure.',
    description: `Product Overview
Woven in a rich textured crochet stitch, this pink bucket-silhouette handbag offers generous room (24 × 18 × 36 cm) for phone, wallet, sunglasses, and festive or ethnic outfit essentials.

Specifications & Care
- Net Quantity: 1 Handbag | Weight: 400 g
- Dimensions: 24 × 18 × 36 cm (L × W × H)
- Compartments: 1 | Closure: Buckle | Handle: Single
- Dry clean or gentle spot clean; store stuffed with tissue.

${AFFILIATED_FOOTER}`,
    unit: 'piece',
    weightG: 400,
    dimensions: '24 × 18 × 36 cm',
    materials: 'Thick textured crochet yarn, buckle clasp',
    careInstructions: 'Spot clean only; store upright filled with soft paper.',
    attributes: {
      Colour: 'Pink',
      Pattern: 'Textured Crochet',
      Closure: 'Buckle',
      Compartments: '1',
      Handles: 'One',
      Style: 'Bucket Handbag',
      Occasion: 'Ethnic, Casual, Festive',
      'Country of Origin': 'India',
    },
    stock: 10,
    galleryImages: makeGallery(
      'pink-textured-crochet-handbag',
      4,
      'Pink textured handmade crochet bucket handbag with top handle and buckle closure',
    ),
    seoTitle: 'Pink Textured Handmade Crochet Handbag (₹473) | Dear Hills',
    seoMetaDescription:
      'Carry ethnic & casual style with this spacious pink textured handmade crochet bucket handbag at ₹473 (COD available) on Dear Hills.',
    primaryKeyword: 'pink textured handmade crochet handbag',
  },
  {
    sku: 'DH-HMD-MRH-42',
    name: 'Maroon Round Handmade Crochet Handbag & Sling Purse with Gold Chain',
    slug: 'maroon-round-handmade-crochet-handbag-sling-gold-chain',
    sourceUrl:
      'https://www.meesho.com/primium-handmade-maron-round-crochet-handbag-sling-bag-for-women-with-gold-chain-tassel-party-festive-wear-purse/p/j9x1ef',
    supplierCatalogId: 'j9x1ef',
    supplierPid: '1165515351',
    supplierName: 'DKNTERPRISES (via Meesho)',
    manufacturerInfo: 'DK Enterprises, Panipat 132103, India',
    sourcePricePaise: 61000,
    dearHillsPricePaise: 66000,
    shortDescription:
      'Circular maroon handmade crochet sling & top-handle purse styled with a gold-tone chain strap, twist lock, and hanging tassel for party and bridal looks.',
    description: `Product Overview
A statement round maroon crochet bag tailored for festive evenings and celebrations. Styled with twin carry options, a gold-tone sling chain, decorative tassel, and twist-lock closure.

Specifications & Care
- Net Quantity: 1 Handbag / Sling Bag | Weight: 350 g
- Dimensions: 10 × 8 × 8 in | Size: Medium
- Compartments: 1 | Closure: Twist Lock | Handles: Two
- Wipe metallic chain dry; spot clean crochet shell gently.

${AFFILIATED_FOOTER}`,
    unit: 'piece',
    weightG: 350,
    dimensions: '10 × 8 × 8 in',
    materials: 'Canvas-core crochet yarn, gold-tone metal chain & twist lock',
    careInstructions: 'Spot clean shell; keep gold-tone chain dry.',
    attributes: {
      Material: 'Canvas & Crochet Yarn',
      Colour: 'Maroon',
      Closure: 'Twist Lock',
      Compartments: '1',
      Handles: 'Two (with Gold Chain)',
      Occasion: 'Party & Bridal Festive Wear',
      'Country of Origin': 'India',
    },
    stock: 10,
    galleryImages: makeGallery(
      'maroon-round-crochet-sling-handbag',
      2,
      'Maroon round handmade crochet handbag and sling purse with gold chain and tassel',
    ),
    seoTitle: 'Maroon Round Crochet Sling Bag Gold Chain (₹660) | Dear Hills',
    seoMetaDescription:
      'Shop this festive maroon round handmade crochet handbag & sling purse with gold chain & tassel at ₹660 (COD eligible) on Dear Hills.',
    primaryKeyword: 'maroon round crochet sling handbag',
  },
  {
    sku: 'DH-HMD-RFB-43',
    name: 'Rosy Red Handmade Floral Beaded Handbag with Dual Handles',
    slug: 'rosy-red-handmade-floral-beaded-handbag',
    sourceUrl:
      'https://www.meesho.com/rosy-red-floral-beads-bag/p/9x7kab',
    supplierCatalogId: '9x7kab',
    supplierPid: '599975795',
    supplierName: 'Handicrafts R Rosy (via Meesho)',
    manufacturerInfo: 'Handicrafts, 483/A/58 June Moon House, Adarpara, Ashoke Nagar, Jalpaiguri, WB 735101, India',
    sourcePricePaise: 59700,
    dearHillsPricePaise: 64700,
    shortDescription:
      'Hand-beaded red floral evening handbag featuring pearl-style beadwork, twin top handles, and a zippered main compartment for weddings and parties.',
    description: `Product Overview
Intricately hand-woven with glossy red and pearl-toned beads in a floral motif, this statement handbag pairs traditional artisan beadcraft with a practical zip closure and dual handles.

Specifications & Care
- Net Quantity: 1 Handmade Beaded Bag | Weight: 250 g
- Dimensions: 10 × 3 × 5 in (L × W × H)
- Compartments: 1 | Closure: Zip | Handles: Two
- Wipe gently with a soft dry cloth; store in a dust pouch.

${AFFILIATED_FOOTER}`,
    unit: 'piece',
    weightG: 250,
    dimensions: '10 × 3 × 5 in',
    materials: 'Hand-woven beads on fabric lining, zipper hardware',
    careInstructions: 'Wipe with a soft dry cloth; store flat in dust bag.',
    attributes: {
      Material: 'Hand-Woven Beads & Fabric',
      Colour: 'Red',
      Pattern: 'Floral Beaded',
      Closure: 'Zip',
      Handles: 'Two',
      Occasion: 'Party & Wedding',
      'Country of Origin': 'India',
    },
    stock: 10,
    galleryImages: makeGallery(
      'rosy-red-floral-beaded-bag',
      4,
      'Rosy red handmade floral beaded handbag with pearl accents and zip closure',
    ),
    seoTitle: 'Rosy Red Handmade Floral Beaded Bag (₹647) | Dear Hills',
    seoMetaDescription:
      'Stand out at weddings & parties with this rosy red handmade floral beaded handbag with zip closure at ₹647 on Dear Hills. COD available.',
    primaryKeyword: 'red floral handmade beaded handbag',
  },
  {
    sku: 'DH-HMD-GFB-44',
    name: 'Rosy Light Green & White Handmade Floral Beaded Handbag',
    slug: 'rosy-light-green-white-handmade-floral-beaded-bag',
    sourceUrl:
      'https://www.meesho.com/rosy-light-green-floral-beads-bag/p/g7g7hg',
    supplierCatalogId: 'g7g7hg',
    supplierPid: '979972324',
    supplierName: 'Handicrafts R Rosy (via Meesho)',
    manufacturerInfo: 'Handicrafts, June Moon House, Adar Para, Ashoke Nagar, Jalpaiguri 735101, India',
    sourcePricePaise: 68200,
    dearHillsPricePaise: 73200,
    shortDescription:
      'Pastel light green and white hand-beaded floral handbag with single arched handle and secure zip closure for festive and cocktail styling.',
    description: `Product Overview
Woven from pastel light green and white beads in a sculpted floral pattern, this handmade purse offers an airy, refined look for daytime receptions, mehendi functions, and parties.

Specifications & Care
- Net Quantity: 1 Beaded Handbag | Weight: 250 g
- Dimensions: 12 × 2 × 11 in (L × W × H)
- Compartments: 1 | Closure: Zip | Handles: One
- Wipe gently with a soft dry cloth.

${AFFILIATED_FOOTER}`,
    unit: 'piece',
    weightG: 250,
    dimensions: '12 × 2 × 11 in',
    materials: 'Light green & white craft beads, fabric lining, zipper',
    careInstructions: 'Wipe with a soft dry cloth; avoid sharp snags.',
    attributes: {
      Material: 'Hand-Woven Beads & Fabric',
      Colour: 'Light Green & White',
      Pattern: 'Floral Beaded',
      Closure: 'Zip',
      Handles: 'One',
      Occasion: 'Party & Festive',
      'Country of Origin': 'India',
    },
    stock: 10,
    galleryImages: makeGallery(
      'rosy-light-green-floral-beaded-bag',
      4,
      'Light green and white handmade floral beaded purse with arched handle',
    ),
    seoTitle: 'Light Green Floral Handmade Beaded Bag (₹732) | Dear Hills',
    seoMetaDescription:
      'Shop this pastel light green & white handmade floral beaded party handbag with zip closure at ₹732 (COD eligible) on Dear Hills India.',
    primaryKeyword: 'light green floral beaded bag',
  },
  {
    sku: 'DH-HMD-PCB-45',
    name: 'Pink Floral Crystal & Pearl Beaded Party Handbag with Zip',
    slug: 'pink-floral-crystal-pearl-beaded-party-handbag',
    sourceUrl:
      'https://www.meesho.com/pink-floral-crystals-beaded-pearl-handbag-for-women-party-wedding-purse/p/foiwk1',
    supplierCatalogId: 'foiwk1',
    supplierPid: '948185425',
    supplierName: 'SUVOPRIYA CREATIONS (via Meesho)',
    manufacturerInfo: 'Suvopriya Creations, Biki Hakola, Panchla, Howrah, West Bengal 711322, India',
    sourcePricePaise: 66800,
    dearHillsPricePaise: 71800,
    shortDescription:
      'Handmade pink floral crystal and pearl beaded wedding & party handbag with soft foam-padded lining, zip closure, and decorative front lock.',
    description: `Product Overview
Built with lustrous pink acrylic crystals and pearl beadwork over a structured foam-padded interior, this festive purse keeps phone, wallet, and makeup safe behind a zip closure and front accent clasp.

Specifications & Care
- Net Quantity: 1 Handmade Bag | Weight: 300 g
- Dimensions: 10 × 4 × 11 in (L × W × H Including Handle)
- Compartments: 1 | Closure: Zip | Handles: Two
- Wipe beadwork softly with a dry microfiber cloth.

${AFFILIATED_FOOTER}`,
    unit: 'piece',
    weightG: 300,
    dimensions: '10 × 4 × 11 in',
    materials: 'Acrylic crystal & pearl beads, soft foam-padded inner lining, zip',
    careInstructions: 'Wipe gently with a dry cloth; store upright.',
    attributes: {
      Material: 'Acrylic Crystal & Pearl Beads',
      Colour: 'Pink Multicolor',
      Pattern: 'Embellished Floral',
      Closure: 'Zip & Front Lock',
      Handles: 'Two',
      Occasion: 'Wedding, Party & Festive',
      'Country of Origin': 'India',
    },
    stock: 10,
    galleryImages: makeGallery(
      'pink-floral-crystal-pearl-handbag',
      4,
      'Pink floral crystal and pearl beaded party handbag with twin handles and tassel',
    ),
    seoTitle: 'Pink Floral Crystal & Pearl Beaded Bag (₹718) | Dear Hills',
    seoMetaDescription:
      'Shop this handmade pink floral crystal & pearl beaded wedding purse with foam-padded interior & zip at ₹718 on Dear Hills.',
    primaryKeyword: 'pink floral crystal pearl handbag',
  },
  {
    sku: 'DH-HMD-PPB-46',
    name: 'Pink Pearl Beaded Floral Top-Handle Handbag with Soft Foam Padding',
    slug: 'pink-pearl-beaded-floral-top-handle-purse-foam-padded',
    sourceUrl:
      'https://www.meesho.com/pink-pearl-beaded-floral-handbag-for-women-party-wear-top-handle-purse-handmade-bag-with-inner-soft-foam-padding/p/g0d7it',
    supplierCatalogId: 'g0d7it',
    supplierPid: '968075093',
    supplierName: 'SUVOPRIYA CREATIONS (via Meesho)',
    manufacturerInfo: 'Suvopriya Creations, Biki Hakola, Panchla, Howrah, West Bengal 711322, India',
    sourcePricePaise: 66600,
    dearHillsPricePaise: 71600,
    shortDescription:
      'Structured pink pearl-beaded floral top-handle purse featuring 2 inner compartments, soft foam padding to hold shape, and secure zip closure.',
    description: `Product Overview
Crafted for weddings and festive occasions, this pink pearl-beaded floral handbag pairs structured soft inner foam padding with two organized inner compartments and dual top handles.

Specifications & Care
- Net Quantity: 1 Beaded Handbag | Weight: 300 g
- Dimensions: 25 × 10 × 25 cm (Handle Height: 10 cm)
- Compartments: 2 | Closure: Zip | Handles: Two
- Dust lightly and store in a dry cover.

${AFFILIATED_FOOTER}`,
    unit: 'piece',
    weightG: 300,
    dimensions: '25 × 10 × 25 cm (Handle 10 cm)',
    materials: 'Acrylic pearl beads, foam-padded fabric lining, zipper',
    careInstructions: 'Wipe with a soft dry cloth; keep away from perfume spray.',
    attributes: {
      Material: 'Acrylic Pearl Beads',
      Colour: 'Pink',
      Pattern: 'Floral Embellished',
      Compartments: '2',
      Closure: 'Zip',
      Occasion: 'Party & Bridal',
      'Country of Origin': 'India',
    },
    stock: 10,
    galleryImages: makeGallery(
      'pink-pearl-beaded-top-handle-purse',
      4,
      'Pink pearl beaded floral top-handle party handbag with foam padded lining',
    ),
    seoTitle: 'Pink Pearl Beaded Top-Handle Purse (₹716) | Dear Hills',
    seoMetaDescription:
      'Carry timeless pearl beadwork with this 2-compartment pink floral top-handle party purse at ₹716 (COD available) on Dear Hills.',
    primaryKeyword: 'pink pearl beaded top handle purse',
  },
  {
    sku: 'DH-HMD-PTB-47',
    name: 'Handmade Pink Tulip Bouquet with Happy Birthday Topper',
    slug: 'handmade-pink-tulip-bouquet-happy-birthday-topper',
    sourceUrl:
      'https://www.meesho.com/handmade-beautiful-bouquet/p/je48b5',
    supplierCatalogId: 'je48b5',
    supplierPid: '1172569361',
    supplierName: 'Noshin Qazi (via Meesho)',
    manufacturerInfo: 'Noshin Qazi, Green Park, Indore 452001, India',
    sourcePricePaise: 50000,
    dearHillsPricePaise: 55000,
    shortDescription:
      'Handmade pastel pink pipe-cleaner tulip bouquet wrapped in pink and cream gift paper with a gold-tone acrylic Happy Birthday cake topper.',
    description: `Product Overview
Meticulously twisted from plush pastel-pink chenille stems with vibrant green leaves, this everlasting bouquet arrives wrapped in layered pink and cream paper with a gold-toned "Happy Birthday" acrylic topper—ready to gift right out of the box.

Specifications & Care
- Net Quantity: 1 Gift Bouquet | Weight: 250 g
- Keep dry and dust lightly with a cool hairdryer or soft brush.

${AFFILIATED_FOOTER}`,
    unit: 'piece',
    weightG: 250,
    dimensions: 'Approx. 25 × 16 × 10 cm Wrapped Bouquet',
    materials: 'Chenille/cotton floral stems, decorative wrap paper, acrylic topper',
    careInstructions: 'Keep dry; avoid crushing wrapped paper sleeve.',
    attributes: {
      Material: 'Chenille Cotton Stems',
      Colour: 'Pastel Pink & Cream Wrap',
      'Net Quantity': '1 Bouquet',
      Occasion: 'Birthday Gift, Celebration',
      'Country of Origin': 'India',
    },
    stock: 10,
    galleryImages: makeGallery(
      'pink-pipe-cleaner-tulip-birthday-bouquet',
      4,
      'Handmade pastel pink tulip bouquet wrapped in cream paper with Happy Birthday topper',
    ),
    seoTitle: 'Handmade Pink Tulip Birthday Bouquet (₹550) | Dear Hills',
    seoMetaDescription:
      'Surprise them on birthdays with this handmade pastel pink tulip bouquet wrapped in cream paper & gold topper at ₹550 on Dear Hills.',
    primaryKeyword: 'handmade pink tulip birthday bouquet',
  },
  {
    sku: 'DH-HMD-BCB-48',
    name: 'Handmade Blue Cotton Crochet Flower Bouquet for Gifting & Decor',
    slug: 'handmade-blue-cotton-crochet-flower-bouquet-decor',
    sourceUrl:
      'https://www.meesho.com/artificial-crochet-flower-bouquetartificial-flowers-bunchcrochet-flowers-bouquetcrochet-flowersflowers-bouquet-gift-for-girls-home-decor-blue/p/e1u1bk',
    supplierCatalogId: 'e1u1bk',
    supplierPid: '849607472',
    supplierName: 'SHOPPY SALES (via Meesho)',
    manufacturerInfo: 'Shoppy Sales, Surat, Gujarat 394105, India',
    sourcePricePaise: 19100,
    dearHillsPricePaise: 24100,
    shortDescription:
      'Hand-crocheted blue cotton yarn flower bouquet that stays vibrant forever—allergy-free floral decor for bedside vases, study desks, and gifting.',
    description: `Product Overview
Crocheted from soft, durable blue cotton yarn, this zero-wilt flower bunch adds calm botanical colour to bedroom tables, office desks, and gift hampers without needing water or sunlight.

Specifications & Care
- Net Quantity: 1 Crochet Flower Bouquet | Weight: 200 g
- Dimensions: 25 × 6.5 × 6.5 cm (L × B × H)
- Dust lightly; keep dry.

${AFFILIATED_FOOTER}`,
    unit: 'piece',
    weightG: 200,
    dimensions: '25 × 6.5 × 6.5 cm',
    materials: 'Hand-crocheted cotton thread, wired stems',
    careInstructions: 'Keep dry; dust gently with a dry brush.',
    attributes: {
      Material: 'Cotton Crochet Thread',
      Colour: 'Blue',
      Type: 'Artificial Handmade Bouquet',
      'Net Quantity': '1',
      Occasion: 'Birthday, Desk Decor, Home Gifting',
      'Country of Origin': 'India',
    },
    stock: 10,
    galleryImages: makeGallery(
      'blue-crochet-flower-bouquet',
      4,
      'Handmade blue cotton crochet flower bouquet for home decor and gifting',
    ),
    seoTitle: 'Handmade Blue Crochet Flower Bouquet (₹241) | Dear Hills',
    seoMetaDescription:
      'Shop this everlasting handmade blue cotton crochet flower bouquet for home decor & thoughtful gifting at ₹241 on Dear Hills India.',
    primaryKeyword: 'blue crochet flower bouquet',
  },
  {
    sku: 'DH-HMD-PFP-49',
    name: 'Pink Handmade Knitted Crochet Flower Pot for Desk & Home Decor',
    slug: 'pink-handmade-knitted-crochet-flower-pot-desk-decor',
    sourceUrl:
      'https://www.meesho.com/crochet-flower-bouquet-gift-with-pot-cute-handmade-knitted-flowers-for-home-office-decor/p/i5ls62',
    supplierCatalogId: 'i5ls62',
    supplierPid: '1097805530',
    supplierName: 'ZIVORA FLEX (via Meesho)',
    manufacturerInfo: 'Zivora Flex, Surat 394105, Gujarat, India',
    sourcePricePaise: 9500,
    dearHillsPricePaise: 14500,
    shortDescription:
      'Cute pocket-sized handmade pink knitted crochet flowers tucked into a matching miniature pot for office desks, bookshelves, and return gifts.',
    description: `Product Overview
Compact and cheerful at 6 × 6 × 6 cm, this miniature potted crochet flower arrangement brightens study desks, work-from-home setups, and bedside shelves with zero maintenance.

Specifications & Care
- Net Quantity: 1 Potted Crochet Arrangement | Net Weight: 40 g
- Dimensions: 6 × 6 × 6 cm
- Keep dry and dust lightly.

${AFFILIATED_FOOTER}`,
    unit: 'piece',
    weightG: 40,
    dimensions: '6 × 6 × 6 cm',
    materials: 'Knitted polyester crochet yarn, mini yarn pot',
    careInstructions: 'Keep dry; wipe gently with a dry cloth.',
    attributes: {
      Material: 'Knitted Crochet Yarn',
      Colour: 'Pink',
      Type: 'Potted Crochet Flowers',
      'Net Quantity': '1',
      Occasion: 'Office Desk Decor, Return Gift',
      'Country of Origin': 'India',
    },
    stock: 10,
    galleryImages: makeGallery(
      'pink-crochet-flower-bouquet-pot',
      4,
      'Miniature pink handmade knitted crochet flower bouquet in pot for desk decor',
    ),
    seoTitle: 'Mini Pink Crochet Flower Pot Decor (₹145) | Dear Hills',
    seoMetaDescription:
      'Brighten desks & shelves with this cute mini pink handmade knitted crochet flower pot at ₹145 on Dear Hills with ₹19 pan-India shipping.',
    primaryKeyword: 'mini crochet flower pot decor',
  },
  {
    sku: 'DH-HMD-PSS-50',
    name: 'Pink Crochet Crossbody Sling Bag with Yellow Sunflower Appliqué',
    slug: 'pink-crochet-sling-bag-yellow-sunflower-applique',
    sourceUrl:
      'https://www.meesho.com/womens-pink-crochet-sling-bag-with-beautiful-yellow-sunflower-design/p/jqideh',
    supplierCatalogId: 'jqideh',
    supplierPid: '1193384537',
    supplierName: 'Selak Collection (via Meesho)',
    manufacturerInfo: 'Selak Collection, 2/47 Padasalai Street, Poonchery, Mamallapuram, Chengalpattu 603104, India',
    sourcePricePaise: 23800,
    dearHillsPricePaise: 28800,
    shortDescription:
      'Casual pink woven crochet-style sling bag featuring a bright yellow sunflower appliqué, zip closure, and braided shoulder strap for daily outings.',
    description: `Product Overview
Crafted in a textured pink woven jute-crochet finish with a cheerful yellow sunflower & green leaf appliqué on the flap, this compact crossbody bag includes a zip compartment and braided strap for college, markets, and casual outings.

Specifications & Care
- Net Quantity: 1 Sling Bag | Weight: 200 g
- Dimensions: 8 × 5 in Bag Body (22 in Total Strap Drop)
- Compartments: 1 | Closure: Zip | Strap: Braided Crossbody
- Spot clean only; avoid machine washing.

${AFFILIATED_FOOTER}`,
    unit: 'piece',
    weightG: 200,
    dimensions: '8 × 5 in (22 in Drop with Strap)',
    materials: 'Woven jute/fabric yarn, zip hardware',
    careInstructions: 'Spot clean gently with mild soap; dry in shade.',
    attributes: {
      Material: 'Jute & Fabric Yarn',
      Colour: 'Pink & Yellow Sunflower',
      Pattern: 'Floral Appliqué',
      Closure: 'Zip',
      Occasion: 'Casual, College, Travel',
      'Country of Origin': 'India',
    },
    stock: 10,
    galleryImages: makeGallery(
      'pink-crochet-sunflower-sling-bag',
      3,
      'Pink woven crochet sling bag with yellow sunflower applique and braided strap',
    ),
    seoTitle: 'Pink Crochet Sunflower Sling Bag (₹288) | Dear Hills',
    seoMetaDescription:
      'Carry playful handmade flair with this pink crochet-style sling bag featuring a yellow sunflower appliqué & zip at ₹288 on Dear Hills.',
    primaryKeyword: 'pink crochet sunflower sling bag',
  },
  {
    sku: 'DH-HMD-WFT-51',
    name: 'Handmade Woolen Flower & Heart Decorative Door Toran',
    slug: 'handmade-woolen-flower-heart-decorative-toran',
    sourceUrl:
      'https://www.meesho.com/handmade-woolen-flower-heart-decorative-toran/p/j6b1q9',
    supplierCatalogId: 'j6b1q9',
    supplierPid: '1159450497',
    supplierName: 'Vivaan Singh (via Meesho)',
    manufacturerInfo: 'Vivaan Singh, H-146 Gali No 3 Vaishali Extension, Dashrathpuri, New Delhi 110045, India',
    sourcePricePaise: 30100,
    dearHillsPricePaise: 35100,
    shortDescription:
      'Traditional handmade decorative woolen door toran adorned with colourful knitted flowers, heart motifs, pom-poms, pearl beads, and tassels.',
    description: `Product Overview
Crafted to welcome guests with festive warmth, this handmade woolen hanging toran blends bright knitted flowers, heart cutouts, soft pom-poms, pearl beads, and tassels—ideal for main doorways, pooja rooms, Diwali, and housewarming gifts.

Specifications & Care
- Net Quantity: 1 Decorative Toran | Weight: 150 g
- Dimensions: 3.5 × 12.5 in (Hanging Drop)
- Keep dry; dust gently with a soft brush before storing.

${AFFILIATED_FOOTER}`,
    unit: 'piece',
    weightG: 150,
    dimensions: '3.5 × 12.5 in',
    materials: 'Hand-knitted woolen yarn, pearl beads, pom-poms',
    careInstructions: 'Keep dry; store flat in a clean bag after festivals.',
    attributes: {
      Material: 'Woolen Handicraft',
      Colour: 'Blue & Multicolor Accents',
      Type: 'Door Toran / Bandarwar',
      Occasion: 'Diwali, Pooja, Housewarming, Festive Decor',
      'Country of Origin': 'India',
    },
    stock: 10,
    galleryImages: makeGallery(
      'handmade-woolen-flower-heart-toran',
      1,
      'Handmade woolen flower and heart decorative door toran with pearl beads and pom-poms',
    ),
    seoTitle: 'Handmade Woolen Flower & Heart Toran (₹351) | Dear Hills',
    seoMetaDescription:
      'Decorate doorways & pooja spaces with this handmade woolen flower & heart toran with pearl beads & pom-poms at ₹351 on Dear Hills.',
    primaryKeyword: 'handmade woolen flower heart toran',
  },
];

export function seedMeesho19HandmadeCollection(
  db: Db,
  options: { sellerId?: string; syncExisting?: boolean } = {},
) {
  return seedMeeshoSpecsCollection(db, MEESHO_19_SPECS, 'meesho_19_handmade_seed', options);
}

function pathEquals(a: string, b: string): boolean {
  return a.replace(/\\/g, '/').toLowerCase() === b.replace(/\\/g, '/').toLowerCase();
}

const isEntrypoint = process.argv[1] && pathEquals(fileURLToPath(import.meta.url), process.argv[1]);

if (isEntrypoint) {
  const db = openDatabase(env.databasePath);
  const syncExisting = process.argv.includes('--sync-existing');
  const result = seedMeesho19HandmadeCollection(db, { syncExisting });
  console.log(JSON.stringify(result, null, 2));
  process.exit(0);
}
