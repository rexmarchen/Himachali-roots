import { useEffect, useState, type CSSProperties } from 'react';
import { BrandCrest } from './BrandMark';

const SESSION_KEY = 'dh_ny2027_opening_seen_v2';
const EXPIRES_AT_MS = Date.parse('2027-01-08T00:00:00+05:30');

interface StarSpec {
  x: number;
  y: number;
  r: number;
  delay: string;
  dur: string;
  color: string;
}

const NIGHT_STARS: StarSpec[] = [
  { x: 6, y: 12, r: 1.5, delay: '0s', dur: '1.3s', color: '#FFFDF5' },
  { x: 13, y: 26, r: 1.1, delay: '0.2s', dur: '1.6s', color: '#F5D689' },
  { x: 21, y: 9, r: 1.7, delay: '0.35s', dur: '1.2s', color: '#FFFDF5' },
  { x: 28, y: 31, r: 1.2, delay: '0.08s', dur: '1.7s', color: '#ECC97C' },
  { x: 35, y: 16, r: 1.4, delay: '0.3s', dur: '1.4s', color: '#FFFDF5' },
  { x: 42, y: 27, r: 1.1, delay: '0.5s', dur: '1.5s', color: '#F5D689' },
  { x: 9, y: 41, r: 1.3, delay: '0.15s', dur: '1.4s', color: '#ECC97C' },
  { x: 24, y: 45, r: 1.0, delay: '0.45s', dur: '1.3s', color: '#FFFDF5' },
  { x: 58, y: 15, r: 1.5, delay: '0.12s', dur: '1.35s', color: '#FFFDF5' },
  { x: 66, y: 29, r: 1.1, delay: '0.4s', dur: '1.5s', color: '#F5D689' },
  { x: 74, y: 10, r: 1.8, delay: '0.1s', dur: '1.25s', color: '#FFFDF5' },
  { x: 81, y: 24, r: 1.2, delay: '0.32s', dur: '1.6s', color: '#ECC97C' },
  { x: 89, y: 13, r: 1.5, delay: '0.24s', dur: '1.3s', color: '#FFFDF5' },
  { x: 94, y: 33, r: 1.1, delay: '0.48s', dur: '1.5s', color: '#F5D689' },
  { x: 63, y: 41, r: 1.3, delay: '0.05s', dur: '1.45s', color: '#F5E2B3' },
  { x: 85, y: 42, r: 1.5, delay: '0.2s', dur: '1.4s', color: '#ECC97C' },
];

interface LanternSpec {
  id: string;
  left: string;
  top: string;
  w: number;
  delay: string;
  dur: string;
  sway: string;
  blur?: boolean;
  /** Keep visible after curtain split floating over the real homepage */
  linger?: boolean;
}

const SKY_LANTERNS: LanternSpec[] = [
  { id: 'ln1', left: '7%', top: '62%', w: 46, delay: '0s', dur: '2.9s', sway: '22px' },
  { id: 'ln2', left: '15%', top: '72%', w: 34, delay: '0.14s', dur: '2.8s', sway: '-18px', linger: true },
  { id: 'ln3', left: '22%', top: '54%', w: 26, delay: '0.06s', dur: '2.6s', sway: '14px', blur: true },
  { id: 'ln4', left: '11%', top: '42%', w: 20, delay: '0.2s', dur: '2.4s', sway: '-12px', blur: true },
  { id: 'ln5', left: '31%', top: '68%', w: 24, delay: '0.28s', dur: '2.7s', sway: '16px', blur: true },
  { id: 'ln6', left: '68%', top: '66%', w: 26, delay: '0.12s', dur: '2.65s', sway: '-18px', blur: true },
  { id: 'ln7', left: '76%', top: '74%', w: 36, delay: '0.04s', dur: '2.95s', sway: '20px', linger: true },
  { id: 'ln8', left: '84%', top: '58%', w: 50, delay: '0s', dur: '3.05s', sway: '-24px' },
  { id: 'ln9', left: '91%', top: '68%', w: 28, delay: '0.22s', dur: '2.75s', sway: '14px', linger: true },
  { id: 'ln10', left: '89%', top: '44%', w: 22, delay: '0.16s', dur: '2.5s', sway: '-14px', blur: true },
];

interface EmberSpec {
  left: string;
  top: string;
  size: number;
  delay: string;
  drift: string;
}

