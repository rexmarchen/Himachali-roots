import type { IntentHub } from './intentHubs.js';

export const FESTIVAL_INTENT_HUBS_3: IntentHub[] = [
  // 1. BROAD HANDMADE GIFTS ONLINE INDIA HUB
  {
    kind: 'gifts',
    slug: 'handmade-gifts',
    path: '/gifts/handmade-gifts',
    groupLabel: 'By Occasion',
    eyebrow: 'All Handmade Gifts · ₹145+',
    label: 'Handmade Gifts',
    h1: 'Handmade Gifts Online in India (From ₹145)',
    seoTitle: 'Handmade Gifts Online India (₹145+) | Dear Hills',
    metaDescription:
      'Shop handmade gifts online in India from ₹145: crochet bouquets, pearl beaded bags, plushies, door torans, desk pots & wool shawls. Free ship ₹399+ & COD.',
    heroImage: '/images/handmade/pastel-crochet-bouquet.jpg',
    heroAlt: 'Handmade crochet flower bouquet gift box online in India on Dear Hills',
    intro:
      'Discover lasting handmade gifts crafted for birthdays, anniversaries, New Year, weddings, and everyday appreciation across India. From knitted crochet flower pots (₹145) and everlasting rose bouquets to floral pearl-beaded clutches, evil eye charms, plushies, and woven wool wraps, every listing includes GST with honest sourcing notes and pan-India courier delivery.',
    buyingGuide: [
      {
        heading: 'How to Pick Handmade Gifts by Budget',
        body: 'Under ₹199 covers desk flower pots, keychains, and owl wall hangings. Between ₹200 and ₹499 unlocks mini rose bouquets, wool mufflers, teddy love boxes, Himachali topis, and boho macrame slings. Above ₹499 brings 6-rose bunches, floral beaded handbags, plush bunnies, and complete gift hampers.',
      },
      {
        heading: 'Free Shipping, Coupons & Transparent Origin',
        body: 'Standard shipping is flat ₹29 below ₹399 and free at ₹399+. Eligible orders strictly over ₹249 unlock Cash on Delivery (+₹9 fee). Apply WELCOME10 (10% off ₹299+), VALENTINE15 (15% off ₹599+), or HIMALAYA250 (₹250 off ₹1,199+). Crochet gifts are curated from affiliated Indian craft studios and clearly marked on each listing.',
      },
    ],
    faqs: [
      {
        question: 'What is the starting price of handmade gifts on Dear Hills?',
        answer: 'Handmade gifts start at ₹145 (GST included) for the Pink Knitted Crochet Desk Flower Pot, with free standard shipping unlocking at ₹399+.',
      },
      {
        question: 'Is Cash on Delivery available on handmade gifts in India?',
        answer: 'Yes. Eligible orders strictly over ₹249 support Cash on Delivery (+₹9 handling fee) alongside Razorpay UPI, cards, and netbanking.',
      },
      {
        question: 'Can I order bulk handmade return gifts for weddings or offices?',
        answer: 'Yes. Request GST-inclusive pricing for 10+ pieces at /bulk-orders, email anshuar9065@gmail.com, or message WhatsApp +91 9317932859.',
      },
    ],
    match: {
      categorySlugs: ['crafts-and-handicrafts', 'gifting'],
    },
    relatedHubPaths: ['/gifts/new-year', '/gifts/under-299', '/gifts/under-499', '/collections/crochet-bouquets', '/bulk-orders'],
    relatedBlogSlugs: ['new-year-2027-handmade-gifts-under-500-india', 'crochet-flower-bouquet-price-india-under-200-500'],
    priority: '0.90',
  },

  // 2. NEW YEAR 2027 GIFTS
  {
    kind: 'gifts',
    slug: 'new-year',
    path: '/gifts/new-year',
    groupLabel: 'By Occasion',
    eyebrow: 'New Year 2027 · Fresh Starts',
    label: 'New Year 2027',
    h1: 'New Year 2027 Handmade Gifts Online in India (₹145+)',
    seoTitle: 'New Year 2027 Handmade Gifts India | Dear Hills',
    metaDescription:
      'Shop New Year 2027 gifts under ₹500: crochet flower pots (₹145), evil eye bag charms, teddy boxes, wool mufflers & shawls. Free ship ₹399+ & COD > ₹249.',
    heroImage: '/images/handmade/heart-gift-box-mini-teddy-roses-aurevian-1.jpg',
    heroAlt: 'Heart gift box with mini teddy and roses New Year 2027 gift',
    intro:
      'Welcome 2027 with thoughtful keepsakes people keep on their desks and wardrobes all year—zero disposable calendars or melted chocolates. Pair knitted desk plants, lucky blue evil eye charms, cozy winter mufflers, and boxed rose keepsakes starting at ₹145 with fast pan-India dispatch.',
    buyingGuide: [
      {
        heading: 'Best New Year Desk & Lucky-Start Gifts',
        body: 'Combine a Pink Knitted Crochet Flower Pot (₹145) with a Blue Nazar Eye Bag Charm (₹155) for ₹300—unlocking COD and WELCOME10 (10% off ₹299+). For cozy January mornings, pair a Cream Wool Muffler (₹225) with a Himachali Border Topi (₹274) for free shipping at ₹399+.',
      },
      {
        heading: 'Corporate Team & Client New Year Packs',
        body: 'Need 10 to 100 matching desk plants, mufflers, or dry-fruit boxes for January client gifting? Submit quantities and PIN code on /bulk-orders for GST-inclusive quotes.',
      },
    ],
    faqs: [
      {
        question: 'How fast do New Year 2027 gift orders deliver across India?',
        answer: 'Orders normally dispatch within 2 working days with typical 3–7 working days pan-India courier transit.',
      },
      {
        question: 'Which coupon code saves best on New Year 2027 combos?',
        answer: 'Use WELCOME10 for 10% off orders ₹299+, or HIMALAYA250 for ₹250 off gift crates ₹1,199+.',
      },
      {
        question: 'Do New Year gifts include Cash on Delivery?',
        answer: 'Yes. Eligible orders strictly over ₹249 support COD (+₹9 handling fee) without needing to create an account.',
      },
    ],
    match: {
      includeKeywords: ['flower pot', 'evil eye', 'nazar', 'muffler', 'shawl', 'teddy', 'bouquet', 'walnut', 'penguin'],
    },
    relatedHubPaths: ['/gifts/handmade-gifts', '/gifts/lohri', '/gifts/makar-sankranti', '/gifts/under-499', '/offers'],
    relatedBlogSlugs: ['new-year-2027-handmade-gifts-under-500-india', 'winter-mufflers-stoles-care-and-styling-guide'],
    priority: '0.88',
  },

  // 3. LOHRI GIFTS (13 JAN 2027)
  {
    kind: 'gifts',
    slug: 'lohri',
    path: '/gifts/lohri',
    groupLabel: 'By Occasion',
    eyebrow: 'Lohri · January 13, 2027',
    label: 'Lohri',
    h1: 'Lohri Gifts & Winter Hampers Online in India',
    seoTitle: 'Lohri Gifts & Winter Hampers India | Dear Hills',
    metaDescription:
      'Celebrate Lohri with cozy wool shawls (₹216+), Himachali caps, Chamba Kagzi akhroat (₹649/kg) & festive door torans. Free ship ₹399+ & COD over ₹249.',
    heroImage: '/images/produce/akhroat.jpg',
    heroAlt: 'Chamba Kagzi akhroat walnuts and winter gifts for Lohri 2027',
    intro:
      'Warm bonfire evenings call for practical winter gifts families actually treasure. Celebrate Lohri 2027—especially first Lohri and family gatherings across Punjab, Chandigarh, Delhi NCR, and Haryana—with unbleached Chamba Kagzi walnuts, woollen shawls, embroidered mufflers, festive door torans, and Kangra Santra orange crates.',
    buyingGuide: [
      {
        heading: 'Thoughtful First-Lohri & Elders Hampers',
        body: 'Combine Chamba Thin-Shell Kagzi Akhroat (₹649/kg) with a Classic Black Paisley Wool Shawl (₹352) and Himachali Border Topi (₹274) to hit ₹1,275—then apply HIMALAYA250 for ₹250 off with free standard shipping.',
      },
      {
        heading: 'North India Winter Dispatch Notes',
        body: 'Orders dispatch from Jaisinghpur, District Kangra (176095) normally within 2 working days, reaching Chandigarh, Punjab, and Delhi NCR smoothly in 3–6 working days.',
      },
    ],
    faqs: [
      {
        question: 'Can I build a Lohri dry-fruit and shawl combo?',
        answer: 'Yes. Add Chamba Kagzi Walnuts (₹649) with any shawl or muffler and apply HIMALAYA250 on carts ₹1,199+ to save ₹250.',
      },
      {
        question: 'Is free shipping available for Lohri orders?',
        answer: 'Yes. Standard shipping is free on all orders ₹399 or above (flat ₹29 below ₹399).',
      },
      {
        question: 'Are bulk family Lohri favors supported?',
        answer: 'Yes. Share quantities on /bulk-orders or WhatsApp +91 9317932859 for quotes on 10+ pieces.',
      },
    ],
    match: {
      includeKeywords: ['walnut', 'akhroat', 'shawl', 'stole', 'muffler', 'topi', 'cap', 'toran', 'orange', 'santra', 'apple'],
    },
    relatedHubPaths: ['/gifts/makar-sankranti', '/gifts/winter-gifts', '/himachali-gifts/chandigarh', '/himachali-gifts/delhi-ncr', '/collections/shawls-and-stoles'],
    relatedBlogSlugs: ['chamba-kagzi-akhroat-walnuts-price-benefits-how-to-check', 'meaningful-himachali-winter-gift-ideas-shawls-caps-walnuts'],
    priority: '0.84',
  },

  // 4. MAKAR SANKRANTI GIFTS (14 JAN 2027)
  {
    kind: 'gifts',
    slug: 'makar-sankranti',
    path: '/gifts/makar-sankranti',
    groupLabel: 'By Occasion',
    eyebrow: 'Makar Sankranti · January 14, 2027',
    label: 'Makar Sankranti',
    h1: 'Makar Sankranti Gifts, Dry Fruits & Door Decor India',
    seoTitle: 'Makar Sankranti Gifts Online India | Dear Hills',
    metaDescription:
      'Shop Makar Sankranti gifts: Chamba Kagzi walnuts (₹649/kg), Kangra Santra oranges (₹429), festive door torans & woven shawls. Free ship ₹399+ & COD.',
    heroImage: '/images/produce/oranges.jpg',
    heroAlt: 'Kangra Santra mandarin oranges and winter gifts for Makar Sankranti',
    intro:
      'Welcome harvest season and longer sunlit days with wholesome regional produce and festive home accents. Gift unbleached Chamba Kagzi akhroat, sweet Kangra Santra mandarin oranges, handmade woollen flower door torans, evil eye wall hangings, and warm everyday shawls delivered across India.',
    buyingGuide: [
      {
        heading: 'Wholesome Harvest Gift Crates',
        body: 'Pair Kinnaur Royal Gala Apples (₹499/2kg), Kangra Santra Oranges (₹429/2kg), and Chamba Kagzi Walnuts (₹649/1kg) for ₹1,577—apply HIMALAYA250 to save ₹250 with free standard shipping included.',
      },
      {
        heading: 'Festive Return Gifts for Neighbours & Relatives',
        body: 'Colourful Owl Evil Eye hangings (₹150–₹177), Crochet Desk Flower Pots (₹145), and Woollen Door Torans (₹351) make bright, lasting Sankranti exchange gifts.',
      },
    ],
    faqs: [
      {
        question: 'Do Kangra Santra oranges and Chamba walnuts ship free?',
        answer: 'Yes. Both items exceed ₹399 individually, so standard pan-India courier shipping is ₹0.',
      },
      {
        question: 'How long do Makar Sankranti parcels take to deliver?',
        answer: 'Dispatch normally completes within 2 working days with 3–7 working days transit across India.',
      },
      {
        question: 'Can I place a Sankranti gift order using Cash on Delivery?',
        answer: 'Yes. Eligible orders strictly over ₹249 support COD (+₹9 handling fee).',
      },
    ],
    match: {
      includeKeywords: ['walnut', 'akhroat', 'orange', 'santra', 'apple', 'toran', 'owl', 'evil eye', 'shawl', 'sunflower'],
    },
    relatedHubPaths: ['/gifts/lohri', '/gifts/pongal', '/gifts/housewarming', '/gifts/under-499', '/offers'],
    relatedBlogSlugs: ['himachal-orchard-box-apples-walnuts-oranges-delivery-india', 'kangra-santra-mandarin-oranges-vs-kinnaur-apples-guide'],
    priority: '0.84',
  },

  // 5. PONGAL GIFTS
  {
    kind: 'gifts',
    slug: 'pongal',
    path: '/gifts/pongal',
    groupLabel: 'By Occasion',
    eyebrow: 'Pongal · Harvest Festival',
    label: 'Pongal',
    h1: 'Pongal Gifts, Decor & Dry-Fruit Hampers Online',
    seoTitle: 'Pongal Gifts & Festive Decor India | Dear Hills',
    metaDescription:
      'Celebrate Pongal with sunflower crochet gifts, woollen door torans, Chamba Kagzi walnuts (₹649/kg) & pearl handbags. Free ship ₹399+ & pan-India COD.',
    heroImage: '/images/handmade/handmade-sunflower-storage-box.jpg',
    heroAlt: 'Handmade sunflower crochet storage basket gift for Pongal',
    intro:
      'Honour sunshine, abundance, and warm homes this Pongal with golden sunflower crochet accents, handmade flower door torans, festive pearl-beaded clutches, and crisp Himalayan walnut boxes delivered cleanly to Bengaluru, Chennai, Hyderabad, and towns across India.',
    buyingGuide: [
      {
        heading: 'Sun-Bright Home & Host Gifts',
        body: 'Sunflower Crochet Pots (₹224), Sunflower Storage Baskets (₹203), and Woollen Flower Door Torans (₹351) pair effortlessly with bright rangoli setups and lasting kitchen warmth.',
      },
      {
        heading: 'Long-Distance South India Transit Tips',
        body: 'For Chennai, Coimbatore, Kochi, and Bengaluru deliveries, allow 4–7 working days after dispatch and prefer dry-keeping gifts like walnuts, door torans, crochet florals, and woven bags.',
      },
    ],
    faqs: [
      {
        question: 'Does Dear Hills deliver Pongal gifts to Tamil Nadu and Bengaluru?',
        answer: 'Yes. We ship pan-India in 4–7 working days after dispatch with free standard shipping at ₹399+.',
      },
      {
        question: 'Which dry-fruit gift travels safely to South India?',
        answer: 'Chamba Thin-Shell Kagzi Akhroat (₹649/kg in-shell) stays naturally crisp and unspoiled without refrigeration.',
      },
      {
        question: 'Are coupon codes active for Pongal orders?',
        answer: 'Yes. Apply WELCOME10 (10% off ₹299+) or HIMALAYA250 (₹250 off ₹1,199+) at checkout.',
      },
    ],
    match: {
      includeKeywords: ['sunflower', 'toran', 'walnut', 'akhroat', 'beaded', 'flower pot', 'evil eye', 'owl', 'mat'],
    },
    relatedHubPaths: ['/gifts/makar-sankranti', '/himachali-gifts/bengaluru', '/himachali-gifts/hyderabad', '/collections/sunflower-gifts', '/gifts/housewarming'],
    relatedBlogSlugs: ['handmade-crochet-flower-pots-door-torans-home-decor-india', 'chamba-kagzi-akhroat-walnuts-price-benefits-how-to-check'],
    priority: '0.80',
  },

  // 6. BASANT PANCHAMI GIFTS
  {
    kind: 'gifts',
    slug: 'basant-panchami',
    path: '/gifts/basant-panchami',
    groupLabel: 'By Occasion',
    eyebrow: 'Basant Panchami · Spring Arrival',
    label: 'Basant Panchami',
    h1: 'Basant Panchami Gifts: Sunflower Crafts, Shawls & Decor',
    seoTitle: 'Basant Panchami Gifts & Decor India | Dear Hills',
    metaDescription:
      'Welcome spring on Basant Panchami with sunflower crochet pots (₹224), flower door torans, yellow accents & lightweight shawls. Free ship ₹399+ & COD.',
    heroImage: '/images/handmade/crochet-sunflower-pot.jpg',
    heroAlt: 'Handmade crochet sunflower flower pot gift for Basant Panchami',
    intro:
      'Celebrate Saraswati Puja and the first warmth of spring with sunlit yellow sunflower crafts, handcrafted flower door torans, study-desk yarn plants, and breezy woven shawls that brighten home temples, desks, and wardrobes.',
    buyingGuide: [
      {
        heading: 'Study Desk & Student Blessing Gifts',
        body: 'Pair a Crochet Sunflower Pot (₹224) with a Pink Knitted Flower Pot (₹145) or Grey Positive Penguin (₹274) for cheerful, zero-maintenance study tables and exam encouragement.',
      },
      {
        heading: 'Lightweight Spring Shawls & Festive Home Pairs',
        body: 'Early February mornings stay brisk—cream geometric wool shawls (₹308) and woollen floral door torans (₹351) transition cleanly from puja rooms to evening gatherings.',
      },
    ],
    faqs: [
      {
        question: 'Which yellow-themed handmade gifts suit Basant Panchami?',
        answer: 'Our Sunflower Gifts collection includes crochet sunflower pots (₹224), storage baskets (₹203), keychains, and cheerful yellow-accented floral decor.',
      },
      {
        question: 'Is free standard shipping included at ₹399+?',
        answer: 'Yes. Standard shipping drops from ₹29 to ₹0 once your subtotal reaches ₹399 after discounts.',
      },
      {
        question: 'Can schools or colleges order in bulk?',
        answer: 'Yes. Request quotes for 10+ pieces at /bulk-orders or WhatsApp +91 9317932859.',
      },
    ],
    match: {
      includeKeywords: ['sunflower', 'cream', 'toran', 'flower pot', 'daisy', 'shawl', 'mat'],
    },
    relatedHubPaths: ['/collections/sunflower-gifts', '/collections/crochet-home-decor', '/gifts/under-299', '/gifts/handmade-gifts', '/gifts/rose-day'],
    relatedBlogSlugs: ['crochet-flower-pot-desk-decor-ideas-work-from-home', 'handmade-crochet-flower-pots-door-torans-home-decor-india'],
    priority: '0.78',
  },

  // 7. ROSE DAY GIFTS (7 FEB 2027)
  {
    kind: 'gifts',
    slug: 'rose-day',
    path: '/gifts/rose-day',
    groupLabel: 'By Occasion',
    eyebrow: 'Rose Day · February 7, 2027',
    label: 'Rose Day',
    h1: 'Rose Day Forever Crochet & Satin Rose Bouquets India',
    seoTitle: 'Rose Day Forever Rose Bouquets India | Dear Hills',
    metaDescription:
      'Skip wilting florist stems. Gift everlasting crochet & satin rose bouquets (₹217–₹413) & heart rose boxes for Rose Day 2027. Free ship ₹399+ & COD > ₹249.',
    heroImage: '/images/handmade/crochet-red-pink-white-rose-bouquet-6-4.jpg',
    heroAlt: 'Handmade red pink and white knitted crochet rose bunch for Rose Day 2027',
    intro:
      'Real florist roses droop within 48 hours. Celebrate Rose Day (7 February) with everlasting handmade crochet and satin rose bouquets, lavender & white 2-rose sets, and heart-shaped teddy rose boxes—curated from affiliated Indian craft studios and shipped across India.',
    buyingGuide: [
      {
        heading: 'Most-Loved Forever Rose Picks',
        body: 'Pick the Lavender & White Crochet Rose Set of 2 (₹242) for understated minimalism, Pink Satin Rose Bouquet with Pearl Centers (₹300) for glossy gifting, or the 6-Rose Red/Pink/White Bunch (₹413) for automatic free standard shipping.',
      },
      {
        heading: 'Beat the Valentine Week Rush',
        body: 'Order 8–10 days before February 7 for calm pan-India delivery (typical 3–7 working days after dispatch) and apply VALENTINE15 (15% off ₹599+) while active!',
      },
    ],
    faqs: [
      {
        question: 'When should I order for Rose Day (February 7, 2027)?',
        answer: 'Order by late January so standard 3–7 working day transit after dispatch reaches your city comfortably ahead of February 7.',
      },
      {
        question: 'Does VALENTINE15 work on Rose Day bouquets?',
        answer: 'Yes. Apply VALENTINE15 on carts ₹599+ (valid through 15 February 2027) or WELCOME10 on carts ₹299+.',
      },
      {
        question: 'Are forever roses eligible for Cash on Delivery?',
        answer: 'Yes. Every eligible order strictly over ₹249 supports COD (+₹9 fee).',
      },
    ],
    match: {
      includeKeywords: ['rose', 'bouquet', 'tulip', 'flower'],
    },
    relatedHubPaths: ['/collections/rose-bouquets', '/gifts/valentines', '/gifts/teddy-day', '/gifts/for/girlfriend', '/offers'],
    relatedBlogSlugs: ['valentine-day-crochet-gift-ideas-under-500-india', 'rose-day-crochet-rose-bouquet-gifts-india'],
    priority: '0.86',
  },

  // 8. TEDDY DAY GIFTS (10 FEB 2027)
  {
    kind: 'gifts',
    slug: 'teddy-day',
    path: '/gifts/teddy-day',
    groupLabel: 'By Occasion',
    eyebrow: 'Teddy Day · February 10, 2027',
    label: 'Teddy Day',
    h1: 'Teddy Day Handmade Crochet Plushies & Gift Boxes India',
    seoTitle: 'Teddy Day Handmade Plushies Online | Dear Hills',
    metaDescription:
      'Gift soft handmade crochet teddy bears (₹201–₹482), floppy-ear bunnies, positive penguins & heart teddy rose boxes for Teddy Day. Free ship ₹399+ & COD.',
    heroImage: '/images/handmade/crochet-grey-penguin-positive-toy-1.jpg',
    heroAlt: 'Handmade crochet plushie gift for Teddy Day 2027',
    intro:
      'Replace generic mall plush toys with stitched handmade amigurumi keepsakes full of character. From fluffy brown teddy keychains (₹201) and positive penguins (₹274) to 20 cm overalls teddy bears (₹482) and heart-shaped teddy-rose gift boxes, every piece ships neatly packed across India.',
    buyingGuide: [
      {
        heading: 'Cute Combos Under ₹500',
        body: 'Combine the Heart Gift Box Mini Teddy & Roses (₹234) with a Fluffy Brown Teddy Keychain (₹201) for ₹435—unlocking free standard shipping and WELCOME10 (10% off).',
      },
      {
        heading: 'Display & Toddler Safety Note',
        body: 'Keep stitched amigurumi plushies with small accessories or bead eyes displayed out of reach on shelves for infants under 3. Eligible unused gifts carry a 7-day return window.',
      },
    ],
    faqs: [
      {
        question: 'Which Teddy Day gift ships free automatically?',
        answer: 'Any plushie priced ₹399+—such as the 20 cm Brown-Overalls Teddy Bear (₹482), 17 cm Cream Lamb (₹426), or 15 cm Bunny w/ Bag (₹504)—ships free.',
      },
      {
        question: 'Can I apply VALENTINE15 on Teddy Day combos?',
        answer: 'Yes. VALENTINE15 takes 15% off orders ₹599+ through 15 February 2027.',
      },
      {
        question: 'Do crochet plushies support Cash on Delivery?',
        answer: 'Yes on all eligible orders strictly over ₹249 (+₹9 COD fee).',
      },
    ],
    match: {
      includeKeywords: ['teddy', 'plush', 'bunny', 'lamb', 'penguin', 'chick', 'amigurumi', 'heart gift box'],
    },
    relatedHubPaths: ['/collections/crochet-plushies', '/gifts/valentines', '/gifts/rose-day', '/gifts/for/girlfriend', '/offers'],
    relatedBlogSlugs: ['teddy-day-handmade-crochet-plushies-gifts-india', 'baby-shower-kids-crochet-plushie-gift-ideas-india'],
    priority: '0.85',
  },

  // 9. MAHASHIVRATRI GIFTS
  {
    kind: 'gifts',
    slug: 'mahashivratri',
    path: '/gifts/mahashivratri',
    groupLabel: 'By Occasion',
    eyebrow: 'Mahashivratri · Sacred Winter',
    label: 'Mahashivratri',
    h1: 'Mahashivratri Gifts, Shawls, Door Torans & Dry Fruits',
    seoTitle: 'Mahashivratri Shawls, Torans & Gifts | Dear Hills',
    metaDescription:
      'Shop serene Mahashivratri picks: woollen flower door torans (₹351), classic wool shawls (₹216+), Chamba Kagzi walnuts (₹649/kg) & evil eye decor. COD.',
    heroImage: '/images/own/dh-own-ows-01-1.jpg',
    heroAlt: 'Cream woven wool winter shawl for serene Mahashivratri morning wear',
    intro:
      'Prepare thoughtfully for late-winter Mahashivratri puja mornings and family fasting platters. Explore modest cream and black woven wool shawls, Himachali topis, handmade flower door torans, unbleached Chamba Kagzi walnuts, and fresh seasonal apples delivered across India.',
    buyingGuide: [
      {
        heading: 'Modest Puja Wear & Temple-Ready Wraps',
        body: 'Cream Wool Geometric-Border Shawls (₹308), Classic Black Paisley Shawls (₹352), and Cream Acrylic Wraps (₹216) drape neatly over kurtas and sarees during chilly dawn prayers.',
      },
      {
        heading: 'Dry-Fruit Offerings & Home Doorway Decor',
        body: 'Unbleached Chamba Kagzi Akhroat (₹649/kg) and Kinnaur Royal Gala Apples (₹499/2kg) keep fasting kitchens stocked naturally, while Woollen Flower Door Torans (₹351) frame entrances warmly.',
      },
    ],
    faqs: [
      {
        question: 'Are Chamba Kagzi walnuts unbleached?',
        answer: 'Yes. Natural sun-dried tan shells protect creamy kernels inside without artificial whitening.',
      },
      {
        question: 'When does free standard shipping unlock?',
        answer: 'Orders ₹399 or above ship free across India (flat ₹29 below ₹399).',
      },
      {
        question: 'Can I pay Cash on Delivery?',
        answer: 'Yes, on eligible orders strictly over ₹249 (+₹9 handling fee).',
      },
    ],
    match: {
      includeKeywords: ['toran', 'shawl', 'topi', 'walnut', 'akhroat', 'apple', 'orange', 'owl', 'evil eye'],
    },
    relatedHubPaths: ['/collections/shawls-and-stoles', '/gifts/winter-gifts', '/categories/dry-fruit-and-nuts', '/categories/fruits-and-fresh-produce', '/gifts/holi'],
    relatedBlogSlugs: ['chamba-kagzi-akhroat-walnuts-price-benefits-how-to-check', 'kullu-shawl-price-india-handloom-vs-woven-buying-guide'],
    priority: '0.78',
  },

  // 10. HOLI GIFTS
  {
    kind: 'gifts',
    slug: 'holi',
    path: '/gifts/holi',
    groupLabel: 'By Occasion',
    eyebrow: 'Holi · Festival of Colours',
    label: 'Holi',
    h1: 'Holi Gifts, Colourful Crochet Decor & Hampers India',
    seoTitle: 'Holi Gifts & Colourful Handmade Decor | Dear Hills',
    metaDescription:
      'Skip generic sweet tins this Holi. Shop colourful crochet flower pots, owl wall hangings, door torans, bags & walnut hampers from ₹145. Free ship ₹399+.',
    heroImage: '/images/handmade/owl-evil-eye-combo-wall-decor-1.jpg',
    heroAlt: 'Colourful rainbow owl evil eye wall hanging gift for Holi',
    intro:
      'Bring cheerful handmade colour into living rooms and friend circles this Holi without sugar overload. Pick vibrant rainbow owl wall hangings, knitted flower pots, woollen door torans, bright woven slings, and dry-fruit host boxes delivered pan-India.',
    buyingGuide: [
      {
        heading: 'Festive Host & Neighbour Gifts Under ₹399',
        body: 'Colourful Owl Evil Eye Wall Hangings (₹150–₹177), Crochet Sunflower Pots (₹224), and Woollen Flower Door Torans (₹351) light up doorways and balconies long after colours wash away.',
      },
      {
        heading: 'Bulk Society & Office Holi Packs',
        body: 'Planning 10–100 festive return gifts for colleagues or family get-togethers? Send your target budget per box to /bulk-orders for GST-inclusive quotes.',
      },
    ],
    faqs: [
      {
        question: 'Which colourful handmade items ship under ₹200?',
        answer: 'Pink Crochet Flower Pots (₹145), Colourful Owl Evil Eye Set of 2 (₹150), and Blue Nazar Bag Charms (₹155) all ship pan-India.',
      },
      {
        question: 'How do I unlock free shipping on Holi gifts?',
        answer: 'Combine items to reach ₹399+ after discounts for ₹0 standard courier shipping across India.',
      },
      {
        question: 'Are coupon codes available on Holi hampers?',
        answer: 'Yes. Apply WELCOME10 (10% off ₹299+) or HIMALAYA250 (₹250 off ₹1,199+) at checkout.',
      },
    ],
    match: {
      includeKeywords: ['owl', 'toran', 'rainbow', 'sunflower', 'flower pot', 'bouquet', 'sling', 'walnut', 'mat'],
    },
    relatedHubPaths: ['/gifts/handmade-gifts', '/gifts/under-299', '/collections/crochet-home-decor', '/gifts/womens-day', '/bulk-orders'],
    relatedBlogSlugs: ['handmade-crochet-flower-pots-door-torans-home-decor-india', 'how-to-care-wash-store-crochet-bags-flowers-india'],
    priority: '0.82',
  },

  // 11. EID GIFTS
  {
    kind: 'gifts',
    slug: 'eid',
    path: '/gifts/eid',
    groupLabel: 'By Occasion',
    eyebrow: 'Eid · Thoughtful Eidi & Host Gifts',
    label: 'Eid',
    h1: 'Eid Gifts Online India: Pearl Bags, Shawls & Walnuts',
    seoTitle: 'Eid Gifts: Pearl Bags, Shawls & Walnuts | Dear Hills',
    metaDescription:
      'Celebrate Eid with floral pearl-beaded handbags, classic wool shawls, Chamba Kagzi akhroat (₹649/kg) & lasting rose bouquets. Free ship ₹399+ & COD.',
    heroImage: '/images/handmade/rosy-light-green-floral-beaded-bag-1.jpg',
    heroAlt: 'Floral green and white pearl beaded handbag for Eid gifting',
    intro:
      'Send gracious Eid gifts to sisters, parents, hosts, and friends across India—pair festive emerald-green and rose pearl-beaded clutches with soft woven shawls, forever flower bouquets, or wholesome Chamba Kagzi walnut boxes packed neatly for pan-India delivery.',
    buyingGuide: [
      {
        heading: 'Festive Eidi Picks for Sisters & Wives',
        body: 'Rosy Light Green & White Floral Beaded Bags (₹732), Pink Pearl Top-Handle Purses (₹716), and Lavender & White Crochet Rose Sets (₹242) complement festive shararas and silk suits gracefully.',
      },
      {
        heading: 'Refined Gifts for Parents & Hosts',
        body: 'Classic Black Paisley Wool Shawls (₹352), Men’s Cream Wool Mufflers (₹225), and 1 kg Chamba Kagzi Akhroat (₹649) deliver warm practicality with free shipping at ₹399+.',
      },
    ],
    faqs: [
      {
        question: 'Which Eid gifts include free standard shipping?',
        answer: 'Every product priced ₹399+—including pearl beaded bags, Chamba walnuts, and woven stoles—ships free across India.',
      },
      {
        question: 'Can I send an Eid gift straight to another city?',
        answer: 'Yes. Use guest checkout with the recipient’s delivery address and pay securely online via Razorpay UPI or card.',
      },
      {
        question: 'Is HIMALAYA250 valid on family Eid hampers?',
        answer: 'Yes. Any order ₹1,199+ saves ₹250 instantly with HIMALAYA250.',
      },
    ],
    match: {
      includeKeywords: ['beaded', 'pearl', 'handbag', 'shawl', 'stole', 'muffler', 'walnut', 'bouquet', 'rose', 'cap'],
    },
    relatedHubPaths: ['/collections/pearl-and-beaded-bags', '/collections/shawls-and-stoles', '/gifts/for/sister', '/gifts/for/wife', '/offers'],
    relatedBlogSlugs: ['beaded-pearl-handbag-wedding-sangeet-styling-india', 'black-winter-stole-for-women-men-styling-guide-india'],
    priority: '0.80',
  },

  // 12. KARWA CHAUTH GIFTS
  {
    kind: 'gifts',
    slug: 'karwa-chauth',
    path: '/gifts/karwa-chauth',
    groupLabel: 'By Occasion',
    eyebrow: 'Karwa Chauth · Gifts for Wife',
    label: 'Karwa Chauth',
    h1: 'Karwa Chauth Gifts for Wife: Pearl Bags, Roses & Shawls',
    seoTitle: 'Karwa Chauth Gifts for Wife India | Dear Hills',
    metaDescription:
      'Shop Karwa Chauth gifts for wife: red & pink floral beaded bags, forever crochet rose bouquets, paisley wool shawls & walnuts. Free ship ₹399+ & COD.',
    heroImage: '/images/handmade/rosy-red-floral-beaded-bag-1.jpg',
    heroAlt: 'Red floral beaded party handbag for Karwa Chauth gift',
    intro:
      'Surprise your wife this Karwa Chauth with keepsakes she will carry and wear long after moonrise—hand-beaded crimson and pearl clutches, forever rose bouquets that never fade, soft black-and-beige paisley shawls, and unbleached Chamba Kagzi walnut boxes.',
    buyingGuide: [
      {
        heading: 'Festive Red & Pearl Saree Pairings',
        body: 'The Rosy Red Floral Beaded Handbag (₹647), Ahava Mini Heart Red Beaded Bag (₹396), and Red/Pink/White 6-Rose Crochet Bunch (₹413) pair effortlessly with maroon Banarasi and crimson lehengas.',
      },
      {
        heading: 'Complete Evening Hamper Savings',
        body: 'Pair a floral beaded bag with a Classic Black Paisley Wool Shawl (₹352) and Lavender 2-Rose Set (₹242) to clear ₹1,199 and save ₹250 with HIMALAYA250.',
      },
    ],
    faqs: [
      {
        question: 'Are Karwa Chauth gifts eligible for Cash on Delivery?',
        answer: 'Yes. Every eligible order strictly over ₹249 supports COD across India (+₹9 handling fee).',
      },
      {
        question: 'Can unused bags or shawls be returned?',
        answer: 'Yes. Eligible unused items in original packaging carry a 7-day return window.',
      },
      {
        question: 'How early should I order before Karwa Chauth?',
        answer: 'Place orders 8–10 days ahead so standard 3–7 working day delivery arrives calmly.',
      },
    ],
    match: {
      includeKeywords: ['beaded', 'pearl', 'handbag', 'rose', 'bouquet', 'shawl', 'heart', 'walnut'],
    },
    relatedHubPaths: ['/gifts/for/wife', '/gifts/anniversary', '/collections/pearl-and-beaded-bags', '/collections/rose-bouquets', '/offers'],
    relatedBlogSlugs: ['beaded-pearl-handbag-wedding-sangeet-styling-india', 'anniversary-gift-for-wife-husband-handmade-india'],
    priority: '0.78',
  },

  // 13. NAVRATRI & DUSSEHRA GIFTS
  {
    kind: 'gifts',
    slug: 'navratri-dussehra',
    path: '/gifts/navratri-dussehra',
    groupLabel: 'By Occasion',
    eyebrow: 'Navratri & Dussehra · Festive Season',
    label: 'Navratri & Dussehra',
    h1: 'Navratri & Dussehra Gifts: Torans, Shawls & Craft Bags',
    seoTitle: 'Navratri & Dussehra Handmade Gifts | Dear Hills',
    metaDescription:
      'Shop Navratri & Dussehra gifts: woollen flower door torans (₹351), beaded purses, tribal slings, owl wall decor & wool shawls. Free ship ₹399+ & COD.',
    heroImage: '/images/handmade/teal-offwhite-tribal-fringe-sling-bag-1.jpg',
    heroAlt: 'Teal geometric woven sling bag with tassels for Navratri festive outfits',
    intro:
      'Dress doorways, evenings, and family gatherings across all nine festive nights with vibrant tribal-weave fringe slings, handmade woollen flower door torans, pearl-beaded clutches, evil eye wall art, and autumn-ready woven shawls shipped across India.',
    buyingGuide: [
      {
        heading: 'Festive Crossbody Bags for Garba & Pandals',
        body: 'Teal & Off-White Tribal Fringe Slings (₹287) and Ahava Mini Heart Beaded Bags (₹396) keep phones and keys light and hands-free across festive dance nights.',
      },
      {
        heading: 'Entrance Torans & Family Gift Pairs',
        body: 'Welcome guests with Woollen Flower & Heart Door Torans (₹351) paired with Colourful Owl Wall Hangings (₹150–₹177) and Chamba Kagzi Walnuts (₹649/kg).',
      },
    ],
    faqs: [
      {
        question: 'Do woven sling bags and door torans qualify for COD?',
        answer: 'Yes. Every eligible order strictly over ₹249 supports Cash on Delivery across India (+₹9 fee).',
      },
      {
        question: 'Are bulk Navratri return gifts available?',
        answer: 'Yes. Share quantities on /bulk-orders for GST-inclusive pricing on 10+ items.',
      },
      {
        question: 'What is the free shipping threshold?',
        answer: 'Standard courier shipping is free at ₹399+ (flat ₹29 below ₹399).',
      },
    ],
    match: {
      includeKeywords: ['toran', 'sling', 'beaded', 'owl', 'evil eye', 'shawl', 'mat', 'walnut'],
    },
    relatedHubPaths: ['/gifts/diwali', '/gifts/handmade-gifts', '/collections/crochet-and-beaded-bags', '/collections/crochet-home-decor', '/bulk-orders'],
    relatedBlogSlugs: ['handmade-crochet-flower-pots-door-torans-home-decor-india', 'beaded-pearl-handbag-wedding-sangeet-styling-india'],
    priority: '0.78',
  },

  // 14. FATHER'S DAY GIFTS
  {
    kind: 'gifts',
    slug: 'fathers-day',
    path: '/gifts/fathers-day',
    groupLabel: 'By Occasion',
    eyebrow: "Father's Day · Timeless Utility",
    label: "Father's Day",
    h1: "Father's Day Gifts: Mufflers, Caps, Stoles & Walnuts",
    seoTitle: "Father's Day Gifts: Caps, Stoles & Nuts | Dear Hills",
    metaDescription:
      "Gift practical Father's Day keepsakes: Himachali caps (₹274–₹619), cream & black wool mufflers/stoles & Chamba Kagzi walnuts (₹649/kg). Free ship ₹399+.",
    heroImage: '/images/own/dh-own-bws-02-2.jpg',
    heroAlt: "Classic black woven winter wool wrap Father's Day gift",
    intro:
      "Skip novelty mugs Dad never touches. Celebrate Father's Day with dependable everyday pieces he actually uses—structured Himachali border and makhmal velvet caps, soft cream and beige wool mufflers, classic black woven stoles, and crisp unbleached Chamba Kagzi walnuts.",
    buyingGuide: [
      {
        heading: 'Most-Appreciated Classic Combos',
        body: 'Combine the Men’s Cream Wool Winter Muffler (₹225) with a Himachali Border Topi (₹274) for ₹499—free shipping plus WELCOME10 (10% off). For milestone gifting, pair the Black Woven Stole (₹471) with Chamba Kagzi Walnuts (₹649/kg).',
      },
      {
        heading: 'Honest Sizing & Care Details',
        body: 'Every cap lists its circular wool crown size (e.g., 22.5-inch adult fit) and every muffler notes exact dimensions and tassel weave upfront, backed by 7-day returns on unused items.',
      },
    ],
    faqs: [
      {
        question: "Which Father's Day gift ships free on its own?",
        answer: 'The Black Woven Winter Stole (₹471), Emerald Makhmal Cap (₹619), Kullu-Style Shawl (₹625), and Chamba Walnuts (₹649) all ship free.',
      },
      {
        question: 'Can I return an unused cap or stole if the fit feels off?',
        answer: 'Yes. Eligible unused headwear and wraps in original packaging carry a 7-day return window.',
      },
      {
        question: 'Is Cash on Delivery available?',
        answer: 'Yes, on eligible orders strictly over ₹249 (+₹9 COD fee).',
      },
    ],
    match: {
      includeKeywords: ['muffler', 'cap', 'topi', 'stole', 'shawl', 'walnut', 'akhroat', 'keychain'],
    },
    relatedHubPaths: ['/gifts/for/father', '/gifts/for/him', '/collections/himachali-caps-and-topis', '/collections/mufflers-and-winter-wear', '/categories/dry-fruit-and-nuts'],
    relatedBlogSlugs: ['black-winter-stole-for-women-men-styling-guide-india', 'chamba-kagzi-akhroat-walnuts-price-benefits-how-to-check'],
    priority: '0.78',
  },

  // 15. BABY SHOWER GIFTS
  {
    kind: 'gifts',
    slug: 'baby-shower',
    path: '/gifts/baby-shower',
    groupLabel: 'By Occasion',
    eyebrow: 'Baby Shower · Soft Pastel Keepsakes',
    label: 'Baby Shower',
    h1: 'Baby Shower Crochet Plushie & Nursery Decor Gifts India',
    seoTitle: 'Baby Shower Crochet Plushie Gifts India | Dear Hills',
    metaDescription:
      'Gift soft handmade crochet plushies for baby showers: 17cm cream lamb (₹426), white bunny (₹361), positive penguin & pastel pots. Free ship ₹399+ & COD.',
    heroImage: '/images/handmade/crochet-newborn-animal-toy-8in-1.jpg',
    heroAlt: 'Handmade crochet cream and brown lamb soft toy baby shower gift',
    intro:
      'Welcome new parents with warm pastel shelf accents instead of duplicate newborn rompers they outgrow in a month. Explore hand-knitted cream lambs, floppy-ear bunny amigurumi, desk flower pots for sleepy feeding corners, and soft keepsake baskets shipped across India.',
    buyingGuide: [
      {
        heading: 'Timeless Gender-Neutral Nursery Shelf Sets',
        body: 'Pair the 17 cm Cream & Brown Lamb (₹426) with the 13 cm White Bunny Amigurumi (₹361) for ₹787—neutral nursery tones eligible for free shipping and active coupon tiers on /offers.',
      },
      {
        heading: 'Important Infant Safety Reminder',
        body: 'For infants and toddlers under 3, keep decorative stitched plushies with small bead/button eyes displayed safely out of reach on nursery shelves rather than inside cribs unattended.',
      },
    ],
    faqs: [
      {
        question: 'Are handmade crochet plushies safe for newborn cribs?',
        answer: 'For children under 3, we recommend displaying amigurumi plushies decoratively out of reach on nursery shelves rather than unattended inside cribs.',
      },
      {
        question: 'How do you spot-clean knitted plushies?',
        answer: 'Dab gently with cool water and mild baby shampoo, blot inside a dry towel, and air-dry flat away from heaters.',
      },
      {
        question: 'Does free shipping apply to the 17 cm lamb plushie?',
        answer: 'Yes. Priced at ₹426, it exceeds the ₹399 free standard shipping threshold automatically.',
      },
    ],
    match: {
      includeKeywords: ['lamb', 'bunny', 'teddy', 'plush', 'chick', 'penguin', 'flower pot', 'basket'],
    },
    relatedHubPaths: ['/collections/crochet-plushies', '/gifts/under-499', '/gifts/under-999', '/gifts/handmade-gifts', '/offers'],
    relatedBlogSlugs: ['baby-shower-kids-crochet-plushie-gift-ideas-india', 'teddy-day-handmade-crochet-plushies-gifts-india'],
    priority: '0.80',
  },

  // 16. GIFTS FOR HUSBAND
  {
    kind: 'gifts',
    slug: 'for-husband',
    path: '/gifts/for/husband',
    groupLabel: 'By Recipient',
    eyebrow: 'For Him · Everyday Classics',
    label: 'Husband',
    h1: 'Handmade & Winter Gifts for Husband Online in India',
    seoTitle: 'Gifts for Husband: Stoles, Caps & Nuts | Dear Hills',
    metaDescription:
      'Find refined gifts for husband in India: black woven winter stoles (₹471), wool mufflers (₹225+), Himachali caps, keychains & walnuts. Free ship ₹399+.',
    heroImage: '/images/select/dh-sel-gmk-05-1.jpg',
    heroAlt: 'Emerald makhmal velvet-band Himachali cap gift for husband',
    intro:
      'Practical style always beats drawer clutter. Pick clean tonal black woven stoles for kurtas and coats, cream or beige wool mufflers for crisp office commutes, structured Himachali velvet-band topis, car-key evil eye charms, and unbleached Chamba Kagzi walnuts.',
    buyingGuide: [
      {
        heading: 'Smart Layering Picks He Will Wear Repeatedly',
        body: 'The Classic Black Woven Winter Stole (₹471) pairs sharply with bandhgalas, blazers, and denim jackets. Add a Crochet Evil Eye Keychain (₹198) for car keys or desk keys.',
      },
      {
        heading: 'Easy Anniversary & Birthday Bundles',
        body: 'Combine the Emerald Makhmal Cap (₹619) with Chamba Kagzi Walnuts (₹649) for ₹1,268 and save ₹250 with HIMALAYA250 plus free standard shipping.',
      },
    ],
    faqs: [
      {
        question: 'Which winter wrap works best for formal menswear?',
        answer: 'The Classic Black Woven Winter Stole (₹471) has a clean tonal jacquard border suited for blazers, coats, and kurtas.',
      },
      {
        question: 'Can I send a gift straight to his office address?',
        answer: 'Yes. Enter his office address at guest checkout and pay securely online via Razorpay UPI or card.',
      },
      {
        question: 'Is Cash on Delivery available?',
        answer: 'Yes on eligible orders strictly over ₹249 (+₹9 fee).',
      },
    ],
    match: {
      includeKeywords: ['stole', 'muffler', 'cap', 'topi', 'walnut', 'keychain', 'evil eye', 'penguin', 'shawl'],
    },
    relatedHubPaths: ['/gifts/for/him', '/gifts/anniversary', '/gifts/fathers-day', '/collections/himachali-caps-and-topis', '/collections/mufflers-and-winter-wear'],
    relatedBlogSlugs: ['anniversary-gift-for-wife-husband-handmade-india', 'black-winter-stole-for-women-men-styling-guide-india'],
    priority: '0.80',
  },

  // 17. GIFTS FOR FATHER
  {
    kind: 'gifts',
    slug: 'for-father',
    path: '/gifts/for/father',
    groupLabel: 'By Recipient',
    eyebrow: 'For Dad · Warmth & Wellness',
    label: 'Father',
    h1: 'Thoughtful Gifts for Father: Caps, Mufflers & Walnuts',
    seoTitle: 'Gifts for Father: Caps, Shawls & Walnuts | Dear Hills',
    metaDescription:
      'Shop practical gifts for father in India: unbleached Chamba walnuts (₹649/kg), wool mufflers (₹225+), classic black stoles & Himachali caps. Free ship ₹399+.',
    heroImage: '/images/own/dh-own-cmm-04-1.jpg',
    heroAlt: 'Cream wool winter muffler gift for father on Dear Hills',
    intro:
      'Honor everyday warmth with gifts rooted in genuine comfort—soft cream and beige wool mufflers for morning walks, classic Himachali caps, warm woven shawls, and unbleached Chamba thin-shell Kagzi akhroat delivered straight to Dad’s doorstep across India.',
    buyingGuide: [
      {
        heading: 'Morning-Walk Essentials Pack',
        body: 'Pair the Men’s Cream Wool Winter Muffler (₹225) with a Himachali Border Topi (₹274) for ₹499—free standard shipping plus 10% off via WELCOME10.',
      },
      {
        heading: 'Natural Kitchen Staple Without Harsh Bleaching',
        body: 'Chamba Thin-Shell Kagzi Akhroat (₹649/kg) keeps crisp for months in-shell so Dad can crack fresh oil-rich kernels each morning.',
      },
    ],
    faqs: [
      {
        question: 'Are Chamba walnuts ready to ship pan-India?',
        answer: 'Yes. Sealed dry 1 kg in-shell packs ship free across India since ₹649 exceeds ₹399.',
      },
      {
        question: 'Can I return unused winter wear if needed?',
        answer: 'Yes—eligible unused items in original packaging include a 7-day return window.',
      },
      {
        question: 'Does guest checkout work for quick gifting?',
        answer: 'Yes, no password required—simply enter delivery details and choose UPI, card, or COD over ₹249.',
      },
    ],
    match: {
      includeKeywords: ['walnut', 'akhroat', 'muffler', 'cap', 'topi', 'stole', 'shawl', 'apple', 'orange'],
    },
    relatedHubPaths: ['/gifts/fathers-day', '/gifts/for/mom', '/gifts/for/husband', '/categories/dry-fruit-and-nuts', '/collections/shawls-and-stoles'],
    relatedBlogSlugs: ['chamba-kagzi-akhroat-walnuts-price-benefits-how-to-check', 'himachal-orchard-box-apples-walnuts-oranges-delivery-india'],
    priority: '0.78',
  },

  // 18. GIFTS FOR BROTHER
  {
    kind: 'gifts',
    slug: 'for-brother',
    path: '/gifts/for/brother',
    groupLabel: 'By Recipient',
    eyebrow: 'For Brother · Desk, Keys & Winter',
    label: 'Brother',
    h1: 'Cool Handmade & Winter Gifts for Brother Under ₹500',
    seoTitle: 'Gifts for Brother Under ₹500 India | Dear Hills',
    metaDescription:
      'Shop practical gifts for brother: evil eye keychains (₹155+), positive penguin desk buddy, wool mufflers, Himachali caps & black stoles. Free ship ₹399+.',
    heroImage: '/images/select/dh-sel-pht-06-2.jpg',
    heroAlt: 'Himachali border topi gift for brother on Dear Hills',
    intro:
      'Skip generic socks this year. Pick useful gifts your brother will actually keep on his bike keys, hostel table, or winter jacket—lucky evil eye bag charms, cheerful desk penguins, wool mufflers, patterned Himachali topis, and sleek black stoles.',
    buyingGuide: [
      {
        heading: 'Pocket-Friendly Picks Under ₹300',
        body: 'Blue Nazar Eye Bag Charms (₹155), Crochet Evil Eye Pearl Keychains (₹198), Men’s Cream Wool Mufflers (₹225), and Grey Positive Penguins (₹274) fit college and sibling budgets easily.',
      },
      {
        heading: 'Upgrade Combos for Rakhi or Birthday',
        body: 'Pair a Himachali Border Topi (₹274) with a Cream Wool Muffler (₹225) to unlock free shipping at ₹399+ and 10% off with WELCOME10.',
      },
    ],
    faqs: [
      {
        question: 'Which gift under ₹200 suits a brother’s car or bike keys?',
        answer: 'The Handmade Blue Nazar Eye Bag Charm (₹155) and Evil Eye Tassel Pearl Keychain (₹198) clip cleanly to key rings and backpacks.',
      },
      {
        question: 'Does Cash on Delivery work on sibling gift combos?',
        answer: 'Yes. Any eligible order strictly over ₹249 qualifies for COD (+₹9 handling fee).',
      },
      {
        question: 'How fast do orders ship across India?',
        answer: 'Normally dispatched within 2 working days with 3–7 working days pan-India delivery.',
      },
    ],
    match: {
      includeKeywords: ['keychain', 'evil eye', 'nazar', 'muffler', 'cap', 'topi', 'stole', 'penguin', 'walnut'],
    },
    relatedHubPaths: ['/gifts/rakhi', '/gifts/for/him', '/gifts/under-299', '/collections/crochet-keychains', '/collections/himachali-caps-and-topis'],
    relatedBlogSlugs: ['black-winter-stole-for-women-men-styling-guide-india', 'new-year-2027-handmade-gifts-under-500-india'],
    priority: '0.78',
  },

  // 19. GIFTS FOR TEACHER
  {
    kind: 'gifts',
    slug: 'for-teacher',
    path: '/gifts/for/teacher',
    groupLabel: 'By Recipient',
    eyebrow: 'For Teachers · Respectful Keepsakes',
    label: 'Teacher',
    h1: 'Thank-You & Handmade Gifts for Teachers Online India',
    seoTitle: 'Handmade Gifts for Teachers India | Dear Hills',
    metaDescription:
      'Gift respectful handmade keepsakes to teachers: crochet desk flower pots (₹145), sunflower baskets, woven shawls & bouquets. Free ship ₹399+ & COD.',
    heroImage: '/images/handmade/pink-crochet-flower-bouquet-pot-1.jpg',
    heroAlt: 'Pink handmade knitted crochet flower pot desk gift for teachers',
    intro:
      'Say thank you thoughtfully with desk pieces teachers actually enjoy looking at between classes—zero-watering knitted flower pots, tidy sunflower stationery baskets, lasting mini bouquets, and dignified woven winter shawls starting at ₹145.',
    buyingGuide: [
      {
        heading: 'Class-Collection & Student Budgets',
        body: 'Pink Knitted Crochet Flower Pots (₹145), Sunflower Pots (₹224), and Tulip Pots (₹238) fit individual appreciation budgets cleanly. For full-class farewell gifts, combine a shawl (₹352) with a bouquet (₹300).',
      },
      {
        heading: 'School & Faculty Bulk Orders',
        body: 'Need 10+ matching desk flowers or winter wraps for Teacher’s Day or graduation? Submit quantities on /bulk-orders for GST-inclusive pricing.',
      },
    ],
    faqs: [
      {
        question: 'What is the best under-₹250 gift for a school teacher?',
        answer: 'The Pink Knitted Flower Pot (₹145), Sunflower Storage Basket (₹203), or Crochet Sunflower Pot (₹224) brighten classrooms with zero maintenance.',
      },
      {
        question: 'Is free shipping available for teacher gift pairs?',
        answer: 'Yes. Standard shipping is free at ₹399+ (flat ₹29 below ₹399).',
      },
      {
        question: 'Can unused items be returned?',
        answer: 'Yes—eligible unused gifts carry a 7-day return window.',
      },
    ],
    match: {
      includeKeywords: ['flower pot', 'sunflower', 'tulip', 'daisy', 'shawl', 'stole', 'bouquet', 'basket', 'penguin'],
    },
    relatedHubPaths: ['/gifts/teachers-day', '/gifts/thank-you-gifts', '/gifts/farewell-gifts', '/collections/crochet-home-decor', '/bulk-orders'],
    relatedBlogSlugs: ['crochet-flower-pot-desk-decor-ideas-work-from-home', 'new-year-2027-handmade-gifts-under-500-india'],
    priority: '0.78',
  },

  // 20. PREMIUM & HAMPER GIFTS ABOVE ₹999
  {
    kind: 'gifts',
    slug: 'above-999',
    path: '/gifts/above-999',
    groupLabel: 'By Budget',
    eyebrow: 'Build a Grand Crate · ₹999+',
    label: 'Hampers Above ₹999',
    h1: 'Luxury Handmade & Himalayan Gift Crates Above ₹999',
    seoTitle: 'Gift Hampers & Crates Above ₹999 | Dear Hills',
    metaDescription:
      'Build custom handmade & Himalayan gift crates above ₹999: save ₹250 with HIMALAYA250 on ₹1,199+ carts, free shipping & COD. Shawls, beaded bags & walnuts.',
    heroImage: '/images/home/himalayan-gifting-banner.jpg',
    heroAlt: 'Premium Himalayan and handmade gift crates above 999 on Dear Hills',
    intro:
      'Looking for milestone anniversary hampers, wedding welcome boxes, or generous family crates? Combine our signature pearl-beaded handbags, winter jackets, woven shawls, Himachali makhmal caps, and Himachal orchard boxes—and unlock ₹250 off with HIMALAYA250 on carts ₹1,199+.',
    buyingGuide: [
      {
        heading: 'Best Ready-to-Combine ₹1,200–₹1,600 Crates',
        body: 'Orchard Feast (₹1,577 → ₹1,327 w/ HIMALAYA250): Kinnaur Apples (₹499) + Kangra Oranges (₹429) + Chamba Walnuts (₹649). Heritage Style Box (₹1,244 → ₹994 w/ HIMALAYA250): Kullu-Style Shawl (₹625) + Emerald Makhmal Cap (₹619).',
      },
      {
        heading: 'Transparent Billing & Pan-India Support',
        body: 'Every price includes GST with free standard shipping above ₹399 and Cash on Delivery above ₹249 (+₹9 fee). For 10+ matching crates, message WhatsApp +91 9317932859 or /bulk-orders.',
      },
    ],
    faqs: [
      {
        question: 'Which coupon gives the biggest discount on ₹1,199+ orders?',
        answer: 'Apply HIMALAYA250 at checkout to save ₹250 flat on orders ₹1,199 or more.',
      },
      {
        question: 'Does every crate above ₹999 ship free?',
        answer: 'Yes. Free standard courier shipping unlocks at ₹399+ across India.',
      },
      {
        question: 'Can I mix handmade crochet gifts with orchard boxes?',
        answer: 'Yes—combine any live products across categories inside one guest checkout cart.',
      },
    ],
    match: {
      minPricePaise: 45000,
    },
    relatedHubPaths: ['/gifts/under-999', '/gifts/anniversary', '/gifts/wedding-return-gifts', '/offers', '/bulk-orders'],
    relatedBlogSlugs: ['himachal-orchard-box-apples-walnuts-oranges-delivery-india', 'anniversary-gift-for-wife-husband-handmade-india'],
    priority: '0.80',
  },
];
