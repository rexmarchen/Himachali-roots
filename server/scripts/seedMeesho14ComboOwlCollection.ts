/**
 * Seed 14 curated Meesho-sourced owl evil-eye wall hangings, crochet gift hampers,
 * heart-shaped teddy & rose gift boxes, and crochet/woollen rose bouquets into Dear Hills.
 *
 * Pricing: Verified Meesho selling price + ₹50 markup (5000 paise) = Dear Hills price
 * Delivery: ₹19 Pan-India Own Delivery (OWN_DELIVERY_FEE_PAISE = 1900)
 * COD: Enabled platform-wide on orders > ₹400 (₹9 COD fee)
 * Origin & Compliance: Affiliated Indian craft partners (origin_verified = 0, gi_tagged = 0, region = 'India')
 *
 * Run locally/in container: node dist-server/server/scripts/seedMeesho14ComboOwlCollection.js [--sync-existing]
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

export const MEESHO_14_COMBO_OWL_SPECS: Meesho20Spec[] = [
  {
    sku: 'DH-HMD-COW-64',
    name: 'Handmade Mustard Crochet Owl Door & Wall Hanging (25 cm)',
    slug: 'handmade-mustard-crochet-owl-wall-hanging-25cm',
    sourceUrl:
      'https://www.meesho.com/handmade-crochet-owl-wall-hanging-for-home-decor-cute-owl-door-wall-decoration/p/je6kl4',
    supplierCatalogId: 'je6kl4',
    supplierPid: '1172678584',
    supplierName: 'CHARULATA HANDICRAFFT (via Meesho)',
    manufacturerInfo: 'Charulota Handicraft, Sukjora, P.O. Gelia, Bankura, West Bengal 722154, India',
    sourcePricePaise: 12000,
    dearHillsPricePaise: 17000,
    shortDescription:
      'Mustard-yellow handmade crochet owl wall hanging on a natural wooden perch stick with wide button eyes and three fluffy yarn tassels for doors and living rooms.',
    description: `Product Overview
Hand-crocheted in warm mustard yarn with a lacy openwork belly, stitched white eyes, and a crimson beak, this charming owl hangs from a matching crochet loop on a slim wooden perch finished with three plush tassels.

Design & Specifications
- Net Quantity: 1 Handmade Crochet Owl Wall Hanging
- Dimensions: 10 × 0.5 × 25 cm (L × B × H) | Weight: 20 g
- Colour: Mustard Yellow with White & Red Detail
- Ideal For: Entryway doors, bedroom walls, kids rooms, balcony nooks

Care & Handling
Dust lightly with a dry brush; keep away from soaking rain.

Placement & Delivery Notes
Hang easily on wooden front doors, balcony grills, nursery hooks, or living-room gallery walls using the built-in top yarn loop. Ships across India via ₹19 Dear Hills Own Delivery with 7-day return support.

${AFFILIATED_FOOTER}`,
    unit: 'piece',
    weightG: 20,
    dimensions: '10 × 0.5 × 25 cm',
    materials: 'Hand-crocheted yarn, wooden perch stick',
    careInstructions: 'Dust gently with a dry cloth; keep dry.',
    attributes: {
      Material: 'Handmade Crochet Yarn & Wood Perch',
      Colour: 'Mustard Yellow',
      Type: 'Door & Wall Hanging',
      'Net Quantity': '1',
      Occasion: 'Home Decor, Housewarming, Door Accent',
      'Country of Origin': 'India',
    },
    stock: 10,
    galleryImages: makeGallery(
      'crochet-owl-wall-hanging',
      3,
      'Mustard yellow handmade crochet owl door and wall hanging with wooden perch and tassels',
    ),
    seoTitle: 'Mustard Crochet Owl Wall Hanging (₹170) | Dear Hills',
    seoMetaDescription:
      'Mustard crochet owl wall hanging (10×25 cm) on wooden perch with 3 yarn tassels — ₹170 on Dear Hills for doorways & living rooms. ₹19 India delivery.',
    primaryKeyword: 'crochet owl wall hanging',
  },
  {
    sku: 'DH-HMD-OGW-65',
    name: 'Owl Evil Eye Wooden Wall Hanging with Greek Pattern Amulet',
    slug: 'owl-evil-eye-wooden-wall-hanging-greek-pattern',
    sourceUrl:
      'https://www.meesho.com/owl-evil-eye-wall-hanging-greek-pattern-decorative-ornament-traditional-protection-amulet/p/hv54q3',
    supplierCatalogId: 'hv54q3',
    supplierPid: '1080232491',
    supplierName: 'K.AdityaSales (via Meesho)',
    manufacturerInfo: 'K.AdityaSales, Chomu, Jaipur, Rajasthan 303702, India',
    sourcePricePaise: 12300,
    dearHillsPricePaise: 17300,
    shortDescription:
      'Sculpted black-and-white wooden owl wall hanging paired with a diamond top hanger and circular Greek-key Nazar amulet for entrance doors and living rooms.',
    description: `Product Overview
Designed for entranceways, foyers, and work desks, this layered black-and-white wooden owl ornament suspends a circular Greek-border evil eye medallion below its talons and hangs cleanly from a matching diamond loop.

Design & Specifications
- Net Quantity: 1 Wall Hanging Ornament | Weight: 100 g
- Dimensions: Approx. 8 × 0.5 × 18.5 inches
- Material: Engineered Wood | Colour: Black & White
- Ideal For: Main doors, study rooms, office entrances, housewarming gifts

Care & Handling
Wipe surface gently with a dry microfiber cloth; avoid wet scrubbing.

Placement & Delivery Notes
Light enough at 100 g to mount cleanly on standard adhesive wall hooks, main entrance doors, study shelves, or office cubicles without drilling. Dispatched across India via ₹19 Dear Hills Own Delivery with 7-day return coverage.

${AFFILIATED_FOOTER}`,
    unit: 'piece',
    weightG: 100,
    dimensions: '8 × 0.5 × 18.5 in',
    materials: 'Decorative engineered wood, metal link rings',
    careInstructions: 'Wipe with a clean dry cloth; keep indoors or covered porch.',
    attributes: {
      Material: 'Wooden',
      Colour: 'Black & White',
      Type: 'Evil Eye Wall Hanging',
      'Net Quantity': '1',
      Occasion: 'Entrance Decor, Housewarming, Office Gift',
      'Country of Origin': 'India',
    },
    stock: 10,
    galleryImages: makeGallery(
      'owl-evil-eye-greek-wall-hanging',
      4,
      'Black and white owl evil eye wooden wall hanging with Greek pattern medallion',
    ),
    seoTitle: 'Owl Evil Eye Wooden Wall Hanging (₹173) | Dear Hills',
    seoMetaDescription:
      'Black & white owl evil eye wall hanging (8×18.5 in, 100 g) with circular Greek-border medallion — ₹173 on Dear Hills for doors & foyers.',
    primaryKeyword: 'owl evil eye wall hanging',
  },
  {
    sku: 'DH-HMD-OCW-66',
    name: 'Owl Evil Eye Wall Hanging Combo Set of 2 (White & Rainbow)',
    slug: 'owl-evil-eye-wall-hanging-combo-white-rainbow',
    sourceUrl:
      'https://www.meesho.com/owl-wall-hanging-with-evil-eye-protection-colorful-owl-with-white-owl-wall-decor-for-living-room-bedroom-entrance-good-luck-hanging-decor-for-home-office-gift-ready-to-hang-combo-set-uv-print/p/hsz05s',
    supplierCatalogId: 'hsz05s',
    supplierPid: '1076587408',
    supplierName: 'Vinayak craft and creation (via Meesho)',
    manufacturerInfo: 'Vinayak Craft And Creation, Jaipur, Rajasthan 302012, India',
    sourcePricePaise: 12700,
    dearHillsPricePaise: 17700,
    shortDescription:
      'Ready-to-hang UV-printed wooden combo featuring one crisp white owl and one rainbow-feather owl, each suspending a blue Greek evil-eye Nazar medallion.',
    description: `Product Overview
Two contrasting owl wall hangings packed together as a ready-to-hang entrance and living-room combo: one classic snow-white feathered owl alongside a bright rainbow-plumage owl, each carrying a Greek-border blue evil eye charm.

Design & Specifications
- Net Quantity: Combo Set (White Owl + Rainbow Owl) | Weight: 100 g
- Dimensions: 15 × 0.5 × 30 cm | Material: UV-Printed Wood with Hanging Rope
- Ideal For: Living room walls, bedroom doors, office entrances, housewarming gifts

Care & Handling
Dust lightly with a dry cloth; hang away from direct monsoon rain.

Placement & Delivery Notes
Display both owls side-by-side over double entrance doors, hallway arches, or gift one and keep one for your study desk. Dispatched across India via ₹19 Dear Hills Own Delivery with 7-day return support.

${AFFILIATED_FOOTER}`,
    unit: 'set',
    weightG: 100,
    dimensions: '15 × 0.5 × 30 cm',
    materials: 'UV-printed wood, braided hanging cord',
    careInstructions: 'Wipe dry; keep under covered porch or indoors.',
    attributes: {
      Material: 'UV-Printed Wood',
      Colour: 'White & Rainbow Multicolor',
      Type: 'Wall Hanging Combo Set',
      'Net Quantity': '1 Combo Set',
      Occasion: 'Living Room, Entrance, Housewarming Gift',
      'Country of Origin': 'India',
    },
    stock: 10,
    galleryImages: makeGallery(
      'owl-evil-eye-combo-wall-decor',
      4,
      'Combo set of white and rainbow owl evil eye wooden wall hangings',
    ),
    seoTitle: 'Owl Evil Eye Wall Hanging Combo (₹177) | Dear Hills',
    seoMetaDescription:
      'White & rainbow owl evil eye wall hanging combo (15×30 cm, UV-printed wood) with hanging cords — ₹177 on Dear Hills for doors & housewarming.',
    primaryKeyword: 'owl evil eye wall hanging combo',
  },
  {
    sku: 'DH-HMD-OSW-67',
    name: 'Colourful Owl Evil Eye Wall Hanging Combo (Set of 2)',
    slug: 'colourful-owl-evil-eye-wall-hanging-set-of-2',
    sourceUrl:
      'https://www.meesho.com/premium-owl-evil-eye-wall-hanging-set-of-2-colorful-owl-nazar-wall-decor-decorative-wall-art-for-living-room-bedroom-entrance-home/p/hc4e9m',
    supplierCatalogId: 'hc4e9m',
    supplierPid: '1048285498',
    supplierName: 'THE LOVELY ART (via Meesho)',
    manufacturerInfo: 'The Lovely Art, Surat, Gujarat 395006, India',
    sourcePricePaise: 10000,
    dearHillsPricePaise: 15000,
    shortDescription:
      'Matched Set of 2 vibrant magenta, golden-orange, and teal owl wall hangings with dangling blue Nazar medallions for twin doors, hallways, and festive gifting.',
    description: `Product Overview
Sold as a coordinated pair, these vivid magenta, saffron, and teal owl ornaments add symmetry across double doors, corridor pillars, or study corners—each finished with a classic blue-and-white Nazar charm drop.

Design & Specifications
- Net Quantity: Set of 2 Wall Hangings | Weight: 80 g
- Dimensions: 38 × 12.5 × 0.5 cm | Material: Decorative Handicraft Board
- Ideal For: Twin wall styling, main doorways, Diwali & housewarming gifting

Care & Handling
Dust cleanly with a soft dry cloth.

Placement & Delivery Notes
Designed for twin doorway framing, corridor walls, festive housewarming hampers, and entryway hooks without heavy wall anchors. Each 80 g pair arrives ready to hang and ships via ₹19 Dear Hills Own Delivery across India.

${AFFILIATED_FOOTER}`,
    unit: 'set',
    weightG: 80,
    dimensions: '38 × 12.5 × 0.5 cm (Set of 2)',
    materials: 'Decorative handicraft wood/board, hanging cord',
    careInstructions: 'Dust gently with a dry microfiber cloth.',
    attributes: {
      Material: 'Handicraft Wood Board',
      Colour: 'Multicolor (Magenta, Teal & Gold)',
      Type: 'Wall Decor Set of 2',
      'Net Quantity': '2 Pieces',
      Occasion: 'Doorway Decor, Housewarming, Festive Gift',
      'Country of Origin': 'India',
    },
    stock: 10,
    galleryImages: makeGallery(
      'owl-evil-eye-set-of-2-wall-hanging',
      4,
      'Set of 2 colourful magenta teal and gold owl evil eye wall hangings',
    ),
    seoTitle: 'Colourful Owl Evil Eye Set of 2 (₹150) | Dear Hills',
    seoMetaDescription:
      'Set of 2 colourful magenta, teal & gold owl evil eye wall hangings (38×12.5 cm, 80 g) — ₹150 on Dear Hills for doorways & housewarmings.',
    primaryKeyword: 'owl evil eye set of 2',
  },
  {
    sku: 'DH-HMD-HCP-68',
    name: 'Pink Crochet Chick & Flower Bouquet Gift Hamper Box',
    slug: 'handmade-crochet-gift-hamper-pink-chick-bouquet',
    sourceUrl:
      'https://www.meesho.com/handmade-crochet-gift-hamper-with-flower-bouquet-cute-crochet-chick/p/j5oexw',
    supplierCatalogId: 'j5oexw',
    supplierPid: '1158394532',
    supplierName: 'Raunak crocheter (via Meesho)',
    manufacturerInfo: 'Raunak, Raver, Jalgaon, Maharashtra 425508, India',
    sourcePricePaise: 28400,
    dearHillsPricePaise: 33400,
    shortDescription:
      'Ready-to-gift kraft hamper box pairing a white crochet chick holding a pink knitted heart with a wrapped 3-bloom pink crochet flower bouquet.',
    description: `Product Overview
Curated inside a protective corrugated gift box lined with lavender crinkle fill, this sweet two-piece handmade combo pairs a white crochet chick (with pink hair bow and knitted pink heart) alongside a lavender-wrapped bouquet of three pearl-centered pink crochet blooms.

Design & Specifications
- Net Quantity: 1 Two-Piece Gift Hamper Box | Weight: 30 g
- Dimensions: 2 × 2 × 8 in | Material: Soft Crochet Yarn & Gift Box
- Ideal For: Birthdays, bridesmaids, sister gifts, Secret Santa, anniversaries

Care & Handling
Keep blooms and plush dry; dust gently with a soft brush.

Why Buyers Pick This Hamper
Unlike cut flowers that wilt within days, the knitted chick and wrapped 3-bloom bouquet stay bright on study desks, bedside shelves, and vanities year-round. Arrives boxed and ready for direct gifting with ₹19 Dear Hills Own Delivery.

${AFFILIATED_FOOTER}`,
    unit: 'box',
    weightG: 30,
    dimensions: '2 × 2 × 8 in (Gift Box Hamper)',
    materials: 'Crochet acrylic yarn, satin ribbon, kraft gift box',
    careInstructions: 'Keep dry; dust gently with a clean dry cloth.',
    attributes: {
      Material: 'Crochet Yarn & Gift Box',
      Colour: 'Pink, White & Lavender',
      Type: 'Combo Gift Hamper',
      'Net Quantity': '1 Hamper Box',
      Occasion: 'Birthday, Anniversary, Return Gift',
      'Country of Origin': 'India',
    },
    stock: 10,
    galleryImages: makeGallery(
      'crochet-gift-hamper-bouquet-chick',
      1,
      'Pink crochet chick holding knitted heart and 3-flower crochet bouquet in gift hamper box',
    ),
    seoTitle: 'Pink Crochet Chick & Bouquet Hamper (₹334) | Dear Hills',
    seoMetaDescription:
      'Pink crochet chick & 3-flower bouquet hamper inside a crinkle-filled gift box — ₹334 on Dear Hills for birthdays & thoughtful gifting.',
    primaryKeyword: 'crochet chick',
  },
  {
    sku: 'DH-HMD-HCR-69',
    name: 'Red Crochet Chick & Rose Bouquet Gift Hamper Box',
    slug: 'handmade-crochet-gift-hamper-red-chick-bouquet',
    sourceUrl: 'https://www.meesho.com/handmade-crochet-gift-hamper-red/p/isr2dz',
    supplierCatalogId: 'isr2dz',
    supplierPid: '1136683223',
    supplierName: 'Crochet and Cakes (via Meesho)',
    manufacturerInfo: 'Narayan Designs, E-13 Mansarover Garden, Second Floor, New Delhi 110015, India',
    sourcePricePaise: 32800,
    dearHillsPricePaise: 37800,
    shortDescription:
      'Romantic red-themed crochet gift box combining a white crochet chick holding a crimson heart with a satin-bow 3-flower red crochet bouquet.',
    description: `Product Overview
Packed ready for effortless gifting, this vibrant crimson-red crochet hamper unites a cuddly white crochet chick accented with a red bow and heart alongside a pearl-centered 3-flower red crochet bouquet tied with a cream satin ribbon.

Design & Specifications
- Net Quantity: 1 Gift Hamper Box | Weight: 100 g
- Dimensions: 10 × 10 × 3 cm | Colour: Crimson Red & White
- Ideal For: Valentine gifting, anniversaries, birthdays, proposal keepsakes

Care & Handling
Keep dry and dust lightly; avoid crushing wrap paper in storage.

Why Buyers Pick This Hamper
Compact, travel-safe, and ready to hand directly without extra wrapping—pair with a handwritten note for anniversaries, Valentine surprises, or hostel care packages. Ships across India via ₹19 Dear Hills Own Delivery with 7-day returns.

${AFFILIATED_FOOTER}`,
    unit: 'box',
    weightG: 100,
    dimensions: '10 × 10 × 3 cm',
    materials: 'Hand-crocheted fabric yarn, satin ribbon, kraft gift box',
    careInstructions: 'Keep dry; dust lightly with soft dry cloth.',
    attributes: {
      Material: 'Fabric Crochet Yarn & Gift Box',
      Colour: 'Crimson Red & White',
      Type: 'Combo Gift Hamper',
      'Net Quantity': '1 Hamper Box',
      Occasion: 'Anniversary, Valentine Day, Birthday',
      'Country of Origin': 'India',
    },
    stock: 10,
    galleryImages: makeGallery(
      'crochet-gift-hamper-red',
      1,
      'Red crochet chick with heart and 3-flower red crochet bouquet in gift hamper box',
    ),
    seoTitle: 'Red Crochet Chick & Bouquet Hamper (₹378) | Dear Hills',
    seoMetaDescription:
      'Red crochet chick with knitted heart & 3-flower red crochet bouquet in kraft gift box (100 g) — ₹378 on Dear Hills. ₹19 India delivery.',
    primaryKeyword: 'red crochet chick',
  },
  {
    sku: 'DH-HMD-HSF-70',
    name: 'Sunflower Bouquet, Hair Pins & Heart Keychain Gift Box (7-Pc Combo)',
    slug: 'handmade-crochet-sunflower-accessories-gift-box',
    sourceUrl:
      'https://www.meesho.com/handmade-crochet-floral-gift-hamper-for-girls-women-sunflower-bouquet-cute-accessories-gift-box/p/fs2uf0',
    supplierCatalogId: 'fs2uf0',
    supplierPid: '954154620',
    supplierName: 'OUT OF THE KNOTS (via Meesho)',
    manufacturerInfo: 'Out of the Knots, 331 Himmat Nagar, Jaipur, Rajasthan 302017, India',
    sourcePricePaise: 33800,
    dearHillsPricePaise: 38800,
    shortDescription:
      'All-in-one kraft gift box containing a wrapped crochet sunflower stem, daisy accessory, 4 floral hair pins, pink heart keychain, and Forever Love card.',
    description: `Product Overview
Built as a complete ready-to-present craft hamper for girls and women, this box brings together seven handmade crochet pieces inside neat protective sleeves alongside a blank "Forever Love" greeting card for your personal note.

What Is Inside the Box
- 1 Wrapped Handmade Crochet Sunflower Bouquet Stem
- 1 Crochet Daisy Flower Accessory
- 4 Mini Crochet Floral Hair Pins
- 1 Mini Pink Crochet Heart Keychain
- 1 Blank Greeting Card in 1 Kraft Gift Box (Weight: 100 g)

Care & Handling
Keep yarn accessories dry; wipe metal hair clips and keyring dry after use.

Why Buyers Pick This Box
Seven coordinated handmade accessories packed inside one box let the recipient style hair clips, bags, and bedside vases together. Ready for direct courier gifting via ₹19 Dear Hills Own Delivery across India.

${AFFILIATED_FOOTER}`,
    unit: 'box',
    weightG: 100,
    dimensions: 'Approx. 0.5 × 1 ft Kraft Gift Box',
    materials: 'Crochet cotton/acrylic yarn, metal hair pins & keyring, kraft box',
    careInstructions: 'Keep dry; store clips in dry pouch.',
    attributes: {
      Material: 'Crochet Yarn & Metal Accessories',
      Brand: 'Out of the Knots',
      Colour: 'Yellow, Pink, Blue & Kraft',
      'Net Quantity': '7-Piece Combo Box',
      Occasion: 'Birthday, Friendship Day, Bridesmaid Gift',
      'Country of Origin': 'India',
    },
    stock: 10,
    galleryImages: makeGallery(
      'crochet-sunflower-accessories-gift-box',
      4,
      '7-piece handmade crochet sunflower bouquet, floral hair pins, daisy charm and heart keychain gift box',
    ),
    seoTitle: 'Sunflower & Crochet Hair Pins Gift Box (₹388) | Dear Hills',
    seoMetaDescription:
      '7-piece crochet gift box with wrapped sunflower stem, 4 floral hair pins, daisy charm, heart keychain & card — ₹388 on Dear Hills.',
    primaryKeyword: 'crochet gift box',
  },
  {
    sku: 'DH-HMD-HCM-71',
    name: 'Yellow Crochet Chick & Lavender Bouquet Gift Hamper Box',
    slug: 'handmade-crochet-gift-hamper-yellow-chick-lavender',
    sourceUrl: 'https://www.meesho.com/handmade-crochet-gift-hamper/p/hzgdv9',
    supplierCatalogId: 'hzgdv9',
    supplierPid: '1087476021',
    supplierName: 'Crochet and Cakes (via Meesho)',
    manufacturerInfo: 'Narayan Designs, E-13 Mansarover Garden, Second Floor, New Delhi 110015, India',
    sourcePricePaise: 32800,
    dearHillsPricePaise: 37800,
    shortDescription:
      'Pastel yellow and lavender cotton crochet hamper pairing a sunny yellow crochet chick with a pearl-centered 3-bloom lavender flower bouquet.',
    description: `Product Overview
Nested on soft lavender shredded paper inside a sturdy kraft presentation box, this cotton-yarn hamper pairs a sunshine-yellow crochet chick (finished with a pearl-center purple flower clip) alongside a cream satin-tied bouquet of three lavender crochet blooms.

Design & Specifications
- Net Quantity: 1 Gift Hamper Box | Weight: 100 g
- Dimensions: 3 × 10 × 10 cm | Material: Cotton Crochet Yarn
- Colour: Sunshine Yellow & Pastel Lavender

Care & Handling
Keep dry and dust softly with a dry brush.

Why Buyers Pick This Hamper
Warm yellow and pastel lavender tones suit sunlit study corners, birthday hampers, and thoughtful thank-you gifts with zero watering or maintenance required. Ships across India via ₹19 Dear Hills Own Delivery with 7-day return coverage.

${AFFILIATED_FOOTER}`,
    unit: 'box',
    weightG: 100,
    dimensions: '3 × 10 × 10 cm',
    materials: 'Cotton crochet yarn, satin ribbon, kraft gift box',
    careInstructions: 'Keep dry; dust gently with soft cloth.',
    attributes: {
      Material: 'Cotton Yarn & Gift Box',
      Colour: 'Yellow & Lavender',
      Type: 'Combo Gift Hamper',
      'Net Quantity': '1 Hamper Box',
      Occasion: 'Birthday, Thank You Gift, Desk Keepsake',
      'Country of Origin': 'India',
    },
    stock: 10,
    galleryImages: makeGallery(
      'crochet-gift-hamper-multi',
      1,
      'Yellow crochet chick and lavender 3-flower bouquet inside crinkle paper gift hamper box',
    ),
    seoTitle: 'Yellow Chick & Lavender Bouquet Hamper (₹378) | Dear Hills',
    seoMetaDescription:
      'Cotton-yarn yellow crochet chick & 3-bloom lavender flower bouquet inside a kraft gift box (100 g) — ₹378 on Dear Hills. ₹19 India shipping.',
    primaryKeyword: 'lavender bouquet hamper',
  },
  {
    sku: 'DH-HMD-HLB-72',
    name: 'Heart-Shaped Red Love Box with White Teddy Bear & 3 Roses',
    slug: 'heart-shape-love-gift-box-white-teddy-red-roses',
    sourceUrl:
      'https://www.meesho.com/kaashvi-luxe-decor-heart-shape-love-gift-box-with-cute-white-teddy-bear-red-artificial-roses-romantic-satin-bow-valentine-day-gift-for-girlfriend-wife-special-someone/p/jltv1z',
    supplierCatalogId: 'jltv1z',
    supplierPid: '1185522551',
    supplierName: 'Kaashvi Luxe Decor (via Meesho)',
    manufacturerInfo: 'Kaashi Decor, Kaashvi Luxe Decor, Delhi 110089, India',
    sourcePricePaise: 15900,
    dearHillsPricePaise: 20900,
    shortDescription:
      'Glossy red heart-shaped tin love box topped with a crystal-center satin ribbon bow, holding a mini white teddy bear ("I LOVE YOU") and 3 red roses.',
    description: `Product Overview
Ready to present for anniversaries, birthdays, and romantic surprises, this red heart-shaped keepsake tin features a satin bow lid and holds a soft white mini teddy bear dressed in red alongside three deep-crimson artificial roses.

Design & Specifications
- Net Quantity: 1 Heart Gift Box (Teddy + 3 Roses) | Weight: 60 g
- Dimensions: 8 × 8 cm | Colour: Crimson Red & White
- Ideal For: Girlfriend, wife, anniversary, Valentine keepsake

Care & Handling
Wipe tin lid cleanly with a dry cloth; keep roses away from moisture.

Why Buyers Pick This Gift Box
Reusable metal heart tin keeps trinkets, rings, or keepsake notes long after unboxing, while the mini teddy and crimson roses display neatly on bedside tables. Ships across India via ₹19 Dear Hills Own Delivery.

${AFFILIATED_FOOTER}`,
    unit: 'box',
    weightG: 60,
    dimensions: '8 × 8 cm Heart Box',
    materials: 'Metal heart tin, plush mini teddy, fabric roses, satin bow',
    careInstructions: 'Keep dry; dust roses lightly.',
    attributes: {
      Material: 'Heart Tin, Plush Teddy & Fabric Roses',
      Colour: 'Red & White',
      Type: 'Heart Gift Box Combo',
      'Net Quantity': '1 Set',
      Occasion: 'Anniversary, Valentine Day, Birthday',
      'Country of Origin': 'India',
    },
    stock: 10,
    galleryImages: makeGallery(
      'heart-love-gift-box-teddy-roses-kaashvi',
      4,
      'Red heart shaped gift box with satin bow holding white mini teddy bear and 3 red roses',
    ),
    seoTitle: 'Heart Gift Box White Teddy & 3 Roses (₹209) | Dear Hills',
    seoMetaDescription:
      'Red heart-shaped gift box with satin bow, white mini teddy bear & 3 crimson roses (8×8 cm, 60 g) — ₹209 on Dear Hills for anniversaries.',
    primaryKeyword: 'heart gift box',
  },
  {
    sku: 'DH-HMD-HGR-73',
    name: 'Heart-Shaped Teddy & 3 Roses Box with Golden Foil Rose Combo',
    slug: 'heart-gift-box-mini-teddy-roses-golden-rose-combo',
    sourceUrl:
      'https://www.meesho.com/aurevian-heart-shaped-gift-box-with-mini-teddy-bear-red-roses-romantic-gift-for-anniversary-birthday-and-valentines-day/p/jevg2c',
    supplierCatalogId: 'jevg2c',
    supplierPid: '1173839124',
    supplierName: 'BUYGSM (via Meesho)',
    manufacturerInfo: 'Aurevian, Katargam, Surat, Gujarat 395004, India',
    sourcePricePaise: 18400,
    dearHillsPricePaise: 23400,
    shortDescription:
      'Romantic two-part gift combo pairing a red heart-shaped mini teddy & 3-rose tin box with a matching long-stem metallic golden-leaf red rose.',
    description: `Product Overview
Combining two classic romantic keepsakes in one affordable parcel, this combo includes a satin-bow red heart gift box (mini white teddy + 3 roses) paired with a full-length metallic crimson-and-gold rose stem.

Design & Specifications
- Included Components: 1 Heart Teddy & Roses Gift Box + 1 Gold-Stem Rose
- Weight: 100 g | Colour: Red, White & Gold
- Ideal For: Anniversaries, proposals, Valentine surprises, birthday hampers

Care & Handling
Wipe metallic stem softly with a dry microfiber cloth.

Why Buyers Pick This Combo
Pairs a reusable satin-bow heart tin (holding a white mini teddy and three red roses) with a standalone golden-stem foil rose for complete romantic unboxing at an everyday price. Ships across India via ₹19 Dear Hills Own Delivery.

${AFFILIATED_FOOTER}`,
    unit: 'set',
    weightG: 100,
    dimensions: 'Compact Heart Box + Long-Stem Rose',
    materials: 'Tin heart box, plush mini bear, fabric & metallic foil rose',
    careInstructions: 'Dust softly with dry cloth; keep away from moisture.',
    attributes: {
      Material: 'Heart Box, Plush Teddy & Foil Rose',
      Colour: 'Red, White & Gold',
      Type: 'Romantic Combo Set',
      'Net Quantity': '1 Combo (Box + Rose)',
      Occasion: 'Anniversary, Valentine Day, Proposal Gift',
      'Country of Origin': 'India',
    },
    stock: 10,
    galleryImages: makeGallery(
      'heart-gift-box-mini-teddy-roses-aurevian',
      4,
      'Red heart teddy and roses gift box paired with long golden foil stem red rose',
    ),
    seoTitle: 'Heart Teddy Box & Gold Rose Combo (₹234) | Dear Hills',
    seoMetaDescription:
      'Red heart mini-teddy & 3-rose gift box paired with a golden-stem foil rose (100 g) — ₹234 on Dear Hills for birthdays & anniversaries.',
    primaryKeyword: 'heart teddy box',
  },
  {
    sku: 'DH-HMD-HSE-74',
    name: 'Sunflower Bouquet, Evil Eye, Pink Bow & Heart Keychain Gift Box',
    slug: 'handmade-crochet-sunflower-evil-eye-bow-gift-box',
    sourceUrl:
      'https://www.meesho.com/handmade-crochet-gift-hamper-for-girls-women-sunflower-bouquet-evil-eye-bow-gift-box/p/fs3cvg',
    supplierCatalogId: 'fs3cvg',
    supplierPid: '954178540',
    supplierName: 'OUT OF THE KNOTS (via Meesho)',
    manufacturerInfo: 'Out of the Knots, 331 Himmat Nagar, Jaipur, Rajasthan 302017, India',
    sourcePricePaise: 32800,
    dearHillsPricePaise: 37800,
    shortDescription:
      'Six-item handmade crochet hamper box featuring a wrapped sunflower stem, blue crochet evil-eye medallion, pink crochet hair bow, heart keychain, and card.',
    description: `Product Overview
Curated inside a 5 × 6 inch kraft gift box, this balanced 6-piece crochet combo pairs a wrapped sunflower stem with a protective blue-white evil eye charm, a textured pink crochet bow accessory, a mini heart keyring, and a "Forever Love" greeting card.

What Is Inside the Box
- 1 Wrapped Handmade Crochet Sunflower Bouquet
- 1 Crochet Blue-White Evil Eye Charm
- 1 Pink Crochet Bow Accessory
- 1 Mini Pink Crochet Heart Keychain
- 1 Greeting Card in 1 Kraft Gift Box (Weight: 100 g)

Care & Handling
Keep yarn pieces dry and store away from damp corners.

Why Buyers Pick This Box
Combines a lasting sunflower stem with wearable pink bow and protective evil-eye bag accessories plus a blank greeting card inside one sturdy kraft gift box. Dispatched across India via ₹19 Dear Hills Own Delivery.

${AFFILIATED_FOOTER}`,
    unit: 'box',
    weightG: 100,
    dimensions: '5 × 6 in Kraft Gift Box',
    materials: 'Crochet cotton/acrylic yarn, metal keyring, kraft box',
    careInstructions: 'Keep dry; dust lightly with a soft brush.',
    attributes: {
      Material: 'Crochet Yarn & Kraft Gift Box',
      Brand: 'Out of the Knots',
      Colour: 'Yellow, Blue & Pink',
      'Net Quantity': '6-Piece Combo Box',
      Occasion: 'Birthday, Return Gift, Sister Gift',
      'Country of Origin': 'India',
    },
    stock: 10,
    galleryImages: makeGallery(
      'crochet-sunflower-evil-eye-bow-gift-box',
      4,
      'Handmade crochet sunflower bouquet, evil eye medallion, pink bow and heart keychain gift hamper box',
    ),
    seoTitle: 'Sunflower & Evil Eye Crochet Hamper (₹378) | Dear Hills',
    seoMetaDescription:
      '6-piece crochet hamper box with wrapped sunflower stem, evil eye charm, pink bow, heart keychain & card — ₹378 on Dear Hills.',
    primaryKeyword: 'crochet hamper box',
  },
  {
    sku: 'DH-HMD-CR3-75',
    name: 'Set of 3 Hand-Crocheted Pink & Cream Layered Roses Bouquet',
    slug: 'set-of-3-handmade-crochet-pink-cream-roses-bouquet',
    sourceUrl: 'https://www.meesho.com/set-of-3-crochet-rose/p/h8j1ql',
    supplierCatalogId: 'h8j1ql',
    supplierPid: '1042250637',
    supplierName: 'MAHI_STUFF SHOP (via Meesho)',
    manufacturerInfo: 'Rohit Kumar, Bulandshahr, Uttar Pradesh 203001, India',
    sourcePricePaise: 34500,
    dearHillsPricePaise: 39500,
    shortDescription:
      'Wrapped bouquet of 3 chunky pink, blush, and cream layered crochet roses with green yarn leaves in gold-edged white paper and a sheer organza ribbon.',
    description: `Product Overview
Three full ombré crochet roses in coral-pink, pastel blush, and cream outer petals arranged with crisp green crochet leaves, layered inside white-and-gold florist wrap and tied with a shimmering cream organza bow.

Design & Specifications
- Net Quantity: 1 Wrapped Bouquet of 3 Crochet Roses | Weight: 300 g
- Dimensions: 15 × 12 cm | Colour: Pink, Blush & Cream
- Ideal For: Birthdays, farewells, anniversaries, bedside vase styling

Care & Handling
Keep paper wrap upright and dust yarn blooms lightly with a dry brush.

Styling & Gifting Notes
Stand the wrapped bouquet directly on dressing tables, bookshelves, or office desks, or untie the organza bow to style individual stems in ceramic bud vases. Ships across India via ₹19 Dear Hills Own Delivery.

${AFFILIATED_FOOTER}`,
    unit: 'bouquet',
    weightG: 300,
    dimensions: '15 × 12 cm Wrapped Bouquet',
    materials: 'Thick crochet yarn, florist wrap, organza ribbon',
    careInstructions: 'Keep dry; avoid crushing florist paper folds.',
    attributes: {
      Material: 'Crochet Yarn & Organza Ribbon',
      Colour: 'Pink, Blush & Cream',
      Type: 'Set of 3 Wrapped Bouquet',
      'Net Quantity': '1 Bouquet (3 Roses)',
      Occasion: 'Birthday, Anniversary, Farewell Gift',
      'Country of Origin': 'India',
    },
    stock: 10,
    galleryImages: makeGallery(
      'crochet-rose-set-of-3',
      3,
      'Set of 3 hand-crocheted pink blush and cream layered roses bouquet with organza bow',
    ),
    seoTitle: 'Set of 3 Pink Crochet Roses Bouquet (₹395) | Dear Hills',
    seoMetaDescription:
      'Wrapped bouquet of 3 pink, blush & cream crochet roses (15×12 cm, 300 g) with gold-trimmed paper & organza bow — ₹395 on Dear Hills.',
    primaryKeyword: 'pink crochet roses',
  },
  {
    sku: 'DH-HMD-WRR-76',
    name: 'Handmade Woollen Crimson Red Rose Single Wrapped Bouquet',
    slug: 'handmade-woollen-crimson-red-rose-bouquet',
    sourceUrl: 'https://www.meesho.com/handmade-woollen-red-rose/p/b6yfpy',
    supplierCatalogId: 'b6yfpy',
    supplierPid: '676812310',
    supplierName: 'Everyday Luxe_ (via Meesho)',
    manufacturerInfo: 'Everyday Luxe_, Preet Vihar, Bulandshahr, Uttar Pradesh 203001, India',
    sourcePricePaise: 16700,
    dearHillsPricePaise: 21700,
    shortDescription:
      'Single hand-crocheted deep-crimson woollen rose with sculpted green calyx, presented in crisp white florist sleeve tied with a matching red yarn bow.',
    description: `Product Overview
Crafted stitch by stitch from soft crimson wool yarn, this bold single rose captures layered scalloped petals and green leaves inside a crisp white gift cone finished with a hand-crocheted red bow—an effortless under-₹250 romantic gesture or desk accent.

Design & Specifications
- Net Quantity: 1 Wrapped Woollen Rose | Weight: 20 g
- Dimensions: 10 × 2 cm Stem Profile | Colour: Deep Crimson Red & White Wrap
- Ideal For: Date nights, Valentine favours, thank-you tokens, vanity decor

Care & Handling
Keep out of water and dust gently with a soft brush.

Styling & Gifting Notes
Lightweight enough to tuck into birthday hampers, college farewell gift bags, or coffee-table bud vases without petals dropping or wilting. Arrives wrapped and ready to hand over via ₹19 Dear Hills Own Delivery across India.

${AFFILIATED_FOOTER}`,
    unit: 'piece',
    weightG: 20,
    dimensions: '10 × 2 cm Wrapped Stem',
    materials: 'Wool crochet yarn, white gift wrap paper',
    careInstructions: 'Keep dry; dust lightly.',
    attributes: {
      Material: 'Woollen Crochet Yarn',
      Colour: 'Crimson Red & White Wrap',
      Type: 'Single Wrapped Flower',
      'Net Quantity': '1',
      Occasion: 'Date Night, Valentine, Thank You Gift',
      'Country of Origin': 'India',
    },
    stock: 10,
    galleryImages: makeGallery(
      'handmade-woollen-red-rose',
      3,
      'Single handmade crimson red woollen crochet rose wrapped in white paper with red yarn bow',
    ),
    seoTitle: 'Handmade Woollen Red Rose Bouquet (₹217) | Dear Hills',
    seoMetaDescription:
      'Single crimson woollen crochet rose wrapped in crisp white paper with red yarn bow — ₹217 on Dear Hills for romantic & budget gifting.',
    primaryKeyword: 'handmade woollen red rose',
  },
  {
    sku: 'DH-HMD-PRN-77',
    name: 'Handmade Pink Satin Rose Bouquet with Pearl Centers & Net Wrap',
    slug: 'handmade-pink-satin-rose-bouquet-pearl-net-wrap',
    sourceUrl:
      'https://www.meesho.com/handmade-pink-rose-bouquet-with-pearl-detailing-elegant-net-wrapped-floral-gift-perfect-for-birthday-anniversary-special-occasions/p/fer91z',
    supplierCatalogId: 'fer91z',
    supplierPid: '931778711',
    supplierName: 'GLOBAL INFRA (via Meesho)',
    manufacturerInfo: 'Decorative Dreams, Near Dr Jafar Chowk, Medical College, Lucknow, UP 226003, India',
    sourcePricePaise: 25000,
    dearHillsPricePaise: 30000,
    shortDescription:
      'Cluster of glossy blush-pink satin ribbon roses dotted with faux-pearl centers, layered in airy white tulle net wrap and tied with a wide pink satin bow.',
    description: `Product Overview
Built from hand-folded pink polyester satin ribbon roses accented with ivory pearl beads at every center, this airy tulle-wrapped bouquet creates dramatic unboxings for birthdays, bridesmaids, graduations, and anniversaries.

Design & Specifications
- Net Quantity: 1 Net-Wrapped Rose Bouquet | Weight: 20 g
- Dimensions: 10 × 7 × 10 in | Material: Polyester Satin Ribbon & Tulle Net
- Colour: Blush Pink & Ivory White

Care & Handling
Store upright away from moisture; fluff tulle layers gently by hand.

Styling & Gifting Notes
Generous 10 × 10 inch presentation silhouette stands out in anniversary photos, graduation gifts, and bedroom decor while staying lightweight and maintenance-free year-round. Ships across India via ₹19 Dear Hills Own Delivery.

${AFFILIATED_FOOTER}`,
    unit: 'bouquet',
    weightG: 20,
    dimensions: '10 × 7 × 10 in Wrapped Bouquet',
    materials: 'Polyester satin ribbon, faux-pearl beads, white tulle net',
    careInstructions: 'Keep dry; fluff tulle gently after unboxing.',
    attributes: {
      Material: 'Satin Ribbon, Pearl Beads & Tulle Net',
      Colour: 'Blush Pink & White',
      Type: 'Wrapped Floral Bouquet',
      'Net Quantity': '1 Bouquet',
      Occasion: 'Birthday, Anniversary, Bridesmaid Gift',
      'Country of Origin': 'India',
    },
    stock: 10,
    galleryImages: makeGallery(
      'handmade-pink-rose-pearl-net-bouquet',
      3,
      'Handmade pink satin ribbon rose bouquet with pearl centers wrapped in white tulle net and pink bow',
    ),
    seoTitle: 'Pink Satin Rose Pearl Net Bouquet (₹300) | Dear Hills',
    seoMetaDescription:
      'Blush-pink satin ribbon rose bouquet with pearl centers in airy white tulle wrap & pink bow (10×10 in) — ₹300 on Dear Hills.',
    primaryKeyword: 'pink satin rose',
  },
];

export function seedMeesho14ComboOwlCollection(
  db: Db,
  options: { sellerId?: string; syncExisting?: boolean } = {},
) {
  return seedMeeshoSpecsCollection(db, MEESHO_14_COMBO_OWL_SPECS, 'meesho_14_combo_owl_seed', options);
}

function pathEquals(a: string, b: string): boolean {
  return a.replace(/\\/g, '/').toLowerCase() === b.replace(/\\/g, '/').toLowerCase();
}

const isEntrypoint = process.argv[1] && pathEquals(fileURLToPath(import.meta.url), process.argv[1]);

if (isEntrypoint) {
  const db = openDatabase(env.databasePath);
  const syncExisting = process.argv.includes('--sync-existing');
  const result = seedMeesho14ComboOwlCollection(db, { syncExisting });
  console.log(JSON.stringify(result, null, 2));
  process.exit(0);
}
