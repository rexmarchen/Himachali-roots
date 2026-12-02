import { useEffect, useMemo, useRef, useState } from 'react';
import type { KeyboardEvent as ReactKeyboardEvent } from 'react';
import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import type { Category, CampaignSummary, ProductSummary } from '@shared/types';
import type { SiteContent } from '@shared/content';
import {
  BRAND_ALTERNATE_NAMES,
  BRAND_NAME,
  MARKETPLACE_HOME_DESCRIPTION,
  MARKETPLACE_HOME_TITLE,
  withProductImageRevision,
} from '@shared/seo';
import { api } from '@/lib/api';
import { usePageMeta } from '@/lib/usePageMeta';
import { useInView } from '@/lib/useInView';
import { ProductCard, ProductGrid } from '@/components/ProductCard';
import { CampaignBanner } from '@/components/CampaignBanner';
import {
  Badge,
  EmptyState,
  ErrorState,
  LinkButton,
  SectionHeading,
} from '@/components/ui';

interface MakerSummary {
  id: string;
  name: string;
  slug: string;
  tagline: string | null;
  region: string | null;
  productCount: number;
  imageUrl: string | null;
}

interface HomeResponse {
  content: SiteContent;
  categories: Category[];
  makers: MakerSummary[];
  campaign: CampaignSummary | null;
  bestsellers: (ProductSummary & { unitsSold: number })[];
  featured: ProductSummary[];
  newArrivals: ProductSummary[];
  catalogPreview?: ProductSummary[];
  gifting: ProductSummary[];
  handmade: ProductSummary[];
  regions: { region: string; productCount: number }[];
  reviews: {
    id: string;
    rating: number;
    body: string;
    createdAt: string;
    authorName: string;
    productName: string;
    productSlug: string;
  }[];
  counts: { products: number; sellers: number; regions: number };
}

const PRINCIPLES = [
  {
    number: '01',
    title: 'A person is named',
    body: 'Every listing belongs to a reviewed seller. No anonymous aggregators and no corporate label hiding the workshop.',
  },
  {
    number: '02',
    title: 'Claims need evidence',
    body: 'Origin, materials and certification claims are checked before publication. Where documentation is missing, the claim is omitted.',
  },
  {
    number: '03',
    title: 'Food is labelled properly',
    body: 'Ingredients, allergens, shelf life and storage belong on the listing. Sellers must hold the registrations their scale requires.',
  },
  {
    number: '04',
    title: 'Discomfort is allowed',
    body: 'We will state when a process is manual, when a policy is a draft, and when a photograph is illustrative rather than the exact batch.',
  },
];

/* Photographs verified free of embedded watermarks: mountains and apple garden landscapes */
const HERO_SLIDES = [
  {
    id: 'himachali-cottage-sunrise',
    src: '/images/home/himalayan-cottage-sunrise-closing.jpg',
    srcSet:
      '/images/home/himalayan-cottage-sunrise-closing-640.webp 640w, /images/home/himalayan-cottage-sunrise-closing-1024.webp 1024w, /images/home/himalayan-cottage-sunrise-closing-1600.webp 1600w',
    alt: 'Traditional Himachali stone-and-timber cottage with slate roof overlooking terraced mountain valleys and snow-capped Himalayan peaks at golden dawn',
    place: 'Tirthan & Kullu Valleys',
    caption: 'Sunlit mountain homes preserving generations of Himalayan craft',
  },
  {
    id: 'himalayan-morning-ridges',
    src: '/images/home/himalayan-ridges-morning.jpg',
    srcSet:
      '/images/home/himalayan-ridges-morning-720.webp 720w, /images/home/himalayan-ridges-morning-1100.webp 1100w, /images/home/himalayan-ridges-morning.webp 1376w',
    alt: 'Golden sunrise light illuminating layered mountain ridges and deodar pine forests in the Western Himalayas',
    place: 'Western Himalayan Ranges',
    caption: 'Soft dawn mist rising through ancient deodar forests',
  },
  {
    id: 'kinner-kailash-sunrise',
    src: '/images/home/snow-peaks-1800.jpg',
    srcSet:
      '/images/home/snow-peaks-720.jpg 720w, /images/home/snow-peaks-1100.jpg 1100w, /images/home/snow-peaks-1800.jpg 1800w',
    alt: 'Golden sunrise light illuminating snow-capped Himalayan peaks and pine forests in Kinnaur',
    place: 'Kinner Kailash Range, Kinnaur',
    caption: 'First light breaking over snow-covered Himalayan summits',
  },
  {
    id: 'kotgarh-apple-orchard',
    src: '/images/home/apple-orchard-1800.jpg',
    srcSet:
      '/images/home/apple-orchard-720.jpg 720w, /images/home/apple-orchard-1100.jpg 1100w, /images/home/apple-orchard-1800.jpg 1800w',
    alt: 'Sunlit Himachali apple orchard in Kotgarh with ripe red apples overlooking snow-capped Himalayan peaks',
    place: 'Kotgarh Valley, Shimla',
    caption: 'Sunlit apple orchards overlooking the Great Himalayan peaks',
  },
  {
    id: 'kalpa-dawn',
    src: '/images/home/kalpa-dawn-1800.jpg',
    srcSet:
      '/images/home/kalpa-dawn-720.jpg 720w, /images/home/kalpa-dawn-1100.jpg 1100w, /images/home/kalpa-dawn-1800.jpg 1800w',
    alt: 'Snow-covered Kinner Kailash peaks at dawn above the village of Kalpa',
    place: 'Kalpa, Kinnaur',
    caption: 'Pristine dawn over the sacred mountain range',
  },
  {
    id: 'kotgarh-royal-orchard',
    src: '/images/home/maker-orchard-1800.jpg',
    srcSet:
      '/images/home/maker-orchard-720.jpg 720w, /images/home/maker-orchard-1100.jpg 1100w, /images/home/maker-orchard-1800.jpg 1800w',
    alt: 'High-altitude Royal Delicious apple orchard overlooking the Himalayan ridge in Kotgarh',
    place: 'Kotgarh Ridge, Shimla',
    caption: 'Centuries of apple horticulture across high mountain terraces',
  },
  {
    id: 'kinnaur-ridge',
    src: '/images/home/kinnaur-ridge-1800.jpg',
    srcSet:
      '/images/home/kinnaur-ridge-720.jpg 720w, /images/home/kinnaur-ridge-1100.jpg 1100w, /images/home/kinnaur-ridge-1800.jpg 1800w',
    alt: 'Ancient deodar forest and snow-covered peaks above Kalpa in Kinnaur district',
    place: 'Sangla Valley, Kinnaur',
    caption: 'Ancient deodar slopes below snow-draped ridges',
  },
];

const HERO_INTERVAL_MS = 7500;

