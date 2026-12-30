import type { ReactNode } from 'react';

interface PineSpec {
  x: number;
  baseY: number;
  height: number;
  width: number;
  tiers: number;
  fill: string;
  opacity?: number;
}

function buildPinePath(x: number, baseY: number, height: number, width: number, tiers: number): string {
  const topY = baseY - height;
  const parts: string[] = [`M ${x.toFixed(1)} ${topY.toFixed(1)}`];
  // Right boughs going downward with slightly irregular Himalayan deodar droop
  for (let i = 1; i <= tiers; i++) {
    const t = i / tiers;
    const yOut = topY + height * t * 0.92;
    const droop = height * (0.018 + (i % 2) * 0.012);
    const spread = (width * 0.5) * Math.pow(t, 0.78) * (0.9 + ((i * 7) % 3) * 0.08);
    const yIn = yOut - height * (0.055 - t * 0.012);
    const inset = spread * (0.42 + (i % 2) * 0.08);
    parts.push(`L ${(x + spread).toFixed(1)} ${(yOut + droop).toFixed(1)}`);
    if (i < tiers) {
      parts.push(`L ${(x + inset).toFixed(1)} ${yIn.toFixed(1)}`);
    }
  }
  // Trunk base
  parts.push(`L ${(x + width * 0.08).toFixed(1)} ${baseY.toFixed(1)}`);
  parts.push(`L ${(x - width * 0.08).toFixed(1)} ${baseY.toFixed(1)}`);
  // Left boughs going back up symmetrically with subtle organic asymmetry
  for (let i = tiers; i >= 1; i--) {
    const t = i / tiers;
    const yOut = topY + height * t * 0.92;
    const droop = height * (0.02 + ((i + 1) % 2) * 0.011);
    const spread = (width * 0.5) * Math.pow(t, 0.78) * (0.88 + ((i * 5) % 3) * 0.09);
    const yIn = yOut - height * (0.052 - t * 0.01);
    const inset = spread * (0.44 + ((i + 1) % 2) * 0.07);
    parts.push(`L ${(x - spread).toFixed(1)} ${(yOut + droop).toFixed(1)}`);
    if (i > 1) {
      parts.push(`L ${(x - inset).toFixed(1)} ${yIn.toFixed(1)}`);
    }
  }
  parts.push('Z');
  return parts.join(' ');
}

const BACK_PINES: PineSpec[] = [
  { x: 40, baseY: 325, height: 185, width: 64, tiers: 7, fill: '#6D887C', opacity: 0.42 },
  { x: 112, baseY: 325, height: 145, width: 52, tiers: 6, fill: '#7B9589', opacity: 0.36 },
  { x: 175, baseY: 325, height: 118, width: 44, tiers: 6, fill: '#88A095', opacity: 0.30 },
  { x: 255, baseY: 325, height: 86, width: 34, tiers: 5, fill: '#97ACA2', opacity: 0.24 },
  { x: 1345, baseY: 325, height: 88, width: 34, tiers: 5, fill: '#97ACA2', opacity: 0.24 },
  { x: 1418, baseY: 325, height: 120, width: 44, tiers: 6, fill: '#88A095', opacity: 0.30 },
  { x: 1488, baseY: 325, height: 158, width: 56, tiers: 6, fill: '#7B9589', opacity: 0.36 },
  { x: 1562, baseY: 325, height: 192, width: 66, tiers: 7, fill: '#6D887C', opacity: 0.42 },
];

const MID_PINES: PineSpec[] = [
  { x: 18, baseY: 326, height: 220, width: 78, tiers: 8, fill: '#3E5F53', opacity: 0.52 },
  { x: 86, baseY: 326, height: 168, width: 60, tiers: 7, fill: '#4A6B5E', opacity: 0.46 },
  { x: 148, baseY: 326, height: 126, width: 48, tiers: 6, fill: '#57786A', opacity: 0.38 },
  { x: 215, baseY: 326, height: 92, width: 38, tiers: 5, fill: '#698578', opacity: 0.30 },
  { x: 1388, baseY: 326, height: 94, width: 38, tiers: 5, fill: '#698578', opacity: 0.30 },
  { x: 1456, baseY: 326, height: 132, width: 48, tiers: 6, fill: '#57786A', opacity: 0.38 },
  { x: 1522, baseY: 326, height: 176, width: 62, tiers: 7, fill: '#4A6B5E', opacity: 0.46 },
  { x: 1586, baseY: 326, height: 228, width: 82, tiers: 8, fill: '#3E5F53', opacity: 0.52 },
];

