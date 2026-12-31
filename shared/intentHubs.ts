import { EXTRA_INTENT_HUBS } from './intentHubs2.js';
import { FESTIVAL_INTENT_HUBS_3 } from './intentHubs3.js';

export type IntentHubKind = 'gifts' | 'gifts-for' | 'collections' | 'cities';

export interface HubFaq {
  question: string;
  answer: string;
}

export interface HubMatchRule {
  maxPricePaise?: number;
  minPricePaise?: number;
  categorySlugs?: string[];
  includeKeywords?: string[];
  excludeKeywords?: string[];
  includeSlugs?: string[];
}

export interface IntentHub {
  kind: IntentHubKind;
  slug: string;
  path: string;
  groupLabel: string;
  eyebrow: string;
  label: string;
  h1: string;
  seoTitle: string;
  metaDescription: string;
  heroImage: string;
  heroAlt: string;
  intro: string;
  buyingGuide: Array<{ heading: string; body: string }>;
  faqs: HubFaq[];
  match: HubMatchRule;
  relatedHubPaths: string[];
  relatedBlogSlugs: string[];
  priority: string;
  cityMeta?: {
    cityName: string;
    stateLabel: string;
    transitDays: string;
    giftingNote: string;
  };
}

export interface HubProductCandidate {
  slug: string;
  name: string;
  categorySlug: string;
  pricePaise: number;
  shortDescription?: string | null;
}

