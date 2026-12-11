import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import type { Category, Paged, ProductSummary } from '@shared/types';
import { formatINR } from '@shared/types';
import {
  buildCategoryFallbackDescription,
  buildCategorySeoTitle,
  cleanSeoText,
  isDemoProductInput,
  SHOP_SEO_COLLECTION_NAME,
  SHOP_SEO_DESCRIPTION,
  SHOP_SEO_TITLE,
} from '@shared/seo';
import { BLOG_POSTS } from '@shared/blog';
import { getCategoryGuide } from '@shared/categoryGuides';
import { ApiError, api } from '@/lib/api';
import { trackSearch, trackViewItemList } from '@/lib/analytics';
import { useAuth } from '@/lib/session';
import { usePageMeta } from '@/lib/usePageMeta';
import { ProductGrid } from '@/components/ProductCard';
import {
  Badge,
  Breadcrumbs,
  Button,
  EmptyState,
  ErrorState,
  Input,
  LoadingBlock,
  Modal,
  Pagination,
  Select,
} from '@/components/ui';

interface ProductFilters {
  categories: Category[];
  sellers: { name: string; slug: string }[];
  regions: { region: string; productCount: number }[];
  priceRangePaise: { min: number | null; max: number | null };
}

interface ProductListResponse extends Paged<ProductSummary> {
  filters: ProductFilters;
}

const CATEGORY_FALLBACK_NAMES: Record<string, string> = {
  'crafts-and-handicrafts': 'Handmade Crafts & Handicrafts',
  gifting: 'Curated Gifting',
  'shawls-and-weaves': 'Shawls & Handlooms',
  'winter-accessories': 'Winter Accessories',
  'womens-winter-clothing': "Women's Winter Clothing",
  'caps-and-headwear': 'Himachali Caps',
  'fruits-and-fresh-produce': 'Fruits & Fresh Produce',
  'dry-fruit-and-nuts': 'Dry Fruit & Nuts',
};

const SORTS = [
  { value: 'relevance', label: 'Most relevant' },
  { value: 'newest', label: 'Newest first' },
  { value: 'price_asc', label: 'Price: low to high' },
  { value: 'price_desc', label: 'Price: high to low' },
  { value: 'popular', label: 'Most purchased' },
];

