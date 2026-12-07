# Dear Hills — SEO, Indexing & Growth Monitoring Dashboard

**Baseline Anchor (`29 Oct – 5 Dec 2026`):** `50` Clicks | `1,370` Impressions | `3.7%` CTR | `11.7` Pos | `99` Indexed / `89` Not Indexed (`22` Soft 404 validating).

---

## 1. Weekly Telemetry Scorecard (Every Monday IST)

| Channel / Tool | Metric Tracked | Baseline (`Dec 7, 2026`) | 30-Day Target | Red Flag Alert Threshold |
|---|---|---|---|---|
| **GSC Performance** | 7-Day Average CTR (Overall & Mobile) | `2.6%` overall / `2.2%` mobile | `>= 3.8%` overall / `>= 3.2%` mobile | `< 2.0%` after title/hook deployment |
| **GSC Indexing** | Indexed vs Not-Indexed Pages | `99` Indexed / `89` Not Indexed | `>= 110` Indexed | Any non-empty category / PDP dropped as Soft 404 |
| **GSC Soft 404 Validation** | `22` Soft 404 URLs (Validation Started) | `22` validating | `0` unintended Soft 404s | Re-flagging on `/categories/gifting` or `/makers` |
| **GSC Enhancements** | Valid Product Snippets & Merchant Listings | `4` Snippets / `4` Listings | All indexable PDPs eligible (`29` live) | Any `Critical` Structured Data price/shipping mismatch |
| **GA4 Funnel** *(Post-ID Setup)* | `view_item` -> `add_to_cart` -> `begin_checkout` -> `purchase` | `gaMeasurementId: null` | Live baseline across all stages | `0` events on `/shop/*` or duplicate `transaction_id` |
| **GMC Feed Health** *(Post-Legal)* | `/feeds/google-merchant.xml` Active Item Count & Disapprovals | `31` variant-expanded XML items (`29` SKUs) live | `100%` approved Free Listings | `Misrepresentation` or shipping mismatch > `0` |
| **Supply Health** | Approved Non-Demo SKUs & Verified Active Sellers | `29` SKUs / `1` seller (`Anshu`) | `40+` SKUs / `>= 3` active HP sellers | Stockout on top 4 `originVerified` orchard/walnut SKUs |

---

## 2. Diagnostic Playbook for Weekly Checks
1. **If Mobile 7d CTR Drops Despite Rising Impressions (Like `29 Nov–5 Dec` `920` impr):** Inspect Top Pages by `7d Impressions DESC, CTR ASC` in GSC. Usually caused by a blog post entering positions `7–14` on informational mobile queries -> sharpen `<title>` clarity + move above-the-fold summary & live product links higher.
2. **If `Indexed` Drops on Category/Hub Routes:** Verify `/categories/gifting` returns `productCount > 0`, confirm zero `404` internal links via `node scripts/verify-seo-live.mjs`, and verify `robots` meta tags have `index` only on populated routes.
3. **If `Hill's Customer Service` Re-Appears in Top Queries:** Confirm `/contact` title remains `Dear Hills Helpdesk — Order & Seller Contact | DearHills.in` (do not revert to `"Customer Support"`).
