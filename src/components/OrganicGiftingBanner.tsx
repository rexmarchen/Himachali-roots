import { memo, useEffect, useId, useRef, useState } from 'react';
import { Link } from 'react-router-dom';

const DESKTOP_ORGANIC_PATH =
  'M 22 92 C 22 46 52 24 102 24 L 248 25 C 276 25 288 37 302 54 C 324 74 362 72 396 58 C 432 44 474 38 504 49 C 528 58 538 84 539 118 C 541 182 543 244 536 286 C 531 316 508 329 472 329 C 412 329 356 320 290 335 C 284 336.5 276 336.5 270 335 C 206 320 134 328 72 324 C 36 321 21 299 21 260 L 22 92 Z';

const MOBILE_ORGANIC_PATH =
  'M 14 58 C 14 26 36 12 74 12 L 246 13 C 270 13 282 22 296 29 C 314 37 340 31 356 44 C 366 53 369 72 369 96 L 368 416 C 368 444 346 460 312 460 C 258 460 224 450 195 464 C 191 466 187 466 183 464 C 154 450 118 458 66 456 C 30 454 13 436 13 404 L 14 58 Z';

function MountainIcon({ className = 'h-3 w-3' }: { className?: string }) {
  return (
    <svg viewBox="0 0 20 14" fill="currentColor" className={className} aria-hidden="true">
      <path d="M1.5 12.5 6.8 3.2l3.1 5.1 2.2-3.4 5.9 7.6H1.5Zm5.3-6.4L4.2 10.7h4.9l-2.3-4.6Z" />
    </svg>
  );
}

function DelicateHeart({ className = 'h-3.5 w-3.5' }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" className={className} aria-hidden="true">
      <path
        d="M12 20.5 4.8 13.6a4.7 4.7 0 0 1 6.6-6.7l.6.7.6-.7a4.7 4.7 0 0 1 6.6 6.7L12 20.5Z"
        strokeWidth="1.75"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function HandDrawnTerracottaHeart({ className = '' }: { className?: string }) {
  return (
    <svg viewBox="0 0 38 34" fill="none" className={className} aria-hidden="true">
      <path
        d="M19 30.2C13.1 25.4 4.8 19 3.9 11.7 3.1 6.2 8.1 2.7 12.9 4c2.8.8 4.8 3 6.1 5.5 1.3-2.5 3.3-4.7 6.1-5.5 4.8-1.3 9.8 2.2 9 7.7-.9 7.3-9.2 13.7-15.1 18.5Z"
        stroke="currentColor"
        strokeWidth="2.1"
        strokeLinecap="round"
        strokeLinejoin="round"
        className="gifting-anim animate-gifting-heart-stroke"
      />
    </svg>
  );
}

function BotanicalTwigAccent({ className = '' }: { className?: string }) {
  return (
    <svg viewBox="0 0 42 40" fill="none" className={className} aria-hidden="true">
      <path
        d="M4 35C11 26 19 18 32 7"
        stroke="#6B7D59"
        strokeWidth="1.25"
        strokeLinecap="round"
      />
      <path
        d="M14 24c-4.5-1.5-6.8-4.4-5.5-7.2 3.2-.6 6.1 1.4 5.5 7.2Zm6-6.5c4.5-1.2 7.4.5 7.7 3.5-2.8 1.5-6.2.6-7.7-3.5Zm2.5-6.5c-4-2-5.4-5-3.7-7.4 3-.2 5.2 2 3.7 7.4Zm9.5-4c3.6-1 6-.1 6.3 2.5-2.4 1.3-5.1.7-6.3-2.5Z"
        fill="#899974"
        fillOpacity="0.88"
        stroke="#5E704D"
        strokeWidth="0.7"
      />
    </svg>
  );
}

function WithLoveGiftTag({ compact = false }: { compact?: boolean }) {
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none select-none"
    >
      {/* Twine loop anchored right on top of the crossed ribbon intersection */}
      <div className="relative mx-auto flex flex-col items-center">
        <span className="block h-2 w-2 rounded-full border border-[#8E6F4E] bg-[#C8A882] shadow-[0_1px_2px_rgba(40,26,12,0.3)]" />
        <svg viewBox="0 0 16 14" fill="none" className="-mt-1 h-2.5 w-3 text-[#9B7D5B]">
          <path d="M8 1v12M8 2C4.5 3.5 3 8 6.5 11.5M8 2c3.5 1.5 5 6 1.5 9.5" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" />
        </svg>

        {/* Pendulum kraft paper hangtag anchored cleanly at the top twine grommet */}
        <div
          style={{ transformOrigin: '50% 2px' }}
          className={`gifting-anim animate-gift-tag-swing -mt-1 rounded-[3px] border border-[#DFC8A6] bg-[#FFF8EB] shadow-[0_6px_14px_-4px_rgba(38,24,10,0.34)] ${
            compact ? 'w-[34px] px-1 py-1.5' : 'w-[40px] lg:w-[44px] xl:w-[48px] px-1.5 py-1.5 xl:py-2'
          }`}
        >
          {/* Grommet eyelet */}
          <span className="mx-auto block h-1.5 w-1.5 rounded-full border border-[#B99872] bg-[#E8D5BA]" />

          <div className="mt-1 text-center font-serif leading-[0.94] text-[#283B31]">
            <span className="block italic text-[7.5px] lg:text-[8.5px] xl:text-[9.5px] font-medium">
              With
            </span>
            <span className="block italic text-[8px] lg:text-[9px] xl:text-[10px] font-semibold">
              Love
            </span>
          </div>

          <div className="mt-0.5 flex items-center justify-center gap-0.5 text-[#BD6242]">
            <DelicateHeart className="h-[6px] w-[6px] lg:h-[7px] lg:w-[7px]" />
            <DelicateHeart className="h-[6px] w-[6px] lg:h-[7px] lg:w-[7px]" />
          </div>
        </div>
      </div>
    </div>
  );
}

