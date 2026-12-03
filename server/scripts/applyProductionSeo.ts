import type { Db } from '../db.js';
import { execute, queryOne } from '../db.js';
import { openDatabase, closeDb } from '../db.js';
import { env } from '../env.js';
import { seedDefaultBlogPosts } from '../lib/blogStore.js';

interface ProductSeoPatch {
  sku: string;
  seoTitle: string;
  seoMetaDescription: string;
  primaryKeyword: string;
  shortDescription?: string;
  description?: string;
  materials?: string | null;
  weightG?: number;
  originPlace?: string | null;
  region?: string | null;
  careInstructions?: string | null;
  varietyGrade?: string | null;
  harvestInfo?: string | null;
  dispatchConditions?: string | null;
  imageAlts?: string[];
}

interface CategorySeoPatch {
  slug: string;
  seoTitle: string;
  seoMetaDescription: string;
  primaryKeyword: string;
  seoIntroCopy: string;
}

const PRODUCT_SEO_UPDATES: ProductSeoPatch[] = [
  {
    sku: 'HR-APPL-2682',
    seoTitle: 'Fresh Himalayan Red Apples Box Online | Dear Hills',
    seoMetaDescription:
      'Order crisp fresh Himalayan apples direct on Dear Hills. Juicy natural mountain harvest packed safely for home delivery across India.',
    primaryKeyword: 'fresh Himalayan apples',
    shortDescription:
      'Crisp, juicy fresh Himalayan red apples packed directly for everyday fruit bowls, juicing, and healthy snacking across India.',
    description: `Fresh Harvest Overview
Harvested from mountain orchards across Himachal Pradesh, these firm red apples feature crisp juicy flesh and balanced natural sweetness suited for daily snacking, kids' tiffins, baking, and fresh home juices.

Packing & Quality Checks
- Selected for firm texture, clean orchard skin finish, and balanced natural flavour
- Cushioned protective packing helps prevent bruising during courier transit
- Natural apples with zero synthetic glossing tricks

Why Customers Love Them
- Crisp satisfying bite with refreshing juiciness in every slice
- Naturally rich in dietary fiber and antioxidants for daily wellness
- Delivered directly from trusted regional sellers on Dear Hills

Storage & Care
Store unwashed in a cool ventilated place or inside your refrigerator crisper drawer at 2–4 °C; rinse clean under cool water just before eating.`,
    materials: 'Fresh Himalayan Apples',
    originPlace: 'Himachal Pradesh',
    region: 'Himachal Pradesh',
    careInstructions: 'Keep in a cool airy spot or refrigerate dry; rinse just before slicing.',
    varietyGrade: 'Fresh Orchard Selection',
    harvestInfo: 'Seasonal mountain harvest batch',
    dispatchConditions: 'Cushioned protective carton dispatch',
    imageAlts: [
      'Fresh Himalayan red apples harvested and sorted in orchard tray',
      'Close-up of crisp red Himalayan apples with natural orchard skin finish',
      'Assorted fresh Himachal apples packed cleanly for home delivery on Dear Hills',
    ],
  },
  {
    sku: 'DH-SEL-KSH-01',
    seoTitle: 'Woven Kullu-Style Winter Wool Shawl | Dear Hills',
    seoMetaDescription:
      'Shop Dear Hills Select Woven Kullu-Style Winter Wool Shawl (250g, black & crimson borders). Free Size winter layering with India-wide delivery.',
    primaryKeyword: 'Kullu-style winter wool shawl',
    description: `Product Overview
Selected for the Dear Hills Select winter collection, this woven wool winter shawl pairs a versatile black body with crimson geometric Kullu-style border patterns and classic fringe tassels along both hems.

Design, Fabric & Specifications
- Material: Wool (woven ethnic border design)
- Weight: 250g lightweight layering wrap
- Size: Free Size (Onesize) tailored for effortless shoulder draping
- Origin: India (Kullu-style border styling)

Styling Suggestions & Occasions
Layer over solid winter kurtas, denim jackets, or office sweaters during brisk evenings, festive get-togethers, and hill station travel. The black-and-red geometric borders frame monochrome outfits effortlessly.

Care & Dispatch Notes
Dry clean or gently soak in cold water without wringing; dry flat in shade. Dispatched in neutral Dear Hills Select packaging with tracked delivery and 7-day return support.`,
  },
  {
    sku: 'DH-SEL-MCS-02',
    seoTitle: 'Multicolor Floral Winter Wool Shawl | Dear Hills',
    seoMetaDescription:
      'Buy Dear Hills Select Multicolor Woven Winter Wool Shawl (400g). Vibrant crimson floral border wrap in Free Size for winter wear & gifting.',
    primaryKeyword: 'multicolor winter shawl',
    description: `Product Overview
Part of our curated Dear Hills Select seasonal edit, this multicolor winter shawl combines an all-over crimson and jewelled floral weave with a rich patterned border across a cozy 400g wool body.

Design, Fabric & Specifications
- Material: Wool (woven floral body & border)
- Weight: 400g warm winter drape
- Fit: Free Size full shoulder coverage
- Origin: India

Styling Suggestions & Occasions
Pairs gracefully with beige, cream, maroon, or black sarees, ethnic suits, and winter outerwear for festive dinners, winter weddings, and thoughtful family gifting.

Care & Dispatch Notes
Dry clean or gentle cold hand wash separately in shade; do not bleach. Ships in neutral Dear Hills white-label packaging with tracked delivery and 7-day return support.`,
  },
  {
    sku: 'DH-SEL-BKS-03',
    seoTitle: 'Classic Black Jacquard Winter Wool Stole | Dear Hills',
    seoMetaDescription:
      'Shop Dear Hills Select Classic Black Woven Winter Stole (300g). Jacquard wool border with tassels & latkans for office, coat & ethnic styling.',
    primaryKeyword: 'black woven winter stole',
    description: `Product Overview
Curated under Dear Hills Select, this classic jet-black winter stole elevates coats, kurtas, and festive sarees with tone-on-tone jacquard motifs framed by subtle tassel and latkan border trims.

Design, Fabric & Specifications
- Material: Wool with woven jacquard pattern, tassels, and latkan border finish
- Weight: 300g structured winter wrap
- Size: Free Size (easy collar loop or full-length drape)
- Origin: India

Styling Suggestions & Occasions
Style trimmed neatly over office blazers and camel coats on cold workdays, or drape full-length across black, gold, emerald, and jewel-toned festive attire.

Care & Dispatch Notes
Dry clean recommended or gentle cold soak separately without twisting. Ships in neutral Dear Hills packaging with tracked delivery and a 7-day return policy.`,
  },
  {
    sku: 'DH-SEL-HMC-04',
    seoTitle: 'Himachali Style Ethnic Wool Cap (Topi) | Dear Hills',
    seoMetaDescription:
      'Buy this Himachali ethnic wool cap (150g, Free Size) with warm geometric border for winter travel, walks & cultural wear on Dear Hills.',
    primaryKeyword: 'Himachali ethnic wool cap',
    description: `Product Overview
This traditional winter cap in the Dear Hills Select headwear lineup pairs an insulating wool crown with a bright crimson, mustard, and forest ethnic patterned band along the front rim.

Design, Fabric & Specifications
- Style: Traditional Himachali-style patterned wool cap
- Weight: 150g lightweight winter warmth
- Fit: Free Size comfortable everyday crown
- Colour & Pattern: Neutral earth crown with multicolor geometric band

Styling Suggestions & Occasions
Great for brisk morning walks, winter trekking, regional festivals, and pairing with wool gilets, Nehru jackets, or winter shawls.

Care & Dispatch Notes
Spot clean gently with a soft damp cloth and air dry away from direct heat. Dispatched in neutral Dear Hills packaging with tracked delivery and 7-day return support.`,
  },
  {
    sku: 'DH-SEL-GMK-05',
    seoTitle: 'Emerald Makhmal Velvet-Band Winter Cap | Dear Hills',
    seoMetaDescription:
      'Order this Emerald makhmal velvet winter cap (22.5" circular wool topi). Classic Bushahri-style green velvet band headwear in India on Dear Hills.',
    primaryKeyword: 'makhmal velvet winter cap',
    description: `Product Overview
Curated under Dear Hills Select, this emerald makhmal-band winter cap features a structured circular wool body accented cleanly by a rich solid green velvet front band reminiscent of classic Rampur Bushahr and Kinnaur styling.

Design, Fit & Specifications
- Material: Structured wool crown with makhmal velvet front band
- Measurements: 22.5 inch circumference × 3.5 inch crown height (Circular Shape)
- Fit: Size L / Free Size
- Origin: Rampur Bushahr / Himachal styling curated in India

Styling Suggestions & Occasions
Designed for winter celebrations, wedding processions, temple visits, and crisp hill evenings over wool coats or Nehru waistcoats.

Care & Dispatch Notes
Dry clean or brush lightly with a soft garment brush; store upright in dry conditions away from moisture.`,
  },
  {
    sku: 'DH-SEL-PHT-06',
    seoTitle: 'Himalayan Border Wool Topi (19x8 cm) | Dear Hills',
    seoMetaDescription:
      'Shop Dear Hills Select Himalayan Border Wool Topi (150g, Free Size). Lightweight patterned Pahadi-style winter cap with soft stitched lining.',
    primaryKeyword: 'Himalayan border wool topi',
    description: `Product Overview
Selected for the Dear Hills Select headwear shelf, this lightweight wool winter topi brings colorful Himalayan-inspired border weaving onto an easy daily-wear cap with tidy stitched inner finishing.

Design, Fit & Specifications
- Material: Wool exterior with stitched inner lining
- Reference Dimensions: 19 cm × 8 cm flat profile, Free Size adult fit
- Weight: 150g breathable warmth
- Origin: Chamba / Himachal style selection

Styling Suggestions & Occasions
An affordable, versatile cold-weather gift or everyday cap for mountain drives, chilly morning walks, casual ethnic outfits, wool gilets, and regional cultural programs.

Care & Dispatch Notes
Brush off surface dust gently or spot clean lightly with mild cold soapy water; reshape the circular crown and air dry flat away from direct heat or sunlight. Dispatched on order in neutral Dear Hills packaging with tracked nationwide delivery and 7-day return support.`,
  },
  {
    sku: 'DH-SEL-MFL-07',
    seoTitle: 'Kullu Handloom Wool Winter Muffler (2m) | Dear Hills',
    seoMetaDescription:
      'Shop Cream Kullu handloom wool muffler (2m Free Size, 250g) with red & black geometric border and tassels at ₹244 on Dear Hills.',
    primaryKeyword: 'Kullu handloom wool muffler',
    description: `Product Overview
Selected for the Dear Hills Select winter accessories edit, this cream Kullu handloom wool muffler combines soft insulating neck warmth with a traditional red-and-black geometric woven border and neat tasselled ends.

Design, Fit & Specifications
- Material: Wool (Handloom Woven texture)
- Length & Fit: Free Size (Length approx. 2 metres) for comfortable collar loops
- Weight: 250g everyday cold-weather layer
- Colour & Border: Cream base with classic red and black Kullu geometric motif border
- Origin: Kullu, Himachal Pradesh

Styling Suggestions & Occasions
Wraps cleanly around coats, sweaters, denim jackets, and ethnic kurtas without adding collar bulk during brisk morning commutes, valley travel, and winter walks.

Care & Dispatch Notes
Gentle cold hand wash separately without wringing; dry flat in shade. Dispatched on order in neutral Dear Hills packaging with tracked nationwide delivery and 7-day return support.`,
  },
  {
    sku: 'DH-SEL-WJK-08',
    seoTitle: "Women's Hooded Green Wool Winter Jacket | Dear Hills",
    seoMetaDescription:
      "Buy deep green hooded women's wool winter jacket with soft faux-fur hood trim in M, L & XL at ₹814 on Dear Hills with 7-day returns.",
    primaryKeyword: "women's wool winter jacket",
    description: `Product Overview
Curated for the Dear Hills Select women's winter clothing line, this deep green hooded women's wool winter jacket pairs everyday wind protection with a soft faux-fur trimmed hood, button-and-zip front closure, and deep side pockets.

Design, Sizing & Specifications
- Material: Warm wool jacket shell with soft faux-fur hood trim
- Colour: Deep forest olive green
- Sizes Available: M, L, and XL
- Weight: 700g substantial cold-weather outerwear
- Closure & Utility: Full front zip with snap button placket and side pockets

Styling Suggestions & Occasions
Tailored to layer smoothly over thermals, sweaters, kurtas, and jeans for chilly valley mornings, daily campus wear, weekend getaways, and winter evening outings.

Care & Dispatch Notes
Dry clean or gentle cold hand wash separately; air dry flat in shade away from direct heat. Dispatched on order in neutral Dear Hills packaging with tracked delivery and 7-day return support.`,
  },
  {
    sku: 'DH-OWN-OWS-01',
    seoTitle: 'Cream Wool Shawl Geometric Border (₹308) | Dear Hills',
    seoMetaDescription:
      'Buy Cream Wool Winter Shawl (400g, Free Size) with charcoal & terracotta woven geometric border & fringe tassels at ₹308 on Dear Hills.',
    primaryKeyword: 'cream wool winter shawl',
  },
  {
    sku: 'DH-OWN-BWS-02',
    seoTitle: 'Classic Black Wool Shawl Paisley Border | Dear Hills',
    seoMetaDescription:
      'Shop Classic Black Wool Winter Shawl with beige paisley border & fringe finish. Elegant black winter wrap at ₹352 on Dear Hills.',
    primaryKeyword: 'black wool winter shawl',
  },
  {
    sku: 'DH-OWN-CKS-03',
    seoTitle: 'Cream Acrylic Ethnic Border Winter Shawl | Dear Hills',
    seoMetaDescription:
      'Order Cream Acrylic Winter Shawl (₹216) with maroon, rust & mustard geometric border. Easy-care daily winter drape on Dear Hills.',
    primaryKeyword: 'cream acrylic winter shawl',
  },
  {
    sku: 'DH-OWN-CMM-04',
    seoTitle: 'Mens Cream Wool Winter Muffler (165x30 cm) | Dear Hills',
    seoMetaDescription:
      'Buy Men Cream Wool Winter Muffler (165×30 cm, 192g) with colorful geometric tassel border at ₹225. Everyday neck warmth on Dear Hills.',
    primaryKeyword: 'mens cream wool winter muffler',
  },
  {
    sku: 'DH-OWN-BNM-05',
    seoTitle: 'Beige Wool Neck Muffler Embroidered Border | Dear Hills',
    seoMetaDescription:
      'Shop Unisex Beige Wool Winter Neck Muffler (₹236) with embroidered diamond border and cream fringe tassels for jackets & coats.',
    primaryKeyword: 'beige wool neck muffler embroidered border',
  },
  {
    sku: 'DH-PRD-APL-02',
    seoTitle: 'Kinnaur Royal Gala Apples 2 kg Box Online | Dear Hills',
    seoMetaDescription:
      'Buy crisp high-altitude Kinnaur Royal Gala Apples (2 kg box) with zero artificial wax coating. Safely packed orchard delivery on Dear Hills.',
    primaryKeyword: 'Kinnaur Royal Gala apples',
  },
  {
    sku: 'DH-PRD-ORG-01',
    seoTitle: 'Kangra Fresh Santra Oranges 2 kg Box | Dear Hills',
    seoMetaDescription:
      'Order fresh Kangra Santra Mandarin Oranges (2 kg ventilated box) with thin easy-peel skin & sweet juicy segments. Buy online at Dear Hills.',
    primaryKeyword: 'Kangra Santra mandarin oranges',
  },
  {
    sku: 'DH-PRD-AKR-01',
    seoTitle: 'Chamba Thin-Shell Kagzi Walnuts 1 kg | Dear Hills',
    seoMetaDescription:
      'Buy sun-dried Chamba Kagzi Akhroat (1 kg thin-shell in-shell walnuts) for effortless cracking & oil-rich kernels at ₹649 on Dear Hills.',
    primaryKeyword: 'Chamba Kagzi Akhroat',
  },
  {
    sku: 'DH-HMD-MCR-01',
    seoTitle: 'Macrame Crossbody Bag for Women (9.7") | Dear Hills',
    seoMetaDescription:
      'Buy handmade cream cotton cord macrame crossbody bag (9.7 in) for phone & essentials at ₹253 on Dear Hills. ₹19 delivery & COD over ₹400.',
    primaryKeyword: 'macrame crossbody bag',
  },
  {
    sku: 'DH-HMD-CSP-02',
    seoTitle: 'Crochet Sunflower Pot Mini Desk Decor | Dear Hills',
    seoMetaDescription:
      'Shop handmade yellow crochet sunflower pot (10–12 cm) in knitted yarn base for desk, shelf & gifting at ₹224 on Dear Hills. ₹19 delivery.',
    primaryKeyword: 'crochet sunflower pot',
  },
  {
    sku: 'DH-HMD-CEP-03',
    seoTitle: 'Crochet Evil Eye Flower Pot (20 cm) | Dear Hills',
    seoMetaDescription:
      'Buy blue & white handmade crochet evil eye flower pot (20 cm) knitted yarn home & desk decor at ₹290 on Dear Hills with ₹19 India delivery.',
    primaryKeyword: 'crochet evil eye flower pot',
  },
  {
    sku: 'DH-HMD-CTP-04',
    seoTitle: 'Crocheted Tulip Plant in Pot Decor | Dear Hills',
    seoMetaDescription:
      'Order handmade crocheted tulip plant in knitted yarn pot for zero-care desk decor & gifting at ₹238 on Dear Hills. ₹19 India delivery.',
    primaryKeyword: 'crocheted tulip plant',
  },
  {
    sku: 'DH-HMD-CFB-05',
    seoTitle: 'Pastel Crochet Flower Bouquet Gift Box | Dear Hills',
    seoMetaDescription:
      'Gift a handmade pastel crochet flower bouquet in luxury box (everlasting floral keepsake) at ₹202 on Dear Hills. ₹19 shipping & COD > ₹400.',
    primaryKeyword: 'pastel crochet flower bouquet',
  },
  {
    sku: 'DH-HMD-BPP-06',
    seoTitle: 'Blue & Pink Crochet Drawstring Potli Bag | Dear Hills',
    seoMetaDescription:
      'Shop this handmade blue and pink striped crochet drawstring potli bag (25×12×13 cm) with pearl charms at ₹303 on Dear Hills. ₹19 pan-India shipping.',
    primaryKeyword: 'crochet drawstring potli bag',
    imageAlts: [
      'Handmade turquoise blue and pink striped crochet drawstring potli bag with braided handle and pearl charms',
    ],
  },
  {
    sku: 'DH-HMD-PKP-07',
    seoTitle: 'Pink Crochet Potli Bag with Brown Flower | Dear Hills',
    seoMetaDescription:
      'Buy a compact rose pink crochet drawstring potli pouch with chocolate-brown flower pearl motif & bell tassels at ₹239 on Dear Hills. ₹19 delivery.',
    primaryKeyword: 'pink crochet potli bag',
    imageAlts: [
      'Rose pink handmade crochet drawstring potli pouch with brown 5-petal flower pearl motif and hanging bell tassels',
    ],
  },
  {
    sku: 'DH-HMD-CDP-08',
    seoTitle: 'Crochet Daisy Flower Pot Mini Desk Decor | Dear Hills',
    seoMetaDescription:
      'Order a handmade cotton crochet daisy flower pot (7×7×17 cm) with oatmeal yarn pot & golden center at ₹290 on Dear Hills. Zero-care gift & desk decor.',
    primaryKeyword: 'crochet daisy flower pot',
    imageAlts: [
      'Handmade white and yellow crochet daisy flower in oatmeal beige yarn pot with dark brown rim',
    ],
  },
  {
    sku: 'DH-HMD-EEK-09',
    seoTitle: 'Handmade Crochet Evil Eye Keychain Gift | Dear Hills',
    seoMetaDescription:
      'Buy a round handmade crochet evil eye keychain (blue, white & black nazar motif with beads & metal ring) at ₹229 on Dear Hills. ₹19 delivery across India.',
    primaryKeyword: 'crochet evil eye keychain',
    imageAlts: [
      'Round blue, white and black handmade crochet evil eye keychain with stacked beads and silver split ring',
    ],
  },
  {
    sku: 'DH-HMD-SCT-10',
    seoTitle: 'Crochet Strawberry & Flower Curtain Tie | Dear Hills',
    seoMetaDescription:
      'Shop a lime-green handmade crochet curtain tieback featuring a cream daisy flower and 3D red strawberry at ₹198 on Dear Hills. Drill-free home decor.',
    primaryKeyword: 'crochet curtain tieback',
    imageAlts: [
      'Lime green handmade crochet curtain tieback tied on sheer curtain with cream daisy and red strawberry',
    ],
  },
  {
    sku: 'DH-HMD-SFT-11',
    seoTitle: 'Crochet Sunflower Curtain Tiebacks 2 Pcs | Dear Hills',
    seoMetaDescription:
      'Brighten curtains with a 2-piece set of handmade cotton crochet sunflower curtain tiebacks with emerald leaf cords at ₹340 on Dear Hills. ₹19 delivery.',
    primaryKeyword: 'crochet sunflower curtain tiebacks',
    imageAlts: [
      'Pair of two handmade yellow crochet sunflower curtain tiebacks with emerald green bows and leaves',
    ],
  },
  {
    sku: 'DH-HMD-SSB-12',
    seoTitle: 'Handmade Coiled Sunflower Storage Basket | Dear Hills',
    seoMetaDescription:
      'Organise cosmetics, stationery & baby essentials with this blue-white coiled rope sunflower storage basket (10×5.5×5 in) at ₹203 on Dear Hills.',
    primaryKeyword: 'handmade storage basket',
    imageAlts: [
      'Pastel blue and off-white coiled rope handmade storage basket with golden yellow sunflower appliqué',
    ],
  },
];

