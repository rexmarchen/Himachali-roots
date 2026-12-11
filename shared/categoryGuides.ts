export interface CategoryFaq {
  question: string;
  answer: string;
}

export interface CategoryGuide {
  slug: string;
  sectionHeading: string;
  highlights: string[];
  relatedCategories: Array<{ slug: string; label: string }>;
  faqs: CategoryFaq[];
}

export const CATEGORY_GUIDES: Record<string, CategoryGuide> = {
  'crafts-and-handicrafts': {
    slug: 'crafts-and-handicrafts',
    sectionHeading: 'What Makes Handmade Crochet Decor & Macrame Bags Practical',
    highlights: [
      'Zero-maintenance crochet sunflower, tulip, and evil eye desk pots crafted from acrylic and cotton yarn with no watering required.',
      'Ready-to-gift pastel crochet flower bouquet delivered in a ribbon-tied keepsake box for birthdays, anniversaries, and housewarmings.',
      'Lightweight 9.7-inch cream cotton cord macrame crossbody bag tailored for phones, keys, wallets, and college or weekend outings.',
      'Transparent affiliated supplier sourcing clearly disclosed on every product page, with ₹19 India-wide delivery and COD above ₹400 (+₹9 COD fee).',
    ],
    relatedCategories: [
      { slug: 'gifting', label: 'Curated Gifting' },
      { slug: 'shawls-and-weaves', label: 'Shawls & Handlooms' },
      { slug: 'dry-fruit-and-nuts', label: 'Dry Fruit & Nuts' },
    ],
    faqs: [
      {
        question: 'Do Dear Hills crochet flower pots need sunlight or watering?',
        answer:
          'No. All crochet flower pots and boxed yarn bouquets are knitted from craft yarn with zero live plants or real soil, so you only need gentle dry dusting to keep them looking fresh indoors.',
      },
      {
        question: 'What items fit comfortably in the 9.7-inch macrame crossbody bag?',
        answer:
          'The cream cotton macrame crossbody sling holds a standard smartphone, small card wallet, keys, earphones, and lip balm for everyday outings.',
      },
      {
        question: 'What are the delivery charges and Cash on Delivery rules for handmade crafts?',
        answer:
          'Handmade craft items ship across India at ₹19 delivery per eligible listing, and orders above ₹400 support Cash on Delivery (+₹9 COD handling fee) alongside prepaid UPI and cards.',
      },
    ],
  },
  gifting: {
    slug: 'gifting',
    sectionHeading: 'Choosing Lasting Birthday & Occasion Gifts on Dear Hills',
    highlights: [
      'Everlasting crochet daisy and rose bouquets, knitted tulip stems, and desk pots priced from ₹185—ideal for birthdays, desk warmings, and thank-you gestures.',
      'Zero wilting compared to cut florals, helping roommates, colleagues, and friends keep gifts on desks and shelves year-round.',
      'Pair any crochet keepsake or macrame accessory with winter wool shawls or 1 kg Chamba Kagzi walnuts to unlock Cash on Delivery above ₹400.',
    ],
    relatedCategories: [
      { slug: 'crafts-and-handicrafts', label: 'Handmade Crafts & Crochet' },
      { slug: 'shawls-and-weaves', label: 'Winter Shawls & Stoles' },
      { slug: 'dry-fruit-and-nuts', label: 'Chamba Kagzi Walnuts' },
    ],
    faqs: [
      {
        question: 'Which crochet item arrives in a gift box right out of the parcel?',
        answer:
          'Gift-boxed options such as the Pastel Crochet Flower Bouquet in a ribbon-tied keepsake box (₹202) and the Crochet Daisy Bouquet with Gift Box (₹427) arrive ready for gifting.',
      },
      {
        question: 'Are handmade birthday gifts under ₹300 available on Dear Hills?',
        answer:
          'Yes. Crochet daisy and lavender mini bouquets (₹185), pastel boxed bouquets (₹202), tulip stems (₹214), sunflower desk pots (₹224), and woven tassel slings (₹228) are priced under ₹300 before shipping.',
      },
      {
        question: 'Can I send a gift directly to a friend’s address in another city?',
        answer:
          'Yes. Enter your friend’s delivery PIN code and reachable mobile number at checkout, and pay online via UPI or card so the recipient receives the parcel without door payment collection.',
      },
    ],
  },
  'shawls-and-weaves': {
    slug: 'shawls-and-weaves',
    sectionHeading: 'How to Compare Winter Shawls, Stoles & Border Weaves',
    highlights: [
      'Full-length 200 × 100 cm wool shawls give dual-shoulder coverage for sarees, kurtas, and evening gatherings.',
      'Structured stoles sit neatly along coat lapels and office knitwear without bulky folding.',
      'Every listing clearly discloses material (wool or easy-care acrylic), gram weight (250 g–400 g), and border style before you buy.',
    ],
    relatedCategories: [
      { slug: 'winter-accessories', label: 'Wool Winter Mufflers' },
      { slug: 'caps-and-headwear', label: 'Himachali Caps & Topis' },
      { slug: 'womens-winter-clothing', label: "Women's Winter Jackets" },
    ],
    faqs: [
      {
        question: 'What is the difference between Dear Hills wool shawls and acrylic winter shawls?',
        answer:
          'Wool-finish shawls (350 g–400 g) offer traditional textured winter warmth and stay sharpest with dry cleaning or gentle cold soaking, while lightweight acrylic shawls are budget-friendly for daily commute hand-washing.',
      },
      {
        question: 'Which shawl works best for formal evenings vs everyday office layering?',
        answer:
          'Pick classic black jacquard stoles or black wool paisley shawls for formal coats and festive sarees, and cream geometric-border shawls for everyday sweaters and solid kurtas.',
      },
      {
        question: 'What is the return policy on winter shawls?',
        answer:
          'Unused shawls in original condition with tags qualify for Dear Hills 7-day return support after delivery.',
      },
    ],
  },
  'winter-accessories': {
    slug: 'winter-accessories',
    sectionHeading: 'Choosing Warm Wool Neck Mufflers for Everyday Travel',
    highlights: [
      'Targeted neck insulation in unisex cream, beige, and Kullu-patterned border weaves that fit easily inside jackets and coats.',
      'Verified lengths (165 × 30 cm and 2-metre Free Size) with embroidered or geometric border detailing and twisted fringe tassels.',
      'Lightweight 192 g–250 g winter layering without bulky scarf knots.',
    ],
    relatedCategories: [
      { slug: 'shawls-and-weaves', label: 'Winter Shawls & Stoles' },
      { slug: 'womens-winter-clothing', label: "Women's Winter Jackets" },
      { slug: 'caps-and-headwear', label: 'Himachali Caps' },
    ],
    faqs: [
      {
        question: 'Are these winter mufflers suitable for both men and women?',
        answer:
          'Yes. Cream and beige wool mufflers in Free Size and 165 × 30 cm / 2 m cuts style effortlessly across men’s blazers, denim jackets, and women’s winter coats.',
      },
      {
        question: 'How should I wash embroidered or handloom wool mufflers?',
        answer:
          'Wash gently by hand in cold water with mild wool cleanser without wringing or twisting, then reshape and dry flat in the shade.',
      },
    ],
  },
  'womens-winter-clothing': {
    slug: 'womens-winter-clothing',
    sectionHeading: 'Winter Outerwear Sizing & Cold-Weather Layering Guide',
    highlights: [
      'Hooded deep green wool-blend jacket styled with soft faux-fur hood trim, zip-and-button front closure, and deep side pockets.',
      'Available in M, L, and XL variants for layering cleanly over winter thermals, sweaters, and kurtis.',
      'Backed by 7-day return support and transparent ₹29 shipping (free at ₹699+ for standard courier orders).',
    ],
    relatedCategories: [
      { slug: 'winter-accessories', label: 'Winter Mufflers' },
      { slug: 'shawls-and-weaves', label: 'Shawls & Handlooms' },
      { slug: 'caps-and-headwear', label: 'Himachali Caps' },
    ],
    faqs: [
      {
        question: 'Does the Dear Hills hooded women’s winter jacket have pockets and zip closure?',
        answer:
          'Yes. It includes a full front zipper with button placket, a soft faux-fur trimmed hood, and practical side pockets.',
      },
      {
        question: 'Is this jacket eligible for free shipping and Cash on Delivery?',
        answer:
          'Yes. Priced at ₹814 (above the ₹699 free standard shipping threshold and ₹400 COD threshold), it qualifies for free standard delivery and Cash on Delivery (+COD fee if chosen).',
      },
    ],
  },
  'caps-and-headwear': {
    slug: 'caps-and-headwear',
    sectionHeading: 'Bushahri Velvet Bands vs Patterned Himachali Topis',
    highlights: [
      'Structured circular wool crowns crafted with either signature emerald green makhmal velvet front bands or vibrant multicolor geometric borders.',
      'Clearly listed crown measurements (such as 22.5-inch circumference / 19 × 8 cm flat profile) and 150 g lightweight fit.',
      'Suited for winter mornings, mountain travel, cultural gatherings, and heritage gifting.',
    ],
    relatedCategories: [
      { slug: 'shawls-and-weaves', label: 'Winter Shawls & Stoles' },
      { slug: 'winter-accessories', label: 'Wool Mufflers' },
      { slug: 'dry-fruit-and-nuts', label: 'Chamba Kagzi Walnuts' },
    ],
    faqs: [
      {
        question: 'How should I store a circular makhmal-band Himachali cap?',
        answer:
          'Keep the cap upright or folded gently flat in a dry wardrobe box away from moisture, and remove dust with a soft garment brush.',
      },
      {
        question: 'What size do Dear Hills Himachali topis fit?',
        answer:
          'Adult Free Size / Size L fits roughly 22.5-inch head circumferences cleanly with structured wool body support.',
      },
    ],
  },
  'fruits-and-fresh-produce': {
    slug: 'fruits-and-fresh-produce',
    sectionHeading: 'Seasonal Orchard Harvest & Transit Packing Standards',
    highlights: [
      'Crisp Kinnaur Royal Gala apples (2 kg orchard box) harvested at high altitude with zero artificial wax coating.',
      'Easy-peel Kangra Santra mandarin oranges (2 kg box) packed in ventilated trays to protect fresh peel and juiciness.',
      'Refrigerate unwashed produce dry at 2–4 °C upon arrival and rinse just before eating.',
    ],
    relatedCategories: [
      { slug: 'dry-fruit-and-nuts', label: 'Chamba Kagzi Walnuts' },
      { slug: 'shawls-and-weaves', label: 'Winter Shawls' },
      { slug: 'gifting', label: 'Curated Gifting' },
    ],
    faqs: [
      {
        question: 'Are Kinnaur Royal Gala apples wax-coated before packing?',
        answer:
          'No. Dear Hills Kinnaur Royal Gala orchard boxes are packed un-waxed in cushioned ventilated sleeves so the natural crisp texture and orchard finish remain intact.',
      },
      {
        question: 'How long do Kangra Santra oranges stay fresh after delivery?',
        answer:
          'Keep them in an airy basket away from harsh sunlight for 4–5 days, or store dry inside your refrigerator crisper drawer for 10–12 days.',
      },
    ],
  },
  'dry-fruit-and-nuts': {
    slug: 'dry-fruit-and-nuts',
    sectionHeading: 'Why In-Shell Chamba Thin-Shell Kagzi Walnuts Stay Fresher Longer',
    highlights: [
      'Unbleached thin Kagzi shells crack gently by hand while naturally sealing rich golden walnut oils inside until opened.',
      'Sun-dried 1 kg whole walnut packs harvested across Chamba ridges—ideal for daily breakfast bowls, halwa, laddoos, and winter gifting.',
      'Store in airtight glass or steel jars away from humidity, or refrigerate during warm months.',
    ],
    relatedCategories: [
      { slug: 'fruits-and-fresh-produce', label: 'Orchard Apples & Oranges' },
      { slug: 'gifting', label: 'Curated Gifting' },
      { slug: 'caps-and-headwear', label: 'Himachali Topis' },
    ],
    faqs: [
      {
        question: 'Do Chamba Kagzi Akhroat walnuts need a heavy nutcracker?',
        answer:
          'Thin-shell Kagzi walnuts are prized for paper-thin shells that usually crack easily with gentle two-walnut hand pressure or a light household nutcracker.',
      },
      {
        question: 'Are the 1 kg Chamba walnut shells chemically bleached?',
        answer:
          'No. Our 1 kg Chamba Kagzi walnut pack consists of naturally sun-dried, unbleached pale-amber shells.',
      },
    ],
  },
};

export function getCategoryGuide(slug: string | null | undefined): CategoryGuide | null {
  if (!slug) return null;
  return CATEGORY_GUIDES[slug.toLowerCase()] ?? null;
}
