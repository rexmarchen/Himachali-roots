# Dear Hills — Google Merchant Center (GMC) Readiness Audit

**Feed URL:** `https://www.dearhills.in/feeds/google-merchant.xml`  
**Audit Date:** 2026-12-07 | **Live Feed Item Count:** `31` XML `<item>` entries (variant-expanded from `29` approved non-demo products)  
**Current GSC Shopping Status:** `4` Valid Product Snippets (with non-critical `aggregateRating`/`review` warnings on 4 unreviewed items) & `4` Valid Merchant Listings.

---

## 1. Critical Non-Code Blockers (MUST Resolve Before Submitting GMC)

### BLOCKER 1 — Legal Policies Still in `draft` With Bracketed Placeholders (`CRITICAL`)
`/api/config` returns `legalReviewRequired: true`, and 4 policy endpoints (`/policies/shipping`, `/policies/returns`, `/policies/terms`, `/policies/seller-terms`) still have `status: 'draft'` and bracketed template tokens (`[NAME]`, `[REGISTERED ADDRESS]`, `[LEGAL ENTITY]`).
- **GMC Risk:** Immediate **Misrepresentation / Untrustworthy Storefront** suspension upon manual or automated Merchant Center review.
- **Required Owner Action:** Fill real legal entity name, registered Indian business address, grievance officer contact, and publish all 4 policy documents via admin. *(Not altered autonomously per compliance rules.)*

### BLOCKER 2 — Shipping Cost Policy Copy vs Actual Feed Rates (`HIGH`)
Live `/feeds/google-merchant.xml` reflects true database checkout totals accurately:
- `12` handmade/partner SKUs: `₹19.00 INR` Own Delivery
- `5` partner shawl/muffler SKUs: `₹12.00 INR` Own Delivery
- Standard Fulfillment SKUs `< ₹699`: `₹29.00 INR` Flat Shipping (`0.00 INR` at `>= ₹699`)
- **Action Required:** Ensure `/policies/shipping` text explicitly documents both tier-based Standard Shipping (`₹29` flat, free `>= ₹699`) AND seller/partner flat Own-Delivery charges (`₹0–₹19`) so policy wording matches PDP + GMC feed + Checkout to the exact rupee.

---

## 2. Technical Feed & Schema Fixes Shipped Today (`2026-12-07`)

| Defect Found in Audit | Fix Applied & File | Verification |
|---|---|---|
| Zero-fee `OWN_DELIVERY` (`deliveryChargePaise = 0`) fell back to ₹29 flat shipping in GMC XML & cart shipping (`> 0` vs `>= 0`) | Updated `server/routes/public.ts`, `shared/shipping.ts`, and `server/lib/cart.ts` to accept `deliveryChargePaise >= 0`, matching `server/lib/seo.ts` JSON-LD `0.00 INR` | Automated unit test added in `server/test/seo.test.ts` |
| Missing `<g:mpn>` in GMC feed for unbranded artisan goods | Emits `<g:mpn>` alongside `<g:identifier_exists>false</g:identifier_exists>` and `<g:brand>Dear Hills</g:brand>` | Verified in `server/routes/public.ts` |
| Missing `variants_json` expansion (`size`, `color`, `material`, `<g:item_group_id>`) | Added variant parser to `/feeds/google-merchant.xml`: multi-variant SKUs emit per-variant `<item>`s sharing `<g:item_group_id>`, variant price deltas, and stock flags | Automated multi-variant XML test added |
| Hardcoded `merchantReturnDays: 7` on all Product JSON-LD regardless of non-returnable perishables (`Kinnaur Apples`, `Kangra Santra`) | `server/lib/seo.ts` now emits dynamic `MerchantReturnNotPermitted` when `return_window_days = 0` or `return_shipping_bearer = 'non_returnable'`, and dynamic `merchantReturnDays` otherwise | Automated schema test added |
| `/credits` showed `"Photographs are development assets..."` in live production | Scoped dev notice strictly to `config?.devMode` in `src/pages/PublicPages.tsx` | Verified in code |

---

## 3. Merchant Center Configuration Checklist (Ready Post Legal Sign-Off)
1. Claim & verify `https://www.dearhills.in/` via Search Console DNS/HTML link inside Google Merchant Center Next.
2. Add Primary Scheduled Feed URL: `https://www.dearhills.in/feeds/google-merchant.xml` (Country: **India**, Language: **English**, Fetch: **Daily**).
3. Enable **Free Listings** in India first; wait for `Approved` status across all 29 SKUs before connecting Google Ads paid Shopping campaigns.
4. Set Store Shipping fallback rule in GMC matching India (`INR`), while letting item-level `<g:shipping>` override cleanly for Own-Delivery SKUs.
5. Do NOT upload fabricated GTINs; `<g:identifier_exists>false</g:identifier_exists>` is correctly set for artisan & regional unpackaged craft/orchard items.