interface GiftStageProps {
  compact?: boolean;
}

function LayeredGiftStillLife({ compact = false }: GiftStageProps) {
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none relative h-full w-full select-none transition-transform duration-500 ease-out group-hover:scale-[1.03]"
    >
      {/* Back-right botanical eucalyptus branch behind gift box */}
      <div
        style={{ transformOrigin: '45% 95%', animationDelay: '-1.3s' }}
        className={`gifting-anim animate-leaf-breeze absolute z-[1] ${
          compact ? 'right-[7%] bottom-[48%] w-[21%]' : 'right-[3%] bottom-[44%] w-[26%]'
        }`}
      >
        <img
          src="/images/home/gifting/gifting-eucalyptus.webp"
          alt=""
          width={270}
          height={412}
          loading={compact ? 'lazy' : 'eager'}
          fetchPriority="low"
          decoding="async"
          className="h-auto w-full object-contain drop-shadow-[0_3px_6px_rgba(30,45,35,0.12)]"
        />
      </div>

      {/* Crocheted floral bouquet anchored inside the vase neck so stems sway in breeze */}
      <div
        style={{ transformOrigin: '50% 94%' }}
        className={`gifting-anim animate-bouquet-breeze absolute z-[2] ${
          compact ? 'left-[14%] bottom-[38%] w-[39%]' : 'left-[5%] bottom-[40%] w-[48%]'
        }`}
      >
        <img
          src="/images/home/gifting/gifting-flowers-bouquet.webp"
          alt=""
          width={580}
          height={506}
          loading={compact ? 'lazy' : 'eager'}
          fetchPriority="low"
          decoding="async"
          className="h-auto w-full object-contain drop-shadow-[0_5px_12px_rgba(48,30,18,0.14)]"
        />
      </div>

      {/* Ceramic vase stationary layer overlapping bottom stems cleanly */}
      <div
        className={`absolute z-[3] ${
          compact ? 'left-[22%] bottom-[13%] w-[21%]' : 'left-[16%] bottom-[14%] w-[25%]'
        }`}
      >
        <img
          src="/images/home/gifting/gifting-vase.webp"
          alt=""
          width={251}
          height={325}
          loading={compact ? 'lazy' : 'eager'}
          fetchPriority="low"
          decoding="async"
          className="h-auto w-full object-contain drop-shadow-[0_6px_12px_rgba(52,35,20,0.16)]"
        />
      </div>

      {/* Wrapped handmade lokta paper gift box tied with terracotta ribbon & jute twine */}
      <div
        className={`absolute z-[4] ${
          compact ? 'right-[7%] bottom-[14%] w-[41%]' : 'right-[2%] bottom-[13%] w-[47%]'
        }`}
      >
        <img
          src="/images/home/gifting/gifting-gift-box.webp"
          alt=""
          width={581}
          height={620}
          loading={compact ? 'lazy' : 'eager'}
          fetchPriority="low"
          decoding="async"
          className="h-auto w-full object-contain drop-shadow-[0_10px_18px_rgba(45,30,16,0.18)]"
        />

        {/* Swinging "With Love" hanging kraft gift tag suspended from front twine intersection */}
        <div
          className={`absolute z-[6] ${
            compact ? 'left-[22%] top-[24%]' : 'left-[23%] top-[23%]'
          }`}
        >
          <WithLoveGiftTag compact={compact} />
        </div>
      </div>

      {/* Dried baby's-breath & chamomile cluster resting on linen blanket */}
      <div
        style={{ transformOrigin: '75% 75%', animationDelay: '-2.2s', animationDuration: '7.2s' }}
        className={`gifting-anim animate-leaf-breeze absolute z-[5] ${
          compact ? 'left-[4%] bottom-[8%] w-[33%]' : '-left-[8%] bottom-[9%] w-[39%]'
        }`}
      >
        <img
          src="/images/home/gifting/gifting-dried-sprig.webp"
          alt=""
          width={520}
          height={278}
          loading={compact ? 'lazy' : 'eager'}
          fetchPriority="low"
          decoding="async"
          className="h-auto w-full object-contain drop-shadow-[0_4px_8px_rgba(50,36,22,0.12)]"
        />
      </div>

      {/* Oatmeal crochet teddy bear seated in foreground */}
      <div
        className={`absolute z-[6] ${
          compact ? 'left-[25%] bottom-[10%] w-[39%]' : 'left-[20%] bottom-[10%] w-[44%]'
        }`}
      >
        <img
          src="/images/home/gifting/gifting-teddy-bear.webp"
          alt=""
          width={494}
          height={600}
          loading={compact ? 'lazy' : 'eager'}
          fetchPriority="low"
          decoding="async"
          className="h-auto w-full object-contain drop-shadow-[0_8px_14px_rgba(42,28,15,0.2)]"
        />
      </div>

      {/* Terracotta knitted crochet heart gently floating in foreground */}
      <div
        className={`absolute z-[7] transition-transform duration-300 ease-out group-hover:scale-105 ${
          compact ? 'right-[26.5%] bottom-[5%] w-[19.5%]' : 'right-[23.5%] bottom-[5.5%] w-[22.5%]'
        }`}
      >
        <div className="gifting-anim animate-crochet-heart-float">
          <img
            src="/images/home/gifting/gifting-crochet-heart.webp"
            alt=""
            width={414}
            height={420}
            loading={compact ? 'lazy' : 'eager'}
            fetchPriority="low"
            decoding="async"
            className="h-auto w-full object-contain drop-shadow-[0_9px_14px_rgba(92,38,18,0.24)]"
          />
        </div>
      </div>
    </div>
  );
}