const CATEGORY_SEO_UPDATES: CategorySeoPatch[] = [
  {
    slug: 'shawls-and-weaves',
    seoTitle: 'Winter Shawls, Stoles & Wraps Online | Dear Hills',
    seoMetaDescription:
      'Shop winter wool shawls, black paisley wraps, cream geometric border shawls & acrylic daily drapes online at Dear Hills with transparent India delivery.',
    primaryKeyword: 'winter shawls and stoles online India',
    seoIntroCopy:
      'Explore warm woollen winter shawls, structured black jacquard stoles, woven Kullu-style border wraps, and easy-care acrylic drapes curated with clear material disclosures and transparent shipping across India.',
  },
  {
    slug: 'fruits-and-fresh-produce',
    seoTitle: 'Fresh Himachali Apples & Oranges Online | Dear Hills',
    seoMetaDescription:
      'Buy crisp Kinnaur Royal Gala apples and easy-peel Kangra Santra mandarin oranges in cushioned 2 kg harvest boxes direct on Dear Hills.',
    primaryKeyword: 'Himachali apples and oranges online',
    seoIntroCopy:
      'Seasonal mountain orchard boxes harvested from high-altitude Kinnaur and sunlit Kangra foothills—packed un-waxed in ventilated cushioned trays for crisp freshness.',
  },
  {
    slug: 'dry-fruit-and-nuts',
    seoTitle: 'Chamba Thin-Shell Kagzi Walnuts Online | Dear Hills',
    seoMetaDescription:
      'Order naturally sun-dried Chamba thin-shell Kagzi akhroat (in-shell walnuts) in 1 kg packs with whole oil-rich kernels on Dear Hills.',
    primaryKeyword: 'Himachali Kagzi walnuts online',
    seoIntroCopy:
      'Whole sun-dried mountain dry fruit led by unbleached thin-shell Chamba Kagzi akhroat (walnuts), naturally protected in-shell to retain fresh kernel oils until you crack them.',
  },
  {
    slug: 'winter-accessories',
    seoTitle: 'Wool Winter Mufflers & Neck Wraps Online | Dear Hills',
    seoMetaDescription:
      'Shop men and unisex winter wool mufflers with embroidered geometric borders and twisted fringe tassels starting ₹225 on Dear Hills.',
    primaryKeyword: 'woolen winter mufflers online India',
    seoIntroCopy:
      'Lightweight everyday neck warmth crafted for coats, hoodies, and winter travel—featuring cream and beige wool mufflers detailed with geometric woven borders and neat fringe tassels.',
  },
  {
    slug: 'caps-and-headwear',
    seoTitle: 'Himachali Topis & Velvet Winter Caps | Dear Hills',
    seoMetaDescription:
      'Buy Himachali-style ethnic pattern caps, emerald makhmal velvet-band Bushahri caps & Himalayan border topis with nationwide shipping.',
    primaryKeyword: 'Himachali topi caps online India',
    seoIntroCopy:
      'Traditional mountain headwear styles combining warm structured wool crowns, emerald green makhmal velvet bands, and colorful patterned ethnic front borders.',
  },
  {
    slug: 'crafts-and-handicrafts',
    seoTitle: 'Handmade Crochet Decor & Potli Bags | Dear Hills',
    seoMetaDescription:
      'Shop handmade crochet flower pots, potli bags, evil eye keychains, curtain tiebacks & storage baskets starting ₹198 on Dear Hills.',
    primaryKeyword: 'handmade crochet decor and macrame bags India',
    seoIntroCopy:
      'Explore low-maintenance handmade crochet flower pots, drawstring potli pouches, evil eye keychains, floral curtain tiebacks, sunflower storage baskets, and natural cotton macrame sling bags curated across India with transparent ₹19 delivery and Cash on Delivery above ₹400.',
  },
  {
    slug: 'womens-winter-clothing',
    seoTitle: "Women's Winter Jackets & Cold Layers | Dear Hills",
    seoMetaDescription:
      "Buy warm women's hooded green wool winter jackets in M, L & XL with faux-fur trim, side pockets, and 7-day returns on Dear Hills.",
    primaryKeyword: "women's winter jackets online India",
    seoIntroCopy:
      'Structured winter outerwear for cold valley mornings, campus wear, and daily commuting—featuring warm wool blends, hooded coverage, and clear sizing.',
  },
  {
    slug: 'gifting',
    seoTitle: 'Handmade Floral Gifts & Keepsake Boxes | Dear Hills',
    seoMetaDescription:
      'Send lasting handmade crochet flower bouquets, evil eye planters & sunflower desk gifts under ₹300 across India on Dear Hills.',
    primaryKeyword: 'handmade crochet gift boxes India',
    seoIntroCopy:
      'Selective everlasting floral keepsakes, desk-ready crochet pots, and thoughtful handmade gift picks curated for birthdays, anniversaries, and housewarmings across India.',
  },
];

