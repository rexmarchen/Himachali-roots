# Dear Hills — Final URL-to-Keyword Mapping Matrix

**Live Scope (`2026-12-07`):** `29` approved SKUs, `8` stocked category routes (`1` fixed virtual gifting collection), `6` `noindex` empty categories, `1` active seller profile, `22` indexable hubs/guides/blog routes. Total Sitemap URLs: `114`.

---

## 1. Category Pages Mapping (`index, follow` ONLY When `productCount > 0`)

| URL | Live Count | Price Range | Primary Keyword Target | Secondary / Hinglish Targets | Compliance Guardrail |
|---|---|---|---|---|---|
| `/categories/shawls-and-weaves` | `6` | `₹216–₹625` | `woven winter shawl online india` | `kullu stole price`, `kullu style winter shawl` | All 6 `originVerified: false` — label as woven/Kullu-style, NOT GI handloom |
| `/categories/caps-and-headwear` | `3` | `₹274–₹619` | `himachali topi online` | `himachali border cap`, `kinnauri style winter cap` | All 3 `Dear Hills Select` (`originVerified: false`) |
| `/categories/winter-accessories` | `3` | `₹244–₹352` | `winter woollen muffler online` | `warm woven neck muffler`, `himachal pattern scarf` | Label Select/Partner accurately |
| `/categories/womens-winter-clothing` | `1` | `₹814` | `ethnic trim women winter jacket` | `himalayan winter jacket women`, `free shipping winter coat` | Over `₹699` — highlight Free Shipping badge |
| `/categories/crafts-and-handicrafts` | `12` | `₹198–₹340` | `handmade crochet decor gifts india` | `crochet potli bag`, `macrame crossbody bag`, `crochet plant pot` | Partner handmade (`originVerified: false`) |
| `/categories/gifting` | `8` (Fixed) | `₹198–₹340` | `handmade crochet gift box india` | `crochet flower bouquet under 200`, `unique handmade gifts` | `CURATED_GIFT_SKUS` now exposed cleanly in `/api/categories` |
| `/categories/fruits-and-fresh-produce` | `3` | `₹429–₹600` | `kinnaur royal gala apples 2kg` | `kinnaur seb price`, `kangra santra mandarin oranges` | All 3 `originVerified: true` |
| `/categories/dry-fruit-and-nuts` | `1` | `₹649` | `chamba kagzi walnuts 1kg` | `kagzi akhrot online`, `thin shell walnuts himachal` | `originVerified: true` |
| *Empty Categories (`6` routes)* | `0` | N/A | Deferred (`tea-and-infusions`, `pantry-and-preserves`, `traditional-goods-and-essentials`, `cold-pressed-oils`, `pulses-and-staples`, `knitwear`) | Held strictly at **`noindex`** until verified stock > 0 | Prevents GSC Soft 404 flags |

---

## 2. All 29 Live Product Slugs Mapped (`/shop/:slug`)

### A. Verified Regional Origin (`4` SKUs — `originVerified: true`)
1. `/shop/kinnaur-royal-gala-apples-2kg-orchard-box` (`₹499` / cmp `₹599`) -> `kinnaur royal gala apples 2kg`, `kinnaur seb price`
2. `/shop/kangra-fresh-santra-mandarin-oranges-2kg` (`₹429` / cmp `₹499`) -> `kangra santra mandarin oranges 2kg`, `himachali santra`
3. `/shop/chamba-thin-shell-kagzi-akhroat-walnuts-1kg` (`₹649` / cmp `₹749`) -> `chamba thin shell kagzi walnuts 1kg`, `kagzi akhrot price`
4. `/shop/apples` (`₹600` / cmp `₹900`) -> **[NEEDS OWNER RENAME]** Current raw name `"Apples"` is too generic; recommended rename: `"Himachal Fresh Red Apples (Orchard Box)"`

### B. Curated Crochet & Handmade Partner Crafts (`12` SKUs — `originVerified: false`)
5. `/shop/pastel-crochet-flower-bouquet-gift-box-handmade` (`₹202`) -> `pastel crochet flower bouquet gift box`, `crochet bouquet under 200`
6. `/shop/crochet-daisy-flower-pot-handmade-decor` (`₹290`) -> `crochet daisy flower pot handmade desk decor`
7. `/shop/crochet-tulip-plant-pot-handmade-yarn` (`₹238`) -> `crochet tulip plant pot handmade yarn gift`
8. `/shop/crochet-evil-eye-flower-pot-blue-white-handmade` (`₹290`) -> `crochet evil eye flower pot blue white`
9. `/shop/crochet-sunflower-pot-handmade-home-decor` (`₹224`) -> `crochet sunflower pot handmade home decor`
10. `/shop/handmade-sunflower-storage-basket-organizer` (`₹203`) -> `handmade sunflower crochet storage basket organizer`
11. `/shop/crochet-strawberry-flower-curtain-tieback-handmade` (`₹198`) -> `crochet strawberry flower curtain tieback`
12. `/shop/crochet-sunflower-curtain-tiebacks-set-of-2` (`₹340`) -> `crochet sunflower curtain tiebacks set of 2`
13. `/shop/handmade-crochet-evil-eye-keychain-gift` (`₹229`) -> `handmade crochet evil eye keychain gift`
14. `/shop/pink-crochet-drawstring-potli-bag-brown-flower-handmade` (`₹239`) -> `pink crochet drawstring potli bag handmade`
15. `/shop/crochet-drawstring-potli-bag-blue-pink-handmade` (`₹303`) -> `blue pink crochet drawstring potli bag`
16. `/shop/macrame-crossbody-bag-women-handmade` (`₹253`) -> `macrame crossbody bag women handmade`

### C. Partner Own-Delivery Winter Shawls & Mufflers (`5` SKUs — `originVerified: false`)
17–21. Partner winter shawl & muffler SKUs (`₹216–₹352`, flat shipping per SKU config) -> mapped individually by colourway/motif keywords (`woven winter shawl`, `everyday warm winter stole`, `muffler scarf`) with zero GI claims.

### D. Dear Hills Select (`8` SKUs — `select: true, originVerified: false`)
22. `/shop/dear-hills-select-woven-kullu-style-winter-shawl` (`₹625`) -> `woven kullu style winter shawl online`
23. `/shop/dear-hills-select-multicolor-woven-winter-shawl` (`₹390`) -> `multicolor woven winter shawl india`
24. `/shop/dear-hills-select-classic-black-woven-winter-stole` (`₹471`) -> `classic black woven winter stole women`
25. `/shop/dear-hills-select-himachali-style-ethnic-pattern-cap` (`₹286`) -> `himachali style ethnic pattern cap`
26. `/shop/dear-hills-select-emerald-makhmal-band-winter-cap` (`₹619`) -> `emerald makhmal band winter cap himachali style`
27. `/shop/dear-hills-select-himalayan-border-topi` (`₹274`) -> `himalayan border topi cap online`
28. `/shop/dear-hills-select-himalayan-pattern-winter-muffler` (`₹244`) -> `himalayan pattern winter muffler online`
29. `/shop/dear-hills-select-heritage-trim-women-s-winter-jacket` (`₹814`) -> `heritage trim women winter jacket`
