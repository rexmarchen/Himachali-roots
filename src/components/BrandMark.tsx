import { Link } from 'react-router-dom';

export function BrandCrest({
  light = false,
  className = 'h-9 w-9 sm:h-10 sm:w-10',
}: {
  light?: boolean;
  className?: string;
}) {
  const bg = light ? '#FFF9F0' : '#103C2F';
  const frame = light ? '#C76B46' : '#EBD6B8';
  const peak = light ? '#103C2F' : '#FFF9F0';
  const facet = light ? '#092A20' : '#EBD6B8';
  const sun = light ? '#C76B46' : '#EBD6B8';
  const heart = light ? '#103C2F' : '#FFF9F0';

  return (
    <svg
      viewBox="0 0 64 64"
      className={`${className} shrink-0 transition-transform duration-300 ease-out group-hover:scale-[1.03]`}
      aria-hidden="true"
    >
      <rect width="64" height="64" rx="14" fill={bg} />
      <rect
        x="4.5"
        y="4.5"
        width="55"
        height="55"
        rx="10.5"
        fill="none"
        stroke={frame}
        strokeWidth="1.2"
        strokeOpacity="0.55"
      />
      {/* Alpine sun halo */}
      <circle cx="42" cy="20" r="7.5" fill={sun} fillOpacity="0.22" />
      <circle cx="42" cy="20" r="4.2" fill={sun} />
      {/* Twin Himalayan peaks */}
      <path d="M11 43 L25.5 18.5 L35.5 33 L42.5 24 L53 43 Z" fill={peak} />
      {/* Subtle shaded ridge facet for depth */}
      <path d="M25.5 18.5 L30.2 35.5 L20.5 37.5 Z" fill={facet} fillOpacity="0.48" />
      {/* Warm terracotta foothills */}
      <path d="M12.5 43.5 C21 35.5, 29.5 35.5, 37.5 40 C42.5 42.8, 47.5 38.2, 51.5 43.5 Z" fill="#C76B46" />
      {/* Delicate heart crest mark below the ridge */}
      <path
        d="M32 52.8 C29.7 50.9 27.2 49.1 27.2 47 C27.2 45.5 28.4 44.4 29.8 44.4 C30.8 44.4 31.6 45 32 45.8 C32.4 45 33.2 44.4 34.2 44.4 C35.6 44.4 36.8 45.5 36.8 47 C36.8 49.1 34.3 50.9 32 52.8 Z"
        fill={heart}
        fillOpacity="0.92"
      />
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
    <Link to={to} className="group inline-flex items-center gap-2.5 sm:gap-3" aria-label="DEAR HILLS home">
      <BrandCrest light={light} className="h-9 w-9 sm:h-10 sm:w-10 xl:h-11 xl:w-11" />
      <span className="leading-none">
        <span
          className={`block font-serif text-[16.5px] min-[360px]:text-[18px] sm:text-[20px] lg:text-[21.5px] xl:text-[23px] font-medium tracking-[0.06em] transition-colors duration-200 ${
            light ? 'text-[#FFF9F0] group-hover:text-[#EBD6B8]' : 'text-[#103C2F] group-hover:text-[#C76B46]'
          }`}
        >
          DEAR HILLS
        </span>
        {!compact ? (
          <span className="mt-1 flex items-center gap-1.5">
            <span className="h-[1px] w-2.5 bg-[#C76B46]/80" aria-hidden="true" />
            <span
              className={`block text-[7.5px] sm:text-[8.5px] font-semibold uppercase tracking-[0.22em] sm:tracking-[0.26em] transition-colors duration-200 ${
                light ? 'text-[#EBD6B8]/90' : 'text-[#52635C]'
              }`}
            >
              Himachal Pradesh
            </span>
          </span>
        ) : null}
      </span>
    </Link>
  );
}
