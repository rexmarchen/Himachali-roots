import { type FormEvent, type ReactNode, useEffect, useRef, useState } from 'react';
import { Link, Outlet, useLocation } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { api, errorMessage } from '@/lib/api';
import { formatINR, type CraftEntity, type RegionEntity } from '@shared/types';
import { useAuth, useCartCount, useSiteContent } from '@/lib/session';
import { useToast } from '@/lib/toast';
import { EcommerceSearchBar } from './EcommerceSearchBar';
import { SearchModal } from './SearchModal';
import { useKeyboardOpen } from '@/lib/useKeyboardOpen';

const NAV = [
  { label: 'Shop by Region', to: '/himalayan-handmade-products' },
  { label: 'Shop by Craft', to: '/crafts/pashmina-shawls' },
  { label: 'Fresh Fruits', to: '/categories/fruits-and-fresh-produce' },
  { label: 'GI Tagged', to: '/gi-tagged' },
  { label: 'Gifts', to: '/categories/gifting' },
  { label: 'Makers', to: '/makers' },
];

function Wordmark({ compact = false, light = false }: { compact?: boolean; light?: boolean }) {
  return (
    <Link to="/" className="group flex items-center gap-2 sm:gap-3" aria-label="DEAR HILLS home">
      <svg
        viewBox="0 0 48 48"
        className="h-7 w-7 min-[360px]:h-8 min-[360px]:w-8 sm:h-9 sm:w-9 lg:h-9 lg:w-9 xl:h-10 xl:w-10 shrink-0 drop-shadow-xs"
        aria-hidden
      >
        <rect width="48" height="48" rx="2" fill={light ? '#F7F3EB' : '#243D32'} />
        <path d="M9 35 20 15l5 11 4-6 9 15H9Z" fill={light ? '#243D32' : '#F7F3EB'} />
        <path d="M16 35 25 21l6 14H16Z" fill="#C77759" />
        <circle cx="35" cy="14" r="3.4" fill={light ? '#879483' : '#DCD2C2'} />
      </svg>
      <span className="leading-none">
        <span
          className={`block font-serif text-[15.5px] min-[360px]:text-[17px] sm:text-[18px] lg:text-[20px] xl:text-[22px] tracking-[0.02em] transition-colors duration-200 ${
            light ? 'text-[#FFFEFA] group-hover:text-sand' : 'text-forest group-hover:text-terra'
          }`}
        >
          DEAR HILLS
        </span>
        {!compact ? (
          <span
            className={`mt-0.5 sm:mt-1 block text-[6.5px] min-[360px]:text-[7.5px] sm:text-[8px] lg:text-[9px] xl:text-[9.5px] font-semibold uppercase tracking-[0.2em] min-[360px]:tracking-[0.28em] transition-colors duration-200 ${
              light ? 'text-white/75' : 'text-muted'
            }`}
          >
            Himachal Pradesh
          </span>
        ) : null}
      </span>
    </Link>
  );
}

function AccountMenu({ light = false }: { light?: boolean }) {
  const { user, signOut } = useAuth();
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const onClick = (event: MouseEvent) => {
      if (ref.current && !ref.current.contains(event.target as Node)) setOpen(false);
    };
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setOpen(false);
        ref.current?.querySelector<HTMLButtonElement>('button')?.focus();
      }
    };
    document.addEventListener('mousedown', onClick);
    document.addEventListener('keydown', onKeyDown);
    const focusTimer = window.setTimeout(() => {
      menuRef.current?.querySelector<HTMLElement>('[role="menuitem"]')?.focus();
    }, 0);
    return () => {
      document.removeEventListener('mousedown', onClick);
      document.removeEventListener('keydown', onKeyDown);
      window.clearTimeout(focusTimer);
    };
  }, [open]);

  if (!user) {
    return (
      <Link
        to="/login"
        className={`inline-flex min-h-11 lg:min-h-12 items-center px-2.5 sm:px-3 text-[12.5px] sm:text-xs lg:text-[13px] font-medium transition-colors ${
          light ? 'text-white/90 hover:text-white' : 'text-ink hover:text-terra'
        }`}
      >
        Sign in
      </Link>
    );
  }

  return (
    <div className="relative" ref={ref}>
      <button
        type="button"
        onClick={() => setOpen((value) => !value)}
        className={`flex min-h-11 lg:min-h-12 items-center gap-2 px-1.5 text-[12.5px] sm:text-xs lg:text-[13px] font-medium transition-colors ${
          light ? 'text-white hover:text-sand' : 'text-ink hover:text-terra'
        }`}
        aria-expanded={open}
        aria-haspopup="menu"
        aria-label={`Account menu for ${user.fullName || user.email}`}
      >
        <span
          className={`flex h-7 w-7 sm:h-8 sm:w-8 items-center justify-center rounded-full border text-[10px] sm:text-xs font-semibold ${
            light
              ? 'border-white/40 bg-white/20 text-white'
              : 'border-forest/20 bg-forest/[0.06] text-forest'
          }`}
        >
          {(user.fullName || user.email).slice(0, 1).toUpperCase()}
        </span>
        <span className="hidden max-w-28 truncate lg:block">{user.fullName.split(' ')[0] || 'Account'}</span>
      </button>
      {open ? (
        <div
          ref={menuRef}
          role="menu"
          aria-label="Account"
          className="absolute right-0 top-full z-50 mt-1 w-60 border border-line bg-surface py-1 shadow-xl fade-up"
        >
          <div className="border-b border-line px-4 py-3">
            <p className="truncate text-[13px] font-medium text-ink">{user.fullName || 'Account'}</p>
            <p className="truncate text-[11px] text-muted">{user.email}</p>
          </div>
          <MenuLink to="/account" onClick={() => setOpen(false)}>
            Account overview
          </MenuLink>
          <MenuLink to="/account/orders" onClick={() => setOpen(false)}>
            My orders &amp; tracking
          </MenuLink>
          <MenuLink to="/account/wishlist" onClick={() => setOpen(false)}>
            Saved wishlist
          </MenuLink>
          <MenuLink to="/account/addresses" onClick={() => setOpen(false)}>
            Saved addresses
          </MenuLink>
          <MenuLink to="/account/support" onClick={() => setOpen(false)}>
            Help &amp; support
          </MenuLink>
          {user.roles.includes('seller') && !user.roles.includes('admin') ? (
            <MenuLink to="/seller" onClick={() => setOpen(false)}>
              Seller Studio
            </MenuLink>
          ) : null}
          {!user.roles.includes('seller') && !user.roles.includes('admin') ? (
            <MenuLink to="/sell" onClick={() => setOpen(false)}>
              Apply to become a maker
            </MenuLink>
          ) : null}
          {user.roles.includes('admin') ? (
            <Link
              to="/admin"
              role="menuitem"
              onClick={() => setOpen(false)}
              className="flex min-h-11 items-center justify-between border-t border-line bg-forest/[0.05] px-4 py-2 text-[12px] font-semibold text-forest hover:bg-forest/10"
            >
              <span>Administration</span>
              <span className="rounded bg-forest/20 px-1.5 py-0.5 text-[9px] font-bold uppercase tracking-wider text-forest">
                Admin
              </span>
            </Link>
          ) : null}
          <button
            type="button"
            role="menuitem"
            onClick={async () => {
              setOpen(false);
              await signOut();
            }}
            className="flex min-h-11 w-full items-center border-t border-line px-4 py-2.5 text-left text-[12.5px] text-muted hover:bg-paper hover:text-ink"
          >
            Sign out
          </button>
        </div>
      ) : null}
    </div>
  );
}

