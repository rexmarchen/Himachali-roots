# Dear Hills — Google Ads Strategy Blueprint (UNAPPROVED DRAFT — ZERO SPEND)

**Status:** Proposal Only — **NO live campaigns created, NO billing configured, ZERO rupees spent.**  
**Account Readiness Prerequisite:** Signed-in Google account returned *"You don't have any Google Ads accounts"* during inspection (`2026-12-07`). Additionally, **all 4 legal policy pages (`legalReviewRequired: true`) MUST be published cleanly and GA4 `gaMeasurementId` MUST be set before activating any paid campaign.**

---

## 1. Account & Funnel Prerequisites (Mandatory Pre-Launch Gates)
1. **Legal Policy Sign-off (`CRITICAL`):** Resolve bracketed placeholders (`[NAME]`, `[REGISTERED ADDRESS]`, `[LEGAL ENTITY]`) in `/policies/shipping`, `/policies/returns`, `/policies/terms`, `/policies/seller-terms` -> avoids immediate Google Merchant Center `Misrepresentation` account suspension.
2. **GA4 & Enhanced Conversions:** Populate live `GA_MEASUREMENT_ID` -> automatically unlocks unified `view_item`, `add_to_cart`, `begin_checkout`, and deduped `purchase` tracking already deployed in `src/lib/analytics.ts`.
3. **Google Merchant Center Sync:** Connect verified feed `https://www.dearhills.in/feeds/google-merchant.xml` (29 SKUs, variants + MPN + shipping parity fixed).

---

## 2. Campaign Architecture (Staged Only — Do Not Launch Until Gates Pass)

### Campaign 1: Google Standard Shopping (Highest Intent Priority)
- **Inventory Scope:** Segmented via `<g:custom_label_1>` / product type (`Orchard Produce & Walnuts`, `Dear Hills Select Winter Wear`, `Crochet & Curated Gifting`).
- **Why Standard Shopping over Blind Performance Max initially:** Small catalog (`29` SKUs, AOV ~`₹200–₹814`) needs tight search-term visibility and strict negative keyword control (`free`, `recipe`, `wholesale`, `pet food`, `hill's`).

### Campaign 2: High-Intent Search — Exact & Phrase Match
- **Ad Group A — Brand Protection:** `[dear hills]`, `[dearhills.in]` (defensive low-CPC branded clicks).
- **Ad Group B — Orchard Harvest (`originVerified: true`):** `"kinnaur royal gala apples"`, `"kinnaur seb price"`, `"chamba kagzi walnuts"`, `"kangra santra online"`.
- **Ad Group C — Crochet & Budget Gifting:** `"crochet flower bouquet under 200"`, `"handmade crochet gift box"`, `"crochet potli bag"`, `"macrame crossbody bag"`.
- **Ad Group D — Winter Headwear & Apparel:** `"himachali topi online"`, `"kullu style winter shawl"`, `"women winter jacket ethnic trim"`.
- **Ad Group E — Seller Acquisition (Separate CPA Budget):** `"sell handmade items online india"`, `"sell himachali products online"` -> landing on `/become-a-maker`.

### Campaign 3: Dynamic Remarketing (Phase 2 — After 30+ Days GA4 Audience Accumulation)
- Target past `view_item` & `add_to_cart` non-converters using GA4 audience lists linked to Google Ads.

---

## 3. Unapproved Budget Scenarios (User Selection Required)

| Scenario | Daily Budget | 30-Day Cap | Allocation Split | Strategic Purpose |
|---|---|---|---|---|
| **Starter Learning (`₹3,000/mo`)** | `₹100/day` | `₹3,000` | `100%` Standard Shopping (`Orchard + Crochet Gifts > ₹200` + Jacket) | Gather real Indian CPC (`UNKNOWN` in GKP), impression share, and checkout funnel baseline with minimal capital risk. |
| **Balanced Search + Shopping (`₹5,000/mo`)** | `₹165/day` | `₹5,000` | `65%` Standard Shopping / `35%` Exact/Phrase Search (Brand + Produce + Crochet Gifts) | Compare Shopping visual CTR against Exact Search conversion rate across COD (`₹400+`) vs prepaid bundles. |
| **Growth & Seller Expansion (`₹10,000/mo`)** | `₹330/day` | `₹10,000` | `55%` Shopping / `30%` Commercial Search / `15%` Seller Search (`/become-a-maker`) | Scale winning SKUs (`Kinnaur Apples`, `Chamba Walnuts`, `Select Jacket`, `Gift Boxes`) + recruit verified HP makers & orchards. |

*(Note: Expected CPCs, ROAS, and Impression Shares cannot be projected numerically because Google Keyword Planner had no active account; re-estimate after 14 days of live Shopping impression logs or Keyword Planner activation.)*
