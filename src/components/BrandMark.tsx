import { Link } from 'react-router-dom';

export function BrandCrest({
  light = false,
  className = 'h-10 w-12 sm:h-11 sm:w-14',
}: {
  light?: boolean;
  className?: string;
}) {
  const mountain = light ? '#FFF9F0' : '#103C2F';
  const snow = light ? '#103C2F' : '#FFF9F0';
  const valley = light ? '#EBD6B8' : '#184D3D';
  const birds = light ? '#EBD6B8' : '#103C2F';

  return (
    <svg
      viewBox="0 0 88 64"
      className={`${className} shrink-0 transition-transform duration-300 ease-out group-hover:scale-[1.03]`}
      aria-hidden="true"
    >
      {/* Warm terracotta sun behind peaks */}
      <circle cx="43" cy="24" r="14.5" fill="#C76B46" />
      {/* Soaring mountain birds */}
      <path
        d="M57 12.5q2-2.2 4 0q2-2.2 4 0M62 17q1.6-1.8 3.2 0q1.6-1.8 3.2 0M53.5 16.5q1.4-1.5 2.8 0q1.4-1.5 2.8 0"
        fill="none"
        stroke={birds}
        strokeWidth="1.25"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      {/* Main Himalayan peak silhouette */}
      <path d="M12 43 L27 25 L34 31 L45 14 L57 31 L64 23 L76 43 Z" fill={mountain} />
      {/* Crisp snow-lit ridge facets */}
      <path d="M45 14 L49 27 L43 32 L38 26 Z" fill={snow} fillOpacity="0.92" />
      <path d="M27 25 L30 33 L24 34 Z" fill={snow} fillOpacity="0.88" />
      <path d="M64 23 L67 31 L61 32 Z" fill={snow} fillOpacity="0.85" />
      {/* Evergreen pine silhouettes */}
      <path d="M10 42 l3.5-8 l3.5 8 Z M15 41 l3-6.5 l3 6.5 Z M69 42 l3.2-7.5 l3.2 7.5 Z" fill={mountain} />
      {/* Terraced green valley sweeps at base */}
      <path d="M6 44 C26 38, 48 41, 82 47 C62 50, 32 47, 6 44 Z" fill={mountain} />
      <path d="M14 50 C34 45, 56 47, 78 52 C56 54, 34 52, 14 50 Z" fill={valley} />
      <path d="M24 55 C40 52, 56 53, 70 56 C52 57.5, 36 56.5, 24 55 Z" fill={valley} fillOpacity="0.75" />
    </svg>
  );
}

export function BrandLogo({
  compact = false,
  light = false,
  to = '/',
}: {
  compact?: boolean;
  light?: boolean;
  to?: string;
}) {
  return (
    <Link to={to} className="group inline-flex items-center gap-2 sm:gap-2.5" aria-label="DearHills home">
      <BrandCrest light={light} className="h-9 w-12 sm:h-11 sm:w-14" />
      <span className="leading-none">
        <span
          className={`inline-flex items-baseline font-serif text-[20px] min-[360px]:text-[22px] sm:text-[26px] lg:text-[28px] font-semibold tracking-[-0.01em] transition-colors duration-200 ${
            light ? 'text-[#FFF9F0] group-hover:text-[#EBD6B8]' : 'text-[#103C2F] group-hover:text-[#C76B46]'
          }`}
        >
          <span>DearH</span>
          <span className="relative inline-block">
            i
            {/* Sprouting dual mountain leaves above the i */}
            <svg
              viewBox="0 0 18 14"
              className="pointer-events-none absolute -top-2.5 left-1/2 h-3 w-4 -translate-x-1/2"
              aria-hidden="true"
            >
              <path d="M8 12 C4 10, 1 6, 2 2 C6 2, 9 6, 8 12 Z" fill={light ? '#EBD6B8' : '#2D6A4F'} />
              <path d="M9 12 C10 7, 13 3, 17 2 C16 6, 13 10, 9 12 Z" fill={light ? '#FFF9F0' : '#103C2F'} />
            </svg>
          </span>
          <span>lls</span>
        </span>
        {!compact ? (
          <span className="mt-0.5 flex items-center gap-1.5">
            <span className={`h-[1px] w-2.5 sm:w-3 ${light ? 'bg-[#EBD6B8]/60' : 'bg-[#103C2F]/45'}`} aria-hidden="true" />
            <span
              className={`block whitespace-nowrap text-[7.5px] sm:text-[8.5px] lg:text-[9px] font-medium tracking-[0.06em] transition-colors duration-200 ${
                light ? 'text-[#EBD6B8]/90' : 'text-[#52635C]'
              }`}
            >
              Discover the heart of the hills
            </span>
            <span className={`hidden sm:block h-[1px] w-2.5 sm:w-3 ${light ? 'bg-[#EBD6B8]/60' : 'bg-[#103C2F]/45'}`} aria-hidden="true" />
          </span>
        ) : null}
      </span>
    </Link>
  );
}
