import { useEffect, useState } from 'react';
import { BrandCrest } from './BrandMark';

const SESSION_KEY = 'dh_ny2027_opening_seen_v1';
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
  { x: 6, y: 12, r: 1.6, delay: '0s', dur: '1.8s', color: '#FFFDF5' },
  { x: 14, y: 24, r: 1.1, delay: '0.3s', dur: '2.2s', color: '#F2D388' },
  { x: 22, y: 9, r: 1.8, delay: '0.5s', dur: '1.6s', color: '#FFFDF5' },
  { x: 28, y: 31, r: 1.2, delay: '0.1s', dur: '2.4s', color: '#ECC97C' },
  { x: 35, y: 17, r: 1.4, delay: '0.4s', dur: '1.9s', color: '#FFFDF5' },
  { x: 42, y: 28, r: 1.1, delay: '0.7s', dur: '2.0s', color: '#F2D388' },
  { x: 9, y: 40, r: 1.3, delay: '0.2s', dur: '2.1s', color: '#ECC97C' },
  { x: 19, y: 46, r: 1.0, delay: '0.6s', dur: '1.7s', color: '#FFFDF5' },
  { x: 32, y: 42, r: 1.5, delay: '0.25s', dur: '2.3s', color: '#F5E2B3' },
  { x: 58, y: 16, r: 1.5, delay: '0.2s', dur: '1.9s', color: '#FFFDF5' },
  { x: 66, y: 29, r: 1.1, delay: '0.55s', dur: '2.1s', color: '#F2D388' },
  { x: 74, y: 11, r: 1.8, delay: '0.15s', dur: '1.7s', color: '#FFFDF5' },
  { x: 81, y: 25, r: 1.2, delay: '0.45s', dur: '2.3s', color: '#ECC97C' },
  { x: 88, y: 14, r: 1.4, delay: '0.35s', dur: '1.8s', color: '#FFFDF5' },
  { x: 93, y: 34, r: 1.1, delay: '0.6s', dur: '2.2s', color: '#F2D388' },
  { x: 63, y: 41, r: 1.3, delay: '0.1s', dur: '2.0s', color: '#F5E2B3' },
  { x: 77, y: 45, r: 1.0, delay: '0.5s', dur: '1.9s', color: '#FFFDF5' },
  { x: 86, y: 39, r: 1.5, delay: '0.3s', dur: '2.2s', color: '#ECC97C' },
  { x: 48, y: 11, r: 1.2, delay: '0.4s', dur: '1.8s', color: '#F2D388' },
  { x: 53, y: 22, r: 1.0, delay: '0.7s', dur: '2.0s', color: '#FFFDF5' },
];

interface PineSpec {
  x: number;
  baseY: number;
  h: number;
  w: number;
  fill: string;
}

function pinePath(x: number, baseY: number, h: number, w: number): string {
  const t = baseY - h;
  const hw = w * 0.5;
  return [
    `M ${x} ${t}`,
    `L ${x + hw * 0.42} ${t + h * 0.24}`,
    `L ${x + hw * 0.22} ${t + h * 0.22}`,
    `L ${x + hw * 0.68} ${t + h * 0.48}`,
    `L ${x + hw * 0.34} ${t + h * 0.46}`,
    `L ${x + hw * 0.9} ${t + h * 0.74}`,
    `L ${x + hw * 0.46} ${t + h * 0.72}`,
    `L ${x + hw} ${baseY - 4}`,
    `L ${x + hw * 0.14} ${baseY - 4}`,
    `L ${x + hw * 0.14} ${baseY}`,
    `L ${x - hw * 0.14} ${baseY}`,
    `L ${x - hw * 0.14} ${baseY - 4}`,
    `L ${x - hw} ${baseY - 4}`,
    `L ${x - hw * 0.46} ${t + h * 0.72}`,
    `L ${x - hw * 0.9} ${t + h * 0.74}`,
    `L ${x - hw * 0.34} ${t + h * 0.46}`,
    `L ${x - hw * 0.68} ${t + h * 0.48}`,
    `L ${x - hw * 0.22} ${t + h * 0.22}`,
    `L ${x - hw * 0.42} ${t + h * 0.24}`,
    'Z',
  ].join(' ');
}

