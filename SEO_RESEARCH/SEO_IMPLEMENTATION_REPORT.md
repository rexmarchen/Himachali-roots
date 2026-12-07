# Dear Hills — Production SEO, GMC, Analytics & CRO Implementation Report

**Implementation Date:** 2026-12-07  
**Repository Branch:** `release/production-2026-11-11`  
**Verification Method:** TypeScript `tsc`, Vitest automated suites, and live HTTP/DOM checks against production after deploy.

---

## 1. Technical SEO & Structured Data Fixes Implemented

### A. `gifting` Virtual Category Zero-Count Bug Fix
- **Root Cause:** `listCategories` in `server/lib/catalog.ts` queried `WHERE p.category_id = c.id`, ignoring `CURATED_GIFT_SKUS` (the 8 curated crochet/potli/gift SKUs used by `listProducts` and `/categories/gifting`). As a result, `/api/categories` returned `productCount: 0` for Curated Gifting across the Homepage, Shop filter sidebar, and Search dropdown.
- **Fix Applied:** Updated `server/lib/catalog.ts` (`listCategories`) so `c.slug = 'gifting'` includes `p.sku IN (${CURATED_GIFT_SKUS})` matching `listProducts`.

### B. Dynamic Schema.org `MerchantReturnPolicy`
- **Root Cause:** `merchantReturnPolicyJsonLd()` in `server/lib/seo.ts` previously hardcoded `merchantReturnDays: 7` on all Product JSON-LD graphs, ignoring product-level `return_window_days` and `return_shipping_bearer` (`non_returnable` for perishables/custom items).
- **Fix Applied:** Selected `p.return_window_days` and `p.return_shipping_bearer` in the Product SEO query and updated `merchantReturnPolicyJsonLd(returnWindowDays, returnShippingBearer)` to emit `https://schema.org/MerchantReturnNotPermitted` when non-returnable/`0` days, and accurate `merchantReturnDays` otherwise.

### C. Rich First-Byte `ssrHtml` on Core Landing Hubs
- **Root Cause:** `/become-a-maker` (`/sell`), `/makers`, `/blog`, and `/guides` relied on the minimal fallback nav shell instead of structured server-rendered HTML with `<h1>`, key selling/buying copy, and crawlable internal links.
- **Fix Applied:** Added full structured `ssrHtml` blocks in `server/lib/seo.ts` for `/become-a-maker`, `/makers`, `/blog`, and `/guides`, and sharpened `BECOME_MAKER_SEO_TITLE` & `BECOME_MAKER_SEO_DESCRIPTION` in `shared/seo.ts` for `sell handmade items online india` / Himachali maker intent.

### D. Client SPA Schema Preservation on Himalayan Hub Routes
- **Root Cause:** `RegionHubPage`, `CraftHubPage`, `RegionCraftComboPage`, `GiTaggedHubPage`, and `HimalayanPillarPage` in `src/pages/HimalayanHubPages.tsx` called `usePageMeta` without passing `jsonLd`, removing rich `CollectionPage` / `ItemList` / `BreadcrumbList` / `FAQPage` schemas during client-side React navigation.
- **Fix Applied:** Added a shared `buildHubJsonLd()` helper in `src/pages/HimalayanHubPages.tsx` and wired structured JSON-LD graphs into all 5 hub components.

### E. Production Credibility Fix on `/credits`
- **Root Cause:** `CreditsPage` in `src/pages/PublicPages.tsx` unconditionally displayed `"Photographs are development assets, not original product photography..."` in live production.
- **Fix Applied:** Scoped the development warning strictly to `config?.devMode`, rendering accurate production photography attribution copy on live `dearhills.in`.

---

## 2. Google Merchant Center & Shipping Parity Fixes

- **Free Own-Delivery `0.00 INR` Parity:** Updated `shared/shipping.ts` (`calculateCartShippingPaise`), `server/lib/cart.ts`, and `server/routes/public.ts` (`/feeds/google-merchant.xml`) from `deliveryChargePaise > 0` to `deliveryChargePaise >= 0`, matching `server/lib/seo.ts` Product JSON-LD (`OfferShippingDetails`). Prevents ₹0 Own Delivery items from accidentally calculating as ₹29 flat shipping.
- **GMC Feed Enrichments (`server/routes/public.ts`):**
  - Added `<g:mpn>` per product/variant item.
  - Added `p.variants_json` parsing: single-variant products include `<g:color>`, `<g:size>`, `<g:material>`; multi-variant products expand into variant `<item>` nodes sharing `<g:item_group_id>`, distinct variant `<g:id>` suffixes, variant `priceDeltaPaise` pricing, and accurate per-variant stock availability.
  - Emits exact `<g:service>Own Delivery</g:service>` vs `Standard Shipping` aligned to SKU rules.

---

## 3. GA4 E-Commerce, Seller Funnel, Consent & Attribution Upgrade

- **Canonical `item_id` Unification:** `ProductSummary` (`server/lib/catalog.ts`, `shared/types.ts`) and `CartLine` (`server/lib/cart.ts`, `shared/types.ts`) now carry `sku`. Updated `src/lib/analytics.ts` so every event (`view_item_list`, `view_item`, `add_to_cart`, `remove_from_cart`, `view_cart`, `add_to_wishlist`, `begin_checkout`, `add_shipping_info`, `add_payment_info`, `purchase`) emits one canonical `item_id = sku || productId` matching the Google Merchant Center feed `<g:id>`.
- **Purchase Deduplication & Hygiene:** Added `localStorage` + `sessionStorage` + in-memory dedupe (`dh_ga_purchase_<orderNumber>`), demo order suppression (`isDemoOrder`), and admin/ops route exclusion (`/^\/(admin|ops|internal|dev)/`).
- **Consent Mode v2 & UTM Capture:** `initAnalytics` initializes `gtag('consent', 'default', ...)` respecting stored preference and captures `utm_*`, `gclid`, `fbclid`, `wbraid`, `gbraid` into `sessionStorage`.
- **Seller Acquisition Events & CRO Fixes:**
  - Wired `seller_registration_started` (`Step1Account.tsx`), `seller_kyc_completed` (`Step4VerificationDocs.tsx`), `seller_application_submitted` (`BecomeAMakerPage.tsx`), `first_product_listed` (`SellerPages.tsx`), and `generate_lead` (`ProductPage.tsx` PIN check + `PublicPages.tsx` Contact form).
  - Auto-expanded mobile `OrderSummary` + Promo/Coupon box when entering Stage 3 Review in `src/pages/CheckoutPage.tsx`.
  - Updated `src/components/ProductCard.tsx` so multi-variant items render `"Choose Options"` linking to the PDP rather than blindly adding an unchosen variant.
  - Added direct Own-Delivery shipping notice on `src/pages/ProductPage.tsx` when free-shipping progress bar is hidden due to flat seller/partner delivery.

---

## 4. Items Left Unchanged (Require Explicit User Authorization)
1. **Legal Policy Draft Status (`legalReviewRequired: true`):** `shipping`, `returns`, `terms`, `seller-terms` still contain bracketed placeholders (`[NAME]`, `[REGISTERED ADDRESS]`, `[LEGAL ENTITY]`) and `status: 'draft'`.
2. **Guest Checkout / KYC Gates:** `<RequireAuth />` on checkout and mandatory Step 4 Govt ID / Step 2 story minimums preserved per security policy.
3. **Live `gaMeasurementId: null`:** Production `/api/config` has no GA4 ID configured until set by owner in admin/environment config.
4. **Live Product Title `"Apples"` (`apples` SKU, ₹600):** Flagged for owner catalog edit rather than mutating live seller copy unprompted.
