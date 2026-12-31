import { type RefObject, useEffect, useRef, useState } from 'react';

interface Flake {
  x: number;
  y: number;
  r: number;
  depth: 0 | 1 | 2;
  speedY: number;
  driftBase: number;
  swayAmp: number;
  swayFreq: number;
  phase: number;
  rot: number;
  rotSpeed: number;
  opacity: number;
  kind: 'dust' | 'crystal' | 'bokeh' | 'spark';
}

function clamp01(v: number) {
  return Math.max(0, Math.min(1, v));
}

function createFlake(w: number, h: number, randomY: boolean): Flake {
  const roll = Math.random();
  const depth: 0 | 1 | 2 = roll < 0.5 ? 0 : roll < 0.85 ? 1 : 2;
  const kindRoll = Math.random();
  let kind: Flake['kind'] = 'dust';
  if (kindRoll > 0.91) kind = 'spark';
  else if (depth === 2 && kindRoll > 0.55) kind = 'bokeh';
  else if (depth >= 1 && kindRoll > 0.42) kind = 'crystal';

  const r =
    kind === 'bokeh'
      ? 5.5 + Math.random() * 5.5
      : kind === 'crystal'
        ? 3.2 + Math.random() * 3.8
        : kind === 'spark'
          ? 2 + Math.random() * 2.2
          : depth === 0
            ? 1.1 + Math.random() * 1.4
            : 1.8 + Math.random() * 1.9;

  return {
    x: Math.random() * (w + 80) - 40,
    y: randomY ? Math.random() * h : -20 - Math.random() * h * 0.25,
    r,
    depth,
    speedY:
      depth === 0
        ? 0.45 + Math.random() * 0.45
        : depth === 1
          ? 0.95 + Math.random() * 0.85
          : 1.45 + Math.random() * 1.25,
    driftBase: -0.18 + Math.random() * 0.52,
    swayAmp: depth === 0 ? 0.28 : depth === 1 ? 0.65 : 1.05,
    swayFreq: 0.008 + Math.random() * 0.012,
    phase: Math.random() * Math.PI * 2,
    rot: Math.random() * Math.PI * 2,
    rotSpeed: (-0.018 + Math.random() * 0.036) * (depth === 2 ? 1.2 : 0.9),
    opacity:
      kind === 'bokeh'
        ? 0.42 + Math.random() * 0.28
        : kind === 'spark'
          ? 0.72 + Math.random() * 0.28
          : depth === 0
            ? 0.48 + Math.random() * 0.28
            : depth === 1
              ? 0.72 + Math.random() * 0.24
              : 0.86 + Math.random() * 0.14,
    kind,
  };
}

function drawCrystal(ctx: CanvasRenderingContext2D, r: number, alpha: number) {
  ctx.save();
  ctx.strokeStyle = `rgba(255, 255, 255, ${alpha})`;
  ctx.shadowColor = `rgba(74, 114, 138, ${alpha * 0.55})`;
  ctx.shadowBlur = 4;
  ctx.lineWidth = Math.max(0.8, r * 0.2);
  ctx.lineCap = 'round';
  for (let i = 0; i < 6; i++) {
    ctx.rotate(Math.PI / 3);
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(0, -r);
    ctx.stroke();
    // Delicate side branches on larger flakes
    if (r >= 4.2) {
      const b1 = -r * 0.56;
      const bLen = r * 0.34;
      ctx.beginPath();
      ctx.moveTo(0, b1);
      ctx.lineTo(-bLen * 0.75, b1 - bLen * 0.55);
      ctx.moveTo(0, b1);
      ctx.lineTo(bLen * 0.75, b1 - bLen * 0.55);
      ctx.stroke();
    }
  }
  ctx.restore();
}