function usePauseOffscreen(ref: React.RefObject<HTMLElement | null>) {
  const [inViewport, setInViewport] = useState(true);

  useEffect(() => {
    const el = ref.current;
    if (!el || typeof window === 'undefined' || !('IntersectionObserver' in window)) return;

    const observer = new IntersectionObserver(
      ([entry]) => {
        setInViewport(entry.isIntersecting);
      },
      { threshold: 0.04 },
    );

    observer.observe(el);
    return () => observer.disconnect();
  }, [ref]);

  return inViewport;
}

export const OrganicGiftingBanner = memo(function OrganicGiftingBanner() {
  const rawId = useId();
  const uid = rawId.replace(/:/g, '');
  const bannerRef = useRef<HTMLDivElement>(null);
  const inViewport = usePauseOffscreen(bannerRef);

  const desktopClipId = `dh-gift-clip-d-${uid}`;
  const mobileClipId = `dh-gift-clip-m-${uid}`;
  const desktopBgId = `dh-gift-bg-d-${uid}`;
  const mobileBgId = `dh-gift-bg-m-${uid}`;
  const desktopTextureId = `dh-gift-tex-d-${uid}`;
  const desktopThreadGradId = `dh-gift-thread-d-${uid}`;

  return (
    <div
      ref={bannerRef}
      data-testid="organic-gifting-banner"
      className={`group relative mx-auto w-full max-w-[410px] md:ml-auto md:mr-0 md:max-w-[360px] lg:max-w-[440px] xl:max-w-[508px] animate-hero-fade-up transition-transform duration-500 ease-out md:hover:-translate-y-1 ${
        inViewport ? '' : 'gifting-paused'
      }`}
    >
      {/* Accessible description for screen readers describing the craft photography */}
      <span className="sr-only">
        Handmade crochet teddy bear, crochet flower bouquet, knitted terracotta heart, dried botanicals, and wrapped gift box with a hanging With Love gift tag.
      </span>

      {/* ===================================================================== */}
      {/* DESKTOP & TABLET ASYMMETRICAL ORGANIC STITCHED INVITATION (md and up) */}
      {/* ===================================================================== */}
      <div className="relative hidden w-full aspect-[560/356] md:block">
        {/* Layer A: Organic Breathing Paper Silhouette & Soft Shadow */}
        <svg
          viewBox="0 0 560 356"
          className="gifting-anim animate-organic-breathe pointer-events-none absolute inset-0 h-full w-full overflow-visible drop-shadow-[0_18px_36px_rgba(16,20,18,0.34)] transition-[filter] duration-500 group-hover:drop-shadow-[0_24px_46px_rgba(16,20,18,0.46)]"
          aria-hidden="true"
        >
          <defs>
            <linearGradient id={desktopBgId} x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#FFF9F0" />
              <stop offset="56%" stopColor="#FFF4E5" />
              <stop offset="100%" stopColor="#F8E7CF" />
            </linearGradient>

            {/* Subtle handmade cotton-linen weave pattern */}
            <pattern id={desktopTextureId} width="12" height="12" patternUnits="userSpaceOnUse">
              <path d="M0 6h12M6 0v12" stroke="#D8BE9A" strokeWidth="0.35" opacity="0.22" />
              <circle cx="3" cy="3" r="0.35" fill="#C7A67B" opacity="0.18" />
              <circle cx="9" cy="9" r="0.35" fill="#C7A67B" opacity="0.16" />
            </pattern>

            <linearGradient id={desktopThreadGradId} x1="0%" y1="0%" x2="100%" y2="0%">
              <stop offset="0%" stopColor="#BD6242" stopOpacity="0.1" />
              <stop offset="35%" stopColor="#BD6242" stopOpacity="0.92" />
              <stop offset="68%" stopColor="#E9D0AD" stopOpacity="1" />
              <stop offset="100%" stopColor="#BD6242" stopOpacity="0.95" />
            </linearGradient>

            <clipPath id={desktopClipId}>
              <path d={DESKTOP_ORGANIC_PATH} />
            </clipPath>
          </defs>

          {/* Clipped warm ivory paper card + woven texture + softly feathered knit base */}
          <g clipPath={`url(#${desktopClipId})`}>
            <path d={DESKTOP_ORGANIC_PATH} fill={`url(#${desktopBgId})`} />
            <path d={DESKTOP_ORGANIC_PATH} fill={`url(#${desktopTextureId})`} />
            <ellipse cx="455" cy="245" rx="185" ry="125" fill="#FFF9F0" opacity="0.55" />
            <image
              href="/images/home/gifting/gifting-knit-base.webp"
              x="212"
              y="224"
              width="342"
              height="112"
              preserveAspectRatio="xMidYMax slice"
            />
          </g>

          {/* Base delicate champagne rim & subtle inner stitch marks */}
          <path
            d={DESKTOP_ORGANIC_PATH}
            fill="none"
            stroke="#E9D0AD"
            strokeWidth="1.5"
          />
          <path
            d={DESKTOP_ORGANIC_PATH}
            fill="none"
            stroke="#BD6242"
            strokeOpacity="0.32"
            strokeWidth="0.95"
            strokeDasharray="4 8"
            strokeLinecap="round"
          />

          {/* Primary continuous hand-stitching thread traveling smoothly around border */}
          <path
            d={DESKTOP_ORGANIC_PATH}
            pathLength={1000}
            fill="none"
            stroke={`url(#${desktopThreadGradId})`}
            strokeWidth="2.1"
            strokeLinecap="round"
            strokeDasharray="195 805"
            className="gifting-anim animate-thread-travel transition-[opacity,stroke-width] duration-300 group-hover:stroke-[2.5px]"
          />
          {/* Tiny leading stitch glint */}
          <path
            d={DESKTOP_ORGANIC_PATH}
            pathLength={1000}
            fill="none"
            stroke="#FFF9F0"
            strokeOpacity="0.95"
            strokeWidth="2.4"
            strokeLinecap="round"
            strokeDasharray="10 990"
            className="gifting-anim animate-thread-needle"
          />

          {/* Top-right loose thread loop forming a delicate curling heart, gently swaying */}
          <g
            style={{ transformOrigin: '372px 62px' }}
            className="gifting-anim animate-thread-sway"
          >
            <path
              d="M 372 62 C 398 51 416 40 422 25 C 425 14 415 9 408 17 C 402 25 413 38 427 38 C 441 38 450 28 463 26"
              fill="none"
              stroke="#E9D0AD"
              strokeWidth="1.6"
              strokeLinecap="round"
            />
            <path
              d="M 372 62 C 398 51 416 40 422 25 C 425 14 415 9 408 17 C 402 25 413 38 427 38 C 441 38 450 28 463 26"
              fill="none"
              stroke="#BD6242"
              strokeOpacity="0.45"
              strokeWidth="0.9"
              strokeDasharray="3 5"
              strokeLinecap="round"
            />
          </g>

          {/* Bottom-center recessed notch outline heart breaking the lower border */}
          <g transform="translate(272, 326)">
            <circle cx="8" cy="8.5" r="8" fill="#FFF4E5" />
            <path
              d="M8 13.6 2.8 8.7a3.2 3.2 0 0 1 4.6-4.5l.6.6.6-.6a3.2 3.2 0 0 1 4.6 4.5L8 13.6Z"
              fill="#FFF9F0"
              stroke="#173D30"
              strokeWidth="1.25"
              strokeLinejoin="round"
            />
          </g>
        </svg>

        {/* Layer B: Subtle Sunlit Ambient Dust Motes */}
        <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden="true">
          <span
            style={{ left: '52%', top: '26%', animationDelay: '0s', animationDuration: '10.5s' }}
            className="gifting-anim animate-sun-mote absolute h-1 w-1 rounded-full bg-[#FFF9F0]/90 blur-[0.4px]"
          />
          <span
            style={{ left: '68%', top: '20%', animationDelay: '-3.4s', animationDuration: '12.5s' }}
            className="gifting-anim animate-sun-mote absolute h-[3px] w-[3px] rounded-full bg-[#E9D0AD] blur-[0.4px]"
          />
          <span
            style={{ left: '84%', top: '34%', animationDelay: '-6.2s', animationDuration: '11.5s' }}
            className="gifting-anim animate-sun-mote absolute h-1 w-1 rounded-full bg-[#FFF9F0] blur-[0.4px]"
          />
          <span
            style={{ left: '59%', top: '42%', animationDelay: '-1.8s', animationDuration: '13.5s' }}
            className="gifting-anim animate-sun-mote absolute h-[2.5px] w-[2.5px] rounded-full bg-[#E9D0AD] blur-[0.3px]"
          />
        </div>

        {/* Tiny floating accent heart near upper-right rim */}
        <span
          aria-hidden="true"
          className="gifting-anim animate-tiny-heart-float pointer-events-none absolute right-[10.5%] top-[3.5%] z-[5] text-[#E9D0AD]"
        >
          <DelicateHeart className="h-3 w-3 lg:h-3.5 lg:w-3.5 fill-[#FFF4E5]/85 stroke-[#BD6242]" />
        </span>

        {/* Top-Right "WITH LOVE" Delicate Tag Pill */}
        <span
          aria-hidden="true"
          className="pointer-events-none absolute right-[7.5%] top-[18.5%] z-[5] inline-flex items-center gap-1 rounded-full border border-[#E9D0AD] bg-[#FFF9F0]/95 px-2 py-0.5 lg:px-2.5 lg:py-1 text-[7px] lg:text-[8px] xl:text-[8.8px] font-bold uppercase tracking-[0.14em] text-[#173D30] shadow-2xs"
        >
          <DelicateHeart className="h-2.5 w-2.5 lg:h-3 lg:w-3 text-[#BD6242]" />
          With Love
        </span>

        {/* Layer C: Stable Foreground Typography & Right Still-Life Composition */}
        <div className="relative z-[4] h-full w-full">
          {/* Left Column Content inside raised organic paper tab */}
          <div className="left-[7%] top-[9.8%] bottom-[13%] flex w-[47.5%] flex-col justify-center absolute">
            <p className="inline-flex w-fit items-center gap-1 rounded-full border border-[#E9D0AD] bg-[#FFF9F0]/95 px-2 py-0.5 lg:px-2.5 lg:py-0.5 text-[6px] lg:text-[7.2px] xl:text-[8.1px] font-bold uppercase tracking-[0.11em] lg:tracking-[0.13em] xl:tracking-[0.15em] text-[#173D30] shadow-2xs whitespace-nowrap">
              <MountainIcon className="h-2.5 w-3 lg:h-3 lg:w-3.5 shrink-0 text-[#173D30]" />
              <span>A Little Love From The Himalayas</span>
            </p>

            <h2 className="mt-2.5 lg:mt-3.5 font-serif text-[1.16rem] lg:text-[1.44rem] xl:text-[1.7rem] font-normal leading-[1.03] tracking-[-0.02em] text-[#173D30]">
              <span className="block">Gifts for</span>
              <span className="relative mt-0.5 inline-flex items-baseline gap-1 lg:gap-1.5 whitespace-nowrap">
                <span>Someone</span>
                <span className="italic text-[#173D30]">Special</span>
                <span className="inline-flex transition-transform duration-300 ease-out group-hover:scale-110">
                  <HandDrawnTerracottaHeart className="h-3.5 w-4 lg:h-4 lg:w-[18px] xl:h-[20px] xl:w-[22px] shrink-0 text-[#BD6242] translate-y-[1px]" />
                </span>

                {/* Hand-drawn curved terracotta underline swoosh beneath "Special ♡" */}
                <svg
                  viewBox="0 0 156 14"
                  fill="none"
                  aria-hidden="true"
                  className="pointer-events-none absolute -bottom-2 left-[42%] h-2.5 lg:h-3 w-[58%] text-[#BD6242]"
                >
                  <path
                    d="M3 9C44 2.5 102 10.5 152 3.5"
                    stroke="currentColor"
                    strokeWidth="2"
                    strokeLinecap="round"
                    className="gifting-anim animate-gifting-swoosh"
                  />
                </svg>
              </span>
            </h2>

            <div className="mt-3.5 lg:mt-4.5 flex items-center gap-1.5 lg:gap-2">
              <span className="h-px w-3.5 lg:w-5 bg-[#C9B395]" aria-hidden />
              <span className="font-serif text-[10.5px] lg:text-[12px] xl:text-[13px] font-medium tracking-[0.01em] text-[#284A3D] whitespace-nowrap">
                Handmade with Love
              </span>
              <span className="h-px w-3.5 lg:w-5 bg-[#C9B395]" aria-hidden />
            </div>

            <div className="mt-3 lg:mt-4 flex items-center gap-1.5 lg:gap-2">
              <Link
                to="/categories/gifting"
                aria-label="Explore Gifts for Someone Special — Handmade with Love"
                className="inline-flex items-center gap-1.5 rounded-full bg-[#173D30] px-3.5 py-1.5 lg:px-4.5 lg:py-2 xl:px-5 xl:py-2 text-[10px] lg:text-[11.5px] xl:text-[12.5px] font-medium text-[#FFF9F0] shadow-[0_10px_20px_-8px_rgba(23,61,48,0.52)] transition-all duration-300 ease-out group-hover:bg-[#103025] group-hover:shadow-[0_14px_26px_-8px_rgba(23,61,48,0.65)] after:absolute after:inset-0 after:z-[20] after:rounded-[34px] after:content-[''] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#BD6242]"
              >
                <span>Explore Gifts</span>
                <span aria-hidden className="transition-transform duration-300 ease-out group-hover:translate-x-1">
                  →
                </span>
              </Link>

              <BotanicalTwigAccent className="gifting-anim animate-leaf-breeze origin-bottom-left h-6 w-6 lg:h-7 lg:w-7 shrink-0" />
            </div>
          </div>

          {/* Right Layered Studio Crafts Composition */}
          <div className="pointer-events-none absolute right-[4.2%] bottom-[6.8%] top-[2%] w-[47.5%]">
            <LayeredGiftStillLife />
          </div>
        </div>
      </div>

      {/* ===================================================================== */}
      {/* MOBILE COMPACT VERTICAL ORGANIC INVITATION (< md viewport, <= 767px)  */}
      {/* ===================================================================== */}
      <div className="relative block w-full overflow-visible md:hidden">
        {/* Background Simplified Organic Paper & Thread SVG */}
        <svg
          viewBox="0 0 380 480"
          preserveAspectRatio="none"
          className="pointer-events-none absolute inset-0 h-full w-full overflow-visible drop-shadow-[0_14px_28px_rgba(16,20,18,0.3)]"
          aria-hidden="true"
        >
          <defs>
            <linearGradient id={mobileBgId} x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#FFF9F0" />
              <stop offset="58%" stopColor="#FFF4E5" />
              <stop offset="100%" stopColor="#F7E5CA" />
            </linearGradient>
            <clipPath id={mobileClipId}>
              <path d={MOBILE_ORGANIC_PATH} />
            </clipPath>
          </defs>

          <g clipPath={`url(#${mobileClipId})`}>
            <path d={MOBILE_ORGANIC_PATH} fill={`url(#${mobileBgId})`} />
            <image
              href="/images/home/gifting/gifting-knit-base.webp"
              x="12"
              y="356"
              width="358"
              height="108"
              preserveAspectRatio="xMidYMax slice"
            />
          </g>

          <path d={MOBILE_ORGANIC_PATH} fill="none" stroke="#E9D0AD" strokeWidth="1.5" />

          {/* Simplified single responsive traveling thread on mobile */}
          <path
            d={MOBILE_ORGANIC_PATH}
            pathLength={1000}
            fill="none"
            stroke="#BD6242"
            strokeOpacity="0.82"
            strokeWidth="1.8"
            strokeLinecap="round"
            strokeDasharray="160 840"
            className="gifting-anim animate-thread-travel"
          />

          {/* Bottom center heart mark */}
          <g transform="translate(182, 457)">
            <circle cx="8" cy="8" r="7.5" fill="#FFF4E5" />
            <path
              d="M8 12.6 3.1 8a3 3 0 0 1 4.3-4.2l.6.6.6-.6a3 3 0 0 1 4.3 4.2L8 12.6Z"
              fill="#FFF9F0"
              stroke="#173D30"
              strokeWidth="1.2"
              strokeLinejoin="round"
            />
          </g>
        </svg>

        {/* Foreground Vertical Organic Stack */}
        <div className="relative z-[4] flex flex-col px-6 pb-9 pt-7">
          <div className="flex flex-wrap items-center justify-between gap-1.5">
            <p className="inline-flex items-center gap-1 rounded-full border border-[#E9D0AD] bg-[#FFF9F0]/95 px-2 py-0.5 text-[7px] min-[375px]:text-[7.5px] font-bold uppercase tracking-[0.11em] min-[375px]:tracking-[0.13em] text-[#173D30]">
              <MountainIcon className="h-2.5 w-3 shrink-0 text-[#173D30]" />
              <span>A Little Love From The Himalayas</span>
            </p>
            <span
              aria-hidden="true"
              className="mt-1 inline-flex shrink-0 items-center gap-1 rounded-full border border-[#E9D0AD] bg-[#FFF9F0]/95 px-2 py-0.5 text-[7px] font-bold uppercase tracking-[0.11em] text-[#173D30]"
            >
              <DelicateHeart className="h-2.5 w-2.5 text-[#BD6242]" />
              With Love
            </span>
          </div>

          <h2 className="mt-2.5 font-serif text-[1.7rem] leading-[1.04] tracking-[-0.02em] text-[#173D30]">
            <span className="block">Gifts for</span>
            <span className="relative mt-0.5 inline-flex items-baseline gap-1.5">
              <span>Someone</span>
              <span className="italic">Special</span>
              <HandDrawnTerracottaHeart className="h-5 w-5 shrink-0 text-[#BD6242] translate-y-[1px]" />
              <svg
                viewBox="0 0 156 14"
                fill="none"
                aria-hidden="true"
                className="pointer-events-none absolute -bottom-2 left-[42%] h-3 w-[56%] text-[#BD6242]"
              >
                <path
                  d="M3 9C44 2.5 102 10.5 152 3.5"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  className="gifting-anim animate-gifting-swoosh"
                />
              </svg>
            </span>
          </h2>

          <div className="mt-3 flex items-center gap-2">
            <span className="h-px w-5 bg-[#C9B395]" aria-hidden />
            <span className="font-serif text-[12px] font-medium text-[#284A3D]">Handmade with Love</span>
            <span className="h-px w-5 bg-[#C9B395]" aria-hidden />
          </div>

          <div className="mt-3 flex items-center gap-2.5">
            <Link
              to="/categories/gifting"
              aria-label="Explore Gifts for Someone Special — Handmade with Love"
              className="inline-flex min-h-10 items-center gap-2 rounded-full bg-[#173D30] px-5 py-2 text-[12.5px] font-medium text-[#FFF9F0] shadow-[0_10px_20px_-8px_rgba(23,61,48,0.52)] active:scale-[0.98] after:absolute after:inset-0 after:z-[20] after:content-[''] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#BD6242]"
            >
              <span>Explore Gifts</span>
              <span aria-hidden>→</span>
            </Link>
            <BotanicalTwigAccent className="gifting-anim animate-leaf-breeze origin-bottom-left h-6 w-6 shrink-0" />
          </div>

          {/* Interactive Craft Stage anchored on knit linen cloth at bottom of card */}
          <div className="pointer-events-none relative mx-auto mt-2 h-[196px] w-full max-w-[325px]">
            <LayeredGiftStillLife compact />
          </div>
        </div>
      </div>
    </div>
  );
});
