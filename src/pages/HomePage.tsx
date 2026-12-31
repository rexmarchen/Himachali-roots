import { memo, useEffect, useMemo, useRef, useState } from 'react';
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
import { OrganicGiftingBanner } from '@/components/OrganicGiftingBanner';
import { NewYearOpeningExperience } from '@/components/NewYearOpeningExperience';
import { GiftSectionSnowExperience } from '@/components/GiftSectionSnowExperience';
import { HimalayanHorizonBackdrop } from '@/components/HimalayanAtmosphere';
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
  comboGifts?: ProductSummary[];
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
    body: 'Every listing names the reviewed seller storefront behind it. No anonymous aggregators and no hidden origin labels.',
  },
  {
    number: '02',
    title: 'Claims need evidence',
    body: 'Origin, material, and GI claims are checked before publication. Where documentation is missing, the claim is omitted.',
  },
  {
    number: '03',
    title: 'Honest shipping & pricing',
    body: 'Delivery fees, real India Post PIN checks, and carrier availability are disclosed before checkout.',
  },
  {
    number: '04',
    title: 'Craft & orchard clarity',
    body: 'We distinguish between verified Himachali orchard/artisan goods and curated Pan-India handmade partner pieces.',
  },
];

const HERO_SLIDES = [
  {
    id: 'himachali-cottage-sunrise',
    src: '/images/home/himalayan-cottage-sunrise-closing.jpg',
    srcSet:
      '/images/home/himalayan-cottage-sunrise-closing-640.webp 640w, /images/home/himalayan-cottage-sunrise-closing-1024.webp 1024w, /images/home/himalayan-cottage-sunrise-closing-1600.webp 1600w',
    preloadSrc: '/images/home/himalayan-cottage-sunrise-closing-1600.webp',
    mobilePreloadSrc: '/images/home/himalayan-cottage-sunrise-closing-1024.webp',
    objectPosition: '56% 38%',
    alt: 'Traditional Himachali stone-and-timber cottage overlooking terraced valleys, pine slopes, and snow-covered Himalayan peaks at golden sunrise',
    place: 'Tirthan & Kullu Valleys',
    caption: 'Sunlit mountain homes preserving generations of Himalayan craft',
  },
  {
    id: 'himalayan-morning-ridges',
    src: '/images/home/himalayan-ridges-morning.jpg',
    srcSet:
      '/images/home/himalayan-ridges-morning-720.webp 720w, /images/home/himalayan-ridges-morning-1100.webp 1100w, /images/home/himalayan-ridges-morning.webp 1376w',
    preloadSrc: '/images/home/himalayan-ridges-morning.webp',
    mobilePreloadSrc: '/images/home/himalayan-ridges-morning-1100.webp',
    objectPosition: '54% 32%',
    alt: 'Golden morning light illuminating layered mountain ridges and deodar pine forests in the Western Himalayas',
    place: 'Western Himalayan Ranges',
    caption: 'Soft dawn mist rising through ancient deodar pine forests',
  },
  {
    id: 'kinner-kailash-sunrise',
    src: '/images/home/snow-peaks-1800.jpg',
    srcSet:
      '/images/home/snow-peaks-720.webp 720w, /images/home/snow-peaks-1100.webp 1100w, /images/home/snow-peaks-1800.webp 1800w',
    preloadSrc: '/images/home/snow-peaks-1800.webp',
    mobilePreloadSrc: '/images/home/snow-peaks-1100.webp',
    objectPosition: '50% 42%',
    alt: 'Snow-capped Himalayan peaks and pine forests lit by golden sunrise in Kinnaur',
    place: 'Kinner Kailash Range, Kinnaur',
    caption: 'First light breaking over snow-covered Himalayan summits',
  },
  {
    id: 'kotgarh-apple-orchard',
    src: '/images/home/apple-orchard-1800.jpg',
    srcSet:
      '/images/home/apple-orchard-720.webp 720w, /images/home/apple-orchard-1100.webp 1100w, /images/home/apple-orchard-1800.webp 1800w',
    preloadSrc: '/images/home/apple-orchard-1800.webp',
    mobilePreloadSrc: '/images/home/apple-orchard-1100.webp',
    objectPosition: '50% 34%',
    alt: 'Sunlit Himachali apple orchard in Kotgarh with ripe red apples and snow-capped peaks behind',
    place: 'Kotgarh Valley, Shimla',
    caption: 'Sunlit apple orchards overlooking the Great Himalayan peaks',
  },
  {
    id: 'kalpa-dawn',
    src: '/images/home/kalpa-dawn-1800.jpg',
    srcSet:
      '/images/home/kalpa-dawn-720.webp 720w, /images/home/kalpa-dawn-1100.webp 1100w, /images/home/kalpa-dawn-1800.webp 1800w',
    preloadSrc: '/images/home/kalpa-dawn-1800.webp',
    mobilePreloadSrc: '/images/home/kalpa-dawn-1100.webp',
    objectPosition: '50% 50%',
    alt: 'Snow-covered Kinner Kailash peaks at dawn above Kalpa mountain village',
    place: 'Kalpa, Kinnaur',
    caption: 'Pristine dawn above the terraced villages of Kinnaur',
  },
];

const HERO_INTERVAL_MS = 6500;
const HERO_CROSSFADE_MS = 1550;

function HandDrawnHeartStroke({ className = '' }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 64 56"
      fill="none"
      className={className}
      aria-hidden="true"
    >
      <path
        d="M32 49.5C22.5 42.2 8.5 31.8 6.8 19.6 5.4 10.2 13.8 4.4 21.8 6.5c4.8 1.2 8.2 4.9 10.2 9.1 2-4.2 5.4-7.9 10.2-9.1 8-2.1 16.4 3.7 15 13.1-1.7 12.2-15.7 22.6-25.2 29.9Z"
        stroke="currentColor"
        strokeWidth="2.1"
        strokeLinecap="round"
        strokeLinejoin="round"
        className="animate-heart-draw"
      />
      <path
        d="M27.5 13.5c-2.8-2.9-7.1-4.1-10.7-2.6"
        stroke="#EBD6B8"
        strokeWidth="1.4"
        strokeLinecap="round"
        opacity="0.7"
      />
    </svg>
  );
}

function DelicateOutlineHeart({ className = 'h-4 w-4' }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" className={className} aria-hidden="true">
      <path
        d="M12 20.6 4.6 13.5a4.7 4.7 0 0 1 6.7-6.6l.7.8.7-.8a4.7 4.7 0 0 1 6.7 6.6L12 20.6Z"
        strokeWidth="1.65"
        strokeLinejoin="round"
      />
    </svg>
  );
}