export const INTENT_HUBS: IntentHub[] = [
  // =========================================================================
  // 1. BUDGET GIFT HUBS (/gifts/under-*)
  // =========================================================================
  {
    kind: 'gifts',
    slug: 'under-199',
    path: '/gifts/under-199',
    groupLabel: 'By Budget',
    eyebrow: 'Budget Gifts · Under ₹199',
    label: 'Under ₹199',
    h1: 'Handmade Gifts Under ₹199 in India',
    seoTitle: 'Handmade Gifts Under ₹199 India | Dear Hills',
    metaDescription:
      'Shop cute handmade crochet flower pots (₹145), evil eye keychains (₹155), owl hangings & mini bouquets under ₹199 on Dear Hills. Fast pan-India delivery.',
    heroImage: '/images/handmade/pink-crochet-flower-bouquet-pot-1.jpg',
    heroAlt: 'Pink handmade knitted crochet flower pot gift under ₹199 in India',
    intro:
      'Thoughtful gifting does not need a steep price tag. Explore handcrafted crochet desk flower pots, daisy mini bouquets, sunflower & evil eye keychains, and owl wall hangings—every single pick priced at ₹199 or less.',
    buyingGuide: [
      {
        heading: 'Best Picks Under ₹199 for Desk, Bags & Return Gifts',
        body: 'Start with our Pink Knitted Crochet Flower Pot (₹145) for study desks, Colourful Owl Evil Eye Wall Hangings (₹150 for a set of 2) for doorways, or Crochet Evil Eye & Sunflower Keychains (₹155–₹198) for backpacks and car mirrors. Every item packs cleanly for individual or bulk gifting.',
      },
      {
        heading: 'How to Unlock Extra Discounts & Cash on Delivery',
        body: 'Combine any two pieces under ₹199 to cross ₹249 and unlock Cash on Delivery (+₹9 COD fee), or cross ₹299 to apply WELCOME10 for 10% off. Orders ₹399+ qualify for free standard courier delivery across India.',
      },
    ],
    faqs: [
      {
        question: 'Which handmade gifts on Dear Hills are under ₹199?',
        answer:
          'You can choose from knitted crochet flower pots (₹145), owl evil eye wall hanging sets (₹150–₹177), crochet evil eye keychains (₹155–₹198), daisy-lavender mini bouquets (₹185), strawberry curtain tiebacks (₹198), and sunflower keychain pairs (₹198).',
      },
      {
        question: 'Can I buy under-₹199 gifts with Cash on Delivery?',
        answer:
          'Cash on Delivery unlocks when your order subtotal after discounts exceeds ₹249 (+₹9 COD fee). Simply pair two items under ₹199 in one bag to enable COD at checkout.',
      },
      {
        question: 'Are under-₹199 crochet gifts suitable for wedding or birthday return gifts?',
        answer:
          'Yes! Mini flower pots, keychains, and evil eye hangings are lightweight, durable, and popular as return gifts. Visit /bulk-orders or WhatsApp +91 9317932859 for larger quantities.',
      },
    ],
    match: { maxPricePaise: 19900 },
    relatedHubPaths: ['/gifts/under-299', '/gifts/under-499', '/gifts/wedding-return-gifts', '/collections/crochet-keychains', '/bulk-orders'],
    relatedBlogSlugs: ['handmade-return-gifts-under-300-500-india', 'crochet-evil-eye-keychains-sunflower-bag-charms-guide-india', 'crochet-flower-bouquet-price-india-under-200-500'],
    priority: '0.85',
  },
  {
    kind: 'gifts',
    slug: 'under-299',
    path: '/gifts/under-299',
    groupLabel: 'By Budget',
    eyebrow: 'Budget Gifts · Under ₹299',
    label: 'Under ₹299',
    h1: 'Handmade Gifts Under ₹299 — Bouquets, Bags & Shawls',
    seoTitle: 'Handmade Gifts Under ₹299 Online India | Dear Hills',
    metaDescription:
      'Explore crochet rose bouquets, heart teddy boxes, macrame bags, winter mufflers, Himachali topis & shawls under ₹299. COD over ₹249 & 7-day returns.',
    heroImage: '/images/handmade/heart-love-gift-box-teddy-roses-kaashvi-1.jpg',
    heroAlt: 'Heart-shaped red love gift box with teddy bear and roses under ₹299',
    intro:
      'From ₹145 crochet flower pots and ₹209 heart-shaped rose & teddy boxes to ₹216 woven winter shawls, ₹225 wool mufflers, ₹274 Himachali topis, and ₹288 sunflower crochet sling bags—this is our highest-value gifting shelf under ₹299.',
    buyingGuide: [
      {
        heading: 'Most Popular Categories Under ₹299',
        body: 'Under ₹299 covers both handmade forever gifts (pastel flower boxes, crimson woollen roses, cotton macrame totes, positive penguin plushies) and Himalayan-style winter essentials (border topis, wool mufflers, ethnic-border shawls). Every listing shows honest material composition and sourcing notes before checkout.',
      },
      {
        heading: 'COD & Coupon Eligibility',
        body: 'Items priced above ₹249 qualify straight away for Cash on Delivery (+₹9 COD fee)—including our sunflower crossbody sling bag, boho macrame bags, Himachali caps, and positive penguin plush. At ₹299+, code WELCOME10 takes 10% off your cart.',
      },
    ],
    faqs: [
      {
        question: 'Can I pay COD on gifts under ₹299?',
        answer:
          'Yes! Any eligible order strictly over ₹249 (₹250–₹299 and above) qualifies for Cash on Delivery with a ₹9 COD handling fee, plus UPI, cards, and netbanking via Razorpay.',
      },
      {
        question: 'What winter gifts are under ₹299?',
        answer:
          'Choose from our Cream Acrylic Ethnic Border Shawl (₹216), Men’s Cream Wool Muffler (₹225), Unisex Beige Embroidered Muffler (₹236), Himalayan Pattern Muffler (₹244), Himalayan Border Topi (₹274), and Ethnic Pattern Cap (₹286).',
      },
      {
        question: 'Do under-₹299 items come with returns?',
        answer:
          'Eligible unused items in original packaging can be returned within 7 days of delivery. Check each product page for exact return and sourcing terms.',
      },
    ],
    match: { maxPricePaise: 29900 },
    relatedHubPaths: ['/gifts/under-199', '/gifts/under-499', '/gifts/valentines', '/gifts/wedding-return-gifts', '/offers'],
    relatedBlogSlugs: ['valentine-day-crochet-gift-ideas-under-500-india', 'handmade-return-gifts-under-300-500-india', 'winter-shawls-mufflers-himachali-caps-under-500-guide'],
    priority: '0.88',
  },
  {
    kind: 'gifts',
    slug: 'under-499',
    path: '/gifts/under-499',
    groupLabel: 'By Budget',
    eyebrow: 'Most Popular · Under ₹499',
    label: 'Under ₹499',
    h1: 'Handmade Gifts Under ₹499 in India — Everlasting Bouquets & Hampers',
    seoTitle: 'Handmade Gifts Under ₹499 India | Dear Hills',
    metaDescription:
      'Shop 6-rose crochet bouquets, chick gift hampers, pearl satin roses, teddies, wool shawls & Kinnaur apples under ₹499. COD over ₹249 + WELCOME10.',
    heroImage: '/images/handmade/knitted-red-crochet-6-roses-bouquet-1.jpg',
    heroAlt: 'Handmade knitted red crochet six-rose bouquet under ₹499',
    intro:
      'Our bestseller price range for birthdays, Valentine’s Day, anniversaries, and housewarmings. Browse 6-rose crochet bouquets, pink tulip & lily forever wraps, chick-and-flower gift hampers, knitted teddies, beaded heart purses, wool winter shawls, Kangra oranges, and Kinnaur apples—all under ₹499.',
    buyingGuide: [
      {
        heading: 'Why ₹300–₹499 Is the Sweet Spot for Handmade Gifting',
        body: 'In this range, gifts feel substantial and display-ready: six-stem rose bouquets (₹413–₹448), satin pearl rose wraps (₹300), 7-piece sunflower accessory gift boxes (₹388), 20 cm overall-wearing crochet teddy bears (₹482), and curated wool winter shawls (₹308–₹471). Almost every product here unlocks Cash on Delivery automatically.',
      },
      {
        heading: 'Save More With Dear Hills Coupons',
        body: 'Apply WELCOME10 at checkout for 10% off orders ₹299+. Pairing a bouquet with a flower pot or keychain crosses ₹599 to unlock VALENTINE15 (15% off through 15 Feb 2027).',
      },
    ],
    faqs: [
      {
        question: 'Which bouquets are under ₹499 on Dear Hills?',
        answer:
          'Top bouquets under ₹499 include Pink Satin Rose Bouquet with Pearl Wrap (₹300), Set of 3 Pink & Cream Roses (₹395), Red/Pink/White 6-Rose Bunch (₹413), Crimson Red 6-Rose Bouquet (₹448), and Pink Tulip & Lily Forever Bouquet (₹465).',
      },
      {
        question: 'Are Kinnaur apples and Kangra oranges under ₹499?',
        answer:
          'Yes! Our 2 kg Kangra Fresh Santra Mandarin box (₹429) and 2 kg Kinnaur Royal Gala Apple orchard box (₹499) both sit within this budget range.',
      },
      {
        question: 'Does WELCOME10 work on gifts under ₹499?',
        answer:
          'Yes, any order ₹299 and above qualifies for 10% off with code WELCOME10—and orders staying above ₹249 after discount remain eligible for Cash on Delivery.',
      },
    ],
    match: { maxPricePaise: 49900 },
    relatedHubPaths: ['/gifts/under-299', '/gifts/under-999', '/gifts/valentines', '/gifts/birthday', '/collections/crochet-bouquets'],
    relatedBlogSlugs: ['valentine-day-crochet-gift-ideas-under-500-india', 'crochet-flower-bouquet-price-india-under-200-500', 'winter-shawls-mufflers-himachali-caps-under-500-guide'],
    priority: '0.9',
  },
  {
    kind: 'gifts',
    slug: 'under-999',
    path: '/gifts/under-999',
    groupLabel: 'By Budget',
    eyebrow: 'Premium Value · Under ₹999',
    label: 'Under ₹999',
    h1: 'Curated Handmade & Himalayan Gifts Under ₹999',
    seoTitle: 'Handmade & Himalayan Gifts Under ₹999 | Dear Hills',
    metaDescription:
      'Discover pearl beaded party handbags, 44 cm crochet teddies, Kullu-style shawls, winter jackets & Chamba Kagzi walnuts under ₹999. 15% off ₹599+.',
    heroImage: '/images/handmade/pink-floral-crystal-pearl-handbag-1.jpg',
    heroAlt: 'Pink floral crystal and pearl beaded party handbag under ₹999',
    intro:
      'Looking for a memorable anniversary, wedding, or winter gift under ₹1,000? This curated collection brings together our finest handcrafted pieces—crystal-pearl beaded handbags, 44 cm white crochet teddies, gift-wrapped blue daisy bouquets, Kullu-style winter shawls, hooded jackets, and Chamba thin-shell Kagzi walnuts.',
    buyingGuide: [
      {
        heading: 'Unlock 15% Off + Free Standard Shipping',
        body: 'Orders at ₹599+ qualify for VALENTINE15 (15% off, max discount ₹300) and orders at ₹399+ unlock free standard courier shipping across India—making a ₹649 walnut box, ₹718 pearl party bag, or ₹814 winter jacket far sharper value than mall pricing.',
      },
      {
        heading: 'Mix Himalayan Heritage With Handmade Keepsakes',
        body: 'Every product clearly states whether it is a verified Himachal Pradesh orchard harvest (like Chamba Kagzi walnuts and Kinnaur apples) or curated from an affiliated Indian craft studio (like beaded handbags and crochet plushies).',
      },
    ],
    faqs: [
      {
        question: 'What is the best gift under ₹999 on Dear Hills?',
        answer:
          'Top picks include Chamba Kagzi Walnuts 1 kg (₹649), Kullu-Style Woven Winter Shawl (₹625), Gift-Wrapped Blue Daisy Bouquet (₹671), Pink Pearl Beaded Party Handbag (₹718), and Hooded Women’s Winter Jacket (₹814).',
      },
      {
        question: 'Is shipping free under ₹999?',
        answer:
          'Standard courier shipping is free on orders ₹399 and above after discounts (flat ₹29 below ₹399).',
      },
      {
        question: 'What discount applies at ₹599–₹999?',
        answer:
          'Use code VALENTINE15 for 15% off orders ₹599+ (valid through 15 February 2027), or WELCOME10 for 10% off orders ₹299+.',
      },
    ],
    match: { maxPricePaise: 99900 },
    relatedHubPaths: ['/gifts/under-499', '/gifts/anniversary', '/gifts/winter-gifts', '/collections/crochet-and-beaded-bags', '/offers'],
    relatedBlogSlugs: ['handmade-beaded-pearl-handbags-crochet-purses-potli-guide-india', 'meaningful-himachali-winter-gift-ideas-shawls-caps-walnuts', 'chamba-kagzi-walnuts-kinnaur-apples-nutrition-buying-guide'],
    priority: '0.86',
  },

  // =========================================================================
  // 2. OCCASION GIFT HUBS (/gifts/*)
  // =========================================================================
  {
    kind: 'gifts',
    slug: 'valentines',
    path: '/gifts/valentines',
    groupLabel: 'By Occasion',
    eyebrow: 'Valentine’s Week 2027 · 15% Off ₹599+',
    label: "Valentine's Day",
    h1: "Valentine's Day Gifts India — Forever Crochet Roses & Plushies",
    seoTitle: "Valentine's Day Crochet Gifts India | Dear Hills",
    metaDescription:
      "Shop Valentine's Week forever crochet rose bouquets, heart teddy boxes, beaded heart bags & plushies from ₹145. Use VALENTINE15 (15% off ₹599+) + COD.",
    heroImage: '/images/handmade/handmade-pink-rose-pearl-net-bouquet-1.jpg',
    heroAlt: "Handmade pink satin rose bouquet with pearl wrap for Valentine's Day",
    intro:
      "Give flowers that never wilt after February 14. Explore Rose Day forever bouquets, Propose Day keepsake stems, Teddy Day crochet plushies, heart-shaped rose & teddy gift boxes, and dark-pink beaded heart handbags—starting at ₹145 with pan-India delivery and Cash on Delivery over ₹249.",
    buyingGuide: [
      {
        heading: 'Plan All 7 Days of Valentine’s Week (Feb 7–14)',
        body: 'Pair a Pink Satin Rose Bouquet (₹300) or Crimson 6-Rose Bouquet (₹448) for Rose Day, a Lavender & White 2-Rose Set (₹242) for Propose Day, a 20 cm Teddy Bear Plushie (₹482) or White 44 cm Bear (₹511) for Teddy Day, and a Beaded Mini Heart Handbag (₹396–₹533) for Valentine’s Day.',
      },
      {
        heading: 'Coupon Codes & Safe Dispatch Dates',
        body: 'Apply WELCOME10 for 10% off ₹299+ or VALENTINE15 for 15% off ₹599+ (valid through 15 February 2027). Because pan-India transit averages 3–7 working days after dispatch, we recommend ordering by 1–5 February for comfortable delivery before Rose Day & Valentine’s Day.',
      },
    ],
    faqs: [
      {
        question: 'When should I order Valentine’s gifts for delivery across India?',
        answer:
          'Standard delivery takes 3–7 working days after dispatch from our hubs. Place orders around 1–5 February for safe arrival before Rose Day (Feb 7) and Valentine’s Day (Feb 14).',
      },
      {
        question: 'Is Cash on Delivery available on Valentine’s Day crochet gifts?',
        answer:
          'Yes! Orders strictly over ₹249 after discounts support Cash on Delivery (+₹9 COD fee). Online UPI, cards, and netbanking are also supported via Razorpay.',
      },
      {
        question: 'Which discount code gives the highest savings for Valentine hampers?',
        answer:
          'Use VALENTINE15 for 15% off orders ₹599 and above (max discount ₹300). For carts between ₹299 and ₹598, use WELCOME10 for 10% off.',
      },
    ],
    match: {
      includeKeywords: ['rose', 'tulip', 'heart', 'teddy', 'love', 'bouquet', 'bunny', 'penguin', 'chick', 'hamper', 'lily', 'lavender', 'flower pot', 'gift box'],
      excludeKeywords: ['mat', 'curtain', 'toran', 'owl'],
    },
    relatedHubPaths: ['/gifts/for/girlfriend', '/gifts/for/her', '/gifts/for/him', '/gifts/under-499', '/collections/crochet-bouquets', '/collections/crochet-plushies'],
    relatedBlogSlugs: ['valentine-day-crochet-gift-ideas-under-500-india', 'rose-day-crochet-rose-bouquet-gifts-india', 'valentine-week-2027-complete-date-list-gift-guide', 'long-distance-valentine-gifts-pan-india-delivery'],
    priority: '0.92',
  },
  {
    kind: 'gifts',
    slug: 'birthday',
    path: '/gifts/birthday',
    groupLabel: 'By Occasion',
    eyebrow: 'Birthday Edit · Ready to Gift',
    label: 'Birthday Gifts',
    h1: 'Handmade Birthday Gifts Online in India',
    seoTitle: 'Handmade Birthday Gifts India (₹145+) | Dear Hills',
    metaDescription:
      'Shop Happy Birthday tulip bouquets, crochet chick hampers, sunflower bags, plushies & pearl purses from ₹145. Pan-India shipping, COD > ₹249 & 7-day returns.',
    heroImage: '/images/handmade/pink-pipe-cleaner-tulip-birthday-bouquet-1.jpg',
    heroAlt: 'Handmade pink tulip bouquet with Happy Birthday topper on Dear Hills',
    intro:
      'Make birthdays last longer than cake and balloons. Choose from our Happy Birthday-topped pink tulip bouquet, 7-piece sunflower gift boxes, cheerful crochet plushies, desk flower pots, and everyday crossbody sling bags—thoughtfully curated from ₹145.',
    buyingGuide: [
      {
        heading: 'Ready-to-Open Gift Boxes vs. Wearable Keepsakes',
        body: 'For instant unboxing joy, pick the Pink Tulip Bouquet with Happy Birthday Topper (₹550), Red/Yellow Chick Gift Hampers (₹334–₹378), or Sunflower Accessories 7-Pc Gift Box (₹388). For friends who love daily utility, choose a Pink Sunflower Sling Bag (₹288), Cotton Macrame Tote (₹232), or Positive Penguin Desk Toy (₹274–₹321).',
      },
      {
        heading: 'Fast Guest Checkout & Direct Support',
        body: 'No account password is required—checkout in under a minute as a guest with UPI, card, netbanking, or Cash on Delivery over ₹249. Need help choosing a gift before ordering? Message us directly on WhatsApp (+91 9317932859).',
      },
    ],
    faqs: [
      {
        question: 'Do you have a bouquet with a Happy Birthday topper?',
        answer:
          'Yes! Our Handmade Pink Tulip Bouquet with Happy Birthday Topper (₹550) arrives ready for gifting and qualifies for both WELCOME10 and Cash on Delivery.',
      },
      {
        question: 'What are the best birthday gifts for friends under ₹400?',
        answer:
          'Popular choices include the Positive Penguin Crochet Plush (₹274–₹321), Pink Chick & Bouquet Gift Hamper (₹334), 7-Pc Sunflower Gift Box (₹388), and Pink Satin Rose Bouquet (₹300).',
      },
      {
        question: 'Can I return a birthday gift if needed?',
        answer:
          'Unused, unopened items in original packaging are eligible for returns within 7 days of delivery.',
      },
    ],
    match: {
      includeKeywords: ['birthday', 'hamper', 'gift box', 'bouquet', 'penguin', 'teddy', 'chick', 'bunny', 'sling', 'purse', 'handbag', 'sunflower', 'daisy', 'tulip', 'flower pot', 'shawl'],
    },
    relatedHubPaths: ['/gifts/for/friends', '/gifts/for/her', '/gifts/under-499', '/collections/gift-hampers-and-boxes', '/offers'],
    relatedBlogSlugs: ['handmade-birthday-gift-ideas-crochet-flowers-bags-india', 'crochet-birthday-flower-bouquets-anniversary-gifts-under-600-india', 'forever-crochet-flower-bouquets-roses-tulips-gifting-guide-india'],
    priority: '0.88',
  },
  {
    kind: 'gifts',
    slug: 'anniversary',
    path: '/gifts/anniversary',
    groupLabel: 'By Occasion',
    eyebrow: 'Anniversary Keepsakes · Lasts for Years',
    label: 'Anniversary Gifts',
    h1: 'Handmade Anniversary Gifts in India — Roses, Bags & Shawls',
    seoTitle: 'Handmade Anniversary Gifts Online India | Dear Hills',
    metaDescription:
      'Celebrate with forever crochet rose bouquets, pearl beaded party purses, wool shawls & Chamba walnut boxes on Dear Hills. Free ship ₹399+ & COD > ₹249.',
    heroImage: '/images/handmade/crochet-red-pink-white-rose-bouquet-6-1.jpg',
    heroAlt: 'Handmade red pink and white knitted crochet rose bunch for anniversaries',
    intro:
      'Celebrate milestones with tactile gifts that stay on display long after the dinner table clears. Pair a six-rose crochet bouquet with a pearl beaded handbag, classic black woollen shawl, or a 1 kg box of Chamba thin-shell Kagzi walnuts.',
    buyingGuide: [
      {
        heading: 'Timeless Pairings for Couples',
        body: 'For wives and partners, pair our Crimson 6-Rose Crochet Bouquet (₹448) or Gift-Wrapped Blue Daisy Bouquet (₹671) with a Pink Floral Crystal & Pearl Party Handbag (₹718) or Rosy Red Floral Beaded Handbag (₹647). For husbands or parents, explore our Classic Black Wool Shawl (₹352), Kullu-Style Shawl (₹625), and Chamba Kagzi Walnuts (₹649).',
      },
      {
        heading: 'Honest Sourcing & Premium Value',
        body: 'Every listing clearly names whether it comes from our Himalayan orchard partners or affiliated Indian handmade studios. Orders ₹599+ save 15% with VALENTINE15, and ₹399+ unlock free standard shipping.',
      },
    ],
    faqs: [
      {
        question: 'What anniversary gifts look premium under ₹750?',
        answer:
          'Top picks include the Gift-Wrapped Blue Daisy Bouquet (₹671), Maroon Round Crochet Sling Bag with Gold Chain (₹660), Rosy Red Beaded Handbag (₹647), Kullu-Style Winter Shawl (₹625), and Pink Pearl Top-Handle Purse (₹716).',
      },
      {
        question: 'How long do crochet anniversary bouquets last?',
        answer:
          'Unlike cut flowers that fade within days, knitted yarn and satin bouquets retain their colour and shape for years when kept dry and dusted lightly.',
      },
      {
        question: 'Can I place an anniversary gift for a different city address?',
        answer:
          'Yes—we deliver pan-India. Just enter the recipient’s full delivery address and reachable 10-digit mobile number at checkout.',
      },
    ],
    match: {
      includeKeywords: ['rose', 'bouquet', 'pearl', 'beaded', 'heart', 'shawl', 'stole', 'walnut', 'tulip', 'lily', 'daisy', 'chain', 'maroon'],
      excludeKeywords: ['keychain', 'mat', 'owl'],
    },
    relatedHubPaths: ['/gifts/valentines', '/gifts/for/her', '/gifts/for/mom', '/gifts/under-999', '/collections/crochet-and-beaded-bags'],
    relatedBlogSlugs: ['crochet-birthday-flower-bouquets-anniversary-gifts-under-600-india', 'handmade-beaded-pearl-handbags-crochet-purses-potli-guide-india', 'how-to-choose-winter-shawl-or-stole-india-guide'],
    priority: '0.86',
  },
  {
    kind: 'gifts',
    slug: 'wedding-return-gifts',
    path: '/gifts/wedding-return-gifts',
    groupLabel: 'By Occasion',
    eyebrow: 'Wedding, Mehendi & Haldi Favors',
    label: 'Wedding Return Gifts',
    h1: 'Handmade Wedding Return Gifts Under ₹300 in India',
    seoTitle: 'Wedding Return Gifts Under ₹300 India | Dear Hills',
    metaDescription:
      'Shop handmade potli bags, evil eye charms, owl wall hangings, crochet flower pots & mini bouquets under ₹300 for wedding favors. Bulk quotes available.',
    heroImage: '/images/handmade/crochet-potli-pink-brown-flower.jpg',
    heroAlt: 'Handmade pink crochet drawstring potli bag ideal for wedding return gifts',
    intro:
      'Skip disposable plastic favors. Explore lightweight, handcrafted return gifts guests actually keep—crochet drawstring potlis, evil eye charms, sunflower keychains, desk flower pots, and owl wall hangings priced mostly under ₹300, with custom bulk quotes directly from Kangra.',
    buyingGuide: [
      {
        heading: 'Most Ordered Favor Ideas by Event',
        body: 'For Mehendi & Haldi, choose Sunshine Yellow Beaded Rope Mini Purses, Sunflower Keychain Packs, or Pink Crochet Potli Bags (₹239). For receptions & housewarmings, pick Knitted Flower Pots (₹145), Owl Evil Eye Hanging Sets (₹150–₹177), or Daisy & Lavender Mini Bouquets (₹185).',
      },
      {
        heading: 'Ordering 15, 50 or 200+ Pieces?',
        body: 'Before placing a bulk wedding order, visit our Bulk Orders desk (/bulk-orders), message +91 9317932859 on WhatsApp, or email anshuar9065@gmail.com with the item, quantity, and delivery PIN code so we confirm exact stock, lead time, and dispatch pricing upfront.',
      },
    ],
    faqs: [
      {
        question: 'Can I order wedding return gifts in bulk on Dear Hills?',
        answer:
          'Yes! Share the product name(s), approximate quantity, and city/PIN code on WhatsApp (+91 9317932859) or email anshuar9065@gmail.com to confirm stock, timelines, and custom quotes before ordering.',
      },
      {
        question: 'Which wedding return gifts are under ₹200 per piece?',
        answer:
          'Popular under-₹200 picks include Pink Knitted Flower Pot (₹145), Colourful Owl Evil Eye Hanging Set (₹150), Evil Eye Round Tassel Keychain (₹155), Mustard Crochet Owl Hanging (₹170), and Daisy & Lavender Mini Bouquet (₹185).',
      },
      {
        question: 'Where are Dear Hills bulk inquiries handled from?',
        answer:
          'Our support and primary dispatch desk operates from Jaisinghpur, District Kangra, Himachal Pradesh 176095, India.',
      },
    ],
    match: {
      maxPricePaise: 32000,
      includeKeywords: ['potli', 'keychain', 'owl', 'evil eye', 'nazar', 'flower pot', 'mini bouquet', 'daisy', 'mat', 'basket', 'muffler', 'shawl', 'topi', 'tote'],
    },
    relatedHubPaths: ['/bulk-orders', '/gifts/under-199', '/gifts/under-299', '/collections/crochet-keychains', '/gifts/housewarming'],
    relatedBlogSlugs: ['bulk-wedding-return-gifts-under-300-india-guide', 'handmade-return-gifts-under-300-500-india', 'handmade-crochet-flower-pots-door-torans-home-decor-india'],
    priority: '0.88',
  },
  {
    kind: 'gifts',
    slug: 'housewarming',
    path: '/gifts/housewarming',
    groupLabel: 'By Occasion',
    eyebrow: 'Home Decor & Griha Pravesh',
    label: 'Housewarming',
    h1: 'Handmade Housewarming Gifts & Crochet Home Decor India',
    seoTitle: 'Handmade Housewarming Gifts India | Dear Hills',
    metaDescription:
      'Shop woolen flower door torans, evil eye wall hangings, crochet flower pots, floor mats, sunflower baskets & Chamba walnuts for housewarmings.',
    heroImage: '/images/handmade/handmade-woolen-flower-heart-toran-1.jpg',
    heroAlt: 'Handmade woolen flower and heart decorative door toran for housewarming',
    intro:
      'Welcome someone into a new home with colourful, hand-finished pieces that brighten doorways, shelves, and living rooms—woolen flower torans, Greek evil eye hangings, coiled sunflower storage baskets, knitted flower pots, floral door mats, and Chamba Kagzi walnuts.',
    buyingGuide: [
      {
        heading: 'Decor That Fits Indian Entryways & Living Rooms',
        body: 'Pair a Handmade Woolen Flower & Heart Door Toran (₹351) with Colourful Owl Evil Eye Hangings (₹150–₹177) for the front door, and brighten side tables with Crochet Tulip (₹238), Sunflower (₹224), or Evil Eye Flower Pots (₹290).',
      },
      {
        heading: 'Practical Housewarming Combos',
        body: 'Add a Coiled Rope Sunflower Storage Basket (₹203) or Woolen Floral Floor Mat Set of 2 (₹280), or pair decor with a 1 kg pack of Chamba Kagzi Walnuts (₹649) for a thoughtful food-plus-decor hamper.',
      },
    ],
    faqs: [
      {
        question: 'What are good Griha Pravesh gifts under ₹400?',
        answer:
          'Top picks include Woolen Flower & Heart Door Toran (₹351), Sunflower Curtain Tiebacks Pair (₹340), Crochet Evil Eye Flower Pot (₹290), Woolen Floral Door Mat Set (₹280), and Crochet Sunflower Pot (₹224).',
      },
      {
        question: 'Are handmade yarn torans and flower pots washable?',
        answer:
          'Spot-clean gently or dust with a dry soft brush to keep shapes crisp. Avoid harsh machine washes on structured wire-stem flower pots and beaded torans.',
      },
      {
        question: 'Do housewarming decor orders ship safely across India?',
        answer:
          'Yes—items are cushioned carefully for pan-India courier transit (typically 3–7 working days after dispatch) with 7-day return support if anything arrives damaged.',
      },
    ],
    match: {
      includeKeywords: ['toran', 'wall hanging', 'flower pot', 'pot', 'curtain', 'mat', 'basket', 'evil eye', 'owl', 'walnut', 'tulip plant'],
      excludeKeywords: ['keychain', 'bag charm', 'car'],
    },
    relatedHubPaths: ['/collections/crochet-home-decor', '/gifts/wedding-return-gifts', '/gifts/for/mom', '/gifts/under-499', '/bulk-orders'],
    relatedBlogSlugs: ['handmade-crochet-flower-pots-door-torans-home-decor-india', 'chamba-kagzi-walnuts-kinnaur-apples-nutrition-buying-guide'],
    priority: '0.84',
  },
  {
    kind: 'gifts',
    slug: 'winter-gifts',
    path: '/gifts/winter-gifts',
    groupLabel: 'By Occasion',
    eyebrow: 'Signature Himalayan Winter Edit',
    label: 'Winter Gifts',
    h1: 'Himachali Winter Gifts — Shawls, Mufflers, Caps & Walnuts',
    seoTitle: 'Himachali Winter Gifts: Shawls & Caps | Dear Hills',
    metaDescription:
      'Shop woven winter shawls (₹216+), wool mufflers (₹225+), Himachali topis (₹274+), Kinnaur apples & Chamba Kagzi walnuts. Honest origin & COD over ₹249.',
    heroImage: '/images/select/dh-sel-ksh-01-1.jpg',
    heroAlt: 'Dear Hills Select woven Kullu-style winter shawl',
    intro:
      'Our signature advantage no generic craft portal carries: warm winter shawls, stoles, mufflers, traditional Himachali topis, hooded winter jackets, Kinnaur Royal Gala apples, Kangra Santra oranges, and Chamba thin-shell Kagzi walnuts—all dispatched with clear sourcing disclosures from Jaisinghpur, Kangra (176095).',
    buyingGuide: [
      {
        heading: 'Direct Orchard Harvests vs. Curated Winter Apparel',
        body: 'Orchard produce boxes (Kinnaur apples, Kangra Santra oranges, Chamba Kagzi walnuts) carry verified regional provenance. Shawls, stoles, mufflers, topis, and winter jackets disclose exact fabric composition (wool vs. acrylic) and affiliated Indian hub sourcing transparently.',
      },
      {
        heading: 'Build a Classic Himalayan Winter Hamper',
        body: 'Pair a Kullu-Style Woven Winter Shawl (₹625) with a Chamba Kagzi Walnuts 1 kg pack (₹649) or a Himalayan Border Topi (₹274) and Cream Wool Muffler (₹225)—unlocking HIMALAYA250 (₹250 off ₹1,199+) and free standard courier delivery.',
      },
    ],
    faqs: [
      {
        question: 'Which winter gifts on Dear Hills are verified Himachal orchard produce?',
        answer:
          'Kinnaur Royal Gala Apples (₹499 / 2 kg), Kangra Fresh Santra Mandarin Oranges (₹429 / 2 kg), and Chamba Thin-Shell Kagzi Walnuts (₹649 / 1 kg) carry verified regional provenance.',
      },
      {
        question: 'Does HIMALAYA250 work on winter gift hampers?',
        answer:
          'Yes! Add ₹1,199 or more of shawls, mufflers, caps, walnuts, or handmade gifts and apply HIMALAYA250 at checkout for ₹250 off.',
      },
      {
        question: 'Are winter shawls and caps eligible for COD?',
        answer:
          'Yes—any order over ₹249 after discounts supports Cash on Delivery (+₹9 COD fee).',
      },
    ],
    match: {
      categorySlugs: ['shawls-and-weaves', 'winter-accessories', 'caps-and-headwear', 'womens-winter-clothing', 'dry-fruit-and-nuts', 'fruits-and-fresh-produce'],
    },
    relatedHubPaths: ['/collections/winter-combo-gifts', '/gifts/for/him', '/gifts/for/mom', '/offers', '/himachali-gifts/delhi-ncr'],
    relatedBlogSlugs: ['meaningful-himachali-winter-gift-ideas-shawls-caps-walnuts', 'winter-shawls-mufflers-himachali-caps-under-500-guide', 'himachali-topi-guide-kullu-bushahri-makhmal-caps'],
    priority: '0.9',
  },

  // =========================================================================
  // 3. RECIPIENT GIFT HUBS (/gifts/for/*)
  // =========================================================================
  {
    kind: 'gifts-for',
    slug: 'her',
    path: '/gifts/for/her',
    groupLabel: 'By Recipient',
    eyebrow: 'Curated For Her',
    label: 'Gifts for Her',
    h1: 'Handmade Gifts for Her — Bouquets, Bags & Winter Wraps',
    seoTitle: 'Handmade Gifts for Her India (₹145+) | Dear Hills',
    metaDescription:
      'Find crochet rose bouquets, pearl beaded party bags, potlis, plushies, cozy shawls & winter jackets for her on Dear Hills. COD > ₹249 & 7-day returns.',
    heroImage: '/images/handmade/pink-pearl-beaded-top-handle-purse-1.jpg',
    heroAlt: 'Pink pearl beaded floral top-handle purse gift for her',
    intro:
      'Thoughtful, photo-worthy handmade pieces she will actually use and display—forever rose & tulip bouquets, crystal-pearl beaded handbags, cotton macrame totes, soft crochet bunnies & teddies, classic winter shawls, and our hooded winter jacket.',
    buyingGuide: [
      {
        heading: 'Pick by Her Personal Style',
        body: 'Minimalist & aesthetic? Choose a Lavender & White Crochet Rose Set (₹242) or White Macrame Boho Tote (₹232). Festive & dressed-up? Pick a Pink Pearl Beaded Party Purse (₹716–₹718) or Rosy Red Floral Beaded Handbag (₹647). Cozy homebody? Grab a Positive Penguin Plush (₹274–₹321) and Cream Wool Shawl (₹308).',
      },
      {
        heading: 'Save 10–15% & Send Directly',
        body: 'Apply WELCOME10 (10% off ₹299+) or VALENTINE15 (15% off ₹599+). Checkout straight as a guest with Razorpay or Cash on Delivery (> ₹249).',
      },
    ],
    faqs: [
      {
        question: 'What are the most popular handmade gifts for her under ₹500?',
        answer:
          'Top picks include Pink Satin Rose Bouquet (₹300), Pink Sunflower Crochet Sling Bag (₹288), 6-Rose Crimson Bouquet (₹448), Pink Tulip & Lily Forever Bouquet (₹465), and Cream Wool Winter Shawl (₹308).',
      },
      {
        question: 'Do you sell beaded party handbags for women?',
        answer:
          'Yes! Browse beaded mini heart bags (₹396–₹533), rosy red/green floral beaded totes (₹647–₹732), and pearl crystal party handbags (₹716–₹718).',
      },
      {
        question: 'Can I ship directly to her city with no login required?',
        answer:
          'Yes—our guest checkout ships pan-India without creating a password.',
      },
    ],
    match: {
      includeKeywords: ['bouquet', 'rose', 'tulip', 'daisy', 'handbag', 'purse', 'sling', 'potli', 'tote', 'pearl', 'beaded', 'teddy', 'bunny', 'penguin', 'shawl', 'stole', 'jacket', 'chick', 'hamper', 'heart'],
    },
    relatedHubPaths: ['/gifts/for/girlfriend', '/gifts/for/mom', '/gifts/valentines', '/collections/crochet-and-beaded-bags', '/collections/crochet-bouquets'],
    relatedBlogSlugs: ['valentine-gift-for-girlfriend-wife-india-guide', 'handmade-beaded-pearl-handbags-crochet-purses-potli-guide-india', 'crochet-bag-beaded-pearl-handbag-price-guide-india'],
    priority: '0.88',
  },
  {
    kind: 'gifts-for',
    slug: 'him',
    path: '/gifts/for/him',
    groupLabel: 'By Recipient',
    eyebrow: 'Curated For Him',
    label: 'Gifts for Him',
    h1: 'Thoughtful Gifts for Him — Mufflers, Caps, Shawls & Walnuts',
    seoTitle: 'Gifts for Him: Himachali Caps & Mufflers | Dear Hills',
    metaDescription:
      'Shop wool winter mufflers, Himachali topis, classic black shawls, evil eye keychains, teddy charms & Chamba walnuts for him. Pan-India COD over ₹249.',
    heroImage: '/images/own/dh-own-cmm-04-1.jpg',
    heroAlt: "Men's cream wool winter muffler with geometric border",
    intro:
      'Finding genuinely useful, non-cliché gifts for men under ₹700 is tough. Explore our Himachali border & emerald makhmal topis, woollen neck mufflers, classic black paisley shawls, Chamba Kagzi walnuts, Kinnaur apples, and handmade evil-eye keychains for bikes, keys, and backpacks.',
    buyingGuide: [
      {
        heading: 'Practical Everyday Picks He’ll Actually Wear',
        body: 'Combine our Men’s Cream Wool Winter Muffler (₹225) or Himalayan Pattern Muffler (₹244) with a Himalayan Border Topi (₹274) or Emerald Makhmal Winter Cap (₹619). For fathers and mentors, a Classic Black Wool Shawl (₹352) paired with 1 kg Chamba Kagzi Walnuts (₹649) is hard to beat.',
      },
      {
        heading: 'Fun Under-₹250 Add-Ons',
        body: 'Add a Blue-White Evil Eye Crochet Keychain (₹155) or Rearview Car Mirror Evil Eye Charm (₹239) to push a muffler order past ₹249 for COD or ₹299 for WELCOME10 (10% off).',
      },
    ],
    faqs: [
      {
        question: 'What are good winter gifts for him under ₹500?',
        answer:
          'Top picks include Men’s Cream Wool Muffler (₹225), Unisex Beige Embroidered Muffler (₹236), Himalayan Pattern Muffler (₹244), Himalayan Border Topi (₹274), Ethnic Pattern Cap (₹286), and Classic Black Wool Shawl (₹352).',
      },
      {
        question: 'Do you sell gifts for men besides woollens?',
        answer:
          'Yes—browse Chamba Kagzi Walnuts 1 kg (₹649), Kinnaur Royal Gala Apples 2 kg (₹499), Positive Penguin Desk Toy (₹274–₹321), and Evil Eye Car/Bag Charms (₹155–₹239).',
      },
      {
        question: 'Can I return apparel if the style does not suit him?',
        answer:
          'Eligible unused items in original packaging can be returned within 7 days of delivery.',
      },
    ],
    match: {
      categorySlugs: ['caps-and-headwear', 'winter-accessories', 'shawls-and-weaves', 'dry-fruit-and-nuts', 'fruits-and-fresh-produce'],
      includeKeywords: ['evil eye', 'nazar', 'penguin', 'teddy', 'car rearview'],
      excludeKeywords: ['pink'],
    },
    relatedHubPaths: ['/gifts/winter-gifts', '/gifts/valentines', '/gifts/for/mom', '/collections/winter-combo-gifts', '/offers'],
    relatedBlogSlugs: ['valentine-gift-for-boyfriend-husband-india-guide', 'himachali-topi-guide-kullu-bushahri-makhmal-caps', 'winter-mufflers-stoles-care-and-styling-guide'],
    priority: '0.86',
  },
  {
    kind: 'gifts-for',
    slug: 'girlfriend',
    path: '/gifts/for/girlfriend',
    groupLabel: 'By Recipient',
    eyebrow: 'Romantic & Aesthetic Picks',
    label: 'For Girlfriend',
    h1: 'Cute Handmade Gifts for Girlfriend in India',
    seoTitle: 'Cute Handmade Gifts for Girlfriend India | Dear Hills',
    metaDescription:
      'Surprise her with forever crochet roses, pink tulip bouquets, heart teddy boxes, beaded heart bags & cute chick hampers from ₹145. Use VALENTINE15.',
    heroImage: '/images/handmade/pink-tulip-lily-pipe-cleaner-bouquet-1.jpg',
    heroAlt: 'Handmade pink tulip and lily forever bouquet gift for girlfriend',
    intro:
      'Skip generic chocolates and drooping flowers. Pick forever crochet roses, pearl-wrapped pink satin bouquets, heart-shaped teddy love boxes, red & dark-pink beaded mini heart purses, and cute crochet chick hampers designed to stay on her desk and dresser for years.',
    buyingGuide: [
      {
        heading: 'Most-Loved Combos by Budget',
        body: 'Under ₹300: Heart-Shaped Teddy & 3 Roses Box (₹209), Daisy & Lavender Mini Bouquet (₹185), or Pink Sunflower Sling Bag (₹288). ₹300–₹600: Pink Satin Rose Bouquet (₹300), Crimson 6-Rose Bouquet (₹448), Pink Tulip & Lily Forever Bouquet (₹465), or Red Beaded Mini Heart Handbag (₹396). Build a ₹599+ hamper to take 15% off with VALENTINE15.',
      },
      {
        heading: 'Long-Distance Friendly & Pan-India COD',
        body: 'Non-perishable crochet keepsakes travel across India without wilting or bruising. Place orders as a guest in 60 seconds with UPI, card, or COD over ₹249.',
      },
    ],
    faqs: [
      {
        question: 'Which cute gifts for girlfriend are under ₹350?',
        answer:
          'Top picks include Pink Knitted Flower Pot (₹145), Heart Teddy & 3 Roses Box (₹209), Golden Foil Rose Combo Box (₹234), Pink Sunflower Sling Bag (₹288), Pink Satin Rose Bouquet (₹300), and Pink Chick Gift Hamper (₹334).',
      },
      {
        question: 'Do forever bouquets survive shipping across India?',
        answer:
          'Yes! Unlike fresh flowers, knitted yarn, pipe-cleaner, and satin bouquets never wilt in courier transit and arrive ready to display.',
      },
      {
        question: 'Which coupon code saves the most on a girlfriend hamper?',
        answer:
          'WELCOME10 gives 10% off ₹299+, and VALENTINE15 gives 15% off ₹599+ (valid through 15 February 2027).',
      },
    ],
    match: {
      includeKeywords: ['pink', 'heart', 'rose', 'tulip', 'daisy', 'lavender', 'teddy', 'bunny', 'chick', 'hamper', 'love', 'gift box', 'pearl'],
      excludeKeywords: ['mat', 'curtain', 'toran', 'owl'],
    },
    relatedHubPaths: ['/gifts/valentines', '/gifts/for/her', '/gifts/birthday', '/collections/crochet-bouquets', '/collections/crochet-plushies'],
    relatedBlogSlugs: ['valentine-gift-for-girlfriend-wife-india-guide', 'rose-day-crochet-rose-bouquet-gifts-india', 'teddy-day-handmade-crochet-plushies-gifts-india'],
    priority: '0.88',
  },
  {
    kind: 'gifts-for',
    slug: 'mom',
    path: '/gifts/for/mom',
    groupLabel: 'By Recipient',
    eyebrow: 'Warm, Useful & Handmade',
    label: 'Gifts for Mom',
    h1: 'Thoughtful Gifts for Mom — Shawls, Decor & Orchard Boxes',
    seoTitle: 'Gifts for Mom: Shawls, Decor & Walnuts | Dear Hills',
    metaDescription:
      'Shop soft wool shawls, woven stoles, floral door torans, macrame totes, flower pots & Chamba Kagzi walnuts for mom. Honest origin & pan-India delivery.',
    heroImage: '/images/own/dh-own-ows-01-1.jpg',
    heroAlt: 'Cream wool winter shawl with woven geometric border gift for mom',
    intro:
      'Give Mom something genuinely useful and lovingly made: warm woollen shawls & stoles, pure cotton boho totes, handmade door torans, cheerful knitted desk flower pots, Chamba thin-shell Kagzi walnuts, and fresh Kinnaur Royal Gala apples.',
    buyingGuide: [
      {
        heading: 'Comfort & Kitchen Staples She’ll Appreciate',
        body: 'Combine our Cream Wool Winter Shawl (₹308) or Kullu-Style Woven Winter Shawl (₹625) with Chamba Thin-Shell Kagzi Walnuts 1 kg (₹649) or Kangra Santra Mandarin Oranges 2 kg (₹429) for a warm, wholesome gift box.',
      },
      {
        heading: 'Home & Everyday Utility Picks',
        body: 'Brighten her home with a Woolen Flower & Heart Door Toran (₹351), Coiled Rope Sunflower Storage Basket (₹203), or Set of 2 Woolen Floral Floor Mats (₹280)—plus easy-carry Cotton Macrame Totes (₹232–₹314).',
      },
    ],
    faqs: [
      {
        question: 'What is the best gift combo for mom under ₹1,000?',
        answer:
          'Try a Cream Wool Winter Shawl (₹308) + Woolen Door Toran (₹351) + Sunflower Storage Basket (₹203) — ₹862 before 15% off with VALENTINE15, plus free standard courier delivery.',
      },
      {
        question: 'Are Chamba walnuts and Kinnaur apples verified origin?',
        answer:
          'Yes! Both carry verified regional Himachal Pradesh provenance, distinct from our affiliated Indian studio craft items.',
      },
      {
        question: 'Does Cash on Delivery work on gifts for mom?',
        answer:
          'Yes—orders strictly over ₹249 support Cash on Delivery (+₹9 COD fee) across India.',
      },
    ],
    match: {
      includeKeywords: ['shawl', 'stole', 'toran', 'mat', 'basket', 'tote', 'macrame', 'curtain', 'walnut', 'orange', 'apple', 'flower pot', 'potli', 'beaded bag', 'beaded handbag'],
    },
    relatedHubPaths: ['/gifts/winter-gifts', '/gifts/housewarming', '/gifts/under-999', '/collections/crochet-home-decor', '/collections/winter-combo-gifts'],
    relatedBlogSlugs: ['meaningful-himachali-winter-gift-ideas-shawls-caps-walnuts', 'chamba-kagzi-walnuts-kinnaur-apples-nutrition-buying-guide', 'handmade-crochet-flower-pots-door-torans-home-decor-india'],
    priority: '0.84',
  },
  {
    kind: 'gifts-for',
    slug: 'friends',
    path: '/gifts/for/friends',
    groupLabel: 'By Recipient',
    eyebrow: 'Cute, Affordable & Shareable',
    label: 'Gifts for Friends',
    h1: 'Unique Handmade Gifts for Friends Under ₹400 in India',
    seoTitle: 'Cute Handmade Gifts for Friends India | Dear Hills',
    metaDescription:
      'Pick positive penguin plushies, sunflower & evil eye keychains, daisy mini bouquets, tote bags & gift boxes for friends from ₹145. COD over ₹249.',
    heroImage: '/images/handmade/crochet-grey-penguin-positive-toy-1.jpg',
    heroAlt: 'Grey positive penguin crochet plush with message card gift for friends',
    intro:
      'Celebrate best friends, roommates, college squads, and Secret Santas with uplifting pocket-sized keepsakes—Positive Penguin plushies with encouragement cards, sunflower & evil eye keychains, daisy mini bouquets, boho crossbody bags, and 7-piece gift boxes.',
    buyingGuide: [
      {
        heading: 'Best Friendship Picks by Vibe',
        body: 'Exam or work encouragement? Positive Penguin Crochet Plush with Message Card (₹274–₹321). Aesthetic tote girl? Cotton Macrame Boho Tote (₹232) or Teal Tribal Woven Sling Bag (₹287). Lucky-charm lover? Evil Eye Keychain (₹155–₹229) or Pack of 2 Sunflower Charms (₹198).',
      },
      {
        heading: 'Split a Combo Box Across Your Group',
        body: 'Buying for 2–3 friends together unlocks WELCOME10 (10% off ₹299+), VALENTINE15 (15% off ₹599+), and free standard shipping at ₹399+.',
      },
    ],
    faqs: [
      {
        question: 'Do you sell positive penguin crochet plushies?',
        answer:
          'Yes! Both Grey Positive Penguin (₹274) and Blue Positive Penguin Desk Toy (₹321) come with positive message cards and ship pan-India.',
      },
      {
        question: 'Which friendship gifts are under ₹250?',
        answer:
          'Choose Pink Flower Pot (₹145), Owl Evil Eye Hanging Set (₹150), Evil Eye Tassel Keychain (₹155), Daisy & Lavender Mini Bouquet (₹185), Sunflower Keychain Pack of 2 (₹198), Fluffy Brown Teddy Keychain (₹201), or Daisy Keychain (₹240).',
      },
      {
        question: 'Can I order matching gifts for my whole friend group?',
        answer:
          'Yes—check stock on the product page or message +91 9317932859 on WhatsApp for group orders.',
      },
    ],
    match: {
      includeKeywords: ['penguin', 'keychain', 'bag charm', 'sunflower', 'daisy', 'evil eye', 'tote', 'sling', 'flower pot', 'mini bouquet', 'gift box', 'chick', 'bunny'],
    },
    relatedHubPaths: ['/gifts/under-199', '/gifts/under-299', '/gifts/birthday', '/collections/crochet-keychains', '/collections/crochet-plushies'],
    relatedBlogSlugs: ['crochet-evil-eye-keychains-sunflower-bag-charms-guide-india', 'handmade-birthday-gift-ideas-crochet-flowers-bags-india', 'crochet-vs-pipe-cleaner-vs-real-flower-bouquet-india'],
    priority: '0.84',
  },

  // =========================================================================
  // 4. TIGHT SUBCATEGORY / COLLECTION HUBS (/collections/*)
  // =========================================================================
  {
    kind: 'collections',
    slug: 'crochet-bouquets',
    path: '/collections/crochet-bouquets',
    groupLabel: 'Collections',
    eyebrow: 'Forever Flowers · Hand-Knitted',
    label: 'Crochet Bouquets',
    h1: 'Handmade Crochet Flower Bouquets Online in India',
    seoTitle: 'Crochet Flower Bouquets India (₹185+) | Dear Hills',
    metaDescription:
      'Buy handmade crochet rose, tulip, daisy & satin pearl bouquets from ₹185 on Dear Hills. Everlasting flowers that never wilt. COD > ₹249 & 7-day returns.',
    heroImage: '/images/handmade/knitted-blue-daisy-gift-wrapped-bouquet-1.jpg',
    heroAlt: 'Handmade knitted blue daisy flower bouquet with gift wrapping',
    intro:
      'Everlasting flowers handmade from yarn, satin ribbon, and chenille stems—built to brighten bedside vases, study desks, and gift boxes without ever wilting. Compare single stems (₹217–₹239), mini wraps (₹185–₹241), satin pearl roses (₹300), and full 6-rose & gift-wrapped bouquets (₹413–₹671).',
    buyingGuide: [
      {
        heading: 'How to Pick the Right Bouquet Size & Style',
        body: 'Single & duo stems (₹217–₹242) work beautifully as subtle Propose Day or desk tokens. Mini bouquets (₹185–₹241) slip into gift bags effortlessly. Full 6-rose bunches (₹413–₹448), tulip-lily satin wraps (₹465), birthday-topper tulips (₹550), and blue daisy gift wraps (₹671) stand tall as centerpiece gifts.',
      },
      {
        heading: 'Transparent Sourcing & Care',
        body: 'All crochet & satin flower bouquets are crafted by affiliated Indian handmade studios (clearly distinct from our verified Himachal Pradesh orchard & woollen produce). Keep away from bathroom moisture and dust lightly with a soft dry brush.',
      },
    ],
    faqs: [
      {
        question: 'What is the starting price of a crochet flower bouquet in India on Dear Hills?',
        answer:
          'Mini crochet flower bouquets start at ₹185 (Daisy & Lavender), single wrapped roses at ₹217, pearl-wrapped satin roses at ₹300, and 6-rose knitted bouquets at ₹413–₹448.',
      },
      {
        question: 'Are these real flowers or handmade everlasting flowers?',
        answer:
          'They are handmade everlasting bouquets crafted from knitted yarn, satin ribbon, or chenille stems—they never droop, need zero water, and keep their colour for years.',
      },
      {
        question: 'Do crochet bouquets qualify for Cash on Delivery and coupons?',
        answer:
          'Yes! Bouquets priced over ₹249 qualify for COD (+₹9 fee). Apply WELCOME10 for 10% off ₹299+ or VALENTINE15 for 15% off ₹599+.',
      },
    ],
    match: {
      includeKeywords: ['bouquet', 'rose bunch', 'rose set', 'tulip crochet flower stem', 'flower stem', 'crimson red rose', '6-roses', '6 roses', 'pink-cream-roses'],
      excludeKeywords: ['flower pot', 'keychain', 'hamper', 'gift box'],
    },
    relatedHubPaths: ['/gifts/valentines', '/gifts/birthday', '/gifts/under-499', '/collections/crochet-home-decor', '/collections/gift-hampers-and-boxes'],
    relatedBlogSlugs: ['crochet-vs-pipe-cleaner-vs-real-flower-bouquet-india', 'crochet-flower-bouquet-price-india-under-200-500', 'forever-crochet-flower-bouquets-roses-tulips-gifting-guide-india'],
    priority: '0.9',
  },
  {
    kind: 'collections',
    slug: 'crochet-and-beaded-bags',
    path: '/collections/crochet-and-beaded-bags',
    groupLabel: 'Collections',
    eyebrow: 'Boho Totes, Slings & Party Purses',
    label: 'Crochet & Beaded Bags',
    h1: 'Handmade Crochet Bags, Macrame Totes & Beaded Purses',
    seoTitle: 'Handmade Crochet & Beaded Bags India | Dear Hills',
    metaDescription:
      'Shop cotton macrame totes (₹232+), crochet sling bags (₹288+), potlis & pearl beaded party handbags (₹396–₹757). Pan-India shipping & COD > ₹249.',
    heroImage: '/images/handmade/macrame-cotton-boho-tote-white-1.jpg',
    heroAlt: 'Handwoven cotton macrame boho tote shoulder bag in white',
    intro:
      'Everyday college totes, beach-ready cotton macrame buckets, crochet drawstring potlis, playful sunflower slings, and evening-ready pearl & crystal beaded handbags—all handmade by affiliated Indian studios with honest size and material notes.',
    buyingGuide: [
      {
        heading: 'Everyday Utility vs. Evening Statement Bags',
        body: 'Carry books, bottles, or daily essentials in our Cotton Macrame Boho Tote (₹232), Hand-Knotted Bucket Bag (₹259), or Cream Basket Tote (₹314). Keep hands free with crochet/woven slings (₹228–₹434). Dress up weddings and dinners with Mini Heart Beaded Handbags (₹396–₹533), Maroon Chain Sling (₹660), or Crystal-Pearl Party Purses (₹716–₹757).',
      },
      {
        heading: 'What Fits Inside Each Silhouette',
        body: 'Macrame totes fit daily essentials plus a small notebook; mini heart & beaded purses hold a smartphone, lip balm, keys, and slim cardholder cleanly. Check individual product pages for exact measurements.',
      },
    ],
    faqs: [
      {
        question: 'How much do handmade crochet and macrame bags cost on Dear Hills?',
        answer:
          'Woven canvas slings start at ₹228, cotton macrame boho totes at ₹232, pink crochet potlis at ₹239, sunflower crossbody slings at ₹288, and pearl/floral beaded party handbags range from ₹396 to ₹757.',
      },
      {
        question: 'Are beaded handbags eligible for free shipping and 15% off?',
        answer:
          'Yes! Bags priced at ₹599+ qualify for VALENTINE15 (15% off), and orders ₹399+ unlock free standard pan-India courier shipping.',
      },
      {
        question: 'Can I return a handbag if the size is not right?',
        answer:
          'Unused handbags with original tags/packaging are eligible for return within 7 days of delivery.',
      },
    ],
    match: {
      includeKeywords: ['bag', 'tote', 'sling', 'purse', 'potli', 'handbag'],
      excludeKeywords: ['bag charm', 'keychain', 'bunny with bag', 'bunny-bag'],
    },
    relatedHubPaths: ['/gifts/for/her', '/gifts/under-499', '/gifts/under-999', '/collections/crochet-keychains', '/offers'],
    relatedBlogSlugs: ['crochet-bag-beaded-pearl-handbag-price-guide-india', 'handmade-macrame-totes-beaded-heart-bags-sling-purses-guide', 'handmade-beaded-pearl-handbags-crochet-purses-potli-guide-india'],
    priority: '0.88',
  },
  {
    kind: 'collections',
    slug: 'crochet-keychains',
    path: '/collections/crochet-keychains',
    groupLabel: 'Collections',
    eyebrow: 'Bag Charms, Car Mirrors & Favors',
    label: 'Crochet Keychains',
    h1: 'Handmade Crochet Evil Eye & Sunflower Keychains India',
    seoTitle: 'Crochet Evil Eye & Sunflower Keychains | Dear Hills',
    metaDescription:
      'Shop handmade crochet evil eye keychains (₹155+), sunflower bag charms (₹198 pack of 2), daisy & teddy charms on Dear Hills. Great return gifts!',
    heroImage: '/images/handmade/yellow-crochet-sunflower-keychain-1.jpg',
    heroAlt: 'Handmade yellow crochet sunflower keychain bag charm pack of 2',
    intro:
      'Small details make everyday bags, bike keys, and car mirrors feel personal. Explore hand-knitted evil eye nazar charms, sunflower keychain pairs, pearl-loop white & pink sunflowers, daisy charms, and fluffy teddy bear bag charms from ₹155.',
    buyingGuide: [
      {
        heading: 'Best Keychains for Backpacks, Scooters & Gifts',
        body: 'Pick Evil Eye Round Tassel (₹155) or Nazar Pearl Tassel (₹198) for everyday protection styling, Car Rearview Mirror Charm (₹239) for new cars, or Sunflower Pack of 2 (₹198) to share one with your best friend. Pair any two to unlock COD over ₹249.',
      },
      {
        heading: 'Return-Gift Friendly Pricing',
        body: 'Lightweight, unbreakable, and easy to pack into organza pouches, crochet keychains are among our most requested birthday and wedding favors. Reach out on /bulk-orders for multi-pack quotes.',
      },
    ],
    faqs: [
      {
        question: 'How much do handmade crochet keychains cost?',
        answer:
          'Crochet keychains range from ₹155 (Evil Eye Round Tassel) to ₹240 (Daisy Flower Keychain), including a Pack of 2 Sunflower Charms at ₹198.',
      },
      {
        question: 'Can I hang these on car rearview mirrors or totes?',
        answer:
          'Yes! We carry both compact key-ring charms and longer loop charms specifically made for tote handles and car rearview mirrors.',
      },
      {
        question: 'How do I unlock COD on a single keychain order?',
        answer:
          'Pair two keychains or add a flower pot/mini bouquet so the cart exceeds ₹249—Cash on Delivery (+₹9 fee) unlocks automatically.',
      },
    ],
    match: {
      includeKeywords: ['keychain', 'bag charm', 'car rearview'],
    },
    relatedHubPaths: ['/gifts/under-199', '/gifts/for/friends', '/gifts/wedding-return-gifts', '/collections/crochet-and-beaded-bags', '/bulk-orders'],
    relatedBlogSlugs: ['crochet-evil-eye-keychains-sunflower-bag-charms-guide-india', 'bulk-wedding-return-gifts-under-300-india-guide'],
    priority: '0.86',
  },
  {
    kind: 'collections',
    slug: 'crochet-plushies',
    path: '/collections/crochet-plushies',
    groupLabel: 'Collections',
    eyebrow: 'Amigurumi, Teddies & Positive Toys',
    label: 'Crochet Plushies',
    h1: 'Handmade Crochet Plushies, Teddy Bears & Positive Penguins',
    seoTitle: 'Crochet Plushies & Teddy Bears India | Dear Hills',
    metaDescription:
      'Shop handmade crochet teddy bears, positive penguin desk toys with message cards, bunnies, lambs & pink chicks (₹274–₹592). COD > ₹249 & pan-India ship.',
    heroImage: '/images/handmade/handmade-crochet-teddy-bear-plushie-1.jpg',
    heroAlt: 'Handmade crochet cream teddy bear in brown bear hat and overalls',
    intro:
      'Soft, stitched keepsakes bursting with personality. Browse our Positive Penguin plushies with encouragement cards, 10–44 cm knitted teddy bears, white & pink amigurumi bunnies, baby-soft cream lambs, and flower-wearing pink crochet chicks.',
    buyingGuide: [
      {
        heading: 'Compact Desk Buddies vs. Huggable Display Plushies',
        body: 'Looking for study-desk cheer? Pick Grey/Blue Positive Penguins (₹274–₹321) or the 8 cm Pink Chick Plush (₹305). Celebrating Teddy Day, baby showers, or birthdays? Choose the 13 cm White Bunny (₹361), 17 cm Cream & Brown Lamb (₹426), 20 cm Overall Teddy (₹482), 15 cm Pink Bunny with Mini Bag (₹504), or 44 cm White Bow-Tie Bear (₹511).',
      },
      {
        heading: 'Safe Gift Note & Care',
        body: 'Spot-clean with mild soap and air-dry away from direct harsh sunlight. Note: small button/eye accents mean plushies with tiny parts should be supervised with infants under 3 years.',
      },
    ],
    faqs: [
      {
        question: 'Which crochet teddy bears are available for Teddy Day on Dear Hills?',
        answer:
          'Choose from Cream Bow-Tie Bear 10 cm (₹486), Teddy in Brown Hat & Overalls 20 cm (₹482), White Teddy with Slate-Blue Bow 44 cm (₹511), and Artisan/Shelf Edition Cotton Crochet Bears (₹592).',
      },
      {
        question: 'Do Positive Penguin plushies include the message card?',
        answer:
          'Yes—both Grey (₹274) and Blue (₹321) Positive Penguin plushies include the encouragement card shown on the product page.',
      },
      {
        question: 'Are crochet plushies eligible for COD and WELCOME10?',
        answer:
          'Every single plushie exceeds ₹249 and ₹299? Note: Grey Positive Penguin (₹274) unlocks COD, and ₹305–₹592 plushies qualify for BOTH Cash on Delivery and WELCOME10 (10% off)!',
      },
    ],
    match: {
      includeKeywords: ['plush', 'penguin', 'teddy', 'bunny', 'lamb', 'chick', 'amigurumi'],
      excludeKeywords: ['keychain', 'hamper', 'heart-shape-love-gift-box', 'heart-gift-box'],
    },
    relatedHubPaths: ['/gifts/valentines', '/gifts/birthday', '/gifts/for/girlfriend', '/gifts/for/friends', '/collections/gift-hampers-and-boxes'],
    relatedBlogSlugs: ['teddy-day-handmade-crochet-plushies-gifts-india', 'valentine-day-crochet-gift-ideas-under-500-india'],
    priority: '0.88',
  },
  {
    kind: 'collections',
    slug: 'crochet-home-decor',
    path: '/collections/crochet-home-decor',
    groupLabel: 'Collections',
    eyebrow: 'Pots, Torans & Evil Eye Hangings',
    label: 'Crochet Home Decor',
    h1: 'Handmade Crochet Flower Pots, Door Torans & Wall Decor',
    seoTitle: 'Crochet Flower Pots & Door Torans India | Dear Hills',
    metaDescription:
      'Decorate desks & doorways with knitted flower pots (₹145+), owl evil eye hangings (₹150+), woolen door torans, curtain tiebacks & floral floor mats.',
    heroImage: '/images/handmade/crochet-sunflower-pot.jpg',
    heroAlt: 'Handmade crochet sunflower pot home decor',
    intro:
      'Add handmade warmth to study tables, windows, and entryways with zero watering needed. Explore knitted pink, sunflower, tulip, daisy & evil-eye flower pots, woolen flower door torans, owl evil eye wall hangings, curtain tiebacks, sunflower organizers, and floral door mats.',
    buyingGuide: [
      {
        heading: 'Easy Room-by-Room Styling',
        body: 'Work desk: Pink (₹145), Sunflower (₹224), Tulip (₹238), or Daisy/Evil Eye Pots (₹290). Front door: Woolen Flower & Heart Toran (₹351) + Owl Evil Eye Hangings (₹150–₹177). Curtains & floors: Strawberry/Sunflower Tiebacks (₹198–₹340) & Woolen Floral Floor Mat Set (₹280).',
      },
      {
        heading: 'Great for Housewarmings & Bulk Decor Orders',
        body: 'Decor pieces mix cleanly into ₹599+ carts for VALENTINE15 (15% off) and ₹399+ for free standard shipping. Need multiples for a studio, cafe, or wedding venue? Check /bulk-orders.',
      },
    ],
    faqs: [
      {
        question: 'Which crochet flower pots are available on Dear Hills?',
        answer:
          'Choose from Pink Knitted Flower Pot (₹145), Sunflower Pot (₹224), Tulip Plant Pot (₹238), Daisy Mini Pot (₹290), and Blue-White Evil Eye Flower Pot (₹290).',
      },
      {
        question: 'Do you sell handmade woolen door torans?',
        answer:
          'Yes—our Handmade Woolen Flower & Heart Decorative Door Toran (₹351) ships pan-India with COD eligibility.',
      },
      {
        question: 'How do I clean knitted flower pots and wall hangings?',
        answer:
          'Brush dust gently off petals with a soft dry brush or cool low-airflow blower. Avoid soaking wired stems in water.',
      },
    ],
    match: {
      includeKeywords: ['flower pot', 'tulip plant', 'toran', 'wall hanging', 'curtain', 'floor mat', 'storage basket'],
    },
    relatedHubPaths: ['/gifts/housewarming', '/gifts/for/mom', '/gifts/under-199', '/gifts/wedding-return-gifts', '/bulk-orders'],
    relatedBlogSlugs: ['handmade-crochet-flower-pots-door-torans-home-decor-india', 'handmade-return-gifts-under-300-500-india'],
    priority: '0.86',
  },
  {
    kind: 'collections',
    slug: 'gift-hampers-and-boxes',
    path: '/collections/gift-hampers-and-boxes',
    groupLabel: 'Collections',
    eyebrow: 'Unboxing-Ready Gift Boxes',
    label: 'Gift Hampers & Boxes',
    h1: 'Handmade Crochet Gift Hampers & Rose Love Boxes India',
    seoTitle: 'Handmade Gift Hampers & Rose Boxes India | Dear Hills',
    metaDescription:
      'Ready-to-gift boxes from ₹202: heart teddy & rose boxes, chick bouquet hampers & 7-pc sunflower gift sets. COD > ₹249, WELCOME10 & pan-India delivery.',
    heroImage: '/images/handmade/crochet-sunflower-accessories-gift-box-1.jpg',
    heroAlt: 'Sunflower bouquet hair pins and heart keychain 7-piece gift box hamper',
    intro:
      'Zero wrapping stress. Every hamper and boxed bouquet here arrives curated in coordinated themes—pastel & daisy gift-box bouquets, heart-shaped teddy-and-rose boxes, golden foil rose combos, chick bouquet hampers, and 7-piece sunflower accessory boxes.',
    buyingGuide: [
      {
        heading: 'Fast Guide to Box Contents',
        body: 'Under ₹240: Pastel Flower Box (₹202), Heart Teddy & 3 Roses Box (₹209), Pink Daisy Bouquet Box (₹214), and Golden Foil Rose Combo (₹234). ₹330–₹390: Pink Chick Bouquet Hamper (₹334), Red Chick & Rose Hamper (₹378), Yellow Chick & Lavender Hamper (₹378), Sunflower/Evil Eye/Bow Box (₹378), and 7-Pc Sunflower Accessories Box (₹388).',
      },
      {
        heading: 'Build Custom Wedding or Corporate Hampers',
        body: 'Planning 10+ hampers for bridesmaids, birthdays, or corporate events? Message +91 9317932859 on WhatsApp or visit /bulk-orders for custom quotes.',
      },
    ],
    faqs: [
      {
        question: 'Which gift boxes are ready to present straight out of the parcel?',
        answer:
          'All items in this collection ship in presentation boxes—including the Heart Love Boxes (₹209–₹234), Chick & Bouquet Hampers (₹334–₹378), and 7-Pc Sunflower Gift Box (₹388).',
      },
      {
        question: 'Do gift hampers qualify for Cash on Delivery?',
        answer:
          'Yes! All hampers priced above ₹249 (₹334–₹388) qualify immediately for Cash on Delivery (+₹9 fee) and WELCOME10 (10% off ₹299+).',
      },
      {
        question: 'Can I customize hamper combinations for bulk events?',
        answer:
          'Yes—contact anshuar9065@gmail.com or WhatsApp +91 9317932859 with your desired items, quantity, and delivery PIN code.',
      },
    ],
    match: {
      includeKeywords: ['gift box', 'gift hamper', 'hamper', 'heart-shape-love', 'heart-gift-box', '7-pc combo', 'accessories-gift-box'],
    },
    relatedHubPaths: ['/gifts/valentines', '/gifts/birthday', '/gifts/under-499', '/collections/crochet-bouquets', '/bulk-orders'],
    relatedBlogSlugs: ['valentine-day-crochet-gift-ideas-under-500-india', 'handmade-birthday-gift-ideas-crochet-flowers-bags-india', 'bulk-wedding-return-gifts-under-300-india-guide'],
    priority: '0.88',
  },
  {
    kind: 'collections',
    slug: 'winter-combo-gifts',
    path: '/collections/winter-combo-gifts',
    groupLabel: 'Collections',
    eyebrow: 'Shawls, Caps, Mufflers & Dry Fruits',
    label: 'Winter Combo Gifts',
    h1: 'Winter Shawls, Mufflers, Himachali Caps & Orchard Boxes',
    seoTitle: 'Winter Shawls, Caps, Mufflers & Walnuts | Dear Hills',
    metaDescription:
      'Shop complete Himalayan winter picks: wool shawls (₹216+), mufflers (₹225+), Himachali topis (₹274+), jackets & Chamba Kagzi walnuts. Save ₹250 on ₹1,199+.',
    heroImage: '/images/own/dh-own-bws-02-1.jpg',
    heroAlt: 'Classic black wool winter shawl with beige paisley border',
    intro:
      'Our curated winter wardrobe and pantry shelf in one place—combine everyday acrylic/wool shawls, black paisley stoles, embroidered mufflers, traditional Himachali topis, hooded winter jackets, Kinnaur apples, and Chamba Kagzi walnuts.',
    buyingGuide: [
      {
        heading: 'Best Winter Gift Stacks (Save ₹250!)',
        body: 'Stack a Kullu-Style Woven Winter Shawl (₹625) + Chamba Kagzi Walnuts 1 kg (₹649) = ₹1,274 → apply HIMALAYA250 for ₹250 off (₹1,024 with free standard shipping!). Or build a starter trio: Cream Wool Shawl (₹308) + Cream Muffler (₹225) + Border Topi (₹274) = ₹807 → apply VALENTINE15 for 15% off.',
      },
      {
        heading: 'Transparent Fabric & Origin Labels',
        body: 'Orchard harvests are verified Himachal Pradesh origin; shawls, mufflers, caps, and jackets carry honest fabric composition (wool vs. acrylic yarn) and affiliated Indian hub notes.',
      },
    ],
    faqs: [
      {
        question: 'How do I get ₹250 off winter shawls and dry fruits?',
        answer:
          'Add ₹1,199 or more of eligible winter items and apply coupon code HIMALAYA250 at checkout for ₹250 off plus free standard shipping.',
      },
      {
        question: 'Are these shawls pure pashmina?',
        answer:
          'No—we label materials honestly. Listings specify exact wool or acrylic woven construction so buyers never get misled by inflated Pashmina claims.',
      },
      {
        question: 'Where do orders dispatch from?',
        answer:
          'Direct Himalayan orders primarily dispatch from Jaisinghpur, District Kangra, Himachal Pradesh 176095, India.',
      },
    ],
    match: {
      categorySlugs: ['shawls-and-weaves', 'winter-accessories', 'caps-and-headwear', 'womens-winter-clothing', 'dry-fruit-and-nuts'],
    },
    relatedHubPaths: ['/gifts/winter-gifts', '/gifts/for/him', '/gifts/for/mom', '/offers', '/himachali-gifts/chandigarh'],
    relatedBlogSlugs: ['how-to-choose-winter-shawl-or-stole-india-guide', 'winter-shawls-mufflers-himachali-caps-under-500-guide', 'indian-winter-layering-womens-jacket-mufflers-shawls-guide'],
    priority: '0.86',
  },

  // =========================================================================
  // 5. TOP-5 CITY DELIVERY HUBS (/himachali-gifts/*)
  // =========================================================================
  {
    kind: 'cities',
    slug: 'delhi-ncr',
    path: '/himachali-gifts/delhi-ncr',
    groupLabel: 'City Delivery',
    eyebrow: 'Delivery to Delhi, Noida & Gurugram',
    label: 'Delhi NCR',
    h1: 'Himachali Gifts, Shawls & Crochet Bouquets in Delhi NCR',
    seoTitle: 'Himachali Gifts & Crochet in Delhi NCR | Dear Hills',
    metaDescription:
      'Order Kinnaur apples, Chamba walnuts, wool shawls, Himachali topis & crochet bouquets delivered to Delhi, Noida & Gurugram. COD over ₹249.',
    heroImage: '/images/produce/apples.jpg',
    heroAlt: 'Fresh Kinnaur Royal Gala apples delivered to Delhi NCR',
    intro:
      'Bringing authentic Himachal orchard boxes, winter woollens, and everlasting crochet gifts straight to doorsteps across New Delhi, Noida, Greater Noida, Gurugram, Ghaziabad, and Faridabad—with transparent pricing, guest checkout, and Cash on Delivery over ₹249.',
    buyingGuide: [
      {
        heading: 'Transit & Winter Suitability for Delhi NCR',
        body: 'Being close along the northern corridor from Kangra, Himachal Pradesh, parcels to Delhi NCR typically arrive in 3–5 working days after dispatch. Chamba walnuts (₹649/kg), woollen shawls (₹216–₹625), mufflers, and crochet flower bouquets are especially popular for winter layering and February gifting.',
      },
      {
        heading: 'Coupons & Easy Checkout',
        body: 'Flat ₹29 courier shipping below ₹399 and free at ₹399+. Apply WELCOME10 (10% off ₹299+), VALENTINE15 (15% off ₹599+), or HIMALAYA250 (₹250 off ₹1,199+).',
      },
    ],
    faqs: [
      {
        question: 'How long does Dear Hills delivery take to Delhi, Noida, or Gurugram?',
        answer:
          'Standard parcels dispatch within 1–2 working days and typically arrive in 3–5 working days across Delhi NCR (estimates can vary during peak weather or festivals).',
      },
      {
        question: 'Is Cash on Delivery available across Delhi NCR PIN codes?',
        answer:
          'Yes—orders strictly over ₹249 after discounts support Cash on Delivery (+₹9 COD fee) on serviceable courier PIN codes across Delhi NCR.',
      },
      {
        question: 'Do you ship bulk wedding favors to Delhi NCR?',
        answer:
          'Yes! Message +91 9317932859 on WhatsApp or visit /bulk-orders for wedding return gift quotes in Delhi NCR.',
      },
    ],
    match: { minPricePaise: 14500 },
    relatedHubPaths: ['/gifts/winter-gifts', '/gifts/valentines', '/himachali-gifts/chandigarh', '/bulk-orders', '/offers'],
    relatedBlogSlugs: ['valentine-day-crochet-gift-ideas-under-500-india', 'winter-shawls-mufflers-himachali-caps-under-500-guide'],
    priority: '0.78',
    cityMeta: { cityName: 'Delhi NCR', stateLabel: 'Delhi · Noida · Gurugram', transitDays: '3–5 working days', giftingNote: 'Popular for winter shawls, Kinnaur apples & Valentine bouquets' },
  },
  {
    kind: 'cities',
    slug: 'chandigarh',
    path: '/himachali-gifts/chandigarh',
    groupLabel: 'City Delivery',
    eyebrow: 'Delivery to Chandigarh Tricity',
    label: 'Chandigarh',
    h1: 'Himachali Gifts, Topis & Crochet Bouquets in Chandigarh',
    seoTitle: 'Himachali Gifts & Crochet in Chandigarh | Dear Hills',
    metaDescription:
      'Shop Himachali caps, wool shawls, Chamba Kagzi walnuts, Kangra oranges & crochet bouquets delivered to Chandigarh, Mohali & Panchkula. COD > ₹249.',
    heroImage: '/images/select/dh-sel-gmk-05-1.jpg',
    heroAlt: 'Emerald makhmal band Himachali winter cap delivered to Chandigarh',
    intro:
      'Dispatched from Kangra, Himachal Pradesh (176095) down the foothills to Chandigarh, Mohali, Zirakpur, and Panchkula. Shop verified orchard produce, winter woollens, and everlasting crochet flower gifts with honest sourcing notes and zero hidden fees.',
    buyingGuide: [
      {
        heading: 'Fastest Foothills Dispatch Corridor',
        body: 'Chandigarh Tricity is among our shortest courier lanes from District Kangra, making it ideal for fresh Kangra Santra oranges (₹429/2 kg), Kinnaur Royal Gala apples (₹499/2 kg), and last-minute birthday or Valentine bouquets.',
      },
      {
        heading: 'Direct Support From Kangra',
        body: 'Questions about a shade, size, or wedding favor quote? Call or WhatsApp +91 9317932859 directly—no bots, straight replies from our team.',
      },
    ],
    faqs: [
      {
        question: 'How fast is delivery from Kangra to Chandigarh, Mohali & Panchkula?',
        answer:
          'Typical transit is 2–4 working days after dispatch (orders are normally handed over within 1–2 working days).',
      },
      {
        question: 'Can I order Kinnaur apples and Kangra oranges to Chandigarh?',
        answer:
          'Yes! Both orchard boxes ship cleanly to Tricity PIN codes with transparent sourcing disclosures.',
      },
      {
        question: 'What is the shipping charge to Chandigarh?',
        answer:
          'Flat ₹29 below ₹399 and free standard shipping at ₹399+. COD (+₹9 fee) is enabled over ₹249.',
      },
    ],
    match: { minPricePaise: 14500 },
    relatedHubPaths: ['/gifts/winter-gifts', '/gifts/under-499', '/himachali-gifts/delhi-ncr', '/collections/winter-combo-gifts', '/offers'],
    relatedBlogSlugs: ['himachali-topi-guide-kullu-bushahri-makhmal-caps', 'kinnaur-apples-kangra-oranges-chamba-walnuts-harvest-guide'],
    priority: '0.76',
    cityMeta: { cityName: 'Chandigarh', stateLabel: 'Chandigarh · Mohali · Panchkula', transitDays: '2–4 working days', giftingNote: 'Shortest lane from Jaisinghpur, Kangra for fresh produce & caps' },
  },
  {
    kind: 'cities',
    slug: 'mumbai',
    path: '/himachali-gifts/mumbai',
    groupLabel: 'City Delivery',
    eyebrow: 'Delivery to Mumbai & Navi Mumbai',
    label: 'Mumbai',
    h1: 'Handmade Crochet Gifts & Himachali Goods in Mumbai',
    seoTitle: 'Crochet Bouquets & Himachali Gifts Mumbai | Dear Hills',
    metaDescription:
      'Get everlasting crochet bouquets, pearl beaded bags, Chamba walnuts & gift hampers delivered across Mumbai, Thane & Navi Mumbai. COD > ₹249.',
    heroImage: '/images/handmade/rosy-red-floral-beaded-bag-1.jpg',
    heroAlt: 'Rosy red handmade floral beaded handbag delivered to Mumbai',
    intro:
      'Sending thoughtful gifts to Mumbai, Thane, or Navi Mumbai? Humid coastal weather ruins fresh cut roses in a day—our knitted crochet bouquets, satin pearl wraps, beaded party handbags, and sealed Chamba Kagzi walnut packs travel cleanly across India and stay fresh for years.',
    buyingGuide: [
      {
        heading: 'Coastal-Friendly Forever Gifts',
        body: 'Crochet rose bouquets (₹185–₹671), pearl beaded bags (₹396–₹757), positive penguin desk plushies (₹274–₹321), and gift-boxed hampers arrive ready to gift without wilting in Mumbai heat or monsoon humidity.',
      },
      {
        heading: 'Free Shipping & Guest Checkout',
        body: 'Skip slow sign-ups—checkout as a guest with Razorpay UPI/cards or Cash on Delivery over ₹249. Cross ₹399 for free standard courier delivery across Mumbai PIN codes.',
      },
    ],
    faqs: [
      {
        question: 'How long does shipping take to Mumbai, Thane & Navi Mumbai?',
        answer:
          'Standard courier transit typically takes 4–7 working days after dispatch from our hubs.',
      },
      {
        question: 'Do crochet bouquets hold up in Mumbai’s humidity?',
        answer:
          'Yes! Keep them indoors away from direct rain or bathroom steam and dust gently every few weeks—they last for years without drooping.',
      },
      {
        question: 'Which discount code works for Mumbai orders?',
        answer:
          'WELCOME10 gives 10% off ₹299+, VALENTINE15 gives 15% off ₹599+, and HIMALAYA250 takes ₹250 off ₹1,199+.',
      },
    ],
    match: { minPricePaise: 14500 },
    relatedHubPaths: ['/gifts/valentines', '/collections/crochet-bouquets', '/collections/crochet-and-beaded-bags', '/himachali-gifts/pune', '/himachali-gifts/bengaluru'],
    relatedBlogSlugs: ['long-distance-valentine-gifts-pan-india-delivery', 'crochet-bag-beaded-pearl-handbag-price-guide-india'],
    priority: '0.78',
    cityMeta: { cityName: 'Mumbai', stateLabel: 'Mumbai · Thane · Navi Mumbai', transitDays: '4–7 working days', giftingNote: 'Humidity-proof forever bouquets, beaded bags & walnuts' },
  },
  {
    kind: 'cities',
    slug: 'bengaluru',
    path: '/himachali-gifts/bengaluru',
    groupLabel: 'City Delivery',
    eyebrow: 'Delivery to Bengaluru',
    label: 'Bengaluru',
    h1: 'Crochet Bouquets, Desk Gifts & Himachali Goods in Bengaluru',
    seoTitle: 'Crochet Gifts & Himachali Goods Bengaluru | Dear Hills',
    metaDescription:
      'Shop crochet desk flower pots, positive penguins, forever rose bouquets, shawls & Chamba walnuts delivered to Bengaluru. COD over ₹249 & 7-day returns.',
    heroImage: '/images/handmade/crochet-blue-penguin-positive-desk-toy-1.jpg',
    heroAlt: 'Blue positive penguin crochet desk toy delivered to Bengaluru',
    intro:
      'Popular with Bengaluru home-office desks, Koramangala & Indiranagar birthdays, and cozy monsoon evenings—browse knitted flower pots (₹145+), positive penguin desk toys (₹274+), forever rose bouquets (₹185–₹671), light woollen stoles, and Chamba Kagzi walnuts shipped pan-India.',
    buyingGuide: [
      {
        heading: 'Top Picks for WFH Desks & Flatmates',
        body: 'Brighten any workstation with our Pink/Sunflower/Evil-Eye Crochet Flower Pots (₹145–₹290) and Positive Penguin Plushies with message cards (₹274–₹321). For Bengaluru’s breezy evenings, pair with a lightweight Classic Black Winter Stole (₹471) or Cream Muffler (₹225).',
      },
      {
        heading: 'Bulk Team Gifting?',
        body: 'Ordering welcome kits, farewell tokens, or Secret Santa desk plants for a Bengaluru office? Visit /bulk-orders or WhatsApp +91 9317932859 for custom quotes.',
      },
    ],
    faqs: [
      {
        question: 'How many days does delivery take to Bengaluru?',
        answer:
          'Typical pan-India courier transit to Bengaluru is 4–7 working days after dispatch.',
      },
      {
        question: 'Do you accept UPI and COD in Bengaluru?',
        answer:
          'Yes—Razorpay UPI, cards, and netbanking work on every order, and Cash on Delivery (+₹9 fee) is unlocked on orders strictly over ₹249.',
      },
      {
        question: 'Can I send a gift to my friend’s Bengaluru PG or office?',
        answer:
          'Yes—enter the recipient’s complete address, tower/landmark, and reachable 10-digit mobile number during guest checkout.',
      },
    ],
    match: { minPricePaise: 14500 },
    relatedHubPaths: ['/gifts/for/friends', '/gifts/birthday', '/collections/crochet-plushies', '/collections/crochet-home-decor', '/bulk-orders'],
    relatedBlogSlugs: ['handmade-birthday-gift-ideas-crochet-flowers-bags-india', 'long-distance-valentine-gifts-pan-india-delivery'],
    priority: '0.76',
    cityMeta: { cityName: 'Bengaluru', stateLabel: 'Bengaluru Urban & Tech Corridors', transitDays: '4–7 working days', giftingNote: 'Popular for desk flower pots, positive penguins & light stoles' },
  },
  {
    kind: 'cities',
    slug: 'pune',
    path: '/himachali-gifts/pune',
    groupLabel: 'City Delivery',
    eyebrow: 'Delivery to Pune & PCMC',
    label: 'Pune',
    h1: 'Handmade Crochet Gifts & Himachali Goods in Pune',
    seoTitle: 'Crochet Gifts & Himachali Goods Pune | Dear Hills',
    metaDescription:
      'Order forever crochet rose bouquets, teddy plushies, beaded bags, Himachali caps & walnuts delivered across Pune & PCMC. COD > ₹249 & WELCOME10.',
    heroImage: '/images/handmade/crochet-daisy-lavender-bouquet-1.jpg',
    heroAlt: 'Handmade crochet daisy and lavender mini bouquet delivered to Pune',
    intro:
      'From college birthday surprises in Kothrud and Viman Nagar to thoughtful winter gifts in Baner and Hinjewadi—order handcrafted crochet bouquets, cotton macrame totes, plushies, Himachali woollens, and Chamba Kagzi walnuts straight to Pune & PCMC.',
    buyingGuide: [
      {
        heading: 'Student-Friendly Budgets With Real Value',
        body: 'With prices starting at ₹145 and Cash on Delivery unlocked over ₹249, students and young professionals in Pune can gift something genuinely handmade without paying ₹1,000+ florist markups. Use WELCOME10 on ₹299+ or VALENTINE15 on ₹599+.',
      },
      {
        heading: 'Pan-India Return Support',
        body: 'Every eligible unused item carries a 7-day return window from delivery. Contact us anytime via WhatsApp (+91 9317932859) or anshuar9065@gmail.com.',
      },
    ],
    faqs: [
      {
        question: 'How long does shipping take to Pune and Pimpri-Chinchwad?',
        answer:
          'Standard courier parcels typically arrive in 4–7 working days after dispatch.',
      },
      {
        question: 'Are budget crochet bouquets under ₹300 available for Pune delivery?',
        answer:
          'Yes! Mini Daisy & Lavender Bouquets (₹185), Pastel Flower Box (₹202), Heart Teddy Love Box (₹209), and Lavender & White 2-Rose Set (₹242) all ship to Pune.',
      },
      {
        question: 'Is guest checkout available without creating a password?',
        answer:
          'Yes—simply enter your email and delivery address at /checkout.',
      },
    ],
    match: { minPricePaise: 14500 },
    relatedHubPaths: ['/gifts/under-299', '/gifts/valentines', '/himachali-gifts/mumbai', '/collections/crochet-bouquets', '/offers'],
    relatedBlogSlugs: ['valentine-day-crochet-gift-ideas-under-500-india', 'crochet-flower-bouquet-price-india-under-200-500'],
    priority: '0.75',
    cityMeta: { cityName: 'Pune', stateLabel: 'Pune & Pimpri-Chinchwad', transitDays: '4–7 working days', giftingNote: 'Student-friendly bouquets, macrame totes & winter gifts' },
  },
  ...EXTRA_INTENT_HUBS,
  ...FESTIVAL_INTENT_HUBS_3,
];