const LEFT_PINES: PineSpec[] = [
  { x: 42, baseY: 360, h: 170, w: 68, fill: '#06140F' },
  { x: 108, baseY: 360, h: 128, w: 54, fill: '#0A1E17' },
  { x: 174, baseY: 360, h: 152, w: 62, fill: '#071711' },
  { x: 244, baseY: 360, h: 102, w: 46, fill: '#0C241B' },
  { x: 312, baseY: 360, h: 118, w: 50, fill: '#0A1F18' },
  { x: 386, baseY: 360, h: 86, w: 38, fill: '#0F2A20' },
  { x: 454, baseY: 360, h: 74, w: 34, fill: '#123126' },
  { x: 640, baseY: 360, h: 66, w: 32, fill: '#0F2A20' },
  { x: 695, baseY: 360, h: 90, w: 42, fill: '#0B221A' },
];

const RIGHT_PINES: PineSpec[] = [
  { x: 24, baseY: 360, h: 88, w: 40, fill: '#0B221A' },
  { x: 88, baseY: 360, h: 66, w: 32, fill: '#0F2A20' },
  { x: 266, baseY: 360, h: 78, w: 36, fill: '#123126' },
  { x: 334, baseY: 360, h: 92, w: 42, fill: '#0F2A20' },
  { x: 408, baseY: 360, h: 124, w: 54, fill: '#0A1F18' },
  { x: 478, baseY: 360, h: 106, w: 46, fill: '#0C241B' },
  { x: 548, baseY: 360, h: 158, w: 64, fill: '#071711' },
  { x: 616, baseY: 360, h: 132, w: 56, fill: '#0A1E17' },
  { x: 682, baseY: 360, h: 176, w: 70, fill: '#06140F' },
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

// Carefully placed in open sky above the real Kinnaur Kailash peaks (below header y=160px)
const SKY_BURSTS: BurstSpec[] = [
  { id: 'b1', cx: 455, cy: 135, r: 78, rays: 16, delay: '1.92s', main: '#E7C068', tip: '#FFFDF5' },
  { id: 'b2', cx: 1278, cy: 118, r: 96, rays: 18, delay: '2.10s', main: '#E5BC64', tip: '#FFFDF5' },
  { id: 'b3', cx: 295, cy: 102, r: 62, rays: 12, delay: '2.45s', main: '#E2A27A', tip: '#FFF8E3' },
  { id: 'b4', cx: 1062, cy: 96, r: 72, rays: 14, delay: '2.68s', main: '#F0CE7D', tip: '#FFFDF5' },
  { id: 'b5', cx: 610, cy: 94, r: 58, rays: 12, delay: '3.05s', main: '#EBC975', tip: '#FFFDF5' },
  { id: 'b6', cx: 1208, cy: 175, r: 74, rays: 14, delay: '3.22s', main: '#E2A27A', tip: '#FFFDF5' },
];

function CurtainStarburst({
  cx,
  cy,
  r,
  rays,
  delay,
  main,
  tip,
}: {
  cx: number;
  cy: number;
  r: number;
  rays: number;
  delay: string;
  main: string;
  tip: string;
}) {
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

function MountainDoorSvg({ side }: { side: 'left' | 'right' }) {
  const isLeft = side === 'left';
  const pines = isLeft ? LEFT_PINES : RIGHT_PINES;
  // Seamless mirrored peak silhouettes meeting smoothly at the center seam (x=720 left / x=0 right)
  const farPeak = isLeft
    ? 'M0 245 L75 182 L152 214 L250 132 L348 198 L452 108 L545 178 L630 88 L720 42 L720 360 L0 360 Z'
    : 'M0 42 L88 94 L176 176 L278 112 L386 196 L484 134 L578 212 L652 178 L720 240 L720 360 L0 360 Z';
  const snowFacet = isLeft
    ? 'M630 88 L646 130 L618 144 L604 118 Z M452 108 L472 152 L440 162 Z M720 42 L720 112 L688 124 L676 92 Z'
    : 'M0 42 L44 96 L28 124 L0 112 Z M88 94 L112 134 L82 146 Z M278 112 L302 154 L268 164 Z';
  const midRidge = isLeft
    ? 'M0 282 Q92 222 190 264 T410 226 Q545 192 648 232 L720 202 L720 360 L0 360 Z'
    : 'M0 202 L82 234 Q202 194 332 230 T550 264 Q648 226 720 282 L720 360 L0 360 Z';
  const mistPath = isLeft
    ? 'M0 302 Q140 266 290 294 T580 280 L720 272 L720 360 L0 360 Z'
    : 'M0 272 L140 282 Q290 298 440 270 T720 302 L720 360 L0 360 Z';

  return (
    <svg
      viewBox="0 0 720 360"
      preserveAspectRatio={isLeft ? 'xMaxYMax slice' : 'xMinYMax slice'}
      className="pointer-events-none absolute inset-x-0 bottom-0 h-[44vh] min-h-[260px] w-full"
      aria-hidden="true"
    >
      <defs>
        <linearGradient id={`dh-ny-far-${side}`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#355E50" stopOpacity="0.92" />
          <stop offset="100%" stopColor="#122C23" stopOpacity="0.98" />
        </linearGradient>
        <linearGradient id={`dh-ny-mid-${side}`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#1B3E33" />
          <stop offset="100%" stopColor="#0C211A" />
        </linearGradient>
        <linearGradient id={`dh-ny-mist-${side}`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#EBD6B8" stopOpacity="0.18" />
          <stop offset="100%" stopColor="#102921" stopOpacity="0.06" />
        </linearGradient>
      </defs>
      {/* Distant snow-kissed Himalayan peaks */}
      <path d={farPeak} fill={`url(#dh-ny-far-${side})`} />
      {/* Subtle golden moonlight / dawn snow highlights */}
      <path d={snowFacet} fill="#F4DFAD" fillOpacity="0.22" />
      {/* Soft ridge rim highlight */}
      <path
        d={
          isLeft
            ? 'M0 245 L75 182 L152 214 L250 132 L348 198 L452 108 L545 178 L630 88 L720 42'
            : 'M0 42 L88 94 L176 176 L278 112 L386 196 L484 134 L578 212 L652 178 L720 240'
        }
        fill="none"
        stroke="#E8C77F"
        strokeWidth="1.2"
        strokeOpacity="0.48"
      />
      {/* Mid forested ridge */}
      <path d={midRidge} fill={`url(#dh-ny-mid-${side})`} />
      {/* Drifting valley mist */}
      <path d={mistPath} fill={`url(#dh-ny-mist-${side})`} className="dh-ny-mist" />
      {/* Foreground deodar pines */}
      {pines.map((p, idx) => (
        <path key={idx} d={pinePath(p.x, p.baseY, p.h, p.w)} fill={p.fill} />
      ))}
    </svg>
  );
}

/**
 * Combined B + C Himalayan New Year 2027 Opening Animation.
 * - Plays once per browser session on `/` only (auto-expires after 7 Jan 2027).
 * - Supports `?preview=ny2027` to replay anytime.
 * - Skips automatically for reduced-motion preferences and headless crawlers.
 * - Pure CSS/SVG GPU transforms, zero external libraries, unmounts cleanly after ~4.9s.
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
    const tOpen = window.setTimeout(() => setPhase('revealing'), 1250);
    const tSky = window.setTimeout(() => setPhase('sky'), 2500);
    const tDone = window.setTimeout(() => setPhase('hidden'), 4950);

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
      {/* Layer 1: Option B Champagne-Gold Sky Starbursts over the real revealed homepage */}
      <svg
        viewBox="0 0 1440 740"
        preserveAspectRatio="xMidYMin slice"
        className="pointer-events-none absolute inset-x-0 top-[99px] h-[calc(100%-99px)] w-full overflow-hidden"
      >
        {SKY_BURSTS.map((b) => (
          <CurtainStarburst
            key={b.id}
            cx={b.cx}
            cy={b.cy}
            r={b.r}
            rays={b.rays}
            delay={b.delay}
            main={b.main}
            tip={b.tip}
          />
        ))}
      </svg>

      {/* Layer 2: Floating Greeting Pill over open Kinnaur Kailash sky */}
      <div className="pointer-events-none absolute inset-x-0 top-[116px] flex justify-center px-4 sm:top-[120px]">
        <div className="dh-ny-sky-pill inline-flex items-center gap-2 rounded-full border border-[#EFD28C]/60 bg-[#0F2A22]/92 px-4 py-2 text-[11.5px] font-semibold uppercase tracking-[0.16em] text-[#F8E3AB] shadow-[0_14px_30px_rgba(0,0,0,0.34)] backdrop-blur-sm sm:px-5 sm:text-[12.5px]">
          <span className="text-[#E7C068]">✦</span>
          <span>Happy New Year 2027</span>
          <span className="hidden text-[#E7C068] sm:inline">·</span>
          <span className="hidden text-[#FFFDF9]/90 sm:inline">From the Himalayas</span>
          <span className="text-[#E7C068]">✦</span>
        </div>
      </div>

      {/* Layer 3: Subtle warm dawn flash as doors glide apart */}
      {showCurtain ? (
        <div
          className={`pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_50%_46%,rgba(244,216,144,0.34)_0%,rgba(244,216,144,0.06)_48%,transparent_72%)] transition-opacity duration-1000 ${
            isOpening ? 'opacity-0' : 'opacity-100'
          }`}
        />
      ) : null}

      {/* Layer 4: Option C Layered Himalayan Mountain Split Curtains */}
      {showCurtain ? (
        <>
          {/* Left Curtain Door */}
          <div
            className="absolute inset-y-0 left-0 w-[50.4%] overflow-hidden bg-[linear-gradient(135deg,#081914_0%,#122D25_58%,#1A3B30_100%)] border-r-[1.5px] border-[#DFB969]/85 shadow-[12px_0_40px_rgba(0,0,0,0.45)] transition-transform duration-[1220ms] ease-[cubic-bezier(0.76,0,0.24,1)] will-change-transform"
            style={{ transform: isOpening ? 'translate3d(-102%, 0, 0)' : 'translate3d(0, 0, 0)' }}
          >
            {/* Architectural gold hairline corner frame */}
            <div className="pointer-events-none absolute inset-y-5 left-5 right-0 rounded-l-2xl border-y border-l border-[#D9B266]/28 sm:inset-y-7 sm:left-7" />
            {/* Sunrise glow rising at the center seam horizon */}
            <div className="dh-ny-sun pointer-events-none absolute -right-40 bottom-[26%] h-[340px] w-[340px] rounded-full bg-[radial-gradient(circle,rgba(235,193,104,0.34)_0%,rgba(201,107,69,0.14)_45%,transparent_72%)]" />
            {/* Night stars */}
            <svg className="pointer-events-none absolute inset-0 h-[62%] w-full" viewBox="0 0 100 60" preserveAspectRatio="none">
              {NIGHT_STARS.filter((s) => s.x <= 52).map((s, idx) => (
                <circle
                  key={idx}
                  cx={s.x * 1.92}
                  cy={s.y}
                  r={s.r * 0.36}
                  fill={s.color}
                  className="dh-ny-star"
                  style={{ animationDelay: s.delay, animationDuration: s.dur }}
                />
              ))}
            </svg>
            <MountainDoorSvg side="left" />
          </div>

          {/* Right Curtain Door */}
          <div
            className="absolute inset-y-0 right-0 w-[50.4%] overflow-hidden bg-[linear-gradient(225deg,#081914_0%,#122D25_58%,#1A3B30_100%)] border-l-[1.5px] border-[#DFB969]/85 shadow-[-12px_0_40px_rgba(0,0,0,0.45)] transition-transform duration-[1220ms] ease-[cubic-bezier(0.76,0,0.24,1)] will-change-transform"
            style={{ transform: isOpening ? 'translate3d(102%, 0, 0)' : 'translate3d(0, 0, 0)' }}
          >
            {/* Architectural gold hairline corner frame */}
            <div className="pointer-events-none absolute inset-y-5 left-0 right-5 rounded-r-2xl border-y border-r border-[#D9B266]/28 sm:inset-y-7 sm:right-7" />
            {/* Sunrise glow rising at the center seam horizon */}
            <div className="dh-ny-sun pointer-events-none absolute -left-40 bottom-[26%] h-[340px] w-[340px] rounded-full bg-[radial-gradient(circle,rgba(235,193,104,0.34)_0%,rgba(201,107,69,0.14)_45%,transparent_72%)]" />
            {/* Night stars */}
            <svg className="pointer-events-none absolute inset-0 h-[62%] w-full" viewBox="0 0 100 60" preserveAspectRatio="none">
              {NIGHT_STARS.filter((s) => s.x > 52).map((s, idx) => (
                <circle
                  key={idx}
                  cx={(s.x - 50) * 1.92}
                  cy={s.y}
                  r={s.r * 0.36}
                  fill={s.color}
                  className="dh-ny-star"
                  style={{ animationDelay: s.delay, animationDuration: s.dur }}
                />
              ))}
            </svg>
            {/* Tiny soaring Himalayan birds near the golden horizon */}
            <svg
              viewBox="0 0 140 50"
              className="dh-ny-birds pointer-events-none absolute left-[6%] top-[34%] h-10 w-28 opacity-75"
            >
              <path
                d="M12 24q7-9 14 0q7-9 14 0M56 14q6-7 12 0q6-7 12 0M96 28q5-6 10 0q5-6 10 0"
                fill="none"
                stroke="#F0D48D"
                strokeWidth="1.5"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
            <MountainDoorSvg side="right" />
          </div>

          {/* Center Medallion Lockup (crosses seam cleanly inside its own deep-pine halo) */}
          <div
            className={`pointer-events-none absolute inset-0 z-10 flex items-center justify-center px-6 transition-all duration-[420ms] ease-out ${
              isOpening ? 'scale-105 opacity-0' : 'scale-100 opacity-100'
            }`}
          >
            <div className="relative flex flex-col items-center px-10 py-8 text-center sm:px-14 sm:py-10">
              {/* Seamless feathered circular halo hiding the seam directly behind the lockup (zero rectangular edge) */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute -inset-x-12 -inset-y-6 -z-10 rounded-full bg-[radial-gradient(ellipse_at_center,rgba(16,42,34,0.98)_0%,rgba(16,42,34,0.92)_42%,rgba(16,42,34,0)_70%)]"
              />
              {/* Two delicate mini golden sparkles flanking the medallion */}
              <svg
                viewBox="0 0 360 220"
                className="pointer-events-none absolute inset-0 h-full w-full overflow-visible"
              >
                <g className="dh-ny-spark-a" style={{ transformOrigin: '38px 72px' }}>
                  <path d="M38 56 L41 69 L54 72 L41 75 L38 88 L35 75 L22 72 L35 69 Z" fill="#F2D388" />
                </g>
                <g className="dh-ny-spark-b" style={{ transformOrigin: '322px 136px' }}>
                  <path d="M322 122 L324.5 133.5 L336 136 L324.5 138.5 L322 150 L319.5 138.5 L308 136 L319.5 133.5 Z" fill="#F7E4AE" />
                </g>
                <g className="dh-ny-spark-c" style={{ transformOrigin: '308px 46px' }}>
                  <path d="M308 38 L310 44 L316 46 L310 48 L308 54 L306 48 L300 46 L306 44 Z" fill="#E2A27A" />
                </g>
              </svg>

              <div className="dh-ny-medallion flex h-24 w-28 items-center justify-center rounded-full border border-[#DFB969]/55 bg-[#0F2A22] shadow-[0_0_48px_rgba(223,185,105,0.22)]">
                <BrandCrest light className="h-14 w-20" />
              </div>

              <p className="dh-ny-fade-up mt-4 text-[11px] font-semibold uppercase tracking-[0.34em] text-[#ECC97C] sm:text-[12px]">
                Dear Hills · Happy New Year
              </p>

              <div
                className="dh-ny-fade-up mt-1 font-serif text-[72px] font-medium leading-[0.95] tracking-[0.08em] text-[#FFFDF9] sm:text-[96px]"
                style={{
                  fontVariantNumeric: 'lining-nums tabular-nums',
                  textShadow: '0 4px 28px rgba(235, 193, 104, 0.25)',
                }}
              >
                2027
              </div>

              <div className="dh-ny-line mt-3 h-px w-36 bg-gradient-to-r from-transparent via-[#DFB969] to-transparent sm:w-44" />

              <p className="dh-ny-fade-up mt-3 text-[11px] font-medium uppercase tracking-[0.18em] text-[#FFFDF9]/80 sm:text-[12.5px]">
                From the Himalayas, with heart
              </p>
            </div>
          </div>

          {/* Always-accessible top-right Skip button */}
          {!isOpening ? (
            <button
              type="button"
              onClick={() => setPhase('hidden')}
              className="pointer-events-auto absolute right-5 top-5 z-20 rounded-full border border-[#DFB969]/45 bg-[#0A1D17]/75 px-4 py-1.5 text-[11.5px] font-semibold uppercase tracking-[0.14em] text-[#F5E2B3] backdrop-blur-sm transition-colors hover:bg-[#16382E] hover:text-white"
            >
              Skip →
            </button>
          ) : null}
        </>
      ) : null}
    </div>
  );
}
