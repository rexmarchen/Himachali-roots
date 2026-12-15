/**
 * Seed 12 curated Meesho-sourced handmade crochet soft toys, bunnies, positive penguins,
 * chick plushie, teddy keychain, and bow-tie crochet teddy bears into Dear Hills.
 *
 * Pricing: Verified Meesho selling price + ₹50 markup (5000 paise) = Dear Hills price
 * Delivery: ₹19 Pan-India Own Delivery (OWN_DELIVERY_FEE_PAISE = 1900)
 * COD: Enabled platform-wide on orders > ₹400 (₹9 COD fee)
 * Origin & Compliance: Affiliated Indian craft partners (origin_verified = 0, gi_tagged = 0, region = 'India')
 *
 * Run locally/in container: node dist-server/server/scripts/seedMeesho12PlushiesCollection.js [--sync-existing]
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

export const MEESHO_12_PLUSHIES_SPECS: Meesho20Spec[] = [
  {
    sku: 'DH-HMD-CLB-52',
    name: 'Handmade Crochet Cream & Brown Lamb Baby Soft Toy (17 cm)',
    slug: 'handmade-crochet-cream-brown-lamb-soft-toy-17cm',
    sourceUrl:
      'https://www.meesho.com/handmade-crochet-soft-toy-baby-nursery-decor-kids-gift-safe-newborn-baby-toy-8-inch/p/jbfm1z',
    supplierCatalogId: 'jbfm1z',
    supplierPid: '1168061543',
    supplierName: 'WOOLIEINDIA (via Meesho)',
    manufacturerInfo: 'Tillottama Pattanayak, Siliguri, West Bengal 735135, India',
    sourcePricePaise: 37600,
    dearHillsPricePaise: 42600,
    shortDescription:
      'Bobble-stitch cream and cocoa-brown handmade crochet lamb plush toy stuffed with synthetic cotton for nursery shelves, kids gifting, and cuddle play.',
    description: `Product Overview
Hand-crocheted in soft cream bobble stitches with a warm cocoa-brown face, ears, arms, and feet, this gentle lamb soft toy brings cozy handmade charm to nursery cribs, toddler rooms, and baby shower gift baskets.

Design & Specifications
- Net Quantity: 1 Stuffed Crochet Toy | Weight: 40 g
- Dimensions: 17 × 9 × 6 cm (L × B × H)
- Material: Soft wool yarn with synthetic cotton fibre filling
- Referenced Toy Standard: IS 9873 (check IS mark details on item/packaging upon delivery)
- Recommended Age: 0–2 Years | Colour: Cream & Brown

Care & Handling
Spot clean lightly with cool water and mild soap; squeeze dry gently in a towel and air dry in shade.

${AFFILIATED_FOOTER}`,
    unit: 'piece',
    weightG: 40,
    dimensions: '17 × 9 × 6 cm',
    materials: 'Wool crochet yarn, synthetic cotton fibre stuffing',
    careInstructions: 'Spot clean cold gently; air dry flat away from direct heat.',
    attributes: {
      Material: 'Wool & Synthetic Cotton Filling',
      Colour: 'Cream & Brown',
      'Recommended Age': '0–2 Years',
      'Net Quantity': '1',
      Occasion: 'Baby Shower, Nursery Decor, Kids Gift',
      'Country of Origin': 'India',
    },
    stock: 10,
    galleryImages: makeGallery(
      'crochet-newborn-animal-toy-8in',
      4,
      'Handmade crochet cream and cocoa brown lamb soft toy for baby nursery decor and gifting',
    ),
    seoTitle: 'Crochet Cream & Brown Lamb Plush Toy (₹426) | Dear Hills',
    seoMetaDescription:
      'Crochet cream & brown lamb plush toy (17×9×6 cm, wool & cotton fill) for baby nurseries and gifting — ₹426 on Dear Hills. COD available over ₹400.',
    primaryKeyword: 'lamb plush toy',
  },
  {
    sku: 'DH-HMD-WBN-53',
    name: 'Handmade White Crochet Bunny Amigurumi Soft Toy (13 cm)',
    slug: 'handmade-white-crochet-bunny-amigurumi-soft-toy-13cm',
    sourceUrl:
      'https://www.meesho.com/handmade-crochet-bunny-soft-toy-white-amigurumi-plushie-for-kids-adults-100-baby-soft-acrylic-yarn-baby-safe-eco-friendly-handmade-gift-for-newborns-birthdays-nursery-decor-13-cm/p/fub9v3',
    supplierCatalogId: 'fub9v3',
    supplierPid: '957907119',
    supplierName: 'MynaMo (via Meesho)',
    manufacturerInfo: 'MynaMo, Technopolis, 11th Floor, Salt Lake, Sector V, Kolkata 700091, India',
    sourcePricePaise: 31100,
    dearHillsPricePaise: 36100,
    shortDescription:
      'Compact 13 cm creamy-white handmade crochet bunny plushie crafted in baby-soft acrylic yarn with a stitched pink nose—sweet keepsake for nurseries and birthdays.',
    description: `Product Overview
Hand-crocheted in neat rows of creamy-white acrylic yarn, this pocket-sized 13 cm amigurumi bunny pairs long upright ears and stitched eyes with a delicate pink nose—ideal for newborn hampers, birthday keepsakes, and nursery shelves.

Design & Specifications
- Brand: MynaMo | Net Quantity: 1 Crochet Bunny
- Dimensions: 8 × 5 × 13 cm (L × B × H) | Weight: 30 g
- Colour: Cream White with Pink Nose Detail
- Recommended Age: 0–2 Years | Gender: Unisex

Care & Handling
Brush surface lint gently with a dry cloth or spot clean cold; avoid machine tumbling.

${AFFILIATED_FOOTER}`,
    unit: 'piece',
    weightG: 30,
    dimensions: '8 × 5 × 13 cm',
    materials: 'Baby-soft acrylic crochet yarn, plush fibre fill',
    careInstructions: 'Spot clean gently in cold water; reshape ears and dry flat.',
    attributes: {
      Material: 'Baby-Soft Acrylic Yarn',
      Brand: 'MynaMo',
      Colour: 'Cream White',
      Character: 'Bunny Rabbit',
      'Net Quantity': '1',
      Occasion: 'Birthday Gift, Baby Hamper, Nursery Decor',
      'Country of Origin': 'India',
    },
    stock: 10,
    galleryImages: makeGallery(
      'crochet-white-bunny-amigurumi-13cm',
      4,
      'White handmade crochet bunny amigurumi soft toy 13 cm with pink stitched nose',
    ),
    seoTitle: 'White Crochet Bunny Amigurumi 13cm (₹361) | Dear Hills',
    seoMetaDescription:
      'White crochet bunny amigurumi plush (8×5×13 cm, soft acrylic yarn) with pink stitched nose — ₹361 on Dear Hills. Ready for birthdays & nursery shelves.',
    primaryKeyword: 'white crochet bunny amigurumi',
  },
  {
    sku: 'DH-HMD-PBN-54',
    name: 'Handmade White & Pink Crochet Bunny with Mini Bag (15 cm)',
    slug: 'handmade-white-pink-crochet-bunny-with-bag-15cm',
    sourceUrl:
      'https://www.meesho.com/handmade-crochet-bunny-with-bag-white-and-pink-15-cm/p/aa2yhs',
    supplierCatalogId: 'aa2yhs',
    supplierPid: '621595936',
    supplierName: 'MynaMo (via Meesho)',
    manufacturerInfo: 'Mynamo Toys, Technopolis, BP Block, Sector V, Bidhannagar, Kolkata, WB 700091, India',
    sourcePricePaise: 45400,
    dearHillsPricePaise: 50400,
    shortDescription:
      'Adorable 15 cm white handmade crochet rabbit finished with one pink inner ear, stitched pink nose, and a matching pink miniature crochet sling bag.',
    description: `Product Overview
Crafted from tight, durable crochet stitches in soft cream-white yarn, this playful 15 cm bunny stands out with a contrasting rose-pink ear accent and its own miniature pink crochet crossbody pouch slung neatly across the shoulder.

Design & Specifications
- Brand: MynaMo | Character: Bunny Rabbit with Mini Pink Bag
- Box / Listing Dimensions: Approx. 14 × 7 × 5 cm (15 cm height) | Weight: 20 g
- Included Components: 1 Crochet Bunny in presentation box
- Recommended Age: 2–4 Years | Colour: White & Pink

Care & Handling
Dust softly with a clean microfiber cloth; spot clean damp spots gently without soaking.

${AFFILIATED_FOOTER}`,
    unit: 'piece',
    weightG: 20,
    dimensions: '14 × 7 × 5 cm (Approx. 15 cm Height)',
    materials: 'Soft cotton-acrylic crochet yarn, fibre filling',
    careInstructions: 'Spot clean lightly; keep away from moisture.',
    attributes: {
      Material: 'Soft Crochet Yarn',
      Brand: 'MynaMo',
      Colour: 'White & Pink',
      Character: 'Bunny Rabbit',
      'Net Quantity': '1',
      Occasion: 'Birthdays, Return Gift, Shelf Decor',
      'Country of Origin': 'India',
    },
    stock: 10,
    galleryImages: makeGallery(
      'crochet-white-pink-bunny-bag-15cm',
      4,
      'White and pink handmade crochet bunny plush carrying a mini pink crochet bag',
    ),
    seoTitle: 'White & Pink Crochet Bunny with Bag (₹504) | Dear Hills',
    seoMetaDescription:
      'White & pink handmade crochet bunny plush (15 cm) carrying a miniature pink sling bag — ₹504 on Dear Hills. Ships across India with COD over ₹400.',
    primaryKeyword: 'white & pink crochet bunny',
  },
  {
    sku: 'DH-HMD-BPG-55',
    name: 'Handmade Blue Positive Penguin Crochet Desk Toy with Card',
    slug: 'handmade-blue-positive-penguin-crochet-desk-toy',
    sourceUrl:
      'https://www.meesho.com/handmade-crochet-penguin-toys-desk-decor-with-positive-message-card-cute-motivational-crochet-toys-a-gift-for-the-office-home-or-baby-nursery-blue/p/j1pdut',
    supplierCatalogId: 'j1pdut',
    supplierPid: '1151721317',
    supplierName: 'SHOPPINSAFARI (via Meesho)',
    manufacturerInfo: 'Trendz India Enterprises, Godown No 3 & 4, Vill Singhpura, Zirakpur, Punjab 140603, India',
    sourcePricePaise: 27100,
    dearHillsPricePaise: 32100,
    shortDescription:
      'Sky-blue and white hand-crocheted Positive Penguin pocket mascot (6.5 cm) holding an uplifting desk-side card—bright companion for study tables and office desks.',
    description: `Product Overview
Built to brighten study tables, laptop corners, and work-from-home setups, this chunky sky-blue and white crocheted penguin grips an encouraging card reading "Positive penguin: I may be a tiny penguin, but I believe in you. Go do your thing!".

Design & Specifications
- Net Quantity: 1 Crochet Penguin Figure with Card
- Dimensions: Approx. 6.5 cm compact desk footprint | Weight: 200 g pack weight
- Colour: Sky Blue, Cream White & Orange Beak
- Occasion: Exam cheer-up, colleague gift, Secret Santa, bedside decor

Care & Handling
Keep card away from liquids; dust yarn surface lightly with a soft dry brush.

${AFFILIATED_FOOTER}`,
    unit: 'piece',
    weightG: 200,
    dimensions: 'Approx. 6.5 cm Compact Desk Size',
    materials: 'Crochet wool yarn, safety bead eyes, printed card',
    careInstructions: 'Dust gently with dry cloth; keep message card dry.',
    attributes: {
      Material: 'Crochet Yarn & Card',
      Colour: 'Sky Blue & White',
      Character: 'Positive Penguin',
      'Net Quantity': '1',
      Occasion: 'Office Desk Decor, Exam Gift, Encouragement',
      'Country of Origin': 'India',
    },
    stock: 10,
    galleryImages: makeGallery(
      'crochet-blue-penguin-positive-desk-toy',
      4,
      'Sky blue and white handmade positive penguin crochet desk toy holding motivational message card',
    ),
    seoTitle: 'Blue Positive Penguin Crochet Desk Toy (₹321) | Dear Hills',
    seoMetaDescription:
      'Blue positive penguin crochet desk toy holding a cheerful message card (6.5 cm) — ₹321 on Dear Hills. Pocket-sized study & office gift across India.',
    primaryKeyword: 'blue positive penguin crochet',
  },
  {
    sku: 'DH-HMD-GPG-56',
    name: 'Zupeya Grey Positive Penguin Crochet Plush with Message Card',
    slug: 'grey-positive-penguin-crochet-plush-message-card',
    sourceUrl:
      'https://www.meesho.com/zupeya-cute-positive-penguin-crochet-soft-toy-with-motivational-message-card-handmade-desk-decor-gift-for-kids-adults-greypack-of-1/p/fejh2f',
    supplierCatalogId: 'fejh2f',
    supplierPid: '931415847',
    supplierName: 'HARISHREE ENTERPRISE99 (via Meesho)',
    manufacturerInfo: 'Harishree Enterprise, Surat, Gujarat 395004, India',
    sourcePricePaise: 22400,
    dearHillsPricePaise: 27400,
    shortDescription:
      'Soft warm-grey and white crocheted Positive Penguin toy (8 × 7 × 12 cm) holding a motivational card—compact desktop buddy for friends, students, and coworkers.',
    description: `Product Overview
Crochet-stitched in warm stone grey and cream white with glossy black eyes and a golden stitched beak, this pocket-friendly Positive Penguin arrives ready with its encouraging card to tuck next to monitors, bookshelves, or bedside lamps.

Design & Specifications
- Net Quantity: 1 Crochet Penguin Plush with Message Card | Weight: 50 g
- Dimensions: Approx. 8 × 7 × 12 cm
- Colour: Warm Grey & White
- Ideal For: Study desks, exam wishes, thank-you favours, Secret Santa

Care & Handling
Keep dry and dust lightly; wipe eyes softly with a dry tissue.

${AFFILIATED_FOOTER}`,
    unit: 'piece',
    weightG: 50,
    dimensions: '8 × 7 × 12 cm',
    materials: 'Soft wool-blend crochet yarn, printed card',
    careInstructions: 'Keep dry; dust lightly with a soft brush.',
    attributes: {
      Material: 'Wool-Blend Crochet Yarn',
      Colour: 'Grey & White',
      Character: 'Positive Penguin',
      'Net Quantity': '1',
      Occasion: 'Desk Decor, Friend Gift, Secret Santa',
      'Country of Origin': 'India',
    },
    stock: 10,
    galleryImages: makeGallery(
      'crochet-grey-penguin-positive-toy',
      4,
      'Grey and white handmade positive penguin crochet soft toy holding motivational card',
    ),
    seoTitle: 'Grey Positive Penguin Crochet Plush (₹274) | Dear Hills',
    seoMetaDescription:
      'Grey & white positive penguin crochet toy (8×7×12 cm, 50 g) with encouraging card — ₹274 on Dear Hills for study tables, friends & ₹19 shipping.',
    primaryKeyword: 'grey positive penguin crochet plush',
  },
  {
    sku: 'DH-HMD-PCK-57',
    name: 'Handmade Pink Crochet Chick Plush Toy with Purple Flower (8 cm)',
    slug: 'handmade-pink-crochet-chick-flower-plush-8cm',
    sourceUrl:
      'https://www.meesho.com/handmade-pink-crochet-chick-soft-toy-with-flower-cute-amigurumi-wool-plush-for-kids-gift-desk-decor/p/fj9vy7',
    supplierCatalogId: 'fj9vy7',
    supplierPid: '939366655',
    supplierName: 'OUT OF THE KNOTS (via Meesho)',
    manufacturerInfo: 'Out of the Knots, 331 Himmat Nagar, Jaipur, Rajasthan 302017, India',
    sourcePricePaise: 25500,
    dearHillsPricePaise: 30500,
    shortDescription:
      'Pastel pink wool crochet chick amigurumi plushie (8 × 8 × 8 cm) complete with rosy stitched cheeks, purple hair bow, and a tiny purple flower stem.',
    description: `Product Overview
Round, soft, and cheerful on bookshelves or bedside stands, this handmade pastel-pink crochet chick features stitched rosy cheeks, sunny orange feet and beak, a plum-purple bow, and a miniature crocheted purple flower held in one wing.

Design & Specifications
- Net Quantity: 1 Crochet Chick Plush | Weight: 50 g
- Dimensions: Approx. 8 × 8 × 8 cm (Cube Footprint)
- Colour: Pastel Pink & Purple Accent
- Material: Premium wool crochet yarn with plush stuffing

Care & Handling
Keep out of damp water; reshape the wired flower stem lightly by hand if bent in transit.

${AFFILIATED_FOOTER}`,
    unit: 'piece',
    weightG: 50,
    dimensions: '8 × 8 × 8 cm',
    materials: 'Wool crochet yarn, soft stuffing, wired floral accent',
    careInstructions: 'Keep dry; brush dust lightly with a soft dry brush.',
    attributes: {
      Material: 'Wool Crochet Yarn',
      Colour: 'Pastel Pink & Purple',
      Character: 'Crochet Chick',
      'Net Quantity': '1',
      Occasion: 'Desk Decor, Kids Room, Birthday Gift',
      'Country of Origin': 'India',
    },
    stock: 10,
    galleryImages: makeGallery(
      'crochet-pink-chick-flower-plush',
      4,
      'Pastel pink handmade crochet chick amigurumi soft toy holding a purple flower stem',
    ),
    seoTitle: 'Pink Crochet Chick Plush with Flower (₹305) | Dear Hills',
    seoMetaDescription:
      'Pastel pink wool crochet chick plush (8×8×8 cm, 50 g) with purple bow & flower stem — ₹305 on Dear Hills for desk styling & birthday gifting.',
    primaryKeyword: 'pink crochet chick plush',
  },
  {
    sku: 'DH-HMD-TBK-58',
    name: 'Cute Fluffy Brown Teddy Bear Keychain & Bag Charm',
    slug: 'cute-fluffy-brown-teddy-bear-keychain-bag-charm',
    sourceUrl: 'https://www.meesho.com/cute-handmade-teddy-keychain/p/jrrdsd',
    supplierCatalogId: 'jrrdsd',
    supplierPid: '1195484557',
    supplierName: 'Deepa craftt (via Meesho)',
    manufacturerInfo: 'Bloomie.by.laxmi, Borivali East, Mumbai 400066, India',
    sourcePricePaise: 15100,
    dearHillsPricePaise: 20100,
    shortDescription:
      'Pocket-light 20 g brown and cream fluffy handmade chenille teddy bear keychain on a sturdy silver link chain—clips cleanly to backpacks, slings, and keys.',
    description: `Product Overview
Built in cozy cocoa-brown and cream chenille yarn texture with pearl-finish bead eyes and stitched nose, this compact handmade bear charm hangs from a solid silver jump chain and split ring to dress up tote bags, backpacks, or scooter keys.

Design & Specifications
- Brand: BLOOMING LOOPS | Net Quantity: 1 Keychain
- Net Weight: 20 g | Colour: Chocolate Brown & Cream
- Fittings: Silver-tone link chain & split keyring
- Popular For: School bags, purse zipper pulls, return gifts

Care & Handling
Keep dry and clean metal ring with a dry cloth; do not soak in detergent.

${AFFILIATED_FOOTER}`,
    unit: 'piece',
    weightG: 20,
    dimensions: 'Compact Bear Charm (~7 cm Drop)',
    materials: 'Fluffy chenille wire yarn, pearl-style bead eyes, metal keyring',
    careInstructions: 'Keep dry; wipe silver ring gently with dry cloth.',
    attributes: {
      Material: 'Fluffy Chenille Craft Yarn & Metal Ring',
      Brand: 'BLOOMING LOOPS',
      Colour: 'Brown & Cream',
      'Net Quantity': '1',
      Occasion: 'Return Gift, Backpack Charm, Keychain',
      'Country of Origin': 'India',
    },
    stock: 10,
    galleryImages: makeGallery(
      'handmade-teddy-keychain-brown',
      1,
      'Fluffy brown and cream handmade teddy bear keychain on a silver split keyring',
    ),
    seoTitle: 'Fluffy Brown Teddy Bear Keychain (₹201) | Dear Hills',
    seoMetaDescription:
      'Fluffy cocoa-brown & cream handmade teddy bear keychain (20 g) with silver ring — ₹201 on Dear Hills. Pocket-light bag charm & return gift.',
    primaryKeyword: 'handmade teddy bear keychain',
  },
  {
    sku: 'DH-HMD-OTB-59',
    name: 'Handmade Crochet Cream Teddy Bear in Brown Bear Hat & Overalls (20 cm)',
    slug: 'handmade-crochet-teddy-bear-plushie-brown-overalls-20cm',
    sourceUrl: 'https://www.meesho.com/handmade-crochet-teddy-bear-plushie/p/jqia2f',
    supplierCatalogId: 'jqia2f',
    supplierPid: '1193380215',
    supplierName: 'Knotbykomal (via Meesho)',
    manufacturerInfo: 'Knot by Komal, Near New SSB Camp, Atal Nagar, Ghardaurd Road, Patna, Bihar 800025, India',
    sourcePricePaise: 43200,
    dearHillsPricePaise: 48200,
    shortDescription:
      'Thick ultra-plush 20 cm cream crochet teddy bear dressed in a textured brown bear-ear cap and matching brown dungaree overalls—huggable heirloom-style gift.',
    description: `Product Overview
Hand-crocheted in fluffy chenille yarn, this chunky 20 cm cream teddy bear wears a matching cocoa-brown bear-ear cap and buttoned dungaree overalls—giving thoughtful birthday, anniversary, and nursery gifts plenty of tactile softness.

Design & Specifications
- Net Quantity: 1 Stuffed Teddy Bear | Weight: 150 g
- Height: Approx. 20 cm (6 to 9.9 inches class)
- Components: Fluffy chenille yarn with soft fibre stuffing
- Colour: Cream Body with Cocoa Brown Hat & Dungarees
- Referenced Toy Standard: BIS Quality Control Order info on product delivery label

Care & Handling
Spot clean surface gently with cool soapy sponge; press dry in a clean towel without wringing.

${AFFILIATED_FOOTER}`,
    unit: 'piece',
    weightG: 150,
    dimensions: 'Approx. 20 cm Height',
    materials: 'Fluffy chenille crochet yarn, polyester fibre filling',
    careInstructions: 'Spot clean gently; air dry in shade away from direct heat.',
    attributes: {
      Material: 'Fluffy Chenille Yarn & Fibre Fill',
      Colour: 'Cream & Cocoa Brown',
      Theme: 'Dressed Teddy Bear',
      'Net Quantity': '1',
      Occasion: 'Birthday, Nursery Shelf, Kids Gift',
      'Country of Origin': 'India',
    },
    stock: 10,
    galleryImages: makeGallery(
      'handmade-crochet-teddy-bear-plushie',
      4,
      'Handmade crochet cream teddy bear plushie wearing a brown bear cap and matching dungaree overalls',
    ),
    seoTitle: 'Crochet Teddy Plushie in Bear Cap (₹482) | Dear Hills',
    seoMetaDescription:
      'Fluffy 20 cm cream crochet teddy bear wearing a cocoa-brown bear hat & overalls (150 g) — ₹482 on Dear Hills. COD eligible over ₹400.',
    primaryKeyword: 'crochet teddy plushie',
  },
  {
    sku: 'DH-HMD-SBB-60',
    name: 'White Crochet Teddy Bear Soft Toy with Slate-Blue Bow Tie (44 cm)',
    slug: 'white-crochet-teddy-bear-slate-blue-bow-tie-44cm',
    sourceUrl:
      'https://www.meesho.com/love-crochet-art-handmade-crochet-teddy-bear-bunny-toy-amigurumi-stuffed-soft-toy/p/hgh2za',
    supplierCatalogId: 'hgh2za',
    supplierPid: '1055595862',
    supplierName: 'SAH&BROTHER ENTERPRISES (via Meesho)',
    manufacturerInfo: 'SAH&Brother Enterprises, Najafgarh, New Delhi 110043, India',
    sourcePricePaise: 46100,
    dearHillsPricePaise: 51100,
    shortDescription:
      'Tall 44 cm snow-white handmade crochet teddy bear plush styled with a matching slate-blue knitted nose snout and slate-blue neck bow tie.',
    description: `Product Overview
Sized generously at 44 cm tall (15 inches & above toy category), this classic snow-white crocheted bear pairs clean dense stitching with a slate-blue knitted snout and neatly knotted bow tie—made for nursery rocking chairs, bedroom styling, and big gifting moments.

Design & Specifications
- Net Quantity: 1 Crochet Soft Toy | Height: 44 cm (Approx. 17 inches)
- Pack Weight Specification: 20 g+ per listing | Colour: Snow White with Slate-Blue Bow
- Recommended Age: 0–2 Years | Gender: Unisex

Care & Handling
Dust softly with a clean microfiber cloth or gentle spot clean; reshape arms flat while drying.

${AFFILIATED_FOOTER}`,
    unit: 'piece',
    weightG: 20,
    dimensions: 'Approx. 44 cm Height',
    materials: 'White crochet yarn, slate-blue accent yarn, fibre stuffing',
    careInstructions: 'Spot clean cold gently; air dry flat out of harsh sun.',
    attributes: {
      Material: 'Crochet Yarn & Soft Stuffing',
      Colour: 'White with Slate-Blue Bow Tie',
      'Toy Height': '44 cm (15 in+)',
      'Net Quantity': '1',
      Occasion: 'Anniversary Gift, Nursery Decor, Baby Shower',
      'Country of Origin': 'India',
    },
    stock: 10,
    galleryImages: makeGallery(
      'crochet-teddy-bunny-soft-toy-white',
      1,
      'White handmade crochet teddy bear soft toy 44 cm with slate blue snout and bow tie',
    ),
    seoTitle: 'White Crochet Bear Slate Bow Tie 44cm (₹511) | Dear Hills',
    seoMetaDescription:
      'Tall 44 cm white crochet teddy bear plush with matching slate-blue snout & bow tie — ₹511 on Dear Hills. Ships India-wide with COD over ₹400.',
    primaryKeyword: 'white crochet teddy bear',
  },
  {
    sku: 'DH-HMD-WTB-61',
    name: 'Cream Crochet Teddy Bear Soft Toy with Brown Bow Tie (10 cm)',
    slug: 'cream-crochet-teddy-bear-brown-bow-tie-10cm',
    sourceUrl: 'https://www.meesho.com/handmade-crochet-teddy-bear-soft-toy-with-bow-tie/p/huarih',
    supplierCatalogId: 'huarih',
    supplierPid: '1078815689',
    supplierName: 'SwiftBuyHub (via Meesho)',
    manufacturerInfo: 'SwiftBuyHub, D-1, 404 Royal Township, NR Valak Junction, Surat, Gujarat 395006, India',
    sourcePricePaise: 43600,
    dearHillsPricePaise: 48600,
    shortDescription:
      'Compact 10 cm seated ivory-cream handmade crochet teddy bear with chocolate-brown inner ears, stitched paw pads, and a rustic knotted yarn bow tie.',
    description: `Product Overview
Crochet-knitted with warm textured stitches, this seated cream teddy bear (10 cm) showcases two-tone chocolate-brown paw soles, matching inner ears, a stitched black snout, and a hand-tied brown yarn bow tie—made for study desks, gift hampers, and cozy bedside corners.

Design & Specifications
- Net Quantity: 1 Handmade Crochet Teddy Bear | Weight: 50 g
- Height: Approx. 10 cm (3 to 5.9 inches toy size) | Model Ref: TEDDY002
- Colour: Ivory Cream & Chocolate Brown

Care & Handling
Keep dry and dust lightly; wipe button eyes softly with a microfiber cloth.

${AFFILIATED_FOOTER}`,
    unit: 'piece',
    weightG: 50,
    dimensions: 'Approx. 10 cm Seated Height',
    materials: 'Cream & brown crochet yarn, fibre filling',
    careInstructions: 'Spot clean gently with damp cloth; air dry flat.',
    attributes: {
      Material: 'Crochet Yarn',
      Colour: 'Cream & Chocolate Brown',
      Character: 'Seated Teddy Bear with Bow Tie',
      'Net Quantity': '1',
      Occasion: 'Desk Decor, Gift Hamper, Birthday Gift',
      'Country of Origin': 'India',
    },
    stock: 10,
    galleryImages: makeGallery(
      'crochet-teddy-bear-bowtie-436',
      3,
      'Seated cream handmade crochet teddy bear 10 cm with brown paws, ears and yarn bow tie',
    ),
    seoTitle: 'Cream Crochet Teddy Bear Brown Bow Tie ₹486 | Dear Hills',
    seoMetaDescription:
      'Compact 10 cm cream crochet teddy bear with brown paw pads, inner ears & knotted bow tie (50 g) — ₹486 on Dear Hills. COD available over ₹400.',
    primaryKeyword: 'cream crochet teddy bear brown bow',
  },
  {
    sku: 'DH-HMD-WTW-62',
    name: 'Cotton Crochet Teddy Bear with Brown Bow Tie — Shelf Edition (10×6×5 cm)',
    slug: 'cotton-crochet-teddy-bear-bow-tie-shelf-edition',
    sourceUrl: 'https://www.meesho.com/handmade-crochet-teddy-bear-soft-toy-with-bow-tie/p/j6w7y6',
    supplierCatalogId: 'j6w7y6',
    supplierPid: '1160438334',
    supplierName: 'SwiftBuyHub (via Meesho)',
    manufacturerInfo: 'SwiftBuyHub, D-1, 404 Royal Township, NR Valak Junction, Surat, Gujarat 395006, India',
    sourcePricePaise: 54200,
    dearHillsPricePaise: 59200,
    shortDescription:
      'Pure cotton-yarn cream seated crochet bear (10 × 6 × 5 cm, 50 g) accented with chocolate-brown ears, paw soles, and a matching yarn neck bow for book nooks.',
    description: `Product Overview
Crafted from breathable cotton yarn in soft ivory cream with contrasting chocolate-brown ears, foot soles, and a yarn bow tie, this pocket-sized 10 × 6 × 5 cm crochet bear tucks warmly beside books, windowsill plants, and gift hampers.

Design & Specifications
- Material: Cotton Crochet Yarn | Net Quantity: 1 Teddy Bear
- Dimensions: 10 × 6 × 5 cm (L × W × H) | Weight: 50 g
- Colour: Ivory Cream & Cocoa Brown | Recommended Age: 1–2 Years & Gifting

Care & Handling
Dust lightly or spot clean cool cotton yarn by hand; dry flat in shade.

${AFFILIATED_FOOTER}`,
    unit: 'piece',
    weightG: 50,
    dimensions: '10 × 6 × 5 cm',
    materials: 'Cotton crochet yarn, fibre filling',
    careInstructions: 'Gentle cold spot clean; dry flat in shade.',
    attributes: {
      Material: 'Cotton Yarn',
      Colour: 'Cream & Cocoa Brown',
      Character: 'Seated Teddy Bear with Bow Tie',
      'Net Quantity': '1',
      Occasion: 'Bookshelf Decor, Hamper Gift, Nursery Keepsake',
      'Country of Origin': 'India',
    },
    stock: 10,
    galleryImages: makeGallery(
      'crochet-teddy-bear-bowtie-var-a',
      3,
      'Cotton crochet cream teddy bear with brown bow tie styled on a wooden windowsill next to books',
    ),
    seoTitle: 'Cream Crochet Teddy Bow Tie Desk Toy (₹592) | Dear Hills',
    seoMetaDescription:
      'Cotton-yarn cream crochet teddy bear (10×6×5 cm, 50 g) with brown ears, paws & bow tie — ₹592 on Dear Hills for bookshelves & hampers. COD available.',
    primaryKeyword: 'cream crochet teddy bear',
  },
  {
    sku: 'DH-HMD-WTE-63',
    name: 'Cotton Crochet Teddy Bear with Brown Bow Tie — Artisan Edition (10×6×5 cm)',
    slug: 'cotton-crochet-teddy-bear-bow-tie-artisan-edition',
    sourceUrl: 'https://www.meesho.com/handmade-crochet-teddy-bear-soft-toy-with-bow-tie/p/j6w7s7',
    supplierCatalogId: 'j6w7s7',
    supplierPid: '1160438119',
    supplierName: 'SwiftBuyHub (via Meesho)',
    manufacturerInfo: 'SwiftBuyHub, D-1, 404 Royal Township, NR Valak Junction, Surat, Gujarat 395006, India',
    sourcePricePaise: 54200,
    dearHillsPricePaise: 59200,
    shortDescription:
      'Compact 10 × 6 × 5 cm cotton-knitted cream crochet bear (50 g) featuring stitched button eyes, cocoa-brown paws and inner ears, and a rustic knotted bow.',
    description: `Product Overview
Stitched by hand in soft cream cotton yarn with warm cocoa-brown paw soles, inner ears, and a tied bow, this seated keepsake bear adds classic craft texture to bedside tables, nursery gift boxes, and festive gift baskets.

Design & Specifications
- Material: Cotton Crochet Yarn | Net Quantity: 1 Teddy Bear
- Dimensions: 10 × 6 × 5 cm (L × W × H) | Weight: 50 g
- Colour: Cream & Brown | Recommended Age: 1–2 Years & Collectors

Care & Handling
Clean surface dust lightly with a soft brush; avoid machine washing.

${AFFILIATED_FOOTER}`,
    unit: 'piece',
    weightG: 50,
    dimensions: '10 × 6 × 5 cm',
    materials: 'Cotton crochet yarn, fibre filling',
    careInstructions: 'Spot clean gently; dry flat away from direct heat.',
    attributes: {
      Material: 'Cotton Yarn',
      Colour: 'Cream & Brown',
      Character: 'Seated Teddy Bear with Bow Tie',
      'Net Quantity': '1',
      Occasion: 'Gift Box Addition, Nursery Shelf, Keepsake',
      'Country of Origin': 'India',
    },
    stock: 10,
    galleryImages: makeGallery(
      'crochet-teddy-bear-bowtie-var-b',
      3,
      'Cotton crochet cream teddy bear with brown bow tie and knit blankets on wooden craft table',
    ),
    seoTitle: 'Cream Crochet Teddy Bear Cotton Plush (₹592) | Dear Hills',
    seoMetaDescription:
      'Hand-stitched cream cotton crochet teddy bear (10×6×5 cm, 50 g) with brown paws & bow tie — ₹592 on Dear Hills for keepsake hampers & COD.',
    primaryKeyword: 'cream cotton crochet teddy bear',
  },
];

export function seedMeesho12PlushiesCollection(
  db: Db,
  options: { sellerId?: string; syncExisting?: boolean } = {},
) {
  return seedMeeshoSpecsCollection(db, MEESHO_12_PLUSHIES_SPECS, 'meesho_12_plushies_seed', options);
}

function pathEquals(a: string, b: string): boolean {
  return a.replace(/\\/g, '/').toLowerCase() === b.replace(/\\/g, '/').toLowerCase();
}

const isEntrypoint = process.argv[1] && pathEquals(fileURLToPath(import.meta.url), process.argv[1]);

if (isEntrypoint) {
  const db = openDatabase(env.databasePath);
  const syncExisting = process.argv.includes('--sync-existing');
  const result = seedMeesho12PlushiesCollection(db, { syncExisting });
  console.log(JSON.stringify(result, null, 2));
  process.exit(0);
}
