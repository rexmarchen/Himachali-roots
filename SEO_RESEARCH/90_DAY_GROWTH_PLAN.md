# Dear Hills — 90-Day Sequenced Growth Plan (Dec 2026 – Mar 2027)

**Governing Principle:** Every growth phase is **strictly gated by legal compliance, authentic origin truth, and verified seller stock** — never scale paid traffic or claim categories (`Tea`, `Honey`, `Pantry`, `Uttarakhand`, `Kashmir`) ahead of real approved supply.

---

## Phase 1: Technical Stabilization, Compliance & Measurement (Days 1–14)

### Engineering Completed (`2026-12-07`)
- Fixed `gifting` virtual category count in `/api/categories` (`CURATED_GIFT_SKUS` now live with 8 items instead of `0`).
- Shipped dynamic `MerchantReturnPolicy` JSON-LD, free-shipping `₹0` Own-Delivery parity in GMC feed & cart, `<g:mpn>` + multi-variant XML items, SPA JSON-LD across all Himalayan Hub routes, rich SSR HTML for `/become-a-maker` / `/makers` / `/blog` / `/guides`, and cleaned production `/credits` notice.
- Upgraded `src/lib/analytics.ts` with canonical `sku || productId` IDs, `purchase` deduplication, Consent Mode v2, UTM/`gclid` capture, full buyer checkout stages, and Seller Onboarding funnel events.
- Shipped safe CRO improvements (`CheckoutPage` mobile coupon visibility on Stage 3 Review, `ProductCard` `"Choose Options"` for multi-variant items, clear Own-Delivery fee bar on PDPs).

### Immediate Owner Actions Needed in Days 1–7 (`CRITICAL GATES`)
1. **Finalize & Publish 4 Draft Legal Policies (`legalReviewRequired: true`):** Replace bracketed `[NAME]`, `[REGISTERED ADDRESS]`, `[LEGAL ENTITY]` placeholders on `shipping`, `returns`, `terms`, `seller-terms` and align shipping text to actual `₹0–₹19` Own Delivery + `₹29` Standard (`>= ₹699` free) charges.
2. **Configure Live GA4 Measurement ID (`G-XXXXXXXXXX`):** Set `GA_MEASUREMENT_ID` so `/api/config` enables live GA4 collection immediately.
3. **Rename Raw `"Apples"` SKU (`₹600`):** Update title from generic `"Apples"` to specific variety/origin copy (e.g., `"Himachal Fresh Red Apples (Orchard Box)"`).
4. **Verify GSC Soft 404 Validation Completion:** Confirm GSC's active validation on the `22` Soft 404 URLs resolves cleanly now that `gifting` (`>0` items) and `/become-a-maker` / `/makers` SSR HTML are deployed.

---

## Phase 2: Organic CTR & Seller Supply Expansion (Days 15–45)
1. **Optimize Page-1 Blog Winners (`382` + `66` impr):** Add price-anchored quick cards & jump links inside `/blog/famous-authentic-gifts-from-himachal-pradesh` and `/blog/kullu-vs-kinnauri-shawl-difference` targeting `4%+` mobile CTR.
2. **Publish First 6 Seasonal Winter Content Pieces (Weeks 2–7):** Focus exclusively on in-stock produce (`Kinnaur Apples ₹499`, `Kangra Santra ₹429`, `Chamba Kagzi Walnuts ₹649`) and crochet gifts under `₹350`.
3. **Submit Verified GMC Feed for Organic Free Listings:** Once legal policies are published, submit `/feeds/google-merchant.xml` to Google Merchant Center India and monitor item approval rate (`29/29` target).
4. **Targeted Maker Outreach (From `1` -> `3–5` Verified Sellers):** Target verified Kangra/Kullu/Kinnaur cooperatives & orchardists via `/become-a-maker` to unlock dormant high-demand categories (`tea-and-infusions`, `pantry-and-preserves` honey, authentic GI Kullu shawls).

---

## Phase 3: Controlled Paid Acquisition & Regional Scaling (Days 46–90)
*(Execute ONLY after Legal Sign-off + GA4 14-day Purchase Verification + GMC Approval)*
1. **Launch Unapproved Test Budget (`₹3,000` or `₹5,000/mo` Approved Option First):**
   - Standard Shopping split across `Orchard Produce`, `Handmade Crochet Gifts`, and `Dear Hills Select Winter Wear`.
   - Tight negative keyword shield (`recipe`, `pattern`, `pdf`, `pet food`, `hill's`, `nursery`).
2. **Layer Meta Reels Creative Testing:** Visual crochet bouquet (`₹202`) & orchard unboxing Reels capturing low-CPA social discovery and retargeting cart abandoners with `₹699` free shipping bundle nudges.
3. **Unlock New Regional Hubs Strictly Upon Verified Inventory:** Only remove `noindex` on currently empty categories (`tea`, `honey`, `oils`) or promote Uttarakhand/Kashmir hubs commercially once approved seller inventory goes live in those regions.
