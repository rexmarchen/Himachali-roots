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
    sectionHeading: 'What to Check Before Buying Crochet Bouquets, Bags & Decor Online',
    highlights: [
      'Handmade crochet rose, tulip & daisy bouquets (from ₹185) wrapped in gift boxes or satin ribbon—lasting shelf decor with zero watering or petal drop.',
      'Everyday crochet keychains & evil eye bag charms (₹155–₹240), including pearl-strap sunflower rings and car rearview mirror hangings.',
      'Cotton macrame totes (₹232–₹314), woven tribal slings, pearl-beaded floral party bags (₹647–₹732), plus crochet teddy bears, Positive Penguins, bunnies, door torans (₹351) and desk pots (from ₹145).',
      'Indian craft studio sourcing clearly disclosed separately from Himachal-origin produce, with ₹19 India-wide delivery and COD above ₹249 (+₹9 COD fee).',
    ],
    relatedCategories: [
      { slug: 'gifting', label: 'Curated Gifting' },
      { slug: 'shawls-and-weaves', label: 'Shawls & Handlooms' },
      { slug: 'dry-fruit-and-nuts', label: 'Dry Fruit & Nuts' },
    ],
    faqs: [
      {
        question: 'Do Dear Hills crochet flower pots and bouquets need watering or sunlight?',
        answer:
          'No. Crochet pots (from ₹145) and yarn bouquets (from ₹185) are crafted from knitted yarn with no live plants or damp soil—just brush off surface dust gently with a soft dry brush.',
      },
      {
        question: 'Can floral beaded party handbags and cotton totes fit everyday phones?',
        answer:
          'Yes. Totes like the Handwoven Cotton Macrame Bag (₹232) carry notebooks and wallets, while zippered beaded party handbags (₹647–₹732) and canvas slings (₹228+) hold standard smartphones securely.',
      },
      {
        question: 'What are the shipping and Cash on Delivery rules for handmade crafts?',
        answer:
          'Affiliated handmade craft items ship across India at ₹19 flat Own Delivery per item. Orders reaching ₹249+ unlock Cash on Delivery (+₹9 COD fee) alongside UPI and cards.',
      },
    ],
  },
  gifting: {
    slug: 'gifting',
    sectionHeading: 'Choosing Lasting Birthday & Occasion Gifts on Dear Hills',
    highlights: [
      'Lasting crochet desk flower pots (from ₹145), Positive Penguins & teddy keychains (₹201–₹321), handmade bunnies & bow-tie teddy bears (₹361–₹592), and gift-boxed bouquets (from ₹185) suited for birthdays & housewarmings.',
      'Ready-to-gift bouquets including the Pink Tulip Happy Birthday Topper Bouquet (₹550) and 6-stem crochet rose bunches (₹413–₹448) that stay bright on shelves year-round.',
      'Pair any mini bouquet or keychain with a beaded pearl handbag (₹396–₹732), winter wool shawl, or 1 kg Chamba Kagzi walnuts to unlock Cash on Delivery above ₹249.',
    ],
    relatedCategories: [
      { slug: 'crafts-and-handicrafts', label: 'Handmade Crafts & Crochet' },
      { slug: 'shawls-and-weaves', label: 'Winter Shawls & Stoles' },
      { slug: 'dry-fruit-and-nuts', label: 'Chamba Kagzi Walnuts' },
    ],
    faqs: [
      {
        question: 'Which crochet item arrives in a gift box or wrapper right out of the parcel?',
        answer:
          'Gift-ready picks include the Pastel Crochet Flower Bouquet in a ribbon-tied keepsake box (₹202), Knitted Pink & White Daisy Gift Box Bouquet (₹214), Pink Tulip Happy Birthday Topper Bouquet (₹550), and Wrapped Blue Daisy Bouquet (₹671).',
      },
      {
        question: 'Are handmade birthday or return gifts under ₹250 available on Dear Hills?',
        answer:
          'Yes. Mini knitted pink flower pots (₹145), evil eye woven keychains (₹155–₹198), daisy & lavender mini bouquets (₹185), sunflower keychain pairs (₹198), boxed pastel bouquets (₹202), pearl sunflower straps (₹204), and lavender tulip stems (₹239) all sit under ₹250.',
      },
      {
        question: 'Can I send a gift directly to a friend’s address in another city?',
        answer:
          'Yes. Enter your friend’s delivery PIN code and reachable mobile number at checkout, and pay online via UPI or card so the recipient receives the parcel directly at their door.',
      },
    ],
  },
  'shawls-and-weaves': {
    slug: 'shawls-and-weaves',
    sectionHeading: 'How to Compare Winter Shawls, Stoles & Border Weaves',
    highlights: [
      'Full-length 200 × 100 cm wool shawls give dual-shoulder coverage for sarees, kurtas, and evening gatherings.',
      'Structured winter stoles — including our Classic Black Woven Winter Stole (₹471, 300 g jacquard with tassels) — sit neatly along coats, kurtas, and festive sarees without bulky folding.',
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
        question: 'Which black winter stole works best for office coats, kurtas, or evening sarees?',
        answer:
          'The Dear Hills Select Classic Black Woven Winter Stole (₹471) offers a 300 g tone-on-tone jacquard wool weave with tassel trim in adult free size, pairing cleanly with coats, kurtas, and festive sarees. For full shoulder coverage, pick the Classic Black Wool Winter Shawl (₹352).',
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
      'Backed by 7-day return support and transparent ₹29 shipping (free at ₹399+ for standard courier orders).',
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
          'Yes. Priced at ₹814 (above the ₹399 free standard shipping threshold and ₹249 COD threshold), it qualifies for free standard delivery and Cash on Delivery (+₹9 COD fee if chosen).',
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
        question: 'Where can I buy fresh Himachal mountain apples and Kangra oranges online in India?',
        answer:
          'Order directly from Dear Hills: Kinnaur Royal Gala Apples 2 kg (₹499), Himachal Fresh Red Apples Orchard Box (₹600), and Kangra Fresh Santra Mandarin Oranges 2 kg (₹429) ship pan-India in cushioned ventilated cartons with free standard delivery at ₹399+ and COD over ₹249.',
      },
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
