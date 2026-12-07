# Dear Hills — Meta Ads (Instagram / Facebook / Reels) Strategy (UNAPPROVED DRAFT)

**Status:** Draft Creative & Targeting Plan — **Zero live spend until owner approval & Meta Pixel / CAPI setup.**

---

## 1. Strategic Fit With Live Dear Hills Catalog
Meta (Instagram Reels + Feed + Facebook India) excels at **visual impulse gifting (`₹198–₹340`)**, **winter heritage fashion (`₹274–₹814`)**, and **regional maker storytelling**, whereas buyers rarely search Google specifically for *"pastel crochet flower bouquet"* before seeing one visually.

| Tier | SKU Group | Live Price Range | Margin / Shipping Dynamics | Recommended Meta Role |
|---|---|---|---|---|
| **Acquisition Hook (Gifting)** | 8 Curated Crochet Gifts, Flower Pots, Evil Eye Keychains, Potli Bags | `₹198–₹340` | Partner items; pair 2–3 gifts cleanly in bundles to hit `₹400+` COD eligibility | **Top-of-Funnel Reels & Carousel Ads** |
| **Hero Winter Wear (`Select`)** | Heritage Trim Jacket (`₹814`), Emerald Makhmal Topi (`₹619`), Woven Shawl (`₹625`) | `₹244–₹814` | Jacket (`₹814`) clears `₹699` Free Shipping natively | **Dynamic Catalog / Collection Ads** |
| **Verified Orchard Fresh (`HP`)** | Kinnaur Royal Gala 2kg (`₹499`), Kangra Santra 2kg (`₹429`), Chamba Kagzi Walnuts 1kg (`₹649`) | `₹429–₹649` | `originVerified: true` — authentic Kangra/Chamba/Kinnaur provenance | **Founder / Orchard Storytelling Video** |

---

## 2. Funnel & Audience Structure (No Third-Party Guesswork)
1. **TOF Prospecting (Broad / Interest — India Tier-1 & Tier-2):**
   - **Interests:** Handmade Gifts, Ethnic Fashion India, Sustainable Living, Himachali Culture / Mountain Travel, Crochet & Home Decor.
   - **Age/Geo:** 21–44 Metro + Tier-2 India (Delhi NCR, Chandigarh/Tricity, Bengaluru, Mumbai, Pune, Dehradun, Jaipur).
2. **MOF Retargeting (IG Engagers + 30-Day Website Visitors / `ViewContent`):**
   - Social proof Carousel emphasizing **Transparent Sourcing (`Origin Verified` vs `Dear Hills Select`)**, **Pan-India Delivery**, and **COD available on orders over `₹400` (`₹9` COD fee)**.
3. **BOF Cart Recovery (`AddToCart` / `InitiateCheckout` Excl. `Purchase`):**
   - Clear nudge: *"Add 1 more crochet gift or scarf to unlock FREE shipping at `₹699`"* + direct link back to `/cart`.

---

## 3. Production Reels Hooks (Real Assets — Zero Misleading Claims)
- **Reel 1 (Gifting Entry — 15s):** *"Real flowers die in 3 days. Gift a handmade crochet flower bouquet from `₹202` that lasts forever."* -> Show live unboxing of `pastel-crochet-flower-bouquet-gift-box-handmade` & `crochet-daisy-flower-pot-handmade-decor`.
- **Reel 2 (Orchard Provenance — 20s):** *"Straight from mountain orchards: crisp Kinnaur Royal Gala Apples (`₹499` / 2kg) & thin-shell Chamba Kagzi Walnuts (`₹649` / 1kg)."* -> Emphasize `originVerified` freshness & careful boxing.
- **Reel 3 (Winter Style — 15s):** *"Layering Indian winters: Traditional border Himachali Topi (`₹274`) + Heritage-trim Winter Jacket (`₹814`, Free Shipping)."* -> Clear label *"Curated by Dear Hills Select"*.

---

## 4. Technical Prerequisite Before Spending on Meta
- Add Meta Pixel + Conversions API (respecting `dearhills_consent_v1` Consent Mode check already implemented in `src/lib/analytics.ts`) mapped to the **exact same canonical `content_ids` (`sku || productId`)** as Google Merchant Center and GA4.
- Add Seller Recruitment Lead Ads targeting `Himachal Pradesh` crafts/orchards pointing to `https://www.dearhills.in/become-a-maker`.