function MenuLink({ to, children, onClick }: { to: string; children: ReactNode; onClick: () => void }) {
  return (
    <Link
      to={to}
      role="menuitem"
      onClick={onClick}
      className="flex min-h-11 items-center px-4 py-2 text-[12.5px] text-ink hover:bg-paper hover:text-forest"
    >
      {children}
    </Link>
  );
}

function HeritageAnnouncementBar({ customText, light = false }: { customText?: string; light?: boolean }) {
  const { config } = useAuth();
  const freeShippingThreshold = config?.shipping.freeThresholdPaise ?? 0;

  const tickerItems = [
    ...(customText ? [customText] : []),
    ...(freeShippingThreshold > 0 ? [`Free shipping across India on orders over ${formatINR(freeShippingThreshold)}`] : []),
    '100% Authentic Himachali Provenance Guaranteed',
    'Direct from Registered Pahadi Artisans & Women Cooperatives',
    'GI-Tagged Kangra Orthodox Tea & Handwoven Kullu Shawls',
    'Pure Himalayan Wild Flora Honey & Cold-Pressed Chulli Oil',
    'Ethical Mountain Sourcing · Lab-Verified Purity',
  ];

  return (
    <div
      className={`relative z-20 border-b overflow-hidden transition-colors duration-300 ${
        light ? 'bg-black/50 text-white/90 border-white/10' : 'border-[#0A3B2E] bg-[#0D4A3A] text-[#FAF6EE]'
      }`}
      role="region"
      aria-label="Dear Hills announcements"
    >
      <div className="mx-auto flex h-8 sm:h-9 max-w-[88rem] items-center overflow-hidden px-4 sm:px-6 lg:px-8">
        <div className="animate-marquee py-1 select-none flex items-center">
          <div className="flex items-center gap-6 sm:gap-10 shrink-0 pr-6 sm:pr-10 text-[11px] sm:text-xs font-medium tracking-[0.03em]">
            {tickerItems.map((item, idx) => (
              <span key={`ticker-a-${idx}`} className="flex items-center gap-2 whitespace-nowrap text-sand/90 hover:text-white transition-colors">
                <span className="text-terra">✦</span>
                <span>{item}</span>
              </span>
            ))}
          </div>
          <div className="flex items-center gap-6 sm:gap-10 shrink-0 pr-6 sm:pr-10 text-[11px] sm:text-xs font-medium tracking-[0.03em]" aria-hidden="true">
            {tickerItems.map((item, idx) => (
              <span key={`ticker-b-${idx}`} className="flex items-center gap-2 whitespace-nowrap text-sand/90 hover:text-white transition-colors">
                <span className="text-terra">✦</span>
                <span>{item}</span>
              </span>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

function Icon({ name, className = 'h-5 w-5' }: { name: 'search' | 'bag' | 'user' | 'home' | 'grid' | 'menu'; className?: string }) {
  const common = {
    className,
    viewBox: '0 0 24 24',
    fill: 'none',
    stroke: 'currentColor',
    strokeWidth: 1.7,
    strokeLinecap: 'round' as const,
    strokeLinejoin: 'round' as const,
    'aria-hidden': true,
  };
  switch (name) {
    case 'search':
      return (
        <svg {...common}>
          <circle cx="11" cy="11" r="7" />
          <path d="m16.5 16.5 4 4" />
        </svg>
      );
    case 'bag':
      return (
        <svg {...common}>
          <path d="M6 2 3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4Z" />
          <path d="M3 6h18M16 10a4 4 0 0 1-8 0" />
        </svg>
      );
    case 'user':
      return (
        <svg {...common}>
          <circle cx="12" cy="8" r="4" />
          <path d="M4 21a8 8 0 0 1 16 0" />
        </svg>
      );
    case 'home':
      return (
        <svg {...common}>
          <path d="m3 10 9-7 9 7v10a1 1 0 0 1-1 1h-5v-7H9v7H4a1 1 0 0 1-1-1Z" />
        </svg>
      );
    case 'grid':
      return (
        <svg {...common}>
          <rect x="3" y="3" width="7" height="7" />
          <rect x="14" y="3" width="7" height="7" />
          <rect x="3" y="14" width="7" height="7" />
          <rect x="14" y="14" width="7" height="7" />
        </svg>
      );
    case 'menu':
      return (
        <svg {...common}>
          <path d="M4 7h16M4 12h16M4 17h10" />
        </svg>
      );
  }
}

function CartLink({ count, compact = false, light = false }: { count: number; compact?: boolean; light?: boolean }) {
  return (
    <Link
      to="/cart"
      className={
        compact
          ? `relative inline-flex h-11 w-11 lg:h-10 lg:w-10 items-center justify-center transition-colors ${
              light ? 'text-white hover:text-sand' : 'text-ink hover:text-terra'
            }`
          : `relative inline-flex min-h-11 lg:min-h-12 items-center gap-2 border px-3 sm:px-3.5 lg:px-4 text-[12px] sm:text-xs lg:text-sm font-medium transition-colors ${
              light
                ? 'border-white/30 bg-white/15 text-white hover:border-white/50'
                : 'border-line bg-surface text-ink hover:border-forest/40'
            }`
      }
      aria-label={`Bag (${count} ${count === 1 ? 'item' : 'items'})`}
    >
      <Icon name="bag" className={compact ? 'h-5 w-5 lg:h-[18px] lg:w-[18px]' : 'h-4 w-4 lg:h-5 lg:w-5'} />
      {!compact ? <span className="hidden sm:inline">Bag</span> : null}
      <span
        aria-hidden="true"
        className={
          compact
            ? 'absolute right-1 top-1 lg:right-1.5 lg:top-1.5 flex h-4 min-w-4 lg:h-4.5 lg:min-w-4.5 items-center justify-center rounded-full bg-[#A64D30] px-1 text-[9px] lg:text-[10px] font-bold text-white'
            : 'flex h-4 min-w-4 lg:h-4.5 lg:min-w-4.5 items-center justify-center rounded-full bg-[#A64D30] px-1 text-[9px] lg:text-[10px] font-bold text-white'
        }
      >
        {count}
      </span>
    </Link>
  );
}

function Header() {
  const { user, signOut, config } = useAuth();
  const location = useLocation();
  const isCheckout = location.pathname.startsWith('/checkout');
  const cartCount = useCartCount();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [moreOpen, setMoreOpen] = useState(false);
  const moreRef = useRef<HTMLDivElement>(null);
  const menuButtonRef = useRef<HTMLButtonElement>(null);
  const mobilePanelRef = useRef<HTMLDivElement>(null);
  const content = useSiteContent();
  const announcement = content.data?.content.announcement;
  const [menuPath, setMenuPath] = useState(location.pathname);

  // Close any open menu as soon as the route changes, without an effect round-trip.
  if (menuPath !== location.pathname) {
    setMenuPath(location.pathname);
    setMobileOpen(false);
    setMoreOpen(false);
  }

  useEffect(() => {
    if (!moreOpen) return;
    const onClick = (event: MouseEvent) => {
      if (moreRef.current && !moreRef.current.contains(event.target as Node)) setMoreOpen(false);
    };
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setMoreOpen(false);
    };
    document.addEventListener('mousedown', onClick);
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('mousedown', onClick);
      document.removeEventListener('keydown', onKeyDown);
    };
  }, [moreOpen]);

  useEffect(() => {
    if (!mobileOpen) return;
    const previouslyFocused = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    const panel = mobilePanelRef.current;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const focusTimer = window.setTimeout(() => {
      panel?.querySelector<HTMLElement>('[data-menu-close]')?.focus();
    }, 0);
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setMobileOpen(false);
        return;
      }
      if (event.key !== 'Tab') return;
      const focusable = panel?.querySelectorAll<HTMLElement>(
        'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), [tabindex]:not([tabindex="-1"])',
      );
      if (!focusable || focusable.length === 0) return;
      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    };
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('keydown', onKey);
      document.body.style.overflow = previousOverflow;
      window.clearTimeout(focusTimer);
      previouslyFocused?.focus();
    };
  }, [mobileOpen]);

  if (isCheckout) {
    return (
      <header className="sticky top-0 z-40 border-b border-line bg-paper/95 backdrop-blur-md">
        {config?.devMode ? (
          <div className="bg-[#b9694c] px-3 py-1 text-center text-[10px] font-medium tracking-[0.05em] text-white">
            Development build · demonstration data
            {config.payments.devPaymentsEnabled ? ' · simulated payments enabled' : ''}
          </div>
        ) : null}
        <div className="mx-auto flex h-14 max-w-[1200px] items-center justify-between gap-3 px-4 sm:h-16 sm:px-6 lg:px-8">
          <div className="flex min-w-0 items-center gap-3">
            <Wordmark />
            <span className="hidden border-l border-line pl-3 text-[9.5px] font-semibold uppercase tracking-[0.2em] text-muted sm:inline">
              Secure checkout
            </span>
          </div>
          <div className="flex shrink-0 items-center gap-1 sm:gap-3">
            <span className="hidden items-center gap-1.5 text-[10.5px] text-muted md:inline-flex">
              <svg viewBox="0 0 20 20" className="h-3.5 w-3.5 text-forest" fill="none" aria-hidden>
                <rect x="4" y="8.5" width="12" height="8.5" rx="1" stroke="currentColor" strokeWidth="1.4" />
                <path d="M7 8.5V6.4a3 3 0 0 1 6 0v2.1" stroke="currentColor" strokeWidth="1.4" />
              </svg>
              Encrypted
            </span>
            <AccountMenu />
            <CartLink count={cartCount} />
          </div>
        </div>
      </header>
    );
  }

  return (
    <>
      <div className="hidden md:block">
        <HeritageAnnouncementBar customText={announcement?.active && announcement.text ? announcement.text : undefined} />
      </div>
      <header
        className="sticky top-0 z-40 border-b border-emerald-900/30 md:border-[#DFD5C6] mobile-header-gradient md:bg-none md:bg-[#FAF6EE]/95 text-white md:text-[#172321] shadow-md md:shadow-[0_2px_12px_rgba(13,74,58,0.06)] md:backdrop-blur-md"
      >

        <div className="mx-auto flex h-12 sm:h-14 md:h-16 max-w-[88rem] items-center gap-2 sm:gap-2.5 lg:gap-3 px-3.5 sm:px-5 lg:px-6 xl:px-8">
          <div className="shrink-0 hidden md:block">
            <Wordmark />
          </div>
          <div className="shrink-0 md:hidden flex items-center gap-2">
            <Wordmark compact light />
            <span className="rounded-full bg-amber-400/20 border border-amber-300/35 px-2 py-0.5 text-[9.5px] font-bold uppercase tracking-wider text-amber-200">
              Himalayas
            </span>
          </div>

          <div className="mx-1.5 hidden flex-1 min-w-0 md:flex lg:mx-2 max-w-[340px]">
            <EcommerceSearchBar inputId="site-search-desktop" />
          </div>

          <nav className="hidden shrink-0 items-center gap-2 xl:gap-3 2xl:gap-4 lg:flex" aria-label="Primary">
            {NAV.map((item) => {
              const active = item.to === '/shop' ? location.pathname.startsWith('/shop') : location.pathname === item.to;
              return (
                <Link
                  key={item.to}
                  to={item.to}
                  className={`shrink-0 whitespace-nowrap border-b-2 py-1.5 text-[11.5px] xl:text-[12px] 2xl:text-[13px] font-medium transition-colors ${
                    active
                      ? 'border-[#D98263] text-[#0D4A3A] font-semibold'
                      : 'border-transparent text-[#172321]/85 hover:border-[#C6E3D5] hover:text-[#0D4A3A]'
                  }`}
                >
                  {item.label}
                </Link>
              );
            })}
          </nav>

          <div className="ml-auto flex shrink-0 items-center gap-1 sm:gap-1.5 lg:gap-2">
            <Link
              to="/account/wishlist"
              className="inline-flex h-10 w-10 items-center justify-center rounded-full text-white md:text-[#172321] transition-colors hover:bg-white/10 md:hover:bg-[#E7F4EE] md:hover:text-[#0D4A3A]"
              aria-label="Saved items"
            >
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" className="h-[19px] w-[19px] lg:h-[18px] lg:w-[18px]" aria-hidden>
                <path
                  d="M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z"
                  strokeWidth="1.8"
                />
              </svg>
            </Link>

            {user?.roles.includes('admin') ? (
              <Link
                to="/admin"
                className="hidden items-center gap-1.5 whitespace-nowrap rounded-lg border border-[#BFE2D1] bg-[#E7F4EE] px-2.5 sm:px-3 py-1.5 text-[10.5px] sm:text-[11px] font-semibold uppercase tracking-wider text-[#0D4A3A] transition-colors hover:bg-[#0D4A3A] hover:text-white xl:inline-flex"
              >
                Admin
              </Link>
            ) : user?.roles.includes('seller') ? (
              <Link
                to="/seller"
                className="hidden items-center gap-1.5 whitespace-nowrap rounded-lg border border-[#EBC3B4] bg-[#FDF0EB] px-2.5 sm:px-3 py-1.5 text-[10.5px] sm:text-[11px] font-semibold uppercase tracking-wider text-[#9B3D2D] transition-colors hover:bg-[#9B3D2D] hover:text-white xl:inline-flex"
              >
                Seller Studio
              </Link>
            ) : null}

            <div className="hidden sm:block">
              <AccountMenu />
            </div>

            <Link
              to="/cart"
              aria-label={`Bag (${cartCount} ${cartCount === 1 ? 'item' : 'items'})`}
              className="relative inline-flex h-10 w-10 items-center justify-center rounded-full text-white hover:bg-white/10 md:hidden"
            >
              <Icon name="bag" className="h-[19px] w-[19px]" />
              {cartCount > 0 ? (
                <span aria-hidden="true" className="absolute right-0.5 top-0.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-[#FF9F00] px-1 text-[10px] font-extrabold text-slate-950 shadow-xs tabular-nums">
                  {cartCount}
                </span>
              ) : null}
            </Link>
            <div className="hidden md:block">
              <CartLink count={cartCount} compact />
            </div>

            <button
              ref={menuButtonRef}
              type="button"
              className="inline-flex h-11 w-11 items-center justify-center rounded-full text-white md:text-ink transition-colors hover:bg-white/10 md:hover:bg-transparent md:hover:text-terra lg:hidden"
              onClick={() => setMobileOpen(true)}
              aria-label="Open menu"
              aria-expanded={mobileOpen}
              aria-controls="mobile-menu"
            >
              <Icon name="menu" className="h-5 w-5" />
            </button>
          </div>
        </div>

        <div className="px-3 pb-2.5 md:hidden">
          <EcommerceSearchBar inputId="site-search-mobile" />
        </div>

        <div className="hidden border-t border-line bg-[#EFE9DD]/90 text-ink md:block">
          <div className="mx-auto flex max-w-[88rem] items-center px-4 sm:px-6 lg:px-8 xl:px-10 py-1.5 text-[11px] sm:text-[11.5px] lg:text-[12px] font-medium">
            <div className="no-scrollbar flex w-full items-center gap-1 lg:gap-1.5 overflow-x-auto whitespace-nowrap">
              <Link
                to="/shop"
                className="flex shrink-0 items-center gap-1.5 rounded-md px-2 sm:px-2.5 py-1 sm:py-1.5 font-semibold text-forest hover:bg-forest/10 transition-colors"
              >
                <Icon name="grid" className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
                All products
              </Link>
              <span className="text-forest/25 mx-1" aria-hidden>
                |
              </span>
              {[
                { label: 'Handmade crafts', slug: 'crafts-and-handicrafts' },
                { label: 'Shawls & handlooms', slug: 'shawls-and-weaves' },
                { label: 'Winter mufflers', slug: 'winter-accessories' },
                { label: "Women's jackets", slug: 'womens-winter-clothing' },
                { label: 'Himachali caps', slug: 'caps-and-headwear' },
                { label: 'Fruits & produce', slug: 'fruits-and-fresh-produce' },
                { label: 'Dry fruit & nuts', slug: 'dry-fruit-and-nuts' },
              ].map((item) => (
                <Link
                  key={item.slug}
                  to={`/categories/${item.slug}`}
                  className="shrink-0 rounded-md px-2 sm:px-2.5 py-1 sm:py-1.5 text-ink/80 hover:bg-forest/10 hover:text-forest transition-colors"
                >
                  {item.label}
                </Link>
              ))}
              <Link
                to="/categories/gifting"
                className="shrink-0 rounded-md px-2 sm:px-2.5 py-1 sm:py-1.5 font-semibold text-[#9E472A] hover:bg-forest/10 transition-colors"
              >
                Curated gifting
              </Link>

              <div className="relative inline-block shrink-0" ref={moreRef}>
                <button
                  type="button"
                  onClick={() => setMoreOpen((value) => !value)}
                  className="flex items-center gap-1 rounded-md px-2 sm:px-2.5 py-1 sm:py-1.5 font-medium text-ink/85 hover:bg-forest/10 hover:text-forest transition-colors"
                  aria-expanded={moreOpen}
                  aria-haspopup="menu"
                  aria-label="More categories and stories"
                >
                  More
                  <svg viewBox="0 0 20 20" fill="currentColor" className={`h-3.5 w-3.5 transition-transform ${moreOpen ? 'rotate-180' : ''}`} aria-hidden>
                    <path fillRule="evenodd" d="M5.23 7.21a.75.75 0 011.06.02L10 11.168l3.71-3.938a.75.75 0 111.08 1.04l-4.25 4.5a.75.75 0 01-1.08 0l-4.25-4.5a.75.75 0 01.02-1.06z" clipRule="evenodd" />
                  </svg>
                </button>
                {moreOpen ? (
                  <div role="menu" className="absolute left-0 top-full z-50 mt-1.5 w-60 border border-line bg-surface py-1.5 text-ink shadow-xl">
                    {[
                      { label: 'Mountain Journal (Blog)', to: '/blog' },
                      { label: 'Himalayan Craft Guides', to: '/guides' },
                      { label: 'Meet the makers', to: '/makers' },
                      { label: 'The sourcing standard', to: '/sourcing' },
                      { label: 'Our story & heritage', to: '/about' },
                      { label: 'Authenticity & proof', to: '/policies/authenticity' },
                    ].map((item) => (
                      <Link
                        key={item.to}
                        to={item.to}
                        role="menuitem"
                        onClick={() => setMoreOpen(false)}
                        className="flex min-h-11 items-center px-4 py-2 text-[12px] text-ink transition-colors hover:bg-paper hover:text-forest"
                      >
                        {item.label}
                      </Link>
                    ))}
                  </div>
                ) : null}
              </div>
            </div>
          </div>
        </div>
      </header>

      {mobileOpen ? (
        <div
          ref={mobilePanelRef}
          id="mobile-menu"
          role="dialog"
          aria-modal="true"
          aria-label="Menu"
          className="fixed inset-0 z-[70] flex flex-col bg-[#F4F6F8] md:bg-paper lg:hidden"
        >
          <div className="mobile-header-gradient flex shrink-0 items-center justify-between px-4 py-3.5 text-white shadow-sm">
            <div className="min-w-0">
              <Wordmark compact light />
              <p className="mt-0.5 truncate text-[11px] text-emerald-100">
                {user ? `Hello, ${user.fullName || user.email}` : 'Sign in for faster checkout & tracking'}
              </p>
            </div>
            <button
              type="button"
              data-menu-close
              onClick={() => setMobileOpen(false)}
              className="inline-flex h-11 w-11 items-center justify-center rounded-full text-white transition-colors hover:bg-white/15"
              aria-label="Close menu"
            >
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="h-5 w-5" aria-hidden>
                <path d="m6 6 12 12M18 6 6 18" strokeLinecap="round" />
              </svg>
            </button>
          </div>

          <div className="flex-1 overflow-y-auto overscroll-contain px-4 pb-[max(2.5rem,env(safe-area-inset-bottom))] pt-4">
            <div className="mb-4 grid grid-cols-3 gap-2">
              <Link
                to={user ? '/account/orders' : '/login?next=%2Faccount%2Forders'}
                onClick={() => setMobileOpen(false)}
                className="flex min-h-14 flex-col items-center justify-center gap-1 rounded-xl border border-emerald-200 bg-emerald-50 px-2 py-2 text-center text-[11px] font-bold text-emerald-900"
              >
                <span>My Orders</span>
              </Link>
              <Link
                to="/gi-tagged"
                onClick={() => setMobileOpen(false)}
                className="flex min-h-14 flex-col items-center justify-center gap-1 rounded-xl border border-amber-200 bg-amber-50 px-2 py-2 text-center text-[11px] font-bold text-amber-900"
              >
                <span>GI Tagged</span>
              </Link>
              <Link
                to="/himalayan-handmade-products"
                onClick={() => setMobileOpen(false)}
                className="flex min-h-14 flex-col items-center justify-center gap-1 rounded-xl border border-indigo-200 bg-indigo-50 px-2 py-2 text-center text-[11px] font-bold text-indigo-900"
              >
                <span>Regions</span>
              </Link>
            </div>

            <nav aria-label="Mobile primary" className="rounded-2xl border border-slate-200/80 bg-white px-4 shadow-2xs">
              {NAV.map((item) => (
                <Link
                  key={item.to}
                  to={item.to}
                  onClick={() => setMobileOpen(false)}
                  className="flex min-h-12 items-center justify-between border-b border-slate-100 py-3 font-serif text-xl font-medium text-forest transition-colors hover:text-terra"
                >
                  <span>{item.label}</span>
                  <span aria-hidden className="text-sm text-emerald-700 font-sans font-bold">
                    →
                  </span>
                </Link>
              ))}
              <Link
                to="/shop"
                onClick={() => setMobileOpen(false)}
                className="flex min-h-12 items-center justify-between border-b border-slate-100 py-3 font-serif text-xl font-medium text-forest transition-colors hover:text-terra"
              >
                <span>All products</span>
                <span aria-hidden className="text-sm text-emerald-700 font-sans font-bold">
                  →
                </span>
              </Link>
              <Link
                to="/guides"
                onClick={() => setMobileOpen(false)}
                className="flex min-h-12 items-center justify-between py-3 font-serif text-xl font-medium text-forest transition-colors hover:text-terra"
              >
                <span>Himalayan Craft Guides</span>
                <span aria-hidden className="text-sm text-emerald-700 font-sans font-bold">
                  →
                </span>
              </Link>
            </nav>

            <div className="mt-4 rounded-2xl border border-slate-200/80 bg-white p-4 shadow-2xs">
              <p className="mb-2.5 text-[10.5px] font-bold uppercase tracking-[0.16em] text-emerald-800">Browse by shelf</p>
              <div className="flex flex-wrap gap-2">
                {[
                  { label: 'Handmade Crafts', to: '/categories/crafts-and-handicrafts' },
                  { label: 'Shawls & Handlooms', to: '/categories/shawls-and-weaves' },
                  { label: 'Winter Mufflers', to: '/categories/winter-accessories' },
                  { label: 'Himachali Caps', to: '/categories/caps-and-headwear' },
                  { label: 'Fruits & Produce', to: '/categories/fruits-and-fresh-produce' },
                  { label: 'Dry Fruit & Nuts', to: '/categories/dry-fruit-and-nuts' },
                  { label: 'Curated Gifting', to: '/categories/gifting' },
                ].map((cat) => (
                  <Link
                    key={cat.to}
                    to={cat.to}
                    onClick={() => setMobileOpen(false)}
                    className="inline-flex min-h-9 items-center rounded-full border border-emerald-200 bg-emerald-50/70 px-3 text-xs font-semibold text-emerald-950 transition-colors hover:border-emerald-500"
                  >
                    {cat.label}
                  </Link>
                ))}
              </div>
            </div>

            <div className="mt-4 rounded-2xl border border-slate-200/80 bg-white px-4 py-1 shadow-2xs">
              <Link to={user ? '/account' : '/login'} onClick={() => setMobileOpen(false)} className="flex min-h-11 items-center justify-between border-b border-slate-100 py-2 text-sm font-semibold text-slate-900">
                <span>{user ? 'Your account' : 'Sign in or create an account'}</span>
                <span aria-hidden className="text-muted">→</span>
              </Link>
              <Link to="/account/orders" onClick={() => setMobileOpen(false)} className="flex min-h-11 items-center justify-between border-b border-slate-100 py-2 text-sm text-slate-700">
                <span>Orders &amp; returns</span>
                <span aria-hidden className="text-muted">→</span>
              </Link>
              <Link to="/account/wishlist" onClick={() => setMobileOpen(false)} className="flex min-h-11 items-center justify-between border-b border-slate-100 py-2 text-sm text-slate-700">
                <span>Saved items</span>
                <span aria-hidden className="text-muted">→</span>
              </Link>
              <Link to="/contact" onClick={() => setMobileOpen(false)} className="flex min-h-11 items-center justify-between py-2 text-sm text-slate-700">
                <span>Help &amp; contact</span>
                <span aria-hidden className="text-muted">→</span>
              </Link>
            </div>

            <div className="mt-4 space-y-2 pt-1">
              {user?.roles.includes('admin') ? (
                <Link to="/admin" onClick={() => setMobileOpen(false)} className="flex min-h-11 items-center justify-between rounded-xl border border-emerald-300 bg-emerald-50 px-4 py-2 text-sm font-semibold text-emerald-900">
                  <span>Administration</span>
                  <span aria-hidden>→</span>
                </Link>
              ) : null}
              {user?.roles.includes('seller') && !user?.roles.includes('admin') ? (
                <Link to="/seller" onClick={() => setMobileOpen(false)} className="flex min-h-11 items-center justify-between rounded-xl border border-amber-300 bg-amber-50 px-4 py-2 text-sm font-semibold text-amber-900">
                  <span>Seller Studio</span>
                  <span aria-hidden>→</span>
                </Link>
              ) : null}
              {!user?.roles.includes('seller') && !user?.roles.includes('admin') ? (
                <Link to="/sell" onClick={() => setMobileOpen(false)} className="flex min-h-11 items-center justify-between rounded-xl border border-orange-200 bg-orange-50 px-4 py-2 text-sm font-semibold text-orange-900">
                  <span>Sell on Dear Hills</span>
                  <span aria-hidden>→</span>
                </Link>
              ) : null}
              {user ? (
                <button
                  type="button"
                  onClick={async () => {
                    setMobileOpen(false);
                    await signOut();
                  }}
                  className="flex min-h-11 w-full items-center justify-center rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-600 hover:text-ink"
                >
                  Sign out
                </button>
              ) : null}
            </div>

            <p className="mt-6 border-t border-slate-200 pt-4 text-[11px] leading-relaxed text-slate-500">
              Dear Hills · Curated marketplace for crafts and harvests across the Indian Himalayas.
            </p>
          </div>
        </div>
      ) : null}
    </>
  );
}

