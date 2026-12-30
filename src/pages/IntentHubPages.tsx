import { useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import {
  BULK_ORDERS_META,
  GIFTS_INDEX_META,
  OFFERS_HUB_META,
  type HubFaq,
  type IntentHub,
  type IntentHubKind,
} from '@shared/intentHubs';
import type { ProductSummary } from '@shared/types';
import { formatINR } from '@shared/types';
import { api } from '@/lib/api';
import { useToast } from '@/lib/toast';
import { usePageMeta } from '@/lib/usePageMeta';
import { ProductGrid } from '@/components/ProductCard';
import { Breadcrumbs, ErrorState, LoadingBlock } from '@/components/ui';

interface HubOverviewItem {
  kind: IntentHubKind;
  slug: string;
  path: string;
  groupLabel: string;
  eyebrow: string;
  label: string;
  h1: string;
  heroImage: string;
  heroAlt: string;
  productCount: number;
  minPricePaise: number | null;
  cityMeta: IntentHub['cityMeta'] | null;
}

interface HubDetailResponse {
  hub: IntentHub;
  products: ProductSummary[];
  total: number;
  minPricePaise: number | null;
  maxPricePaise: number | null;
  relatedHubs: Array<{ path: string; label: string; groupLabel: string; heroImage: string }>;
  relatedPosts: Array<{ slug: string; title: string; summary: string; coverImage: string; readTime: string }>;
}

interface OffersSummaryResponse {
  coupons: Array<{
    code: string;
    description: string | null;
    type: 'percent' | 'fixed';
    value: number;
    minOrderPaise: number;
    maxDiscountPaise: number | null;
    endsAt: string | null;
  }>;
  shipping: { flatRatePaise: number; freeThresholdPaise: number };
  cod: { enabled: boolean; minOrderPaise: number; feePaise: number; strictOverMin: boolean };
  products: ProductSummary[];
}

function FaqBlock({ faqs, heading = 'Frequently asked questions' }: { faqs: HubFaq[]; heading?: string }) {
  if (!faqs.length) return null;
  return (
    <section className="mt-10 rounded-2xl border border-[#E3D9C9] bg-white p-5 sm:p-8 shadow-2xs">
      <h2 className="font-serif text-2xl text-forest">{heading}</h2>
      <div className="mt-4 divide-y divide-[#EDE4D7]">
        {faqs.map((faq, idx) => (
          <details key={faq.question} open={idx === 0} className="group py-3.5 first:pt-0 last:pb-0">
            <summary className="flex cursor-pointer list-none items-center justify-between gap-3 text-sm font-semibold text-forest">
              <span>{faq.question}</span>
              <span className="shrink-0 text-base text-[#0F766E] transition-transform group-open:rotate-45">+</span>
            </summary>
            <p className="mt-2 text-sm leading-relaxed text-muted">{faq.answer}</p>
          </details>
        ))}
      </div>
    </section>
  );
}

function TrustCouponStrip() {
  return (
    <div className="mt-5 flex flex-wrap items-center gap-x-4 gap-y-2 rounded-xl border border-emerald-200/80 bg-emerald-50/70 px-4 py-2.5 text-xs font-medium text-emerald-950">
      <span>✓ COD over ₹249 (+₹9 fee)</span>
      <span>✓ WELCOME10: 10% off ₹299+</span>
      <span>✓ VALENTINE15: 15% off ₹599+</span>
      <span>✓ Free shipping ₹699+</span>
      <span>✓ Guest checkout</span>
      <Link to="/offers" className="ml-auto font-semibold text-[#0F766E] underline underline-offset-2">
        All offers →
      </Link>
    </div>
  );
}

export function GiftsIndexPage() {
  const overview = useQuery({
    queryKey: ['hubs-overview'],
    queryFn: () => api<{ hubs: HubOverviewItem[] }>('/hubs/overview'),
    staleTime: 60_000,
  });

  const hubs = overview.data?.hubs ?? [];
  const budgetHubs = hubs.filter((h) => h.kind === 'gifts' && h.slug.startsWith('under-'));
  const occasionHubs = hubs.filter((h) => h.kind === 'gifts' && !h.slug.startsWith('under-'));
  const recipientHubs = hubs.filter((h) => h.kind === 'gifts-for');
  const collectionHubs = hubs.filter((h) => h.kind === 'collections');
  const cityHubs = hubs.filter((h) => h.kind === 'cities');

  usePageMeta({
    title: GIFTS_INDEX_META.title,
    description: GIFTS_INDEX_META.description,
    canonicalPath: '/gifts',
    image: '/images/handmade/handmade-pink-rose-pearl-net-bouquet-1.jpg',
    jsonLd: {
      '@context': 'https://schema.org',
      '@graph': [
        {
          '@type': 'CollectionPage',
          name: GIFTS_INDEX_META.h1,
          url: 'https://www.dearhills.in/gifts',
          description: GIFTS_INDEX_META.description,
        },
        {
          '@type': 'FAQPage',
          mainEntity: GIFTS_INDEX_META.faqs.map((f) => ({
            '@type': 'Question',
            name: f.question,
            acceptedAnswer: { '@type': 'Answer', text: f.answer },
          })),
        },
        {
          '@type': 'BreadcrumbList',
          itemListElement: [
            { '@type': 'ListItem', position: 1, name: 'Home', item: 'https://www.dearhills.in' },
            { '@type': 'ListItem', position: 2, name: 'Gifts', item: 'https://www.dearhills.in/gifts' },
          ],
        },
      ],
    },
  });

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8 lg:py-12">
      <Breadcrumbs items={[{ label: 'Home', to: '/' }, { label: 'Gifts' }]} />

      <header className="mt-5 rounded-2xl border border-[#E3D9C9] bg-[#FFF9F0] p-6 sm:p-10">
        <p className="text-[11px] font-bold uppercase tracking-[0.2em] text-[#C76B46]">Dear Hills Gift Guide</p>
        <h1 className="mt-2 max-w-3xl font-serif text-3xl leading-tight text-forest sm:text-5xl">
          {GIFTS_INDEX_META.h1}
        </h1>
        <p className="mt-3 max-w-2xl text-sm leading-relaxed text-muted sm:text-base">{GIFTS_INDEX_META.intro}</p>
        <TrustCouponStrip />
      </header>

      {overview.isLoading ? (
        <div className="mt-8"><LoadingBlock rows={4} label="Loading gift hubs" /></div>
      ) : overview.isError ? (
        <div className="mt-8"><ErrorState onRetry={() => void overview.refetch()} /></div>
      ) : (
        <div className="mt-10 space-y-12">
          <section>
            <h2 className="font-serif text-2xl text-forest">Shop by Budget</h2>
            <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4 sm:gap-5">
              {budgetHubs.map((h) => (
                <Link
                  key={h.path}
                  to={h.path}
                  className="group overflow-hidden rounded-xl border border-[#E3D9C9] bg-white transition hover:-translate-y-0.5 hover:border-forest/40 hover:shadow-md"
                >
                  <div className="aspect-[4/3] overflow-hidden bg-paper">
                    <img src={h.heroImage} alt={h.heroAlt} loading="lazy" className="h-full w-full object-cover transition duration-300 group-hover:scale-105" />
                  </div>
                  <div className="p-3.5">
                    <p className="font-serif text-xl text-forest">{h.label}</p>
                    <p className="mt-0.5 text-xs text-muted">{h.productCount} live picks</p>
                  </div>
                </Link>
              ))}
            </div>
          </section>

          <section>
            <h2 className="font-serif text-2xl text-forest">Shop by Occasion</h2>
            <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6 sm:gap-4">
              {occasionHubs.map((h) => (
                <Link
                  key={h.path}
                  to={h.path}
                  className="group overflow-hidden rounded-xl border border-[#E3D9C9] bg-white transition hover:-translate-y-0.5 hover:border-forest/40 hover:shadow-md"
                >
                  <div className="aspect-square overflow-hidden bg-paper">
                    <img src={h.heroImage} alt={h.heroAlt} loading="lazy" className="h-full w-full object-cover transition duration-300 group-hover:scale-105" />
                  </div>
                  <div className="p-3">
                    <p className="text-sm font-semibold text-forest">{h.label}</p>
                    <p className="mt-0.5 text-[11px] text-muted">{h.productCount} items</p>
                  </div>
                </Link>
              ))}
            </div>
          </section>

          <section>
            <h2 className="font-serif text-2xl text-forest">Shop by Recipient</h2>
            <div className="mt-4 flex flex-wrap gap-2.5">
              {recipientHubs.map((h) => (
                <Link
                  key={h.path}
                  to={h.path}
                  className="inline-flex items-center gap-2 rounded-full border border-[#D8CBB7] bg-white px-4 py-2 text-sm font-medium text-forest transition hover:border-forest hover:bg-forest hover:text-paper"
                >
                  <span>{h.label}</span>
                  <span className="text-xs opacity-65">({h.productCount})</span>
                </Link>
              ))}
            </div>
          </section>

          <section>
            <h2 className="font-serif text-2xl text-forest">Curated Handmade &amp; Winter Collections</h2>
            <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4 sm:gap-5">
              {collectionHubs.map((h) => (
                <Link
                  key={h.path}
                  to={h.path}
                  className="group overflow-hidden rounded-xl border border-[#E3D9C9] bg-white transition hover:-translate-y-0.5 hover:border-forest/40 hover:shadow-md"
                >
                  <div className="aspect-[4/3] overflow-hidden bg-paper">
                    <img src={h.heroImage} alt={h.heroAlt} loading="lazy" className="h-full w-full object-cover transition duration-300 group-hover:scale-105" />
                  </div>
                  <div className="p-3.5">
                    <p className="text-sm font-semibold text-forest">{h.label}</p>
                    <p className="mt-0.5 text-xs text-muted">
                      {h.productCount} items{h.minPricePaise ? ` · from ${formatINR(h.minPricePaise)}` : ''}
                    </p>
                  </div>
                </Link>
              ))}
            </div>
          </section>

          <section className="grid gap-4 sm:grid-cols-2">
            <Link to="/offers" className="rounded-2xl border border-emerald-200 bg-emerald-50 p-6 transition hover:border-emerald-400">
              <p className="text-[10.5px] font-bold uppercase tracking-[0.18em] text-[#0F766E]">Active Discounts</p>
              <h3 className="mt-1 font-serif text-2xl text-forest">Coupons &amp; COD Savings</h3>
              <p className="mt-1.5 text-sm text-emerald-950/80">
                WELCOME10 (10% off ₹299+), VALENTINE15 (15% off ₹599+), HIMALAYA250 (₹250 off ₹1,199+).
              </p>
            </Link>
            <Link to="/bulk-orders" className="rounded-2xl border border-[#EBD6B8] bg-[#FFF4EE] p-6 transition hover:border-[#C76B46]">
              <p className="text-[10.5px] font-bold uppercase tracking-[0.18em] text-[#C76B46]">10+ Pieces / Events</p>
              <h3 className="mt-1 font-serif text-2xl text-forest">Wedding &amp; Bulk Return Gifts</h3>
              <p className="mt-1.5 text-sm text-[#6B3A26]">
                Get real photos, verified stock &amp; custom quotes directly from Jaisinghpur, Kangra (176095).
              </p>
            </Link>
          </section>

          {cityHubs.length > 0 ? (
            <section>
              <h2 className="font-serif text-xl text-forest">Popular City Delivery Guides</h2>
              <div className="mt-3 flex flex-wrap gap-2">
                {cityHubs.map((h) => (
                  <Link
                    key={h.path}
                    to={h.path}
                    className="rounded-lg border border-[#E3D9C9] bg-white px-3.5 py-2 text-xs font-medium text-forest hover:border-forest"
                  >
                    {h.label} · {h.cityMeta?.transitDays ?? '3–7 days'}
                  </Link>
                ))}
              </div>
            </section>
          ) : null}
        </div>
      )}

      <FaqBlock faqs={GIFTS_INDEX_META.faqs} />
    </div>
  );
}