/**
 * Idempotently upgrades SEO titles, meta descriptions, primary keywords, thin
 * product descriptions, category SEO intros, and Blog CMS records without ever
 * modifying product prices, stock counts, SKUs, fulfilment routes, or draft state.
 */
export function applyProductionSeoOptimizations(db: Db): {
  productsUpdated: number;
  categoriesUpdated: number;
  imageAltsUpdated: number;
} {
  const now = new Date().toISOString();
  let productsUpdated = 0;
  let categoriesUpdated = 0;
  let imageAltsUpdated = 0;

  for (const patch of PRODUCT_SEO_UPDATES) {
    const existing = queryOne<{ id: string }>(db, 'SELECT id FROM products WHERE sku = ?', patch.sku);
    if (!existing) continue;

    execute(
      db,
      `UPDATE products SET
         seo_title = ?,
         seo_meta_description = ?,
         primary_keyword = ?,
         short_description = COALESCE(?, short_description),
         description = COALESCE(?, description),
         materials = COALESCE(?, materials),
         weight_g = CASE WHEN ? IS NOT NULL AND (weight_g IS NULL OR weight_g <= 1) THEN ? ELSE weight_g END,
         origin_place = COALESCE(?, origin_place),
         region = COALESCE(?, region),
         care_instructions = COALESCE(?, care_instructions),
         variety_grade = COALESCE(?, variety_grade),
         harvest_info = COALESCE(?, harvest_info),
         dispatch_conditions = COALESCE(?, dispatch_conditions),
         updated_at = ?
       WHERE id = ?`,
      patch.seoTitle,
      patch.seoMetaDescription,
      patch.primaryKeyword,
      patch.shortDescription ?? null,
      patch.description ?? null,
      patch.materials ?? null,
      patch.weightG ?? null,
      patch.weightG ?? null,
      patch.originPlace ?? null,
      patch.region ?? null,
      patch.careInstructions ?? null,
      patch.varietyGrade ?? null,
      patch.harvestInfo ?? null,
      patch.dispatchConditions ?? null,
      now,
      existing.id,
    );
    productsUpdated += 1;

    if (patch.imageAlts && patch.imageAlts.length > 0) {
      const imgs = db
        .prepare('SELECT id FROM product_images WHERE product_id = ? ORDER BY sort_order ASC')
        .all(existing.id) as { id: string }[];
      imgs.forEach((img, idx) => {
        const nextAlt = patch.imageAlts![idx];
        if (nextAlt) {
          execute(db, 'UPDATE product_images SET alt = ? WHERE id = ?', nextAlt, img.id);
          imageAltsUpdated += 1;
        }
      });
    }
  }

  for (const cat of CATEGORY_SEO_UPDATES) {
    const res = execute(
      db,
      `UPDATE categories SET
         seo_title = ?,
         seo_meta_description = ?,
         primary_keyword = ?,
         seo_intro_copy = ?
       WHERE slug = ?`,
      cat.seoTitle,
      cat.seoMetaDescription,
      cat.primaryKeyword,
      cat.seoIntroCopy,
      cat.slug,
    );
    if (res.changes > 0) categoriesUpdated += 1;
  }

  // Ensure the 5 upgraded Mountain Journal articles are synchronized cleanly into DB
  seedDefaultBlogPosts(db, true);

  return { productsUpdated, categoriesUpdated, imageAltsUpdated };
}

if (import.meta.url === `file://${process.argv[1]}` || process.argv[1]?.endsWith('applyProductionSeo.ts') || process.argv[1]?.endsWith('applyProductionSeo.js')) {
  const db = openDatabase(env.databasePath);
  try {
    const summary = applyProductionSeoOptimizations(db);
    console.log(JSON.stringify({ ok: true, databasePath: env.databasePath, ...summary }, null, 2));
  } finally {
    closeDb();
  }
}