const AUTH_PATHS = ['/login', '/register', '/forgot-password', '/reset-password', '/verify-email'];

function shouldShowTabBar(pathname: string): boolean {
  if (pathname === '/cart') return false;
  if (pathname.startsWith('/shop/') || pathname.startsWith('/products/')) return false;
  if (pathname.startsWith('/checkout') || pathname.startsWith('/seller') || pathname.startsWith('/admin')) return false;
  if (pathname === '/sell' || pathname.startsWith('/become-a-maker')) return false;
  if (AUTH_PATHS.some((path) => pathname === path || pathname.startsWith(`${path}/`))) return false;
  return [
    '/',
    '/shop',
    '/categories',
    '/category',
    '/himalayan-handmade-products',
    '/gi-tagged',
    '/regions',
    '/crafts',
    '/makers',
    '/sellers',
    '/blog',
    '/guides',
    '/about',
    '/sourcing',
    '/faq',
    '/contact',
    '/credits',
    '/offers',
    '/policies',
    '/account',
  ].some((path) => pathname === path || (path !== '/' && pathname.startsWith(`${path}/`)));
}

function MobileTabBar({ onOpenSearch: _onOpenSearch }: { onOpenSearch: () => void }) {
  const { pathname } = useLocation();
  const { user } = useAuth();
  const cartCount = useCartCount();
  const keyboardOpen = useKeyboardOpen();
  if (!shouldShowTabBar(pathname) || keyboardOpen) return null;

  const isExplore =
    pathname.startsWith('/himalayan-handmade-products') ||
    pathname.startsWith('/regions') ||
    pathname.startsWith('/crafts') ||
    pathname.startsWith('/gi-tagged') ||
    pathname.startsWith('/makers') ||
    pathname.startsWith('/guides');

  const tabs = [
    { label: 'Home', to: '/', icon: 'home' as const, active: pathname === '/' },
    {
      label: 'Shop',
      to: '/shop',
      icon: 'grid' as const,
      active: pathname === '/shop' || pathname.startsWith('/categories/') || pathname.startsWith('/category/'),
    },
    { label: 'Explore', to: '/himalayan-handmade-products', icon: 'search' as const, active: isExplore },
    { label: 'Account', to: user ? '/account' : '/login', icon: 'user' as const, active: pathname.startsWith('/account') },
    { label: 'Bag', to: '/cart', icon: 'bag' as const, active: pathname === '/cart', count: cartCount },
  ];

  return (
    <nav
      aria-label="Mobile shopping navigation"
      className="fixed inset-x-0 bottom-0 z-40 border-t border-slate-200 bg-white/98 pb-[env(safe-area-inset-bottom)] backdrop-blur-md shadow-[0_-4px_18px_rgba(15,23,42,0.08)] md:hidden"
    >
      <ul className="mx-auto grid max-w-lg grid-cols-5">
        {tabs.map((tab) => {
          const content = (
            <>
              {tab.active ? <span className="absolute top-0 h-[3px] w-8 rounded-b-full bg-[#0F766E]" aria-hidden /> : null}
              <span
                className={`relative flex h-7 w-11 items-center justify-center rounded-full transition-colors ${
                  tab.active ? 'bg-emerald-50 text-[#0F766E]' : ''
                }`}
              >
                {tab.label === 'Explore' ? (
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" className="h-5 w-5" aria-hidden>
                    <circle cx="12" cy="12" r="9" />
                    <polygon points="15.5,8.5 13.5,13.5 8.5,15.5 10.5,10.5" fill={tab.active ? 'currentColor' : 'none'} />
                  </svg>
                ) : (
                  <Icon name={tab.icon} className="h-5 w-5" />
                )}
                {'count' in tab && typeof tab.count === 'number' && tab.count > 0 ? (
                  <span aria-hidden="true" className="absolute right-0.5 -top-0.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-[#C2410C] px-1 text-[10px] font-extrabold leading-none text-white shadow-2xs tabular-nums">
                    {tab.count}
                  </span>
                ) : null}
              </span>
              <span className={`text-[10.5px] leading-none ${tab.active ? 'font-bold text-[#0F766E]' : 'font-medium'}`}>
                {tab.label}
              </span>
            </>
          );
          const classes = `relative flex h-14 flex-col items-center justify-center gap-1 transition-colors ${
            tab.active ? 'text-[#0F766E]' : 'text-slate-600 hover:text-forest'
          }`;
          return (
            <li key={tab.label}>
              <Link
                to={tab.to}
                className={classes}
                aria-current={tab.active ? 'page' : undefined}
                aria-label={'count' in tab && typeof tab.count === 'number' && tab.count > 0 ? `${tab.label} (${tab.count})` : tab.label}
              >
                {content}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}

function Newsletter() {
  const [email, setEmail] = useState('');
  const [consent, setConsent] = useState(false);
  const [status, setStatus] = useState<'idle' | 'saving' | 'done'>('idle');
  const toast = useToast();

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    if (!consent) {
      toast.push('Please confirm you want occasional emails.', 'error');
      return;
    }
    setStatus('saving');
    try {
      const result = await api<{ message: string }>('/newsletter', {
        method: 'POST',
        body: { email, consent: true, source: 'footer' },
      });
      setStatus('done');
      toast.push(result.message ?? 'You are on the list.');
    } catch (error) {
      toast.push(errorMessage(error), 'error');
      setStatus('idle');
    }
  };

  return (
    <div>
      <h3 className="font-serif text-xl text-paper">Letters from the hills</h3>
      <p className="mt-2 text-sm leading-relaxed text-paper/70">
        Occasional dispatches on new makers, seasonal harvests and life across the Himalayan valleys. No daily promotions.
      </p>
      {status === 'done' ? (
        <p className="mt-4 border border-paper/20 bg-white/5 px-3 py-2.5 text-sm text-paper/90">
          You are on the list. You can unsubscribe anytime with one click.
        </p>
      ) : (
        <form onSubmit={submit} className="mt-4 space-y-3">
          <div className="flex gap-2">
            <input
              id="footer-newsletter-email"
              name="email"
              type="email"
              required
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              placeholder="Your email address"
              aria-label="Email address for newsletter"
              className="h-11 sm:h-10 w-full border border-paper/30 bg-white/5 px-3.5 text-sm text-paper placeholder:text-paper/40 focus:border-sand focus:outline-none focus:ring-1 focus:ring-sand transition-all"
            />
            <button
              type="submit"
              disabled={status === 'saving'}
              className="h-11 sm:h-10 shrink-0 border border-sand bg-sand/15 px-4 text-[12px] font-semibold uppercase tracking-wider text-paper hover:bg-sand/30 transition-colors disabled:opacity-50"
            >
              {status === 'saving' ? 'Joining…' : 'Join'}
            </button>
          </div>
          <label htmlFor="footer-newsletter-consent" className="flex items-start gap-2.5 text-[11px] leading-relaxed text-paper/65 cursor-pointer">
            <input
              id="footer-newsletter-consent"
              name="consent"
              type="checkbox"
              checked={consent}
              onChange={(event) => setConsent(event.target.checked)}
              className="mt-0.5 h-4 w-4 accent-terra"
            />
            I agree to receive occasional dispatches from DEAR HILLS.
          </label>
        </form>
      )}
    </div>
  );
}

function Footer({ flushTop = false, extraBottomPad = false }: { flushTop?: boolean; extraBottomPad?: boolean }) {
  const { config } = useAuth();
  const navMeta = useQuery({
    queryKey: ['public-regions-nav-summary'],
    queryFn: () => api<{ himalayanRegions?: RegionEntity[]; crafts?: CraftEntity[] }>('/regions?summary=1'),
    staleTime: 5 * 60_000,
  });
  const indexableRegions = (navMeta.data?.himalayanRegions ?? []).filter((r) => (r.productCount ?? 0) > 0);
  const indexableCrafts = (navMeta.data?.crafts ?? []).filter((c) => (c.productCount ?? 0) > 0);
  const brandTitle = config?.brand?.name ?? 'DEAR HILLS';
  return (
    <footer
      className={`${flushTop ? 'mt-0' : 'mt-16'} border-t border-forest-deep bg-forest text-paper ${
        extraBottomPad ? 'pb-[calc(4.5rem+env(safe-area-inset-bottom))] md:pb-0' : ''
      }`}
    >
      <div className="mx-auto max-w-[88rem] px-4 py-14 sm:px-6 lg:px-8 xl:px-10">
        <div className="grid gap-10 border-b border-paper/15 pb-14 md:grid-cols-2 lg:grid-cols-4">
          <div>
            <Wordmark compact light />
            <p className="mt-4 max-w-xs text-sm leading-relaxed text-paper/70">
              A curated marketplace for handmade crafts and authentic harvests across the Indian Himalayas. Every listing names the workshop behind it, and every maker is reviewed before publication.
            </p>
            <div className="mt-6 flex flex-wrap gap-2 text-[10.5px] uppercase tracking-[0.16em] text-paper/75">
              {(indexableRegions.length ? indexableRegions : [{ name: 'Himachal Pradesh', slug: 'himachal-pradesh' }]).map((r) => (
                <Link key={r.slug} to={`/regions/${r.slug}`} className="hover:text-sand transition-colors">
                  {r.name}
                </Link>
              ))}
            </div>
            {indexableCrafts.length > 0 ? (
              <div className="mt-3 flex flex-wrap gap-2 text-[10.5px] text-paper/60">
                {indexableCrafts.map((c) => (
                  <Link key={c.slug} to={`/crafts/${c.slug}`} className="hover:text-sand transition-colors">
                    {c.name}
                  </Link>
                ))}
              </div>
            ) : null}
          </div>

          <div>
            <h3 className="text-[10px] font-semibold uppercase tracking-[0.2em] text-sand/80">Explore the shelves</h3>
            <ul className="mt-4 space-y-2.5 text-sm text-paper/75">
              <li><Link to="/shop" className="hover:text-sand transition-colors">All products</Link></li>
              <li><Link to="/categories/crafts-and-handicrafts" className="hover:text-sand transition-colors">Handmade Crochet &amp; Crafts</Link></li>
              <li><Link to="/categories/gifting" className="hover:text-sand transition-colors">Curated Gift Boxes</Link></li>
              <li><Link to="/categories/shawls-and-weaves" className="hover:text-sand transition-colors">Winter Shawls &amp; Stoles</Link></li>
              <li><Link to="/categories/womens-winter-clothing" className="hover:text-sand transition-colors">Women&apos;s Winter Jackets</Link></li>
              <li><Link to="/categories/winter-accessories" className="hover:text-sand transition-colors">Wool Mufflers &amp; Warmers</Link></li>
              <li><Link to="/categories/caps-and-headwear" className="hover:text-sand transition-colors">Himachali Topis &amp; Caps</Link></li>
              <li><Link to="/categories/fruits-and-fresh-produce" className="hover:text-sand transition-colors">Kinnaur Apples &amp; Oranges</Link></li>
              <li><Link to="/categories/dry-fruit-and-nuts" className="hover:text-sand transition-colors">Chamba Kagzi Walnuts</Link></li>
              <li><Link to="/makers" className="hover:text-sand transition-colors">Meet the sellers</Link></li>
              <li><Link to="/sourcing" className="hover:text-sand transition-colors">The Sourcing Standard</Link></li>
            </ul>
          </div>

          <div>
            <h3 className="text-[10px] font-semibold uppercase tracking-[0.2em] text-sand/80">Information &amp; Trust</h3>
            <ul className="mt-4 space-y-2.5 text-sm text-paper/75">
              <li><Link to="/about" className="hover:text-sand transition-colors">Our story &amp; philosophy</Link></li>
              <li><Link to="/guides" className="hover:text-sand transition-colors">Himalayan Craft Guides</Link></li>
              <li><Link to="/blog" className="hover:text-sand transition-colors">Mountain Journal</Link></li>
              <li><Link to="/policies/shipping" className="hover:text-sand transition-colors">Shipping &amp; delivery</Link></li>
              <li><Link to="/policies/returns" className="hover:text-sand transition-colors">Returns &amp; refunds</Link></li>
              <li><Link to="/policies/authenticity" className="hover:text-sand transition-colors">Authenticity &amp; product claims</Link></li>
              <li><Link to="/policies/seller-terms" className="hover:text-sand transition-colors">Seller terms &amp; KYC</Link></li>
              <li><Link to="/contact" className="hover:text-sand transition-colors">Contact &amp; support</Link></li>
            </ul>
          </div>

          <Newsletter />
        </div>

        <div className="flex flex-col gap-4 pt-8 text-[11px] leading-relaxed text-paper/50 lg:flex-row lg:items-end lg:justify-between">
          <div className="max-w-2xl space-y-1.5">
            <p>
              © {new Date().getFullYear()} {brandTitle}. Authentic Indian Himalayan craft &amp; mountain produce marketplace.
            </p>
            <p>
              Photography is authentic and illustrative of Himachal Pradesh, sourced under creative licences listed on the{' '}
              <Link to="/credits" className="underline underline-offset-2 hover:text-paper">credits page</Link>.
            </p>
            {config?.supportEmailIsPlaceholder && config?.devMode ? (
              <p className="text-terra/90">Support email is configured for development. Replace with live contact before public launch.</p>
            ) : null}
          </div>
          <div className="flex flex-wrap gap-4 text-paper/60">
            <Link to="/faq" className="hover:text-paper transition-colors">FAQ</Link>
            <Link to="/policies/privacy" className="hover:text-paper transition-colors">Privacy Policy</Link>
            <Link to="/policies/terms" className="hover:text-paper transition-colors">Terms of Service</Link>
            <Link to="/become-a-maker" className="hover:text-paper transition-colors">Seller Registration</Link>
          </div>
        </div>
      </div>
    </footer>
  );
}

function CheckoutFooter() {
  return (
    <footer className="border-t border-[#E3D9C9] bg-[#F6F0E6]">
      <div className="mx-auto flex max-w-[1200px] flex-col gap-3 px-4 py-6 text-[10.5px] leading-relaxed text-[#7A8179] sm:flex-row sm:items-center sm:justify-between sm:px-6 lg:px-8">
        <p>© {new Date().getFullYear()} DEAR HILLS. Curated regional harvests, winter wraps &amp; handmade goods across India.</p>
        <nav aria-label="Checkout help" className="flex flex-wrap gap-x-5 gap-y-2">
          <Link to="/policies/shipping" className="transition-colors hover:text-[#234638]">
            Shipping
          </Link>
          <Link to="/policies/returns" className="transition-colors hover:text-[#234638]">
            Returns
          </Link>
          <Link to="/policies/privacy" className="transition-colors hover:text-[#234638]">
            Privacy
          </Link>
          <Link to="/contact" className="transition-colors hover:text-[#234638]">
            Help
          </Link>
        </nav>
      </div>
    </footer>
  );
}

function ScrollToTop() {
  const { pathname } = useLocation();
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
  }, [pathname]);
  return null;
}

export function PublicLayout() {
  const { pathname } = useLocation();
  const [searchModalOpen, setSearchModalOpen] = useState(false);
  const isCheckout = pathname.startsWith('/checkout');
  const showTabBar = shouldShowTabBar(pathname);
  const hasFlushFooter = pathname === '/' || pathname === '/makers';
  return (
    <div className="flex min-h-screen flex-col">
      <ScrollToTop />
      <Header />
      <main className="flex-1">
        <Outlet />
      </main>
      {isCheckout ? <CheckoutFooter /> : <Footer flushTop={hasFlushFooter} extraBottomPad={showTabBar} />}
      <MobileTabBar onOpenSearch={() => setSearchModalOpen(true)} />
      <SearchModal open={searchModalOpen} onClose={() => setSearchModalOpen(false)} />
    </div>
  );
}

export { Wordmark };