function drawSparkle(ctx: CanvasRenderingContext2D, r: number, alpha: number) {
  ctx.save();
  const grad = ctx.createRadialGradient(0, 0, 0, 0, 0, r * 2.2);
  grad.addColorStop(0, `rgba(255, 250, 224, ${alpha})`);
  grad.addColorStop(0.4, `rgba(230, 195, 116, ${alpha * 0.6})`);
  grad.addColorStop(1, 'rgba(230, 195, 116, 0)');
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.arc(0, 0, r * 2.2, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = `rgba(255, 253, 245, ${alpha})`;
  ctx.beginPath();
  for (let i = 0; i < 4; i++) {
    const a = (i * Math.PI) / 2;
    const outer = r * 1.45;
    const inner = r * 0.28;
    const ox = Math.cos(a) * outer;
    const oy = Math.sin(a) * outer;
    const ix = Math.cos(a + Math.PI / 4) * inner;
    const iy = Math.sin(a + Math.PI / 4) * inner;
    if (i === 0) ctx.moveTo(ox, oy);
    else ctx.lineTo(ox, oy);
    ctx.lineTo(ix, iy);
  }
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

/** Editorial luxury Himalayan Snowman with Dear Hills forest-green/gold scarf, Himachali cap & glowing lantern */
function HimalayanSnowman() {
  return (
    <svg
      viewBox="0 0 220 265"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className="h-auto w-full drop-shadow-[0_18px_28px_rgba(9,33,26,0.28)]"
      aria-hidden="true"
    >
      <defs>
        <radialGradient id="dh-snow-body" cx="38%" cy="28%" r="72%">
          <stop offset="0%" stopColor="#FFFFFF" />
          <stop offset="56%" stopColor="#F1F6FA" />
          <stop offset="84%" stopColor="#D7E4EE" />
          <stop offset="100%" stopColor="#B8CDDC" />
        </radialGradient>
        <radialGradient id="dh-snow-head" cx="36%" cy="26%" r="70%">
          <stop offset="0%" stopColor="#FFFFFF" />
          <stop offset="60%" stopColor="#F4F8FB" />
          <stop offset="100%" stopColor="#C8DAE6" />
        </radialGradient>
        <radialGradient id="dh-snow-mound" cx="50%" cy="15%" r="85%">
          <stop offset="0%" stopColor="#FFFFFF" />
          <stop offset="65%" stopColor="#E6EFF6" />
          <stop offset="100%" stopColor="#C2D5E3" />
        </radialGradient>
        <radialGradient id="dh-lantern-aura" cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="#FFE89C" stopOpacity="0.92" />
          <stop offset="38%" stopColor="#F2B854" stopOpacity="0.45" />
          <stop offset="100%" stopColor="#F2B854" stopOpacity="0" />
        </radialGradient>
        <linearGradient id="dh-hat-green" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#1B5241" />
          <stop offset="55%" stopColor="#11372B" />
          <stop offset="100%" stopColor="#092018" />
        </linearGradient>
        <linearGradient id="dh-scarf-green" x1="0" y1="0" x2="1" y2="0.4">
          <stop offset="0%" stopColor="#1E5A47" />
          <stop offset="55%" stopColor="#11372B" />
          <stop offset="100%" stopColor="#0B251D" />
        </linearGradient>
        <linearGradient id="dh-carrot" x1="0" y1="0" x2="1" y2="0.5">
          <stop offset="0%" stopColor="#F08B46" />
          <stop offset="55%" stopColor="#D9642A" />
          <stop offset="100%" stopColor="#AD4517" />
        </linearGradient>
      </defs>

      {/* Soft ground shadow beneath snow drift */}
      <ellipse cx="106" cy="249" rx="84" ry="12" fill="#0E2836" fillOpacity="0.18" />

      {/* Layered snow drift base */}
      <path
        d="M14 252 C24 234, 58 228, 102 230 C146 232, 184 235, 198 252 Z"
        fill="url(#dh-snow-mound)"
      />
      <path
        d="M34 248 C54 238, 88 236, 126 240 C152 242, 170 245, 182 252 Z"
        fill="#FFFFFF"
        fillOpacity="0.7"
      />

      {/* Left twig arm gently raised */}
      <g stroke="#5E402D" strokeWidth="4.2" strokeLinecap="round" strokeLinejoin="round">
        <path d="M58 158 C42 148, 28 138, 18 122" />
        <path d="M29 138 L22 129" strokeWidth="2.8" />
        <path d="M35 142 L31 151" strokeWidth="2.6" />
      </g>

      {/* Right twig arm holding warm golden Himalayan lantern */}
      <g stroke="#5E402D" strokeWidth="4.2" strokeLinecap="round" strokeLinejoin="round">
        <path d="M149 156 C164 148, 175 138, 183 128" />
        <path d="M168 143 L175 131" strokeWidth="2.6" />
      </g>

      {/* Bottom snowball */}
      <ellipse cx="104" cy="204" rx="54" ry="46" fill="url(#dh-snow-body)" />
      {/* Subtle warm lantern bounce glow on right lower curve */}
      <ellipse cx="144" cy="196" rx="22" ry="30" fill="#FFD98A" fillOpacity="0.16" />

      {/* Middle snowball */}
      <ellipse cx="104" cy="154" rx="41" ry="35" fill="url(#dh-snow-body)" />
      {/* Warm golden reflection from lantern */}
      <ellipse cx="136" cy="150" rx="18" ry="22" fill="#FFD98A" fillOpacity="0.22" />

      {/* Carved wooden coat buttons */}
      <circle cx="104" cy="149" r="4.1" fill="#183A30" />
      <circle cx="103" cy="147.8" r="1.2" fill="#6F8C82" />
      <circle cx="105" cy="166" r="4.3" fill="#183A30" />
      <circle cx="104" cy="164.8" r="1.2" fill="#6F8C82" />
      <circle cx="105" cy="196" r="4.6" fill="#183A30" />
      <circle cx="103.8" cy="194.6" r="1.3" fill="#6F8C82" />

      {/* Dear Hills forest-green & gold woven scarf tail (sways gently) */}
      <g className="dh-snowman-scarf" style={{ transformOrigin: '78px 128px' }}>
        <path
          d="M72 127 C62 140, 56 164, 59 182 L77 180 C76 162, 79 144, 86 130 Z"
          fill="url(#dh-scarf-green)"
        />
        <path d="M58.5 166 L76.5 164.5" stroke="#E6C374" strokeWidth="2.8" />
        <path d="M59.2 172 L76.8 170.5" stroke="#C96B45" strokeWidth="2" />
        {/* Delicate gold fringe tassels */}
        <path
          d="M61 182 L60 190 M65.5 181.5 L65 189.5 M70 181 L70 189 M74.5 180.5 L75 188.5"
          stroke="#E6C374"
          strokeWidth="1.9"
          strokeLinecap="round"
        />
      </g>

      {/* Head snowball */}
      <circle cx="104" cy="96" r="30.5" fill="url(#dh-snow-head)" />
      {/* Warm rim glow on right cheek */}
      <ellipse cx="127" cy="98" rx="11" ry="18" fill="#FFD98A" fillOpacity="0.22" />

      {/* Scarf neck wrap */}
      <path
        d="M72 120 C84 128, 124 128, 136 120 C138 128, 135 135, 132 137 C118 143, 88 143, 74 137 C70 134, 69 127, 72 120 Z"
        fill="url(#dh-scarf-green)"
      />
      <path d="M74 127 C88 134, 118 134, 133 127" stroke="#E6C374" strokeWidth="2" fill="none" />

      {/* Rosy winter cheeks */}
      <ellipse cx="89" cy="103" rx="6.2" ry="3.8" fill="#E39A86" fillOpacity="0.52" />
      <ellipse cx="119" cy="103" rx="6.2" ry="3.8" fill="#E39A86" fillOpacity="0.52" />

      {/* Glossy coal eyes with bright specular dots */}
      <circle cx="94.5" cy="91" r="3.4" fill="#182124" />
      <circle cx="93.4" cy="89.7" r="1.2" fill="#FFFFFF" />
      <circle cx="113.5" cy="91" r="3.4" fill="#182124" />
      <circle cx="112.4" cy="89.7" r="1.2" fill="#FFFFFF" />

      {/* Tapered shaded carrot nose */}
      <path d="M104 95.5 L127 101.5 L103.5 103.2 Z" fill="url(#dh-carrot)" />
      <path d="M108 98 L109.5 101.5 M114 99.3 L115 101.6 M120 100.4 L120.5 101.6" stroke="#9B3912" strokeWidth="0.9" strokeOpacity="0.45" />

      {/* Warm pebble smile */}
      <circle cx="95.5" cy="110.5" r="1.5" fill="#182124" />
      <circle cx="100.5" cy="113" r="1.6" fill="#182124" />
      <circle cx="106.5" cy="113.2" r="1.6" fill="#182124" />
      <circle cx="112" cy="111.2" r="1.5" fill="#182124" />

      {/* Signature Himachali-banded winter knit cap */}
      <g transform="rotate(-7 104 72)">
        <path
          d="M72 78 C71 50, 88 37, 105 37 C124 37, 138 50, 136 78 Z"
          fill="url(#dh-hat-green)"
        />
        {/* Rolled cap brim with terracotta + champagne-gold geometric Himachali band */}
        <rect x="68" y="69" width="72" height="12.5" rx="6" fill="#0F3026" stroke="#E6C374" strokeWidth="1" strokeOpacity="0.55" />
        <path
          d="M75 75.2 L81 71.2 L87 75.2 L93 71.2 L99 75.2 L105 71.2 L111 75.2 L117 71.2 L123 75.2 L129 71.2 L133 74.2"
          stroke="#C96B45"
          strokeWidth="2.1"
          strokeLinejoin="round"
          fill="none"
        />
        <path
          d="M78 77.2 L84 73.2 L90 77.2 L96 73.2 L102 77.2 L108 73.2 L114 77.2 L120 73.2 L126 77.2 L131 74.2"
          stroke="#E6C374"
          strokeWidth="1.25"
          strokeLinejoin="round"
          fill="none"
        />
        {/* Fluffy snow-dusted pom-pom */}
        <circle cx="105" cy="34" r="9.5" fill="#FFFFFF" />
        <circle cx="107" cy="36" r="7" fill="#E3EDF4" fillOpacity="0.6" />
        {/* Light snow dusting on cap shoulder */}
        <path d="M78 58 C84 51, 95 48, 104 49" stroke="#FFFFFF" strokeWidth="3.2" strokeLinecap="round" strokeOpacity="0.72" />
      </g>

      {/* Hanging glowing brass & glass lantern */}
      <g className="dh-snowman-lantern" style={{ transformOrigin: '183px 128px' }}>
        {/* Warm aura */}
        <circle cx="183" cy="154" r="32" fill="url(#dh-lantern-aura)" className="dh-snowman-lantern-glow" />
        {/* Hanging wire */}
        <path d="M183 128 L183 139" stroke="#B68B45" strokeWidth="1.8" />
        {/* Top brass cap */}
        <path d="M174 143 C176 138, 190 138, 192 143 Z" fill="#C49A4A" />
        {/* Glass core */}
        <rect x="175.5" y="143" width="15" height="20" rx="3" fill="#FFF3C4" stroke="#A67C32" strokeWidth="1.5" />
        {/* Flame */}
        <path
          d="M183 147 C187 152, 187 157, 183 159 C179 157, 179 152, 183 147 Z"
          fill="#FFAC33"
          className="dh-snowman-lantern-glow"
        />
        <circle cx="183" cy="155" r="2.3" fill="#FFFCE6" />
        {/* Bottom base */}
        <rect x="173.5" y="162.5" width="19" height="4.2" rx="2" fill="#9E742E" />
      </g>

      {/* Tiny golden magic sparks floating above lantern */}
      <circle cx="176" cy="118" r="2.1" fill="#F8E19E" className="dh-snowman-spark" />
      <circle cx="195" cy="124" r="1.7" fill="#FFFFFF" className="dh-snowman-spark" style={{ animationDelay: '0.6s' }} />
      <circle cx="186" cy="108" r="1.4" fill="#F8E19E" className="dh-snowman-spark" style={{ animationDelay: '1.15s' }} />
      <circle cx="201" cy="140" r="1.3" fill="#FFFDF4" className="dh-snowman-spark" style={{ animationDelay: '1.7s' }} />
    </svg>
  );
}

/**
 * Scroll-activated magical Himalayan snowfall + left-side editorial snowman
 * strictly tied to `sectionRef` visibility. Smoothly fades in on entry and
 * glides back out when the user scrolls away (0% CPU while hidden).
 */
export function GiftSectionSnowExperience({
  sectionRef,
  onActiveChange,
}: {
  sectionRef: RefObject<HTMLElement | null>;
  onActiveChange?: (active: boolean) => void;
}) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const intensityRef = useRef(0);
  const [intensity, setIntensity] = useState(0);
  const [reducedMotion, setReducedMotion] = useState(false);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    const sync = () => setReducedMotion(mq.matches);
    sync();
    mq.addEventListener?.('change', sync);
    return () => mq.removeEventListener?.('change', sync);
  }, []);

  useEffect(() => {
    if (reducedMotion || typeof window === 'undefined') return;

    let scrollRaf = 0;
    let lastActive = false;

    const measure = () => {
      scrollRaf = 0;
      const el = sectionRef.current;
      if (!el) return;
      const rect = el.getBoundingClientRect();
      const vh = window.innerHeight || 800;

      // Smooth fade-in as section enters from bottom, hold 1 through middle, fade-out as section exits top
      const enter = clamp01((vh * 0.88 - rect.top) / (vh * 0.34));
      const exit = clamp01((rect.bottom - vh * 0.14) / (vh * 0.34));
      const next = Math.min(enter, exit);

      intensityRef.current = next;
      setIntensity((prev) => (Math.abs(prev - next) > 0.015 ? next : prev));

      const isActive = next > 0.12;
      if (isActive !== lastActive) {
        lastActive = isActive;
        onActiveChange?.(isActive);
      }
    };

    const schedule = () => {
      if (!scrollRaf) scrollRaf = window.requestAnimationFrame(measure);
    };

    measure();
    window.addEventListener('scroll', schedule, { passive: true });
    window.addEventListener('resize', schedule, { passive: true });
    return () => {
      window.removeEventListener('scroll', schedule);
      window.removeEventListener('resize', schedule);
      if (scrollRaf) window.cancelAnimationFrame(scrollRaf);
    };
  }, [sectionRef, onActiveChange, reducedMotion]);

  // Retina Canvas Snowfall Loop — runs ONLY while intensity > 0.01
  useEffect(() => {
    if (reducedMotion || intensity <= 0.01) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let w = window.innerWidth;
    let h = window.innerHeight;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);

    const resize = () => {
      w = window.innerWidth;
      h = window.innerHeight;
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();

    const targetCount = w < 640 ? 48 : w < 1200 ? 78 : 108;
    const flakes: Flake[] = Array.from({ length: targetCount }, () => createFlake(w, h, true));

    let raf = 0;
    let t = 0;

    const render = () => {
      t += 1;
      const alphaScale = clamp01(intensityRef.current);
      ctx.clearRect(0, 0, w, h);

      const windGust = Math.sin(t * 0.008) * 0.42 + Math.sin(t * 0.021) * 0.16;

      for (let i = 0; i < flakes.length; i++) {
        const f = flakes[i];
        f.y += f.speedY;
        f.x += f.driftBase + windGust * (0.45 + f.depth * 0.35) + Math.sin(t * f.swayFreq + f.phase) * f.swayAmp;
        f.rot += f.rotSpeed;

        if (f.y > h + 28 || f.x < -50 || f.x > w + 50) {
          flakes[i] = createFlake(w, h, false);
          continue;
        }

        const a = f.opacity * alphaScale;
        ctx.save();
        ctx.translate(f.x, f.y);

        if (f.kind === 'crystal') {
          ctx.rotate(f.rot);
          drawCrystal(ctx, f.r, a);
        } else if (f.kind === 'spark') {
          const twinkle = 0.55 + 0.45 * Math.sin(t * 0.09 + f.phase);
          drawSparkle(ctx, f.r, a * twinkle);
        } else if (f.kind === 'bokeh') {
          const g = ctx.createRadialGradient(0, 0, 0, 0, 0, f.r);
          g.addColorStop(0, `rgba(255, 255, 255, ${a})`);
          g.addColorStop(0.55, `rgba(226, 240, 248, ${a * 0.55})`);
          g.addColorStop(1, 'rgba(200, 224, 238, 0)');
          ctx.fillStyle = g;
          ctx.beginPath();
          ctx.arc(0, 0, f.r, 0, Math.PI * 2);
          ctx.fill();
        } else {
          ctx.shadowColor = `rgba(68, 108, 132, ${a * 0.45})`;
          ctx.shadowBlur = 3;
          ctx.fillStyle = `rgba(255, 255, 255, ${a})`;
          ctx.beginPath();
          ctx.arc(0, 0, f.r, 0, Math.PI * 2);
          ctx.fill();
        }

        ctx.restore();
      }

      if (intensityRef.current > 0.005) {
        raf = window.requestAnimationFrame(render);
      }
    };

    window.addEventListener('resize', resize, { passive: true });
    raf = window.requestAnimationFrame(render);

    return () => {
      window.removeEventListener('resize', resize);
      if (raf) window.cancelAnimationFrame(raf);
    };
  }, [intensity > 0.01, reducedMotion]);

  if (reducedMotion || intensity <= 0.01) return null;

  // Slide snowman smoothly in from the left edge as intensity rises 0 -> 1
  const slideProgress = clamp01((intensity - 0.08) / 0.72);
  const eased = 1 - Math.pow(1 - slideProgress, 3);
  const tx = (1 - eased) * -135;
  const ty = (1 - eased) * 24;
  const rot = (1 - eased) * -8;

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-[35] overflow-hidden"
    >
      {/* Subtle cool-ivory Himalayan winter veil so white snow pops crisply over cream */}
      <div
        className="absolute inset-0 transition-opacity duration-200"
        style={{
          opacity: intensity * 0.92,
          background:
            'radial-gradient(ellipse 90% 55% at 50% 0%, rgba(16, 48, 62, 0.16), transparent 68%), radial-gradient(ellipse 55% 65% at 0% 100%, rgba(16, 48, 62, 0.22), transparent 68%), linear-gradient(180deg, rgba(220, 236, 245, 0.16) 0%, rgba(17, 55, 43, 0.05) 100%)',
        }}
      />

      {/* Silky 60fps Retina snowfall canvas */}
      <canvas ref={canvasRef} className="absolute inset-0 h-full w-full" />

      {/* Medium-size Himalayan Snowman sliding gracefully from left */}
      <div
        className="fixed bottom-14 left-1.5 w-[96px] origin-bottom-left will-change-transform sm:bottom-0 sm:left-4 sm:w-[152px] md:left-6 md:w-[172px] lg:left-7 lg:w-[192px]"
        style={{
          opacity: clamp01(eased * 1.15),
          transform: `translate3d(${tx}%, ${ty}px, 0) rotate(${rot}deg) scale(${0.9 + eased * 0.1})`,
        }}
      >
        <div className="dh-snowman-idle">
          <HimalayanSnowman />
        </div>
      </div>
    </div>
  );
}