const FORE_PINES: PineSpec[] = [
  { x: 52, baseY: 328, height: 162, width: 62, tiers: 7, fill: '#1A392F', opacity: 0.85 },
  { x: 122, baseY: 328, height: 102, width: 44, tiers: 6, fill: '#224438', opacity: 0.72 },
  { x: 14, baseY: 328, height: 205, width: 76, tiers: 8, fill: '#132E26', opacity: 0.92 },
  { x: 1502, baseY: 328, height: 108, width: 44, tiers: 6, fill: '#224438', opacity: 0.72 },
  { x: 1554, baseY: 328, height: 168, width: 64, tiers: 7, fill: '#1A392F', opacity: 0.85 },
  { x: 1594, baseY: 328, height: 210, width: 78, tiers: 8, fill: '#132E26', opacity: 0.92 },
];

/**
 * Full-bleed atmospheric Himalayan ridge and deodar pine silhouette rising
 * delicately from the bottom corners over the warm parchment page canvas.
 */
export function HimalayanHorizonBackdrop({ className = '' }: { className?: string }) {
  return (
    <div
      aria-hidden="true"
      className={`pointer-events-none select-none overflow-hidden ${className}`}
    >
      <svg
        viewBox="0 0 1600 320"
        preserveAspectRatio="xMidYMax slice"
        className="block h-full w-full"
      >
        <defs>
          <linearGradient id="dh-ridge-far" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#CED6CE" stopOpacity="0.46" />
            <stop offset="100%" stopColor="#E4EAE2" stopOpacity="0.08" />
          </linearGradient>
          <linearGradient id="dh-ridge-mid" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#9FB2A7" stopOpacity="0.44" />
            <stop offset="100%" stopColor="#D7E0D8" stopOpacity="0.22" />
          </linearGradient>
          <linearGradient id="dh-ridge-near" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#5D7B6E" stopOpacity="0.42" />
            <stop offset="100%" stopColor="#26473B" stopOpacity="0.52" />
          </linearGradient>
          <linearGradient id="dh-mist-top" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#FBF5EC" stopOpacity="1" />
            <stop offset="36%" stopColor="#FBF5EC" stopOpacity="0.6" />
            <stop offset="100%" stopColor="#FBF5EC" stopOpacity="0" />
          </linearGradient>
          <linearGradient id="dh-mist-center" x1="0" y1="0" x2="1" y2="0">
            <stop offset="0%" stopColor="#FBF5EC" stopOpacity="0" />
            <stop offset="28%" stopColor="#FBF5EC" stopOpacity="0.42" />
            <stop offset="50%" stopColor="#FBF5EC" stopOpacity="0.58" />
            <stop offset="72%" stopColor="#FBF5EC" stopOpacity="0.42" />
            <stop offset="100%" stopColor="#FBF5EC" stopOpacity="0" />
          </linearGradient>
        </defs>

        {/* Distant hazy peaks */}
        <path
          d="M0 245 Q130 160 250 185 T510 155 Q660 120 790 175 T1070 132 Q1230 112 1380 170 T1600 148 L1600 320 L0 320 Z"
          fill="url(#dh-ridge-far)"
        />
        {/* Mid misty valley ridge */}
        <path
          d="M0 228 Q165 162 340 218 Q490 252 670 210 Q830 172 1010 216 Q1190 256 1350 198 Q1490 152 1600 206 L1600 320 L0 320 Z"
          fill="url(#dh-ridge-mid)"
        />
        {/* Background pine line */}
        {BACK_PINES.map((pine, idx) => (
          <path
            key={`b-${idx}`}
            d={buildPinePath(pine.x, pine.baseY, pine.height, pine.width, pine.tiers)}
            fill={pine.fill}
            opacity={pine.opacity}
          />
        ))}
        {/* Mid pine cluster */}
        {MID_PINES.map((pine, idx) => (
          <path
            key={`m-${idx}`}
            d={buildPinePath(pine.x, pine.baseY, pine.height, pine.width, pine.tiers)}
            fill={pine.fill}
            opacity={pine.opacity}
          />
        ))}
        {/* Soft near foothill */}
        <path
          d="M0 264 Q140 222 290 268 Q520 304 800 282 Q1090 260 1310 270 Q1460 232 1600 262 L1600 320 L0 320 Z"
          fill="url(#dh-ridge-near)"
        />
        {/* Crisp foreground deodar pines */}
        {FORE_PINES.map((pine, idx) => (
          <path
            key={`f-${idx}`}
            d={buildPinePath(pine.x, pine.baseY, pine.height, pine.width, pine.tiers)}
            fill={pine.fill}
            opacity={pine.opacity}
          />
        ))}

        {/* Soft atmospheric morning mist */}
        <rect x="0" y="0" width="1600" height="230" fill="url(#dh-mist-top)" />
        <rect x="260" y="120" width="1080" height="200" fill="url(#dh-mist-center)" />
      </svg>
    </div>
  );
}

/**
 * Delicate snow-peak ink & watercolor corner accent tucked in the top-right
 * of the Order Summary card. Fades invisibly into #FFFDF9.
 */