export function IntentHubDetailPage({ kind }: { kind: IntentHubKind }) {
  const { slug = '', city = '' } = useParams();
  const activeSlug = kind === 'cities' ? city : slug;
  const [sort, setSort] = useState<'popular' | 'price_asc' | 'price_desc' | 'newest'>('popular');
  const [maxPrice, setMaxPrice] = useState<number>(0);

  const hubQuery = useQuery({
    queryKey: ['intent-hub', kind, activeSlug, sort, maxPrice],
    queryFn: () =>
      api<HubDetailResponse>(
        `/hubs/${encodeURIComponent(kind)}/${encodeURIComponent(activeSlug)}?sort=${sort}${maxPrice > 0 ? `&maxPrice=${maxPrice}` : ''}`,
      ),
    staleTime: 60_000,
    retry: false,
  });

  const data = hubQuery.data;
  const hub = data?.hub;
  const canonicalPath = hub?.path ?? (kind === 'cities' ? `/himachali-gifts/${activeSlug}` : `/${kind === 'gifts-for' ? 'gifts/for' : kind}/${activeSlug}`);
  const parentCrumb =
    kind === 'gifts' || kind === 'gifts-for'
      ? { label: 'Gifts', to: '/gifts' }
      : kind === 'collections'
        ? { label: 'Shop', to: '/shop' }
        : { label: 'Himalayan Products', to: '/himalayan-handmade-products' };

  usePageMeta({
    enabled: Boolean(hub),
    title: hub?.seoTitle ?? 'Gifts · Dear Hills',
    description: hub?.metaDescription ?? 'Curated handmade & Himalayan gifts on Dear Hills.',
    canonicalPath,
    image: hub?.heroImage ?? null,
    noindex: Boolean(data && data.total < 3 && maxPrice === 0),
    jsonLd: hub && data
      ? {
          '@context': 'https://schema.org',
          '@graph': [
            {
              '@type': 'CollectionPage',
              name: hub.h1,
              url: `https://www.dearhills.in${hub.path}`,
              description: hub.metaDescription,
            },
            {
              '@type': 'ItemList',
              name: hub.h1,
              numberOfItems: Math.min(12, data.products.length),
              itemListElement: data.products.slice(0, 12).map((p, idx) => ({
                '@type': 'ListItem',
                position: idx + 1,
                name: p.name,
                url: `https://www.dearhills.in/shop/${p.slug}`,
              })),
            },
            {
              '@type': 'FAQPage',
              mainEntity: hub.faqs.map((f) => ({
                '@type': 'Question',
                name: f.question,
                acceptedAnswer: { '@type': 'Answer', text: f.answer },
              })),
            },
            {
              '@type': 'BreadcrumbList',
              itemListElement: [
                { '@type': 'ListItem', position: 1, name: 'Home', item: 'https://www.dearhills.in' },
                { '@type': 'ListItem', position: 2, name: parentCrumb.label, item: `https://www.dearhills.in${parentCrumb.to}` },
                { '@type': 'ListItem', position: 3, name: hub.label, item: `https://www.dearhills.in${hub.path}` },
              ],
            },
          ],
        }
      : undefined,
  });

  if (hubQuery.isLoading) {
    return (
      <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
        <LoadingBlock rows={6} label="Loading curated gifts" />
      </div>
    );
  }

  if (hubQuery.isError || !hub || !data) {
    return (
      <div className="mx-auto max-w-4xl px-4 py-14">
        <ErrorState
          title="Collection not found"
          body="This gift page does not exist or could not be loaded right now."
          onRetry={() => void hubQuery.refetch()}
        />
        <div className="mt-4 text-center">
          <Link to="/gifts" className="text-sm font-medium text-forest underline underline-offset-4">
            Browse all gift collections →
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8 lg:py-12">
      <Breadcrumbs items={[{ label: 'Home', to: '/' }, parentCrumb, { label: hub.label }]} />

      <header className="mt-5 grid gap-6 rounded-2xl border border-[#E3D9C9] bg-[#FFF9F0] p-5 sm:p-8 lg:grid-cols-[minmax(0,1fr)_280px] lg:items-center">
        <div>
          <p className="text-[11px] font-bold uppercase tracking-[0.2em] text-[#C76B46]">{hub.eyebrow}</p>
          <h1 className="mt-2 font-serif text-3xl leading-tight text-forest sm:text-4xl">{hub.h1}</h1>
          <p className="mt-3 max-w-2xl text-sm leading-relaxed text-muted">{hub.intro}</p>
          <div className="mt-4 flex flex-wrap gap-3 text-xs font-medium text-forest">
            <span className="rounded-full bg-white px-3 py-1 border border-[#E3D9C9]">{data.total} live items</span>
            {data.minPricePaise ? (
              <span className="rounded-full bg-white px-3 py-1 border border-[#E3D9C9]">
                From {formatINR(data.minPricePaise)}
              </span>
            ) : null}
            {hub.cityMeta ? (
              <span className="rounded-full bg-emerald-50 px-3 py-1 border border-emerald-200 text-emerald-900">
                Est. transit: {hub.cityMeta.transitDays}
              </span>
            ) : null}
          </div>
          <TrustCouponStrip />
        </div>
        <div className="hidden lg:block overflow-hidden rounded-xl border border-[#E3D9C9] bg-white aspect-[4/3]">
          <img src={hub.heroImage} alt={hub.heroAlt} className="h-full w-full object-cover" />
        </div>
      </header>

      <div className="mt-6 flex flex-wrap items-center justify-between gap-3 border-b border-[#E3D9C9] pb-4">
        <div className="flex flex-wrap items-center gap-2">
          {[0, 299, 499, 799].map((cap) => (
            <button
              key={cap}
              type="button"
              onClick={() => setMaxPrice(cap)}
              className={`rounded-full border px-3.5 py-1.5 text-xs font-medium transition ${
                maxPrice === cap
                  ? 'border-forest bg-forest text-paper'
                  : 'border-[#D8CBB7] bg-white text-forest hover:border-forest'
              }`}
            >
              {cap === 0 ? 'All prices' : `Under ₹${cap}`}
            </button>
          ))}
        </div>
        <label className="flex items-center gap-2 text-xs text-muted">
          <span>Sort:</span>
          <select
            value={sort}
            onChange={(e) => setSort(e.target.value as typeof sort)}
            className="h-9 rounded-lg border border-[#D8CBB7] bg-white px-3 text-xs font-medium text-forest"
          >
            <option value="popular">Popular</option>
            <option value="price_asc">Price: Low to High</option>
            <option value="price_desc">Price: High to Low</option>
            <option value="newest">Newest</option>
          </select>
        </label>
      </div>

      <div className="mt-6">
        {data.products.length > 0 ? (
          <ProductGrid products={data.products} />
        ) : (
          <div className="rounded-xl border border-[#E3D9C9] bg-white p-8 text-center">
            <p className="text-sm text-muted">No items match that price filter right now.</p>
            <button
              type="button"
              onClick={() => setMaxPrice(0)}
              className="mt-3 text-sm font-semibold text-forest underline underline-offset-4"
            >
              Reset price filter
            </button>
          </div>
        )}
      </div>

      <section className="mt-12 grid gap-6 md:grid-cols-2">
        {hub.buyingGuide.map((sec) => (
          <article key={sec.heading} className="rounded-2xl border border-[#E3D9C9] bg-white p-5 sm:p-6">
            <h2 className="font-serif text-xl text-forest">{sec.heading}</h2>
            <p className="mt-2.5 text-sm leading-relaxed text-muted">{sec.body}</p>
          </article>
        ))}
      </section>

      {data.relatedHubs.length > 0 ? (
        <section className="mt-10">
          <h2 className="font-serif text-xl text-forest">Explore related gift hubs</h2>
          <div className="mt-3 flex flex-wrap gap-2.5">
            {data.relatedHubs.map((rel) => (
              <Link
                key={rel.path}
                to={rel.path}
                className="rounded-full border border-[#D8CBB7] bg-white px-4 py-2 text-xs font-medium text-forest transition hover:border-forest hover:bg-forest hover:text-paper"
              >
                {rel.label}
              </Link>
            ))}
          </div>
        </section>
      ) : null}

      {data.relatedPosts.length > 0 ? (
        <section className="mt-10">
          <h2 className="font-serif text-xl text-forest">Helpful buying guides</h2>
          <div className="mt-4 grid gap-4 sm:grid-cols-3">
            {data.relatedPosts.map((post) => (
              <Link
                key={post.slug}
                to={`/blog/${post.slug}`}
                className="group overflow-hidden rounded-xl border border-[#E3D9C9] bg-white transition hover:border-forest/40 hover:shadow-sm"
              >
                <div className="aspect-[16/10] overflow-hidden bg-paper">
                  <img src={post.coverImage} alt={post.title} loading="lazy" className="h-full w-full object-cover transition duration-300 group-hover:scale-105" />
                </div>
                <div className="p-4">
                  <p className="text-[11px] font-semibold uppercase tracking-wide text-[#C76B46]">{post.readTime}</p>
                  <p className="mt-1 line-clamp-2 font-serif text-lg leading-snug text-forest group-hover:text-terra">
                    {post.title}
                  </p>
                </div>
              </Link>
            ))}
          </div>
        </section>
      ) : null}

      <FaqBlock faqs={hub.faqs} />
    </div>
  );
}

export function OffersHubPage() {
  const toast = useToast();
  const query = useQuery({
    queryKey: ['offers-summary'],
    queryFn: () => api<OffersSummaryResponse>('/offers/summary'),
    staleTime: 60_000,
  });

  usePageMeta({
    title: OFFERS_HUB_META.title,
    description: OFFERS_HUB_META.description,
    canonicalPath: '/offers',
    jsonLd: {
      '@context': 'https://schema.org',
      '@graph': [
        {
          '@type': 'CollectionPage',
          name: OFFERS_HUB_META.h1,
          url: 'https://www.dearhills.in/offers',
          description: OFFERS_HUB_META.description,
        },
        {
          '@type': 'FAQPage',
          mainEntity: OFFERS_HUB_META.faqs.map((f) => ({
            '@type': 'Question',
            name: f.question,
            acceptedAnswer: { '@type': 'Answer', text: f.answer },
          })),
        },
        {
          '@type': 'BreadcrumbList',
          itemListElement: [
            { '@type': 'ListItem', position: 1, name: 'Home', item: 'https://www.dearhills.in' },
            { '@type': 'ListItem', position: 2, name: 'Offers & Coupons', item: 'https://www.dearhills.in/offers' },
          ],
        },
      ],
    },
  });

  const copyCode = async (code: string) => {
    try {
      await navigator.clipboard.writeText(code);
      toast.push(`Copied coupon code ${code}!`);
    } catch {
      toast.push(`Use code ${code} at checkout.`);
    }
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8 lg:py-12">
      <Breadcrumbs items={[{ label: 'Home', to: '/' }, { label: 'Offers & Coupons' }]} />

      <header className="mt-5 rounded-2xl border border-emerald-200 bg-gradient-to-br from-[#103C2F] to-[#175140] p-6 text-[#FFF9F0] sm:p-10">
        <p className="text-[11px] font-bold uppercase tracking-[0.2em] text-[#EBD6B8]">Verified Live Deals</p>
        <h1 className="mt-2 max-w-3xl font-serif text-3xl leading-tight sm:text-5xl">{OFFERS_HUB_META.h1}</h1>
        <p className="mt-3 max-w-2xl text-sm leading-relaxed text-[#FFF9F0]/80 sm:text-base">{OFFERS_HUB_META.intro}</p>
      </header>

      {query.isLoading ? (
        <div className="mt-8"><LoadingBlock rows={3} label="Loading active coupons" /></div>
      ) : query.isError || !query.data ? (
        <div className="mt-8"><ErrorState onRetry={() => void query.refetch()} /></div>
      ) : (
        <>
          <section className="mt-8 grid gap-4 md:grid-cols-3">
            {query.data.coupons.map((c) => {
              const headline = c.type === 'percent' ? `${c.value}% OFF` : `${formatINR(c.value)} OFF`;
              return (
                <div key={c.code} className="flex flex-col justify-between rounded-2xl border-2 border-dashed border-[#0F766E]/40 bg-white p-5 shadow-2xs">
                  <div>
                    <p className="text-2xl font-bold text-[#0F766E]">{headline}</p>
                    <p className="mt-1 text-sm font-medium text-forest">
                      On orders {formatINR(c.minOrderPaise)}+
                      {c.maxDiscountPaise ? ` (up to ${formatINR(c.maxDiscountPaise)})` : ''}
                    </p>
                    {c.description ? <p className="mt-1.5 text-xs leading-relaxed text-muted">{c.description}</p> : null}
                    {c.endsAt ? (
                      <p className="mt-2 text-[11px] text-[#C76B46] font-medium">
                        Valid until {new Date(c.endsAt).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}
                      </p>
                    ) : null}
                  </div>
                  <div className="mt-4 flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => void copyCode(c.code)}
                      className="flex-1 rounded-xl border border-forest bg-[#FFF9F0] px-3 py-2.5 text-sm font-bold tracking-wider text-forest transition hover:bg-forest hover:text-paper"
                    >
                      {c.code} · Copy
                    </button>
                    <Link
                      to={c.code === 'VALENTINE15' ? '/gifts/valentines' : c.code === 'HIMALAYA250' ? '/collections/winter-combo-gifts' : '/gifts/under-499'}
                      className="rounded-xl bg-[#0F766E] px-3.5 py-2.5 text-xs font-semibold text-white hover:bg-forest"
                    >
                      Shop →
                    </Link>
                  </div>
                </div>
              );
            })}
          </section>

          <section className="mt-8 grid gap-4 sm:grid-cols-3">
            <div className="rounded-xl border border-[#E3D9C9] bg-[#FFF9F0] p-4">
              <p className="text-xs font-bold uppercase tracking-wider text-[#C76B46]">Cash on Delivery</p>
              <p className="mt-1 text-sm font-semibold text-forest">
                Unlocked over {formatINR(query.data.cod.minOrderPaise)}
              </p>
              <p className="mt-0.5 text-xs text-muted">
                Flat {formatINR(query.data.cod.feePaise)} COD handling fee. Works with coupons if post-discount total stays above {formatINR(query.data.cod.minOrderPaise)}.
              </p>
            </div>
            <div className="rounded-xl border border-[#E3D9C9] bg-[#FFF9F0] p-4">
              <p className="text-xs font-bold uppercase tracking-wider text-[#C76B46]">Pan-India Shipping</p>
              <p className="mt-1 text-sm font-semibold text-forest">
                Free at {formatINR(query.data.shipping.freeThresholdPaise)}+
              </p>
              <p className="mt-0.5 text-xs text-muted">
                Flat {formatINR(query.data.shipping.flatRatePaise)} standard courier below {formatINR(query.data.shipping.freeThresholdPaise)}.
              </p>
            </div>
            <div className="rounded-xl border border-[#E3D9C9] bg-[#FFF9F0] p-4">
              <p className="text-xs font-bold uppercase tracking-wider text-[#C76B46]">1-Minute Checkout</p>
              <p className="mt-1 text-sm font-semibold text-forest">Guest Checkout Enabled</p>
              <p className="mt-0.5 text-xs text-muted">
                No password required. Pay securely via Razorpay UPI, cards, netbanking, or COD.
              </p>
            </div>
          </section>

          <section className="mt-10">
            <div className="flex flex-wrap items-end justify-between gap-2">
              <h2 className="font-serif text-2xl text-forest">Top qualifying picks</h2>
              <Link to="/gifts" className="text-xs font-semibold text-forest underline underline-offset-4">
                Browse all gift hubs →
              </Link>
            </div>
            <div className="mt-5">
              <ProductGrid products={query.data.products} />
            </div>
          </section>
        </>
      )}

      <FaqBlock faqs={OFFERS_HUB_META.faqs} />
    </div>
  );
}

export function BulkOrdersPage() {
  const [eventType, setEventType] = useState('Wedding Return Gifts');
  const [quantity, setQuantity] = useState('25');
  const [budget, setBudget] = useState('Under ₹250 per piece');
  const [pincode, setPincode] = useState('');

  const returnGiftsQuery = useQuery({
    queryKey: ['bulk-return-picks'],
    queryFn: () => api<HubDetailResponse>('/hubs/gifts/wedding-return-gifts?sort=price_asc'),
    staleTime: 60_000,
  });

  const waHref = useMemo(() => {
    const msg = `Namaste Dear Hills! I need a bulk quote.\nEvent: ${eventType}\nApprox Qty: ${quantity}\nBudget: ${budget}${pincode ? `\nCity/PIN: ${pincode}` : ''}`;
    return `https://wa.me/919317932859?text=${encodeURIComponent(msg)}`;
  }, [eventType, quantity, budget, pincode]);

  usePageMeta({
    title: BULK_ORDERS_META.title,
    description: BULK_ORDERS_META.description,
    canonicalPath: '/bulk-orders',
    image: '/images/handmade/crochet-potli-pink-brown-flower.jpg',
    jsonLd: {
      '@context': 'https://schema.org',
      '@graph': [
        {
          '@type': 'WebPage',
          name: BULK_ORDERS_META.h1,
          url: 'https://www.dearhills.in/bulk-orders',
          description: BULK_ORDERS_META.description,
        },
        {
          '@type': 'FAQPage',
          mainEntity: BULK_ORDERS_META.faqs.map((f) => ({
            '@type': 'Question',
            name: f.question,
            acceptedAnswer: { '@type': 'Answer', text: f.answer },
          })),
        },
        {
          '@type': 'BreadcrumbList',
          itemListElement: [
            { '@type': 'ListItem', position: 1, name: 'Home', item: 'https://www.dearhills.in' },
            { '@type': 'ListItem', position: 2, name: 'Bulk Orders', item: 'https://www.dearhills.in/bulk-orders' },
          ],
        },
      ],
    },
  });

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8 lg:py-12">
      <Breadcrumbs items={[{ label: 'Home', to: '/' }, { label: 'Bulk Orders' }]} />

      <div className="mt-5 grid gap-8 lg:grid-cols-[minmax(0,1fr)_400px] lg:items-start">
        <header className="rounded-2xl border border-[#E3D9C9] bg-[#FFF9F0] p-6 sm:p-10">
          <p className="text-[11px] font-bold uppercase tracking-[0.2em] text-[#C76B46]">Wholesale · Events · Corporate</p>
          <h1 className="mt-2 font-serif text-3xl leading-tight text-forest sm:text-5xl">{BULK_ORDERS_META.h1}</h1>
          <p className="mt-3 text-sm leading-relaxed text-muted sm:text-base">{BULK_ORDERS_META.intro}</p>

          <div className="mt-6 grid gap-3 sm:grid-cols-3 text-xs">
            <div className="rounded-xl border border-[#E3D9C9] bg-white p-3.5">
              <p className="font-bold text-forest">Under ₹200 / pc</p>
              <p className="mt-1 text-muted">Flower pots, owl hangings, evil eye &amp; sunflower charms</p>
            </div>
            <div className="rounded-xl border border-[#E3D9C9] bg-white p-3.5">
              <p className="font-bold text-forest">₹200 – ₹350 / pc</p>
              <p className="mt-1 text-muted">Potli bags, mini rose boxes, shawls &amp; wool mufflers</p>
            </div>
            <div className="rounded-xl border border-[#E3D9C9] bg-white p-3.5">
              <p className="font-bold text-forest">₹350+ Hampers</p>
              <p className="mt-1 text-muted">6-rose bouquets, chick gift boxes, Chamba walnuts</p>
            </div>
          </div>

          <div className="mt-6 rounded-xl border border-emerald-200 bg-emerald-50/70 p-4 text-xs leading-relaxed text-emerald-950">
            <strong>Verify us before ordering:</strong> Support &amp; primary Himalayan dispatch hub:{' '}
            <strong>Jaisinghpur, District Kangra, Himachal Pradesh 176095, India</strong> · Email:{' '}
            <a href="mailto:anshuar9065@gmail.com" className="underline underline-offset-2">anshuar9065@gmail.com</a> · WhatsApp:{' '}
            <a href="https://wa.me/919317932859" target="_blank" rel="noopener noreferrer" className="font-semibold underline underline-offset-2">+91 9317932859</a> ·{' '}
            <Link to="/contact#legal" className="underline underline-offset-2">Legal &amp; Grievance</Link>.
          </div>
        </header>

        <aside className="rounded-2xl border border-[#E3D9C9] bg-white p-6 shadow-sm">
          <h2 className="font-serif text-2xl text-forest">Get a quick quote on WhatsApp</h2>
          <p className="mt-1 text-xs text-muted">We reply personally with real photos, live stock &amp; GST-inclusive quotes.</p>
          <div className="mt-4 space-y-3">
            <label className="block text-xs font-medium text-forest">
              Event / Use case
              <select
                value={eventType}
                onChange={(e) => setEventType(e.target.value)}
                className="mt-1 h-10 w-full rounded-lg border border-[#D8CBB7] bg-white px-3 text-sm"
              >
                <option>Wedding Return Gifts</option>
                <option>Mehendi / Haldi Favors</option>
                <option>Birthday Party Return Gifts</option>
                <option>Corporate / Team Hampers</option>
                <option>Retail / Reselling Bulk</option>
              </select>
            </label>
            <label className="block text-xs font-medium text-forest">
              Approximate quantity
              <input
                type="number"
                min={5}
                value={quantity}
                onChange={(e) => setQuantity(e.target.value)}
                className="mt-1 h-10 w-full rounded-lg border border-[#D8CBB7] px-3 text-sm"
              />
            </label>
            <label className="block text-xs font-medium text-forest">
              Target budget per piece
              <select
                value={budget}
                onChange={(e) => setBudget(e.target.value)}
                className="mt-1 h-10 w-full rounded-lg border border-[#D8CBB7] bg-white px-3 text-sm"
              >
                <option>Under ₹200 per piece</option>
                <option>Under ₹250 per piece</option>
                <option>₹250–₹400 per piece</option>
                <option>₹400–₹750 hamper</option>
                <option>Flexible / Recommend options</option>
              </select>
            </label>
            <label className="block text-xs font-medium text-forest">
              Delivery City / PIN Code
              <input
                type="text"
                placeholder="e.g. Delhi 110001"
                value={pincode}
                onChange={(e) => setPincode(e.target.value)}
                className="mt-1 h-10 w-full rounded-lg border border-[#D8CBB7] px-3 text-sm"
              />
            </label>
            <a
              href={waHref}
              target="_blank"
              rel="noopener noreferrer"
              className="mt-2 inline-flex h-11 w-full items-center justify-center rounded-xl bg-[#15803D] px-4 text-sm font-semibold text-white transition hover:bg-[#166534]"
            >
              Request Quote on WhatsApp →
            </a>
            <Link
              to="/contact"
              className="inline-flex h-10 w-full items-center justify-center rounded-xl border border-[#D8CBB7] bg-[#FFF9F0] px-4 text-xs font-semibold text-forest hover:border-forest"
            >
              Or send a tracked email inquiry
            </Link>
          </div>
        </aside>
      </div>

      {returnGiftsQuery.data?.products.length ? (
        <section className="mt-12">
          <div className="flex flex-wrap items-end justify-between gap-2">
            <div>
              <h2 className="font-serif text-2xl text-forest">Popular return-gift picks (order 1 sample anytime)</h2>
              <p className="mt-1 text-xs text-muted">Single-unit prices shown below. Ask us for custom multi-piece quotes.</p>
            </div>
            <Link to="/gifts/wedding-return-gifts" className="text-xs font-semibold text-forest underline underline-offset-4">
              View all wedding favors →
            </Link>
          </div>
          <div className="mt-5">
            <ProductGrid products={returnGiftsQuery.data.products.slice(0, 12)} />
          </div>
        </section>
      ) : null}

      <FaqBlock faqs={BULK_ORDERS_META.faqs} />
    </div>
  );
}
