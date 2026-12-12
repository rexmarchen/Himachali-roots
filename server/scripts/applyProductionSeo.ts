import type { Db } from '../db.js';
import { execute, queryAll, queryOne } from '../db.js';
import { openDatabase, closeDb } from '../db.js';
import { env } from '../env.js';
import { seedDefaultBlogPosts } from '../lib/blogStore.js';
import { ensureProductAutoSeo } from '../lib/productSeo.js';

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
      'Order crisp natural Himalayan red apples (₹600 box) direct from Himachal orchards on Dear Hills. Zero wax finish & cushioned India delivery.',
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
    seoTitle: 'Woven Kullu-Style Wool Shawl (₹625) | Dear Hills',
    seoMetaDescription:
      'Shop Woven Kullu-Style Winter Wool Shawl (₹625, 250g, black & crimson border, Free Size) on Dear Hills India with 7-day returns & COD.',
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
    seoTitle: 'Multicolor Floral Wool Shawl (₹390) | Dear Hills',
    seoMetaDescription:
      'Buy Multicolor Woven Winter Wool Shawl (₹390, 400g) with vibrant crimson floral border in Free Size for winter wear & gifting on Dear Hills.',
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
    seoTitle: 'Classic Black Jacquard Wool Stole ₹471 | Dear Hills',
    seoMetaDescription:
      'Shop Classic Black Woven Winter Wool Stole (₹471, 300g) with tonal jacquard border, tassels & latkans for office & sarees on Dear Hills India.',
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
    seoTitle: 'Himachali Ethnic Wool Topi Cap (₹286) | Dear Hills',
    seoMetaDescription:
      'Buy Himachali ethnic pattern wool cap (₹286, 150g, Free Size) with warm geometric front band for winter travel & celebrations on Dear Hills.',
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
    seoTitle: 'Emerald Makhmal Velvet Himachali Topi ₹619 | Dear Hills',
    seoMetaDescription:
      'Order Emerald Makhmal Velvet-Band Winter Topi (₹619, 22.5" circular wool cap). Classic Bushahri-style green band headwear on Dear Hills India.',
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
    seoTitle: 'Himachali Border Wool Topi Cap (₹274) | Dear Hills',
    seoMetaDescription:
      'Shop lightweight Himachali Border Wool Topi (₹274, 150g, Free Size, 19×8 cm) with colorful mountain trim & stitched lining on Dear Hills.',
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
    seoTitle: 'Kullu-Border Wool Winter Muffler ₹244 | Dear Hills',
    seoMetaDescription:
      'Shop Cream Wool Winter Muffler (₹244, 2m Free Size, 250g) with red & black geometric Kullu-style border and tassels on Dear Hills India.',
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
    seoTitle: "Women's Hooded Green Wool Jacket (₹814) | Dear Hills",
    seoMetaDescription:
      "Buy deep green hooded women's wool winter jacket (₹814, M/L/XL) with faux-fur hood trim, Free India delivery & 7-day returns on Dear Hills.",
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
    seoTitle: 'Kinnaur Royal Gala Apples 2kg Box (₹499) | Dear Hills',
    seoMetaDescription:
      'Buy zero-wax Kinnaur Royal Gala Apples (2 kg orchard box, ₹499) with crisp sweet-tart bite & cushioned India-wide delivery on Dear Hills.',
    primaryKeyword: 'Kinnaur Royal Gala apples',
  },
  {
    sku: 'DH-PRD-ORG-01',
    seoTitle: 'Kangra Fresh Santra Oranges 2kg (₹429) | Dear Hills',
    seoMetaDescription:
      'Order sweet, easy-peel Kangra Santra Mandarin Oranges (2 kg ventilated box, ₹429) direct from Himachal foothills on Dear Hills India.',
    primaryKeyword: 'Kangra Santra mandarin oranges',
  },
  {
    sku: 'DH-PRD-AKR-01',
    seoTitle: 'Chamba Kagzi Walnuts 1 kg In-Shell (₹649) | Dear Hills',
    seoMetaDescription:
      'Buy sun-dried Chamba thin-shell Kagzi Akhroat walnuts (1 kg pack, ₹649) with easy-crack unbleached shells & oil-rich kernels on Dear Hills.',
    primaryKeyword: 'Chamba Kagzi Akhroat',
  },
  {
    sku: 'DH-HMD-MCR-01',
    seoTitle: 'Handmade Macrame Crossbody Bag (₹253) | Dear Hills',
    seoMetaDescription:
      'Buy cream handmade cotton cord macrame crossbody bag (9.7 in, ₹253) for phone & essentials on Dear Hills. ₹19 delivery & COD above ₹400.',
    primaryKeyword: 'macrame crossbody bag',
  },
  {
    sku: 'DH-HMD-CSP-02',
    seoTitle: 'Crochet Sunflower Pot Desk Decor (₹224) | Dear Hills',
    seoMetaDescription:
      'Shop handmade yellow crochet sunflower pot (10–12 cm, ₹224) in knitted yarn base for desk, shelf & gifting on Dear Hills. ₹19 delivery.',
    primaryKeyword: 'crochet sunflower pot',
  },
  {
    sku: 'DH-HMD-CEP-03',
    seoTitle: 'Crochet Evil Eye Flower Pot 20cm (₹290) | Dear Hills',
    seoMetaDescription:
      'Buy blue & white handmade crochet evil eye flower pot (20 cm, ₹290) yarn desk & housewarming decor on Dear Hills with ₹19 India delivery.',
    primaryKeyword: 'crochet evil eye flower pot',
  },
  {
    sku: 'DH-HMD-CTP-04',
    seoTitle: 'Crocheted Tulip Plant Yarn Pot (₹238) | Dear Hills',
    seoMetaDescription:
      'Order handmade crocheted red tulip plant in knitted pot (₹238) for zero-care desk decor & birthday gifting on Dear Hills. ₹19 delivery.',
    primaryKeyword: 'crocheted tulip plant',
  },
  {
    sku: 'DH-HMD-CFB-05',
    seoTitle: 'Pastel Crochet Flower Bouquet Gift Box | Dear Hills',
    seoMetaDescription:
      'Gift handmade pastel crochet flower bouquet in pink keepsake box (₹202, lasts forever) on Dear Hills India. ₹19 shipping & COD above ₹400.',
    primaryKeyword: 'pastel crochet flower bouquet',
  },
  {
    sku: 'DH-HMD-BPP-06',
    seoTitle: 'Blue & Pink Crochet Potli Bag (₹303) | Dear Hills',
    seoMetaDescription:
      'Shop handmade turquoise & pink striped crochet drawstring potli bag (₹303, 25×12×13 cm) with pearl charms on Dear Hills. ₹19 pan-India delivery.',
    primaryKeyword: 'crochet drawstring potli bag',
    imageAlts: [
      'Handmade turquoise blue and pink striped crochet drawstring potli bag with braided handle and pearl charms',
    ],
  },
  {
    sku: 'DH-HMD-PKP-07',
    seoTitle: 'Pink Crochet Potli Bag with Flower (₹239) | Dear Hills',
    seoMetaDescription:
      'Buy compact rose pink crochet drawstring potli bag with brown flower pearl motif & tassels (₹239) on Dear Hills India with ₹19 shipping.',
    primaryKeyword: 'pink crochet potli bag',
    imageAlts: [
      'Rose pink handmade crochet drawstring potli pouch with brown 5-petal flower pearl motif and hanging bell tassels',
    ],
  },
  {
    sku: 'DH-HMD-CDP-08',
    seoTitle: 'Crochet Daisy Flower Pot Decor (₹290) | Dear Hills',
    seoMetaDescription:
      'Order handmade cotton crochet daisy flower pot (7×7×17 cm, ₹290) in oatmeal pot for desk decor & zero-care gifting on Dear Hills India.',
    primaryKeyword: 'crochet daisy flower pot',
    imageAlts: [
      'Handmade white and yellow crochet daisy flower in oatmeal beige yarn pot with dark brown rim',
    ],
  },
  {
    sku: 'DH-HMD-EEK-09',
    seoTitle: 'Handmade Crochet Evil Eye Keychain (₹229) | Dear Hills',
    seoMetaDescription:
      'Buy round handmade crochet evil eye keychain (₹229, blue/white/black nazar charm & split ring) on Dear Hills India. ₹19 pan-India shipping.',
    primaryKeyword: 'crochet evil eye keychain',
    imageAlts: [
      'Round blue, white and black handmade crochet evil eye keychain with stacked beads and silver split ring',
    ],
  },
  {
    sku: 'DH-HMD-SCT-10',
    seoTitle: 'Crochet Strawberry Curtain Tieback (₹198) | Dear Hills',
    seoMetaDescription:
      'Shop lime-green handmade crochet curtain tieback (₹198) with cream daisy flower & 3D red strawberry for drill-free decor on Dear Hills.',
    primaryKeyword: 'crochet curtain tieback',
    imageAlts: [
      'Lime green handmade crochet curtain tieback tied on sheer curtain with cream daisy and red strawberry',
    ],
  },
  {
    sku: 'DH-HMD-SFT-11',
    seoTitle: 'Crochet Sunflower Curtain Tiebacks Set ₹340 | Dear Hills',
    seoMetaDescription:
      'Brighten windows with handmade crochet sunflower curtain tiebacks (Set of 2, ₹340) with emerald leaf cords on Dear Hills India. ₹19 delivery.',
    primaryKeyword: 'crochet sunflower curtain tiebacks',
    imageAlts: [
      'Pair of two handmade yellow crochet sunflower curtain tiebacks with emerald green bows and leaves',
    ],
  },
  {
    sku: 'DH-HMD-SSB-12',
    seoTitle: 'Handmade Sunflower Storage Basket (₹203) | Dear Hills',
    seoMetaDescription:
      'Organise desk, nursery & vanity items with blue-white coiled rope sunflower storage basket (10×5.5×5 in, ₹203) on Dear Hills India.',
    primaryKeyword: 'handmade storage basket',
    imageAlts: [
      'Pastel blue and off-white coiled rope handmade storage basket with golden yellow sunflower appliqué',
    ],
  },
];