const GOLDEN_EMBERS: EmberSpec[] = [
  { left: '8%', top: '78%', size: 4, delay: '0.1s', drift: '28px' },
  { left: '18%', top: '84%', size: 3, delay: '0.32s', drift: '-18px' },
  { left: '27%', top: '74%', size: 5, delay: '0.05s', drift: '22px' },
  { left: '38%', top: '80%', size: 3, delay: '0.24s', drift: '-24px' },
  { left: '46%', top: '72%', size: 4, delay: '0.15s', drift: '-14px' },
  { left: '54%', top: '76%', size: 4, delay: '0.18s', drift: '16px' },
  { left: '63%', top: '82%', size: 3, delay: '0.28s', drift: '24px' },
  { left: '72%', top: '73%', size: 5, delay: '0.08s', drift: '-20px' },
  { left: '82%', top: '85%', size: 4, delay: '0.35s', drift: '-26px' },
  { left: '92%', top: '77%', size: 3, delay: '0.12s', drift: '18px' },
];

interface BurstSpec {
  id: string;
  cx: number;
  cy: number;
  r: number;
  rays: number;
  delay: string;
  main: string;
  tip: string;
}

const SKY_BURSTS: BurstSpec[] = [
  { id: 'b1', cx: 430, cy: 132, r: 78, rays: 16, delay: '1.36s', main: '#E7C068', tip: '#FFFDF5' },
  { id: 'b2', cx: 1278, cy: 118, r: 94, rays: 18, delay: '1.5s', main: '#E5BC64', tip: '#FFFDF5' },
  { id: 'b3', cx: 280, cy: 96, r: 62, rays: 12, delay: '1.78s', main: '#E2A27A', tip: '#FFF8E3' },
  { id: 'b4', cx: 1068, cy: 94, r: 72, rays: 14, delay: '1.92s', main: '#F0CE7D', tip: '#FFFDF5' },
  { id: 'b5', cx: 615, cy: 92, r: 58, rays: 12, delay: '2.16s', main: '#EBC975', tip: '#FFFDF5' },
  { id: 'b6', cx: 1205, cy: 174, r: 70, rays: 14, delay: '2.3s', main: '#E2A27A', tip: '#FFFDF5' },
];

function SkyLanternSvg({ spec }: { spec: LanternSpec }) {
  const h = Math.round(spec.w * 1.28);
  const style: CSSProperties = {
    left: spec.left,
    top: spec.top,
    width: `${spec.w}px`,
    height: `${h}px`,
    animationDelay: spec.delay,
    animationDuration: spec.dur,
    filter: spec.blur ? 'blur(0.7px)' : undefined,
    ['--sway' as string]: spec.sway,
  };

  return (
    <div className="dh-ny-lantern pointer-events-none absolute" style={style} aria-hidden="true">
      {/* Warm outer bokeh aura */}
      <div className="dh-ny-lantern-glow absolute -inset-4 rounded-full bg-[radial-gradient(circle,rgba(255,204,104,0.52)_0%,rgba(232,140,68,0.18)_45%,transparent_72%)]" />
      <svg viewBox="0 0 48 62" className="relative h-full w-full overflow-visible">
        <defs>
          <radialGradient id={`dh-lan-${spec.id}`} cx="50%" cy="68%" r="58%">
            <stop offset="0%" stopColor="#FFFBE2" />
            <stop offset="34%" stopColor="#FFD275" />
            <stop offset="72%" stopColor="#DC8542" />
            <stop offset="100%" stopColor="#9B4D25" />
          </radialGradient>
        </defs>
        {/* Sculpted sky-lantern paper dome */}
        <path
          d="M11 8 Q24 2 37 8 L43 27 Q43 44 33 53 L15 53 Q5 44 5 27 Z"
          fill={`url(#dh-lan-${spec.id})`}
          fillOpacity="0.96"
        />
        {/* Vertical paper ribs */}
        <path d="M18 6 Q15 30 19 52" fill="none" stroke="#9B4D25" strokeOpacity="0.24" strokeWidth="0.9" />
        <path d="M30 6 Q33 30 29 52" fill="none" stroke="#9B4D25" strokeOpacity="0.24" strokeWidth="0.9" />
        <path d="M24 5 L24 52" fill="none" stroke="#FFF4CC" strokeOpacity="0.32" strokeWidth="0.8" />
        {/* Bottom wooden ring & bright candle core */}
        <ellipse cx="24" cy="52" rx="9" ry="2.6" fill="#6F3416" fillOpacity="0.72" />
        <ellipse cx="24" cy="49" rx="5.2" ry="6.2" fill="#FFFDF0" fillOpacity="0.9" />
      </svg>
    </div>
  );
}