export const GIFTS_INDEX_META = {
  title: 'Handmade & Himalayan Gifts Hub (₹145+) | Dear Hills',
  description:
    'Browse Dear Hills gifts by budget (under ₹199, ₹299, ₹499, ₹999), occasion, recipient & handmade collection. COD > ₹249 + up to 15% off.',
  h1: 'Thoughtful Handmade & Himalayan Gifts for Every Budget',
  intro:
    'Skip generic mall gifts and wilting flowers. Explore curated forever crochet bouquets, beaded bags, plushies, door torans, wool winter shawls, Himachali topis, and Chamba Kagzi walnuts—grouped neatly by budget, occasion, recipient, and craft collection.',
  faqs: [
    {
      question: 'Which Dear Hills gift hub should I start with under ₹500?',
      answer:
        'Start with /gifts/under-199 for pocket gifts and favors, /gifts/under-299 for heart boxes and winter mufflers, or /gifts/under-499 for 6-rose crochet bouquets, chick hampers, and wool shawls.',
    },
    {
      question: 'Which coupons work across Dear Hills gift pages?',
      answer:
        'Apply WELCOME10 for 10% off ₹299+, VALENTINE15 for 15% off ₹599+ (valid through 15 February 2027), or HIMALAYA250 for ₹250 off ₹1,199+.',
    },
    {
      question: 'Do you accept Cash on Delivery and bulk wedding gift orders?',
      answer:
        'Yes! COD (+₹9 fee) unlocks automatically on eligible orders strictly over ₹249. For wedding return gifts or corporate orders, visit /bulk-orders or WhatsApp +91 9317932859.',
    },
  ] satisfies HubFaq[],
};