function CinematicHero() {
  const [current, setCurrent] = useState(0);
  const [hovering, setHovering] = useState(false);
  const [manualPause, setManualPause] = useState(false);
  const [reducedMotion, setReducedMotion] = useState(
    () => typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches,
  );
  const slide = HERO_SLIDES[current];
  const playing = !hovering && !manualPause && !reducedMotion;

  useEffect(() => {
    const media = window.matchMedia('(prefers-reduced-motion: reduce)');
    const onChange = (event: MediaQueryListEvent) => setReducedMotion(event.matches);
    media.addEventListener('change', onChange);
    return () => media.removeEventListener('change', onChange);
  }, []);

  /* Preload next slide after initial paint/LCP window so bandwidth stays free */
  useEffect(() => {
    const timer = window.setTimeout(() => {
      const next = HERO_SLIDES[(current + 1) % HERO_SLIDES.length];
      const preload = new Image();
      preload.src = next.id === 'himachali-cottage-sunrise' ? '/images/home/himalayan-cottage-sunrise-closing-1024.webp' : next.src;
    }, 3500);
    return () => window.clearTimeout(timer);
  }, [current]);

  const goTo = (index: number) => setCurrent((index + HERO_SLIDES.length) % HERO_SLIDES.length);

  const onKeyDown = (event: ReactKeyboardEvent<HTMLElement>) => {
    if (event.key === 'ArrowRight') {
      event.preventDefault();
      goTo(current + 1);
    }
    if (event.key === 'ArrowLeft') {
      event.preventDefault();
      goTo(current - 1);
    }
  };

  return (
    <section
      className="relative isolate mx-3 mt-2.5 rounded-2xl md:mx-0 md:mt-0 md:rounded-none flex min-h-[260px] min-[375px]:min-h-[280px] sm:min-h-[58svh] w-[calc(100%-1.5rem)] md:w-full flex-col justify-end overflow-hidden bg-[#101918] text-white shadow-md md:shadow-none lg:min-h-[calc(100svh-8.5rem)] lg:max-h-[750px]"
      aria-roledescription="carousel"
      aria-label="Photographs from Himachal Pradesh"
      onKeyDown={onKeyDown}
      onMouseEnter={() => setHovering(true)}
      onMouseLeave={() => setHovering(false)}
    >
      <div className="absolute inset-0 z-0">
        {HERO_SLIDES.map((item, index) => {
          const active = index === current;
          const isAdjacent =
            index === (current + 1) % HERO_SLIDES.length ||
            index === (current - 1 + HERO_SLIDES.length) % HERO_SLIDES.length;
          if (!active && !isAdjacent) return null;
          return (
            <div
              key={item.id}
              aria-hidden={!active}
              className={`absolute inset-0 transition-opacity duration-[1200ms] ease-out ${
                active ? 'z-10 opacity-100' : 'z-0 opacity-0 pointer-events-none'
              }`}
            >
              {item.srcSet?.includes('.webp') ? (
                <picture>
                  <source type="image/webp" srcSet={item.srcSet} sizes="100vw" />
                  <img
                    src={item.src}
                    alt={item.alt}
                    width={1920}
                    height={1080}
                    loading={index === 0 ? 'eager' : 'lazy'}
                    fetchPriority={index === 0 ? 'high' : 'low'}
                    decoding={index === 0 ? 'sync' : 'async'}
                    className={`h-full w-full object-cover object-center ${
                      active && !reducedMotion ? 'kenburns-active' : ''
                    }`}
                  />
                </picture>
              ) : (
                <img
                  src={item.src}
                  srcSet={item.srcSet}
                  sizes="100vw"
                  alt={item.alt}
                  width={1920}
                  height={1080}
                  loading={index === 0 ? 'eager' : 'lazy'}
                  fetchPriority={index === 0 ? 'high' : 'low'}
                  decoding={index === 0 ? 'sync' : 'async'}
                  className={`h-full w-full object-cover object-center ${
                    active && !reducedMotion ? 'kenburns-active' : ''
                  }`}
                />
              )}
            </div>
          );
        })}

        {/* Natural gradient scrims ensuring crisp text contrast across bright sunlit slides */}
        <div
          className="pointer-events-none absolute inset-0 z-20 bg-gradient-to-t from-black/85 via-black/35 to-black/15"
          aria-hidden
        />
        <div
          className="pointer-events-none absolute inset-0 z-20 bg-gradient-to-r from-black/80 via-black/35 to-transparent sm:w-3/4"
          aria-hidden
        />
      </div>

      <div className="relative z-30 mx-auto flex w-full max-w-[88rem] flex-1 flex-col justify-end px-4 pb-4 pt-6 sm:px-8 sm:pb-10 sm:pt-16 lg:px-12 lg:pb-14 lg:pt-14">
        <div className="max-w-2xl lg:max-w-3xl xl:max-w-4xl">
          <div className="flex flex-wrap items-center gap-2.5">
            <div className="inline-flex items-center gap-2.5 rounded-full border border-white/25 bg-black/50 px-3.5 py-1.5 sm:px-4 sm:py-2 text-[10px] font-semibold uppercase tracking-[0.22em] text-white shadow-sm backdrop-blur-md sm:text-xs">
              <span className="h-2 w-2 rounded-full bg-terra" aria-hidden />
              <span>Indian Himalayan Marketplace</span>
            </div>
          </div>

          <h1 className="mt-2.5 font-serif text-[2rem] min-[375px]:text-[2.2rem] font-normal leading-[1.05] tracking-[-0.02em] !text-white drop-shadow-[0_2px_16px_rgba(0,0,0,0.65)] sm:mt-4 sm:text-5xl md:text-6xl lg:text-[4.3rem] xl:text-[5rem]">
            From the Himalayas,
            <span className="mt-1 block font-normal italic text-butter">with heart.</span>
          </h1>

          <p className="mt-2.5 max-w-xl text-[14px] min-[375px]:text-[15px] font-light leading-relaxed text-white/95 drop-shadow-[0_1px_10px_rgba(0,0,0,0.6)] sm:mt-4 sm:text-lg lg:text-xl lg:max-w-2xl">
            Curated winter wool shawls, stoles, mufflers, traditional Himachali topis, crisp Kinnaur apples, Kangra Santra oranges, and Chamba Kagzi walnuts — direct seller specifications across India.
          </p>

          <div className="mt-4 grid grid-cols-1 min-[360px]:grid-cols-2 gap-2.5 sm:mt-7 sm:flex sm:flex-wrap sm:items-center sm:gap-4">
            <LinkButton
              to="/shop"
              size="lg"
              className="w-full sm:w-auto !border-[#A64D30] !bg-[#A64D30] !text-white shadow-lg transition-all hover:!bg-[#8F3F25] rounded-md text-[13px] min-[375px]:text-sm sm:text-base font-semibold px-4 py-3 sm:px-8 sm:py-4"
            >
              Shop the Collection
              <span aria-hidden className="ml-1.5 sm:ml-2">
                →
              </span>
            </LinkButton>

            <Link
              to="/makers"
              className="inline-flex min-h-12 w-full sm:w-auto items-center justify-center gap-2 rounded-md border border-white/45 bg-black/35 px-4 py-3 sm:px-7 sm:py-3.5 text-[13px] min-[375px]:text-sm sm:text-base font-semibold text-white shadow-sm backdrop-blur-md transition-all hover:border-white hover:bg-black/50"
            >
              Meet the Makers
            </Link>
          </div>

          <ul className="mt-5 hidden flex-wrap items-center gap-x-5 gap-y-2 border-t border-white/25 pt-4 text-[11.5px] font-medium text-white drop-shadow-[0_1px_8px_rgba(0,0,0,0.6)] sm:mt-7 sm:flex sm:gap-x-6 sm:text-xs">
            <li className="flex items-center gap-2">
              <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" className="h-3.5 w-3.5 shrink-0 stroke-[2.2] text-terra" aria-hidden>
                <path d="M3.5 8.5l3 3 6-7" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
              <span>Every listing names its seller</span>
            </li>
            <li aria-hidden className="hidden h-3 w-px bg-white/30 sm:block" />
            <li className="flex items-center gap-2">
              <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" className="h-3.5 w-3.5 shrink-0 stroke-[2.2] text-terra" aria-hidden>
                <path d="M3.5 8.5l3 3 6-7" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
              <span>Origin badges only after review</span>
            </li>
            <li aria-hidden className="hidden h-3 w-px bg-white/30 sm:block" />
            <li className="flex items-center gap-2">
              <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" className="h-3.5 w-3.5 shrink-0 stroke-[2.2] text-terra" aria-hidden>
                <path d="M3.5 8.5l3 3 6-7" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
              <span>Dispatched by the maker</span>
            </li>
          </ul>
        </div>
      </div>

      <div className="relative z-30 border-t border-white/15 bg-black/55 backdrop-blur-md">
        <div className="mx-auto flex w-full max-w-[88rem] flex-col gap-2.5 px-4 py-3 sm:flex-row sm:items-center sm:justify-between sm:px-8 lg:px-10 xl:px-12">
          <div className="min-w-0 flex items-center gap-2.5">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" className="w-4 h-4 text-terra shrink-0 stroke-2" aria-hidden>
              <path d="M12 2C8.13 2 5 5.13 5 9c0 5.25 7 13 7 13s7-7.75 7-13c0-3.87-3.13-7-7-7z" strokeLinejoin="round" />
              <circle cx="12" cy="9" r="2.5" />
            </svg>
            <div className="min-w-0">
              <p className="font-serif text-[14px] font-medium text-white truncate">{slide.place}</p>
              <p className="truncate text-[11.5px] text-white/80">{slide.caption}</p>
            </div>
          </div>

          <div className="flex items-center justify-between sm:justify-end gap-3 sm:gap-4">
            <div className="flex items-center gap-1" aria-label="Choose a photograph">
              {HERO_SLIDES.map((item, index) => (
                <button
                  key={item.id}
                  type="button"
                  aria-current={index === current ? 'true' : undefined}
                  aria-label={`${item.place}: ${item.caption}`}
                  onClick={() => goTo(index)}
                  className="group flex h-10 min-w-6 items-center justify-center px-0.5"
                >
                  <span
                    className={`relative block h-[3px] overflow-hidden rounded-full transition-all duration-300 ${
                      index === current ? 'w-10 sm:w-12 bg-white/30' : 'w-4 sm:w-5 bg-white/25 group-hover:bg-white/50'
                    }`}
                  >
                    {index === current ? (
                      <span
                        key={current}
                        className="hero-progress absolute inset-y-0 left-0 bg-white"
                        style={{
                          animationDuration: `${HERO_INTERVAL_MS}ms`,
                          animationPlayState: playing ? 'running' : 'paused',
                        }}
                        onAnimationEnd={() => goTo(current + 1)}
                      />
                    ) : null}
                  </span>
                </button>
              ))}
            </div>

            <div className="flex items-center gap-2.5 shrink-0">
              <p className="whitespace-nowrap tabular-nums text-[11px] font-medium tracking-wider text-white/85">
                {String(current + 1).padStart(2, '0')} / {String(HERO_SLIDES.length).padStart(2, '0')}
              </p>

              {!reducedMotion ? (
                <button
                  type="button"
                  onClick={() => setManualPause((value) => !value)}
                  aria-label={manualPause ? 'Resume the photograph sequence' : 'Pause the photograph sequence'}
                  aria-pressed={manualPause}
                  className="flex h-11 w-11 shrink-0 items-center justify-center rounded border border-white/30 text-white/85 transition-colors hover:border-white hover:text-white"
                >
                  {manualPause ? (
                    <svg viewBox="0 0 16 16" fill="currentColor" className="h-3 w-3" aria-hidden>
                      <path d="M4 3l9 5-9 5V3z" />
                    </svg>
                  ) : (
                    <svg viewBox="0 0 16 16" fill="currentColor" className="h-3 w-3" aria-hidden>
                      <path d="M4 3h2.5v10H4V3zm5.5 0H12v10H9.5V3z" />
                    </svg>
                  )}
                </button>
              ) : null}
            </div>
          </div>
        </div>
      </div>

      <p className="sr-only" aria-live="polite">
        {`${slide.place}. ${slide.caption}. Photograph ${current + 1} of ${HERO_SLIDES.length}.`}
      </p>
    </section>
  );
}

/* Section A: Discover the Mountains */
function MountainStorySection() {
  const facts = [
    {
      title: 'Maker named',
      body: 'Every published listing shows the seller’s business name and district. No anonymous aggregator labels.',
    },
    {
      title: 'Claims checked',
      body: 'Origin, materials and food labelling are reviewed before a listing goes live. Unsupported claims are refused.',
    },
    {
      title: 'Payouts recorded',
      body: 'For every paid order, commission and the amount owed to the seller are written to the ledger.',
    },
  ];

  return (
    <section className="border-b border-line bg-surface py-20 lg:py-28">
      <div className="mx-auto grid max-w-[88rem] items-center gap-14 px-5 sm:px-8 lg:grid-cols-[1fr_0.9fr] lg:gap-20 lg:px-10 xl:px-12">
        <div>
          <p className="flex items-center gap-3 text-[10.5px] font-semibold uppercase tracking-[0.24em] text-[#9E472A]">
            <span className="h-px w-8 bg-[#9E472A]" aria-hidden />
            The mountain way
          </p>
          <h2 className="mt-5 font-serif text-[2.1rem] leading-[1.07] text-forest sm:text-[2.6rem] lg:text-[3rem]">
            More than products.
            <span className="mt-1 block font-normal text-ink/70">A working landscape.</span>
          </h2>

          <p className="mt-6 text-[15.5px] leading-[1.85] text-ink/75">
            In the high valleys of Himachal Pradesh, weaving, beekeeping and orchard work follow altitude and season rather
            than a factory clock. A Kullu weaver counts a border by hand; a Spiti household dries apricots on a roof; a
            Kangra garden picks tea in flushes.
          </p>
          <p className="mt-4 text-[15.5px] leading-[1.85] text-ink/75">
            DEAR HILLS is a marketplace, not a factory shop. Each seller applies, is reviewed, and keeps their own
            storefront. What you buy is packed and dispatched by the workshop that made it.
          </p>

          <dl className="mt-9 grid gap-px border border-line bg-line sm:grid-cols-3">
            {facts.map((fact) => (
              <div key={fact.title} className="bg-paper p-5">
                <dt className="font-serif text-[17px] text-forest">{fact.title}</dt>
                <dd className="mt-1.5 text-[11.5px] leading-relaxed text-muted">{fact.body}</dd>
              </div>
            ))}
          </dl>

          <div className="mt-8">
            <Link to="/sourcing" className="link-underline font-serif text-[15px] text-forest">
              Read how verification works →
            </Link>
          </div>
        </div>

        <figure className="relative mb-10 sm:mb-0">
          <div className="relative">
            <div className="overflow-hidden rounded-xl border border-line bg-sand/30 shadow-md group">
              <picture>
                <source
                  type="image/webp"
                  srcSet="/images/home/himalayan-kathkuni-village-720.webp 720w, /images/home/himalayan-kathkuni-village-1100.webp 1100w, /images/home/himalayan-kathkuni-village.webp 1376w"
                  sizes="(min-width: 1024px) 42vw, 100vw"
                />
                <img
                  src="/images/home/himalayan-kathkuni-village.jpg"
                  alt="Traditional Kath-Kuni wood-and-stone architecture, slate roofs, and terraced mountain slopes in Himachal Pradesh"
                  loading="lazy"
                  decoding="async"
                  width={1376}
                  height={768}
                  className="aspect-[4/3] w-full object-cover transition-transform duration-700 ease-out group-hover:scale-[1.03]"
                />
              </picture>
            </div>

            <div className="absolute -bottom-6 -left-3 hidden w-36 overflow-hidden rounded-lg border-4 border-paper bg-paper shadow-xl sm:block lg:-left-8 lg:w-44 group">
              <picture>
                <source type="image/webp" srcSet="/images/home/batheri-1100.webp" />
                <img
                  src="/images/home/batheri-1100.jpg"
                  alt="Slate-roofed houses and terraces in Mandi district"
                  loading="lazy"
                  decoding="async"
                  width={1100}
                  height={1375}
                  className="aspect-square w-full object-cover transition-transform duration-500 group-hover:scale-105"
                />
              </picture>
            </div>
          </div>

          <figcaption className="mt-4 text-[11px] leading-relaxed text-muted sm:mt-8">
            Traditional Kath-Kuni cedar architecture & stone masonry in the high mountain valleys of Himachal Pradesh.
          </figcaption>
        </figure>
      </div>
    </section>
  );
}

function MobileQuickCategoryStrip() {
  const [isMobile, setIsMobile] = useState(() =>
    typeof window !== 'undefined' && window.matchMedia('(max-width: 767px)').matches,
  );

  useEffect(() => {
    const media = window.matchMedia('(max-width: 767px)');
    const onChange = (event: MediaQueryListEvent) => setIsMobile(event.matches);
    media.addEventListener('change', onChange);
    return () => media.removeEventListener('change', onChange);
  }, []);

  if (!isMobile) return null;

  const tiles = [
    { label: 'GI Tagged', to: '/gi-tagged', image: '/images/home/himalayan-textile-craftsmanship.webp', ring: 'border-emerald-400 bg-emerald-50', badge: '✓ GI' },
    { label: 'Handmade', to: '/categories/crafts-and-handicrafts', image: withProductImageRevision('/images/handmade/pastel-crochet-bouquet.jpg')!, ring: 'border-pink-400 bg-pink-50' },
    { label: 'Gifts', to: '/categories/gifting', image: withProductImageRevision('/images/handmade/crochet-sunflower-pot.jpg')!, ring: 'border-rose-400 bg-rose-50' },
    { label: 'Shawls', to: '/categories/shawls-and-weaves', image: '/images/own/dh-own-ows-01-1.jpg', ring: 'border-amber-400 bg-amber-50' },
    { label: 'Mufflers', to: '/categories/winter-accessories', image: '/images/own/dh-own-cmm-04-1.jpg', ring: 'border-teal-400 bg-teal-50' },
    { label: 'Jackets', to: '/categories/womens-winter-clothing', image: withProductImageRevision('/images/select/dh-sel-wjk-08-1.jpg')!, ring: 'border-orange-400 bg-orange-50' },
    { label: 'Topis', to: '/categories/caps-and-headwear', image: '/images/select/dh-sel-gmk-05-1.jpg', ring: 'border-amber-500 bg-amber-50' },
    { label: 'Orchards', to: '/categories/fruits-and-fresh-produce', image: '/images/home/apple-orchard-720.webp', ring: 'border-rose-400 bg-rose-50' },
    { label: 'Dry Fruits', to: '/categories/dry-fruit-and-nuts', image: '/images/produce/akhroat.jpg', ring: 'border-yellow-500 bg-yellow-50' },
    { label: 'Makers', to: '/makers', image: '/images/weaving.webp', ring: 'border-cyan-400 bg-cyan-50' },
  ];

  return (
    <section aria-label="Quick categories" className="md:hidden border-b border-slate-200/80 bg-white py-2.5 shadow-2xs">
      <div className="no-scrollbar flex items-start gap-3 overflow-x-auto px-3">
        {tiles.map((tile, index) => (
          <Link key={tile.to} to={tile.to} className="group flex w-[62px] shrink-0 flex-col items-center gap-1.5 text-center">
            <div className={`relative h-14 w-14 overflow-hidden rounded-2xl border-2 p-0.5 shadow-2xs transition-transform active:scale-95 ${tile.ring}`}>
              <img src={tile.image} alt="" width={56} height={56} className="h-full w-full rounded-[11px] object-cover" loading={index < 5 ? 'eager' : 'lazy'} decoding="async" />
              {tile.badge ? (
                <span className="absolute -bottom-0.5 left-1/2 -translate-x-1/2 rounded-full bg-emerald-800 px-1.5 py-0.2 text-[8px] font-extrabold text-white shadow">
                  {tile.badge}
                </span>
              ) : null}
            </div>
            <span className="line-clamp-1 text-[10.5px] font-semibold text-slate-800">{tile.label}</span>
          </Link>
        ))}
      </div>
    </section>
  );
}