function CurtainStarburst({ cx, cy, r, rays, delay, main, tip }: BurstSpec) {
  return (
    <g
      className="dh-ny-burst"
      style={{
        transformOrigin: `${cx}px ${cy}px`,
        animationDelay: delay,
      }}
    >
      <circle
        cx={cx}
        cy={cy}
        r={r * 0.22}
        fill={tip}
        className="dh-ny-burst-core"
        style={{
          transformOrigin: `${cx}px ${cy}px`,
          animationDelay: delay,
        }}
      />
      {Array.from({ length: rays }).map((_, i) => {
        const angle = (Math.PI * 2 * i) / rays + (i % 2) * 0.04;
        const len = r * (0.7 + (i % 3) * 0.14);
        const x1 = cx + Math.cos(angle) * len * 0.2;
        const y1 = cy + Math.sin(angle) * len * 0.2;
        const x2 = cx + Math.cos(angle) * len;
        const y2 = cy + Math.sin(angle) * len;
        const dx = cx + Math.cos(angle) * len * 1.12;
        const dy = cy + Math.sin(angle) * len * 1.12;
        const stroke = i % 3 === 0 ? tip : main;
        return (
          <g key={i}>
            <line
              x1={x1}
              y1={y1}
              x2={x2}
              y2={y2}
              stroke={stroke}
              strokeWidth={i % 2 === 0 ? 2.4 : 1.5}
              strokeLinecap="round"
            />
            <circle cx={dx} cy={dy} r={i % 2 === 0 ? 3.1 : 2.0} fill={stroke} />
          </g>
        );
      })}
    </g>
  );
}

/**
 * Option 1: Midnight Dhauladhar & Golden Lanterns NY2027 Opening Animation.
 * - Real photorealistic Milky Way + moonlit Dhauladhar peaks WebP split cleanly down the center.
 * - Fast luxury pacing (~1.40s hold → 1080ms split reveal → homepage live at ~2.50s → unmounts at ~4.20s).
 * - Rich layered animation: rising glowing sky lanterns, twinkling stars, 2 shooting stars, drifting valley mist,
 *   metallic gold shimmer across 2027, rotating medallion halo, golden embers & celebratory starbursts.
 * - Once per session on `/` only (auto-expires 8 Jan 2027). Replayable anytime via `?preview=ny2027`.
 */
