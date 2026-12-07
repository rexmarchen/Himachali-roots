# Dear Hills — Conversion Tracking & Attribution Plan (GA4 + Consent v2)

**Current Production Telemetry Status (`/api/config` checked `2026-12-07`):**
- `analytics.gaMeasurementId`: **`null`** (Must be configured by owner in deployment environment / admin before live GA4 events hit Google servers).
- `payments.webhookConfigured`: **`false`** (`razorpay` live mode active — client `handleConfirmed` captures confirmed paid/COD orders; webhook backup recommended separately).

---

## 1. Defects Resolved in `src/lib/analytics.ts` & Callers (`2026-12-07`)

| Previous Defect | Impact | Production Fix Implemented |
|---|---|---|
| **Conflicting `item_id` formats** (`slug` vs `id` vs `sku \|\| id` vs order-item row `id`) | Broken GA4 e-commerce product funnels & failed Merchant Center dynamic remarketing match | Added `sku` to `ProductSummary` (`server/lib/catalog.ts`) and `CartLine` (`server/lib/cart.ts`). Every GA4 event now emits canonical **`sku \|\| productId`** identically matching `<g:id>`. |
| **Missing Checkout & Cart Funnel Steps** | Blind drop-off between `add_to_cart` and `purchase` | Implemented & wired `view_cart` (`CartPage`), `remove_from_cart` (`CartPage`), `add_to_wishlist` (`ProductPage`), `add_shipping_info` (`CheckoutPage` Stage 1), and `add_payment_info` (`CheckoutPage` Stage 2). |
| **No `purchase` Deduplication** | Refreshing/revisiting `/checkout` or confirmation risked double-counting revenue | Added persistent `localStorage` + `sessionStorage` + in-memory dedupe keyed by `dh_ga_purchase_<orderNumber>`. Demo orders & admin routes excluded automatically. |
| **Missing Consent Mode v2 & UTM/GCLID Capture** | Ad attribution loss & privacy compliance risk | Added `gtag('consent', 'default', ...)` respecting `dearhills_consent_v1` + automatic session capture of `utm_source`, `utm_medium`, `utm_campaign`, `utm_term`, `utm_content`, `gclid`, `fbclid`, `wbraid`, `gbraid`. |
| **Zero Seller Onboarding Funnel Telemetry** | Impossible to measure seller acquisition CAC (`sell handmade items online india`) | Added `trackSellerFunnel()` tracking `seller_registration_started`, `seller_kyc_completed`, `seller_application_submitted`, and `first_product_listed`. |
| **Mobile Coupon Visibility Friction** | Shoppers on mobile checkout missed coupon code entry inside collapsed accordion | Auto-expands `OrderSummary` when reaching Stage 3 Review in `CheckoutPage.tsx`. |

---

## 2. Complete Event Taxonomy (Production Spec)

| Event Name | Category | Trigger Location | Key Parameters Emitted |
|---|---|---|---|
| `page_view` | Engagement | `App.tsx` route observer (excludes `/admin`) | `page_path`, `page_title`, `page_location` |
| `search` | Discovery | `ShopPage.tsx` on query change | `search_term`, `result_count` |
| `view_item_list` | Discovery | `ShopPage.tsx` (category/search/catalogue) | `item_list_name`, `items[].item_id (sku\|\|id)` |
| `view_item` | Consideration | `ProductPage.tsx` load | `currency: 'INR'`, `value`, `items[]`, `item_variant` |
| `add_to_wishlist` | Consideration | `ProductPage.tsx` wishlist toggle | `currency: 'INR'`, `value`, `items[]` |
| `add_to_cart` | Consideration | `ProductCard.tsx` + `ProductPage.tsx` (`Add` & `Buy Now`) | `currency: 'INR'`, `value`, `quantity`, `item_variant` |
| `view_cart` | Bag | `CartPage.tsx` load | `currency: 'INR'`, `value`, `items[]` |
| `remove_from_cart` | Bag | `CartPage.tsx` remove button | `currency: 'INR'`, `value`, `items[]` |
| `add_shipping_info` | Checkout | `CheckoutPage.tsx` Stage 1 -> 2 | `shipping_tier` (`Direct Own Delivery` / `Standard`), `value` |
| `add_payment_info` | Checkout | `CheckoutPage.tsx` Stage 2 -> 3 | `payment_type` (`razorpay` / `cod`), `coupon`, `value` |
| `begin_checkout` | Checkout | `CheckoutPage.tsx` Stage 2 -> 3 | `currency: 'INR'`, `value`, `coupon`, `items[]` |
| `purchase` | Conversion (BOFU) | `CheckoutPage.tsx` `handleConfirmed` (deduped) | `transaction_id`, `currency: 'INR'`, `value`, `shipping`, `coupon` |
| `generate_lead` | Micro-Conversion | `ProductPage.tsx` PIN check + `PublicPages.tsx` `/contact` | `lead_type` (`pincode_check` / `contact_form`) |
| `seller_registration_started` | Seller Funnel | `Step1Account.tsx` account creation | `method: 'register'` + UTMs |
| `seller_kyc_completed` | Seller Funnel | `Step4VerificationDocs.tsx` `id_proof` upload | `docType: 'id_proof'` |
| `seller_application_submitted` | Seller Funnel | `BecomeAMakerPage.tsx` final submit | `sellerCategory`, `region` |
| `first_product_listed` | Seller Activation | `SellerPages.tsx` product creation/submit | `isNew`, `submitted`, `categoryId` |

---

## 3. Activation Steps for Owner
1. Create GA4 Property for `https://www.dearhills.in/` (Currency: **INR ₹**, Timezone: **India IST**).
2. Set **`VITE_GA_MEASUREMENT_ID`** / **`GA_MEASUREMENT_ID`** (`G-XXXXXXXXXX`) in production env and confirm `/api/config` returns the ID.
3. Mark `purchase` and `seller_application_submitted` as **Key Events** in GA4 Admin; link GA4 to Search Console and Google Ads once active.
