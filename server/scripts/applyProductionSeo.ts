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
    seoTitle: 'Himachal Fresh Red Apples Box (₹600) | Dear Hills',
    seoMetaDescription:
      'Crisp natural Himachal red apples packed un-waxed in cushioned trays — ₹600 box on Dear Hills. Sweet-tart daily snacking & juicing with COD.',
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
    seoTitle: 'Black Woven Winter Wool Stole (₹471) | Dear Hills',
    seoMetaDescription:
      'Classic jet-black woven wool winter stole (300 g, Free Size) with tonal jacquard border & tassels — ₹471 on Dear Hills. Pairs with coats & sarees.',
    primaryKeyword: 'black winter wool stole',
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
    seoTitle: 'Black Wool Shawl Beige Paisley (₹352) | Dear Hills',
    seoMetaDescription:
      'Black 400 g winter wool shawl with beige paisley border & short fringes — ₹352 on Dear Hills. Warm shoulder drape for sarees, coats & gifting.',
    primaryKeyword: 'black wool winter shawl',
  },
  {
    sku: 'DH-OWN-CKS-03',
    seoTitle: 'Cream Acrylic Border Winter Shawl ₹216 | Dear Hills',
    seoMetaDescription:
      'Lightweight 300 g cream acrylic winter shawl with maroon, rust & mustard diamond border & tassels — ₹216 on Dear Hills. Easy-wash daily warmth.',
    primaryKeyword: 'cream acrylic winter shawl',
  },
  {
    sku: 'DH-OWN-CMM-04',
    seoTitle: 'Mens Cream Wool Muffler 165cm (₹225) | Dear Hills',
    seoMetaDescription:
      "Men's 165 × 30 cm cream wool winter muffler (200 g) with crimson & mustard geometric border & tassels — ₹225 on Dear Hills. Neat jacket layering.",
    primaryKeyword: 'mens cream wool winter muffler',
  },
  {
    sku: 'DH-OWN-BNM-05',
    seoTitle: 'Beige Wool Embroidered Muffler (₹236) | Dear Hills',
    seoMetaDescription:
      'Unisex beige wool neck muffler with red & yellow embroidered diamond end border & cream tassels — ₹236 on Dear Hills. Soft everyday neck wrap.',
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
    seoTitle: 'Pastel Crochet Flower Bouquet Box (₹202) | Dear Hills',
    seoMetaDescription:
      'Pastel crochet flower bouquet in a pink ribbon gift box (20–25 cm) in pink, lavender & cream yarn — ₹202 on Dear Hills for birthdays & keepsake gifting.',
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
      'Blue-white coiled rope sunflower storage basket (10×5.5×5 in, 250 g) for desks, vanity & nurseries — ₹203 on Dear Hills. Open-top organizer.',
    primaryKeyword: 'handmade storage basket',
    imageAlts: [
      'Pastel blue and off-white coiled rope handmade storage basket with golden yellow sunflower appliqué',
    ],
  },
  {
    sku: 'DH-HMD-RPK-33',
    seoTitle: 'Rose Pink Crochet Sunflower Keychain (₹204) | Dear Hills',
    seoMetaDescription:
      'Hand-knitted rose pink crochet sunflower keychain (10×6 cm) with pearl strap & metal clasp — ₹204 on Dear Hills. Bag charm or party return gift.',
    primaryKeyword: 'rose pink crochet sunflower keychain',
  },
  {
    sku: 'DH-HMD-WSK-34',
    seoTitle: 'White Sunflower Pearl Keychain (₹204) | Dear Hills',
    seoMetaDescription:
      'Cream-white mini crochet sunflower keychain (10×6 cm) with pearl bead loop & clasp — ₹204 on Dear Hills. Lightweight purse & key ring charm.',
    primaryKeyword: 'white crochet sunflower keychain',
  },
  {
    sku: 'DH-HMD-EEK-35',
    seoTitle: 'Evil Eye Tassel Pearl Keychain (₹198) | Dear Hills',
    seoMetaDescription:
      'Featherlight 20 g crochet Evil Eye keychain (8×6 cm) with pearl beads & hanging tassel — ₹198 on Dear Hills. Metal split ring for bags & car keys.',
    primaryKeyword: 'evil eye tassel pearl keychain',
  },
  {
    sku: 'DH-HMD-NEK-36',
    seoTitle: 'Blue Nazar Eye Bag Charm Keychain ₹155 | Dear Hills',
    seoMetaDescription:
      'Circular blue, white & black woven Nazar Eye bag charm with tassel pendant & metal chain — ₹155 on Dear Hills. Fits backpacks, totes & key rings.',
    primaryKeyword: 'nazar eye woven bag charm',
  },
  {
    sku: 'DH-HMD-CEK-37',
    seoTitle: 'Crochet Evil Eye Car & Bag Charm ₹239 | Dear Hills',
    seoMetaDescription:
      'Multicolor crochet Evil Eye hanging charm (6×8 cm, 50 g) with stitched strap & tassel — ₹239 on Dear Hills for car rearview mirrors & bags.',
    primaryKeyword: 'crochet evil eye car mirror charm',
  },
  {
    sku: 'DH-HMD-BEK-38',
    seoTitle: 'Blue & Black Evil Eye Crochet Keychain (₹155) | Dear Hills',
    seoMetaDescription:
      'Round blue, white & black crochet Evil Eye keychain with yarn tassel drop & keyring — ₹155 on Dear Hills. Everyday purse, backpack & key charm.',
    primaryKeyword: 'blue black evil eye crochet keychain',
  },
  {
    sku: 'DH-HMD-YSK-39',
    seoTitle: 'Crochet Flower Keychain Pack of 2 ₹198 | Dear Hills',
    seoMetaDescription:
      'Set of 2 soft knitted crochet floral keychains (3×3 in) with metal rings — ₹198 for the pair on Dear Hills. Pair across bags or share as gifts.',
    primaryKeyword: 'crochet sunflower keychain pack of 2',
  },
  {
    sku: 'DH-HMD-DFK-40',
    seoTitle: 'Handmade Crochet Daisy Flower Keychain (₹240) | Dear Hills',
    seoMetaDescription:
      'Puff-petal knitted daisy flower keychain (6×6 cm, 20 g) with metal split ring — ₹240 on Dear Hills. Soft pocket-safe charm for totes & pouches.',
    primaryKeyword: 'crochet daisy flower keychain',
  },
  {
    sku: 'DH-HMD-PCH-41',
    seoTitle: 'Pink Textured Handmade Crochet Handbag (₹473) | Dear Hills',
    seoMetaDescription:
      'Roomy 24×18×36 cm pink textured crochet bucket handbag (400 g) with single top handle & buckle closure — ₹473 on Dear Hills. COD available over ₹400.',
    primaryKeyword: 'pink textured handmade crochet handbag',
  },
  {
    sku: 'DH-HMD-MRH-42',
    seoTitle: 'Maroon Crochet Sling Bag Chain (₹660) | Dear Hills',
    seoMetaDescription:
      'Round maroon crochet handbag & sling purse (10×8 in, 350 g) with gold chain, twist lock & tassel — ₹660 on Dear Hills for party & festive wear.',
    primaryKeyword: 'maroon round crochet sling handbag',
  },
  {
    sku: 'DH-HMD-RFB-43',
    seoTitle: 'Rosy Red Handmade Floral Beaded Bag (₹647) | Dear Hills',
    seoMetaDescription:
      'Hand-woven red & pearl floral beaded handbag (10×5 in, 250 g) with dual top handles & zip closure — ₹647 on Dear Hills for weddings & receptions.',
    primaryKeyword: 'red floral handmade beaded handbag',
  },
  {
    sku: 'DH-HMD-GFB-44',
    seoTitle: 'Light Green Floral Handmade Beaded Bag (₹732) | Dear Hills',
    seoMetaDescription:
      'Pastel light green & white beaded floral purse (12×11 in, 250 g) with single arched handle & zip — ₹732 on Dear Hills with free India shipping.',
    primaryKeyword: 'light green floral beaded bag',
  },
  {
    sku: 'DH-HMD-PCB-45',
    seoTitle: 'Pink Floral Crystal & Pearl Beaded Bag (₹718) | Dear Hills',
    seoMetaDescription:
      'Pink crystal & pearl beaded handbag (10×11 in, 300 g) with soft foam-padded lining, zip & front clasp — ₹718 on Dear Hills. Free shipping above ₹699.',
    primaryKeyword: 'pink floral crystal pearl handbag',
  },
  {
    sku: 'DH-HMD-PPB-46',
    seoTitle: 'Pink Pearl Beaded Top-Handle Purse (₹716) | Dear Hills',
    seoMetaDescription:
      'Structured pink pearl-beaded floral handbag (25×10×25 cm) with 2 zippered inner sections & foam padding — ₹716 on Dear Hills. Free India delivery.',
    primaryKeyword: 'pink pearl beaded top handle purse',
  },
  {
    sku: 'DH-HMD-PTB-47',
    seoTitle: 'Handmade Pink Tulip Birthday Bouquet (₹550) | Dear Hills',
    seoMetaDescription:
      'Pastel pink chenille tulip bouquet wrapped in cream-pink florist paper with acrylic Happy Birthday topper — ₹550 on Dear Hills. COD available.',
    primaryKeyword: 'handmade pink tulip birthday bouquet',
  },
  {
    sku: 'DH-HMD-BCB-48',
    seoTitle: 'Handmade Blue Crochet Flower Bouquet (₹241) | Dear Hills',
    seoMetaDescription:
      'Allergy-free hand-crocheted blue cotton yarn flower bunch (25×6.5 cm, 200 g) for bedside vases & gifting — ₹241 on Dear Hills. ₹19 pan-India shipping.',
    primaryKeyword: 'blue crochet flower bouquet',
  },
  {
    sku: 'DH-HMD-PFP-49',
    seoTitle: 'Mini Pink Crochet Flower Pot Decor (₹145) | Dear Hills',
    seoMetaDescription:
      'Compact 6×6×6 cm knitted pink crochet flower arrangement in a matching yarn pot — ₹145 on Dear Hills. Fits study desks, bookshelves & return gifts.',
    primaryKeyword: 'mini crochet flower pot decor',
  },
  {
    sku: 'DH-HMD-PSS-50',
    seoTitle: 'Pink Crochet Sunflower Sling Bag (₹288) | Dear Hills',
    seoMetaDescription:
      'Pink jute-crochet crossbody sling bag (8×5 in, 22 in strap drop) with yellow sunflower appliqué & zip — ₹288 on Dear Hills. ₹19 pan-India shipping.',
    primaryKeyword: 'pink crochet sunflower sling bag',
  },
  {
    sku: 'DH-HMD-WFT-51',
    seoTitle: 'Handmade Woolen Flower & Heart Toran (₹351) | Dear Hills',
    seoMetaDescription:
      'Colourful knitted woolen flower & heart door toran (3.5×12.5 in) with pearl beads, pom-poms & tassels — ₹351 on Dear Hills for doorways & pooja rooms.',
    primaryKeyword: 'handmade woolen flower heart toran',
  },
  {
    sku: 'DH-HMD-DLB-13',
    seoTitle: 'Handmade Mini Crochet Flower Bouquet (₹185) | Dear Hills',
    seoMetaDescription:
      'Woolen yellow daisy & lavender mini crochet bouquet wrapped in star-accent mesh & satin ribbon — ₹185 on Dear Hills for Secret Santa & shelf decor.',
    primaryKeyword: 'mini crochet flower bouquet',
  },
  {
    sku: 'DH-HMD-LVT-14',
    seoTitle: 'Lavender Crochet Tulip Flower Stem (₹239) | Dear Hills',
    seoMetaDescription:
      'Single cupped lavender cotton-yarn crochet tulip (12×4 in) on wire stem with shaped green leaves — ₹239 on Dear Hills for slim ceramic bud vases.',
    primaryKeyword: 'crochet tulip flower stem',
  },
  {
    sku: 'DH-HMD-MCT-15',
    seoTitle: 'White Handwoven Macrame Boho Tote Bag (₹232) | Dear Hills',
    seoMetaDescription:
      'Open-diamond braided white cotton macrame shoulder tote (300 g) with push-lock closure — ₹232 on Dear Hills for college, beach days & errands.',
    primaryKeyword: 'macrame cotton tote bag',
  },
  {
    sku: 'DH-HMD-BCB-16',
    seoTitle: 'Cream Cotton Boho Basket Tote Bag (₹314) | Dear Hills',
    seoMetaDescription:
      'Woven cream pure-cotton bohemian basket tote (400 g) with twin straps & button closure — ₹314 on Dear Hills for notebooks, travel & office.',
    primaryKeyword: 'boho cotton basket tote bag',
  },
  {
    sku: 'DH-HMD-KMB-17',
    seoTitle: 'Hand-Knotted Cotton Macrame Bucket Bag (₹259) | Dear Hills',
    seoMetaDescription:
      'Ivory-white hand-knotted cotton macrame bucket bag (10×8 in, 100 g) with dual straps & twist closure — ₹259 on Dear Hills. Folds flat for travel.',
    primaryKeyword: 'hand knotted macrame bag',
  },
  {
    sku: 'DH-HMD-WFM-18',
    seoTitle: 'Woolen Floral Door Mat Set of 2 (₹280) | Dear Hills',
    seoMetaDescription:
      'Pair of purple, magenta & yellow tufted woolen petal half-round door mats (Set of 2) — ₹280 on Dear Hills for entrances & pooja spaces.',
    primaryKeyword: 'handmade woolen flower floor mat set',
  },
  {
    sku: 'DH-HMD-CMH-19',
    seoTitle: 'Red Crochet Mini Box Sling Handbag (₹675) | Dear Hills',
    seoMetaDescription:
      'Crimson textured cotton-yarn box sling mini bag (16×12 cm, 490 g) with push-lock clasp & chain strap — ₹675 on Dear Hills. COD available.',
    primaryKeyword: 'handmade crochet mini handbag',
  },
  {
    sku: 'DH-HMD-MHP-20',
    seoTitle: 'Dark Pink Handmade Beaded Mini Heart Bag (₹533) | Dear Hills',
    seoMetaDescription:
      'Dark-pink acrylic & pearl-edged handmade heart drawstring purse (15×15 cm, 165 g) with beaded sling — ₹533 on Dear Hills. COD eligible.',
    primaryKeyword: 'handmade beaded heart handbag pink',
  },
  {
    sku: 'DH-HMD-MHR-21',
    seoTitle: 'Red Handmade Beaded Mini Heart Purse (₹396) | Dear Hills',
    seoMetaDescription:
      'Ruby-red hand-strung bead mini heart purse with creamy pearl trim & drawstring pouch (15×15 cm) — ₹396 on Dear Hills for festive & gift styling.',
    primaryKeyword: 'red handmade beaded heart bag',
  },
  {
    sku: 'DH-HMD-SYP-22',
    seoTitle: 'Yellow Woven Rope Mini Sling Purse (₹434) | Dear Hills',
    seoMetaDescription:
      'Round sunshine-yellow woven rope mini sling bag (6×6×2 in, 350 g) with colourful bead trim & top zip — ₹434 on Dear Hills. COD over ₹400.',
    primaryKeyword: 'woven rope mini sling bag',
  },
  {
    sku: 'DH-HMD-GFH-23',
    seoTitle: 'Embellished Multicolor Bridal Handbag (₹757) | Dear Hills',
    seoMetaDescription:
      'Structured 2-zip embroidered multicolor festive handbag (480 g, twin handles) — ₹757 on Dear Hills with free India shipping & COD.',
    primaryKeyword: 'handmade fancy women handbag',
  },
  {
    sku: 'DH-HMD-MCS-24',
    seoTitle: 'Off-White Fringe Macrame Crossbody Bag (₹272) | Dear Hills',
    seoMetaDescription:
      'Hand-knotted off-white macrame crossbody sling (10×7 in body) with cascading bottom fringe & zip — ₹272 on Dear Hills. ₹19 pan-India shipping.',
    primaryKeyword: 'fringe macrame crossbody bag',
  },
  {
    sku: 'DH-HMD-TWS-26',
    seoTitle: 'Teal Tribal Geometric Woven Sling Bag (₹287) | Dear Hills',
    seoMetaDescription:
      'Teal-blue & off-white striped geometric woven canvas sling (20×30 cm, 200 g) with fringe & top zip — ₹287 on Dear Hills for casual & college days.',
    primaryKeyword: 'tribal woven sling bag',
  },
  {
    sku: 'DH-HMD-LRP-27',
    seoTitle: 'Lavender & White Crochet Rose Set of 2 (₹242) | Dear Hills',
    seoMetaDescription:
      'Pair of lavender & cream-white knitted wool-blend crochet rose stems with wired green leaves (5 in tall) — ₹242 on Dear Hills for vases & gifts.',
    primaryKeyword: 'crochet lavender white rose stems',
  },
  {
    sku: 'DH-HMD-RRS-28',
    seoTitle: 'Handmade 6 Red Crochet Rose Bouquet (₹448) | Dear Hills',
    seoMetaDescription:
      'Pack of 6 ruby-red soft cotton crochet roses (10×3 in stems) for anniversary arrangements & bedside vases — ₹448 on Dear Hills. COD eligible.',
    primaryKeyword: 'handmade 6 crochet red roses',
  },
  {
    sku: 'DH-HMD-RRB-29',
    seoTitle: '6 Red, Pink & White Crochet Roses (₹413) | Dear Hills',
    seoMetaDescription:
      'Tricolour bunch of 6 red, blush-pink & ivory knitted woolen crochet roses (14.5×15 cm) — ₹413 on Dear Hills for birthdays & long-stay decor.',
    primaryKeyword: 'crochet rose bouquet pack of 6',
  },
  {
    sku: 'DH-HMD-PTL-30',
    seoTitle: 'Pink Tulip & Lily Forever Bouquet (₹465) | Dear Hills',
    seoMetaDescription:
      'Blush-pink velvet chenille tulip & lily bouquet (26×28 cm, 120 g) wrapped with satin ribbon bow — ₹465 on Dear Hills. COD available over ₹400.',
    primaryKeyword: 'handmade pink tulip lily bouquet',
  },
  {
    sku: 'DH-HMD-DBG-31',
    seoTitle: 'Crochet Daisy Bouquet in Gift Box (₹214) | Dear Hills',
    seoMetaDescription:
      'Pink & white knitted wool daisy flower bouquet inside a neat presentation gift box (14.5×10 cm) — ₹214 on Dear Hills for birthdays & favors.',
    primaryKeyword: 'crochet daisy bouquet gift box',
  },
  {
    sku: 'DH-HMD-BDB-32',
    seoTitle: 'Knitted Blue Daisy Crochet Bouquet (₹671) | Dear Hills',
    seoMetaDescription:
      'Full-size 40 cm sky-blue cotton crochet daisy bouquet with eucalyptus leaves & sheer organza wrap — ₹671 on Dear Hills. COD over ₹400.',
    primaryKeyword: 'knitted blue daisy flower bouquet',
  },
];

const CATEGORY_SEO_UPDATES: CategorySeoPatch[] = [
  {
    slug: 'shawls-and-weaves',
    seoTitle: 'Winter Wool Shawls & Black Stoles ₹216+ | Dear Hills',
    seoMetaDescription:
      'Winter wool shawls, black jacquard stoles, cream geometric wraps & acrylic drapes from ₹216 on Dear Hills. Clear fabric specs & 7-day returns.',
    primaryKeyword: 'winter wool shawls and stoles online India',
    seoIntroCopy:
      'Explore warm woollen winter shawls, classic black woven stoles, geometric Kullu-style border wraps, and easy-care acrylic drapes curated with clear material disclosures and transparent shipping across India.',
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