/* Section B: Shop by Category */
const CATEGORY_VISUALS: Record<string, { image: string; tag: string }> = {
  'fruits-and-fresh-produce': { image: '/images/home/apple-orchard-720.webp', tag: 'Orchard Fresh' },
  'crafts-and-handicrafts': { image: '/images/handmade/pastel-crochet-bouquet.jpg', tag: 'Handcrafted' },
  'traditional-goods-and-essentials': { image: '/images/editorial-terrace.webp', tag: 'Himalayan' },
  'shawls-and-weaves': { image: '/images/own/dh-own-ows-01-1.jpg', tag: 'Winter Wraps' },
  'winter-accessories': { image: '/images/own/dh-own-cmm-04-1.jpg', tag: 'Mufflers & Warmers' },
  'womens-winter-clothing': { image: '/images/select/dh-sel-wjk-08-1.jpg', tag: 'Winter Outerwear' },
  knitwear: { image: '/images/product-socks.webp', tag: 'Woollen Layers' },
  'tea-and-infusions': { image: '/images/product-tea.jpg', tag: 'High Altitude' },
  'pantry-and-preserves': { image: '/images/product-honey.jpg', tag: 'Raw & Natural' },
  'dry-fruit-and-nuts': { image: '/images/produce/akhroat.jpg', tag: 'Mountain Harvest' },
  'pulses-and-staples': { image: '/images/product-rajma.jpg', tag: 'Natural Farming' },
  'caps-and-headwear': { image: '/images/select/dh-sel-gmk-05-1.jpg', tag: 'Himachali Topis' },
  'cold-pressed-oils': { image: '/images/product-oil.jpg', tag: 'Wood-Pressed' },
  gifting: { image: '/images/handmade/crochet-sunflower-pot.jpg', tag: 'Curated' },
};