const HeroEditorialContent = memo(function HeroEditorialContent() {
  return (
    <div className="min-w-0 animate-hero-fade-up">
      <div className="inline-flex items-center gap-2 rounded-full border border-[#FFFDF9]/35 bg-[#0D231C]/55 px-4 py-1.5 text-[10px] sm:text-[11px] font-semibold uppercase tracking-[0.2em] text-[#FFFDF9] shadow-xs backdrop-blur-sm">
        <span className="h-2 w-2 rounded-full bg-[#C96B45]" aria-hidden />
        <span>Indian Himalayan Marketplace</span>
      </div>

      <h1 className="mt-5 font-serif text-[2.45rem] min-[375px]:text-[2.75rem] sm:text-[3.4rem] md:text-[3.1rem] lg:text-[4.2rem] xl:text-[4.75rem] font-normal leading-[1.02] tracking-[-0.02em] !text-[#FFFDF9] [text-shadow:0_4px_24px_rgba(7,22,17,0.68),0_1px_4px_rgba(7,22,17,0.5)]">
        From the Himalayas,
        <span className="mt-1 flex flex-wrap items-center gap-x-3 font-normal italic text-[#F4D8B9]">
          <span>with heart.</span>
          <HandDrawnHeartStroke className="h-8 w-9 sm:h-10 sm:w-11 lg:h-12 lg:w-14 text-[#C96B45] shrink-0 drop-shadow-[0_2px_10px_rgba(0,0,0,0.45)]" />
        </span>
      </h1>

      <p className="mt-4 max-w-xl text-[14.5px] sm:text-[16px] lg:text-[17px] font-normal leading-[1.6] text-[#FFFDF9]/95 [text-shadow:0_2px_16px_rgba(7,22,17,0.75)]">
        Curated winter wool shawls, stoles, mufflers, traditional Himachali topis, crisp Kinnaur apples, Kangra Santra oranges, and Chamba Kagzi walnuts — direct from the makers to your doorstep.
      </p>

      <div className="mt-6 sm:mt-8 flex flex-wrap items-center gap-3.5">
        <LinkButton
          to="/shop"
          size="lg"
          className="btn-editorial-primary !rounded-full !border-[#C96B45] !bg-[#C96B45] !text-[#FFFDF9] hover:!bg-[#B35A36] hover:!border-[#B35A36] text-[13.5px] sm:text-[14.5px] font-semibold px-7 py-3 shadow-[0_12px_28px_-10px_rgba(201,107,69,0.7)]"
        >
          <span>Shop the Collection</span>
          <span aria-hidden className="ml-2 transition-transform">→</span>
        </LinkButton>

        <Link
          to="/makers"
          className="btn-editorial-secondary inline-flex min-h-11 sm:min-h-12 items-center justify-center gap-2 rounded-full border border-[#EBD6B8]/55 bg-[#0C221B]/55 px-6 py-2.5 text-[13.5px] sm:text-[14.5px] font-semibold text-[#FFFDF9] backdrop-blur-md transition-colors hover:border-[#F4D8B9] hover:bg-[#0C221B]/78"
        >
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" className="h-4 w-4 text-[#F4D8B9]" aria-hidden="true">
            <path d="M16 19v-1.5a3.5 3.5 0 0 0-3.5-3.5h-5A3.5 3.5 0 0 0 4 17.5V19" strokeLinecap="round" />
            <circle cx="10" cy="8.5" r="3" />
            <path d="M20 19v-1a3 3 0 0 0-2.2-2.9M15.5 5.8a3 3 0 0 1 0 5.4" strokeLinecap="round" />
          </svg>
          <span>Meet the Makers</span>
        </Link>
      </div>
    </div>
  );
});

function HimalayanHeroSection() {
  const [current, setCurrent] = useState(0);
  const [previous, setPrevious] = useState<number | null>(null);
  const [mountedSlides, setMountedSlides] = useState<number[]>(() => [0]);
  const [hovering, setHovering] = useState(false);
  const [manualPause, setManualPause] = useState(false);
  const backdropRef = useRef<HTMLDivElement>(null);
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

  useEffect(() => {
    const el = backdropRef.current;
    if (!el) return;
    if (reducedMotion) {
      el.style.transform = '';
      return;
    }
    let rafId = 0;
    const updateParallax = () => {
      rafId = 0;
      const y = -Math.min(12, Math.max(0, window.scrollY * 0.03));
      el.style.transform = `translate3d(0, ${y}px, 0) scale(1.02)`;
    };
    const onScroll = () => {
      if (!rafId) rafId = window.requestAnimationFrame(updateParallax);
    };
    updateParallax();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => {
      window.removeEventListener('scroll', onScroll);
      if (rafId) window.cancelAnimationFrame(rafId);
    };
  }, [reducedMotion]);

  // Clear previous stationary base layer cleanly once the 1.5s crossfade finishes
  useEffect(() => {
    if (previous === null) return;
    const timer = window.setTimeout(() => setPrevious(null), HERO_CROSSFADE_MS);
    return () => window.clearTimeout(timer);
  }, [previous, current]);

  // Defer mounting and preloading only the single next slide after primary LCP settles
  useEffect(() => {
    const nextIdx = (current + 1) % HERO_SLIDES.length;
    const delayMs = current === 0 ? 2200 : 250;
    const timer = window.setTimeout(() => {
      setMountedSlides((prev) => (prev.includes(nextIdx) ? prev : [...prev, nextIdx]));
      const target = HERO_SLIDES[nextIdx];
      const img = new Image();
      const useCompact = typeof window !== 'undefined' && window.innerWidth <= 900;
      img.src = useCompact ? target.mobilePreloadSrc : target.preloadSrc;
      if (typeof img.decode === 'function') {
        img.decode().catch(() => {});
      }
    }, delayMs);
    return () => window.clearTimeout(timer);
  }, [current]);

  const goTo = (index: number) => {
    const next = (index + HERO_SLIDES.length) % HERO_SLIDES.length;
    if (next === current) return;
    setMountedSlides((prev) => (prev.includes(next) ? prev : [...prev, next]));
    setPrevious(current);
    setCurrent(next);
  };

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
      className="relative isolate flex w-full flex-col justify-between overflow-hidden bg-[#10261F] text-[#FFFDF9] min-h-[calc(100svh-140px)] md:min-h-[calc(100svh-98px)] lg:min-h-[calc(100svh-99px)]"
      aria-roledescription="carousel"
      aria-label="Photographs from Himachal Pradesh and gifting showcase"
      onKeyDown={onKeyDown}
      onMouseEnter={() => setHovering(true)}
      onMouseLeave={() => setHovering(false)}
    >
      {/* Layer 1: Full-width Himalayan Landscape Slideshow */}
      <div ref={backdropRef} className="absolute inset-0 z-0 will-change-transform">
        {HERO_SLIDES.map((item, index) => {
          const isCurrent = index === current;
          const isPrevious = index === previous;
          if (!isCurrent && !isPrevious && !mountedSlides.includes(index)) {
            return null;
          }
          const layerClass = isCurrent
            ? `z-[2] opacity-100${previous !== null ? ' animate-hero-crossfade' : ''}`
            : isPrevious
              ? 'z-[1] opacity-100 pointer-events-none'
              : 'z-0 opacity-0 pointer-events-none';
          const imgClass = `block h-full w-full object-cover ${
            isCurrent && !reducedMotion
              ? `kenburns-active${!playing ? ' kenburns-paused' : ''}`
              : ''
          }`;

          return (
            <div
              key={item.id}
              aria-hidden={!isCurrent}
              className={`absolute inset-0 ${layerClass}`}
              style={{
                backgroundSize: 'cover',
                backgroundPosition: item.objectPosition,
              }}
            >
              {item.srcSet?.includes('.webp') ? (
                <picture className="block h-full w-full">
                  <source type="image/webp" srcSet={item.srcSet} sizes="100vw" />
                  <img
                    src={item.src}
                    alt={item.alt}
                    width={1920}
                    height={1080}
                    loading={isCurrent || isPrevious ? 'eager' : 'lazy'}
                    fetchPriority={isCurrent ? 'high' : 'low'}
                    decoding={isCurrent || isPrevious ? 'sync' : 'async'}
                    style={{ objectPosition: item.objectPosition }}
                    className={imgClass}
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
                  loading={isCurrent || isPrevious ? 'eager' : 'lazy'}
                  fetchPriority={isCurrent ? 'high' : 'low'}
                  decoding={isCurrent || isPrevious ? 'sync' : 'async'}
                  style={{ objectPosition: item.objectPosition }}
                  className={imgClass}
                />
              )}
            </div>
          );
        })}
      </div>

      {/* Layer 2: Cinematic Deep-Pine Left Scrim (keeps text crisp over every rotating slide while right sky glows) */}
      <div
        className="pointer-events-none absolute inset-0 z-10 hidden md:block"
        style={{
          background:
            'linear-gradient(90deg, rgba(8, 25, 20, 0.72) 0%, rgba(10, 29, 23, 0.44) 38%, rgba(10, 29, 23, 0.08) 64%, rgba(10, 29, 23, 0) 100%)',
        }}
        aria-hidden
      />
      <div
        className="pointer-events-none absolute inset-0 z-10 md:hidden"
        style={{
          background:
            'linear-gradient(180deg, rgba(8, 25, 20, 0.56) 0%, rgba(10, 29, 23, 0.34) 48%, rgba(10, 29, 23, 0.14) 75%, rgba(8, 25, 20, 0.48) 100%)',
        }}
        aria-hidden
      />

      {/* Layer 3: Foreground Content — Editorial Story + Organic Stitched Gifting Banner */}
      <div className="relative z-20 mx-auto my-auto grid w-full max-w-[88rem] items-center gap-6 px-4 pt-8 pb-4 sm:px-8 sm:pt-10 md:grid-cols-[minmax(0,1fr)_360px] md:gap-6 lg:grid-cols-[minmax(0,1.25fr)_440px] lg:gap-8 lg:px-10 xl:grid-cols-[minmax(0,1.32fr)_508px] xl:gap-10">
        <HeroEditorialContent />

        <div className="min-w-0 w-full md:self-center">
          <OrganicGiftingBanner />
        </div>
      </div>

      {/* Layer 4: Floating Dark-Pine Glass 4-Item Trust Capsule + Location/Dots + Organic Cream Wave */}
      <div className="relative z-20 mt-auto pt-4">
        <div className="mx-auto max-w-[88rem] px-4 sm:px-8 lg:px-10">
          {/* Sleek Floating Trust Capsule matching mockup */}
          <div className="mx-auto max-w-4xl rounded-2xl sm:rounded-full border border-[#EBD6B8]/28 bg-[#0C211B]/72 px-4 py-3 text-[#FFFDF9] shadow-[0_14px_34px_-12px_rgba(0,0,0,0.48)] backdrop-blur-md sm:px-7">
            <ul className="grid grid-cols-2 gap-x-4 gap-y-2.5 text-[11.5px] font-medium sm:flex sm:flex-wrap sm:items-center sm:justify-between sm:gap-y-2 sm:text-[12.5px]">
              <li className="inline-flex items-center gap-2">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" className="h-4 w-4 shrink-0 text-[#E8C77F]" aria-hidden="true">
                  <path d="m3 19 6.5-12 4.5 7.5 3-4.5L21 19H3Z" strokeLinejoin="round" />
                </svg>
                <span>Handmade with Love</span>
              </li>
              <li aria-hidden className="hidden h-4 w-px bg-[#EBD6B8]/25 sm:block" />
              <li className="inline-flex items-center gap-2">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" className="h-4 w-4 shrink-0 text-[#E8C77F]" aria-hidden="true">
                  <path d="M12 2.5 19.5 5.6v5.8c0 4.8-3.3 8.5-7.5 10.1-4.2-1.6-7.5-5.3-7.5-10.1V5.6L12 2.5Z" strokeLinejoin="round" />
                  <path d="m8.8 12 2.2 2.2 4.3-4.3" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
                <span>Authentic Himachali</span>
              </li>
              <li aria-hidden className="hidden h-4 w-px bg-[#EBD6B8]/25 sm:block" />
              <li className="inline-flex items-center gap-2">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" className="h-4 w-4 shrink-0 text-[#E8C77F]" aria-hidden="true">
                  <path d="M1 4h14v12H1zM15 8h4l3 3.5V16h-7V8Z" strokeLinejoin="round" />
                  <circle cx="5.5" cy="17.5" r="2" />
                  <circle cx="17.5" cy="17.5" r="2" />
                </svg>
                <span>Secure Shipping</span>
              </li>
              <li aria-hidden className="hidden h-4 w-px bg-[#EBD6B8]/25 sm:block" />
              <li className="inline-flex items-center gap-2">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" className="h-4 w-4 shrink-0 text-[#E8C77F]" aria-hidden="true">
                  <path d="M12 21c-4-4-7-7.5-7-11.5A4.5 4.5 0 0 1 12 6a4.5 4.5 0 0 1 7 3.5c0 4-3 7.5-7 11.5Z" strokeLinejoin="round" />
                </svg>
                <span>Supporting Local Artisans</span>
              </li>
            </ul>
          </div>

          {/* Slide Location & Controls sitting cleanly above the cream wave */}
          <div className="mt-2.5 flex flex-col gap-1.5 pb-1.5 sm:flex-row sm:items-center sm:justify-between md:pr-40 lg:pr-44">
            <div className="min-w-0 flex items-center gap-2">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" className="w-3.5 h-3.5 text-[#E8C77F] shrink-0 stroke-2" aria-hidden>
                <path d="M12 2C8.13 2 5 5.13 5 9c0 5.25 7 13 7 13s7-7.75 7-13c0-3.87-3.13-7-7-7z" strokeLinejoin="round" />
                <circle cx="12" cy="9" r="2.5" />
              </svg>
              <p className="truncate text-[11px] text-[#FFFDF9]/90 [text-shadow:0_1px_6px_rgba(0,0,0,0.65)]">
                <span className="font-serif text-[13px] font-medium text-[#FFFDF9]">{slide.place}</span>
                <span className="hidden sm:inline text-[#EBD6B8]/85"> · {slide.caption}</span>
              </p>
            </div>

            <div className="flex items-center justify-between sm:justify-end gap-2.5">
              <div className="flex items-center gap-1" aria-label="Choose a landscape slide">
                {HERO_SLIDES.map((item, index) => (
                  <button
                    key={item.id}
                    type="button"
                    aria-current={index === current ? 'true' : undefined}
                    aria-label={`${item.place}: ${item.caption}`}
                    onClick={() => goTo(index)}
                    className="group flex h-7 min-w-5 items-center justify-center px-0.5"
                  >
                    <span
                      className={`relative block h-[3px] overflow-hidden rounded-full transition-all duration-300 ${
                        index === current ? 'w-9 sm:w-11 bg-white/35' : 'w-4 bg-white/30 group-hover:bg-white/60'
                      }`}
                    >
                      {index === current ? (
                        <span
                          key={current}
                          className="hero-progress absolute inset-y-0 left-0 bg-[#E8C77F]"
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

              {!reducedMotion ? (
                <button
                  type="button"
                  onClick={() => setManualPause((value) => !value)}
                  aria-label={manualPause ? 'Resume landscape sequence' : 'Pause landscape sequence'}
                  aria-pressed={manualPause}
                  className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full border border-[#EBD6B8]/40 bg-[#0C211B]/55 text-[#FFFDF9]/90 backdrop-blur-xs transition-colors hover:border-[#E8C77F] hover:text-white"
                >
                  {manualPause ? (
                    <svg viewBox="0 0 16 16" fill="currentColor" className="h-2.5 w-2.5" aria-hidden>
                      <path d="M4 3l9 5-9 5V3z" />
                    </svg>
                  ) : (
                    <svg viewBox="0 0 16 16" fill="currentColor" className="h-2.5 w-2.5" aria-hidden>
                      <path d="M4 3h2.5v10H4V3zm5.5 0H12v10H9.5V3z" />
                    </svg>
                  )}
                </button>
              ) : null}
            </div>
          </div>
        </div>

        {/* Sculpted layered parchment wave divider flowing smoothly into Shop by Region */}
        <svg
          viewBox="0 0 1440 96"
          preserveAspectRatio="none"
          aria-hidden="true"
          className="block h-11 w-full sm:h-16 lg:h-[74px]"
        >
          <path
            d="M0 54 C210 10, 420 92, 700 44 C980 -2, 1200 76, 1440 28 L1440 96 L0 96 Z"
            fill="#FBF5EC"
            fillOpacity="0.42"
          />
          <path
            d="M0 38 C185 96, 375 8, 635 44 C895 80, 1105 4, 1315 36 C1375 45, 1414 38, 1440 26 L1440 96 L0 96 Z"
            fill="#FBF5EC"
          />
        </svg>
      </div>

      <p className="sr-only" aria-live="polite">
        {`${slide.place}. ${slide.caption}. Slide ${current + 1} of ${HERO_SLIDES.length}.`}
      </p>
    </section>
  );
}

const CATEGORY_VISUALS: Record<string, { image: string; tag: string }> = {
  'fruits-and-fresh-produce': { image: '/images/home/apple-orchard-720.webp', tag: 'Orchard Harvest' },
  'crafts-and-handicrafts': { image: '/images/handmade/pastel-crochet-bouquet.jpg', tag: 'Handmade' },
  'traditional-goods-and-essentials': { image: '/images/editorial-terrace.webp', tag: 'Himalayan' },
  'shawls-and-weaves': { image: '/images/own/dh-own-ows-01-1.jpg', tag: 'Winter Wraps' },
  'winter-accessories': { image: '/images/own/dh-own-cmm-04-1.jpg', tag: 'Mufflers' },
  'womens-winter-clothing': { image: '/images/select/dh-sel-wjk-08-1.jpg', tag: 'Winter Wear' },
  knitwear: { image: '/images/product-socks.webp', tag: 'Woollen Layers' },
  'tea-and-infusions': { image: '/images/product-tea.jpg', tag: 'Kangra Tea' },
  'pantry-and-preserves': { image: '/images/product-honey.jpg', tag: 'Mountain Honey' },
  'dry-fruit-and-nuts': { image: '/images/produce/akhroat.jpg', tag: 'Chamba Walnuts' },
  'caps-and-headwear': { image: '/images/select/dh-sel-gmk-05-1.jpg', tag: 'Himachali Topis' },
  'cold-pressed-oils': { image: '/images/product-oil.jpg', tag: 'Cold-Pressed' },
  gifting: { image: '/images/home/himalayan-gifting-banner-640.webp', tag: 'Curated Gifts' },
};

const FALLBACK_CATEGORY_SHOWCASE: Array<{
  slug: string;
  name: string;
  tag: string;
  image: string;
  productCount?: number;
}> = [
  { slug: 'fruits-and-fresh-produce', name: 'Fruits & Fresh Produce', tag: 'Orchard Harvest', image: '/images/home/apple-orchard-720.webp' },
  { slug: 'shawls-and-weaves', name: 'Shawls & Handlooms', tag: 'Winter Wraps', image: '/images/own/dh-own-ows-01-1.jpg' },
  { slug: 'crafts-and-handicrafts', name: 'Handmade Crafts & Handicrafts', tag: 'Handmade', image: '/images/handmade/pastel-crochet-bouquet.jpg' },
  { slug: 'dry-fruit-and-nuts', name: 'Dry Fruit & Nuts', tag: 'Chamba Walnuts', image: '/images/produce/akhroat.jpg' },
  { slug: 'winter-accessories', name: 'Winter Accessories', tag: 'Mufflers', image: '/images/own/dh-own-cmm-04-1.jpg' },
  { slug: 'womens-winter-clothing', name: "Women's Winter Clothing", tag: 'Winter Wear', image: '/images/select/dh-sel-wjk-08-1.jpg' },
  { slug: 'caps-and-headwear', name: 'Himachali Caps', tag: 'Himachali Topis', image: '/images/select/dh-sel-gmk-05-1.jpg' },
  { slug: 'gifting', name: 'Curated Gifting', tag: 'Curated Gifts', image: '/images/home/himalayan-gifting-banner-640.webp' },
];

const CURATED_MOODS = [
  {
    tag: 'From ₹145',
    title: 'Handmade Crochet & Gifts',
    desc: 'Everlasting rose bouquets, desk flower pots & keepsake hampers.',
    image: '/images/handmade/pastel-crochet-bouquet.jpg',
    to: '/categories/crafts-and-handicrafts',
  },
  {
    tag: 'From ₹216',
    title: 'Winter Shawls & Stoles',
    desc: 'Warm woven wraps, geometric borders & everyday winter layers.',
    image: '/images/own/dh-own-ows-01-1.jpg',
    to: '/categories/shawls-and-weaves',
  },
  {
    tag: 'From ₹274',
    title: 'Himachali Topis & Warmers',
    desc: 'Traditional patterned caps, wool mufflers & valley essentials.',
    image: '/images/select/dh-sel-gmk-05-1.jpg',
    to: '/categories/caps-and-headwear',
  },
  {
    tag: 'Direct Harvest',
    title: 'Apples, Citrus & Walnuts',
    desc: 'Kinnaur Royal Gala boxes, Kangra Santra & Chamba Kagzi nuts.',
    image: '/images/produce/apples.jpg',
    to: '/categories/fruits-and-fresh-produce',
  },
];

/* Editorial Scroll Entry: Deep Forest-Green Horizontal Category Band + 4-Card Mood Strip */
function ShopByRegionSection({ categories }: { categories?: Category[] }) {
  const { ref: sectionRef, isInView } = useInView<HTMLElement>({ threshold: 0.08, rootMargin: '0px 0px -24px 0px' });

  const showcaseItems = useMemo(() => {
    const live = (categories ?? []).filter((c) => (c.productCount ?? 0) > 0);
    if (!live.length) return FALLBACK_CATEGORY_SHOWCASE;
    return live.slice(0, 8).map((c) => {
      const visual = CATEGORY_VISUALS[c.slug] ?? {
        image: c.imageUrl || '/images/editorial-terrace.jpg',
        tag: 'Collection',
      };
      return {
        slug: c.slug,
        name: c.name,
        tag: visual.tag,
        image: visual.image,
        productCount: c.productCount,
      };
    });
  }, [categories]);

  return (
    <section
      ref={sectionRef}
      aria-labelledby="shop-by-region-heading"
      className="relative border-b border-[#E5DDD0] bg-[#FBF5EC] pt-3 pb-12 sm:pt-5 sm:pb-16"
    >
      {/* Full-bleed deep Himalayan forest-green horizontal showcase band */}
      <div className="relative overflow-hidden border-y border-[#E6C374]/35 bg-[linear-gradient(135deg,#09211A_0%,#11372B_50%,#0A241C_100%)] py-10 shadow-[0_24px_60px_-28px_rgba(9,33,26,0.55)] sm:py-12 lg:py-14">
        {/* Subtle warm golden ambient glow across the green ribbon */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_75%_60%_at_50%_0%,rgba(230,195,116,0.16),transparent_70%),radial-gradient(ellipse_55%_45%_at_15%_100%,rgba(201,107,69,0.12),transparent_65%),radial-gradient(ellipse_55%_45%_at_85%_100%,rgba(230,195,116,0.1),transparent_65%)]"
        />

        <div className="relative mx-auto max-w-[88rem] px-4 sm:px-6 lg:px-8 xl:px-10">
          {/* Luxury ivory serif heading flanked by champagne-gold hairlines */}
          <div
            className={`flex items-center justify-center gap-4 sm:gap-6 transition-all duration-700 ease-out ${
              isInView ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-4'
            }`}
          >
            <span
              className={`h-px w-12 origin-right bg-gradient-to-l from-[#E6C374]/80 to-transparent transition-transform duration-700 ease-out sm:w-28 ${
                isInView ? 'scale-x-100' : 'scale-x-0'
              }`}
              aria-hidden="true"
            />
            <h2
              id="shop-by-region-heading"
              className="text-center font-serif text-[2rem] font-medium leading-none tracking-[-0.015em] !text-[#FFF9F0] sm:text-[2.65rem]"
            >
              Curated Across Craft &amp; Harvest
            </h2>
            <span
              className={`h-px w-12 origin-left bg-gradient-to-r from-[#E6C374]/80 to-transparent transition-transform duration-700 ease-out sm:w-28 ${
                isInView ? 'scale-x-100' : 'scale-x-0'
              }`}
              aria-hidden="true"
            />
          </div>
          <p
            className={`mx-auto mt-2.5 max-w-2xl text-center text-[13px] text-[#E6DFD2]/85 transition-all delay-150 duration-700 ease-out sm:text-[14px] ${
              isInView ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-3'
            }`}
          >
            Explore mountain orchards, winter handlooms, Himachali caps, and handcrafted gifts — delivered across India.
          </p>

          {/* Horizontal 8-Category Luxury Medallion Row — staggered spring pop-up */}
          <div className="no-scrollbar -mx-4 mt-8 flex snap-x snap-mandatory gap-4 overflow-x-auto px-4 pb-3 pt-2 sm:mt-10 md:mx-0 md:grid md:grid-cols-4 md:gap-5 md:overflow-visible md:px-0 lg:grid-cols-8 lg:gap-4">
            {showcaseItems.map((cat, idx) => (
              <Link
                key={cat.slug}
                to={`/categories/${encodeURIComponent(cat.slug)}`}
                style={{ animationDelay: `${idx * 65}ms` }}
                className={`group flex w-[132px] shrink-0 snap-start flex-col items-center text-center md:w-auto ${
                  isInView ? 'dh-region-item-in' : 'opacity-0 translate-y-8 scale-75'
                }`}
              >
                <span className="relative block aspect-square w-full max-w-[138px] rounded-full">
                  {/* Champagne-gold ring pulse on pop-in */}
                  {isInView ? (
                    <span
                      aria-hidden="true"
                      style={{ animationDelay: `${idx * 65 + 150}ms` }}
                      className="dh-region-halo pointer-events-none absolute -inset-1.5 rounded-full border border-[#E6C374]/60"
                    />
                  ) : null}
                  <span className="relative block h-full w-full overflow-hidden rounded-full border-[3px] border-[#FFFDF9]/90 bg-[#173F33] ring-1 ring-[#E6C374]/55 shadow-[0_16px_32px_-12px_rgba(0,0,0,0.55)] transition-all duration-300 ease-[cubic-bezier(0.22,1.3,0.36,1)] group-hover:-translate-y-2 group-hover:scale-[1.05] group-hover:border-[#E6C374] group-hover:ring-[#E6C374] group-hover:shadow-[0_24px_40px_-14px_rgba(0,0,0,0.68),0_0_24px_rgba(230,195,116,0.28)]">
                    <img
                      src={withProductImageRevision(cat.image) ?? cat.image}
                      alt={`${cat.name} on Dear Hills`}
                      width={240}
                      height={240}
                      loading="lazy"
                      decoding="async"
                      style={{ animationDelay: `${idx * 65}ms` }}
                      className={`h-full w-full object-cover transition-transform duration-500 ease-out group-hover:scale-110 ${
                        isInView ? 'dh-region-img-settle' : 'scale-115'
                      }`}
                    />
                  </span>
                  {typeof cat.productCount === 'number' ? (
                    <span
                      className="pointer-events-none absolute -bottom-1.5 left-1/2 -translate-x-1/2 whitespace-nowrap rounded-full border border-[#E6C374]/55 bg-[#09211A]/95 px-2.5 py-0.5 text-[9.5px] font-semibold tracking-[0.06em] text-[#F7E4B2] shadow-md transition-colors group-hover:border-[#E6C374] group-hover:bg-[#163F33]"
                    >
                      {cat.productCount} {cat.productCount === 1 ? 'item' : 'items'}
                    </span>
                  ) : null}
                </span>
                <span
                  style={{ animationDelay: `${idx * 65 + 110}ms` }}
                  className={`mt-3.5 text-[9.5px] font-semibold uppercase tracking-[0.16em] text-[#E6C374] ${
                    isInView ? 'dh-region-label-in' : 'opacity-0 translate-y-2'
                  }`}
                >
                  {cat.tag}
                </span>
                <span
                  style={{ animationDelay: `${idx * 65 + 150}ms` }}
                  className={`mt-0.5 font-serif text-[16px] font-medium leading-tight text-[#FFF9F0] transition-colors group-hover:text-[#F7E4B2] line-clamp-2 ${
                    isInView ? 'dh-region-label-in' : 'opacity-0 translate-y-2'
                  }`}
                >
                  {cat.name}
                </span>
              </Link>
            ))}
          </div>
        </div>
      </div>

      {/* 4 Editorial Curated Mood Cards on warm parchment below the green band */}
      <div className="mx-auto max-w-[88rem] px-4 sm:px-6 lg:px-8 xl:px-10">
        <div className="mt-10 grid gap-4 sm:grid-cols-2 lg:mt-12 lg:grid-cols-4 lg:gap-5">
          {CURATED_MOODS.map((card, idx) => (
            <Link
              key={card.title}
              to={card.to}
              style={{ animationDelay: `${260 + idx * 95}ms` }}
              className={`group relative flex flex-col overflow-hidden rounded-2xl border border-[#E5DDD0] bg-[#FFFDF9] shadow-[0_10px_28px_-18px_rgba(19,46,38,0.2)] transition-all duration-300 hover:-translate-y-1 hover:border-[#C96B45]/70 hover:shadow-[0_18px_36px_-18px_rgba(19,46,38,0.28)] ${
                isInView ? 'dh-region-card-in' : 'opacity-0 translate-y-6 scale-[0.97]'
              }`}
            >
              <div className="relative aspect-[16/11] w-full overflow-hidden bg-[#EFE8DC]">
                <img
                  src={withProductImageRevision(card.image) ?? card.image}
                  alt={card.title}
                  width={480}
                  height={330}
                  loading="lazy"
                  decoding="async"
                  className="h-full w-full object-cover transition-transform duration-500 ease-out group-hover:scale-105"
                />
                <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#0D231C]/35 via-transparent to-transparent" />
                <span className="absolute left-3 top-3 rounded-full border border-[#FFFDF9]/50 bg-[#132E26]/88 px-3 py-1 text-[10.5px] font-semibold tracking-wide text-[#FFFDF9] backdrop-blur-xs">
                  {card.tag}
                </span>
              </div>
              <div className="flex flex-1 flex-col justify-between p-4 sm:p-5">
                <div>
                  <h3 className="font-serif text-[21px] font-medium leading-snug text-[#132E26] transition-colors group-hover:text-[#C96B45]">
                    {card.title}
                  </h3>
                  <p className="mt-1.5 text-[12.5px] leading-relaxed text-[#55615B]">{card.desc}</p>
                </div>
                <span className="mt-4 inline-flex items-center gap-1.5 text-[12px] font-semibold text-[#132E26] transition-colors group-hover:text-[#C96B45]">
                  <span>Explore Collection</span>
                  <span aria-hidden className="transition-transform group-hover:translate-x-1">→</span>
                </span>
              </div>
            </Link>
          ))}
        </div>
      </div>
    </section>
  );
}

/* Section A: Our Highlights (Featured Products + Active Category Shelves) */
function HighlightsSection({
  featured,
  fallbackProducts,
  totalProducts,
}: {
  featured: ProductSummary[];
  fallbackProducts: ProductSummary[];
  totalProducts: number;
}) {
  const { ref: sectionRef, isInView } = useInView<HTMLElement>({ threshold: 0.02, rootMargin: '80px 0px' });
  const highlightedProducts = useMemo(() => {
    const map = new Map<string, ProductSummary>();
    for (const p of featured) map.set(p.id, p);
    for (const p of fallbackProducts) {
      if (map.size >= 10) break;
      if (!map.has(p.id)) map.set(p.id, p);
    }
    return Array.from(map.values()).slice(0, 10);
  }, [featured, fallbackProducts]);

  return (
    <section
      ref={sectionRef}
      aria-labelledby="highlights-heading"
      className="border-b border-[#EBD6B8] bg-[#FFF9F0] py-10 sm:py-12"
    >
      <div className="mx-auto max-w-[88rem] px-4 sm:px-6 lg:px-8 xl:px-10">
        <div
          className={`flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between mb-7 sm:mb-9 transition-all duration-700 ease-out ${
            isInView ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-6'
          }`}
        >
          <div>
            <p className="flex items-center gap-2.5 text-[11px] font-bold uppercase tracking-[0.22em] text-[#A24726]">
              <span className="h-px w-6 bg-[#C76B46]" aria-hidden />
              Our Highlights
            </p>
            <h2 id="highlights-heading" className="mt-2 font-serif text-[1.85rem] sm:text-[2.4rem] lg:text-[2.75rem] leading-[1.1] text-[#103C2F]">
              Featured &amp; Handmade Selections
            </h2>
            <p className="mt-1.5 max-w-2xl text-xs sm:text-sm text-[#52635C]">
              Explore verified mountain orchards, winter handlooms, Himachali caps, and curated handmade creations.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-4 shrink-0">
            <a
              href="#combo-gifts"
              className="inline-flex min-h-9 items-center gap-1.5 rounded-full border border-[#A24726]/45 bg-[#F8F0E5] px-3.5 text-[11px] font-bold uppercase tracking-[0.12em] text-[#A24726] transition-colors hover:border-[#C76B46] hover:bg-[#FFF9F0]"
            >
              <span>Combo Gifts &amp; Hampers ↓</span>
            </a>
            <Link
              to="/shop"
              className="inline-flex min-h-10 items-center gap-1.5 text-xs font-bold uppercase tracking-[0.14em] text-[#103C2F] underline underline-offset-4 hover:text-[#A24726]"
            >
              <span>Browse all {totalProducts} listings</span>
              <span aria-hidden>→</span>
            </Link>
          </div>
        </div>

        {highlightedProducts.length ? (
          <ProductGrid products={highlightedProducts} showAddToCart />
        ) : (
          <EmptyState
            title="No highlighted listings yet"
            body="Approved marketplace products will appear here once published."
          />
        )}
      </div>
    </section>
  );
}

/* Section B: Gifts for Someone Special */
function GiftsForSomeoneSpecialSection({ gifting }: { gifting: ProductSummary[] }) {
  if (!gifting.length) return null;
  const giftItems = gifting.slice(0, 10);

  return (
    <section
      aria-labelledby="gifting-section-heading"
      className="border-b border-[#EBD6B8] bg-[#F8F0E5] py-10 sm:py-12"
    >
      <div className="mx-auto max-w-[88rem] px-4 sm:px-6 lg:px-8 xl:px-10">
        <div className="rounded-xl border border-[#EBD6B8] bg-[#FFF9F0] p-4 sm:p-6 shadow-xs">
          <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
            <div className="max-w-2xl">
              <p className="flex items-center gap-2 text-[11px] font-bold uppercase tracking-[0.22em] text-[#A24726]">
                <DelicateOutlineHeart className="h-3.5 w-3.5 text-[#A24726]" />
                <span>Gifts for Someone Special</span>
              </p>
              <h2 id="gifting-section-heading" className="mt-2 font-serif text-[1.95rem] sm:text-[2.5rem] lg:text-[2.85rem] leading-[1.08] text-[#103C2F]">
                Handmade Keepsakes, Crafted with Heart
              </h2>
              <p className="mt-2.5 text-[14px] sm:text-[15px] leading-relaxed text-[#52635C]">
                Everlasting crochet flower bouquets, desk pots, handcrafted drawstring potli bags, and gift-ready charms. Custom occasion bundles and bulk gift orders are arranged directly on request.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-3 shrink-0">
              <LinkButton
                to="/categories/gifting"
                className="!border-[#103C2F] !bg-[#103C2F] !text-[#FFF9F0] hover:!bg-[#092A20] rounded-lg"
                size="md"
              >
                Explore All Gifts →
              </LinkButton>
              <Link
                to="/contact"
                className="inline-flex min-h-10 items-center rounded-lg border border-[#EBD6B8] bg-[#F8F0E5] px-4 text-xs font-semibold text-[#103C2F] transition-colors hover:border-[#C76B46] hover:text-[#A24726]"
              >
                Request Custom Hamper
              </Link>
            </div>
          </div>

          <div className="mt-5">
            <ProductGrid products={giftItems} showAddToCart />
          </div>
        </div>
      </div>
    </section>
  );
}

/* Section B2: Combo Gifts, Hampers & Decor Sets */
const COMBO_FILTERS = [
  { id: 'all', label: 'All Combos' },
  { id: 'hampers', label: 'Gift Hampers & Boxes' },
  { id: 'romantic', label: 'Heart & Rose Sets' },
  { id: 'decor', label: 'Wall Decor Sets' },
] as const;

function ComboGiftsSection({ comboGifts }: { comboGifts: ProductSummary[] }) {
  const [filter, setFilter] = useState<(typeof COMBO_FILTERS)[number]['id']>('all');
  const [snowActive, setSnowActive] = useState(false);
  const sectionRef = useRef<HTMLElement | null>(null);

  const filteredCombos = useMemo(() => {
    if (filter === 'all') return comboGifts;
    return comboGifts.filter((item) => {
      const text = `${item.name} ${item.slug}`.toLowerCase();
      if (filter === 'hampers') return /\b(hamper|gift box|sunflower)\b/.test(text);
      if (filter === 'romantic') return /\b(heart|rose|teddy)\b/.test(text);
      if (filter === 'decor') return /\b(owl|wall|toran|mat|tieback)\b/.test(text);
      return true;
    });
  }, [comboGifts, filter]);

  if (!comboGifts.length) return null;

  return (
    <section
      ref={sectionRef}
      id="combo-gifts"
      aria-labelledby="combo-gifts-heading"
      className="relative border-b border-[#EBD6B8] bg-[#FFF9F0] py-10 sm:py-12"
    >
      <GiftSectionSnowExperience sectionRef={sectionRef} onActiveChange={setSnowActive} />
      <div className="mx-auto max-w-[88rem] px-4 sm:px-6 lg:px-8 xl:px-10">
        <div
          className={`relative overflow-hidden rounded-xl border p-4 sm:p-6 transition-all duration-700 ease-out ${
            snowActive
              ? 'border-[#B9D0DE]/85 bg-[#F4F8FB]/92 shadow-[0_24px_60px_-24px_rgba(16,48,62,0.28),0_0_0_1px_rgba(255,255,255,0.8)_inset]'
              : 'border-[#EBD6B8] bg-[#F8F0E5]/70 shadow-xs'
          }`}
        >
          {/* Delicate frosted shimmer line across top edge while snowfall is active */}
          <span
            aria-hidden="true"
            className={`pointer-events-none absolute inset-x-0 top-0 h-[3px] bg-gradient-to-r from-transparent via-white to-transparent transition-opacity duration-700 ${
              snowActive ? 'opacity-95' : 'opacity-0'
            }`}
          />
          <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
            <div className="max-w-2xl">
              <p className="flex items-center gap-2 text-[11px] font-bold uppercase tracking-[0.22em] text-[#A24726]">
                <span className="h-px w-6 bg-[#C76B46]" aria-hidden />
                <span>Combo Gifts &amp; Ready Hampers</span>
              </p>
              <h2 id="combo-gifts-heading" className="mt-2 font-serif text-[1.85rem] sm:text-[2.35rem] leading-[1.1] text-[#103C2F]">
                Gift Boxes, Hampers &amp; Decor Sets
              </h2>
              <p className="mt-2 text-[13.5px] sm:text-[14.5px] leading-relaxed text-[#52635C]">
                Ready-to-gift crochet chick &amp; bouquet hampers, heart-shaped teddy rose boxes, sunflower accessory sets, and evil-eye owl wall decor pairs — packed and shipped across India.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2 shrink-0">
              <LinkButton
                to="/categories/gifting"
                className="!border-[#103C2F] !bg-[#103C2F] !text-[#FFF9F0] hover:!bg-[#092A20] rounded-lg"
                size="md"
              >
                Shop All Gift Combos →
              </LinkButton>
            </div>
          </div>

          <div className="no-scrollbar mt-5 flex items-center gap-2 overflow-x-auto pb-1">
            {COMBO_FILTERS.map((tab) => {
              const active = filter === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setFilter(tab.id)}
                  className={`shrink-0 inline-flex min-h-9 items-center rounded-lg border px-3.5 text-xs font-semibold transition-all ${
                    active
                      ? 'border-[#103C2F] bg-[#103C2F] text-[#FFF9F0]'
                      : 'border-[#EBD6B8] bg-[#FFF9F0] text-[#103C2F] hover:border-[#C76B46]'
                  }`}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>

          <div className="mt-5">
            <ProductGrid products={(filteredCombos.length ? filteredCombos : comboGifts).slice(0, 10)} showAddToCart />
          </div>
        </div>
      </div>
    </section>
  );
}

/* Section C: Handmade with Love */
function HandmadeWithLoveSection({
  products,
  handmadeCount,
}: {
  products: ProductSummary[];
  handmadeCount?: number;
}) {
  if (!products.length) return null;

  return (
    <section
      aria-labelledby="handmade-section-heading"
      className="border-b border-[#EBD6B8] bg-[#FFF9F0] py-10 sm:py-12"
    >
      <div className="mx-auto max-w-[88rem] px-4 sm:px-6 lg:px-8 xl:px-10">
        <div className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between mb-8">
          <div className="max-w-2xl">
            <p className="flex items-center gap-2 text-[11px] font-bold uppercase tracking-[0.22em] text-[#A24726]">
              <span className="h-px w-6 bg-[#C76B46]" aria-hidden />
              <span>Handmade with Love</span>
            </p>
            <h2 id="handmade-section-heading" className="mt-2 font-serif text-[1.95rem] sm:text-[2.5rem] lg:text-[2.85rem] leading-[1.08] text-[#103C2F]">
              Crochet, Macrame &amp; Home Accent Crafts
            </h2>
            <p className="mt-2 text-[14px] sm:text-[15px] leading-relaxed text-[#52635C]">
              Hand-knitted yarn bouquets, floral curtain tiebacks, braided storage baskets, and crochet accessories sourced via our reviewed handmade &amp; affiliated maker network with ₹19 Pan-India delivery.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-3 shrink-0">
            <LinkButton to="/categories/crafts-and-handicrafts" variant="secondary" size="md">
              View All Crafts ({handmadeCount || products.length}) →
            </LinkButton>
          </div>
        </div>

        <ProductGrid products={products.slice(0, 10)} showAddToCart />
      </div>
    </section>
  );
}

/* Section D: Explore the Himalayas */
function ExploreHimalayasSection({ categories }: { categories: Category[] }) {
  const countFor = (slug: string) => categories.find((c) => c.slug === slug)?.productCount ?? 0;

  const shawlsCount = countFor('shawls-and-weaves');
  const fruitsCount = countFor('fruits-and-fresh-produce');
  const walnutCount = countFor('dry-fruit-and-nuts');
  const capCount = countFor('caps-and-headwear');
  const winterAccCount = countFor('winter-accessories');
  const honeyCount = countFor('pantry-and-preserves');
  const teaCount = countFor('tea-and-infusions');

  const cards = [
    {
      title: 'Kullu & Winter Shawls',
      subtitle: 'Woven geometric borders, winter wraps & stoles',
      image: '/images/own/dh-own-ows-01-1.jpg',
      to: '/categories/shawls-and-weaves',
      meta: `${shawlsCount} ${shawlsCount === 1 ? 'listing' : 'listings'} · Browse shelf`,
      badge: 'Winter Handlooms',
    },
    {
      title: 'Kinnaur Apples',
      subtitle: 'High-altitude crisp Royal Gala apples, origin verified',
      image: '/images/produce/apples.jpg',
      to: '/shop/kinnaur-royal-gala-apples-2kg-orchard-box',
      meta: `${fruitsCount} produce listings · Origin Verified`,
      badge: 'Orchard Harvest',
    },
    {
      title: 'Kangra Santra',
      subtitle: 'Sun-ripened Kangra valley mandarin oranges, packed fresh',
      image: '/images/produce/oranges.jpg',
      to: '/shop/kangra-fresh-santra-mandarin-oranges-2kg',
      meta: 'Kangra Valley · Origin Verified',
      badge: 'Seasonal Citrus',
    },
    {
      title: 'Chamba Kagzi Walnuts',
      subtitle: 'Thin-shell mountain walnuts harvested in Chamba',
      image: '/images/produce/akhroat.jpg',
      to: '/categories/dry-fruit-and-nuts',
      meta: `${walnutCount} ${walnutCount === 1 ? 'listing' : 'listings'} · Origin Verified`,
      badge: 'Mountain Dry Fruit',
    },
    {
      title: 'Himalayan Honey & Tea Index',
      subtitle: honeyCount + teaCount > 0
        ? 'High-altitude flora honey & orthodox mountain tea leaves'
        : 'Read seasonal sourcing guides & upcoming maker harvests',
      image: '/images/product-honey.jpg',
      to: honeyCount > 0 ? '/categories/pantry-and-preserves' : '/crafts/himalayan-honey',
      meta: honeyCount + teaCount > 0 ? `${honeyCount + teaCount} active listings` : 'Craft & Provenance Guide',
      badge: 'Heritage Index',
    },
    {
      title: 'Traditional Himachali Goods & Caps',
      subtitle: 'Pahadi topis, striped wool mufflers & regional mountain wear',
      image: '/images/select/dh-sel-gmk-05-1.jpg',
      to: '/categories/caps-and-headwear',
      meta: `${capCount + winterAccCount} items across caps & mufflers`,
      badge: 'Himachal Wardrobe',
    },
  ];

  return (
    <section
      aria-labelledby="explore-himalayas-heading"
      className="border-b border-[#EBD6B8] bg-[#F8F0E5] py-14 sm:py-18 lg:py-20"
    >
      <div className="mx-auto max-w-[88rem] px-4 sm:px-6 lg:px-8 xl:px-10">
        <div className="flex flex-col gap-3 md:flex-row md:items-end md:justify-between mb-8">
          <div>
            <p className="flex items-center gap-2 text-[11px] font-bold uppercase tracking-[0.22em] text-[#A24726]">
              <span className="h-px w-6 bg-[#C76B46]" aria-hidden />
              <span>Explore the Himalayas</span>
            </p>
            <h2 id="explore-himalayas-heading" className="mt-2 font-serif text-[1.95rem] sm:text-[2.5rem] lg:text-[2.85rem] leading-[1.08] text-[#103C2F]">
              Regions, Orchards &amp; Winter Heritage
            </h2>
            <p className="mt-1.5 max-w-2xl text-xs sm:text-sm text-[#52635C]">
              Every category reflects honest listing status — verified Himalayan harvest batches alongside curated winter wear and craft guides.
            </p>
          </div>
          <Link
            to="/himalayan-handmade-products"
            className="text-xs font-bold uppercase tracking-[0.14em] text-[#103C2F] underline underline-offset-4 hover:text-[#A24726] shrink-0"
          >
            Himalayan Craft Index →
          </Link>
        </div>

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {cards.map((card) => (
            <Link
              key={card.title}
              to={card.to}
              className="group relative flex overflow-hidden rounded-xl border border-[#EBD6B8] bg-[#FFF9F0] transition-all duration-300 hover:-translate-y-1 hover:border-[#C76B46] hover:shadow-md"
            >
              <div className="relative w-32 sm:w-36 shrink-0 overflow-hidden bg-[#103C2F]">
                <img
                  src={withProductImageRevision(card.image) ?? card.image}
                  alt={card.title}
                  width={280}
                  height={280}
                  loading="lazy"
                  decoding="async"
                  className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                />
              </div>
              <div className="flex flex-1 flex-col justify-between p-4">
                <div>
                  <span className="inline-block rounded-sm bg-[#F8F0E5] border border-[#EBD6B8] px-2 py-0.5 text-[9.5px] font-bold uppercase tracking-[0.14em] text-[#A24726]">
                    {card.badge}
                  </span>
                  <h3 className="mt-2 font-serif text-lg sm:text-xl font-medium text-[#103C2F] group-hover:text-[#A24726] transition-colors leading-snug">
                    {card.title}
                  </h3>
                  <p className="mt-1 text-xs leading-relaxed text-[#52635C] line-clamp-2">{card.subtitle}</p>
                </div>
                <p className="mt-3 text-[11px] font-semibold text-[#103C2F] flex items-center justify-between">
                  <span>{card.meta}</span>
                  <span aria-hidden className="transition-transform group-hover:translate-x-1">→</span>
                </p>
              </div>
            </Link>
          ))}
        </div>
      </div>
    </section>
  );
}

/* Interactive Complete Catalogue Filter Section */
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
  const [showAll, setShowAll] = useState<boolean>(false);

  const filteredProducts = useMemo(() => {
    if (selectedCategory === 'all') return products;
    return products.filter((p) => p.categorySlug === selectedCategory);
  }, [products, selectedCategory]);

  const INITIAL_VISIBLE = 20;
  const visibleProducts = showAll ? filteredProducts : filteredProducts.slice(0, INITIAL_VISIBLE);
  const hasMore = filteredProducts.length > INITIAL_VISIBLE;

  if (!products.length) return null;

  return (
    <section
      className="border-b border-[#EBD6B8] bg-[#FFF9F0] py-14 sm:py-16 lg:py-20"
      style={{ contentVisibility: 'auto', containIntrinsicSize: 'auto 900px' }}
    >
      <div className="mx-auto max-w-[88rem] px-4 sm:px-6 lg:px-8 xl:px-10">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-end lg:justify-between mb-6">
          <div>
            <p className="text-[11px] font-bold uppercase tracking-[0.2em] text-[#A24726]">Listed Marketplace Shelf</p>
            <h2 className="mt-1.5 font-serif text-[1.9rem] sm:text-[2.4rem] text-[#103C2F]">
              Explore All Published Products
            </h2>
          </div>
          <LinkButton to="/shop" variant="secondary" size="md" className="shrink-0 self-start lg:self-auto">
            {totalCount ? `View all ${totalCount} products →` : 'View all products →'}
          </LinkButton>
        </div>

        <div className="no-scrollbar -mx-1 overflow-x-auto px-1 pb-2 mb-6 sm:mx-0 sm:px-0">
          <div className="flex min-w-max items-center gap-2">
            <button
              type="button"
              onClick={() => {
                setSelectedCategory('all');
                setShowAll(false);
              }}
              className={`inline-flex min-h-10 items-center gap-2 rounded-lg border px-3.5 text-xs font-semibold transition-all ${
                selectedCategory === 'all'
                  ? 'border-[#103C2F] bg-[#103C2F] text-[#FFF9F0]'
                  : 'border-[#EBD6B8] bg-[#F8F0E5] text-[#103C2F] hover:border-[#A24726]'
              }`}
            >
              <span>All Goods</span>
              <span className="font-mono text-[10px] opacity-80">{products.length}</span>
            </button>

            {categories.map((cat) => {
              const count = products.filter((p) => p.categorySlug === cat.slug).length;
              if (count === 0) return null;
              const isSelected = selectedCategory === cat.slug;
              return (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => {
                    setSelectedCategory(cat.slug);
                    setShowAll(false);
                  }}
                  className={`inline-flex min-h-10 items-center gap-2 rounded-lg border px-3.5 text-xs font-medium transition-all ${
                    isSelected
                      ? 'border-[#103C2F] bg-[#103C2F] text-[#FFF9F0] font-semibold'
                      : 'border-[#EBD6B8] bg-[#F8F0E5] text-[#103C2F] hover:border-[#A24726]'
                  }`}
                >
                  <span>{cat.name}</span>
                  <span className="font-mono text-[10px] opacity-80">{count}</span>
                </button>
              );
            })}
          </div>
        </div>

        {filteredProducts.length ? (
          <>
            <ProductGrid products={visibleProducts} showAddToCart />
            {hasMore ? (
              <div className="mt-8 flex justify-center">
                <button
                  type="button"
                  onClick={() => setShowAll((prev) => !prev)}
                  className="inline-flex min-h-11 items-center gap-2 rounded-lg border border-[#103C2F] bg-[#FFF9F0] px-6 py-2.5 text-sm font-semibold text-[#103C2F] transition-colors hover:bg-[#103C2F] hover:text-[#FFF9F0]"
                >
                  {showAll ? 'Show fewer products' : `Show all ${filteredProducts.length} products`}
                </button>
              </div>
            ) : null}
          </>
        ) : (
          <div className="py-10 text-center text-sm text-[#52635C]">
            No items found in this category preview.{' '}
            <Link to={`/categories/${encodeURIComponent(selectedCategory)}`} className="font-semibold text-[#103C2F] underline">
              View full shelf →
            </Link>
          </div>
        )}
      </div>
    </section>
  );
}

/* Section E: Meet Our Makers & Sourcing Transparency */
function MakersEditorialSection({
  makers,
  counts,
}: {
  makers: MakerSummary[];
  counts: { products: number; sellers: number; regions: number };
}) {
  return (
    <section
      aria-labelledby="makers-heading"
      className="border-b border-[#EBD6B8] bg-[#F8F0E5] py-16 sm:py-20 lg:py-24"
      style={{ contentVisibility: 'auto', containIntrinsicSize: 'auto 700px' }}
    >
      <div className="mx-auto max-w-[88rem] px-4 sm:px-6 lg:px-8 xl:px-10 space-y-16">
        <div>
          <SectionHeading
            eyebrow="Meet Our Makers"
            title="Real Sellers. Verified Storefronts."
            lede="Every seller applies, passes KYC review, and maintains an independent storefront naming their district and fulfilment details."
            action={
              <LinkButton to="/makers" variant="secondary" size="md">
                Meet All Makers ({counts.sellers || makers.length})
              </LinkButton>
            }
          />

          <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
            {makers.slice(0, 3).map((maker) => (
              <article
                key={maker.id}
                className="group overflow-hidden rounded-xl border border-[#EBD6B8] bg-[#FFF9F0] p-4 sm:p-5 transition-all duration-300 hover:border-[#C76B46] hover:shadow-md"
              >
                <Link to={`/makers/${maker.slug}`} className="block">
                  <div className="aspect-[16/10] overflow-hidden rounded-lg border border-[#EBD6B8] bg-[#F8F0E5]">
                    {maker.imageUrl ? (
                      <img
                        src={withProductImageRevision(maker.imageUrl) ?? maker.imageUrl}
                        alt={`Storefront for ${maker.name}`}
                        width={480}
                        height={300}
                        loading="lazy"
                        decoding="async"
                        className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                      />
                    ) : (
                      <div className="flex h-full items-center justify-center text-xs text-[#52635C]">
                        Reviewed storefront
                      </div>
                    )}
                  </div>
                  <div className="mt-4 flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p className="text-[10.5px] font-bold uppercase tracking-[0.16em] text-[#A24726]">
                        {maker.region ?? 'Himachal Pradesh'}
                      </p>
                      <h3 className="mt-0.5 truncate font-serif text-2xl text-[#103C2F] group-hover:text-[#A24726] transition-colors">
                        {maker.name}
                      </h3>
                      <p className="mt-1 text-xs text-[#52635C]">
                        {maker.productCount} active {maker.productCount === 1 ? 'listing' : 'listings'}
                      </p>
                      {maker.tagline ? (
                        <p className="mt-2 line-clamp-2 text-xs leading-relaxed text-[#52635C]">{maker.tagline}</p>
                      ) : null}
                    </div>
                    <span className="font-serif text-lg text-[#103C2F] group-hover:text-[#A24726]">↗</span>
                  </div>
                </Link>
              </article>
            ))}

            {/* Workshop Craftsmanship Editorial Tile */}
            <div className="overflow-hidden rounded-xl border border-[#EBD6B8] bg-[#FFF9F0] p-4 sm:p-5 flex flex-col justify-between">
              <div className="aspect-[16/10] overflow-hidden rounded-lg border border-[#EBD6B8]">
                <picture>
                  <source
                    type="image/webp"
                    srcSet="/images/home/himalayan-artisan-workshop-720.webp 720w, /images/home/himalayan-artisan-workshop-1100.webp 1100w"
                  />
                  <img
                    src="/images/home/himalayan-artisan-workshop.jpg"
                    alt="Himalayan craftsperson working timber inside a mountain workshop"
                    width={720}
                    height={450}
                    loading="lazy"
                    decoding="async"
                    className="h-full w-full object-cover"
                  />
                </picture>
              </div>
              <div className="mt-4">
                <p className="text-[10.5px] font-bold uppercase tracking-[0.16em] text-[#A24726]">Become a Maker</p>
                <h3 className="mt-0.5 font-serif text-2xl text-[#103C2F]">Sell Your Mountain Craft</h3>
                <p className="mt-1.5 text-xs leading-relaxed text-[#52635C]">
                  Craft in Himachal Pradesh? Apply to open your independent seller storefront with transparent KYC and direct dispatch.
                </p>
                <Link
                  to="/become-a-maker"
                  className="mt-3 inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[#103C2F] underline underline-offset-4 hover:text-[#A24726]"
                >
                  Apply as Maker →
                </Link>
              </div>
            </div>

            {/* Mountain Landscape Story Tile */}
            <div className="overflow-hidden rounded-xl border border-[#EBD6B8] bg-[#FFF9F0] p-4 sm:p-5 flex flex-col justify-between md:col-span-2 lg:col-span-1">
              <div className="aspect-[16/10] overflow-hidden rounded-lg border border-[#EBD6B8]">
                <picture>
                  <source
                    type="image/webp"
                    srcSet="/images/home/himalayan-kathkuni-village-720.webp 720w, /images/home/himalayan-kathkuni-village-1100.webp 1100w"
                  />
                  <img
                    src="/images/home/himalayan-kathkuni-village.jpg"
                    alt="Traditional Kath-Kuni timber and stone houses on terraced Himalayan mountain slopes"
                    width={720}
                    height={450}
                    loading="lazy"
                    decoding="async"
                    className="h-full w-full object-cover"
                  />
                </picture>
              </div>
              <div className="mt-4">
                <p className="text-[10.5px] font-bold uppercase tracking-[0.16em] text-[#A24726]">Sourcing Standard</p>
                <h3 className="mt-0.5 font-serif text-2xl text-[#103C2F]">What We Verify</h3>
                <p className="mt-1.5 text-xs leading-relaxed text-[#52635C]">
                  GI tags and regional origin claims appear only after review. Every externally affiliated item is disclosed clearly.
                </p>
                <Link
                  to="/sourcing"
                  className="mt-3 inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[#103C2F] underline underline-offset-4 hover:text-[#A24726]"
                >
                  Read Sourcing Standard →
                </Link>
              </div>
            </div>
          </div>
        </div>

        {/* 4 Transparency Principles */}
        <div className="rounded-xl border border-[#EBD6B8] bg-[#FFF9F0] p-6 sm:p-8">
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {PRINCIPLES.map((principle) => (
              <div key={principle.number} className="border-t border-[#EBD6B8] pt-4">
                <span className="font-serif text-sm font-semibold tracking-[0.14em] text-[#A24726]">
                  {principle.number}
                </span>
                <h3 className="mt-1.5 font-serif text-xl text-[#103C2F]">{principle.title}</h3>
                <p className="mt-1.5 text-xs sm:text-[13px] leading-relaxed text-[#52635C]">{principle.body}</p>
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}

function BestsellersSection({ bestsellers }: { bestsellers: HomeResponse['bestsellers'] }) {
  if (!bestsellers.length) return null;
  return (
    <section className="border-b border-[#EBD6B8] bg-[#FFF9F0] py-14 sm:py-16">
      <div className="mx-auto max-w-[88rem] px-4 sm:px-6 lg:px-8 xl:px-10">
        <div className="mb-6 flex items-end justify-between gap-4">
          <div>
            <p className="text-[11px] font-bold uppercase tracking-[0.2em] text-[#A24726]">Trending Now</p>
            <h2 className="mt-1 font-serif text-[1.9rem] sm:text-[2.4rem] text-[#103C2F]">Bestsellers Right Now</h2>
          </div>
          <Link to="/shop?sort=popular" className="text-xs font-bold uppercase tracking-wider text-[#103C2F] underline underline-offset-4 hover:text-[#A24726]">
            Shop all →
          </Link>
        </div>
        <div className="grid grid-cols-2 gap-3 sm:gap-5 md:grid-cols-4">
          {bestsellers.slice(0, 4).map((item, index) => (
            <div key={item.id ?? item.slug} className="flex flex-col">
              <div className="mb-1.5 flex items-center justify-between text-[10px] font-semibold">
                <span className="rounded-sm bg-[#103C2F] px-2 py-0.5 uppercase tracking-wider text-[#FFF9F0]">
                  #{index + 1} Popular
                </span>
                <span className="rounded-sm bg-[#E6F2EC] px-2 py-0.5 font-bold text-[#103C2F] tabular-nums">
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

function ClosingMountainBanner() {
  return (
    <section className="relative isolate w-full overflow-hidden bg-[#092A20] text-[#FFF9F0] py-20 sm:py-28 lg:py-32">
      <picture className="absolute inset-0 z-0">
        <source
          type="image/webp"
          srcSet="/images/home/kinnaur-ridge-720.webp 720w, /images/home/kinnaur-ridge-1100.webp 1100w, /images/home/kinnaur-ridge-1800.webp 1800w"
          sizes="100vw"
        />
        <img
          src="/images/home/kinnaur-ridge-1100.jpg"
          alt="Deodar pine slopes beneath snow-capped peaks above Kalpa in Kinnaur"
          loading="lazy"
          decoding="async"
          width={1800}
          height={1000}
          className="h-full w-full object-cover object-center opacity-45"
        />
      </picture>
      <div className="pointer-events-none absolute inset-0 z-10 bg-gradient-to-t from-[#092A20] via-[#092A20]/65 to-[#092A20]/50" aria-hidden />
      <div className="relative z-20 mx-auto max-w-3xl px-5 text-center sm:px-8">
        <p className="inline-flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.26em] text-[#EBD6B8]">
          <DelicateOutlineHeart className="h-3.5 w-3.5 text-[#A24726]" />
          <span>With Care From the Mountains</span>
        </p>
        <h2 className="mt-4 font-serif text-[2.2rem] sm:text-[3.2rem] leading-[1.1] !text-[#FFF9F0]">
          Pieces from the Himalayas,
          <span className="block italic text-[#EBD6B8] mt-1">created with love.</span>
        </h2>
        <p className="mx-auto mt-4 max-w-xl text-sm sm:text-base leading-relaxed text-[#F8F0E5]/90">
          From winter shawls and orchard harvests to handcrafted crochet keepsakes — shop reviewed sellers with transparent origin records and honest pricing.
        </p>
        <div className="mt-8 flex flex-wrap items-center justify-center gap-4">
          <LinkButton to="/shop" size="lg" className="!rounded-full !border-[#C96B45] !bg-[#C96B45] !text-[#FFFDF9] hover:!bg-[#B35A36] px-7">
            Shop All Collections →
          </LinkButton>
          <Link
            to="/categories/gifting"
            className="inline-flex min-h-12 items-center justify-center gap-2 rounded-full border border-[#EBD6B8]/55 bg-[#0C221B]/45 px-7 py-3 text-sm font-semibold text-[#FFFDF9] backdrop-blur-xs transition-colors hover:border-[#F4D8B9] hover:bg-[#0C221B]/75"
          >
            <DelicateOutlineHeart className="h-4 w-4 text-[#C96B45]" />
            <span>Explore Gifts</span>
          </Link>
        </div>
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

  const allCatalog = useQuery({
    queryKey: ['products', 'home-all-published'],
    queryFn: () => api<{ items: ProductSummary[] }>('/products?pageSize=100'),
    enabled: Boolean(home.data),
    staleTime: 60_000,
  });

  const homeData = home.data;
  const allCatalogItems = allCatalog.data?.items;
  const allHomeProducts = useMemo(() => {
    if (allCatalogItems?.length) return allCatalogItems;
    if (!homeData) return [];
    const map = new Map<string, ProductSummary>();
    for (const p of homeData.catalogPreview ?? []) map.set(p.id, p);
    for (const p of homeData.featured) map.set(p.id, p);
    for (const p of homeData.newArrivals) map.set(p.id, p);
    for (const p of homeData.gifting) map.set(p.id, p);
    for (const p of homeData.handmade ?? []) map.set(p.id, p);
    return Array.from(map.values());
  }, [allCatalogItems, homeData]);

  const { minHomePriceInr, maxHomePriceInr } = useMemo(() => {
    const prices = allHomeProducts
      .map((p) => p.pricePaise)
      .filter((v) => Number.isFinite(v) && v > 0);
    if (!prices.length) return { minHomePriceInr: 145, maxHomePriceInr: 814 };
    return {
      minHomePriceInr: Math.round(Math.min(...prices) / 100),
      maxHomePriceInr: Math.round(Math.max(...prices) / 100),
    };
  }, [allHomeProducts]);

  const homeFaqs = useMemo(
    () => [
      {
        question: 'What is DearHills (dearhills.in)?',
        answer:
          'DearHills is an Indian marketplace connecting buyers across India with Himachal Pradesh artisans, handloom weavers, mountain orchards, and vetted Indian handmade gift partners.',
      },
      {
        question: 'What are the prices, shipping rates, and COD rules on DearHills?',
        answer: `Live approved products start from ₹${minHomePriceInr.toLocaleString('en-IN')} up to ₹${maxHomePriceInr.toLocaleString('en-IN')} (GST included). Standard pan-India courier shipping is ₹29 below ₹399 and free at ₹399+, and Cash on Delivery (COD) is available on eligible orders over ₹249 (+₹9 COD fee). Use WELCOME10 (10% off ₹299+) or VALENTINE15 (15% off ₹599+).`,
      },
      {
        question: 'How does DearHills verify product origin and handmade claims?',
        answer:
          'GI-tagged and verified Himachal-origin items carry explicit origin verification and regional proof, while affiliated handmade crochet flowers, bags, and gift accessories are labeled as sourced from partner Indian studios.',
      },
      {
        question: 'What is the return policy for orders placed on DearHills?',
        answer:
          'Eligible items include a 7-day return window from delivery per item return terms, with UPI, cards, and netbanking processed via Razorpay.',
      },
    ],
    [minHomePriceInr, maxHomePriceInr],
  );

  const homeJsonLd = useMemo(
    () => ({
      '@context': 'https://schema.org',
      '@graph': [
        {
          '@type': 'Organization',
          '@id': 'https://www.dearhills.in/#organization',
          name: BRAND_NAME,
          legalName: 'DEAR HILLS',
          alternateName: [...BRAND_ALTERNATE_NAMES],
          url: 'https://www.dearhills.in',
          logo: {
            '@type': 'ImageObject',
            url: 'https://www.dearhills.in/favicon-192x192.png',
            width: 192,
            height: 192,
          },
          description: MARKETPLACE_HOME_DESCRIPTION,
          foundingLocation: { '@type': 'Place', name: 'Himachal Pradesh, India' },
          areaServed: { '@type': 'Country', name: 'India' },
          knowsAbout: [
            'Himachali Handloom Shawls',
            'Kullu & Kinnauri Woolens',
            'Handmade Crochet Flower Bouquets',
            'Traditional Himachali Topis',
            'Kinnaur Apples',
            'Chamba Kagzi Walnuts',
            'Indian Artisan Gifting',
          ],
          publishingPrinciples: 'https://www.dearhills.in/sourcing',
          address: {
            '@type': 'PostalAddress',
            addressRegion: 'Himachal Pradesh',
            addressCountry: 'IN',
          },
          contactPoint: {
            '@type': 'ContactPoint',
            email: 'support@dearhills.in',
            contactType: 'customer service',
            areaServed: 'IN',
            availableLanguage: ['en', 'hi'],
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
        {
          '@type': 'FAQPage',
          '@id': 'https://www.dearhills.in/#faq',
          mainEntity: homeFaqs.map((faq) => ({
            '@type': 'Question',
            name: faq.question,
            acceptedAnswer: { '@type': 'Answer', text: faq.answer },
          })),
        },
      ],
    }),
    [homeFaqs],
  );

  usePageMeta({
    title: MARKETPLACE_HOME_TITLE,
    description: MARKETPLACE_HOME_DESCRIPTION,
    canonicalPath: '/',
    jsonLd: homeJsonLd,
  });

  const data = home.data;
  const handmadeCategoryCount = data?.categories.find((c) => c.slug === 'crafts-and-handicrafts')?.productCount;

  return (
    <div className="w-full overflow-x-hidden bg-[#FBF5EC]">
      <NewYearOpeningExperience />
      <HimalayanHeroSection />
      <ShopByRegionSection categories={data?.categories} />

      {home.isLoading ? (
        <div
          className="mx-auto max-w-[88rem] px-4 py-12 sm:px-6 lg:px-8 space-y-10 min-h-[50vh]"
          aria-busy="true"
          aria-label="Loading storefront shelves"
        >
          <span className="sr-only">Gathering Himalayan shelves…</span>
          <div className="grid grid-cols-2 gap-4 sm:gap-6 md:grid-cols-4">
            {Array.from({ length: 4 }).map((_, i) => (
              <div key={i} className="space-y-2.5 rounded-xl border border-[#EBD6B8] bg-[#FFF9F0] p-3">
                <div className="aspect-[4/5] w-full rounded-lg bg-[#EBD6B8]/40 animate-pulse motion-reduce:animate-none" />
                <div className="h-3 w-2/3 rounded bg-[#EBD6B8]/60 animate-pulse motion-reduce:animate-none" />
                <div className="h-4 w-5/6 rounded bg-[#EBD6B8]/60 animate-pulse motion-reduce:animate-none" />
              </div>
            ))}
          </div>
        </div>
      ) : home.isError || !data ? (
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
          {data.campaign && data.campaign.status === 'active' ? (
            <div className="py-5 bg-[#F8F0E5] border-b border-[#EBD6B8]">
              <CampaignBanner campaign={data.campaign} />
            </div>
          ) : null}

          <HighlightsSection
            featured={data.featured}
            fallbackProducts={allHomeProducts}
            totalProducts={data.counts.products}
          />

          <ComboGiftsSection comboGifts={data.comboGifts ?? []} />

          <GiftsForSomeoneSpecialSection gifting={data.gifting} />

          <HandmadeWithLoveSection products={data.handmade ?? []} handmadeCount={handmadeCategoryCount} />

          <ExploreHimalayasSection categories={data.categories} />

          <BestsellersSection bestsellers={data.bestsellers} />

          <CatalogShowcaseSection
            products={allHomeProducts}
            categories={data.categories}
            totalCount={data.counts.products}
          />

          <MakersEditorialSection makers={data.makers} counts={data.counts} />

          {data.reviews.length ? (
            <section className="border-b border-[#EBD6B8] bg-[#FFF9F0] py-14 sm:py-16">
              <div className="mx-auto max-w-[88rem] px-4 sm:px-6 lg:px-8 xl:px-10">
                <SectionHeading eyebrow="Verified Purchases Only" title="Notes from Customers" className="mb-8" />
                <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
                  {data.reviews.map((review) => (
                    <blockquote key={review.id} className="rounded-xl border border-[#EBD6B8] bg-[#F8F0E5]/70 p-5">
                      <p className="text-xs tracking-[0.16em] text-[#A24726]" aria-label={`${review.rating} of 5 stars`}>
                        {'★'.repeat(review.rating)}
                        <span className="text-[#EBD6B8]">{'★'.repeat(5 - review.rating)}</span>
                      </p>
                      <p className="mt-3 font-serif text-base leading-relaxed text-[#112820]">“{review.body}”</p>
                      <footer className="mt-4 flex items-center justify-between gap-2 text-xs text-[#52635C]">
                        <span className="font-semibold text-[#103C2F]">{review.authorName}</span>
                        <Link to={`/shop/${review.productSlug}`} className="truncate max-w-[160px] underline hover:text-[#A24726]">
                          {review.productName}
                        </Link>
                      </footer>
                    </blockquote>
                  ))}
                </div>
              </div>
            </section>
          ) : null}

          <section className="border-b border-[#EBD6B8] bg-[#F8F0E5] py-8">
            <div className="mx-auto max-w-[88rem] px-4 sm:px-6 lg:px-8 xl:px-10 space-y-3">
              <div className="no-scrollbar flex items-center gap-2 overflow-x-auto pb-1 md:flex-wrap md:overflow-visible">
                <span className="shrink-0 text-[11px] font-bold uppercase tracking-wider text-[#103C2F] mr-1">Himalayan Regions:</span>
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
            </div>
          </section>

          <section
            className="border-b border-[#EBD6B8] bg-[#FFF9F0] py-12 sm:py-14"
            aria-labelledby="home-faq-heading"
            style={{ contentVisibility: 'auto', containIntrinsicSize: 'auto 420px' }}
          >
            <div className="mx-auto max-w-[88rem] px-4 sm:px-6 lg:px-8 xl:px-10">
              <SectionHeading
                eyebrow="Quick Facts & Direct Answers"
                title="About Dear Hills"
                className="mb-8"
              />
              <dl id="home-faq-heading" className="grid gap-6 md:grid-cols-2">
                {homeFaqs.map((faq) => (
                  <div key={faq.question} className="rounded-xl border border-[#EBD6B8] bg-[#F8F0E5]/70 p-5">
                    <dt className="font-serif text-lg font-medium text-[#103C2F]">{faq.question}</dt>
                    <dd className="mt-2 text-sm leading-relaxed text-[#52635C]">{faq.answer}</dd>
                  </div>
                ))}
              </dl>
            </div>
          </section>

          <ClosingMountainBanner />
          <div className="relative bg-[#FBF5EC] pt-8">
            <HimalayanHorizonBackdrop className="block h-[160px] w-full sm:h-[210px] lg:h-[240px]" />
          </div>
        </>
      )}
    </div>
  );
}