export function SummaryMountainPeaks({ className = '' }: { className?: string }) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 260 104"
      className={`pointer-events-none select-none ${className}`}
      fill="none"
    >
      <defs>
        <linearGradient id="dh-peak-fade-y" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#FFFDF9" stopOpacity="0" />
          <stop offset="68%" stopColor="#FFFDF9" stopOpacity="0.18" />
          <stop offset="100%" stopColor="#FFFDF9" stopOpacity="1" />
        </linearGradient>
        <linearGradient id="dh-peak-fade-x" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stopColor="#FFFDF9" stopOpacity="1" />
          <stop offset="32%" stopColor="#FFFDF9" stopOpacity="0.2" />
          <stop offset="100%" stopColor="#FFFDF9" stopOpacity="0" />
        </linearGradient>
      </defs>

      {/* Distant peak left */}
      <path d="M22 92 L78 44 L132 92 Z" fill="#DFE5E1" opacity="0.65" />
      <path d="M78 44 L94 64 L82 68 L88 86 L132 92 Z" fill="#BCC6C2" opacity="0.65" />

      {/* Hero snow peak center-right */}
      <path d="M76 96 L154 16 L246 96 Z" fill="#EEF1EE" opacity="0.92" />
      {/* Sunlit left snow ridges */}
      <path d="M154 16 L128 50 L142 52 L112 88 L154 96 L154 16 Z" fill="#FFFFFF" opacity="0.95" />
      {/* Shadowed right rock faces */}
      <path d="M154 16 L169 40 L158 46 L176 68 L166 76 L192 96 L246 96 Z" fill="#9FAFAE" opacity="0.68" />
      <path d="M154 16 L164 43 L150 56 L161 72 L149 96 L192 96 L166 76 L176 68 L158 46 L169 40 Z" fill="#C4CECC" opacity="0.72" />

      {/* Secondary peak far right */}
      <path d="M180 96 L222 38 L260 76 L260 96 Z" fill="#E3E8E5" opacity="0.88" />
      <path d="M222 38 L236 58 L228 65 L246 96 L260 96 L260 76 Z" fill="#A6B4B1" opacity="0.65" />

      {/* Lower foothill mist contour */}
      <path d="M40 96 Q104 72 162 82 T260 70 L260 104 L40 104 Z" fill="#D5DFDA" opacity="0.38" />

      {/* Subtle ridge ink accents */}
      <path d="M78 44 L154 16 L222 38" stroke="#9AA8A5" strokeWidth="0.6" strokeOpacity="0.32" />
      <path d="M154 16 L162 44 L152 60" stroke="#7E908D" strokeWidth="0.7" strokeOpacity="0.3" />

      {/* Soft seamless cream edge fades */}
      <rect x="0" y="0" width="260" height="104" fill="url(#dh-peak-fade-y)" />
      <rect x="0" y="0" width="120" height="104" fill="url(#dh-peak-fade-x)" />
    </svg>
  );
}

export function CheckoutStepGlyph({ icon, className = 'h-4 w-4' }: { icon: 'bag' | 'pin' | 'card' | 'check'; className?: string }) {
  if (icon === 'check') {
    return (
      <svg viewBox="0 0 16 16" className={className} fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
        <path d="M3 8.5 6.2 11.5 13 4.5" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    );
  }
  if (icon === 'bag') {
    return (
      <svg viewBox="0 0 24 24" className={className} fill="none" stroke="currentColor" strokeWidth="1.75" aria-hidden="true">
        <path d="M6 8h12l1 12H5L6 8Z" strokeLinejoin="round" />
        <path d="M9 8V6a3 3 0 0 1 6 0v2" strokeLinecap="round" />
      </svg>
    );
  }
  if (icon === 'pin') {
    return (
      <svg viewBox="0 0 24 24" className={className} fill="none" stroke="currentColor" strokeWidth="1.75" aria-hidden="true">
        <path d="M12 21s-6.5-5.5-6.5-10.5a6.5 6.5 0 1 1 13 0C18.5 15.5 12 21 12 21Z" strokeLinejoin="round" />
        <circle cx="12" cy="10.5" r="2.3" />
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 24 24" className={className} fill="none" stroke="currentColor" strokeWidth="1.75" aria-hidden="true">
      <rect x="3" y="5.5" width="18" height="13" rx="2" />
      <path d="M3 10h18M7 14.5h4" strokeLinecap="round" />
    </svg>
  );
}

export function TrustPill({
  icon,
  title,
  subtitle,
}: {
  icon: ReactNode;
  title: string;
  subtitle: string;
}) {
  return (
    <div className="flex items-center gap-3">
      <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-[#E5DDD0] bg-[#FFFDF9]/90 text-[#132E26] shadow-[0_2px_8px_rgba(19,46,38,0.05)]">
        {icon}
      </span>
      <div className="min-w-0 leading-tight">
        <p className="text-[12.5px] font-semibold text-[#132E26]">{title}</p>
        <p className="mt-0.5 text-[11px] text-[#5C6660]">{subtitle}</p>
      </div>
    </div>
  );
}