export function NewYearOpeningExperience() {
  const [phase, setPhase] = useState<'hidden' | 'curtain' | 'revealing' | 'sky'>('hidden');

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const params = new URLSearchParams(window.location.search);
    const forcePreview = params.get('preview') === 'ny2027';

    if (!forcePreview) {
      if (Date.now() > EXPIRES_AT_MS) return;
      if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
      if (navigator.webdriver) return;
      try {
        if (window.sessionStorage.getItem(SESSION_KEY) === '1') return;
        window.sessionStorage.setItem(SESSION_KEY, '1');
      } catch {
        return;
      }
    }

    setPhase('curtain');
    const tOpen = window.setTimeout(() => setPhase('revealing'), 1400);
    const tSky = window.setTimeout(() => setPhase('sky'), 2500);
    const tDone = window.setTimeout(() => setPhase('hidden'), 4200);

    return () => {
      window.clearTimeout(tOpen);
      window.clearTimeout(tSky);
      window.clearTimeout(tDone);
    };
  }, []);

  useEffect(() => {
    if (phase !== 'curtain' && phase !== 'revealing') return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = prevOverflow;
    };
  }, [phase]);

  if (phase === 'hidden') return null;

  const isOpening = phase === 'revealing' || phase === 'sky';
  const showCurtain = phase === 'curtain' || phase === 'revealing';

  return (
    <div
      className="fixed inset-0 z-[90] overflow-hidden"
      style={{ pointerEvents: phase === 'curtain' ? 'auto' : 'none' }}
      aria-hidden="true"
    >
      {/* Layer 1: Champagne-gold celebratory starbursts over the real revealed homepage sky */}
      <svg
        viewBox="0 0 1440 740"
        preserveAspectRatio="xMidYMin slice"
        className="pointer-events-none absolute inset-x-0 top-[99px] h-[calc(100%-99px)] w-full overflow-hidden"
      >
        {SKY_BURSTS.map((b) => (
          <CurtainStarburst key={b.id} {...b} />
        ))}
      </svg>

      {/* Layer 2: Floating greeting pill over open Himalayan sky */}
      <div className="pointer-events-none absolute inset-x-0 top-[116px] flex justify-center px-4 sm:top-[120px]">
        <div className="dh-ny-sky-pill inline-flex items-center gap-2 rounded-full border border-[#EFD28C]/65 bg-[#0A221B]/92 px-4 py-2 text-[11.5px] font-semibold uppercase tracking-[0.16em] text-[#F8E3AB] shadow-[0_14px_30px_rgba(0,0,0,0.38)] backdrop-blur-sm sm:px-5 sm:text-[12.5px]">
          <span className="text-[#E7C068]">✦</span>
          <span>Happy New Year 2027</span>
          <span className="hidden text-[#E7C068] sm:inline">·</span>
          <span className="hidden text-[#FFFDF9]/90 sm:inline">From the Himalayas</span>
          <span className="text-[#E7C068]">✦</span>
        </div>
      </div>

      {/* Layer 3: Warm golden mist flash as curtains part open */}
      {showCurtain ? (
        <div
          className={`pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_50%_46%,rgba(255,222,145,0.44)_0%,rgba(244,198,112,0.12)_42%,transparent_72%)] transition-opacity duration-[1050ms] ${
            isOpening ? 'opacity-0' : 'opacity-100'
          }`}
        />
      ) : null}

      {/* Layer 4: Split photoreal Midnight Dhauladhar Curtains */}
      {showCurtain ? (
        <>
          {/* Left Curtain Panel */}
          <div
            className="absolute inset-y-0 left-0 w-[50.15%] overflow-hidden bg-[#071712] border-r border-[#E6C374]/85 shadow-[14px_0_44px_rgba(0,0,0,0.55)] transition-transform duration-[1080ms] ease-[cubic-bezier(0.76,0,0.24,1)] will-change-transform"
            style={{ transform: isOpening ? 'translate3d(-102%, 0, 0)' : 'translate3d(0, 0, 0)' }}
          >
            <img
              src="/images/home/ny2027-midnight-peaks.webp"
              srcSet="/images/home/ny2027-midnight-peaks-960.webp 960w, /images/home/ny2027-midnight-peaks.webp 1600w"
              sizes="100vw"
              alt=""
              decoding="sync"
              fetchPriority="high"
              className="dh-ny-photo-drift pointer-events-none absolute left-0 top-0 h-full max-w-none w-[100vw] object-cover object-bottom"
            />
            {/* Soft readability vignette & pine tint */}
            <div className="pointer-events-none absolute inset-0 bg-[linear-gradient(180deg,rgba(6,22,17,0.56)_0%,rgba(6,22,17,0.16)_52%,rgba(5,18,14,0.34)_100%)]" />
            {/* Thin antique gold inset border frame */}
            <div className="pointer-events-none absolute inset-y-4 left-4 right-0 rounded-l-xl border-y border-l border-[#E6C374]/38 sm:inset-y-6 sm:left-6" />
            {/* Drifting valley mist */}
            <div className="dh-ny-mist pointer-events-none absolute -bottom-8 -left-16 h-44 w-[130%] bg-[radial-gradient(ellipse_at_50%_75%,rgba(235,240,232,0.22)_0%,rgba(235,240,232,0)_68%)]" />
            {/* Twinkling stars */}
            <svg className="pointer-events-none absolute inset-0 h-[56%] w-full" viewBox="0 0 100 60" preserveAspectRatio="none">
              {NIGHT_STARS.filter((s) => s.x <= 50).map((s, idx) => (
                <circle
                  key={idx}
                  cx={s.x * 2}
                  cy={s.y}
                  r={s.r * 0.36}
                  fill={s.color}
                  className="dh-ny-star"
                  style={{ animationDelay: s.delay, animationDuration: s.dur }}
                />
              ))}
            </svg>
            {/* Shooting star 1 */}
            <div
              className="dh-ny-shooting-star pointer-events-none absolute left-[18%] top-[18%] h-[2px] w-28 rounded-full bg-gradient-to-r from-transparent via-[#FFF0C2] to-white shadow-[0_0_10px_rgba(255,235,175,0.9)]"
              style={{ animationDelay: '0.12s' }}
            />
          </div>

          {/* Right Curtain Panel */}
          <div
            className="absolute inset-y-0 right-0 w-[50.15%] overflow-hidden bg-[#071712] border-l border-[#E6C374]/85 shadow-[-14px_0_44px_rgba(0,0,0,0.55)] transition-transform duration-[1080ms] ease-[cubic-bezier(0.76,0,0.24,1)] will-change-transform"
            style={{ transform: isOpening ? 'translate3d(102%, 0, 0)' : 'translate3d(0, 0, 0)' }}
          >
            <img
              src="/images/home/ny2027-midnight-peaks.webp"
              srcSet="/images/home/ny2027-midnight-peaks-960.webp 960w, /images/home/ny2027-midnight-peaks.webp 1600w"
              sizes="100vw"
              alt=""
              decoding="sync"
              fetchPriority="high"
              className="dh-ny-photo-drift pointer-events-none absolute right-0 top-0 h-full max-w-none w-[100vw] object-cover object-bottom"
            />
            {/* Soft readability vignette & pine tint */}
            <div className="pointer-events-none absolute inset-0 bg-[linear-gradient(180deg,rgba(6,22,17,0.56)_0%,rgba(6,22,17,0.16)_52%,rgba(5,18,14,0.34)_100%)]" />
            {/* Thin antique gold inset border frame */}
            <div className="pointer-events-none absolute inset-y-4 left-0 right-4 rounded-r-xl border-y border-r border-[#E6C374]/38 sm:inset-y-6 sm:right-6" />
            {/* Drifting valley mist */}
            <div className="dh-ny-mist pointer-events-none absolute -bottom-8 -right-16 h-44 w-[130%] bg-[radial-gradient(ellipse_at_50%_75%,rgba(235,240,232,0.22)_0%,rgba(235,240,232,0)_68%)]" />
            {/* Twinkling stars */}
            <svg className="pointer-events-none absolute inset-0 h-[56%] w-full" viewBox="0 0 100 60" preserveAspectRatio="none">
              {NIGHT_STARS.filter((s) => s.x > 50).map((s, idx) => (
                <circle
                  key={idx}
                  cx={(s.x - 50) * 2}
                  cy={s.y}
                  r={s.r * 0.36}
                  fill={s.color}
                  className="dh-ny-star"
                  style={{ animationDelay: s.delay, animationDuration: s.dur }}
                />
              ))}
            </svg>
            {/* Shooting star 2 */}
            <div
              className="dh-ny-shooting-star pointer-events-none absolute left-[24%] top-[14%] h-[2px] w-32 rounded-full bg-gradient-to-r from-transparent via-[#FFE8AA] to-white shadow-[0_0_12px_rgba(255,235,175,0.92)]"
              style={{ animationDelay: '0.46s' }}
            />
          </div>

          {/* Charged glowing center vertical gold seam */}
          <div
            className={`pointer-events-none absolute inset-y-0 left-1/2 z-[5] w-[2px] -translate-x-1/2 transition-opacity duration-200 ${
              isOpening ? 'opacity-0' : 'opacity-100'
            }`}
          >
            <div className="dh-ny-seam-charge h-full w-full bg-gradient-to-b from-transparent via-[#F7DF9C] to-transparent shadow-[0_0_18px_rgba(255,214,120,0.9)]" />
          </div>

          {/* Floating golden embers rising from the valley */}
          <div
            className={`pointer-events-none absolute inset-0 z-[6] transition-opacity duration-500 ${
              isOpening ? 'opacity-0' : 'opacity-100'
            }`}
          >
            {GOLDEN_EMBERS.map((e, i) => (
              <span
                key={i}
                className="dh-ny-ember absolute rounded-full bg-[#FFE8A8] shadow-[0_0_10px_2px_rgba(255,204,96,0.85)]"
                style={
                  {
                    left: e.left,
                    top: e.top,
                    width: `${e.size}px`,
                    height: `${e.size}px`,
                    animationDelay: e.delay,
                    ['--drift']: e.drift,
                  } as CSSProperties
                }
              />
            ))}
          </div>

          {/* Center Medallion & Shimmering 2027 Lockup */}
          <div
            className={`pointer-events-none absolute inset-0 z-10 flex items-center justify-center px-6 pb-16 transition-all duration-[340ms] ease-out sm:pb-20 ${
              isOpening ? 'scale-110 opacity-0' : 'scale-100 opacity-100'
            }`}
          >
            <div className="relative flex flex-col items-center px-8 py-6 text-center sm:px-14 sm:py-8">
              {/* Soft feathered radial darkness directly behind typography so sky stars never clash */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute -inset-x-14 -inset-y-8 -z-10 rounded-full bg-[radial-gradient(ellipse_at_center,rgba(6,22,17,0.72)_0%,rgba(6,22,17,0.34)_48%,transparent_76%)]"
              />
              {/* Delicate flanking sparkles */}
              <svg
                viewBox="0 0 360 220"
                className="pointer-events-none absolute inset-0 h-full w-full overflow-visible"
              >
                <g className="dh-ny-spark-a" style={{ transformOrigin: '34px 66px' }}>
                  <path d="M34 50 L37 63 L50 66 L37 69 L34 82 L31 69 L18 66 L31 63 Z" fill="#F5D78A" />
                </g>
                <g className="dh-ny-spark-b" style={{ transformOrigin: '326px 132px' }}>
                  <path d="M326 118 L328.5 129.5 L340 132 L328.5 134.5 L326 146 L323.5 134.5 L312 132 L323.5 129.5 Z" fill="#F9E7B6" />
                </g>
                <g className="dh-ny-spark-c" style={{ transformOrigin: '310px 42px' }}>
                  <path d="M310 34 L312 40 L318 42 L312 44 L310 50 L308 44 L302 42 L308 40 Z" fill="#E6A97E" />
                </g>
              </svg>

              {/* Medallion with subtle rotating dashed gold orbit ring */}
              <div className="dh-ny-medallion relative flex h-24 w-24 items-center justify-center rounded-full border border-[#E6C374]/65 bg-[#0A221B]/90 shadow-[0_0_52px_rgba(235,192,102,0.34)] sm:h-28 sm:w-28">
                <span
                  aria-hidden="true"
                  className="dh-ny-ring-spin pointer-events-none absolute -inset-2 rounded-full border border-dashed border-[#F2D388]/42"
                />
                <BrandCrest light className="h-12 w-16 sm:h-14 sm:w-20" />
              </div>

              <p className="dh-ny-fade-up mt-4 text-[11px] font-semibold uppercase tracking-[0.34em] text-[#F1D289] sm:text-[12.5px]">
                Dear Hills · Happy New Year
              </p>

              <div
                className="dh-ny-year-shimmer mt-1 font-serif text-[78px] font-medium leading-[0.94] tracking-[0.06em] sm:text-[108px]"
                style={{
                  fontVariantNumeric: 'lining-nums tabular-nums',
                  filter: 'drop-shadow(0 6px 26px rgba(235, 193, 104, 0.35))',
                }}
              >
                2027
              </div>

              <div className="dh-ny-line mt-3 h-px w-40 bg-gradient-to-r from-transparent via-[#E6C374] to-transparent sm:w-52" />

              <p className="dh-ny-fade-up mt-3 text-[11px] font-medium uppercase tracking-[0.2em] text-[#FFFDF9]/88 sm:text-[12.5px]">
                From the Himalayas, with heart
              </p>
            </div>
          </div>

          {/* Discreet always-clickable top-right Skip button */}
          {!isOpening ? (
            <button
              type="button"
              onClick={() => setPhase('hidden')}
              className="pointer-events-auto absolute right-6 top-6 z-20 rounded-full border border-[#E6C374]/58 bg-[#081C16]/72 px-4 py-1.5 text-[11.5px] font-semibold uppercase tracking-[0.14em] text-[#F7E4B2] backdrop-blur-sm transition-colors hover:bg-[#16382E] hover:text-white sm:right-9 sm:top-9"
            >
              Skip →
            </button>
          ) : null}
        </>
      ) : null}

      {/* Layer 5: Floating glowing golden sky lanterns (3 linger softly upward over the revealed homepage!) */}
      <div className="pointer-events-none absolute inset-0 z-[15] overflow-hidden">
        {SKY_LANTERNS.filter((l) => showCurtain || l.linger).map((l) => (
          <SkyLanternSvg key={l.id} spec={l} />
        ))}
      </div>
    </div>
  );
}
