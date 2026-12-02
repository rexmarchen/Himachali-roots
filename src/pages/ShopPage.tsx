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
  PageHeader,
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
    <div className="mx-auto max-w-[88rem] px-3 sm:px-6 lg:px-8 xl:px-10 py-4 sm:py-8 lg:py-12">
      <div className="hidden sm:block">
        <Breadcrumbs
          items={
            activeCategory
              ? [{ label: 'Home', to: '/' }, { label: 'Shop', to: '/shop' }, { label: activeCategory.name }]
              : [{ label: 'Home', to: '/' }, { label: 'Shop' }]
          }
        />
      </div>
      <div className="md:hidden mb-3 rounded-2xl bg-gradient-to-r from-[#0F4C3A] via-[#14634E] to-[#1D7A60] p-4 text-white shadow-sm">
        <div className="flex items-center justify-between gap-2">
          <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-amber-200">
            {q ? `Search: “${q}”` : activeCategory ? 'Category Shelf' : 'Dear Hills Catalogue'}
          </p>
          {products.data ? (
            <span className="rounded-full bg-white/15 px-2.5 py-0.5 text-[10.5px] font-semibold text-white tabular-nums">
              {products.data.total} item{products.data.total === 1 ? '' : 's'}
            </span>
          ) : null}
        </div>
        <p className="mt-1 font-serif text-2xl font-medium leading-tight text-white" aria-hidden="true">
          {q ? 'Search results' : activeCategory ? activeCategory.name : 'All Products'}
        </p>
        <p className="mt-1 text-xs leading-relaxed text-emerald-50/90 line-clamp-2">
          {activeCategory?.description || 'Reviewed sellers and curated seasonal goods across Himachal Pradesh & India.'}
        </p>
      </div>
      <PageHeader
        className="hidden md:flex pb-4 sm:pb-8 pt-1 sm:pt-0 md:min-h-[156px]"
        eyebrow={q ? `Search results for “${q}”` : activeCategory ? 'Category Collection' : 'The Catalogue'}
        title={q ? 'Search the shelves' : activeCategory ? activeCategory.name : 'All Products'}
        lede={
          activeCategory?.description ||
          'Reviewed listings with transparent materials, regional origin disclosures, and calculated delivery rates before checkout.'
        }
      />

      {/* Category quick filters: mobile & tablet only (desktop already shows sidebar + nav) */}
      {liveCategories.length ? (
        <div className="relative -mx-3 overflow-x-clip lg:hidden sm:mx-0">
          <div className="no-scrollbar overflow-x-auto px-3 pr-8 pb-1 sm:px-0">
            <div className="flex min-w-max items-center gap-2 py-1">
              <button
                type="button"
                onClick={() => update('category', null)}
                className={`inline-flex min-h-10 items-center gap-1.5 rounded-full border px-3.5 text-xs font-semibold transition-all ${
                  !category
                    ? 'border-[#0F766E] bg-[#0F766E] text-white shadow-xs'
                    : 'border-slate-200 bg-white text-slate-700 hover:border-forest/40'
                }`}
              >
                <span>All</span>
                <span className={`rounded-full px-1.5 py-0.5 font-mono text-[10px] ${!category ? 'bg-white/20 text-white' : 'bg-slate-100 text-slate-600'}`}>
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
                        ? 'border-[#0F766E] bg-[#0F766E] font-semibold text-white shadow-xs'
                        : 'border-slate-200 bg-white text-slate-700 hover:border-forest/40'
                    }`}
                  >
                    <span>{item.name}</span>
                    <span className={`rounded-full px-1.5 py-0.5 font-mono text-[10px] ${isSelected ? 'bg-white/20 text-white' : 'bg-slate-100 text-slate-600'}`}>
                      {item.productCount ?? 0}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
          <div className="pointer-events-none absolute inset-y-0 right-0 w-8 bg-gradient-to-l from-[#F4F6F8] to-transparent" aria-hidden />
        </div>
      ) : null}

      <div className="mt-5 lg:mt-8 grid gap-10 lg:grid-cols-[230px_1fr]">
        <aside className="hidden lg:block">
          <div className="sticky top-32 space-y-7">
            <div>
              <p className="mb-2 text-[10px] font-semibold uppercase tracking-[0.16em] text-muted">Categories</p>
              <ul className="space-y-1">
                <li>
                  <button
                    type="button"
                    onClick={() => update('category', null)}
                    className={`flex w-full items-center justify-between rounded-md px-2.5 py-1.5 text-left text-[12.5px] transition-colors ${
                      !category
                        ? 'font-semibold text-forest bg-forest/[0.08] border border-forest/20'
                        : 'text-ink/70 hover:bg-paper hover:text-forest'
                    }`}
                  >
                    <span>All shelves</span>
                    <span className="text-[10px] font-mono text-muted">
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
                        className={`flex w-full items-center justify-between gap-2 rounded-md px-2.5 py-1.5 text-left text-[12.5px] transition-colors ${
                          isSelected
                            ? 'font-semibold text-forest bg-forest/[0.08] border border-forest/20'
                            : 'text-ink/70 hover:bg-paper hover:text-forest'
                        }`}
                      >
                        <span className="truncate">{item.name}</span>
                        <span className={`text-[10px] font-mono px-1.5 py-0.2 rounded ${isSelected ? 'bg-forest/15 text-forest font-semibold' : 'text-muted'}`}>
                          {item.productCount ?? 0}
                        </span>
                      </button>
                    </li>
                  );
                })}
              </ul>
            </div>

            {filters?.regions.length ? (
              <div className="border-t border-line pt-5">
                <p className="mb-2 text-[10px] font-semibold uppercase tracking-[0.16em] text-muted">Region</p>
                <div className="flex flex-wrap gap-1.5">
                  {filters.regions.map((item) => (
                    <button
                      key={item.region}
                      type="button"
                      onClick={() => update('region', region === item.region ? null : item.region)}
                      className={`border px-2 py-1 text-[11px] ${
                        region === item.region ? 'border-forest bg-forest text-paper' : 'border-line bg-surface text-ink hover:border-forest/40'
                      }`}
                    >
                      {item.region}
                    </button>
                  ))}
                </div>
              </div>
            ) : null}

            {filters?.sellers.length ? (
              <div className="border-t border-line pt-5">
                <label htmlFor="desktop-maker-filter" className="mb-2 block text-[10px] font-semibold uppercase tracking-[0.16em] text-muted">
                  Maker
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

            <div className="border-t border-line pt-5">
              <p className="mb-2 text-[10px] font-semibold uppercase tracking-[0.16em] text-muted">Price (₹)</p>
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
                  className="h-9 px-2 text-xs"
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
                  className="h-9 px-2 text-xs"
                />
              </div>
              <label htmlFor="desktop-in-stock" className="mt-4 flex items-center gap-2 text-[12.5px] text-ink/80 cursor-pointer">
                <input
                  id="desktop-in-stock"
                  name="inStock"
                  type="checkbox"
                  checked={params.get('inStock') === 'true'}
                  onChange={(event) => update('inStock', event.target.checked ? 'true' : null)}
                  className="accent-forest"
                />
                In stock only
              </label>
              {activeCount > 0 ? (
                <Button variant="ghost" size="sm" className="mt-4 px-0 text-xs" onClick={clearAll}>
                  Clear filters ({activeCount})
                </Button>
              ) : null}
            </div>
          </div>
        </aside>

        <div className="min-w-0">
          {/* Editorial Category Showcase Banner */}
          {/* Desktop category showcase banner (kept for md+, hidden on mobile to keep catalogue fast) */}
          {activeCategory && !q ? (
            <div className="hidden md:block mb-6 overflow-hidden rounded-xl border border-line bg-gradient-to-br from-[#FAF6F0] via-surface to-[#F3EDE2] p-5 sm:p-6 shadow-xs">
              <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-5">
                <div className="max-w-xl">
                  <div className="flex items-center gap-2 mb-1.5">
                    <span className="inline-flex items-center gap-1 rounded bg-forest/10 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-forest">
                      <TagIcon className="h-3 w-3" />
                      Featured Department
                    </span>
                    <span className="text-[11px] text-muted">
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

                  <div className="mt-3.5 flex flex-wrap items-center gap-2 text-[11px] text-ink/75">
                    <span className="inline-flex items-center gap-1 rounded-sm border border-line/70 bg-paper px-2 py-0.5 shadow-2xs">
                      <MountainIcon className="h-3 w-3 text-forest" />
                      Approved listings only
                    </span>
                    <span className="inline-flex items-center gap-1 rounded-sm border border-line/70 bg-paper px-2 py-0.5 shadow-2xs">
                      <CheckCircleIcon className="h-3 w-3 text-terra" />
                      Seller reviewed
                    </span>
                    {freeShippingThreshold > 0 ? (
                      <span className="inline-flex items-center gap-1 rounded-sm border border-line/70 bg-paper px-2 py-0.5 shadow-2xs">
                        <TruckIcon className="h-3 w-3 text-forest" />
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
                      className="h-24 w-24 sm:h-28 sm:w-28 rounded-lg object-cover border border-line shadow-sm"
                    />
                  </div>
                ) : null}
              </div>
            </div>
          ) : null}

          {/* Desktop sort & count bar */}
          <div className="mb-6 hidden lg:flex flex-wrap items-center justify-between gap-3 border-b border-line pb-4">
            <p className="text-xs text-muted">
              {products.data ? `${products.data.total} listing${products.data.total === 1 ? '' : 's'}` : 'Loading…'}
              {region ? ` in ${region}` : ''}
            </p>
            <div className="flex items-center gap-2.5">
              <label htmlFor="sort" className="text-[11px] font-medium uppercase tracking-wider text-muted">
                Sort
              </label>
              <Select id="sort" name="sort" value={sort} onChange={(event) => update('sort', event.target.value)} className="h-9 min-h-9 w-auto py-1 text-xs">
                {SORTS.map((option) => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </Select>
            </div>
          </div>

          {/* Mobile Flipkart-style filter & quick-toggle bar */}
          <div className="sticky top-[102px] z-20 -mx-3 mb-3 flex items-center gap-2 overflow-x-auto no-scrollbar border-y border-slate-200 bg-white/95 px-3 py-2 shadow-2xs backdrop-blur-md md:mx-0 md:rounded-xl md:border md:static lg:hidden">
            <button
              type="button"
              onClick={() => setFiltersOpen(true)}
              className="inline-flex min-h-9 shrink-0 items-center gap-1.5 rounded-full border border-slate-300 bg-slate-50 px-3 text-xs font-bold text-slate-800 active:scale-95"
              aria-haspopup="dialog"
            >
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="h-3.5 w-3.5 text-[#0F766E]" aria-hidden>
                <path d="M4 6h16M7 12h10M10 18h4" strokeLinecap="round" />
              </svg>
              <span>Filters</span>
              {activeCount > 0 ? (
                <span className="flex h-4 min-w-4 items-center justify-center rounded-full bg-[#F97316] px-1 text-[10px] font-bold text-white">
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
              className="!h-9 !min-h-9 !w-auto min-w-[125px] max-w-[165px] shrink-0 !rounded-full !border-slate-300 !bg-slate-50 !py-1 !pl-3 !pr-7 !text-xs font-semibold text-slate-800"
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
                  ? 'border-emerald-600 bg-emerald-600 text-white'
                  : 'border-slate-200 bg-white text-slate-700'
              }`}
            >
              <span>✓ GI Tagged</span>
            </button>

            <button
              type="button"
              onClick={() => update('inStock', params.get('inStock') === 'true' ? null : 'true')}
              className={`inline-flex min-h-9 shrink-0 items-center gap-1 rounded-full border px-3 text-xs font-semibold transition-colors ${
                params.get('inStock') === 'true'
                  ? 'border-amber-500 bg-amber-500 text-slate-950'
                  : 'border-slate-200 bg-white text-slate-700'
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
              <ProductGrid products={products.data.items} showAddToCart />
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
            <Button className="flex-1 whitespace-nowrap !bg-[#0F766E] !border-[#0F766E]" onClick={() => setFiltersOpen(false)}>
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
                className={`flex min-h-11 items-center justify-between rounded-md border px-3 text-left text-[13px] ${
                  !category ? 'border-forest bg-forest text-paper' : 'border-line bg-surface text-ink'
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
                  className={`flex min-h-11 items-center justify-between rounded-md border px-3 text-left text-[13px] ${
                    category === item.slug ? 'border-forest bg-forest text-paper' : 'border-line bg-surface text-ink'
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
                    className={`min-h-10 rounded-md border px-3 text-[12px] ${
                      region === item.region ? 'border-forest bg-forest text-paper' : 'border-line bg-surface text-ink'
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
                      activePreset ? 'border-[#0F766E] bg-[#0F766E] text-white' : 'border-slate-200 bg-white text-slate-700'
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
      className="inline-flex items-center gap-1.5 border border-forest/25 bg-forest/[0.04] px-2 py-1 text-[11px] text-forest hover:bg-forest/[0.08]"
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