export const OFFERS_HUB_META = {
  title: 'Coupons, Offers & COD Deals (Up to 15% Off) | Dear Hills',
  description:
    'Active Dear Hills coupon codes: WELCOME10 (10% off ₹299+), VALENTINE15 (15% off ₹599+), HIMALAYA250 (₹250 off ₹1,199+). COD > ₹249 & free ship ₹399+.',
  h1: 'Dear Hills Offers, Active Coupon Codes & COD Savings',
  intro:
    'Every verified live discount on Dear Hills in one transparent place—no expired fake coupon sites. Copy a working code below, check free shipping & Cash on Delivery thresholds, and shop straight into qualifying handmade & Himalayan collections.',
  faqs: [
    {
      question: 'What is the best coupon code on Dear Hills right now?',
      answer:
        'Use VALENTINE15 for 15% off orders ₹599+ (max discount ₹300, valid until 15 Feb 2027), HIMALAYA250 for ₹250 off ₹1,199+, or WELCOME10 for 10% off ₹299+.',
    },
    {
      question: 'Can I use a coupon and Cash on Delivery together?',
      answer:
        'Yes! As long as your product subtotal stays strictly over ₹249 after applying the coupon, Cash on Delivery (+₹9 fee) stays eligible.',
    },
    {
      question: 'When is shipping free on Dear Hills?',
      answer:
        'Standard courier shipping is ₹29 below ₹399 and free at ₹399 or more after discounts (check product page for any Own Delivery fee exceptions).',
    },
  ] satisfies HubFaq[],
};

