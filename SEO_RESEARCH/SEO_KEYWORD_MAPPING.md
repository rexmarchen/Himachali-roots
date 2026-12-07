# Dear Hills — Canonical SEO Keyword Mapping (Zero-Cannibalization Blueprint)

**Updated:** 2026-12-07 | **Storefront Indexable Footprint:** 114 URLs in `/sitemap.xml` (99 GSC indexed as of Dec 2026)

---

## 1. Sitewide Intent Architecture

| Route Tier | Canonical Pattern | Search Intent | Primary Keywords Mapped | Index Policy |
|---|---|---|---|---|
| **Homepage** | `/` | Brand + Marketplace Overview | `dear hills`, `dearhills.in`, `himalayan handmade marketplace india` | `index, follow` |
| **Primary Pillar** | `/himalayan-handmade-products` | Pan-Himalayan Commercial Discovery | `himalayan handicrafts`, `himalayan handmade products` | `index, follow` |
| **Full Catalogue** | `/shop` | Broad Browsing (Unfiltered) | `buy shawls himachali caps gifts online india` | `index, follow` (filters/pagination `?page=2` -> `noindex`) |
| **Active Categories** | `/categories/:slug` | Category Transactional | See Section 2 (`7` product-backed categories + `gifting`) | `index, follow` (`productCount > 0` only) |
| **Empty Categories** | `/categories/:slug` (0 SKUs) | Deferred Supply | `tea-and-infusions`, `pantry-and-preserves`, `cold-pressed-oils`, `pulses-and-staples`, `knitwear`, `traditional-goods-and-essentials` | **`noindex, follow`** (prevents Soft 404s) |
| **Product PDPs** | `/shop/:slug` | Exact Transactional | Unique SKU name + material + price (`₹198–₹814`) | `index, follow` (non-demo only) |
| **Informational Guides & Blogs** | `/guides/:slug` & `/blog/:slug` | Top-of-Funnel Informational & Comparison | `famous gifts from himachal pradesh`, `kullu vs kinnauri shawl`, `kalimpong cheese`, `chamba thal` | `index, follow` (`Article`/`BlogPosting` + `FAQPage`) |
| **Seller Landing** | `/become-a-maker` (canonical `/sell`) | Seller Acquisition | `sell himachali products online`, `sell handmade items online india` | `index, follow` |
| **Verified Makers** | `/makers` & `/makers/:slug` | Trust / E-E-A-T & Seller Brand | `himalayan makers dear hills`, `anshu kangra dear hills` | `index, follow` |
| **Support & Policies** | `/contact`, `/about`, `/policies/*`, `/credits` | Trust / Brand Disambiguation | `dear hills helpdesk`, `dear hills return policy` | `index, follow` |

---

## 2. Live Category Mapping (Verified Inventory)

1. `/categories/shawls-and-weaves` (`6` SKUs, `₹216–₹625`) -> `woven winter shawl online india`, `kullu style winter stole price`
2. `/categories/caps-and-headwear` (`3` SKUs, `₹274–₹619`) -> `himachali topi online india`, `himachal border cap`
3. `/categories/winter-accessories` (`3` SKUs, `₹244–₹352`) -> `winter woollen muffler online`, `knitted neck warmer scarf`
4. `/categories/womens-winter-clothing` (`1` SKU, `₹814`) -> `ethnic trim women winter jacket india`
5. `/categories/crafts-and-handicrafts` (`12` SKUs, `₹198–₹340`) -> `handmade crochet decor gifts`, `macrame crossbody bag`, `crochet potli bag`
6. `/categories/gifting` (`8` curated gift SKUs — `listCategories` bug fixed `2026-12-07`!) -> `handmade crochet gift box under 350 india`, `thoughtful handmade gifts`
7. `/categories/fruits-and-fresh-produce` (`3` SKUs, `₹429–₹600`) -> `kinnaur royal gala apples 2kg`, `kangra santra mandarin oranges`
8. `/categories/dry-fruit-and-nuts` (`1` SKU, `₹649`) -> `chamba thin shell kagzi walnuts 1kg`

See [SEO_KEYWORD_MAPPING_FINAL.md](./SEO_KEYWORD_MAPPING_FINAL.md) for all 29 product slugs and 12 journal briefs.