const CATEGORY_SEO_UPDATES: CategorySeoPatch[] = [
  {
    slug: 'shawls-and-weaves',
    seoTitle: 'Winter Wool Shawls & Stoles (₹216+) | Dear Hills',
    seoMetaDescription:
      'Shop winter wool shawls, black paisley wraps, cream geometric border shawls & acrylic drapes from ₹216 on Dear Hills India with 7-day returns & COD.',
    primaryKeyword: 'winter shawls and stoles online India',
    seoIntroCopy:
      'Explore warm woollen winter shawls, structured black jacquard stoles, woven Kullu-style border wraps, and easy-care acrylic drapes curated with clear material disclosures and transparent shipping across India.',
  },
  {
    slug: 'fruits-and-fresh-produce',
    seoTitle: 'Kinnaur Apples & Kangra Oranges 2kg (₹429+) | Dear Hills',
    seoMetaDescription:
      'Buy crisp zero-wax Kinnaur Royal Gala apples (₹499) and sweet Kangra Santra mandarin oranges (₹429) in cushioned 2 kg harvest boxes on Dear Hills.',
    primaryKeyword: 'Himachali apples and oranges online',
    seoIntroCopy:
      'Seasonal mountain orchard boxes harvested from high-altitude Kinnaur and sunlit Kangra foothills—packed un-waxed in ventilated cushioned trays for crisp freshness.',
  },
  {
    slug: 'dry-fruit-and-nuts',
    seoTitle: 'Chamba Thin-Shell Kagzi Walnuts 1 kg (₹649) | Dear Hills',
    seoMetaDescription:
      'Order naturally sun-dried Chamba thin-shell Kagzi akhroat walnuts in 1 kg packs (₹649) with easy-crack shells & oil-rich kernels on Dear Hills.',
    primaryKeyword: 'Himachali Kagzi walnuts online',
    seoIntroCopy:
      'Whole sun-dried mountain dry fruit led by unbleached thin-shell Chamba Kagzi akhroat (walnuts), naturally protected in-shell to retain fresh kernel oils until you crack them.',
  },
  {
    slug: 'winter-accessories',
    seoTitle: 'Winter Wool Mufflers & Neck Wraps (₹225+) | Dear Hills',
    seoMetaDescription:
      'Shop men & unisex winter wool mufflers with embroidered geometric borders and twisted tassels from ₹225 on Dear Hills India with 7-day returns.',
    primaryKeyword: 'woolen winter mufflers online India',
    seoIntroCopy:
      'Lightweight everyday neck warmth crafted for coats, hoodies, and winter travel—featuring cream and beige wool mufflers detailed with geometric woven borders and neat fringe tassels.',
  },
  {
    slug: 'caps-and-headwear',
    seoTitle: 'Himachali Topis & Velvet Caps (₹274+) | Dear Hills',
    seoMetaDescription:
      'Buy Himachali ethnic pattern caps (₹274+), emerald makhmal velvet-band Bushahri caps (₹619) & mountain border topis on Dear Hills India.',
    primaryKeyword: 'Himachali topi caps online India',
    seoIntroCopy:
      'Traditional mountain headwear styles combining warm structured wool crowns, emerald green makhmal velvet bands, and colorful patterned ethnic front borders.',
  },
  {
    slug: 'crafts-and-handicrafts',
    seoTitle: 'Crochet Bouquets, Bags & Crafts (₹145+) | Dear Hills',
    seoMetaDescription:
      'Shop 51 handmade crochet flower bouquets (₹185+), sunflower & evil eye keychains (₹155+), beaded pearl bags, macrame totes & desk pots from ₹145. COD over ₹400.',
    primaryKeyword: 'handmade crochet gifts and crafts online India',
    seoIntroCopy:
      'Explore 51 curated handmade crafts—including everlasting crochet rose, tulip and daisy bouquets, sunflower and evil eye keychains, beaded pearl party handbags, cotton macrame totes, festive woolen door torans, floral floor mats, desk pots, and potli pouches with ₹19 pan-India delivery and Cash on Delivery above ₹400.',
  },
  {
    slug: 'womens-winter-clothing',
    seoTitle: "Women's Hooded Wool Jacket (₹814) | Dear Hills",
    seoMetaDescription:
      "Buy deep green hooded women's wool winter jacket (₹814, M/L/XL) with faux-fur trim, side pockets, Free Shipping & 7-day returns on Dear Hills.",
    primaryKeyword: "women's winter jackets online India",
    seoIntroCopy:
      'Structured winter outerwear for cold valley mornings, campus wear, and daily commuting—featuring warm wool blends, hooded coverage, and clear sizing.',
  },
  {
    slug: 'gifting',
    seoTitle: 'Crochet Gifts, Keychains & Bags (₹145+) | Dear Hills',
    seoMetaDescription:
      'Gift forever crochet rose & tulip bouquets (₹185+), sunflower & evil eye keychains (₹155+), desk pots (₹145+) & pearl-beaded heart bags across India on Dear Hills.',
    primaryKeyword: 'handmade crochet gifts and bouquets online India',
    seoIntroCopy:
      'Discover 38 everlasting handmade gifting picks—ready-to-gift crochet rose, daisy and Happy Birthday tulip bouquets, sunflower and evil eye bag charms, desk flower pots, beaded party purses, and potli pouches priced from ₹145 with ₹19 pan-India dispatch.',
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
  execute(
    db,
    `UPDATE categories
        SET description = 'Ready-to-gift everlasting crochet flower bouquets, tulip stems, sunflower desk pots, potli bags, and handmade keepsakes delivered across India.'
      WHERE slug = 'gifting'`,
  );

  // Ensure unsupported marketing phrasing (eco-friendly / personalised) is cleaned in persisted listings
  execute(
    db,
    `UPDATE products
        SET description = REPLACE(REPLACE(REPLACE(REPLACE(
              description,
              '- Lasts forever — no wilting, no water needed',
              '- Lasts indefinitely with zero watering or petal drop'
            ),
            '- Eco-friendly alternative to real cut flowers',
            '- Reusable decorative arrangement compared to short-lived cut flowers'
          ),
          '- Luxury presentation ready for direct gifting',
          '- Gift-box presentation ready for direct gifting'
        ),
        '- Personalised, handmade feel that feels extra special',
        '- Hand-crocheted yarn detailing with distinct handmade character'
      ),
      updated_at = ?
      WHERE description LIKE '%Eco-friendly alternative%' OR description LIKE '%Personalised, handmade feel%'`,
    now,
  );
  execute(
    db,
    `UPDATE products
        SET short_description = REPLACE(short_description, '100% pure cotton', 'cotton'),
            description = REPLACE(REPLACE(description, 'pure cotton', 'cotton'), 'Pure cotton', 'Cotton'),
            materials = REPLACE(REPLACE(materials, '100% pure cotton', 'Cotton'), '100% Pure Cotton', 'Cotton Cord'),
            seo_meta_description = REPLACE(seo_meta_description, '100% pure cotton', 'cotton'),
            updated_at = ?
      WHERE slug = 'hand-knotted-cotton-macrame-bucket-shoulder-bag-white'`,
    now,
  );

  // Backfill automatic SEO metadata and descriptive image alts for any approved products missing them
  const approvedProducts = queryAll<{ id: string }>(
    db,
    "SELECT id FROM products WHERE status = 'approved'",
  );
  for (const row of approvedProducts) {
    ensureProductAutoSeo(db, row.id);
  }

  // Ensure the Mountain Journal articles & author desks are synchronized cleanly into DB
  seedDefaultBlogPosts(db, true);

  // Switch category cover images with existing WebP variants to cut category-banner payload ~50-75%
  const categoryWebpUpgrades: Array<[string, string]> = [
    ['crafts-and-handicrafts', '/images/home/himalayan-artisan-workshop-720.webp'],
    ['fruits-and-fresh-produce', '/images/home/apple-orchard-720.webp'],
    ['gifting', '/images/editorial-terrace.webp'],
    ['traditional-goods-and-essentials', '/images/editorial-terrace.webp'],
  ];
  for (const [slug, nextImg] of categoryWebpUpgrades) {
    execute(
      db,
      "UPDATE categories SET image_url = ? WHERE slug = ? AND (image_url IS NULL OR image_url LIKE '%.jpg')",
      nextImg,
      slug,
    );
  }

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