export const BULK_ORDERS_META = {
  title: 'Bulk Orders, Wedding Return Gifts & Hampers | Dear Hills',
  description:
    'Order handmade wedding return gifts, corporate hampers & festive bulk quantities from Dear Hills (Kangra, HP 176095). Direct quotes via WhatsApp & email.',
  h1: 'Bulk Orders, Wedding Return Gifts & Corporate Hampers',
  intro:
    'Planning Mehendi/Haldi favors, wedding return gifts, birthday squad packs, or corporate winter hampers? Share your items, approximate quantity, and delivery PIN code to get real photos, verified stock counts, exact dispatch timelines, and custom bulk quotes before paying anything.',
  faqs: [
    {
      question: 'What minimum quantity qualifies for a bulk quote?',
      answer:
        'You can ask for a custom quote starting from 10 pieces (or mixed hampers totalling ₹3,000+) on crochet flower pots, keychains, potli bags, owl hangings, mini bouquets, shawls, mufflers, and walnuts.',
    },
    {
      question: 'Where do bulk orders and support originate?',
      answer:
        'Our support desk and primary Himalayan dispatch hub operate from Jaisinghpur, District Kangra, Himachal Pradesh 176095, India. Affiliated Indian studio craft items are transparently labelled before quoting.',
    },
    {
      question: 'How do I verify authenticity before placing a bulk order?',
      answer:
        'Message +91 9317932859 on WhatsApp or email anshuar9065@gmail.com—we share real product photos, dispatch details, sample order options, and GST-inclusive invoice information prior to purchase.',
    },
  ] satisfies HubFaq[],
};