export function ShopPage() {
  const navigate = useNavigate();
  const { slug: routeCategorySlug } = useParams<{ slug?: string }>();
  const { config } = useAuth();
  const freeShippingThreshold = config?.shipping.freeThresholdPaise ?? 0;
  const [params, setParams] = useSearchParams();
  const [filtersOpen, setFiltersOpen] = useState(false);

  const effectiveQueryString = useMemo(() => {
    if (!routeCategorySlug) return params.toString();
    const copy = new URLSearchParams(params);
    if (!copy.has('category')) copy.set('category', routeCategorySlug);
    return copy.toString();
  }, [params, routeCategorySlug]);

  const products = useQuery({
    queryKey: ['products', effectiveQueryString],
    queryFn: () => api<ProductListResponse>(`/products?${effectiveQueryString}`),
    staleTime: 30_000,
    placeholderData: (previousData) => previousData,
  });

  const update = (key: string, value: string | null) => {
    if (key === 'category') {
      const next = new URLSearchParams(params);
      next.delete('category');
      next.delete('page');
      const qs = next.toString();
      if (value === null || value === '') {
        navigate(qs ? `/shop?${qs}` : '/shop', { replace: true });
      } else {
        navigate(
          qs ? `/categories/${encodeURIComponent(value)}?${qs}` : `/categories/${encodeURIComponent(value)}`,
          { replace: true },
        );
      }
      return;
    }
    const next = new URLSearchParams(params);
    if (value === null || value === '') next.delete(key);
    else next.set(key, value);
    if (key !== 'page') next.delete('page');
    setParams(next, { replace: true });
  };

  const activeCount = useMemo(() => {
    return ['q', 'category', 'seller', 'region', 'craft', 'technique', 'giTagged', 'minPrice', 'maxPrice', 'inStock'].filter((key) => params.get(key)).length;
  }, [params]);

  const clearAll = () => {
    if (routeCategorySlug) {
      navigate('/shop');
    } else {
      setParams(new URLSearchParams(), { replace: true });
    }
  };
  const filters = products.data?.filters;
  const category = routeCategorySlug ?? params.get('category');
  const seller = params.get('seller');
  const region = params.get('region');
  const sort = params.get('sort') ?? 'relevance';
  const page = Number(params.get('page') ?? 1) || 1;
  const q = params.get('q') ?? '';

  const activeCategory = useMemo(() => {
    return filters?.categories.find((item) => item.slug === category);
  }, [filters, category]);

  const liveCategories = useMemo(
    () => (filters?.categories ?? []).filter((item) => (item.productCount ?? 0) > 0),
    [filters],
  );

  const hasFilteredQuery = Boolean(
    q ||
      seller ||
      region ||
      params.get('craft') ||
      params.get('technique') ||
      params.get('giTagged') ||
      params.get('sort') ||
      params.get('minPrice') ||
      params.get('maxPrice') ||
      params.get('inStock') ||
      params.get('featured') ||
      page > 1,
  );
  const categoryHasOnlyDemo =
    Boolean(category) &&
    !products.isLoading &&
    Boolean(products.data) &&
    !products.data!.items.some((item) => !isDemoProductInput(item));

  const isUnknownCategory = Boolean(category && !products.isLoading && products.data && !activeCategory);
  const canonicalCategorySlug = activeCategory?.slug ?? category;
  const activeGuide = activeCategory ? getCategoryGuide(activeCategory.slug) : null;
  const matchingBlogGuides = activeCategory
    ? BLOG_POSTS.filter((post) => post.relatedCategorySlugs.includes(activeCategory.slug)).slice(0, 3)
    : [];

  const shopPageDescription = isUnknownCategory
    ? SHOP_SEO_DESCRIPTION
    : activeCategory
      ? cleanSeoText(activeCategory.seoMetaDescription, 160) ||
        cleanSeoText(activeCategory.description, 160) ||
        buildCategoryFallbackDescription({ name: activeCategory.name, slug: activeCategory.slug })
      : SHOP_SEO_DESCRIPTION;

  const isShopNotFound = products.error instanceof ApiError && products.error.status === 404;

  useEffect(() => {
    if (products.data?.items?.length) {
      trackViewItemList(activeCategory ? activeCategory.name : q ? `Search: ${q}` : 'All Products', products.data.items);
    }
    if (q && products.data) {
      trackSearch(q, products.data.total);
    }
  }, [activeCategory, products.data, q]);

  usePageMeta({
    enabled: !products.isLoading && (!products.isError || isShopNotFound),
    title: isUnknownCategory
      ? 'Category not found · Dear Hills'
      : q
        ? `Search results for “${q}” | Dear Hills`
        : activeCategory
          ? buildCategorySeoTitle({
              name: activeCategory.name,
              slug: activeCategory.slug,
              seoTitle: activeCategory.seoTitle,
            })
          : SHOP_SEO_TITLE,
    description: shopPageDescription,
    canonicalPath: isUnknownCategory
      ? '/shop'
      : canonicalCategorySlug
        ? `/categories/${encodeURIComponent(canonicalCategorySlug)}`
        : '/shop',
    image: isUnknownCategory ? '/images/product-shawl.jpg' : activeCategory?.imageUrl ?? '/images/product-shawl.jpg',
    noindex: hasFilteredQuery || categoryHasOnlyDemo || isUnknownCategory || isShopNotFound,
    jsonLd: isUnknownCategory
      ? undefined
      : {
          '@context': 'https://schema.org',
          '@graph': [
            {
              '@type': 'CollectionPage',
              name: activeCategory ? `${activeCategory.name} | Dear Hills` : SHOP_SEO_COLLECTION_NAME,
              url: canonicalCategorySlug
                ? `https://www.dearhills.in/categories/${encodeURIComponent(canonicalCategorySlug)}`
                : 'https://www.dearhills.in/shop',
              description: shopPageDescription,
            },
            ...(products.data?.items?.length
              ? [
                  {
                    '@type': 'ItemList',
                    itemListElement: products.data.items.slice(0, 24).map((item, idx) => ({
                      '@type': 'ListItem',
                      position: idx + 1,
                      name: item.name,
                      url: `https://www.dearhills.in/shop/${item.slug}`,
                    })),
                  },
                ]
              : []),
            {
              '@type': 'BreadcrumbList',
              itemListElement: [
                { '@type': 'ListItem', position: 1, name: 'Home', item: 'https://www.dearhills.in' },
                { '@type': 'ListItem', position: 2, name: 'Shop', item: 'https://www.dearhills.in/shop' },
                ...(activeCategory
                  ? [{ '@type': 'ListItem', position: 3, name: activeCategory.name, item: `https://www.dearhills.in/categories/${activeCategory.slug}` }]
                  : []),
              ],
            },
            ...(activeGuide?.faqs.length
              ? [
                  {
                    '@type': 'FAQPage',
                    mainEntity: activeGuide.faqs.map((faq) => ({
                      '@type': 'Question',
                      name: faq.question,
                      acceptedAnswer: { '@type': 'Answer', text: faq.answer },
                    })),
                  },
                ]
              : []),
          ],
        },
  });

  return (
    <div className="mx-auto max-w-[88rem] px-3 sm:px-6 lg:px-8 xl:px-10 py-4 sm:py-8 lg:py-10">
      <div className="hidden sm:block mb-3">
        <Breadcrumbs
          items={
            activeCategory
              ? [{ label: 'Home', to: '/' }, { label: 'Shop', to: '/shop' }, { label: activeCategory.name }]
              : [{ label: 'Home', to: '/' }, { label: 'Shop' }]
          }
        />
      </div>

      {/* Unified Production Hero Banner across all viewports (Single H1) */}
      <section className="relative overflow-hidden rounded-2xl sm:rounded-3xl bg-gradient-to-br from-[#102722] via-[#173930] to-[#214E43] p-5 sm:p-7 lg:p-9 text-[#FAF6EE] shadow-[0_14px_38px_rgba(16,39,34,0.16)] border border-[#2C5F51]/40">
        <div
          className="pointer-events-none absolute -right-20 -top-24 h-64 w-64 rounded-full bg-[#D98263]/20 blur-3xl"
          aria-hidden
        />
        <div
          className="pointer-events-none absolute -bottom-24 left-1/3 h-56 w-56 rounded-full bg-[#F5C469]/12 blur-3xl"
          aria-hidden
        />
        <div className="relative z-10 flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between">
          <div className="max-w-2xl">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/10 px-3 py-1 text-[10px] font-bold uppercase tracking-[0.2em] text-[#F5C469] backdrop-blur-xs">
                {q ? `Search results for “${q}”` : activeCategory ? 'Category Collection' : 'The Catalogue'}
              </span>
              {products.data ? (
                <span className="inline-flex items-center rounded-full border border-emerald-300/25 bg-[#102722]/60 px-2.5 py-1 text-[10.5px] font-semibold text-[#C9EAD9] tabular-nums">
                  {products.data.total} item{products.data.total === 1 ? '' : 's'} ready
                </span>
              ) : null}
            </div>
            <h1 className="mt-3 font-serif text-3xl sm:text-4xl lg:text-[42px] font-normal leading-[1.1] tracking-tight text-white">
              {q
                ? 'Search the shelves'
                : activeCategory
                  ? activeCategory.name
                  : category
                    ? CATEGORY_FALLBACK_NAMES[category] ??
                      category.replace(/-/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase())
                    : 'All Products'}
            </h1>
            <p className="mt-2 min-h-[44px] text-xs sm:text-sm leading-relaxed text-[#DFECE7]/90">
              {activeCategory?.description ||
                'Direct mountain orchard boxes alongside curated winter woollens, handmade crochet gifts, and affiliated Indian crafts—every listing clearly priced and reviewed before checkout.'}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 lg:max-w-md lg:justify-end">
            {freeShippingThreshold > 0 ? (
              <span className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/10 px-3 py-1.5 text-[11px] font-medium text-[#FAF6EE]">
                <TruckIcon className="h-3.5 w-3.5 text-[#F5C469]" />
                Free courier over {formatINR(freeShippingThreshold)}
              </span>
            ) : null}
            <span className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/10 px-3 py-1.5 text-[11px] font-medium text-[#FAF6EE]">
              <CheckCircleIcon className="h-3.5 w-3.5 text-[#6EE7B7]" />
              COD &gt; ₹400
            </span>
            <Link
              to="/policies/authenticity"
              className="inline-flex items-center gap-1 rounded-full border border-[#D98263]/55 bg-[#D98263]/20 px-3 py-1.5 text-[11px] font-semibold text-[#FDE6DC] transition-colors hover:bg-[#D98263]/35"
            >
              How items are sourced →
            </Link>
          </div>
        </div>
      </section>

      {/* Cohesive quick-filter & budget strip (all viewports) */}
      <div className="mt-4 flex flex-wrap items-center gap-2">
        {[
          { label: 'All Picks', active: !category && !params.get('maxPrice') && !params.get('inStock'), onClick: clearAll },
          {
            label: 'Under ₹300 Gifts',
            active: !params.get('minPrice') && params.get('maxPrice') === '30000',
            onClick: () => {
              const next = new URLSearchParams(params);
              if (params.get('maxPrice') === '30000' && !params.get('minPrice')) {
                next.delete('maxPrice');
              } else {
                next.delete('minPrice');
                next.set('maxPrice', '30000');
              }
              next.delete('page');
              setParams(next, { replace: true });
            },
          },
          {
            label: 'Handmade Crafts',
            active: category === 'crafts-and-handicrafts',
            onClick: () => update('category', category === 'crafts-and-handicrafts' ? null : 'crafts-and-handicrafts'),
          },
          {
            label: 'Winter Shawls',
            active: category === 'shawls-and-weaves',
            onClick: () => update('category', category === 'shawls-and-weaves' ? null : 'shawls-and-weaves'),
          },
          {
            label: 'Orchard Produce',
            active: category === 'fruits-and-fresh-produce',
            onClick: () => update('category', category === 'fruits-and-fresh-produce' ? null : 'fruits-and-fresh-produce'),
          },
          {
            label: 'In Stock Only',
            active: params.get('inStock') === 'true',
            onClick: () => update('inStock', params.get('inStock') === 'true' ? null : 'true'),
          },
        ].map((chip) => (
          <button
            key={chip.label}
            type="button"
            onClick={chip.onClick}
            className={`inline-flex min-h-9 items-center rounded-full border px-3.5 text-xs font-semibold transition-all ${
              chip.active
                ? 'border-[#C85A3B] bg-gradient-to-r from-[#C85A3B] to-[#D98263] text-white shadow-xs'
                : 'border-[#E4DACE] bg-white text-[#172321] hover:border-[#D98263]/70 hover:bg-[#FFF9F5]'
            }`}
          >
            {chip.label}
          </button>
        ))}
      </div>

      {/* Category quick filters: mobile & tablet only (desktop already shows sidebar) */}
      {liveCategories.length ? (
        <div className="relative mt-2 -mx-3 overflow-x-clip lg:hidden sm:mx-0">
          <div className="no-scrollbar overflow-x-auto px-3 pr-8 pb-1 sm:px-0">
            <div className="flex min-w-max items-center gap-2 py-1">
              <button
                type="button"
                onClick={() => update('category', null)}
                className={`inline-flex min-h-10 items-center gap-1.5 rounded-full border px-3.5 text-xs font-semibold transition-all ${
                  !category
                    ? 'border-[#172321] bg-gradient-to-r from-[#172321] to-[#1F4A40] text-[#FAF6EE] shadow-xs'
                    : 'border-[#E4DACE] bg-white text-[#172321] hover:border-[#D98263]/60'
                }`}
              >
                <span>All</span>
                <span className={`rounded-full px-1.5 py-0.5 font-mono text-[10px] ${!category ? 'bg-white/20 text-white' : 'bg-[#F3ECE2] text-[#5C6663]'}`}>
                  {liveCategories.reduce((total, item) => total + (item.productCount ?? 0), 0)}
                </span>
              </button>

              {liveCategories.map((item) => {
                const isSelected = category === item.slug;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => update('category', isSelected ? null : item.slug)}
                    className={`inline-flex min-h-10 items-center gap-1.5 rounded-full border px-3.5 text-xs font-medium transition-all ${
                      isSelected
                        ? 'border-[#172321] bg-gradient-to-r from-[#172321] to-[#1F4A40] font-semibold text-[#FAF6EE] shadow-xs'
                        : 'border-[#E4DACE] bg-white text-[#172321] hover:border-[#D98263]/60'
                    }`}
                  >
                    <span>{item.name}</span>
                    <span className={`rounded-full px-1.5 py-0.5 font-mono text-[10px] ${isSelected ? 'bg-white/20 text-white' : 'bg-[#F3ECE2] text-[#5C6663]'}`}>
                      {item.productCount ?? 0}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
          <div className="pointer-events-none absolute inset-y-0 right-0 w-8 bg-gradient-to-l from-[#F7F1E7] to-transparent" aria-hidden />
        </div>
      ) : null}

      <div className="mt-5 lg:mt-7 grid gap-8 lg:grid-cols-[248px_1fr]">
        <aside className="hidden lg:block">
          <div className="sticky top-28 space-y-6 rounded-2xl border border-[#E4DACE] bg-white/95 p-5 shadow-[0_6px_22px_rgba(23,35,33,0.04)] min-h-[520px]">
            {products.isLoading && !filters ? (
              <div aria-hidden className="space-y-5 animate-pulse">
                <div>
                  <div className="mb-3 h-3 w-16 rounded bg-[#EBD6B8]/70" />
                  <div className="space-y-2">
                    {Array.from({ length: 8 }).map((_, idx) => (
                      <div key={idx} className="h-8 rounded-xl bg-[#F3ECE2]" />
                    ))}
                  </div>
                </div>
                <div className="border-t border-[#ECE4D8] pt-5">
                  <div className="mb-2.5 h-3 w-24 rounded bg-[#EBD6B8]/70" />
                  <div className="flex flex-wrap gap-1.5">
                    {Array.from({ length: 4 }).map((_, idx) => (
                      <div key={idx} className="h-6 w-16 rounded-full bg-[#F3ECE2]" />
                    ))}
                  </div>
                </div>
              </div>
            ) : (
              <>
                <div>
                  <p className="mb-2.5 text-[10px] font-bold uppercase tracking-[0.18em] text-[#145848]">Shelves</p>
                  <ul className="space-y-1">
                    <li>
                      <button
                        type="button"
                        onClick={() => update('category', null)}
                        className={`flex w-full items-center justify-between rounded-xl px-3 py-2 text-left text-[12.5px] transition-all ${
                          !category
                            ? 'font-semibold text-[#FAF6EE] bg-gradient-to-r from-[#172321] to-[#1E473D] shadow-xs'
                            : 'text-ink/80 hover:bg-[#FAF5EC] hover:text-[#172321]'
                        }`}
                      >
                        <span>All shelves</span>
                        <span className={`text-[10px] font-mono rounded-full px-1.5 py-0.5 ${!category ? 'bg-white/20 text-white' : 'bg-[#F3ECE2] text-[#5C6663]'}`}>
                          {liveCategories.reduce((total, item) => total + (item.productCount ?? 0), 0)}
                        </span>
                      </button>
                    </li>
                    {liveCategories.map((item) => {
                      const isSelected = category === item.slug;
                      return (
                        <li key={item.id}>
                          <button
                            type="button"
                            onClick={() => update('category', item.slug)}
                            className={`flex w-full items-center justify-between gap-2 rounded-xl px-3 py-2 text-left text-[12.5px] transition-all ${
                              isSelected
                                ? 'font-semibold text-[#FAF6EE] bg-gradient-to-r from-[#172321] to-[#1E473D] shadow-xs'
                                : 'text-ink/80 hover:bg-[#FAF5EC] hover:text-[#172321]'
                            }`}
                          >
                            <span className="truncate">{item.name}</span>
                            <span className={`text-[10px] font-mono rounded-full px-1.5 py-0.5 ${isSelected ? 'bg-white/20 text-white' : 'bg-[#F3ECE2] text-[#5C6663]'}`}>
                              {item.productCount ?? 0}
                            </span>
                          </button>
                        </li>
                      );
                    })}
                  </ul>
                </div>

                {filters?.regions.length ? (
                  <div className="border-t border-[#ECE4D8] pt-5">
                    <p className="mb-2.5 text-[10px] font-bold uppercase tracking-[0.18em] text-[#145848]">Origin &amp; Hub</p>
                    <div className="flex flex-wrap gap-1.5">
                      {filters.regions.map((item) => (
                        <button
                          key={item.region}
                          type="button"
                          onClick={() => update('region', region === item.region ? null : item.region)}
                          className={`rounded-full border px-2.5 py-1 text-[11px] font-medium transition-colors ${
                            region === item.region
                              ? 'border-[#C85A3B] bg-[#C85A3B] text-white shadow-2xs'
                              : 'border-[#E4DACE] bg-[#FAF6EE] text-[#172321] hover:border-[#D98263] hover:bg-[#FFF6F0]'
                          }`}
                        >
                          {item.region}
                        </button>
                      ))}
                    </div>
                  </div>
                ) : null}

                {filters?.sellers.length ? (
                  <div className="border-t border-[#ECE4D8] pt-5">
                    <label htmlFor="desktop-maker-filter" className="mb-2 block text-[10px] font-bold uppercase tracking-[0.18em] text-[#145848]">
                      Maker / Seller
                    </label>
                    <Select id="desktop-maker-filter" name="seller" value={seller ?? ''} onChange={(event) => update('seller', event.target.value || null)} aria-label="Filter by maker">
                      <option value="">All makers</option>
                      {filters.sellers.map((item) => (
                        <option key={item.slug} value={item.slug}>
                          {item.name}
                        </option>
                      ))}
                    </Select>
                  </div>
                ) : null}

                <div className="border-t border-[#ECE4D8] pt-5">
                  <p className="mb-2.5 text-[10px] font-bold uppercase tracking-[0.18em] text-[#145848]">Price (₹)</p>
                  <div className="flex items-center gap-2">
                    <Input
                      id="desktop-min-price"
                      name="minPrice"
                      type="number"
                      min={0}
                      placeholder={filters?.priceRangePaise.min ? String(Math.floor(filters.priceRangePaise.min / 100)) : 'Min'}
                      defaultValue={params.get('minPrice') ? String(Number(params.get('minPrice')) / 100) : ''}
                      onBlur={(event) => {
                        const value = event.target.value.trim();
                        update('minPrice', value ? String(Math.round(Number(value) * 100)) : null);
                      }}
                      aria-label="Minimum price in rupees"
                      className="h-9 px-2 text-xs rounded-lg"
                    />
                    <span className="text-muted">–</span>
                    <Input
                      id="desktop-max-price"
                      name="maxPrice"
                      type="number"
                      min={0}
                      placeholder={filters?.priceRangePaise.max ? String(Math.ceil(filters.priceRangePaise.max / 100)) : 'Max'}
                      defaultValue={params.get('maxPrice') ? String(Number(params.get('maxPrice')) / 100) : ''}
                      onBlur={(event) => {
                        const value = event.target.value.trim();
                        update('maxPrice', value ? String(Math.round(Number(value) * 100)) : null);
                      }}
                      aria-label="Maximum price in rupees"
                      className="h-9 px-2 text-xs rounded-lg"
                    />
                  </div>
                  <label htmlFor="desktop-in-stock" className="mt-4 flex items-center gap-2.5 text-[12.5px] font-medium text-[#172321] cursor-pointer">
                    <input
                      id="desktop-in-stock"
                      name="inStock"
                      type="checkbox"
                      checked={params.get('inStock') === 'true'}
                      onChange={(event) => update('inStock', event.target.checked ? 'true' : null)}
                      className="h-4 w-4 rounded accent-[#173930]"
                    />
                    In stock only
                  </label>
                  {activeCount > 0 ? (
                    <Button variant="ghost" size="sm" className="mt-3 px-0 text-xs font-semibold text-[#C85A3B] hover:text-[#9E3F24]" onClick={clearAll}>
                      Clear all filters ({activeCount})
                    </Button>
                  ) : null}
                </div>
              </>
            )}
          </div>
        </aside>

        <div className="min-w-0">
          {/* Desktop category showcase banner (fixed 196px min-height prevents CLS when category data hydrates) */}
          {category && !q && (activeCategory || products.isLoading) ? (
            <div className="hidden md:block mb-5 min-h-[196px] overflow-hidden rounded-2xl border border-[#E4DACE] bg-gradient-to-br from-[#FAF6EE] via-white to-[#F2E9DB] p-5 sm:p-6 shadow-[0_4px_18px_rgba(23,35,33,0.04)]">
              {activeCategory ? (
                <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-5">
                  <div className="max-w-xl">
                    <div className="flex items-center gap-2 mb-1.5">
                      <span className="inline-flex items-center gap-1 rounded-full bg-[#173930]/10 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-[#173930]">
                        <TagIcon className="h-3 w-3" />
                        Featured Department
                      </span>
                      <span className="text-[11px] font-medium text-muted">
                        {products.data?.total ?? activeCategory.productCount ?? 0} approved listings
                      </span>
                    </div>
                    <h2 className="font-serif text-2xl sm:text-3xl font-medium text-forest tracking-tight">
                      {activeCategory.name}
                    </h2>
                    {activeCategory.description ? (
                      <p className="mt-1.5 text-[13px] leading-relaxed text-ink/75 font-sans">
                        {activeCategory.description}
                      </p>
                    ) : null}

                    <div className="mt-3.5 flex flex-wrap items-center gap-2 text-[11px] text-ink/80">
                      <span className="inline-flex items-center gap-1 rounded-full border border-[#E4DACE] bg-[#FAF6EE] px-2.5 py-0.5 shadow-2xs">
                        <MountainIcon className="h-3 w-3 text-[#145848]" />
                        Reviewed listings
                      </span>
                      <span className="inline-flex items-center gap-1 rounded-full border border-[#E4DACE] bg-[#FAF6EE] px-2.5 py-0.5 shadow-2xs">
                        <CheckCircleIcon className="h-3 w-3 text-[#C85A3B]" />
                        Transparent specs
                      </span>
                      {freeShippingThreshold > 0 ? (
                        <span className="inline-flex items-center gap-1 rounded-full border border-[#E4DACE] bg-[#FAF6EE] px-2.5 py-0.5 shadow-2xs">
                          <TruckIcon className="h-3 w-3 text-[#145848]" />
                          Free shipping over {formatINR(freeShippingThreshold)}
                        </span>
                      ) : null}
                    </div>
                  </div>

                  {activeCategory.imageUrl ? (
                    <div className="hidden sm:block shrink-0">
                      <img
                        src={activeCategory.imageUrl}
                        alt={activeCategory.name}
                        width={112}
                        height={112}
                        decoding="async"
                        className="h-24 w-24 sm:h-28 sm:w-28 rounded-xl object-cover border border-[#E4DACE] shadow-sm"
                      />
                    </div>
                  ) : null}
                </div>
              ) : (
                <div aria-hidden className="flex items-center justify-between gap-5 animate-pulse">
                  <div className="space-y-3 w-2/3">
                    <div className="h-4 w-36 rounded-full bg-[#EBD6B8]/70" />
                    <div className="h-8 w-64 rounded-lg bg-[#EBD6B8]/50" />
                    <div className="h-4 w-full rounded bg-[#EBD6B8]/40" />
                    <div className="h-6 w-72 rounded-full bg-[#EBD6B8]/40" />
                  </div>
                  <div className="h-24 w-24 sm:h-28 sm:w-28 rounded-xl bg-[#EBD6B8]/50 shrink-0" />
                </div>
              )}
            </div>
          ) : null}

          {/* Desktop sort & count bar */}
          <div className="mb-5 hidden lg:flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#E4DACE] bg-white/90 px-4 py-3 shadow-2xs">
            <p className="text-xs font-medium text-[#47534F]">
              {products.data ? (
                <>
                  Showing <strong className="text-[#172321]">{products.data.items.length}</strong> of{' '}
                  <strong className="text-[#172321]">{products.data.total}</strong> listing{products.data.total === 1 ? '' : 's'}
                </>
              ) : (
                'Loading…'
              )}
              {region ? ` in ${region}` : ''}
            </p>
            <div className="flex items-center gap-2.5">
              <label htmlFor="sort" className="text-[11px] font-bold uppercase tracking-wider text-muted">
                Sort
              </label>
              <Select id="sort" name="sort" value={sort} onChange={(event) => update('sort', event.target.value)} className="h-9 min-h-9 w-auto rounded-lg border-[#E4DACE] bg-[#FAF6EE] py-1 text-xs font-medium text-[#172321]">
                {SORTS.map((option) => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </Select>
            </div>
          </div>

          {/* Mobile filter & quick-toggle bar */}
          <div className="sticky top-[102px] z-20 -mx-3 mb-3 flex items-center gap-2 overflow-x-auto no-scrollbar border-y border-[#E4DACE] bg-white/95 px-3 py-2 shadow-2xs backdrop-blur-md md:mx-0 md:rounded-xl md:border md:static lg:hidden">
            <button
              type="button"
              onClick={() => setFiltersOpen(true)}
              className="inline-flex min-h-9 shrink-0 items-center gap-1.5 rounded-full border border-[#E4DACE] bg-[#FAF6EE] px-3 text-xs font-bold text-[#172321] active:scale-95"
              aria-haspopup="dialog"
            >
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="h-3.5 w-3.5 text-[#173930]" aria-hidden>
                <path d="M4 6h16M7 12h10M10 18h4" strokeLinecap="round" />
              </svg>
              <span>Filters</span>
              {activeCount > 0 ? (
                <span className="flex h-4 min-w-4 items-center justify-center rounded-full bg-[#C85A3B] px-1 text-[10px] font-bold text-white">
                  {activeCount}
                </span>
              ) : null}
            </button>

            <Select
              id="sort-mobile"
              name="sortMobile"
              aria-label="Sort products"
              value={sort}
              onChange={(event) => update('sort', event.target.value)}
              className="!h-9 !min-h-9 !w-auto min-w-[125px] max-w-[165px] shrink-0 !rounded-full !border-[#E4DACE] !bg-[#FAF6EE] !py-1 !pl-3 !pr-7 !text-xs font-semibold text-[#172321]"
            >
              {SORTS.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </Select>

            <button
              type="button"
              onClick={() => update('giTagged', params.get('giTagged') === 'true' ? null : 'true')}
              className={`inline-flex min-h-9 shrink-0 items-center gap-1 rounded-full border px-3 text-xs font-semibold transition-colors ${
                params.get('giTagged') === 'true'
                  ? 'border-[#1B5E46] bg-[#1B5E46] text-white'
                  : 'border-[#E4DACE] bg-white text-[#172321]'
              }`}
            >
              <span>✓ GI Tagged</span>
            </button>

            <button
              type="button"
              onClick={() => update('inStock', params.get('inStock') === 'true' ? null : 'true')}
              className={`inline-flex min-h-9 shrink-0 items-center gap-1 rounded-full border px-3 text-xs font-semibold transition-colors ${
                params.get('inStock') === 'true'
                  ? 'border-[#C85A3B] bg-[#C85A3B] text-white'
                  : 'border-[#E4DACE] bg-white text-[#172321]'
              }`}
            >
              <span>In Stock</span>
            </button>
          </div>

          {activeCount > 0 ? (
            <div className="mb-4 flex flex-wrap gap-2">
              {q ? <FilterChip label={`“${q}”`} onClear={() => update('q', null)} /> : null}
              {category ? <FilterChip label={filters?.categories.find((item) => item.slug === category)?.name ?? category} onClear={() => update('category', null)} /> : null}
              {region ? <FilterChip label={region} onClear={() => update('region', null)} /> : null}
              {params.get('giTagged') === 'true' ? <FilterChip label="GI Tagged" onClear={() => update('giTagged', null)} /> : null}
              {seller ? <FilterChip label={filters?.sellers.find((item) => item.slug === seller)?.name ?? seller} onClear={() => update('seller', null)} /> : null}
              {params.get('inStock') ? <FilterChip label="In stock" onClear={() => update('inStock', null)} /> : null}
              {params.get('minPrice') || params.get('maxPrice') ? (
                <FilterChip
                  label={`₹${params.get('minPrice') ? Number(params.get('minPrice')) / 100 : '0'}–${params.get('maxPrice') ? `₹${Number(params.get('maxPrice')) / 100}` : 'Any'}`}
                  onClear={() => {
                    const next = new URLSearchParams(params);
                    next.delete('minPrice');
                    next.delete('maxPrice');
                    next.delete('page');
                    setParams(next, { replace: true });
                  }}
                />
              ) : null}
            </div>
          ) : null}

          {products.isLoading ? (
            <div className="min-h-[760px]">
              <LoadingBlock rows={6} />
            </div>
          ) : products.isError ? (
            <ErrorState onRetry={() => void products.refetch()} />
          ) : products.data && products.data.items.length ? (
            <>
              <h2 className="sr-only">
                {activeCategory ? `${activeCategory.name} products` : q ? `Search results for ${q}` : 'All products catalogue'}
              </h2>
              <ProductGrid products={products.data.items} showAddToCart prioritizeFirstRow />
              <Pagination page={page} totalPages={products.data.totalPages} onChange={(next) => update('page', String(next))} />
            </>
          ) : (
            <EmptyState
              eyebrow="Nothing on this shelf"
              title="No listings match those filters"
              body="Try removing a filter, searching for a different material, or browsing all products. New listings appear after seller and admin review."
              action={
                <Button variant="secondary" onClick={clearAll}>
                  Clear filters
                </Button>
              }
            />
          )}

          <div className="mt-10 border-t border-line pt-6 text-[11px] leading-relaxed text-muted space-y-6">
            {activeCategory?.seoIntroCopy ? (
              <p className="text-xs sm:text-sm leading-relaxed text-ink/80">{activeCategory.seoIntroCopy}</p>
            ) : null}

            {activeGuide ? (
              <section aria-labelledby="category-guide-heading" className="grid gap-6 rounded-xl border border-line bg-surface p-5 sm:p-6">
                <div>
                  <h2 id="category-guide-heading" className="font-serif text-xl sm:text-2xl text-forest">
                    {activeGuide.sectionHeading}
                  </h2>
                  <ul className="mt-3 space-y-2 text-xs sm:text-[13px] leading-relaxed text-ink/80 list-disc pl-5">
                    {activeGuide.highlights.map((point) => (
                      <li key={point}>{point}</li>
                    ))}
                  </ul>
                </div>

                {activeGuide.relatedCategories.length > 0 ? (
                  <div>
                    <h2 className="text-[11px] font-semibold uppercase tracking-[0.16em] text-muted">
                      Explore Related Collections
                    </h2>
                    <div className="mt-2.5 flex flex-wrap gap-2">
                      {activeGuide.relatedCategories.map((rel) => (
                        <Link
                          key={rel.slug}
                          to={`/categories/${rel.slug}`}
                          className="inline-flex min-h-9 items-center rounded-full border border-line bg-paper px-3.5 text-xs font-medium text-forest transition-colors hover:border-forest"
                        >
                          {rel.label} →
                        </Link>
                      ))}
                    </div>
                  </div>
                ) : null}

                {matchingBlogGuides.length > 0 ? (
                  <div>
                    <h2 className="text-[11px] font-semibold uppercase tracking-[0.16em] text-muted">
                      Helpful Buying &amp; Gift Guides
                    </h2>
                    <div className="mt-2.5 grid gap-3 sm:grid-cols-3">
                      {matchingBlogGuides.map((post) => (
                        <Link
                          key={post.id}
                          to={`/blog/${post.slug}`}
                          className="rounded-lg border border-line bg-paper/60 p-3.5 transition-colors hover:border-forest/40"
                        >
                          <p className="text-[10px] font-semibold uppercase tracking-wider text-terra">{post.category}</p>
                          <p className="mt-1 font-serif text-sm font-medium text-forest line-clamp-2">{post.title}</p>
                        </Link>
                      ))}
                    </div>
                  </div>
                ) : null}

                {activeGuide.faqs.length > 0 ? (
                  <div>
                    <h2 className="font-serif text-lg sm:text-xl text-forest">
                      Frequently Asked Questions
                    </h2>
                    <div className="mt-3 space-y-2.5">
                      {activeGuide.faqs.map((faq) => (
                        <details key={faq.question} className="group rounded-lg border border-line bg-paper/50 px-4 py-3">
                          <summary className="cursor-pointer list-none font-medium text-xs sm:text-[13px] text-forest flex items-center justify-between gap-2">
                            <span>{faq.question}</span>
                            <span aria-hidden className="text-muted group-open:rotate-180 transition-transform">▾</span>
                          </summary>
                          <p className="mt-2 text-xs leading-relaxed text-ink/75">{faq.answer}</p>
                        </details>
                      ))}
                    </div>
                  </div>
                ) : null}
              </section>
            ) : null}

            {config?.devMode ? (
              <p className="mb-1">
                Listings marked <Badge tone="terra">Demo data</Badge> are seeded development records, not live commerce.
              </p>
            ) : null}
            <p>
              All products are reviewed before publication. Explore{' '}
              <Link to="/blog" className="underline underline-offset-2 hover:text-forest">buying &amp; care guides</Link> or view{' '}
              <Link to="/credits" className="underline underline-offset-2 hover:text-forest">image credits</Link>.
            </p>
          </div>
        </div>
      </div>

      <Modal
        open={filtersOpen}
        onClose={() => setFiltersOpen(false)}
        title="Filter & sort"
        footer={
          <div className="flex w-full items-center gap-3">
            <Button
              variant="secondary"
              className="flex-1 whitespace-nowrap"
              onClick={() => {
                clearAll();
                setFiltersOpen(false);
              }}
            >
              Reset
            </Button>
            <Button className="flex-1 whitespace-nowrap !rounded-xl !bg-[#173930] !border-[#173930] !text-[#FAF6EE]" onClick={() => setFiltersOpen(false)}>
              Show {products.data?.total ?? ''} results
            </Button>
          </div>
        }
      >
        <div className="space-y-6">
          <div>
            <p className="mb-2 text-[10px] font-semibold uppercase tracking-[0.16em] text-muted">Category</p>
            <div className="grid gap-1.5">
              <button
                type="button"
                onClick={() => update('category', null)}
                className={`flex min-h-11 items-center justify-between rounded-xl border px-3 text-left text-[13px] ${
                  !category ? 'border-[#172321] bg-gradient-to-r from-[#172321] to-[#1E473D] text-[#FAF6EE]' : 'border-[#E4DACE] bg-white text-[#172321]'
                }`}
              >
                <span>All shelves</span>
                <span className="text-[11px]">{liveCategories.reduce((total, item) => total + (item.productCount ?? 0), 0)}</span>
              </button>
              {liveCategories.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => update('category', category === item.slug ? null : item.slug)}
                  className={`flex min-h-11 items-center justify-between rounded-xl border px-3 text-left text-[13px] ${
                    category === item.slug ? 'border-[#172321] bg-gradient-to-r from-[#172321] to-[#1E473D] text-[#FAF6EE]' : 'border-[#E4DACE] bg-white text-[#172321]'
                  }`}
                >
                  <span className="truncate">{item.name}</span>
                  <span className="ml-2 text-[11px]">{item.productCount ?? 0}</span>
                </button>
              ))}
            </div>
          </div>

          {filters?.regions.length ? (
            <div>
              <p className="mb-2 text-[10px] font-semibold uppercase tracking-[0.16em] text-muted">Region</p>
              <div className="flex flex-wrap gap-2">
                {filters.regions.map((item) => (
                  <button
                    key={item.region}
                    type="button"
                    onClick={() => update('region', region === item.region ? null : item.region)}
                    className={`min-h-10 rounded-full border px-3 text-[12px] font-medium ${
                      region === item.region ? 'border-[#C85A3B] bg-[#C85A3B] text-white' : 'border-[#E4DACE] bg-[#FAF6EE] text-[#172321]'
                    }`}
                  >
                    {item.region}
                  </button>
                ))}
              </div>
            </div>
          ) : null}

          {filters?.sellers.length ? (
            <div>
              <label htmlFor="mobile-maker" className="mb-2 block text-[10px] font-semibold uppercase tracking-[0.16em] text-muted">
                Maker
              </label>
              <Select id="mobile-maker" name="mobileMaker" value={seller ?? ''} onChange={(event) => update('seller', event.target.value || null)}>
                <option value="">All makers</option>
                {filters.sellers.map((item) => (
                  <option key={item.slug} value={item.slug}>
                    {item.name}
                  </option>
                ))}
              </Select>
            </div>
          ) : null}

          <div>
            <p className="mb-2 text-[10px] font-semibold uppercase tracking-[0.16em] text-muted">Price (₹)</p>
            <div className="mb-3 flex flex-wrap gap-1.5">
              {[
                { label: 'Under ₹500', min: '', max: '50000' },
                { label: '₹500 – ₹1,500', min: '50000', max: '150000' },
                { label: '₹1,500 – ₹3,500', min: '150000', max: '350000' },
                { label: 'Above ₹3,500', min: '350000', max: '' },
              ].map((preset) => {
                const activePreset =
                  (params.get('minPrice') ?? '') === preset.min && (params.get('maxPrice') ?? '') === preset.max;
                return (
                  <button
                    key={preset.label}
                    type="button"
                    onClick={() => {
                      const next = new URLSearchParams(params);
                      if (activePreset) {
                        next.delete('minPrice');
                        next.delete('maxPrice');
                      } else {
                        if (preset.min) next.set('minPrice', preset.min);
                        else next.delete('minPrice');
                        if (preset.max) next.set('maxPrice', preset.max);
                        else next.delete('maxPrice');
                      }
                      next.delete('page');
                      setParams(next, { replace: true });
                    }}
                    className={`rounded-full border px-3 py-1.5 text-xs font-semibold transition-colors ${
                      activePreset ? 'border-[#C85A3B] bg-[#C85A3B] text-white' : 'border-[#E4DACE] bg-white text-[#172321]'
                    }`}
                  >
                    {preset.label}
                  </button>
                );
              })}
            </div>
            <div className="flex items-center gap-2">
              <Input
                id="mobile-min-price"
                name="mobileMinPrice"
                type="number"
                min={0}
                inputMode="numeric"
                placeholder={filters?.priceRangePaise.min ? String(Math.floor(filters.priceRangePaise.min / 100)) : 'Min'}
                defaultValue={params.get('minPrice') ? String(Number(params.get('minPrice')) / 100) : ''}
                onBlur={(event) => {
                  const value = event.target.value.trim();
                  update('minPrice', value ? String(Math.round(Number(value) * 100)) : null);
                }}
                aria-label="Minimum price in rupees"
              />
              <span className="text-muted">–</span>
              <Input
                id="mobile-max-price"
                name="mobileMaxPrice"
                type="number"
                min={0}
                inputMode="numeric"
                placeholder={filters?.priceRangePaise.max ? String(Math.ceil(filters.priceRangePaise.max / 100)) : 'Max'}
                defaultValue={params.get('maxPrice') ? String(Number(params.get('maxPrice')) / 100) : ''}
                onBlur={(event) => {
                  const value = event.target.value.trim();
                  update('maxPrice', value ? String(Math.round(Number(value) * 100)) : null);
                }}
                aria-label="Maximum price in rupees"
              />
            </div>
          </div>

          <label htmlFor="mobile-in-stock" className="flex min-h-11 items-center gap-3 text-[13px] text-ink cursor-pointer">
            <input
              id="mobile-in-stock"
              name="mobileInStock"
              type="checkbox"
              checked={params.get('inStock') === 'true'}
              onChange={(event) => update('inStock', event.target.checked ? 'true' : null)}
              className="h-4 w-4 accent-forest"
            />
            In stock only
          </label>

          <div>
            <label htmlFor="mobile-sort" className="mb-2 block text-[10px] font-semibold uppercase tracking-[0.16em] text-muted">
              Sort by
            </label>
            <Select id="mobile-sort" name="mobileSort" value={sort} onChange={(event) => update('sort', event.target.value)}>
              {SORTS.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </Select>
          </div>
        </div>
      </Modal>
    </div>
  );
}

function FilterChip({ label, onClear }: { label: string; onClear: () => void }) {
  return (
    <button
      type="button"
      onClick={onClear}
      className="inline-flex items-center gap-1.5 rounded-full border border-[#D98263]/45 bg-[#FDF3EE] px-3 py-1 text-[11px] font-semibold text-[#9A3F23] transition-colors hover:bg-[#FCE6DC]"
    >
      {label}
      <span aria-hidden>✕</span>
      <span className="sr-only">Remove filter</span>
    </button>
  );
}

function TagIcon({ className = 'w-4 h-4' }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden>
      <path d="M12 2H2v10l9.29 9.29c.94.94 2.48.94 3.42 0l6.58-6.58c.94-.94.94-2.48 0-3.42L12 2Z" />
      <path d="M7 7h.01" />
    </svg>
  );
}

function MountainIcon({ className = 'w-4 h-4' }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden>
      <path d="m8 3 4 8 5-5 5 15H2L8 3z" />
    </svg>
  );
}

function CheckCircleIcon({ className = 'w-4 h-4' }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden>
      <circle cx="12" cy="12" r="10" />
      <path d="m9 12 2 2 4-4" />
    </svg>
  );
}

function TruckIcon({ className = 'w-4 h-4' }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden>
      <path d="M14 18V6a2 2 0 0 0-2-2H4a2 2 0 0 0-2 2v11a1 1 0 0 0 1 1h2" />
      <path d="M15 18H9" />
      <path d="M19 18h2a1 1 0 0 0 1-1v-3.65a1 1 0 0 0-.22-.62l-3.48-4.35A1 1 0 0 0 17.52 8H14v10Z" />
      <circle cx="17" cy="18.5" r="2.5" />
      <circle cx="7" cy="18.5" r="2.5" />
    </svg>
  );
}
