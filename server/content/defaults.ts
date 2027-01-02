import type { SiteContent } from '../../shared/content.js';

/**
 * Default editorial and policy content. Policy text is deliberately marked as
 * draft: it must be reviewed by a qualified Indian lawyer before launch. Square
 * brackets indicate facts the business must supply.
 */
export const DEFAULT_CONTENT: SiteContent = {
  announcement: {
    active: false,
    text: '',
    href: '/policies/shipping',
  },
  homepage: {
    hero: {
      eyebrow: 'A Himachal marketplace',
      title: 'From the Himalayas, with heart.',
      body: 'Cloth woven on wooden looms, food grown on mountain terraces, and everyday objects shaped by hands that know the weather. Meet the people behind them.',
      image: '/images/hero-village.jpg',
      imageAlt: 'A hillside village in Himachal Pradesh with slate-roofed houses and terraced fields',
      imageCredit: 'Photograph via Wikimedia Commons — see image credits',
      ctaLabel: 'Explore the collection',
      ctaHref: '/shop',
    },
    editorial: {
      title: 'The slow work of a mountain winter',
      body: 'In many Himachali homes, winter is when the loom comes out. Wool is carded by the fire, patterns are remembered rather than written down, and a shawl takes weeks instead of minutes. We look for that pace — not because it is romantic, but because it changes how a thing wears.',
      signature: 'Notes from the DEAR HILLS desk',
      image: '/images/weaving.jpg',
      imageAlt: 'Hands working a traditional wooden handloom',
      imageCredit: 'Photograph via Wikimedia Commons — see image credits',
    },
    gifting: {
      title: 'A box that carries a place',
      body: 'Tea, honey, preserves, and small handmade things — packed together for someone who would rather receive a story than another candle.',
      categorySlug: 'gifting',
    },
    makerIntro:
      'We work with independent producers and workshops. Every maker profile is reviewed before it appears here, and every product carries the name of the seller responsible for it.',
  },
  about: {
    title: 'A marketplace with mud on its boots',
    intro:
      'DEAR HILLS is a curated marketplace bringing together verified Himachal Pradesh orchard produce, Himalayan-inspired winterwear, and handmade gifts from reviewed sellers and curated partner craft studios across India. Every listing discloses its origin and seller honestly so small independent businesses can reach customers across India without overclaiming.',
    sections: [
      {
        heading: 'Why a marketplace, not a souvenir shop',
        body: 'Himachal is not one aesthetic. A Kinnauri shawl, a jar of apricot preserve from Lahaul, and a stone-ground chutney from Kangra come from different landscapes, different seasons, and different economies. A single “Himalayan” label flattens all of that. Our catalogue is organised around makers, materials, and places instead.',
      },
      {
        heading: 'What we do',
        body: 'We review seller applications, check that product listings match what is actually being sold, moderate origin and material claims, handle payments centrally, and give sellers a dashboard for stock and dispatch. We do not manufacture the products and we do not hide who sells them.',
      },
      {
        heading: 'What we are still building',
        body: 'DEAR HILLS is a young business. Seller verification, payout operations, and policy documents are being formalised. Where a claim or certification has not been documented, we do not display it. Where a process is manual, we say so.',
      },
      {
        heading: 'Business details & dispatch origin',
        body: 'Platform: Dear Hills (https://www.dearhills.in). Primary seller & dispatch location: Jaisinghpur, District Kangra, Himachal Pradesh 176095, India. Phone & WhatsApp: +91 9317932859. Official support & grievance email: anshuar9065@gmail.com. Applicable tax and invoice disclosures (including GST where registered) are issued on customer order invoices in accordance with Indian law. For bulk orders or verification inquiries prior to purchase, message +91 9317932859 on WhatsApp, write to anshuar9065@gmail.com, or submit a tracked ticket via /contact.',
      },
    ],
  },
  sourcing: {
    title: 'How we choose what we sell',
    intro:
      'Our sourcing standard is written around evidence, not adjectives. This page describes the checks we actually perform and the claims we will not make without documentation.',
    sections: [
      {
        heading: 'Seller review',
        body: 'Sellers submit their identity, business details, operating location, product categories, and applicable registrations. An administrator reviews the application before the storefront or any listing becomes visible. Sellers can be suspended if information changes or a complaint is upheld.',
      },
      {
        heading: 'Product review',
        body: 'Every listing is reviewed for a clear description, real photographs, honest materials and dimensions, price, stock, and shipping weight. Food listings must state ingredients, allergens, shelf life, and storage. We reject listings that make unsupported health, certification, or origin claims.',
      },
      {
        heading: 'Origin claims',
        body: 'A place name is only shown as a product origin when the seller has provided it and the listing has been reviewed. The “origin verified” marker appears only where supporting documentation is recorded by our team. Absence of the marker means exactly that — it is not an accusation.',
      },
      {
        heading: 'Certifications',
        body: 'We do not currently display organic, GI, FSSAI, or government certification badges. If those claims are added later, they will require a certificate number, issuer, validity date, and evidence on file. No certification is implied by the design of this website.',
      },
      {
        heading: 'What we will not list',
        body: 'Wildlife products, restricted forest produce, medicines with therapeutic claims, prohibited weapons, and any product that cannot be sold lawfully in India. Food businesses must hold the registrations required for their scale of operation.',
      },
    ],
  },
  faq: {
    title: 'Questions, answered plainly',
    intro: 'If something is missing, write to us and a person will read it.',
    items: [
      {
        question: 'Where do you deliver and what payment methods are supported?',
        answer:
          'We currently deliver within India only. Standard courier listings are normally dispatched within 2 working days (3–7 working days transit). Orders can be paid via Razorpay (UPI, cards, net-banking), and eligible orders over ₹249 also support Cash on Delivery (+₹9 COD handling fee, subject to verification).',
      },
      {
        question: 'Who ships my order if it contains items from two makers?',
        answer:
          'Your order is split into separate seller shipments. You pay once, but each maker packs and dispatches their own items, so parcels can arrive on different days. Tracking is shown separately for each shipment.',
      },
      {
        question: 'Can I return something?',
        answer:
          'Unused, unopened items can be returned within 7 days of delivery in their original packaging. Perishable food, opened food, and personalised items are not returnable unless they arrived damaged or incorrect. Start a return from your order page.',
      },
      {
        question: 'How do refunds work?',
        answer:
          'An approved refund is sent back to the original payment method. We record the provider reference before marking a refund complete. Bank processing times are outside our control. Manual refunds are recorded with a bank or UPI reference.',
      },
      {
        question: 'Are the products certified organic or GI-tagged?',
        answer:
          'Not unless the listing explicitly says so and shows the evidence reviewed by us. We do not use certification badges by default. If you need documentation for a specific product, ask us before ordering.',
      },
      {
        question: 'How do I sell on DEAR HILLS?',
        answer:
          'Apply through the seller application. You will need identity and business details, your operating location, the categories you make, and applicable registrations. Applications are reviewed manually. Products cannot go live until the seller and the listing are approved.',
      },
      {
        question: 'What platform fee do you charge sellers?',
        answer:
          'The default platform fee is 12% of product value after discounts, excluding shipping and taxes. Platform fee rules can differ by category or seller and are shown in the seller dashboard before products are submitted. Each order stores the rate that applied at the time of sale.',
      },
      {
        question: 'How do sellers get paid?',
        answer:
          'Delivered order earnings become eligible after the 7-day return window. The team reviews a settlement statement, then records a bank/UPI payout reference. A seller is not marked paid until that reference exists. Automated marketplace payouts depend on provider approval and are not yet enabled.',
      },
    ],
  },
  credits: {
    intro:
      'Photography on this development build is illustrative and sourced from Wikimedia Commons under the licences listed below. Images do not depict specific DEAR HILLS sellers or imply that a product comes from the place shown. Replace these assets with original product photography before launch.',
    items: [],
  },
  policies: {
    shipping: {
      title: 'Shipping, Dispatch & COD Policy',
      status: 'draft',
      lastUpdated: '25 December 2026',
      summary:
        'Dispatched from Jaisinghpur, Kangra 176095 (Himachal Pradesh) across India. Flat ₹29 below ₹399, free at ₹399+, and COD over ₹249 (₹9 fee).',
      sections: [
        {
          heading: 'Primary seller & dispatch location',
          body: 'Direct Himalayan orders are primarily dispatched from Jaisinghpur, District Kangra, Himachal Pradesh 176095, India. Where a product is curated through an affiliated Indian partner hub, its sourcing details and origin are transparently disclosed on the product page.',
        },
        {
          heading: 'Dispatch',
          body: 'Each seller dispatches their own items. Sellers are asked to confirm and hand over an order within 2 working days of payment. Made-to-order items may take longer; the product page will say so before you buy.',
        },
        {
          heading: 'Charges',
          body: 'Standard courier-dispatched listings carry a flat ₹29 shipping fee below ₹399 after discounts, and ship free at ₹399 or more. Items fulfilling via Direct Local Delivery carry the flat ₹12 local delivery fee shown on their product page. Cash on Delivery (COD) orders over ₹249 include a ₹9 COD handling fee. The exact total is shown before confirmation.',
        },
        {
          heading: 'Delivery estimates',
          body: 'Typical delivery is 3–7 working days after dispatch. Estimates are not guarantees. Remote or weather-affected PIN codes can take longer. If a shipment is delayed, contact support with the order number and we will follow up with the seller and carrier.',
        },
        {
          heading: 'Multiple sellers',
          body: 'A single order can contain items from more than one seller. These are fulfilled as separate shipments with separate tracking. Shipping is calculated once for the order, not once per seller.',
        },
        {
          heading: 'Failed delivery and address changes',
          body: 'Please provide a complete address and a reachable phone number. Address changes after dispatch depend on the carrier. Repeated failed delivery may result in the parcel returning to the seller; refund eligibility is assessed case by case under the returns policy.',
        },
        {
          heading: 'International orders',
          body: 'We do not currently accept orders with a delivery address outside India.',
        },
      ],
    },
    returns: {
      title: 'Returns, Refunds & Cancellations',
      status: 'draft',
      lastUpdated: '25 December 2026',
      summary:
        '7-day return window, cancellation rules, refund timelines, and Grievance Officer contact (48-hour acknowledgement) on Dear Hills India.',
      sections: [
        {
          heading: 'Cancelling before dispatch',
          body: 'You can request cancellation from your order page while the seller has not dispatched the parcel. If the order is still being prepared, cancellation is normally approved automatically. If it has already been handed to the courier, please use the return process after delivery.',
        },
        {
          heading: 'Returns',
          body: 'Request a return within 7 days of delivery. Items must be unused, unopened, and in their original packaging with tags and inserts. We may ask for photographs before approving. Approved returns are collected where serviceable; if the fault is ours, return shipping is covered.',
        },
        {
          heading: 'Non-returnable items',
          body: 'Perishable and opened food, personal-care items that have been used, personalised or made-to-order products, and gift cards cannot be returned unless they arrived damaged, spoiled, or different from what was ordered. This does not affect your rights where a product is defective or misdescribed.',
        },
        {
          heading: 'Refund method and timing',
          body: 'Refunds are sent to the original payment method (or by bank/UPI where a manual refund has been agreed). We mark a refund complete only after a provider reference or bank reference is recorded. Provider and bank processing can take several working days after that.',
        },
        {
          heading: 'Partial refunds',
          body: 'Because an order can include several sellers, a return or cancellation may affect only one shipment. Refunds are calculated for the affected items and their share of shipping and discounts; other shipments are not changed.',
        },
        {
          heading: 'Damaged or incorrect items',
          body: 'Tell us within 48 hours of delivery where possible, with photographs of the item and packaging. Keep the packaging until the claim is resolved. We will arrange a replacement or refund after review.',
        },
        {
          heading: 'Grievance contact & consumer protection',
          body: 'In accordance with India’s Consumer Protection (E-Commerce) Rules, 2020:\n- Grievance Officer / Contact: Founder & Grievance Desk, Dear Hills\n- Email: anshuar9065@gmail.com (or via the tracked Contact form at /contact)\n- Phone & WhatsApp: +91 9317932859\n- Operating & Dispatch Location: Jaisinghpur, District Kangra, Himachal Pradesh 176095, India\n- Response Timeline: Complaints are acknowledged within 48 hours and resolved within 30 days of receipt.',
        },
      ],
    },
    privacy: {
      title: 'Privacy Policy & Data Protection',
      status: 'published',
      lastUpdated: '2 December 2026',
      summary:
        'How Dear Hills collects, secures, and retains personal data under India’s DPDPA 2023 — zero data sales, encrypted storage, and deletion rights.',
      sections: [
        {
          heading: '1. Scope & effective date (current up to 2 December 2026)',
          body: 'This Privacy Policy applies to all visitors, shoppers, registered account holders, and independent sellers using DEAR HILLS (https://www.dearhills.in) across India, effective and updated through 2 December 2026.\nBy creating an account, browsing the catalogue, placing an order, or applying as a maker or partner seller, you acknowledge the practices described on this page.',
        },
        {
          heading: '2. Personal data we collect & when we collect it',
          body: '- Account registration & sign-in: Collected when you register or sign in via email/password or Google Sign-In. Includes your name, email address, email-verification status, salted Argon2/Scrypt password hash, or verified Google OAuth ID token identity.\n- Checkout, delivery & returns: Collected when saving an address, placing an order, or raising a return. Includes recipient full name, phone number, street address, landmark, city, state, PIN code, optional customer note, item selections, and return photographs/reasons.\n- Payments & COD verification: Collected during Razorpay payment verification or Cash on Delivery (COD) confirmation (Razorpay order ID, payment ID, cryptographic signature status, and COD fee confirmation). We never collect or store raw credit/debit card numbers, CVVs, net-banking passwords, or UPI PINs.\n- Seller applications & payouts: Collected when applying to sell on DEAR HILLS. Includes business profile details, KYC identity/compliance documents, pickup/operating addresses, and encrypted/access-restricted bank or UPI payout details.\n- Cookies, logs & storefront analytics: Essential HTTP-only session and guest-cart cookies set during login or shopping; server security logs (masked IP hint, request ID, append-only security audit trail); and, when storefront analytics measurement is enabled, pseudonymous commerce events (page views, searches, product views, cart additions, checkout starts, and completed purchases).',
        },
        {
          heading: '3. How & why we use your data',
          body: '- Order fulfilment & customer care: Validating live stock reservations, splitting multi-seller shipments, routing tracking updates, and managing cancellations, returns, and refunds.\n- Account & platform security: Enforcing HTTP-only session expiry, CSRF protection, rate limiting, brute-force lockouts, TOTP multi-factor authentication (MFA) for admin operations, and webhook signature verification.\n- Transactional messaging: Sending order confirmations, verification links, password-reset links, refund confirmations, and support ticket replies.\n- Legal, tax & ledger accounting: Recording GST-ready invoices, marketplace platform fees, commission settlements, and payout references.',
        },
        {
          heading: '4. Who receives your data & operational mirroring',
          body: '- Sellers & logistics providers: Receive only the minimum recipient details (name, delivery address, reachable mobile number, and shipment items) required to pack and deliver your order via Shiprocket, Direct Local Delivery, or affiliated partner dispatch.\n- Payment processors: Online payments are processed securely by Razorpay under server-verified signatures and webhooks.\n- Primary store & MongoDB Atlas operational mirror: Primary transactional records reside in our access-controlled production database volume with verified encrypted backups. Non-secret operational snapshots (catalog listings, categories, public seller profiles, blog guides, campaigns, and sanitized order totals/city/pincode records—excluding passwords, MFA secrets, session tokens, private KYC documents, and payout keys) are mirrored to the dearhills MongoDB Atlas database for operational analytics and resilience.\n- Zero sale of personal data: DEAR HILLS does not sell, rent, or trade customer personal data to data brokers or third-party ad networks.',
        },
        {
          heading: '5. How long data is retained (retention schedules till date)',
          body: '- Accounts, profiles & wishlists: Retained while your account remains active or until you request deletion in Account Settings.\n- Login sessions & reset tokens: Standard sessions expire automatically after configurable idle/absolute windows (7 days idle / 30 days maximum; shorter idle/step-up windows apply to admin sessions). Verification and password-reset tokens expire immediately upon use or timeout.\n- Orders, invoices & tax/refund records: Retained for statutory Indian tax, GST, and accounting compliance (up to 8 financial years from the end of the relevant financial year, or longer if subject to an active dispute or legal hold).\n- Seller KYC & payout records: Stored privately with restricted access for active seller compliance and post-termination statutory retention periods.\n- Security & support audit trails: Retained strictly as needed for fraud prevention, chargeback resolution, and ticket history.',
        },
        {
          heading: '6. Your privacy rights & choices',
          body: '- Access & correction: View and update your profile, saved addresses, and active device sessions directly inside Account Settings.\n- Account erasure / deletion: Request account deletion from Account Settings or via our support desk. Completed order, invoice, commission, and tax ledger records cannot be erased early where Indian law requires retention.\n- Cookie & analytics control: Clear or restrict browser cookies anytime; note that disabling essential session or cart cookies prevents login and checkout from functioning.\n- Consent withdrawal: You can withdraw consent from any optional promotional communication at any time.',
        },
        {
          heading: '7. Security controls & privacy contact',
          body: 'DEAR HILLS protects data using HTTPS/TLS transport with HSTS, Helmet Content Security Policy headers, Argon2/Scrypt password hashing, HTTP-only SameSite cookies, CSRF origin validation, TOTP MFA for administrative controls, private server-side file sandboxing for KYC documents, and append-only audit logs.\nFor data access, correction, deletion follow-ups, or privacy grievances, submit a tracked ticket anytime through the Contact page (/contact) or write directly to the published Storefront Support Email shown on /contact.',
        },
      ],
    },
    terms: {
      title: 'Terms of Service & Buyer Rights',
      status: 'draft',
      lastUpdated: '25 December 2026',
      summary:
        'Terms governing orders, pricing, payments, 7-day returns, seller duties, and consumer rights on Dear Hills (Kangra, Himachal Pradesh, India).',
      sections: [
        {
          heading: 'The marketplace',
          body: 'DEAR HILLS provides a platform for independent sellers to offer goods to customers in India. The seller is responsible for the product, its description, compliance, and dispatch. DEAR HILLS is responsible for operating the marketplace, processing payments, and administering its published policies.',
        },
        {
          heading: 'Accounts',
          body: 'You must be at least 18 and provide accurate information. You are responsible for activity under your account and for keeping your password secure. We may suspend accounts used for fraud, abuse, or unlawful activity.',
        },
        {
          heading: 'Pricing and availability',
          body: 'Prices are in Indian rupees and include applicable taxes as displayed. Stock is validated when you place an order. If an item becomes unavailable after payment, we will contact you and refund the affected amount. Obvious pricing errors may be corrected before dispatch with a full refund.',
        },
        {
          heading: 'Orders and payment',
          body: 'Your order is confirmed when payment is verified by our payment provider. An order is not paid merely because a checkout screen was shown. Payment provider terms also apply. We do not store card details.',
        },
        {
          heading: 'Returns and refunds',
          body: 'The returns and refunds policy forms part of these terms. Nothing in these terms limits rights you have under applicable consumer law.',
        },
        {
          heading: 'Content and intellectual property',
          body: 'Product photographs and text are provided by sellers and used with permission. The DEAR HILLS name, design, and original site content belong to the business. Do not reuse them commercially without permission.',
        },
        {
          heading: 'Liability and governing law',
          body: 'These terms are governed by the laws of India. Disputes are subject to the exclusive jurisdiction of the courts at Kangra, Himachal Pradesh, India, without affecting any mandatory rights available to you before applicable consumer dispute redressal forums.',
        },
      ],
    },
    'seller-terms': {
      title: 'Seller Terms, Fees & KYC Rules',
      status: 'draft',
      lastUpdated: 'Draft — legal review pending',
      summary:
        'Commercial terms for selling on Dear Hills: 12% default platform fee, KYC review, 2-day dispatch, 7-day returns, payouts, and suspension rules.',
      sections: [
        {
          heading: 'Eligibility and approval',
          body: 'Sellers must provide accurate identity, business, address, and category information, plus applicable registrations. Submitting an application does not guarantee approval. Listings remain invisible until both the seller and the product are approved. Material changes may require re-review.',
        },
        {
          heading: 'Platform Fee',
          body: 'The default platform fee is 12% of product value after discounts, excluding shipping and taxes. A different rate may apply by category or seller and is visible in the dashboard. The applicable rate is snapshotted on each order; later rule changes do not rewrite historical orders.',
        },
        {
          heading: 'Dispatch and packaging',
          body: 'Confirm or cancel each paid order promptly. Aim to hand over within 2 working days. Pack safely, include required declarations, and upload a real carrier and tracking number. Marking an order delivered is a factual claim and may be audited.',
        },
        {
          heading: 'Products and compliance',
          body: 'You are responsible for product quality, safety, labelling, food registrations, legal metrology declarations, and the accuracy of every claim. Do not use certification, health, or origin claims without evidence. Prohibited and restricted goods may not be listed.',
        },
        {
          heading: 'Refunds and returns',
          body: 'Approved refunds are deducted from your ledger, and the proportional platform fee is reversed. Returned goods remain your responsibility to inspect. Repeated quality or dispatch failures can lead to suspension.',
        },
        {
          heading: 'Settlements',
          body: 'Delivered earnings become eligible after the 7-day return window. Statements account for platform fee, refunds, and adjustments. Payouts are made only after a reviewed statement and a recorded bank/UPI reference. Bank, tax, and KYC details must match the business.',
        },
        {
          heading: 'Taxes and invoicing',
          body: 'You are responsible for your own tax registration, invoicing, and reporting obligations. The marketplace’s tax treatment and any tax collected on your behalf must be confirmed in the seller agreement and with a qualified CA. This draft is not tax advice.',
        },
        {
          heading: 'Suspension and termination',
          body: 'We may pause listings or suspend a seller for unfulfilled orders, misrepresentation, unsafe products, or policy breaches. Pending eligible balances are settled after adjustments and any investigations, unless records are subject to a legal hold.',
        },
      ],
    },
    authenticity: {
      title: 'Authenticity, sourcing & product claims',
      status: 'published',
      lastUpdated: '2 December 2026',
      summary:
        'Honest disclosure of direct Himalayan harvests vs. affiliated Indian studio products — how Dear Hills verifies materials, origin, and claims.',
      sections: [
        {
          heading: '1. Honest catalog disclosure: not every product is original',
          body: 'DEAR HILLS is transparent about how our catalogue is sourced: not all products sold on DEAR HILLS are original in-house creations handcrafted by DEAR HILLS or exclusively made in Himachal Pradesh.\n- Direct Himalayan Harvests & Maker Listings: Seasonal mountain orchard produce (such as Kinnaur Royal Gala apples, Kangra Santra mandarin oranges, and Chamba thin-shell Kagzi walnuts) and workshop listings sold with verified regional sourcing details.\n- Affiliated & Partner-Sourced Products (Select & Partner Lines): Selected winter woollens, acrylic/wool shawls, neck mufflers, cultural topis, women’s winter jackets, cotton macrame bags, and handmade crochet flower gifts are curated from affiliated Indian suppliers and wholesale/partner hubs (including Ludhiana, Panipat, Delhi, and independent Indian craft clusters). These affiliated items are NOT original in-house creations of DEAR HILLS and are never marketed as handmade in Himachal Pradesh unless explicitly backed by verified origin evidence.',
        },
        {
          heading: '2. How to identify product origin & affiliation on every listing',
          body: '- Origin Verified badge: Displayed only where our team has reviewed supporting regional provenance records on file (for example direct Kinnaur/Kangra/Chamba harvest boxes).\n- Affiliated & Select sourcing notes: Product descriptions clearly disclose when an item is fulfilled via an affiliated supplier network or curated partner catalogue, alongside true Country of Origin (India) and sourcing hub details.\n- Material & weave clarity: Every textile, craft, or produce SKU discloses exact verified fabric or composition (e.g., wool vs. acrylic yarn, woven floral design, hand-crocheted acrylic/cotton cord, dimensions, and weight) instead of blanket "handmade" or "pure wool" buzzwords.',
        },
        {
          heading: '3. What our verification process covers',
          body: 'Before any seller or product goes live on DEAR HILLS, our moderation team reviews seller identity, operating location, authentic product imagery, accurate material composition, dimensions, net weight, price fairness, live inventory counts, and fulfilment method (Shiprocket, Direct Local Delivery, or Affiliated Supplier). Food and orchard produce listings are checked for honest storage instructions, net weight, and absence of unverified medical or therapeutic claims.',
        },
        {
          heading: '4. Geographical Indication (GI), organic & certification rules',
          body: 'DEAR HILLS does not place blanket "GI Certified", "100% Organic", or government certification badges across the storefront. Any GI tag or certification reference is permitted only when backed by verifiable certificate records reviewed by our admin team. Where a listing carries no certification badge, buyers should evaluate the exact verified materials, origin, and specifications shown on that product page.',
        },
        {
          heading: '5. Product photography & realistic batch expectations',
          body: 'Catalogue images represent the actual SKU from our growers, makers, or affiliated supplier partners. Minor natural variations in colour shade, apple/fruit sizing, stitch tension in handmade crochet flowers/macrame cords, or weaving texture can occur due to natural harvest batches, manual handcraft finishes, and screen brightness differences.',
        },
        {
          heading: '6. Reporting misdescribed or damaged items',
          body: 'If an order arrives damaged, spoiled, or materially different from its published description, material, weight, or origin claims, notify us within 48 hours via the Contact page (/contact) with photos or open a return within our 7-day return window from your Orders page. Confirmed misdescriptions or seller/partner faults are resolved via replacement or refund, and non-compliant listings are immediately suspended for audit.',
        },
      ],
    },
    cookies: {
      title: 'Cookie Notice & Privacy Choices',
      status: 'published',
      lastUpdated: '2 December 2026',
      summary: 'Essential cookies keep login sessions and your shopping bag working; optional analytics events run only when storefront analytics measurement is enabled.',
      sections: [
        {
          heading: 'Essential cookies we set',
          body: 'A secure HTTP-only session cookie keeps you signed in safely across refreshes. A cart token cookie preserves guest shopping bag items until checkout. These essential cookies are never sold or shared with external advertising brokers.',
        },
        {
          heading: 'Storefront analytics & telemetry',
          body: 'When GA4 analytics measurement is configured on the storefront, DEAR HILLS records aggregated e-commerce events (page views, search queries, product views, add-to-cart, checkout starts, and purchases) to monitor storefront health and search discoverability.',
        },
        {
          heading: 'Managing cookies',
          body: 'You can clear or block cookies in your browser settings at any time. Please note that blocking essential session or cart cookies will prevent sign-in, wishlist saving, and checkout from working.',
        },
      ],
    },
  },
};