function CategoryCollectionSection({ categories }: { categories: Category[] }) {
  const { ref: sectionRef, isInView } = useInView<HTMLElement>({ threshold: 0.02, rootMargin: '100px 0px' });
  const liveCategories = categories.filter((category) => (category.productCount ?? 0) > 0);
  const listingCount = liveCategories.reduce((total, category) => total + (category.productCount ?? 0), 0);

  return (
    <section ref={sectionRef} className="mx-3 my-3 rounded-2xl border border-emerald-200/70 mobile-emerald-wash p-4 md:mx-0 md:my-0 md:rounded-none md:border-x-0 md:border-t-0 md:border-b md:border-line md:bg-none md:bg-paper md:py-14 lg:py-16 overflow-hidden">
      <div className="mx-auto max-w-[88rem] md:px-6 lg:px-8 xl:px-10">
        <div className="mb-4 sm:mb-9 flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="flex items-center gap-2 text-[10px] sm:text-[10.5px] font-bold uppercase tracking-[0.2em] text-emerald-800 md:text-[#9E472A]">
              <span className="h-px w-5 bg-emerald-700 md:bg-[#9E472A]" aria-hidden />
              Curated shelves
            </p>
            <h2 className="mt-1.5 sm:mt-3 font-serif text-xl font-semibold md:font-normal text-forest sm:text-4xl">Shop by category</h2>
            <p className="mt-1 hidden sm:block text-sm text-muted">
              Handmade crochet gifts, winter shawls, mufflers, traditional Himachali caps, fresh mountain fruit &amp; Chamba walnuts.
            </p>
          </div>
          <div className="flex items-center justify-between gap-3 sm:block">
            <Link
              to="/shop"
              className="inline-flex min-h-9 md:min-h-11 items-center rounded-full bg-emerald-700 md:bg-transparent px-3 md:px-0 text-[11px] md:text-xs font-bold md:font-semibold uppercase tracking-wider text-white md:text-forest transition-colors hover:text-terra"
            >
              View all ({listingCount}) →
            </Link>
            <span className="text-[11px] font-medium text-emerald-800 md:hidden">Swipe shelves →</span>
          </div>
        </div>

        {liveCategories.length ? (
          <div className="no-scrollbar -mx-4 flex snap-x snap-mandatory gap-3 overflow-x-auto px-4 pb-2 md:mx-0 md:grid md:grid-cols-3 md:gap-5 md:overflow-visible md:px-0 lg:grid-cols-4">
            {liveCategories.map((category, index) => {
              const visual = CATEGORY_VISUALS[category.slug] ?? {
                image: category.imageUrl || '/images/editorial-terrace.jpg',
                tag: 'Himachal',
              };
              return (
                <Link
                  key={category.id}
                  to={`/categories/${encodeURIComponent(category.slug)}`}
                  className={`group relative flex w-[160px] min-[375px]:w-[178px] shrink-0 snap-start md:w-auto flex-col justify-end overflow-hidden rounded-xl border border-line bg-[#172321] aspect-[4/3] sm:aspect-[4/3.2] transition-all duration-500 ease-out transform hover:-translate-y-1 hover:border-terra/50 hover:shadow-md ${
                    isInView ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-6'
                  }`}
                  style={{ transitionDelay: isInView ? `${(index % 4) * 60}ms` : '0ms' }}
                >
                  <img
                    src={withProductImageRevision(visual.image) ?? visual.image}
                    alt={`${category.name} collection on Dear Hills`}
                    width={480}
                    height={360}
                    decoding="async"
                    className="absolute inset-0 h-full w-full object-cover transition-transform duration-500 ease-out group-hover:scale-105"
                    loading="lazy"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/45 to-black/15 transition-opacity duration-300 group-hover:from-black/95" />
                  <div className="absolute right-2.5 top-2.5 z-10">
                    <span className="rounded-full bg-black/55 px-2.5 py-0.5 text-[9.5px] font-semibold uppercase tracking-wider text-white backdrop-blur-xs">
                      {visual.tag}
                    </span>
                  </div>
                  <div className="relative z-10 p-3.5 sm:p-4 text-white">
                    <h3 className="font-serif text-lg sm:text-xl font-medium leading-snug !text-white drop-shadow-sm group-hover:!text-butter transition-colors">
                      {category.name}
                    </h3>
                    <div className="mt-1 flex items-center justify-between text-[11px] text-white/85">
                      <span>
                        {category.productCount ?? 0} {category.productCount === 1 ? 'item' : 'items'}
                      </span>
                      <span className="font-medium text-white group-hover:translate-x-1 transition-transform">
                        Explore →
                      </span>
                    </div>
                  </div>
                </Link>
              );
            })}
          </div>
        ) : (
          <EmptyState
            title="No collections published yet"
            body="Shelves appear here once categories and approved listings exist."
          />
        )}
      </div>
    </section>
  );
}

/* Section C: Meet the Makers */
function MakersCelebrationSection({ makers, totalCount }: { makers: MakerSummary[]; totalCount?: number }) {
  return (
    <section className="mx-3 my-3 rounded-2xl border border-slate-200/80 bg-white p-4 md:mx-0 md:my-0 md:rounded-none md:border-x-0 md:border-t-0 md:border-b md:border-line md:bg-surface md:py-20 lg:py-24">
      <div className="mx-auto max-w-[88rem] md:px-8 lg:px-10 xl:px-12">
        <SectionHeading
          eyebrow="People, Not Labels"
          title="Made by hand. Rooted in the hills."
          lede="Every storefront is reviewed before publication. We work directly with independent artisans, farmer cooperatives, and village self-help groups."
          action={
            <LinkButton to="/makers" variant="secondary" size="md">
              Meet All Makers ({totalCount ?? makers.length})
            </LinkButton>
          }
        />

        <div className="flex sm:grid gap-4 sm:gap-8 overflow-x-auto no-scrollbar -mx-4 px-4 sm:mx-0 sm:px-0 sm:grid-cols-2 lg:grid-cols-3 pb-2">
          {makers.slice(0, 6).map((maker) => (
            <article
              key={maker.id}
              className="group w-[228px] shrink-0 sm:w-auto rounded-xl sm:rounded-none overflow-hidden border border-[#E4DACE]/80 bg-paper p-3 sm:p-5 shadow-xs sm:shadow-none transition-all duration-300 hover:border-forest/40 hover:shadow-sm"
            >
              <Link to={`/makers/${maker.slug}`} className="block">
                <div className="aspect-[16/10] sm:aspect-[4/3] rounded-lg sm:rounded-none overflow-hidden bg-sand/30 border border-line/60">
                  {maker.imageUrl ? (
                    <img
                      src={maker.imageUrl}
                      alt={`Storefront highlights for ${maker.name}`}
                      width={480}
                      height={360}
                      loading="lazy"
                      decoding="async"
                      className="h-full w-full object-cover transition-transform duration-700 ease-out group-hover:scale-[1.03]"
                    />
                  ) : (
                    <div className="flex h-full items-center justify-center text-xs text-muted">
                      Workshop photograph in review
                    </div>
                  )}
                </div>

                <div className="mt-3 sm:mt-4 flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <span className="inline-block text-[10px] font-bold uppercase tracking-[0.16em] text-[#9E472A]">
                      {maker.region ?? 'Himachal Pradesh'}
                    </span>
                    <h3 className="font-serif text-lg sm:text-2xl text-forest group-hover:text-terra transition-colors mt-0.5 truncate">
                      {maker.name}
                    </h3>
                    <p className="mt-0.5 text-xs text-muted">
                      {maker.productCount} active {maker.productCount === 1 ? 'listing' : 'listings'}
                    </p>
                    {maker.tagline ? (
                      <p className="mt-2 line-clamp-2 text-xs sm:text-sm leading-relaxed text-ink/75">{maker.tagline}</p>
                    ) : null}
                  </div>
                  <span className="text-forest group-hover:text-terra transition-colors font-serif text-base sm:text-lg shrink-0">↗</span>
                </div>
              </Link>
            </article>
          ))}
        </div>

        {/* Himalayan Maker Onboarding Invitation (Desktop only; compact banner appears on mobile below) */}
        <div className="hidden md:flex mt-12 rounded-xl border border-[#D4A373]/40 bg-[#FAF5EE] p-6 sm:p-8 flex-col md:flex-row md:items-center md:justify-between gap-6 shadow-xs">
          <div className="max-w-2xl">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-[#E07A5F]/15 px-2.5 py-0.5 text-[11px] font-bold uppercase tracking-wider text-[#C06041]">
              🏔️ Himalayan Maker Initiative
            </span>
            <h3 className="mt-2 font-serif text-2xl text-forest">
              Are you crafting or harvesting in Himachal?
            </h3>
            <p className="mt-1 text-xs leading-relaxed text-ink/75 sm:text-sm">
              Launch your independent storefront on DEAR HILLS with <strong>0% Commission for 6 months</strong>, free craft storytelling, and insured doorstep dispatch from all 12 districts.
            </p>
          </div>
          <div className="shrink-0">
            <LinkButton to="/become-a-maker" variant="terra" size="md">
              Sell on DEAR HILLS &rarr;
            </LinkButton>
          </div>
        </div>
      </div>
    </section>
  );
}

/* Section E: The Feeling of Himachal (Cinematic Interlude) */
function MountainInterludeSection() {
  return (
    <section className="relative h-[62vh] min-h-[440px] w-full overflow-hidden bg-forest-deep text-paper">
      <img
        src="/images/home/kinnaur-ridge-1100.jpg"
        srcSet="/images/home/kinnaur-ridge-720.jpg 720w, /images/home/kinnaur-ridge-1100.jpg 1100w, /images/home/kinnaur-ridge-1800.jpg 1800w"
        sizes="100vw"
        alt="Deodar forest below snow-covered peaks above Kalpa, Kinnaur"
        loading="lazy"
        decoding="async"
        width={1800}
        height={1000}
        className="absolute inset-0 h-full w-full object-cover object-center"
      />
      <div className="absolute inset-0 bg-gradient-to-t from-forest-deep/90 via-forest-deep/45 to-forest-deep/20" />
      <div
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_center,_rgba(16,25,24,0.58)_0%,_rgba(16,25,24,0.28)_50%,_transparent_78%)]"
        aria-hidden
      />

      <div className="relative z-10 mx-auto flex h-full max-w-3xl flex-col items-center justify-center px-5 text-center sm:px-8">
        <p className="text-[10.5px] font-semibold uppercase tracking-[0.26em] text-butter/90">Himalayan pause</p>
        <h2 className="mt-5 font-serif text-[2.1rem] leading-[1.12] !text-paper sm:text-[3rem] lg:text-[3.4rem]">
          Slow mornings. Mountain air.
          <span className="mt-1 block font-normal italic text-butter">A working landscape.</span>
        </h2>
        <p className="mx-auto mt-5 max-w-lg text-[14px] leading-[1.8] text-paper/90 [text-shadow:0_1px_16px_rgba(65,30,39,0.85)] sm:text-[15px]">
          Deodar, orchard, barley and wool — the things this marketplace sells begin as landscape before they become
          stock.
        </p>
        <div className="mt-8">
          <LinkButton
            to="/shop"
            size="md"
            className="!border-butter !bg-butter !text-forest-deep hover:!border-paper hover:!bg-paper"
          >
            Browse the shelves
          </LinkButton>
        </div>
      </div>
    </section>
  );
}

/* Section F: Gifting & Curated Gift Banner */
function GiftingSection({ gifting, content }: { gifting: ProductSummary[]; content: SiteContent['homepage'] }) {
  if (!gifting.length) return null;
  const picks = gifting.slice(0, 4);
  return (
    <section
      aria-label="Curated Gift Banner"
      className="mx-3 my-3 overflow-hidden rounded-2xl border border-amber-200/80 mobile-deals-gradient p-4 md:mx-0 md:my-0 md:rounded-none md:border-x-0 md:border-t-0 md:border-b md:border-line md:bg-none md:bg-gradient-to-br md:from-[#f3eadb] md:via-[#efe7d9] md:to-[#e9dec9] md:py-16 lg:py-20"
    >
      <div className="mx-auto max-w-[88rem] md:px-8 lg:px-10 xl:px-12">
        <div className="flex flex-col gap-4 rounded-xl border border-amber-900/10 bg-white/55 p-5 sm:p-7 lg:flex-row lg:items-end lg:justify-between">
          <div className="max-w-2xl">
            <p className="eyebrow flex items-center gap-2">
              <span className="h-px w-6 bg-terra" aria-hidden />
              Curated Gift Banner · Selective Picks
            </p>
            <h2 className="mt-2.5 font-serif text-2xl sm:text-4xl text-forest">{content.gifting.title}</h2>
            <p className="mt-2.5 text-[14px] sm:text-[15px] leading-relaxed text-ink/75">
              {content.gifting.body} Selective gift-ready crochet bouquets, keepsake flower pots, and festive hampers crafted to last without wilting.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-4 shrink-0">
            <LinkButton
              to={`/categories/${encodeURIComponent(content.gifting.categorySlug || 'gifting')}`}
              variant="secondary"
              size="md"
            >
              Shop Selective Gifts
            </LinkButton>
            <Link to="/contact" className="text-xs uppercase tracking-wider text-forest font-semibold hover:text-terra">
              Bulk &amp; corporate gifts →
            </Link>
          </div>
        </div>

        <div className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-2 md:grid-cols-4 sm:gap-5">
          {picks.map((item) => (
            <ProductCard key={item.id} product={item} showAddToCart />
          ))}
        </div>
      </div>
    </section>
  );
}

/* Section H: Handmade Products & Crafts */
function HandmadeSection({ products }: { products: ProductSummary[] }) {
  if (!products.length) return null;
  return (
    <section
      aria-label="Handmade Products"
      className="mx-3 my-3 rounded-2xl border border-purple-200/70 bg-purple-50/40 p-4 md:mx-0 md:my-0 md:rounded-none md:border-x-0 md:border-t-0 md:border-b md:border-line md:bg-gradient-to-br md:from-violet-50/80 md:to-fuchsia-50/50 md:py-16 lg:py-20"
    >
      <div className="mx-auto max-w-[88rem] md:px-8 lg:px-10 xl:px-12">
        <div className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
          <div className="max-w-2xl">
            <p className="eyebrow flex items-center gap-2 text-purple-800">
              <span className="h-px w-6 bg-purple-400" aria-hidden />
              Handmade Collection
            </p>
            <h2 className="mt-2 font-serif text-2xl sm:text-4xl text-purple-950">
              Handmade Crochet &amp; Macrame Products
            </h2>
            <p className="mt-2.5 text-[14px] sm:text-[15px] leading-relaxed text-ink/75">
              Handcrafted yarn flower pots, gift bouquets, and macrame bags curated via our affiliated artisan network. Flat ₹19 delivery across India and COD available on orders over ₹400.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-4 shrink-0">
            <LinkButton
              to="/categories/crafts-and-handicrafts"
              variant="secondary"
              size="md"
            >
              View All Handmade ({products.length})
            </LinkButton>
            <Link to="/categories/gifting" className="text-xs uppercase tracking-wider text-purple-800 font-semibold hover:text-purple-950">
              Shop Gift Picks →
            </Link>
          </div>
        </div>
        <div className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5 sm:gap-5">
          {products.map((item) => (
            <ProductCard key={item.id} product={item} showAddToCart />
          ))}
        </div>
      </div>
    </section>
  );
}

/* Section G: The Sourcing Standard */
function SourcingStandardSection() {
  return (
    <section className="border-b border-line bg-paper py-20 lg:py-28">
      <div className="mx-auto max-w-[88rem] px-5 sm:px-8 lg:px-10 xl:px-12">
        <div className="grid gap-12 lg:grid-cols-[0.85fr_1.15fr] lg:items-center">
          <div>
            <p className="eyebrow flex items-center gap-2">
              <span className="h-px w-6 bg-terra" aria-hidden />
              Our Promise
            </p>
            <h2 className="mt-3 font-serif text-3xl sm:text-4xl text-forest">
              What we check, and what we refuse to pretend.
            </h2>
            <p className="mt-4 text-sm leading-relaxed text-muted">
              A marketplace is only as trustworthy as its verification process. These four rules govern every shelf on
              DEAR HILLS today.
            </p>

            {/* Visual artisan workshop card - Photo 3 */}
            <div className="mt-7 overflow-hidden rounded-xl border border-line bg-surface shadow-xs group">
              <div className="relative aspect-[16/10] overflow-hidden">
                <picture>
                  <source
                    type="image/webp"
                    srcSet="/images/home/himalayan-artisan-workshop-720.webp 720w, /images/home/himalayan-artisan-workshop-1100.webp 1100w, /images/home/himalayan-artisan-workshop.webp 1264w"
                  />
                  <img
                    src="/images/home/himalayan-artisan-workshop.jpg"
                    alt="Elderly Himalayan craftsperson hand-carving fragrant deodar cedar wood in a natural timber workshop"
                    loading="lazy"
                    decoding="async"
                    width={1264}
                    height={848}
                    className="h-full w-full object-cover editorial-card-zoom"
                  />
                </picture>
                <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/20 to-transparent" />
                <div className="absolute bottom-3 left-3.5 right-3.5 text-white">
                  <span className="text-[9.5px] font-bold uppercase tracking-wider text-butter">Direct from Workshop</span>
                  <p className="font-serif text-[14.5px] text-paper/95 leading-tight mt-0.5">
                    Crafted in small batches with traditional hand tools
                  </p>
                </div>
              </div>
            </div>

            <div className="mt-6">
              <LinkButton to="/sourcing" variant="secondary" size="md">
                Read the Complete Standard
              </LinkButton>
            </div>
          </div>

          <div className="space-y-6">
            <div className="grid gap-x-8 gap-y-8 sm:grid-cols-2">
              {PRINCIPLES.map((principle) => (
                <div key={principle.number} className="border-t border-line/80 pt-5">
                  <span className="font-serif text-sm tabular-nums tracking-[0.14em] text-[#9E472A] font-semibold">
                    {principle.number}
                  </span>
                  <h3 className="mt-2 font-serif text-xl text-forest">{principle.title}</h3>
                  <p className="mt-2 text-sm leading-relaxed text-ink/70">{principle.body}</p>
                </div>
              ))}
            </div>

            {/* Photo 4: Himalayan Craftsmanship Close-up banner */}
            <div className="flex flex-col sm:flex-row items-center gap-4 rounded-xl border border-line/80 bg-surface/90 p-4 shadow-2xs group">
              <div className="relative h-20 w-28 sm:h-24 sm:w-36 shrink-0 overflow-hidden rounded-lg border border-line">
                <picture>
                  <source
                    type="image/webp"
                    srcSet="/images/home/himalayan-textile-craftsmanship-720.webp 720w, /images/home/himalayan-textile-craftsmanship.webp 1264w"
                  />
                  <img
                    src="/images/home/himalayan-textile-craftsmanship.jpg"
                    alt="Close-up texture of patterned winter wool weaves and traditional borders"
                    width={360}
                    height={240}
                    loading="lazy"
                    decoding="async"
                    className="h-full w-full object-cover editorial-card-zoom"
                  />
                </picture>
              </div>
              <div className="min-w-0">
                <p className="text-[10.5px] font-bold uppercase tracking-wider text-[#9E472A]">Material Clarity</p>
                <p className="text-xs text-ink/80 mt-1 leading-relaxed">
                  Every listing discloses yarn, grade, net weight, and origin details plainly — no exaggerated certifications without evidence on file.
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

/* Section H: Closing Brand Moment (Full-width Cinematic Himalayan Hillside Cottage Landscape) */
function ClosingMomentSection() {
  const sectionRef = useRef<HTMLElement>(null);
  const [isRevealed, setIsRevealed] = useState(false);

  useEffect(() => {
    const el = sectionRef.current;
    if (!el) return;

    if (typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      setIsRevealed(true);
      return;
    }

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setIsRevealed(true);
          observer.disconnect();
        }
      },
      { threshold: 0.04, rootMargin: '80px 0px' },
    );

    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  return (
    <section
      ref={sectionRef}
      className="relative isolate w-full overflow-hidden bg-forest-deep text-paper py-24 sm:py-36 lg:py-44 flex items-center justify-center min-h-[540px] sm:min-h-[660px] lg:min-h-[720px]"
    >
      {/* Background Image: High-res Himachali hillside cottage with golden sunrise & snow peaks */}
      <picture className="absolute inset-0 z-0 overflow-hidden">
        <source
          type="image/webp"
          srcSet="/images/home/himalayan-cottage-sunrise-closing-640.webp 640w, /images/home/himalayan-cottage-sunrise-closing-1024.webp 1024w, /images/home/himalayan-cottage-sunrise-closing-1600.webp 1600w, /images/home/himalayan-cottage-sunrise-closing.webp 2048w"
          sizes="100vw"
        />
        <img
          src="/images/home/himalayan-cottage-sunrise-closing.jpg"
          alt="Traditional Himachali stone cottage, terraced village gardens, and snow-capped Himalayan peaks at golden dawn"
          loading="lazy"
          decoding="async"
          width={2048}
          height={1152}
          className="h-full w-full object-cover object-[center_42%] kenburns-slow scale-[1.03]"
        />
      </picture>

      {/* Editorial Scrims: Pine forest gradient and atmospheric golden sunrise warmth */}
      <div
        className="pointer-events-none absolute inset-0 z-10 bg-gradient-to-t from-forest-deep/95 via-forest-deep/55 to-forest-deep/30"
        aria-hidden
      />
      <div
        className="pointer-events-none absolute inset-0 z-10 bg-[radial-gradient(ellipse_at_center,_rgba(244,232,206,0.18)_0%,_rgba(16,25,24,0.42)_55%,_rgba(16,25,24,0.9)_100%)]"
        aria-hidden
      />

      {/* Content Container with Opening Reveal Animation */}
      <div className="relative z-20 mx-auto max-w-4xl px-5 sm:px-8 text-center">
        {/* Aperture Horizon Line Draw & Expanding Eyebrow */}
        <div className="mx-auto mb-6 flex items-center justify-center gap-3">
          <span
            className={`h-px w-10 sm:w-16 bg-gradient-to-r from-transparent to-butter/75 aperture-line ${
              isRevealed ? 'is-revealed' : ''
            }`}
            aria-hidden
          />
          <p
            className={`inline-flex items-center gap-2 rounded-full border border-butter/40 bg-forest-deep/75 px-4 py-1.5 text-[10.5px] sm:text-[11px] font-semibold uppercase text-butter shadow-sm backdrop-blur-md transition-all duration-1000 ${
              isRevealed ? 'tracking-[0.28em] opacity-100' : 'tracking-[0.1em] opacity-0'
            }`}
          >
            <span className="h-1.5 w-1.5 rounded-full bg-terra animate-pulse" aria-hidden />
            <span>Beyond The Cloud Line</span>
          </p>
          <span
            className={`h-px w-10 sm:w-16 bg-gradient-to-l from-transparent to-butter/75 aperture-line ${
              isRevealed ? 'is-revealed' : ''
            }`}
            aria-hidden
          />
        </div>

        {/* Cinematic Headline with Blur-to-Focus Opening Animation */}
        <div className="overflow-hidden py-1">
          <h2
            className={`font-serif text-[2.5rem] sm:text-[3.6rem] lg:text-[4.5rem] font-normal leading-[1.06] tracking-[-0.02em] !text-paper drop-shadow-[0_2px_24px_rgba(16,25,24,0.95)] reveal-opening ${
              isRevealed ? 'is-revealed' : ''
            }`}
          >
            Where the mist settles,
            <span className="block font-normal italic text-butter mt-1.5 sm:mt-2.5">
              stories begin.
            </span>
          </h2>
        </div>

        {/* Aesthetic Subline with Staggered Glide Reveal */}
        <div className="overflow-hidden py-1">
          <p
            className={`mx-auto mt-5 max-w-2xl text-[15.5px] sm:text-[17.5px] lg:text-[19px] font-light leading-relaxed text-paper/90 drop-shadow-[0_1px_10px_rgba(16,25,24,0.85)] reveal-opening ${
              isRevealed ? 'is-revealed' : ''
            }`}
            style={{ transitionDelay: isRevealed ? '220ms' : '0ms' }}
          >
            Hand-carded sheep wool, wild forest honey, sun-dried apricots, and carved deodar timber — crafted with quiet patience in Himalayan hamlets, delivered straight to your home.
          </p>
        </div>

        {/* Action Buttons with Interactive Elevation */}
        <div
          className={`mt-9 sm:mt-12 grid grid-cols-1 sm:flex sm:flex-wrap items-center justify-center gap-3 sm:gap-5 reveal-opening ${
            isRevealed ? 'is-revealed' : ''
          }`}
          style={{ transitionDelay: isRevealed ? '420ms' : '0ms' }}
        >
          <LinkButton
            to="/shop"
            size="lg"
            className="w-full sm:w-auto btn-editorial-primary !border-[#A64D30] !bg-[#A64D30] !text-white shadow-xl hover:!bg-[#8F3F25] rounded-md text-sm sm:text-base font-semibold px-8 py-4"
          >
            Explore The Shelves
            <span aria-hidden className="ml-2 font-serif text-lg">
              →
            </span>
          </LinkButton>

          <Link
            to="/become-a-maker"
            className="w-full sm:w-auto btn-editorial-secondary inline-flex min-h-[48px] items-center justify-center gap-2 rounded-md border border-paper/45 bg-forest-deep/70 px-7 py-3.5 text-sm sm:text-base font-semibold text-paper shadow-md backdrop-blur-md hover:border-paper hover:bg-forest-deep/90 hover:text-white"
          >
            Become a Maker
          </Link>
        </div>

        {/* Editorial Subtext */}
        <p
          className={`mt-8 text-[11px] sm:text-[11.5px] uppercase tracking-[0.2em] text-paper/65 drop-shadow-xs reveal-opening ${
            isRevealed ? 'is-revealed' : ''
          }`}
          style={{ transitionDelay: isRevealed ? '600ms' : '0ms' }}
        >
          Dispatched directly from artisan workshops and high-altitude orchards across all 12 districts
        </p>
      </div>
    </section>
  );
}

function SellerBannerSection({ counts }: { counts: { products: number; sellers: number; regions: number } }) {
  const sectionRef = useRef<HTMLElement>(null);
  const [isRevealed, setIsRevealed] = useState(false);

  useEffect(() => {
    const el = sectionRef.current;
    if (!el) return;

    if (typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      setIsRevealed(true);
      return;
    }

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setIsRevealed(true);
          observer.disconnect();
        }
      },
      { threshold: 0.04, rootMargin: '80px 0px' },
    );

    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  return (
    <section ref={sectionRef} className="mx-auto max-w-[88rem] px-4 py-14 sm:px-8 sm:py-16 lg:px-10 xl:px-12">
      <div className="relative isolate overflow-hidden rounded-3xl border border-forest/30 bg-forest-deep text-paper shadow-2xl min-h-[440px] flex items-center">
        {/* Authentic Himachali Stone Cottage & Snow Peaks at Sunrise */}
        <picture className="absolute inset-0 -z-20 overflow-hidden">
          <source
            type="image/webp"
            srcSet="/images/home/himalayan-cottage-sunrise-closing-640.webp 640w, /images/home/himalayan-cottage-sunrise-closing-1024.webp 1024w, /images/home/himalayan-cottage-sunrise-closing-1600.webp 1600w, /images/home/himalayan-cottage-sunrise-closing.webp 2048w"
            sizes="(max-width: 1400px) 100vw, 1400px"
          />
          <img
            src="/images/home/himalayan-cottage-sunrise-closing.jpg"
            alt="Traditional Himachali stone-and-timber cottage with slate roof overlooking terraced mountain valleys and snow-capped Himalayan peaks at golden dawn"
            loading="lazy"
            decoding="async"
            width={2048}
            height={1152}
            className="h-full w-full object-cover object-[center_36%] scale-[1.03] transition-transform duration-1000 ease-out hover:scale-105"
          />
        </picture>

        {/* Cinematic Scrims: Dark forest gradient on the left for crisp text contrast, sunlit valley on the right */}
        <div
          className="pointer-events-none absolute inset-0 -z-10 bg-gradient-to-r from-forest-deep/95 via-forest-deep/85 to-forest-deep/50 sm:via-forest-deep/80 sm:to-forest-deep/30"
          aria-hidden
        />
        <div
          className="pointer-events-none absolute inset-0 -z-10 bg-gradient-to-t from-forest-deep/95 via-forest-deep/50 to-transparent sm:hidden"
          aria-hidden
        />

        <div className="relative z-10 w-full grid gap-8 px-6 py-10 sm:px-12 sm:py-16 lg:grid-cols-[1.3fr_0.7fr] lg:items-center">
          <div
            className={`transition-all duration-1000 ease-out ${
              isRevealed ? 'opacity-100 translate-y-0 filter-none' : 'opacity-0 translate-y-7 blur-[2px]'
            }`}
          >
            {/* Opening Eyebrow with Amber Glow Pill */}
            <div className="mb-4 inline-flex items-center gap-2.5 rounded-full border border-sand/30 bg-forest/80 px-4 py-1.5 text-[11px] font-semibold uppercase tracking-[0.22em] text-sand/90 backdrop-blur-md">
              <span className="h-1.5 w-1.5 rounded-full bg-butter/95 animate-pulse" />
              <span>Where Himalayan Craft Meets the World</span>
            </div>

            <h2 className="font-serif text-3xl sm:text-4xl lg:text-5xl !text-paper leading-[1.15] tracking-tight">
              Born in the high valleys.
              <br />
              <span className="italic text-butter/95 font-serif">Cherished across the world.</span>
            </h2>

            <p className="mt-4 max-w-xl text-sm sm:text-base leading-relaxed text-paper/85 font-light">
              Every handwoven Kinnauri shawl, cold-pressed apricot kernel oil, and wild mountain tea carries a lineage of quiet mastery. Dear Hills gives independent Himalayan creators a direct, dignified shelf to reach conscious homes across India.
            </p>

            <div className="mt-8 flex flex-wrap items-center gap-4">
              <LinkButton to="/become-a-maker" variant="terra" size="lg" className="shadow-lg hover:shadow-xl transition-all">
                Become a Maker
              </LinkButton>
              <Link
                to="/policies/seller-terms"
                className="inline-flex items-center gap-1.5 text-xs text-sand/90 hover:text-paper font-medium underline underline-offset-4 transition-colors"
              >
                <span>Read seller KYC &amp; platform terms</span>
                <span>→</span>
              </Link>
            </div>
          </div>

          <div
            className={`border-t border-white/20 pt-8 lg:border-l lg:border-t-0 lg:pl-12 lg:pt-0 backdrop-blur-[2px] transition-all duration-1000 delay-200 ease-out ${
              isRevealed ? 'opacity-100 translate-y-0 filter-none' : 'opacity-0 translate-y-7 blur-[2px]'
            }`}
          >
            <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-sand/80">
              Community Impact
            </p>
            <dl className="mt-5 grid grid-cols-3 gap-3 sm:gap-4">
              <div className="rounded-xl bg-forest-deep/65 p-3 sm:p-3.5 border border-white/10 shadow-inner">
                <dt className="text-[10px] uppercase tracking-[0.12em] text-paper/70 font-medium">Listings</dt>
                <dd className="mt-1 font-serif text-2xl sm:text-3xl text-paper font-semibold">{counts.products}</dd>
              </div>
              <div className="rounded-xl bg-forest-deep/65 p-3 sm:p-3.5 border border-white/10 shadow-inner">
                <dt className="text-[10px] uppercase tracking-[0.12em] text-paper/70 font-medium">Makers</dt>
                <dd className="mt-1 font-serif text-2xl sm:text-3xl text-paper font-semibold">{counts.sellers}</dd>
              </div>
              <div className="rounded-xl bg-forest-deep/65 p-3 sm:p-3.5 border border-white/10 shadow-inner">
                <dt className="text-[10px] uppercase tracking-[0.12em] text-paper/70 font-medium">Districts</dt>
                <dd className="mt-1 font-serif text-2xl sm:text-3xl text-paper font-semibold">{counts.regions}</dd>
              </div>
            </dl>
            <div className="mt-5">
              <span className="inline-flex items-center gap-2 rounded-full border border-butter/35 bg-forest-deep/75 px-3 py-1 text-[10.5px] font-semibold uppercase tracking-[0.12em] text-butter">
                <span className="h-1.5 w-1.5 rounded-full bg-terra" aria-hidden />
                Direct artisan revenue model
              </span>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

const FEATURED_PROVENANCE_ITEMS = [
  '100% Pure Himalayan Honey',
  'Cold-Pressed Chulli Apricot Oil',
  'Handwoven Kullu Valley Shawls',
  'Pure Shilajit Sourced at 14,000 ft',
  'GI-Tagged Kangra Orthodox Tea',
  'Sun-Dried Kinnaur Walnuts',
  'Artisanal Chamba Rumal Weaves',
  'Direct from Registered Himachali Makers',
];

function FeaturedProductsSection({ products }: { products: ProductSummary[] }) {
  const scrollRef = useRef<HTMLDivElement>(null);
  const { ref: sectionRef, isInView } = useInView<HTMLElement>({ threshold: 0.02, rootMargin: '80px 0px' });

  const scroll = (direction: 'left' | 'right') => {
    if (!scrollRef.current) return;
    const offset = direction === 'left' ? -320 : 320;
    scrollRef.current.scrollBy({ left: offset, behavior: 'smooth' });
  };

  return (
    <section ref={sectionRef} className="mx-3 my-3 rounded-2xl border border-amber-200/80 mobile-deals-gradient p-4 md:mx-0 md:my-0 md:rounded-none md:border-x-0 md:border-t-0 md:border-b md:border-line/40 md:bg-none lg:px-8 xl:px-10 md:py-14 max-w-[88rem] md:mx-auto overflow-hidden">
      <div className={`flex flex-col gap-3 lg:flex-row lg:items-end lg:justify-between mb-4 md:mb-8 transition-all duration-700 ease-out transform ${
        isInView ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-8'
      }`}>
        <div>
          <div className="flex items-center justify-between gap-3">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-[#FF9F00] md:bg-transparent px-2.5 md:px-0 py-0.5 text-[10px] md:text-[11px] font-bold uppercase tracking-[0.16em] text-slate-950 md:text-muted">
              ✦ Featured Picks
            </span>
            <Link to="/shop" className="md:hidden text-xs font-bold text-[#B45309]">
              See all →
            </Link>
          </div>
          <h2 className="mt-1.5 md:mt-2 font-serif text-xl sm:text-[2rem] lg:text-[2.25rem] font-semibold md:font-medium text-forest">
            Handpicked from the Himalayas
          </h2>
          <p className="hidden md:block mt-1.5 max-w-2xl text-xs sm:text-sm text-ink/75 leading-relaxed">
            Discover authentic Himalayan products crafted by local artisans, from cozy handlooms to pure mountain honey.
          </p>
        </div>

        {/* 4 Value Badges & Carousel Controls matching reference screenshot */}
        <div className="flex flex-wrap items-center gap-3 sm:gap-4 shrink-0">
          <div className="hidden sm:flex items-center gap-3 xl:gap-4">
            <div
              className={`group/badge flex items-center gap-2 cursor-default transition-all duration-500 ease-out transform hover:-translate-y-1 ${
                isInView ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-6'
              }`}
              style={{ transitionDelay: isInView ? '100ms' : '0ms' }}
            >
              <div className="flex h-9 w-9 items-center justify-center rounded-full bg-sand/60 border border-[#D5CCC0] text-forest transition-all duration-300 group-hover/badge:scale-110 group-hover/badge:bg-terra/10 group-hover/badge:border-terra/50 group-hover/badge:text-terra group-hover/badge:shadow-sm">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" className="h-4 w-4 transition-transform duration-300 group-hover/badge:scale-105" aria-hidden>
                  <path d="m8 3 4 8 5-5 5 15H2L8 3z" strokeWidth="1.6" strokeLinejoin="round" />
                </svg>
              </div>
              <div className="text-[11px] font-medium leading-tight text-ink/80">
                <span className="block font-semibold text-forest">Authentic</span>
                <span>Himachal</span>
              </div>
            </div>

            <div
              className={`group/badge flex items-center gap-2 cursor-default transition-all duration-500 ease-out transform hover:-translate-y-1 ${
                isInView ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-6'
              }`}
              style={{ transitionDelay: isInView ? '180ms' : '0ms' }}
            >
              <div className="flex h-9 w-9 items-center justify-center rounded-full bg-sand/60 border border-[#D5CCC0] text-forest transition-all duration-300 group-hover/badge:scale-110 group-hover/badge:bg-terra/10 group-hover/badge:border-terra/50 group-hover/badge:text-terra group-hover/badge:shadow-sm">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" className="h-4 w-4 transition-transform duration-300 group-hover/badge:scale-105" aria-hidden>
                  <path d="M12 2a10 10 0 0 1 10 10c0 5.523-4.477 10-10 10S2 17.523 2 12A10 10 0 0 1 12 2Z" strokeWidth="1.6" />
                  <path d="M12 6c-3.314 0-6 2.686-6 6 0 2.21 1.79 4 4 4 1.5 0 2.5-1 3-2" strokeWidth="1.6" strokeLinecap="round" />
                </svg>
              </div>
              <div className="text-[11px] font-medium leading-tight text-ink/80">
                <span className="block font-semibold text-forest">Supports</span>
                <span>Local Artisans</span>
              </div>
            </div>

            <div
              className={`group/badge flex items-center gap-2 cursor-default transition-all duration-500 ease-out transform hover:-translate-y-1 ${
                isInView ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-6'
              }`}
              style={{ transitionDelay: isInView ? '260ms' : '0ms' }}
            >
              <div className="flex h-9 w-9 items-center justify-center rounded-full bg-sand/60 border border-[#D5CCC0] text-forest transition-all duration-300 group-hover/badge:scale-110 group-hover/badge:bg-terra/10 group-hover/badge:border-terra/50 group-hover/badge:text-terra group-hover/badge:shadow-sm">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" className="h-4 w-4 transition-transform duration-300 group-hover/badge:scale-105" aria-hidden>
                  <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" strokeWidth="1.6" />
                </svg>
              </div>
              <div className="text-[11px] font-medium leading-tight text-ink/80">
                <span className="block font-semibold text-forest">Pure &</span>
                <span>Natural</span>
              </div>
            </div>

            <div
              className={`group/badge flex items-center gap-2 cursor-default transition-all duration-500 ease-out transform hover:-translate-y-1 ${
                isInView ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-6'
              }`}
              style={{ transitionDelay: isInView ? '340ms' : '0ms' }}
            >
              <div className="flex h-9 w-9 items-center justify-center rounded-full bg-sand/60 border border-[#D5CCC0] text-forest transition-all duration-300 group-hover/badge:scale-110 group-hover/badge:bg-terra/10 group-hover/badge:border-terra/50 group-hover/badge:text-terra group-hover/badge:shadow-sm">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" className="h-4 w-4 transition-transform duration-300 group-hover/badge:scale-105" aria-hidden>
                  <path d="M19 14c1.49-1.46 3-3.21 3-5.5A5.5 5.5 0 0 0 16.5 3c-1.76 0-3 .5-4.5 2-1.5-1.5-2.74-2-4.5-2A5.5 5.5 0 0 0 2 8.5c0 2.3 1.5 4.05 3 5.5l7 7Z" strokeWidth="1.6" />
                </svg>
              </div>
              <div className="text-[11px] font-medium leading-tight text-ink/80">
                <span className="block font-semibold text-forest">Sustainable</span>
                <span>Choices</span>
              </div>
            </div>
          </div>

          {/* Carousel Arrows */}
          <div className="hidden sm:flex items-center gap-2">
            <button
              type="button"
              onClick={() => scroll('left')}
              className="group flex h-9 w-9 items-center justify-center rounded-full border border-line bg-surface text-ink/80 hover:bg-paper hover:text-forest hover:-translate-y-0.5 hover:shadow-sm active:scale-95 transition-all duration-200 shadow-2xs"
              aria-label="Scroll featured products left"
            >
              <svg viewBox="0 0 20 20" fill="currentColor" className="h-4 w-4 transition-transform duration-200 group-hover:-translate-x-0.5" aria-hidden>
                <path fillRule="evenodd" d="M12.79 5.23a.75.75 0 01-.02 1.06L8.832 10l3.938 3.71a.75.75 0 11-1.04 1.08l-4.5-4.25a.75.75 0 010-1.08l4.5-4.25a.75.75 0 011.06.02z" clipRule="evenodd" />
              </svg>
            </button>
            <button
              type="button"
              onClick={() => scroll('right')}
              className="group flex h-9 w-9 items-center justify-center rounded-full border border-line bg-surface text-ink/80 hover:bg-paper hover:text-forest hover:-translate-y-0.5 hover:shadow-sm active:scale-95 transition-all duration-200 shadow-2xs"
              aria-label="Scroll featured products right"
            >
              <svg viewBox="0 0 20 20" fill="currentColor" className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-0.5" aria-hidden>
                <path fillRule="evenodd" d="M7.21 14.77a.75.75 0 01.02-1.06L11.168 10 7.23 6.29a.75.75 0 111.04-1.08l4.5 4.25a.75.75 0 010 1.08l-4.5 4.25a.75.75 0 01-1.06-.02z" clipRule="evenodd" />
              </svg>
            </button>
          </div>
        </div>
      </div>

      {/* Himalayan Provenance Marquee Ribbon (Desktop only) */}
      <div className={`hidden md:block relative mb-6 overflow-hidden rounded-lg border border-line/60 bg-gradient-to-r from-sand/40 via-paper to-sand/40 py-2.5 shadow-2xs transition-all duration-700 ease-out transform ${
        isInView ? 'opacity-100 translate-y-0 scale-100' : 'opacity-0 translate-y-6 scale-[0.98]'
      }`} style={{ transitionDelay: isInView ? '250ms' : '0ms' }}>
        <div className="animate-marquee select-none flex items-center">
          <div className="flex items-center gap-8 sm:gap-12 shrink-0 pr-8 sm:pr-12 text-[10.5px] sm:text-xs font-semibold tracking-[0.16em] uppercase text-forest">
            {FEATURED_PROVENANCE_ITEMS.map((item, idx) => (
              <span key={`s4-ribbon-a-${idx}`} className="flex items-center gap-2.5 whitespace-nowrap">
                <span className="text-terra">✦</span>
                <span>{item}</span>
              </span>
            ))}
          </div>
          <div className="flex items-center gap-8 sm:gap-12 shrink-0 pr-8 sm:pr-12 text-[10.5px] sm:text-xs font-semibold tracking-[0.16em] uppercase text-forest" aria-hidden="true">
            {FEATURED_PROVENANCE_ITEMS.map((item, idx) => (
              <span key={`s4-ribbon-b-${idx}`} className="flex items-center gap-2.5 whitespace-nowrap">
                <span className="text-terra">✦</span>
                <span>{item}</span>
              </span>
            ))}
          </div>
        </div>
      </div>

      {products.length ? (
        <div
          ref={scrollRef}
          className="no-scrollbar -mx-1 flex snap-x snap-mandatory gap-2.5 overflow-x-auto px-1 pb-2 sm:mx-0 sm:px-0 sm:gap-6 sm:scroll-smooth pt-1"
          style={{ scrollbarWidth: 'none', msOverflowStyle: 'none' }}
        >
          {products.map((product, index) => (
            <div
              key={product.id}
              className={`w-[168px] min-w-[168px] shrink-0 snap-start sm:w-[280px] lg:w-[300px] flex transition-all duration-500 ease-out transform ${
                isInView ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-8'
              }`}
              style={{ transitionDelay: isInView ? `${300 + (index % 6) * 80}ms` : '0ms' }}
            >
              <ProductCard product={product} priority={index < 4} showAddToCart />
            </div>
          ))}
        </div>
      ) : (
        <EmptyState
          title="No featured listings yet"
          body="Products will appear here once approved by administrators."
        />
      )}
    </section>
  );
}

function BestsellersSection({ bestsellers }: { bestsellers: HomeResponse['bestsellers'] }) {
  const { ref: sectionRef, isInView } = useInView<HTMLElement>({ threshold: 0.02, rootMargin: '80px 0px' });
  if (!bestsellers.length) return null;

  return (
    <section ref={sectionRef} className="mx-3 my-3 rounded-2xl border border-rose-200/70 mobile-rose-wash p-4 md:mx-0 md:my-0 md:rounded-none md:border-x-0 md:border-t-0 md:border-b md:border-line md:bg-none md:bg-surface md:py-14 overflow-hidden">
      <div className={`mx-auto max-w-[88rem] md:px-6 lg:px-8 xl:px-10 transition-all duration-700 ease-out transform ${
        isInView ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-8'
      }`}>
        <div className="mb-4 sm:mb-6 flex items-end justify-between gap-4">
          <div>
            <p className="inline-flex items-center gap-1 rounded-full bg-rose-700 md:bg-transparent px-2.5 md:px-0 py-0.5 text-[10px] md:text-[10.5px] font-bold uppercase tracking-[0.18em] text-white md:text-[#9E472A]">
              Trending Now
            </p>
            <h2 className="mt-1.5 md:mt-2 font-serif text-xl font-semibold md:font-normal sm:text-[2rem] text-forest">Bestsellers right now</h2>
            <p className="hidden md:block mt-1 text-xs text-muted">Ranked by paid units sold in the last 90 days.</p>
          </div>
          <Link to="/shop?sort=popular" className="shrink-0 text-xs font-bold text-[#0F766E] md:text-forest underline underline-offset-4 hover:text-terra">
            Shop all →
          </Link>
        </div>

        <div className="no-scrollbar -mx-1 flex snap-x snap-mandatory gap-2.5 overflow-x-auto px-1 pb-1 md:mx-0 md:grid md:grid-cols-4 md:gap-6 md:overflow-visible md:px-0">
          {bestsellers.map((item, index) => (
            <div
              key={item.id ?? item.slug}
              className={`w-[168px] shrink-0 snap-start md:w-auto flex flex-col transition-all duration-500 ease-out transform ${
                isInView ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-6'
              }`}
              style={{ transitionDelay: isInView ? `${(index % 4) * 60}ms` : '0ms' }}
            >
              <div className="mb-1.5 flex items-center justify-between gap-1 text-[10px] font-semibold">
                <span className="rounded-full bg-[#172321] px-2 py-0.5 uppercase tracking-wider text-white">
                  #{index + 1} Best
                </span>
                <span className="rounded-full bg-emerald-100 px-2 py-0.5 font-bold text-emerald-800 tabular-nums">
                  {item.unitsSold} sold
                </span>
              </div>
              <div className="flex flex-1 [&>article]:w-full">
                <ProductCard product={item} showAddToCart />
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

function NewArrivalsSection({ products }: { products: ProductSummary[] }) {
  if (!products.length) return null;

  return (
    <section className="mx-3 my-3 rounded-2xl border border-indigo-200/70 mobile-indigo-wash p-4 md:mx-auto md:my-0 md:max-w-[88rem] md:rounded-none md:border-x-0 md:border-t-0 md:border-b md:border-line/40 md:bg-none md:px-6 lg:px-8 xl:px-10 md:py-14">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between mb-5 md:mb-8">
        <div>
          <div className="flex items-center gap-3">
            <span className="inline-flex items-center rounded-full bg-indigo-700 md:bg-transparent px-2.5 md:px-0 py-0.5 text-[10px] md:text-[11px] font-bold uppercase tracking-[0.18em] text-white md:text-[#9E472A]">
              Fresh Harvest &amp; Craft
            </span>
            <span className="hidden md:block h-px w-8 bg-line" aria-hidden />
          </div>
          <h2 className="mt-1.5 md:mt-2 font-serif text-xl sm:text-[2rem] lg:text-[2.25rem] font-semibold md:font-medium text-forest">
            New Arrivals from the Valleys
          </h2>
          <p className="hidden md:block mt-1.5 max-w-2xl text-xs sm:text-sm text-ink/75 leading-relaxed">
            Recently reviewed batches dispatched directly from small workshops and family orchards across Himachal.
          </p>
        </div>
        <Link
          to="/shop?sort=newest"
          className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-bold md:font-semibold text-[#0F766E] md:text-forest underline underline-offset-4 hover:text-terra shrink-0"
        >
          <span>View all new arrivals</span>
          <span aria-hidden>&rarr;</span>
        </Link>
      </div>

      <ProductGrid products={products.slice(0, 8)} showAddToCart />
    </section>
  );
}

function CatalogShowcaseSection({
  products,
  categories,
  totalCount,
}: {
  products: ProductSummary[];
  categories: Category[];
  totalCount?: number;
}) {
  const [selectedCategory, setSelectedCategory] = useState<string>('all');

  const filteredProducts = useMemo(() => {
    if (selectedCategory === 'all') return products;
    return products.filter((p) => p.categorySlug === selectedCategory);
  }, [products, selectedCategory]);

  if (!products.length) return null;

  return (
    <section className="mx-3 my-3 rounded-2xl border border-slate-200/80 bg-white p-4 md:mx-auto md:my-0 md:max-w-[88rem] md:rounded-none md:border-x-0 md:border-t-0 md:border-b md:border-line/40 md:bg-[#FAF7F2]/60 md:px-6 lg:px-8 xl:px-10 md:py-16">
      <div className="flex flex-col gap-3 lg:flex-row lg:items-end lg:justify-between mb-4 md:mb-8">
        <div>
          <div className="flex items-center justify-between gap-3">
            <span className="inline-flex items-center rounded-full bg-emerald-100 md:bg-transparent px-2.5 md:px-0 py-0.5 text-[10px] md:text-[11px] font-bold uppercase tracking-[0.18em] text-emerald-900 md:text-forest">
              Direct from Makers
            </span>
            <Link to="/shop" className="md:hidden text-xs font-bold text-[#0F766E]">
              {totalCount ? `All ${totalCount} →` : 'View all →'}
            </Link>
          </div>
          <h2 className="mt-1.5 md:mt-2 font-serif text-xl sm:text-[2.2rem] lg:text-[2.5rem] font-semibold md:font-medium text-forest">
            Explore Our Listed Collection
          </h2>
          <p className="hidden md:block mt-1.5 max-w-2xl text-xs sm:text-sm text-ink/75 leading-relaxed">
            Authentic mountain produce, handlooms, and traditional crafts &mdash; verified origin, fair pricing, and direct artisan dispatch.
          </p>
        </div>

        <LinkButton to="/shop" variant="secondary" size="md" className="hidden md:inline-flex shrink-0">
          {totalCount ? `View all ${totalCount} products` : 'View all products'} &rarr;
        </LinkButton>
      </div>

      {/* Category Filter Tabs */}
      <div className="no-scrollbar -mx-1 overflow-x-auto px-1 pb-2 mb-4 md:mb-8 sm:mx-0 sm:px-0">
        <div className="flex min-w-max items-center gap-2">
          <button
            type="button"
            onClick={() => setSelectedCategory('all')}
            className={`inline-flex min-h-10 sm:min-h-9 items-center gap-2 rounded-full border px-3.5 text-xs font-semibold transition-all ${
              selectedCategory === 'all'
                ? 'border-[#0A4D47] md:border-forest bg-[#0A4D47] md:bg-forest text-white md:text-paper shadow-xs'
                : 'border-slate-200 md:border-line bg-slate-50 md:bg-surface text-ink/80 hover:border-forest/40 hover:bg-paper'
            }`}
          >
            <span>All Goods</span>
            <span
              className={`rounded-full px-1.5 py-0.5 font-mono text-[10px] ${
                selectedCategory === 'all' ? 'bg-black/25 text-white' : 'bg-forest/[0.06] text-muted'
              }`}
            >
              {products.length}
            </span>
          </button>

          {categories.map((cat) => {
            const count = products.filter((p) => p.categorySlug === cat.slug).length;
            if (count === 0) return null;
            const isSelected = selectedCategory === cat.slug;
            return (
              <button
                key={cat.id}
                type="button"
                onClick={() => setSelectedCategory(cat.slug)}
                className={`inline-flex min-h-10 sm:min-h-9 items-center gap-2 rounded-full border px-3.5 text-xs font-medium transition-all ${
                  isSelected
                    ? 'border-[#0F766E] md:border-forest bg-[#0F766E] md:bg-forest font-semibold text-white md:text-paper shadow-xs'
                    : 'border-slate-200 md:border-line bg-slate-50 md:bg-surface text-ink/80 hover:border-forest/40 hover:bg-paper'
                }`}
              >
                <span>{cat.name}</span>
                <span
                  className={`rounded-full px-1.5 py-0.5 font-mono text-[10px] ${
                    isSelected ? 'bg-white/20 text-white' : 'bg-forest/[0.06] text-muted'
                  }`}
                >
                  {count}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Products Grid */}
      {filteredProducts.length ? (
        <ProductGrid products={filteredProducts} showAddToCart />
      ) : (
        <div className="py-12 text-center text-muted text-sm">
          No items found in this category preview.{' '}
          <Link to={`/categories/${encodeURIComponent(selectedCategory)}`} className="text-forest underline font-semibold">
            View full shelf in shop &rarr;
          </Link>
        </div>
      )}

      {/* Banner / Prompt leading to /shop (Desktop only; compact CTA already shown on mobile) */}
      <div className="hidden md:flex mt-12 rounded-xl border border-line bg-surface p-6 sm:p-8 flex-col sm:flex-row items-center justify-between gap-5 text-center sm:text-left shadow-2xs">
        <div>
          <h3 className="font-serif text-xl sm:text-2xl text-forest font-medium">Looking for something specific?</h3>
          <p className="mt-1 text-xs sm:text-sm text-ink/75 max-w-xl">
            Browse our complete catalogue of handloom woolens, orthodox teas, cold-pressed oils, wild honey, and mountain woodcraft.
          </p>
        </div>
        <LinkButton to="/shop" variant="terra" size="lg" className="shrink-0 shadow-sm">
          Browse All Products &rarr;
        </LinkButton>
      </div>
    </section>
  );
}

export function HomePage() {
  const home = useQuery({
    queryKey: ['home'],
    queryFn: () => api<HomeResponse>('/home'),
    staleTime: 60_000,
    retry: 3,
    retryDelay: (attempt) => Math.min(1000 * 2 ** attempt, 4000),
  });

  usePageMeta({
    title: MARKETPLACE_HOME_TITLE,
    description: MARKETPLACE_HOME_DESCRIPTION,
    canonicalPath: '/',
    jsonLd: {
      '@context': 'https://schema.org',
      '@graph': [
        {
          '@type': 'Organization',
          '@id': 'https://www.dearhills.in/#organization',
          name: BRAND_NAME,
          alternateName: [...BRAND_ALTERNATE_NAMES],
          url: 'https://www.dearhills.in',
          logo: {
            '@type': 'ImageObject',
            url: 'https://www.dearhills.in/favicon-192x192.png',
            width: 192,
            height: 192,
          },
          description: MARKETPLACE_HOME_DESCRIPTION,
          address: {
            '@type': 'PostalAddress',
            addressRegion: 'Himachal Pradesh',
            addressCountry: 'IN',
          },
        },
        {
          '@type': 'WebSite',
          '@id': 'https://www.dearhills.in/#website',
          url: 'https://www.dearhills.in',
          name: BRAND_NAME,
          alternateName: [...BRAND_ALTERNATE_NAMES],
          publisher: {
            '@id': 'https://www.dearhills.in/#organization',
          },
          potentialAction: {
            '@type': 'SearchAction',
            target: {
              '@type': 'EntryPoint',
              urlTemplate: 'https://www.dearhills.in/shop?q={search_term_string}',
            },
            'query-input': 'required name=search_term_string',
          },
        },
      ],
    },
  });

  const homeData = home.data;
  const allHomeProducts = useMemo(() => {
    if (!homeData) return [];
    const map = new Map<string, ProductSummary>();
    for (const p of homeData.catalogPreview ?? []) map.set(p.id, p);
    for (const p of homeData.featured) map.set(p.id, p);
    for (const p of homeData.newArrivals) map.set(p.id, p);
    for (const p of homeData.gifting) map.set(p.id, p);
    for (const p of homeData.handmade ?? []) map.set(p.id, p);
    return Array.from(map.values());
  }, [homeData]);

  const data = home.data;
  const content = data?.content.homepage;

  return (
    <div className="w-full">
      {/* Mobile-first Quick Category Icon Strip (Flipkart style) */}
      <MobileQuickCategoryStrip />

      {/* 1. Cinematic Hero section — mounts immediately without waiting on /api/home */}
      <CinematicHero />

      {/* Mobile Assurance Badges Bar */}
      <section aria-label="Marketplace promises" className="md:hidden mx-3 mt-3 grid grid-cols-3 gap-2">
        <Link to="/gi-tagged" className="flex flex-col items-center justify-center rounded-xl border border-emerald-200 bg-emerald-50 px-2 py-2.5 text-center shadow-2xs">
          <span className="text-xs font-bold text-emerald-900">✓ Origin Verified</span>
          <span className="mt-0.5 text-[9.5px] text-emerald-800">GI &amp; Maker Proof</span>
        </Link>
        <Link to="/shop" className="flex flex-col items-center justify-center rounded-xl border border-amber-200 bg-amber-50 px-2 py-2.5 text-center shadow-2xs">
          <span className="text-xs font-bold text-amber-950">🚚 Free Delivery</span>
          <span className="mt-0.5 text-[9.5px] text-amber-900">Orders ₹699+</span>
        </Link>
        <Link to="/makers" className="flex flex-col items-center justify-center rounded-xl border border-indigo-200 bg-indigo-50 px-2 py-2.5 text-center shadow-2xs">
          <span className="text-xs font-bold text-indigo-950">🏔️ Direct Craft</span>
          <span className="mt-0.5 text-[9.5px] text-indigo-900">Zero Middlemen</span>
        </Link>
      </section>

      {home.isLoading ? (
        <div
          className="mx-auto max-w-[88rem] px-4 py-8 sm:px-6 lg:px-8 xl:px-10 space-y-10 min-h-[55vh]"
          aria-busy="true"
          aria-label="Loading storefront shelves"
        >
          <span className="sr-only">Gathering Himalayan shelves…</span>
          <div className="flex gap-3 overflow-hidden md:grid md:grid-cols-4 md:gap-5">
            {Array.from({ length: 4 }).map((_, i) => (
              <div key={i} className="h-32 w-[160px] min-[375px]:w-[178px] md:w-auto shrink-0 rounded-xl bg-sand/50 animate-pulse motion-reduce:animate-none" />
            ))}
          </div>
          <div className="grid grid-cols-2 gap-3 sm:gap-6 md:grid-cols-4">
            {Array.from({ length: 4 }).map((_, i) => (
              <div key={i} className="space-y-2.5 rounded-xl border border-line/50 bg-white p-2.5">
                <div className="aspect-[4/4.6] w-full rounded-lg bg-sand/45 animate-pulse motion-reduce:animate-none" />
                <div className="h-3 w-2/3 rounded bg-sand/60 animate-pulse motion-reduce:animate-none" />
                <div className="h-4 w-5/6 rounded bg-sand/60 animate-pulse motion-reduce:animate-none" />
                <div className="h-10 w-full rounded bg-sand/45 animate-pulse motion-reduce:animate-none" />
              </div>
            ))}
          </div>
        </div>
      ) : home.isError || !data || !content ? (
        <div className="mx-auto max-w-3xl px-5 py-16">
          <ErrorState
            title="The storefront could not load"
            body="Please ensure the API server is active and reachable."
            onRetry={() => void home.refetch()}
            isRetrying={home.isFetching}
            showReload
          />
        </div>
      ) : (
        <>

      {/* Mobile Compact Live Offer Strip (only when an active DB campaign exists; never displays seasonal fallback clutter) */}
      {data.campaign && data.campaign.status === 'active' ? (
        <div className="md:hidden mx-3 mt-3">
          <Link
            to={`/offers/${data.campaign.slug}`}
            className="flex items-center justify-between gap-3 rounded-2xl bg-gradient-to-r from-[#FF6B35] via-[#F97316] to-[#F59E0B] px-4 py-3.5 text-white shadow-sm"
          >
            <div className="min-w-0">
              <p className="text-[9.5px] font-extrabold uppercase tracking-[0.2em] text-amber-100">Limited Seasonal Offer</p>
              <p className="truncate font-serif text-lg font-bold text-white">{data.campaign.name}</p>
            </div>
            <span className="shrink-0 rounded-xl bg-white px-3 py-1.5 text-xs font-extrabold text-[#EA580C] shadow-xs">
              {data.campaign.maxDiscountPercent > 0 ? `Up to ${data.campaign.maxDiscountPercent}% OFF →` : 'Explore →'}
            </span>
          </Link>
        </div>
      ) : null}

      {/* 2. Desktop Seasonal Campaign Banner */}
      <div className="hidden md:block py-4 sm:py-6 bg-[#FAF5EE] border-b border-line/60">
        <CampaignBanner
          campaign={
            data.campaign?.posterUrl
              ? data.campaign
              : {
                  id: 'cmp_christmas_2026',
                  name: 'Dear Hills Christmas Campaign',
                  slug: 'christmas-craft-shine',
                  description:
                    'This Christmas, Let Your Craft Shine. Join Dear Hills and showcase your handmade creations, local products and more to a wider audience.',
                  posterUrl: '/images/campaigns/dearhills-christmas-campaign-1672.webp',
                  posterAlt:
                    'Dear Hills Christmas Campaign — This Christmas, Let Your Craft Shine. Join Dear Hills and showcase your handmade creations, local products and more to a wider audience. Become a Seller.',
                  status: 'active',
                  startsAt: null,
                  endsAt: null,
                  maxDiscountBp: 3000,
                  maxDiscountPercent: 30,
                  productCount: 5,
                }
          }
        />
      </div>

      {/* 3. Shop by collection */}
      <CategoryCollectionSection categories={data.categories} />

      {/* 4. Featured products: handpicked from the Himalayas */}
      <FeaturedProductsSection products={data.featured} />

      {/* 5. Direct from Himachal: Explore Our Listed Collection */}
      <CatalogShowcaseSection products={allHomeProducts} categories={data.categories} totalCount={data.counts.products} />

      {/* 6. Fresh from the workshops: New Arrivals */}
      <NewArrivalsSection products={data.newArrivals} />

      {/* 7. Real bestsellers from paid orders */}
      <BestsellersSection bestsellers={data.bestsellers} />

      {/* 6. Meet the makers */}
      <MakersCelebrationSection makers={data.makers} totalCount={data.counts.sellers} />

      {/* 7. Discover the mountains (Desktop editorial showcase) */}
      <div className="hidden md:block">
        <MountainStorySection />
      </div>

      {/* 8. Atmospheric interlude (Desktop editorial interlude) */}
      <div className="hidden md:block">
        <MountainInterludeSection />
      </div>

      {/* 9. Gifting & seasonal collections */}
      <GiftingSection gifting={data.gifting} content={content} />

      {/* 10. Handmade Crafts section */}
      <HandmadeSection products={data.handmade ?? []} />

      {/* 11. Our promise & verification principles (Desktop essay; compact trust link on mobile) */}
      <div className="hidden md:block">
        <SourcingStandardSection />
      </div>

      {/* Verified Customer Reviews */}
      {data.reviews.length ? (
        <section className="mx-3 my-3 rounded-2xl border border-slate-200/80 bg-white p-4 md:mx-0 md:my-0 md:rounded-none md:border-x-0 md:border-t-0 md:border-b md:border-line md:bg-surface md:py-20">
          <div className="mx-auto max-w-[88rem] md:px-8 lg:px-10 xl:px-12">
            <SectionHeading eyebrow="Verified Purchases Only" title="Notes from Customers" className="mb-4 md:mb-8" />
            <div className="no-scrollbar -mx-1 flex snap-x snap-mandatory gap-3 overflow-x-auto px-1 pb-1 sm:mx-0 sm:grid sm:grid-cols-3 sm:gap-8 sm:overflow-visible sm:px-0">
              {data.reviews.map((review) => (
                <blockquote key={review.id} className="w-[260px] shrink-0 snap-start rounded-xl border border-emerald-100 bg-emerald-50/40 p-4 sm:w-auto sm:rounded-none sm:border-x-0 sm:border-b-0 sm:border-t sm:border-line/80 sm:bg-transparent sm:px-0 sm:pt-5 sm:pb-0">
                  <p className="text-[12px] tracking-[0.16em] text-emerald-800 sm:text-[#9E472A]" aria-label={`${review.rating} of 5 stars`}>
                    {'★'.repeat(review.rating)}
                    <span className="text-sand/70">{'★'.repeat(5 - review.rating)}</span>
                  </p>
                  <p className="mt-2.5 font-serif text-[14.5px] sm:text-[15px] leading-relaxed text-ink/85">“{review.body}”</p>
                  <footer className="mt-3 text-xs text-muted flex items-center justify-between gap-2">
                    <span className="font-semibold text-forest">{review.authorName}</span>
                    <Link to={`/shop/${review.productSlug}`} className="font-medium text-[#0F766E] sm:text-muted hover:text-terra underline truncate max-w-[140px]">
                      {review.productName}
                    </Link>
                  </footer>
                </blockquote>
              ))}
            </div>
          </div>
        </section>
      ) : null}

      {/* Mobile Compact Seller Callout */}
      <div className="md:hidden mx-3 my-3">
        <div className="mobile-header-gradient rounded-2xl p-4 text-white shadow-md">
          <div className="flex items-start justify-between gap-3">
            <div>
              <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-amber-200">For Himalayan Artisans</p>
              <h2 className="mt-1 font-serif text-xl font-semibold text-white">Craft or farm in the hills?</h2>
              <p className="mt-1 text-xs text-emerald-100">0% commission for 6 months · Direct doorstep pickup across the Himalayas.</p>
            </div>
          </div>
          <div className="mt-3 flex flex-wrap items-center gap-2.5">
            <Link
              to="/become-a-maker"
              className="inline-flex min-h-10 items-center rounded-xl bg-[#FF9F00] px-4 text-xs font-extrabold text-slate-950 shadow-sm"
            >
              Become a Maker →
            </Link>
            <Link
              to="/sourcing"
              className="inline-flex min-h-10 items-center rounded-xl border border-white/30 bg-white/10 px-3.5 text-xs font-semibold text-white"
            >
              How verification works
            </Link>
          </div>
        </div>
      </div>

      {/* Desktop Seller Application Callout Banner */}
      <div className="hidden md:block">
        <SellerBannerSection counts={data.counts} />
      </div>

      {/* Pan-Himalayan regional hubs & crafts links */}
      <section className="mx-3 my-3 rounded-2xl border border-slate-200/80 bg-white p-4 md:mx-auto md:my-0 md:max-w-[88rem] md:rounded-none md:border-0 md:bg-transparent md:px-8 md:pb-8 lg:px-10 xl:px-12">
        <div className="space-y-3 md:space-y-4 md:border-t md:border-line md:pt-6">
          <div className="flex flex-col md:flex-row md:flex-wrap md:items-center md:justify-between gap-3 md:gap-4">
            <div className="no-scrollbar flex items-center gap-2 overflow-x-auto pb-1 md:flex-wrap md:overflow-visible">
              <span className="shrink-0 text-[11px] uppercase tracking-wider text-[#0F766E] md:text-muted font-bold mr-1">Himalayan Regions:</span>
              {[
                { name: 'Himachal Pradesh', slug: 'himachal-pradesh' },
                { name: 'Uttarakhand', slug: 'uttarakhand' },
                { name: 'Jammu & Kashmir', slug: 'jammu-and-kashmir' },
                { name: 'Ladakh', slug: 'ladakh' },
                { name: 'Sikkim', slug: 'sikkim' },
                { name: 'Arunachal Pradesh', slug: 'arunachal-pradesh' },
                { name: 'Darjeeling & Kalimpong', slug: 'darjeeling-kalimpong' },
              ].map((hub) => (
                <Link key={hub.slug} to={`/regions/${hub.slug}`} className="shrink-0">
                  <Badge tone="forest" className="rounded-full px-3 py-1">{hub.name}</Badge>
                </Link>
              ))}
              {data.regions.map((region) => (
                <Link key={region.region} to={`/shop?region=${encodeURIComponent(region.region)}`} className="shrink-0">
                  <Badge tone="sand" className="rounded-full px-3 py-1">
                    {region.region} ({region.productCount})
                  </Badge>
                </Link>
              ))}
            </div>
            <div className="flex flex-wrap items-center gap-4">
              <Link to="/himalayan-handmade-products" className="link-underline text-xs font-bold uppercase tracking-wider text-forest">
                Himalayan Craft Index →
              </Link>
              <Link to="/gi-tagged" className="link-underline text-xs font-bold uppercase tracking-wider text-[#9E472A]">
                Verified GI Hub →
              </Link>
            </div>
          </div>
          <div className="no-scrollbar flex items-center gap-2 overflow-x-auto pb-1 text-xs text-muted md:flex-wrap md:overflow-visible">
            <span className="shrink-0 text-[11px] uppercase tracking-wider font-bold text-slate-600 md:text-muted mr-1">Crafts &amp; Guides:</span>
            <Link to="/crafts/pashmina-shawls" className="shrink-0 rounded-full border border-slate-200 bg-slate-50 px-2.5 py-1 md:border-0 md:bg-transparent md:p-0 hover:text-forest md:underline">Pashmina Shawls</Link>
            <span className="hidden md:inline">·</span>
            <Link to="/crafts/kullu-kinnauri-shawls" className="shrink-0 rounded-full border border-slate-200 bg-slate-50 px-2.5 py-1 md:border-0 md:bg-transparent md:p-0 hover:text-forest md:underline">Kullu &amp; Kinnauri Shawls</Link>
            <span className="hidden md:inline">·</span>
            <Link to="/crafts/himalayan-tea" className="shrink-0 rounded-full border border-slate-200 bg-slate-50 px-2.5 py-1 md:border-0 md:bg-transparent md:p-0 hover:text-forest md:underline">Himalayan Tea</Link>
            <span className="hidden md:inline">·</span>
            <Link to="/crafts/himalayan-honey" className="shrink-0 rounded-full border border-slate-200 bg-slate-50 px-2.5 py-1 md:border-0 md:bg-transparent md:p-0 hover:text-forest md:underline">Himalayan Honey</Link>
            <span className="hidden md:inline">·</span>
            <Link to="/crafts/aipan-art" className="shrink-0 rounded-full border border-slate-200 bg-slate-50 px-2.5 py-1 md:border-0 md:bg-transparent md:p-0 hover:text-forest md:underline">Aipan Art</Link>
            <span className="hidden md:inline">·</span>
              <Link to="/blog" className="link-underline text-xs font-bold uppercase tracking-wider text-forest">
                Mountain Journal &amp; Style Guides →
              </Link>
              <Link to="/guides" className="shrink-0 rounded-full border border-amber-200 bg-amber-50 px-2.5 py-1 md:border-0 md:bg-transparent md:p-0 hover:text-forest md:underline font-semibold text-amber-900 md:text-forest">
                Buying &amp; Craft Guides
              </Link>
          </div>
        </div>
      </section>

      {/* Section H: Closing Brand Moment (Desktop only) */}
      <div className="hidden md:block">
        <ClosingMomentSection />
      </div>
        </>
      )}
    </div>
  );
}
