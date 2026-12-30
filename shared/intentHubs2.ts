import type { IntentHub } from './intentHubs.js';

export const EXTRA_INTENT_HUBS: IntentHub[] = [
  // =========================================================================
  // 1. ADDITIONAL FESTIVAL & SEASONAL OCCASION HUBS (/gifts/*)
  // =========================================================================
  {
    kind: 'gifts',
    slug: 'womens-day',
    path: '/gifts/womens-day',
    groupLabel: 'By Occasion',
    eyebrow: "Women's Day · March 8",
    label: "Women's Day",
    h1: "Women's Day Handmade Gifts in India (₹145+)",
    seoTitle: "Women's Day Handmade Gifts India | Dear Hills",
    metaDescription:
      "Celebrate Women's Day with crochet rose bouquets (₹185+), pearl handbags, flower pots & winter stoles from ₹145. Free shipping ₹399+ & COD over ₹249.",
    heroImage: '/images/handmade/crochet-rose-set-of-3-1.jpg',
    heroAlt: "Handmade set of 3 pink and cream crochet roses Women's Day gift",
    intro:
      "Skip generic mugs this March 8. Gift lasting handmade crochet flower bouquets, daisy keychains, pearl-beaded mini bags, desk flower pots, and soft winter shawls crafted for colleagues, sisters, mothers, and founders across India.",
    buyingGuide: [
      {
        heading: 'Team & Bulk Appreciation Gifts Under ₹299',
        body: 'Crochet desk flower pots (₹145), sunflower & evil eye keychains (₹155–₹204), and daisy mini bouquets (₹185) fit office gifting budgets cleanly with GST-inclusive invoices and bulk quotes on 10+ pieces.',
      },
      {
        heading: 'Statement Gifts for Mom, Wife or Sister',
        body: 'Pair a lasting bouquet with a crochet crossbody bag or beaded floral clutch to cross ₹599 and unlock free standard shipping at ₹399+ plus active checkout coupons on /offers.',
      },
    ],
    faqs: [
      {
        question: "Are Women's Day crochet gifts under ₹500 eligible for COD?",
        answer: 'Yes. Every eligible order strictly over ₹249 supports Cash on Delivery across India (+₹9 COD handling fee).',
      },
      {
        question: 'Can offices order 15–50 matching bouquets or flower pots?',
        answer: 'Yes. Request a bulk quote via /bulk-orders, email anshuar9065@gmail.com, or WhatsApp +91 9317932859 with quantity and PIN code.',
      },
      {
        question: 'When does free standard shipping apply?',
        answer: 'Standard courier shipping is flat ₹29 below ₹399 and free on orders ₹399 or more after discounts.',
      },
    ],
    match: {
      includeKeywords: ['bouquet', 'rose', 'daisy', 'tulip', 'flower pot', 'sunflower', 'handbag', 'sling', 'beaded', 'shawl', 'stole'],
    },
    relatedHubPaths: ['/gifts/for/her', '/gifts/for/mom', '/gifts/under-299', '/collections/crochet-bouquets', '/bulk-orders'],
    relatedBlogSlugs: ['womens-day-handmade-gifts-under-500-india', 'crochet-flower-bouquet-price-india-under-200-500'],
    priority: '0.84',
  },
  {
    kind: 'gifts',
    slug: 'mothers-day',
    path: '/gifts/mothers-day',
    groupLabel: 'By Occasion',
    eyebrow: "Mother's Day Gifts",
    label: "Mother's Day",
    h1: "Mother's Day Handmade Gifts: Shawls, Bags & Bouquets",
    seoTitle: "Mother's Day Handmade Gifts India | Dear Hills",
    metaDescription:
      "Shop thoughtful Mother's Day gifts: woven winter shawls (₹216+), forever crochet bouquets, macrame bags & Chamba walnuts. Free shipping at ₹399+.",
    heroImage: '/images/select/dh-sel-bks-03-1.jpg',
    heroAlt: "Classic woven winter stole Mother's Day gift on Dear Hills",
    intro:
      "Give Maa something useful, warm, and lasting: soft woven shawls and stoles, knitted forever bouquets that never wilt, cotton macrame shoulder bags, floral door torans, and Chamba thin-shell Kagzi walnuts.",
    buyingGuide: [
      {
        heading: 'Timeless Keepsakes for Moms',
        body: 'Cream and classic black winter shawls pair effortlessly with sarees and kurtas, while knitted flower pots brighten puja rooms, study tables, and balconies year-round.',
      },
      {
        heading: 'Clear Origin & Material Notes',
        body: 'Every shawl, walnut box, and handmade craft states exact fabric or variety details and honest origin vs partner-sourcing classification before checkout.',
      },
    ],
    faqs: [
      {
        question: "What are the best Mother's Day gifts under ₹500?",
        answer: 'Try the Classic Black Wool Winter Shawl (₹352), Cream Woven Shawl (₹308), Macrame Boho Tote (₹232–₹259), or Handmade Daisy Flower Pot (₹290).',
      },
      {
        question: 'Can I send a gift directly to my mom in another city?',
        answer: 'Yes. Enter her delivery address at checkout with zero account signup required via guest checkout and pay securely online via Razorpay.',
      },
      {
        question: 'How long does delivery take across India?',
        answer: 'Standard dispatch completes within 2 working days with typical 3–7 working days transit across Indian PIN codes.',
      },
    ],
    match: {
      includeKeywords: ['shawl', 'stole', 'toran', 'mat', 'walnut', 'akhroat', 'pot', 'macrame', 'tote', 'bouquet', 'rose', 'jacket'],
    },
    relatedHubPaths: ['/gifts/for/mom', '/collections/shawls-and-stoles', '/gifts/housewarming', '/gifts/under-499'],
    relatedBlogSlugs: ['mothers-day-handmade-gifts-shawls-bouquets-india', 'wool-vs-acrylic-vs-blended-winter-shawl-buying-guide-india'],
    priority: '0.82',
  },
  {
    kind: 'gifts',
    slug: 'friendship-day',
    path: '/gifts/friendship-day',
    groupLabel: 'By Occasion',
    eyebrow: 'Friendship Day · Matching Picks',
    label: 'Friendship Day',
    h1: 'Friendship Day Crochet Gifts & Keychains India',
    seoTitle: 'Friendship Day Crochet Gifts India | Dear Hills',
    metaDescription:
      'Shop cute Friendship Day gifts: evil eye & sunflower keychains (₹155+), teddy charms, mini bouquets & boho bags from ₹145. Free shipping at ₹399+.',
    heroImage: '/images/handmade/crochet-daisy-flower-keychain-1.jpg',
    heroAlt: 'Handmade knitted crochet daisy flower keychain Friendship Day gift',
    intro:
      "Celebrate your best friend with lasting pocket-sized keepsakes: matching crochet evil eye and sunflower keychains, fluffy teddy charms, mini daisy bouquets, and everyday boho sling bags.",
    buyingGuide: [
      {
        heading: 'Matching Pair Combos Under ₹399',
        body: 'Buy two evil eye keychains (₹155 each) or pair a sunflower keychain pack with a pink flower pot to build a thoughtful under-₹450 friendship parcel with free shipping at ₹399+.',
      },
      {
        heading: 'Easy Split-Free Delivery Across Hostels & Cities',
        body: 'Every handmade pick ships in protective wrapping to colleges, PGs, and homes pan-India with COD available above ₹249.',
      },
    ],
    faqs: [
      {
        question: 'Which Friendship Day gifts are under ₹250?',
        answer: 'Evil eye keychains (₹155–₹239), owl hangings (₹150–₹177), daisy mini bouquets (₹185), teddy bear keychains (₹201), and sunflower keychains (₹198–₹204).',
      },
      {
        question: 'Is WELCOME10 valid on Friendship Day combos?',
        answer: 'Yes. Apply WELCOME10 for 10% off orders ₹299 and above at checkout.',
      },
      {
        question: 'Are these handmade gifts durable for everyday bags?',
        answer: 'Yes. Tightly knitted yarn loops and sturdy keyrings hold up well on college totes, scooty keys, and backpacks.',
      },
    ],
    match: {
      includeKeywords: ['keychain', 'charm', 'bouquet', 'daisy', 'sunflower', 'evil eye', 'nazar', 'teddy', 'chick', 'bunny', 'sling'],
    },
    relatedHubPaths: ['/gifts/for/best-friend', '/gifts/for/friends', '/collections/crochet-keychains', '/gifts/under-199'],
    relatedBlogSlugs: ['friendship-day-crochet-gifts-keychains-under-300-india', 'crochet-evil-eye-keychains-sunflower-bag-charms-guide-india'],
    priority: '0.80',
  },
  {
    kind: 'gifts',
    slug: 'teachers-day',
    path: '/gifts/teachers-day',
    groupLabel: 'By Occasion',
    eyebrow: "Teacher's Day · September 5",
    label: "Teacher's Day",
    h1: "Teacher's Day Handmade Desk & Keepsake Gifts",
    seoTitle: "Teacher's Day Handmade Gifts India | Dear Hills",
    metaDescription:
      "Thank mentors with knitted crochet flower pots (₹145+), everlasting tulips, woven stoles & desk decor. Pan-India shipping, free at ₹399+ & bulk quotes.",
    heroImage: '/images/handmade/lavender-yarn-tulip-stem-1.jpg',
    heroAlt: "Handmade lavender yarn tulip crochet flower stem Teacher's Day gift",
    intro:
      "Show genuine gratitude without disposable plastic hampers. Choose knitted desk flower pots, single tulip stems, mini daisy bouquets, woven shawls, and Chamba walnut boxes mentors will actually keep.",
    buyingGuide: [
      {
        heading: 'Classroom & Department Gift Sets',
        body: 'Combine knitted desk flower pots (₹145–₹290) or single crochet stems with handwritten cards. Bulk quotes for schools and colleges start at 10 pieces on /bulk-orders.',
      },
      {
        heading: 'Classy Under-₹500 Keepsakes',
        body: 'A classic winter stole, sunflower desk pot, or framed wooden owl hanging balances respect, practicality, and budget effortlessly.',
      },
    ],
    faqs: [
      {
        question: "What is the best Teacher's Day gift under ₹300?",
        answer: 'Pink Knitted Flower Pot (₹145), Crochet Sunflower Pot (₹224), Lavender Tulip Stem (₹239), or Daisy Mini Bouquet (₹185).',
      },
      {
        question: 'Can schools request bulk discounts?',
        answer: 'Yes. Message +91 9317932859 on WhatsApp or visit /bulk-orders for GST-inclusive school quotes.',
      },
      {
        question: 'Does Dear Hills allow guest checkout?',
        answer: 'Yes. Place single or multi-item orders in seconds with zero password required.',
      },
    ],
    match: {
      includeKeywords: ['pot', 'daisy', 'tulip', 'bouquet', 'rose', 'shawl', 'stole', 'muffler', 'walnut', 'storage', 'owl'],
    },
    relatedHubPaths: ['/gifts/thank-you-gifts', '/gifts/under-299', '/collections/crochet-home-decor', '/bulk-orders'],
    relatedBlogSlugs: ['teachers-day-handmade-keepsake-gifts-india', 'crochet-vs-pipe-cleaner-vs-real-flower-bouquet-india'],
    priority: '0.78',
  },
  {
    kind: 'gifts',
    slug: 'rakhi',
    path: '/gifts/rakhi',
    groupLabel: 'By Occasion',
    eyebrow: 'Raksha Bandhan Hampers',
    label: 'Rakhi Gifts',
    h1: 'Rakhi Gifts for Sister & Brother: Handmade Hampers',
    seoTitle: 'Rakhi Gifts for Sister & Brother | Dear Hills',
    metaDescription:
      'Shop Rakhi gifts: crochet hampers (₹378+), beaded handbags, rose bouquets, Himachali caps & wool mufflers. Free shipping ₹399+ & COD above ₹249.',
    heroImage: '/images/handmade/crochet-gift-hamper-multi-1.jpg',
    heroAlt: 'Handmade crochet gift hamper with yellow chick and lavender bouquet for Rakhi',
    intro:
      "Upgrade Raksha Bandhan gifting beyond supermarket chocolates. Browse ready-to-gift crochet hampers, beaded heart bags, evil eye charms, plushies for sisters, and Himachali topis & wool mufflers for brothers.",
    buyingGuide: [
      {
        heading: 'For Sisters Who Love Aesthetic Keepsakes',
        body: 'Ready-boxed sunflower gift hampers (₹378), satin rose bouquets (₹300), and mini heart beaded bags feel personal and look great in photos years later.',
      },
      {
        heading: 'For Brothers & Long-Distance Delivery',
        body: 'Pair a Himachali Border Topi (₹274) or Cream Wool Muffler (₹225) with an evil eye car-mirror charm (₹239) and ship directly anywhere in India.',
      },
    ],
    faqs: [
      {
        question: 'Can I send Rakhi gifts directly across states in India?',
        answer: 'Yes. We ship pan-India in 3–7 working days after dispatch; order 8–10 days before Rakhi for stress-free arrival.',
      },
      {
        question: 'Are Rakhi gift hampers eligible for free shipping?',
        answer: 'Yes. Any order ₹399 or above qualifies for free standard courier delivery across India.',
      },
      {
        question: 'What coupon works on Rakhi gift boxes?',
        answer: 'Use WELCOME10 for 10% off orders ₹299+ or HIMALAYA250 for ₹250 off orders ₹1,199+.',
      },
    ],
    match: {
      includeKeywords: ['hamper', 'gift box', 'bouquet', 'beaded', 'handbag', 'potli', 'topi', 'muffler', 'evil eye', 'plush', 'teddy', 'bunny', 'walnut'],
    },
    relatedHubPaths: ['/gifts/for/sister', '/gifts/for/him', '/collections/gift-hampers-and-boxes', '/gifts/under-499'],
    relatedBlogSlugs: ['rakhi-gifts-for-sister-handmade-hampers-india', 'how-to-wear-style-himachali-topi-kullu-cap-guide'],
    priority: '0.84',
  },
  {
    kind: 'gifts',
    slug: 'diwali',
    path: '/gifts/diwali',
    groupLabel: 'By Occasion',
    eyebrow: 'Festive Decor & Gifting',
    label: 'Diwali Gifts',
    h1: 'Diwali Handmade Gifts, Door Torans & Decor Hampers',
    seoTitle: 'Diwali Handmade Gifts & Torans India | Dear Hills',
    metaDescription:
      'Shop festive Diwali gifts: woolen door torans (₹351), evil eye hangings, floral mats, Chamba walnuts & gift hampers. Bulk quotes & free shipping ₹399+.',
    heroImage: '/images/handmade/owl-evil-eye-set-of-2-wall-hanging-1.jpg',
    heroAlt: 'Colourful handmade owl evil eye wall hanging set of 2 Diwali decor gift',
    intro:
      "Brighten doorways, living rooms, and festive gifting lists with reusable handmade woolen torans, floral floor mats, owl evil eye hangings, crochet hampers, embroidered potlis, and Chamba Kagzi walnut boxes.",
    buyingGuide: [
      {
        heading: 'Reusable Festive Home Decor',
        body: 'Unlike plastic garlands thrown out after one evening, wool flower door torans (₹351), wooden evil eye hangings (₹173), and floral floor mats (₹280) come back every festival season.',
      },
      {
        heading: 'Dry Fruit & Corporate Diwali Hampers',
        body: 'Combine Chamba thin-shell Kagzi walnuts (1 kg ₹649) with woven winter shawls or crochet keepsakes, and unlock ₹250 off with HIMALAYA250 on orders ₹1,199+.',
      },
    ],
    faqs: [
      {
        question: 'Does Dear Hills take corporate Diwali return-gift orders?',
        answer: 'Yes. Submit quantities (10+ pieces) on /bulk-orders or email anshuar9065@gmail.com for pricing and timelines.',
      },
      {
        question: 'Which festive decor items fit under ₹400?',
        answer: 'Owl evil eye hangings (₹150–₹177), Woolen Floral Floor Mat Set (₹280), Woolen Door Toran (₹351), and Sunflower Curtain Tiebacks (₹340).',
      },
      {
        question: 'Is Cash on Delivery available on Diwali decor?',
        answer: 'Yes, on eligible orders over ₹249 across India (+₹9 COD fee).',
      },
    ],
    match: {
      includeKeywords: ['toran', 'wall hanging', 'evil eye', 'mat', 'curtain', 'hamper', 'potli', 'walnut', 'akhroat', 'shawl', 'basket', 'storage'],
    },
    relatedHubPaths: ['/gifts/housewarming', '/gifts/wedding-return-gifts', '/collections/crochet-home-decor', '/bulk-orders'],
    relatedBlogSlugs: ['diwali-handmade-gifts-torans-hampers-india', 'housewarming-handmade-gifts-torans-pots-mats-india'],
    priority: '0.84',
  },
  {
    kind: 'gifts',
    slug: 'christmas',
    path: '/gifts/christmas',
    groupLabel: 'By Occasion',
    eyebrow: 'Winter Holiday Gifting',
    label: 'Christmas Gifts',
    h1: 'Christmas & Winter Handmade Gifts in India',
    seoTitle: 'Christmas & Winter Handmade Gifts | Dear Hills',
    metaDescription:
      'Shop cozy Christmas gifts: crochet teddy plushies, wool shawls & mufflers (₹216+), flower pots & festive hampers. Free shipping at ₹399+ & COD over ₹249.',
    heroImage: '/images/handmade/crochet-teddy-bear-bowtie-436-1.jpg',
    heroAlt: 'Handmade cream crochet teddy bear with brown bow tie Christmas gift',
    intro:
      "Warm up December gifting with cuddly knitted teddy bears and bunnies, woven Himalayan-style winter shawls and wool mufflers, festive crochet hampers, and Himachali velvet caps shipped across India.",
    buyingGuide: [
      {
        heading: 'Cozy Winter Wearables',
        body: 'Cream and black wool shawls (₹308–₹471), geometric tassel mufflers (₹225–₹244), and velvet-band Himachali caps suit chilly Delhi, Chandigarh, Bengaluru, and hill-station evenings.',
      },
      {
        heading: 'Playful Keepsakes Under ₹500',
        body: 'Fluffy teddy keychains, mini bouquets, bunny amigurumi plushies, and boxed hampers make charming stocking stuffers and tree-side surprises.',
      },
    ],
    faqs: [
      {
        question: 'Can I buy Secret Santa gifts under ₹300 here?',
        answer: 'Yes. Browse /gifts/secret-santa for desk pots, keychains, mufflers, and mini bouquets under ₹300–₹500.',
      },
      {
        question: 'Are winter shawls & plushies ready to dispatch?',
        answer: 'Yes. All indexed products on this page are currently live and in stock for dispatch within 2 working days.',
      },
      {
        question: 'Which discount code saves most on winter gift boxes?',
        answer: 'Use WELCOME10 (10% off ₹299+) or HIMALAYA250 (₹250 off ₹1,199+).',
      },
    ],
    match: {
      includeKeywords: ['teddy', 'bunny', 'chick', 'lamb', 'shawl', 'stole', 'muffler', 'topi', 'cap', 'hamper', 'jacket', 'rose'],
    },
    relatedHubPaths: ['/gifts/secret-santa', '/gifts/winter-gifts', '/collections/winter-combo-gifts', '/collections/crochet-plushies'],
    relatedBlogSlugs: ['secret-santa-office-farewell-gifts-under-500-india', 'wool-vs-acrylic-vs-blended-winter-shawl-buying-guide-india'],
    priority: '0.80',
  },
  {
    kind: 'gifts',
    slug: 'secret-santa',
    path: '/gifts/secret-santa',
    groupLabel: 'By Occasion',
    eyebrow: 'Office & College Exchanges',
    label: 'Secret Santa',
    h1: 'Secret Santa Gifts Under ₹500 in India (Unisex Picks)',
    seoTitle: 'Secret Santa Gifts Under ₹500 India | Dear Hills',
    metaDescription:
      'Find unique Secret Santa gifts under ₹500: crochet flower pots (₹145), evil eye charms, wool mufflers (₹225+) & teddy keychains. Free shipping ₹399+.',
    heroImage: '/images/handmade/crochet-pink-chick-flower-plush-1.jpg',
    heroAlt: 'Handmade pink crochet chick flower plush Secret Santa gift under ₹500',
    intro:
      "Done with generic coffee mugs and socks? Pick memorable, unisex Secret Santa gifts under ₹500—knitted desk flower pots, evil eye car/bag charms, cozy wool mufflers, teddy keychains, and mini bouquets.",
    buyingGuide: [
      {
        heading: 'Safe Unisex Picks for Colleagues You Barely Know',
        body: 'Neutral wool mufflers (₹225–₹244), crochet desk flower pots (₹145–₹290), and evil eye hanging charms (₹155–₹239) work smoothly for anyone on the team.',
      },
      {
        heading: 'Respect Strict Exchange Caps',
        body: 'Every item listed here sits at ₹499 or less before coupons—pair with a colleague order to hit ₹399+ free standard shipping.',
      },
    ],
    faqs: [
      {
        question: 'Are there Secret Santa gifts strictly under ₹200?',
        answer: 'Yes. Flower pots (₹145), owl hangings (₹150–₹177), evil eye keychains (₹155–₹198), and daisy mini bouquets (₹185).',
      },
      {
        question: 'Are prices GST-inclusive?',
        answer: 'Yes. All prices displayed on Dear Hills include GST with transparent shipping shown before checkout.',
      },
      {
        question: 'Can I pay via UPI without creating an account?',
        answer: 'Yes. Guest checkout supports Razorpay UPI, cards, and netbanking without forcing signup.',
      },
    ],
    match: {
      maxPricePaise: 50000,
      includeKeywords: ['pot', 'keychain', 'charm', 'muffler', 'evil eye', 'owl', 'teddy', 'chick', 'daisy', 'bouquet', 'topi', 'storage', 'basket'],
    },
    relatedHubPaths: ['/gifts/under-199', '/gifts/under-299', '/gifts/under-499', '/gifts/farewell-gifts'],
    relatedBlogSlugs: ['secret-santa-office-farewell-gifts-under-500-india', 'best-handmade-gifts-under-199-and-299-india'],
    priority: '0.80',
  },
  {
    kind: 'gifts',
    slug: 'farewell-gifts',
    path: '/gifts/farewell-gifts',
    groupLabel: 'By Occasion',
    eyebrow: 'Colleagues, Seniors & Friends',
    label: 'Farewell Gifts',
    h1: 'Handmade Farewell Gifts for Colleagues & Friends',
    seoTitle: 'Handmade Farewell Gifts India | Dear Hills',
    metaDescription:
      'Shop meaningful farewell gifts: knitted desk flower pots (₹145+), crochet plushies, wool mufflers, evil eye charms & bouquets. Free shipping at ₹399+.',
    heroImage: '/images/handmade/crochet-white-bunny-amigurumi-13cm-1.jpg',
    heroAlt: 'Handmade white crochet bunny amigurumi 13cm farewell keepsake gift',
    intro:
      "Send colleagues, college seniors, and moving friends off with something worth packing in their suitcase: everlasting crochet bouquets, lucky evil eye charms, desk flower pots, and soft winter wraps.",
    buyingGuide: [
      {
        heading: 'Easy to Pack & Travel-Safe',
        body: 'Unlike glass frames or fragile ceramic mugs, soft yarn flower pots, wool mufflers, crochet plushies, and woven bags travel effortlessly in cabin luggage.',
      },
      {
        heading: 'Group Farewell Pooling',
        body: 'Teams chipping in ₹1,000–₹1,500 can pair a shawl + bouquet + desk pot and apply HIMALAYA250 (₹250 off ₹1,199+) with free standard shipping.',
      },
    ],
    faqs: [
      {
        question: 'Which farewell gifts work for both men and women?',
        answer: 'Neutral wool mufflers (₹225–₹244), Himachali border caps (₹274), evil eye car/bag charms (₹155–₹239), and knitted desk pots (₹145–₹290).',
      },
      {
        question: 'Can we ship directly to their new city?',
        answer: 'Yes. We deliver across Indian PIN codes in 3–7 working days after dispatch.',
      },
      {
        question: 'Are returns accepted if a duplicate gift happens?',
        answer: 'Eligible unused items in original packaging can be returned within 7 days of delivery.',
      },
    ],
    match: {
      includeKeywords: ['pot', 'bouquet', 'muffler', 'shawl', 'evil eye', 'owl', 'bunny', 'teddy', 'keychain', 'charm', 'tote', 'topi'],
    },
    relatedHubPaths: ['/gifts/thank-you-gifts', '/gifts/secret-santa', '/gifts/for/friends', '/gifts/under-499'],
    relatedBlogSlugs: ['secret-santa-office-farewell-gifts-under-500-india', 'evil-eye-keychain-wall-hanging-meaning-gifts-india'],
    priority: '0.78',
  },
  {
    kind: 'gifts',
    slug: 'thank-you-gifts',
    path: '/gifts/thank-you-gifts',
    groupLabel: 'By Occasion',
    eyebrow: 'Small Gestures, Big Warmth',
    label: 'Thank-You Gifts',
    h1: 'Thoughtful Thank-You Handmade Gifts in India',
    seoTitle: 'Thank-You Handmade Gifts India | Dear Hills',
    metaDescription:
      'Say thank you with lasting handmade gifts: knitted flower pots (₹145+), daisy bouquets, evil eye charms & Chamba walnuts. Free shipping at ₹399+.',
    heroImage: '/images/handmade/blue-crochet-flower-bouquet-1.jpg',
    heroAlt: 'Handmade blue cotton crochet flower bouquet thank-you gift',
    intro:
      "Show appreciation to hosts, doctors, mentors, neighbours, or clients with compact handmade gestures that sit warmly on desks and shelves long after fresh flowers fade.",
    buyingGuide: [
      {
        heading: 'Under-₹300 Thank-You Picks',
        body: 'Pink flower pots (₹145), sunflower storage organizers (₹203), daisy mini bouquets (₹185), and owl hangings (₹150–₹177) feel thoughtful without looking extravagant.',
      },
      {
        heading: 'Host & Client Gratitude Boxes',
        body: 'Upgrade with Chamba Kagzi walnuts (₹649) or a woven winter stole for house hosts, doctors, or business partners.',
      },
    ],
    faqs: [
      {
        question: 'What is a classy thank-you gift for a host?',
        answer: 'A Crochet Daisy Flower Pot (₹290), Wooden Owl Evil Eye Hanging (₹173), or Chamba Thin-Shell Kagzi Walnuts 1 kg (₹649).',
      },
      {
        question: 'Do orders qualify for free shipping?',
        answer: 'Standard shipping is flat ₹29 below ₹399 and free on orders ₹399 or above.',
      },
      {
        question: 'Are bulk thank-you favors available?',
        answer: 'Yes. Request quotes for 10+ pieces at /bulk-orders or via WhatsApp +91 9317932859.',
      },
    ],
    match: {
      includeKeywords: ['pot', 'bouquet', 'daisy', 'tulip', 'owl', 'evil eye', 'storage', 'walnut', 'stole', 'toran', 'basket'],
    },
    relatedHubPaths: ['/gifts/teachers-day', '/gifts/housewarming', '/gifts/under-299', '/bulk-orders'],
    relatedBlogSlugs: ['best-handmade-gifts-under-199-and-299-india', 'teachers-day-handmade-keepsake-gifts-india'],
    priority: '0.78',
  },

  // =========================================================================
  // 2. ADDITIONAL RECIPIENT HUBS (/gifts/for/*)
  // =========================================================================
  {
    kind: 'gifts-for',
    slug: 'sister',
    path: '/gifts/for/sister',
    groupLabel: 'By Recipient',
    eyebrow: 'Gifts for Sister',
    label: 'For Sister',
    h1: 'Handmade Gifts for Sister in India: Cute & Aesthetic Picks',
    seoTitle: 'Handmade Gifts for Sister India | Dear Hills',
    metaDescription:
      'Shop cute gifts for sister: crochet bouquets, sunflower sling bags, beaded mini purses, plushies & evil eye charms (₹145+). Free shipping at ₹399+.',
    heroImage: '/images/handmade/pink-textured-crochet-handbag-1.jpg',
    heroAlt: 'Pink textured handmade crochet bucket handbag gift for sister',
    intro:
      "Whether it's her birthday, Rakhi, graduation, or just teasing-free appreciation, pick aesthetic gifts she'll actually use: crochet flower bouquets, sunflower sling bags, beaded mini purses, bunny plushies, and evil eye keychains.",
    buyingGuide: [
      {
        heading: 'For Younger Sisters & College Life',
        body: 'Pink sunflower sling bags (₹288), teddy bear keychains (₹201), chick/bunny amigurumi plushies, and daisy bag charms match everyday campus style.',
      },
      {
        heading: 'For Elder Sisters & Party Looks',
        body: 'Floral crystal & pearl beaded handbags (₹533–₹757) and maroon/red chain crochet slings (₹660–₹675) bring festive elegance at honest prices.',
      },
    ],
    faqs: [
      {
        question: 'What are popular gifts for sister under ₹400?',
        answer: 'Sunflower Sling Bag (₹288), Heart Love Gift Box (₹209), Satin Rose Bouquet (₹300), and Sunflower Gift Hamper (₹378).',
      },
      {
        question: 'Can I pay Cash on Delivery?',
        answer: 'Yes. COD works across India on eligible orders over ₹249 (+₹9 handling fee).',
      },
      {
        question: 'Is there a coupon for sister gifts above ₹599?',
        answer: 'Use WELCOME10 (10% off ₹299+) or check /offers for active seasonal codes like VALENTINE15.',
      },
    ],
    match: {
      includeKeywords: ['bouquet', 'sling', 'handbag', 'beaded', 'pearl', 'teddy', 'bunny', 'chick', 'sunflower', 'evil eye', 'hamper', 'hair'],
    },
    relatedHubPaths: ['/gifts/rakhi', '/gifts/for/her', '/collections/crochet-and-beaded-bags', '/gifts/under-499'],
    relatedBlogSlugs: ['rakhi-gifts-for-sister-handmade-hampers-india', 'crochet-bag-beaded-pearl-handbag-price-guide-india'],
    priority: '0.82',
  },
  {
    kind: 'gifts-for',
    slug: 'wife',
    path: '/gifts/for/wife',
    groupLabel: 'By Recipient',
    eyebrow: 'Gifts for Wife',
    label: 'For Wife',
    h1: 'Romantic & Useful Handmade Gifts for Wife in India',
    seoTitle: 'Handmade Gifts for Wife India | Dear Hills',
    metaDescription:
      'Shop meaningful gifts for wife: forever crochet rose bouquets, pearl beaded purses, woven winter shawls & gift boxes. Free shipping at ₹399+ & COD.',
    heroImage: '/images/handmade/rosy-light-green-floral-beaded-bag-1.jpg',
    heroAlt: 'Handmade floral beaded handbag gift for wife on Dear Hills',
    intro:
      "Celebrate anniversaries, birthdays, and quiet evenings with thoughtful gifts crafted to stay beautiful: knitted forever rose bouquets, floral pearl-beaded purses, soft winter shawls, and curated gift boxes.",
    buyingGuide: [
      {
        heading: 'Pair Romance With Everyday Elegance',
        body: 'Combine a classic black or cream woven winter stole with a forever rose bouquet or crystal pearl clutch to hit ₹599+ easily for extra coupon savings and free shipping.',
      },
      {
        heading: 'Hassle-Free Surprise Ordering',
        body: 'Check out without forcing signup, pay via Razorpay UPI/card, and rely on our 7-day return window for eligible unused items.',
      },
    ],
    faqs: [
      {
        question: 'Which bouquets last longest without maintenance?',
        answer: 'Knitted yarn, satin ribbon, and pipe-cleaner flower bouquets need zero watering and keep their shape for years with light dry dusting.',
      },
      {
        question: 'Does Dear Hills disclose exact bag and shawl materials?',
        answer: 'Yes. Product pages list yarn, acrylic/wool blend, bead finish, and dimensions clearly before checkout.',
      },
      {
        question: 'How fast is pan-India shipping?',
        answer: 'Typical delivery is 3–7 working days after dispatch within 2 working days.',
      },
    ],
    match: {
      includeKeywords: ['rose', 'bouquet', 'pearl', 'beaded', 'handbag', 'shawl', 'stole', 'jacket', 'hamper', 'potli'],
    },
    relatedHubPaths: ['/gifts/anniversary', '/gifts/valentines', '/collections/pearl-and-beaded-bags', '/collections/shawls-and-stoles'],
    relatedBlogSlugs: ['valentine-gift-for-girlfriend-wife-india-guide', 'crochet-vs-pipe-cleaner-vs-real-flower-bouquet-india'],
    priority: '0.82',
  },
  {
    kind: 'gifts-for',
    slug: 'boyfriend',
    path: '/gifts/for/boyfriend',
    groupLabel: 'By Recipient',
    eyebrow: 'Gifts for Boyfriend',
    label: 'For Boyfriend',
    h1: 'Thoughtful Gifts for Boyfriend Under ₹900 in India',
    seoTitle: 'Gifts for Boyfriend Under ₹900 India | Dear Hills',
    metaDescription:
      'Shop practical gifts for boyfriend: wool winter mufflers (₹225+), Himachali topis (₹274+), shawls, evil eye charms & Chamba walnuts. Free ship ₹399+.',
    heroImage: '/images/select/dh-sel-mfl-07-1.jpg',
    heroAlt: 'Warm woven Himalayan pattern winter muffler gift for boyfriend',
    intro:
      "Finding a non-cliché gift for him is easy when you focus on things he actually wears and keeps: soft wool mufflers, iconic Himachali border caps, car/bike evil eye charms, cozy winter shawls, and Chamba walnut boxes.",
    buyingGuide: [
      {
        heading: 'Under-₹300 Practical Picks',
        body: 'Men’s Cream Wool Muffler (₹225), Unisex Beige Embroidered Muffler (₹236), Himalayan Pattern Muffler (₹244), Himachali Border Topi (₹274), and Evil Eye Car-Mirror Charm (₹239).',
      },
      {
        heading: 'Winter Pairing Combo',
        body: 'Pair a Himachali cap with a geometric muffler to cross ₹499—free standard shipping applies automatically at ₹399+, plus 10% off via WELCOME10.',
      },
    ],
    faqs: [
      {
        question: 'Can I buy a practical gift for boyfriend under ₹500?',
        answer: 'Yes. Every muffler, Himachali topi, keychain, and several woven shawls sit comfortably below ₹500.',
      },
      {
        question: 'Is Cash on Delivery available?',
        answer: 'Yes, on eligible orders strictly over ₹249 (+₹9 COD fee).',
      },
      {
        question: 'Do shawls and mufflers list exact dimensions?',
        answer: 'Yes. Check each product page for exact length, width, and material composition.',
      },
    ],
    match: {
      includeKeywords: ['muffler', 'topi', 'cap', 'shawl', 'stole', 'walnut', 'akhroat', 'evil eye', 'keychain', 'charm'],
    },
    relatedHubPaths: ['/gifts/for/him', '/collections/mufflers-and-winter-wear', '/collections/himachali-caps-and-topis', '/gifts/winter-gifts'],
    relatedBlogSlugs: ['valentine-gift-for-boyfriend-husband-india-guide', 'how-to-wear-style-himachali-topi-kullu-cap-guide'],
    priority: '0.80',
  },
  {
    kind: 'gifts-for',
    slug: 'best-friend',
    path: '/gifts/for/best-friend',
    groupLabel: 'By Recipient',
    eyebrow: 'Gifts for Best Friend',
    label: 'For Best Friend',
    h1: 'Cute Handmade Gifts for Best Friend in India (₹145+)',
    seoTitle: 'Cute Gifts for Best Friend India | Dear Hills',
    metaDescription:
      'Shop cute handmade best friend gifts: daisy & sunflower keychains, evil eye charms, plushies, mini bouquets & boho bags. Free shipping at ₹399+.',
    heroImage: '/images/handmade/crochet-sunflower-evil-eye-bow-gift-box-1.jpg',
    heroAlt: 'Handmade crochet sunflower evil eye and bow gift box for best friend',
    intro:
      "Inside jokes deserve better than a last-minute voucher. Surprise your best friend with sunflower & evil eye gift boxes, knitted desk pots, bunny plushies, matching keychains, and boho crossbody bags.",
    buyingGuide: [
      {
        heading: 'Under-₹250 "Just Because" Surprises',
        body: 'Evil eye bag charms (₹155), owl wall hangings (₹150–₹177), daisy mini bouquets (₹185), and teddy keychains (₹201) brighten rough exam or work weeks immediately.',
      },
      {
        heading: 'Birthday Upgrade Hampers',
        body: 'Pick the Sunflower + Evil Eye Bow Gift Box (₹378) or Happy Birthday Tulip Bouquet (₹550) for zero-effort gifting ready straight out of the parcel.',
      },
    ],
    faqs: [
      {
        question: 'Which best friend gifts fit under ₹399?',
        answer: 'Over 40 handmade bouquets, flower pots, keychains, wall hangings, totes, and gift boxes cost under ₹399.',
      },
      {
        question: 'Are COD orders accepted?',
        answer: 'Yes, for eligible orders over ₹249 across India (+₹9 handling fee).',
      },
      {
        question: 'Can I add a second gift to unlock free shipping?',
        answer: 'Yes! Standard shipping turns free at ₹399+, and WELCOME10 takes 10% off at ₹299+.',
      },
    ],
    match: {
      includeKeywords: ['sunflower', 'evil eye', 'daisy', 'keychain', 'charm', 'plush', 'bunny', 'teddy', 'chick', 'hamper', 'pot', 'macrame'],
    },
    relatedHubPaths: ['/gifts/friendship-day', '/gifts/birthday', '/collections/sunflower-gifts', '/collections/evil-eye-gifts'],
    relatedBlogSlugs: ['friendship-day-crochet-gifts-keychains-under-300-india', 'sunflower-crochet-gifts-bouquets-bags-decor-india'],
    priority: '0.80',
  },

  // =========================================================================
  // 3. HIGH-INTENT COLLECTIONS (/collections/*)
  // =========================================================================
  {
    kind: 'collections',
    slug: 'himachali-caps-and-topis',
    path: '/collections/himachali-caps-and-topis',
    groupLabel: 'By Collection',
    eyebrow: 'Traditional Headwear',
    label: 'Himachali Caps & Topis',
    h1: 'Himachali Caps & Kullu-Style Topis Online India',
    seoTitle: 'Himachali Caps & Topis Online India | Dear Hills',
    metaDescription:
      'Shop Himachali border topis, ethnic pattern caps & emerald velvet winter caps (₹274–₹619) dispatched from Himachal. Free shipping ₹399+ & COD.',
    heroImage: '/images/select/dh-sel-gmk-05-1.jpg',
    heroAlt: 'Emerald makhmal velvet band Himachali winter cap on Dear Hills',
    intro:
      "Wear or gift the iconic silhouette of Himachal Pradesh. Browse patterned border topis, everyday ethnic-trim caps, and emerald makhmal velvet winter caps suited for weddings, cultural days, treks, and winter gifting.",
    buyingGuide: [
      {
        heading: 'Choosing Between Border, Ethnic Pattern & Velvet Caps',
        body: 'Patterned border topis (₹274–₹286) fit daily heritage styling and group events comfortably, while emerald velvet-band caps (₹619) bring richer festive finish for weddings and formal gifting.',
      },
      {
        heading: 'Honest Select Sourcing Note',
        body: 'Each Dear Hills Select headwear listing states exact trim, sizing fit, and sourcing details transparently—never falsely stamped GI unless verified documentation is on file.',
      },
    ],
    faqs: [
      {
        question: 'What is the starting price for a Himachali topi?',
        answer: 'Select Himachali border topis start at ₹274 on Dear Hills, with GST included.',
      },
      {
        question: 'Do Himachali caps qualify for Cash on Delivery?',
        answer: 'Yes. Every cap is above ₹249 and qualifies for COD (+₹9 fee) across India.',
      },
      {
        question: 'Can we order matching topis for weddings or college cultural days?',
        answer: 'Yes! Visit /bulk-orders or WhatsApp +91 9317932859 for matching quantity quotes.',
      },
    ],
    match: { categorySlugs: ['caps-and-headwear'] },
    relatedHubPaths: ['/collections/mufflers-and-winter-wear', '/collections/shawls-and-stoles', '/gifts/for/him', '/bulk-orders'],
    relatedBlogSlugs: ['how-to-wear-style-himachali-topi-kullu-cap-guide', 'meaningful-himachali-winter-gift-ideas-shawls-caps-walnuts'],
    priority: '0.84',
  },
  {
    kind: 'collections',
    slug: 'shawls-and-stoles',
    path: '/collections/shawls-and-stoles',
    groupLabel: 'By Collection',
    eyebrow: 'Winter Handloom & Woven Wraps',
    label: 'Shawls & Stoles',
    h1: 'Winter Shawls & Woven Stoles Online India (₹216+)',
    seoTitle: 'Winter Shawls & Stoles India (₹216+) | Dear Hills',
    metaDescription:
      'Shop woven winter shawls & stoles (₹216–₹625): acrylic ethnic borders, wool paisley wraps & Kullu-style patterns. Free shipping ₹399+ & COD > ₹249.',
    heroImage: '/images/own/dh-own-ows-01-1.jpg',
    heroAlt: 'Cream wool winter shawl with woven geometric border and tassels',
    intro:
      "Compare honest fabric grades before you buy. Explore cream acrylic everyday shawls, classic black paisley wool wraps, multicolor woven shawls, and Kullu-style patterned stoles with exact materials stated upfront.",
    buyingGuide: [
      {
        heading: 'Wool vs Acrylic Blends — Honest Guide',
        body: 'Acrylic ethnic-border shawls (₹216) are lightweight, easy to wash, and ideal for casual travel, while wool and heavier woven wraps (₹308–₹625) deliver richer drape and winter warmth.',
      },
      {
        heading: 'Pairing for Free Shipping & Discounts',
        body: 'A single ₹352 shawl plus a ₹225 muffler crosses ₹577—unlocking free standard shipping (₹399+) and 10% off via WELCOME10.',
      },
    ],
    faqs: [
      {
        question: 'Are all winter shawls labelled accurately by fibre type?',
        answer: 'Yes. We distinguish acrylic, wool, and partner-sourced Kullu-style weaves clearly on every product page.',
      },
      {
        question: 'What is the cheapest shawl on Dear Hills?',
        answer: 'The Cream Acrylic Woven Ethnic Border Winter Shawl starts at ₹216.',
      },
      {
        question: 'Can I return a shawl if the shade looks different?',
        answer: 'Yes. Unused shawls with tags in original packaging can be returned within 7 days of delivery.',
      },
    ],
    match: { categorySlugs: ['shawls-and-weaves'] },
    relatedHubPaths: ['/collections/mufflers-and-winter-wear', '/collections/winter-combo-gifts', '/gifts/for/mom', '/gifts/mothers-day'],
    relatedBlogSlugs: ['wool-vs-acrylic-vs-blended-winter-shawl-buying-guide-india', 'how-to-choose-winter-shawl-or-stole-india-guide'],
    priority: '0.86',
  },
  {
    kind: 'collections',
    slug: 'mufflers-and-winter-wear',
    path: '/collections/mufflers-and-winter-wear',
    groupLabel: 'By Collection',
    eyebrow: 'Mufflers, Caps & Jackets',
    label: 'Mufflers & Winter Wear',
    h1: 'Wool Winter Mufflers & Himachali Winter Wear India',
    seoTitle: 'Wool Mufflers & Winter Wear India | Dear Hills',
    metaDescription:
      'Shop warm wool winter mufflers (₹225+), Himachali caps, shawls & women’s heritage-trim winter jackets (₹814). Free shipping at ₹399+ & COD > ₹249.',
    heroImage: '/images/own/dh-own-cmm-04-1.jpg',
    heroAlt: "Men's cream wool winter muffler with geometric tassel border",
    intro:
      "Layer up smartly for crisp mornings, hill trips, and city winters. Browse geometric tassel wool mufflers, embroidered unisex neck wraps, Himalayan-pattern mufflers, Himachali caps, shawls, and heritage-trim winter jackets.",
    buyingGuide: [
      {
        heading: 'Build a Warm 2-Piece Winter Kit Under ₹500',
        body: 'Combine any wool muffler (₹225–₹244) with a patterned Himachali border topi (₹274) or cream acrylic shawl (₹216) to cross ₹399 for free standard shipping.',
      },
      {
        heading: 'Easy Care & Storage',
        body: 'Air wool wraps gently after use, hand-wash cold with mild wool detergent when needed, and dry flat away from direct heaters.',
      },
    ],
    faqs: [
      {
        question: 'Are these mufflers unisex?',
        answer: 'Yes. Cream, beige, and Himalayan-pattern wraps suit both men and women comfortably.',
      },
      {
        question: 'What sizes are available for women’s winter jackets?',
        answer: 'Check the exact size chart and measurements directly on the Heritage Trim Women’s Winter Jacket listing.',
      },
      {
        question: 'Are winter wear orders eligible for COD?',
        answer: 'Yes. Orders strictly over ₹249 qualify for Cash on Delivery across India (+₹9 fee).',
      },
    ],
    match: { categorySlugs: ['winter-accessories', 'womens-winter-clothing', 'caps-and-headwear'] },
    relatedHubPaths: ['/collections/shawls-and-stoles', '/collections/himachali-caps-and-topis', '/gifts/winter-gifts', '/gifts/for/boyfriend'],
    relatedBlogSlugs: ['winter-mufflers-stoles-care-and-styling-guide', 'how-to-wear-style-himachali-topi-kullu-cap-guide'],
    priority: '0.82',
  },
  {
    kind: 'collections',
    slug: 'evil-eye-gifts',
    path: '/collections/evil-eye-gifts',
    groupLabel: 'By Collection',
    eyebrow: 'Nazar Protection Keepsakes',
    label: 'Evil Eye Gifts',
    h1: 'Handmade Evil Eye Keychains, Hangings & Gifts India',
    seoTitle: 'Evil Eye Keychains & Hangings India | Dear Hills',
    metaDescription:
      'Shop handmade evil eye keychains (₹155+), owl wall hangings (₹150+), car-mirror charms & flower pots. Pan-India delivery, free shipping at ₹399+.',
    heroImage: '/images/handmade/owl-evil-eye-combo-wall-decor-1.jpg',
    heroAlt: 'Handmade owl evil eye wall hanging combo white and rainbow decor',
    intro:
      "Bring playful colour and traditional good-vibe gifting to cars, backpacks, study desks, and entrance doors. Explore crochet evil eye keychains, Greek-pattern wooden owl hangings, tassel bag charms, and evil eye flower pots.",
    buyingGuide: [
      {
        heading: 'Wall Hangings vs Car & Bag Charms',
        body: 'Round crochet tassel keychains (₹155–₹229) clip neatly onto bags and keys, while owl wooden/combo wall hangings (₹150–₹177) suit doorways, balconies, and gifting hampers.',
      },
      {
        heading: 'Popular Housewarming & Return-Gift Favors',
        body: 'Lightweight, unbreakable, and priced from ₹150—ideal for bulk Diwali, griha pravesh, or wedding return-gift packets.',
      },
    ],
    faqs: [
      {
        question: 'What is the cheapest evil eye gift on Dear Hills?',
        answer: 'Colourful Owl Evil Eye Wall Hanging Set of 2 starts at ₹150; round crochet tassel keychains start at ₹155.',
      },
      {
        question: 'Can I buy evil eye items in bulk?',
        answer: 'Yes. Request 10+ piece quotes via /bulk-orders or WhatsApp +91 9317932859.',
      },
      {
        question: 'Are evil eye crafts handmade in Himachal?',
        answer: 'No. These items are curated from affiliated Indian handmade craft studios and transparently labelled on each product page.',
      },
    ],
    match: { includeKeywords: ['evil eye', 'nazar', 'owl'] },
    relatedHubPaths: ['/collections/crochet-keychains', '/gifts/housewarming', '/gifts/diwali', '/gifts/under-199'],
    relatedBlogSlugs: ['evil-eye-keychain-wall-hanging-meaning-gifts-india', 'crochet-evil-eye-keychains-sunflower-bag-charms-guide-india'],
    priority: '0.84',
  },
  {
    kind: 'collections',
    slug: 'sunflower-gifts',
    path: '/collections/sunflower-gifts',
    groupLabel: 'By Collection',
    eyebrow: 'Bright Handmade Picks',
    label: 'Sunflower Gifts',
    h1: 'Handmade Sunflower Crochet Gifts: Bags, Pots & Charms',
    seoTitle: 'Sunflower Crochet Gifts India | Dear Hills',
    metaDescription:
      'Shop sunny handmade sunflower gifts: crochet pots (₹224), keychains (₹198+), sling bags (₹288), curtain tiebacks & gift boxes. Free ship ₹399+.',
    heroImage: '/images/handmade/pink-crochet-sunflower-sling-bag-1.jpg',
    heroAlt: 'Pink handmade crochet crossbody sling bag with yellow sunflower applique',
    intro:
      "Nothing lifts a desk or outfit faster than handmade yarn sunflowers. Explore sunflower crochet flower pots, pearl-strap keychains, crossbody sling bags, desktop storage baskets, hair-pin gift boxes, and curtain tiebacks.",
    buyingGuide: [
      {
        heading: 'Build a Matching Sunflower Hamper',
        body: 'Combine the Crochet Sunflower Pot (₹224), Sunflower Storage Basket (₹203), and Sunflower Keychain Pack (₹198) into a sunny ₹625 birthday box qualifying for free shipping and coupons.',
      },
      {
        heading: 'Low-Maintenance Everlasting Bloom',
        body: 'Soft yarn petals keep their golden brightness all year—just brush off light dust periodically.',
      },
    ],
    faqs: [
      {
        question: 'What sunflower crochet gifts are available under ₹300?',
        answer: 'Sunflower Keychain Pack of 2 (₹198), Storage Basket (₹203), Pink/White Keychains (₹204), Flower Pot (₹224), and Pink Sling Bag (₹288).',
      },
      {
        question: 'Do sunflower gift boxes unlock COD?',
        answer: 'Yes. All eligible orders over ₹249 support COD across India (+₹9 fee).',
      },
      {
        question: 'Are sunflower curtain tiebacks sold as a pair?',
        answer: 'Yes—check the Set of 2 listing for exact dimensions and colour photos.',
      },
    ],
    match: { includeKeywords: ['sunflower'] },
    relatedHubPaths: ['/collections/crochet-bouquets', '/collections/crochet-keychains', '/gifts/birthday', '/gifts/for/best-friend'],
    relatedBlogSlugs: ['sunflower-crochet-gifts-bouquets-bags-decor-india', 'crochet-evil-eye-keychains-sunflower-bag-charms-guide-india'],
    priority: '0.82',
  },
  {
    kind: 'collections',
    slug: 'rose-bouquets',
    path: '/collections/rose-bouquets',
    groupLabel: 'By Collection',
    eyebrow: 'Forever Roses · Zero Wilting',
    label: 'Rose Bouquets',
    h1: 'Handmade Crochet & Satin Rose Bouquets India (₹209+)',
    seoTitle: 'Crochet & Satin Rose Bouquets India | Dear Hills',
    metaDescription:
      'Shop everlasting handmade rose bouquets: red woollen roses (₹217), pink satin pearl-net wrap (₹300) & 6-rose bunches. Free shipping ₹399+ & COD.',
    heroImage: '/images/handmade/crochet-lavender-white-rose-set-2-1.jpg',
    heroAlt: 'Handmade knitted lavender and white crochet rose set of 2 bouquet',
    intro:
      "Fresh roses fade in four days. Handcrafted crochet woollen roses, pearl-center satin rose bouquets, heart-shaped rose & teddy gift boxes, and 6-stem bunches stay photo-ready for years across every anniversary and Valentine Week.",
    buyingGuide: [
      {
        heading: 'Single Stems vs 6-Rose Statement Wraps',
        body: 'Crimson single/mini bouquets (₹217) and lavender-white sets (₹242) fit desk surprises cleanly, while 6-rose wrapped bunches (₹413–₹448) deliver dramatic presentation.',
      },
      {
        heading: 'Save on Rose + Gift Box Combos',
        body: 'Pair a Pink Satin Rose Bouquet (₹300) with a Heart Love Gift Box (₹209) to unlock free shipping at ₹399+ and 10% off via WELCOME10.',
      },
    ],
    faqs: [
      {
        question: 'Do rose bouquets include gift wrapping?',
        answer: 'Wrapped bouquets include satin ribbon/net presentation exactly as shown in each product gallery.',
      },
      {
        question: 'Are handmade rose bouquets COD-eligible?',
        answer: 'Yes. Every bouquet above ₹249 qualifies for COD across India (+₹9 fee).',
      },
      {
        question: 'How do I keep yarn and satin roses clean?',
        answer: 'Keep away from direct bathroom steam and dust gently with a soft dry makeup brush or cool air.',
      },
    ],
    match: { includeKeywords: ['rose'] },
    relatedHubPaths: ['/gifts/valentines', '/collections/crochet-bouquets', '/gifts/anniversary', '/gifts/for/girlfriend'],
    relatedBlogSlugs: ['rose-day-crochet-rose-bouquet-gifts-india', 'crochet-vs-pipe-cleaner-vs-real-flower-bouquet-india'],
    priority: '0.84',
  },
  {
    kind: 'collections',
    slug: 'pearl-and-beaded-bags',
    path: '/collections/pearl-and-beaded-bags',
    groupLabel: 'By Collection',
    eyebrow: 'Wedding, Festive & Party Clutches',
    label: 'Pearl & Beaded Bags',
    h1: 'Handmade Pearl & Beaded Handbags Online India',
    seoTitle: 'Pearl & Beaded Handbags India | Dear Hills',
    metaDescription:
      'Shop handmade floral pearl & crystal beaded party handbags, mini heart clutches & embellished evening bags (₹396–₹757). Free ship ₹399+ & COD.',
    heroImage: '/images/handmade/embellished-multicolor-fancy-handbag-1.jpg',
    heroAlt: 'Embellished multicolor handmade fancy beaded handbag for women',
    intro:
      "Stand out at weddings, sangeets, receptions, and cocktail nights with hand-beaded floral pearl handbags, Ahava mini heart clutches, foam-padded top-handle purses, and embellished evening slings.",
    buyingGuide: [
      {
        heading: 'Matching Bag Style to Occasion',
        body: 'Mini heart beaded clutches (₹396–₹533) complement Indo-western dresses, while floral crystal & pearl top-handle purses (₹647–₹757) shine with sarees and lehengas.',
      },
      {
        heading: 'Check Strap & Phone Capacity',
        body: 'Review dimensions on each listing before ordering to confirm whether your smartphone, keys, and lip gloss fit inside comfortably.',
      },
    ],
    faqs: [
      {
        question: 'Do pearl and beaded handbags get free shipping?',
        answer: 'Yes. Every beaded handbag except the ₹396 mini heart sits above ₹399 for automatic free standard shipping (and adding any ₹145 pot pushes ₹396 past ₹399!).',
      },
      {
        question: 'Is Cash on Delivery available?',
        answer: 'Yes, on all eligible bags over ₹249 across India (+₹9 handling fee).',
      },
      {
        question: 'Are beaded bags inspected before dispatch?',
        answer: 'Yes. Clasps, bead lines, and straps are checked prior to protective bubble packaging.',
      },
    ],
    match: { includeKeywords: ['beaded', 'pearl', 'fancy handbag', 'mini heart', 'crystal'] },
    relatedHubPaths: ['/collections/crochet-and-beaded-bags', '/gifts/for/wife', '/gifts/for/sister', '/gifts/for/her'],
    relatedBlogSlugs: ['crochet-bag-beaded-pearl-handbag-price-guide-india', 'valentine-gift-for-girlfriend-wife-india-guide'],
    priority: '0.82',
  },

  // =========================================================================
  // 4. ADDITIONAL MAJOR INDIA CITY DELIVERY GUIDES (/himachali-gifts/:city)
  // =========================================================================
  {
    kind: 'cities',
    slug: 'hyderabad',
    path: '/himachali-gifts/hyderabad',
    groupLabel: 'By City',
    eyebrow: 'Pan-India Delivery · Telangana',
    label: 'Hyderabad',
    h1: 'Handmade & Himachali Gifts Delivered to Hyderabad',
    seoTitle: 'Himachali & Crochet Gifts Hyderabad | Dear Hills',
    metaDescription:
      'Order handmade crochet bouquets, Chamba walnuts, shawls & Himachali caps delivered to Hyderabad in 4–7 working days. Free shipping ₹399+ & COD > ₹249.',
    heroImage: '/images/handmade/macrame-crossbody-bag.jpg',
    heroAlt: 'Handmade cotton macrame crossbody bag delivered to Hyderabad',
    intro:
      "Send curated Himachali winter wraps, Chamba Kagzi walnuts, and handmade crochet bouquets, bags, and gift boxes directly to HITEC City, Jubilee Hills, Banjara Hills, Gachibowli, and Secunderabad PIN codes.",
    buyingGuide: [
      {
        heading: 'Hyderabad Delivery Estimates & Packaging',
        body: 'Dispatched from Jaisinghpur, Kangra (176095) and partner studios in 2 working days, typically reaching Hyderabad in 4–7 working days in crush-resistant cartons.',
      },
      {
        heading: 'Top Picks for Hyderabad Weather & Celebrations',
        body: 'Everlasting crochet rose bouquets, pearl beaded bags, macrame totes, evil eye hangings, and Chamba dry fruits thrive year-round in warm Deccan weather.',
      },
    ],
    faqs: [
      {
        question: 'Is Cash on Delivery available across Hyderabad?',
        answer: 'Yes. Eligible orders strictly over ₹249 support COD across Hyderabad PIN codes (+₹9 COD fee).',
      },
      {
        question: 'When is shipping free to Telangana?',
        answer: 'Standard shipping is flat ₹29 below ₹399 and free on orders ₹399 or higher.',
      },
      {
        question: 'Are Hyderabad corporate bulk orders supported?',
        answer: 'Yes—get quotes for 10+ pieces at /bulk-orders or WhatsApp +91 9317932859.',
      },
    ],
    match: {
      includeKeywords: ['bouquet', 'macrame', 'bag', 'evil eye', 'walnut', 'shawl', 'topi', 'pot', 'hamper'],
    },
    relatedHubPaths: ['/himachali-gifts/bengaluru', '/himachali-gifts/mumbai', '/gifts/valentines', '/gifts/under-499'],
    relatedBlogSlugs: ['long-distance-valentine-gifts-pan-india-delivery', 'crochet-flower-bouquet-price-india-under-200-500'],
    priority: '0.72',
    cityMeta: {
      cityName: 'Hyderabad',
      stateLabel: 'Telangana',
      transitDays: '4–7 working days',
      giftingNote: 'Crochet bouquets, beaded bags, evil eye decor & Chamba walnuts suit year-round gifting.',
    },
  },
  {
    kind: 'cities',
    slug: 'kolkata',
    path: '/himachali-gifts/kolkata',
    groupLabel: 'By City',
    eyebrow: 'Pan-India Delivery · West Bengal',
    label: 'Kolkata',
    h1: 'Handmade & Himachali Gifts Delivered to Kolkata',
    seoTitle: 'Himachali & Crochet Gifts Kolkata | Dear Hills',
    metaDescription:
      'Shop crochet bouquets, woven winter shawls, macrame bags & Chamba walnuts delivered to Kolkata in 4–7 working days. Free shipping ₹399+ & COD > ₹249.',
    heroImage: '/images/handmade/hand-knotted-cotton-macrame-bucket-bag-1.jpg',
    heroAlt: 'Hand-knotted cotton macrame bucket bag delivered to Kolkata',
    intro:
      "Get thoughtful handmade keepsakes, artisanal woven shawls, Himachali caps, and Chamba walnuts delivered cleanly across South Kolkata, Salt Lake, New Town, Howrah, and Ballygunge PIN codes.",
    buyingGuide: [
      {
        heading: 'Festive & Winter Picks for Kolkata',
        body: 'Cream and classic black wool wraps suit Kolkata’s crisp December–January evenings, while floral beaded clutches, potlis, and woolen torans shine during festive gifting.',
      },
      {
        heading: 'Tracking & Returns',
        body: 'Every parcel includes live tracking after dispatch and 7-day return eligibility on unused non-perishable items.',
      },
    ],
    faqs: [
      {
        question: 'How long does shipping to Kolkata take?',
        answer: 'Orders normally dispatch within 2 working days and arrive in 4–7 working days across Kolkata.',
      },
      {
        question: 'Does free shipping cover Kolkata?',
        answer: 'Yes. Standard shipping is free on orders ₹399 or above (flat ₹29 below ₹399).',
      },
      {
        question: 'Is Cash on Delivery available?',
        answer: 'Yes, for eligible orders over ₹249 (+₹9 handling fee).',
      },
    ],
    match: {
      includeKeywords: ['shawl', 'stole', 'bouquet', 'macrame', 'beaded', 'toran', 'walnut', 'muffler', 'potli'],
    },
    relatedHubPaths: ['/himachali-gifts/delhi-ncr', '/himachali-gifts/hyderabad', '/collections/shawls-and-stoles', '/gifts/diwali'],
    relatedBlogSlugs: ['wool-vs-acrylic-vs-blended-winter-shawl-buying-guide-india', 'diwali-handmade-gifts-torans-hampers-india'],
    priority: '0.72',
    cityMeta: {
      cityName: 'Kolkata',
      stateLabel: 'West Bengal',
      transitDays: '4–7 working days',
      giftingNote: 'Lightweight wool stoles, macrame bags, festive torans & crochet gifts.',
    },
  },
  {
    kind: 'cities',
    slug: 'jaipur',
    path: '/himachali-gifts/jaipur',
    groupLabel: 'By City',
    eyebrow: 'Pan-India Delivery · Rajasthan',
    label: 'Jaipur',
    h1: 'Handmade & Himachali Gifts Delivered to Jaipur',
    seoTitle: 'Himachali & Crochet Gifts Jaipur | Dear Hills',
    metaDescription:
      'Order Himachali shawls, caps, crochet rose bouquets & wedding return gifts delivered to Jaipur in 3–6 working days. Free ship ₹399+ & COD > ₹249.',
    heroImage: '/images/handmade/boho-fringe-macrame-crossbody-offwhite-1.jpg',
    heroAlt: 'Boho fringe macrame crossbody sling bag delivered to Jaipur',
    intro:
      "North-India express dispatch brings woven shawls, Himachali topis, wedding-ready beaded bags, forever crochet bouquets, and bulk return gifts to Jaipur across Vaishali Nagar, Malviya Nagar, Mansarovar, and C-Scheme.",
    buyingGuide: [
      {
        heading: 'Wedding Season Return Gifts for Jaipur',
        body: 'Request custom 10+ to 200+ quotes on potli bags, evil eye hangings, knitted flower pots, and mini bouquets via /bulk-orders.',
      },
      {
        heading: 'Fast North-India Dispatch',
        body: 'Dispatched from Jaisinghpur, Kangra (176095) and partner studios with typical 3–6 working days transit to Rajasthan.',
      },
    ],
    faqs: [
      {
        question: 'How fast is delivery to Jaipur?',
        answer: 'Typical delivery takes 3–6 working days after dispatch.',
      },
      {
        question: 'Do Jaipur bulk wedding orders get custom pricing?',
        answer: 'Yes. Share product names, quantity, and PIN code on /bulk-orders or WhatsApp +91 9317932859.',
      },
      {
        question: 'What coupon applies on orders over ₹299?',
        answer: 'Apply WELCOME10 for 10% off orders ₹299+, or HIMALAYA250 for ₹250 off ₹1,199+.',
      },
    ],
    match: {
      includeKeywords: ['shawl', 'topi', 'cap', 'potli', 'beaded', 'bouquet', 'macrame', 'evil eye', 'toran', 'walnut'],
    },
    relatedHubPaths: ['/himachali-gifts/delhi-ncr', '/himachali-gifts/chandigarh', '/gifts/wedding-return-gifts', '/bulk-orders'],
    relatedBlogSlugs: ['haldi-mehendi-wedding-return-gifts-under-300-india', 'how-to-wear-style-himachali-topi-kullu-cap-guide'],
    priority: '0.72',
    cityMeta: {
      cityName: 'Jaipur',
      stateLabel: 'Rajasthan',
      transitDays: '3–6 working days',
      giftingNote: 'Ideal for destination wedding favors, winter shawls & boho macrame slings.',
    },
  },
  {
    kind: 'cities',
    slug: 'lucknow',
    path: '/himachali-gifts/lucknow',
    groupLabel: 'By City',
    eyebrow: 'Pan-India Delivery · Uttar Pradesh',
    label: 'Lucknow',
    h1: 'Handmade & Himachali Gifts Delivered to Lucknow',
    seoTitle: 'Himachali & Crochet Gifts Lucknow | Dear Hills',
    metaDescription:
      'Shop Himachali wool shawls, mufflers, crochet flower bouquets & Chamba walnuts delivered to Lucknow in 3–6 working days. Free ship ₹399+ & COD > ₹249.',
    heroImage: '/images/handmade/pure-cotton-boho-basket-tote-cream-1.jpg',
    heroAlt: 'Pure cotton boho basket tote shoulder bag delivered to Lucknow',
    intro:
      "Warm North-Indian winters call for honest woven wool shawls, mufflers, and Himachali topis—paired with everlasting crochet rose bouquets, plushies, and boho totes delivered directly to Gomti Nagar, Hazratganj, Indira Nagar, and Aliganj.",
    buyingGuide: [
      {
        heading: 'Winter & Wedding Picks for Lucknow',
        body: 'Pair a Classic Black Paisley Wool Shawl (₹352) with a Cream Wool Muffler (₹225) for comfortable fog-season warmth with free standard shipping.',
      },
      {
        heading: 'Cash on Delivery & Easy Guest Checkout',
        body: 'Order without creating an account and choose Razorpay online payment or COD above ₹249 across Lucknow PIN codes.',
      },
    ],
    faqs: [
      {
        question: 'When will my parcel reach Lucknow?',
        answer: 'Standard dispatch completes in 2 working days with typical 3–6 working days delivery to Lucknow.',
      },
      {
        question: 'Is shipping free above ₹399?',
        answer: 'Yes. Standard shipping is flat ₹29 below ₹399 and free at ₹399+.',
      },
      {
        question: 'Can I order wedding favors in bulk?',
        answer: 'Yes. Request quotes on 10+ items at /bulk-orders or email anshuar9065@gmail.com.',
      },
    ],
    match: {
      includeKeywords: ['shawl', 'stole', 'muffler', 'topi', 'cap', 'bouquet', 'tote', 'toran', 'walnut', 'hamper'],
    },
    relatedHubPaths: ['/himachali-gifts/delhi-ncr', '/himachali-gifts/jaipur', '/gifts/winter-gifts', '/gifts/wedding-return-gifts'],
    relatedBlogSlugs: ['wool-vs-acrylic-vs-blended-winter-shawl-buying-guide-india', 'haldi-mehendi-wedding-return-gifts-under-300-india'],
    priority: '0.72',
    cityMeta: {
      cityName: 'Lucknow',
      stateLabel: 'Uttar Pradesh',
      transitDays: '3–6 working days',
      giftingNote: 'Winter wool shawls, mufflers, Himachali caps & lasting crochet bouquets.',
    },
  },
];