export function findIntentHub(kind: IntentHubKind, slug: string): IntentHub | undefined {
  const normalized = slug.trim().toLowerCase();
  return INTENT_HUBS.find((h) => h.kind === kind && h.slug === normalized);
}

export function findIntentHubByPath(pathname: string): IntentHub | undefined {
  const clean = pathname.replace(/\/+$/, '') || '/';
  return INTENT_HUBS.find((h) => h.path === clean);
}

export function hubsByKind(kind: IntentHubKind): IntentHub[] {
  return INTENT_HUBS.filter((h) => h.kind === kind);
}

export function matchProductsForHub<T extends HubProductCandidate>(hub: IntentHub, products: T[]): T[] {
  const rule = hub.match;
  const includeKws = (rule.includeKeywords ?? []).map((k) => k.toLowerCase());
  const excludeKws = (rule.excludeKeywords ?? []).map((k) => k.toLowerCase());
  const includeCats = new Set((rule.categorySlugs ?? []).map((s) => s.toLowerCase()));
  const includeSlugs = new Set((rule.includeSlugs ?? []).map((s) => s.toLowerCase()));

  return products.filter((p) => {
    if (typeof rule.maxPricePaise === 'number' && p.pricePaise > rule.maxPricePaise) return false;
    if (typeof rule.minPricePaise === 'number' && p.pricePaise < rule.minPricePaise) return false;

    const hay = `${p.name} ${p.slug.replace(/-/g, ' ')} ${p.shortDescription ?? ''}`.toLowerCase();
    const slugLower = p.slug.toLowerCase();

    if (excludeKws.length > 0 && excludeKws.some((k) => hay.includes(k) || slugLower.includes(k))) {
      return false;
    }

    if (includeSlugs.has(slugLower)) return true;

    const hasPosFilters = includeCats.size > 0 || includeKws.length > 0 || includeSlugs.size > 0;
    if (!hasPosFilters) return true;

    if (includeCats.size > 0 && includeCats.has(p.categorySlug.toLowerCase())) return true;
    if (includeKws.length > 0 && includeKws.some((k) => hay.includes(k) || slugLower.includes(k))) return true;
    return false;
  });
}
