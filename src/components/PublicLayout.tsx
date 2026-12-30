import { type FormEvent, type ReactNode, useEffect, useRef, useState } from 'react';
import { Link, Outlet, useLocation } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { api, errorMessage } from '@/lib/api';
import { formatINR, type CraftEntity, type RegionEntity } from '@shared/types';
import { useAuth, useCartCount, useSiteContent } from '@/lib/session';
import { useToast } from '@/lib/toast';
import { useWishlist } from '@/lib/wishlist';
import { BrandLogo } from './BrandMark';
import { EcommerceSearchBar } from './EcommerceSearchBar';
import { SearchModal } from './SearchModal';
import { useKeyboardOpen } from '@/lib/useKeyboardOpen';

const CATEGORY_BAR_ITEMS = [
  { label: 'Handmade Crafts', to: '/categories/crafts-and-handicrafts' },
  { label: 'Shawls', to: '/categories/shawls-and-weaves' },
  { label: 'Mufflers', to: '/categories/winter-accessories' },
  { label: 'Jackets', to: '/categories/womens-winter-clothing' },
  { label: 'Himachali Caps', to: '/categories/caps-and-headwear' },
  { label: 'Produce', to: '/categories/fruits-and-fresh-produce' },
  { label: 'Dry Fruits', to: '/categories/dry-fruit-and-nuts' },
  { label: 'Gifts', to: '/gifts', isGifts: true },
];

const NAV = [
  { label: 'Himachal Hub', to: '/regions/himachal-pradesh' },
  { label: 'Shawls & Wool', to: '/categories/shawls-and-weaves' },
  { label: 'Fresh Fruits', to: '/categories/fruits-and-fresh-produce' },
  { label: 'Handmade', to: '/categories/crafts-and-handicrafts' },
  { label: 'Gifts', to: '/categories/gifting' },
  { label: 'Makers', to: '/makers' },
];

function Wordmark({ compact = false, light = false }: { compact?: boolean; light?: boolean }) {
  return <BrandLogo compact={compact} light={light} />;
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
        aria-label="Sign in to your account"
        className={`inline-flex h-10 sm:h-11 items-center gap-1.5 rounded-full px-2 sm:px-3 text-[12px] sm:text-[13px] font-medium transition-colors ${
          light
            ? 'text-white/90 hover:bg-white/10 hover:text-white'
            : 'text-[#103C2F] hover:bg-[#F8F0E5] hover:text-[#C76B46]'
        }`}
      >
        <Icon name="user" className="h-[19px] w-[19px] shrink-0" />
        <span className="hidden sm:inline">Account</span>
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

function AnnouncementIcon({ kind }: { kind: 'mountain' | 'heart' | 'truck' | 'shield' | 'spark' }) {
  const props = {
    viewBox: '0 0 16 16',
    fill: 'none',
    stroke: 'currentColor',
    strokeWidth: 1.5,
    strokeLinecap: 'round' as const,
    strokeLinejoin: 'round' as const,
    className: 'h-3.5 w-3.5 shrink-0 text-[#EBD6B8]',
    'aria-hidden': true,
  };
  switch (kind) {
    case 'mountain':
      return (
        <svg {...props}>
          <path d="M1.5 13 6 4.5l3 5.5 2-3 3.5 6h-13Z" />
        </svg>
      );
    case 'heart':
      return (
        <svg {...props}>
          <path d="M8 13.4 2.7 8.4a3.2 3.2 0 0 1 4.6-4.5L8 4.6l.7-.7a3.2 3.2 0 0 1 4.6 4.5L8 13.4Z" />
        </svg>
      );
    case 'truck':
      return (
        <svg {...props}>
          <path d="M1.5 4h8v6.5h-8zM9.5 6h2.8l2.2 2.2v2.3h-5z" />
          <circle cx="4.2" cy="12" r="1.2" />
          <circle cx="12" cy="12" r="1.2" />
        </svg>
      );
    case 'shield':
      return (
        <svg {...props}>
          <path d="M8 1.5 13.2 3.6v4.1c0 3.2-2.2 5.7-5.2 6.8-3-1.1-5.2-3.6-5.2-6.8V3.6L8 1.5Z" />
          <path d="m5.8 8 1.5 1.5 3-3" />
        </svg>
      );
    case 'spark':
      return (
        <svg {...props}>
          <path d="M8 1.8 9.5 6.5 14.2 8 9.5 9.5 8 14.2 6.5 9.5 1.8 8l4.7-1.5Z" />
        </svg>
      );
  }
}

function HeritageAnnouncementBar({ customText }: { customText?: string }) {
  const { config } = useAuth();
  const freeShippingThreshold = config?.shipping.freeThresholdPaise ?? 0;

  const items: Array<{ label: string; icon: 'mountain' | 'heart' | 'truck' | 'shield' | 'spark' }> = [
    ...(customText ? [{ label: customText, icon: 'spark' as const }] : []),
    { label: 'Authentic Himachali Products', icon: 'mountain' },
    { label: 'Handmade with Love', icon: 'heart' },
    { label: 'Pan India Delivery', icon: 'truck' },
    { label: 'Trusted Shopping Experience', icon: 'shield' },
    ...(freeShippingThreshold > 0
      ? [{ label: `Free shipping on eligible orders over ${formatINR(freeShippingThreshold)}`, icon: 'spark' as const }]
      : []),
  ];

  return (
    <div
      className="relative z-20 border-b border-[#092A20] bg-[#103C2F] text-[#F8F0E5] overflow-hidden"
      role="region"
      aria-label="Dear Hills promises"
    >
      <div className="mx-auto flex h-8 sm:h-9 max-w-[88rem] items-center justify-between overflow-hidden px-3 sm:px-6 lg:px-8">
        <div className="hidden lg:flex w-full items-center justify-center gap-6 xl:gap-8 text-[11px] font-medium tracking-[0.04em]">
          {items.slice(0, customText ? 5 : 4).map((item, idx) => (
            <span key={item.label} className="inline-flex items-center gap-2 whitespace-nowrap text-[#FFF9F0]/95">
              {idx > 0 ? <span className="mr-4 text-[#EBD6B8]/40" aria-hidden>|</span> : null}
              <AnnouncementIcon kind={item.icon} />
              <span>{item.label}</span>
            </span>
          ))}
        </div>

        <div className="lg:hidden overflow-hidden w-full">
          <div className="animate-marquee py-1 select-none flex items-center">
            {[0, 1].map((dup) => (
              <div
                key={dup}
                aria-hidden={dup === 1 ? true : undefined}
                className="flex items-center gap-5 shrink-0 pr-5 text-[10.5px] sm:text-[11px] font-medium tracking-[0.03em]"
              >
                {items.map((item) => (
                  <span key={`${dup}-${item.label}`} className="inline-flex items-center gap-1.5 whitespace-nowrap text-[#FFF9F0]/95">
                    <AnnouncementIcon kind={item.icon} />
                    <span>{item.label}</span>
                    <span className="ml-3 text-[#EBD6B8]/45" aria-hidden>·</span>
                  </span>
                ))}
              </div>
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
  const { count: wishlistCount } = useWishlist();
  const location = useLocation();
  const isCheckout = location.pathname.startsWith('/checkout');
  const cartCount = useCartCount();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [moreOpen, setMoreOpen] = useState(false);
  const [allCatsOpen, setAllCatsOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const moreRef = useRef<HTMLDivElement>(null);
  const allCatsRef = useRef<HTMLDivElement>(null);
  const menuButtonRef = useRef<HTMLButtonElement>(null);
  const mobilePanelRef = useRef<HTMLDivElement>(null);
  const content = useSiteContent();
  const announcement = content.data?.content.announcement;
  const [menuPath, setMenuPath] = useState(location.pathname);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 12);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  // Close any open menu as soon as the route changes, without an effect round-trip.
  if (menuPath !== location.pathname) {
    setMenuPath(location.pathname);
    setMobileOpen(false);
    setMoreOpen(false);
    setAllCatsOpen(false);
  }

  useEffect(() => {
    if (!moreOpen && !allCatsOpen) return;
    const onClick = (event: MouseEvent) => {
      if (moreRef.current && !moreRef.current.contains(event.target as Node)) setMoreOpen(false);
      if (allCatsRef.current && !allCatsRef.current.contains(event.target as Node)) setAllCatsOpen(false);
    };
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setMoreOpen(false);
        setAllCatsOpen(false);
      }
    };
    document.addEventListener('mousedown', onClick);
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('mousedown', onClick);
      document.removeEventListener('keydown', onKeyDown);
    };
  }, [moreOpen, allCatsOpen]);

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
      <HeritageAnnouncementBar customText={announcement?.active && announcement.text ? announcement.text : undefined} />
      <header
        className={`sticky top-0 z-40 relative border-b border-[#E6D8C3] bg-[#FBF6EE] text-[#103C2F] transition-shadow duration-200 ${
          scrolled ? 'shadow-[0_6px_24px_-8px_rgba(9,42,32,0.16)]' : 'shadow-[0_2px_10px_rgba(9,42,32,0.05)]'
        }`}
      >
        {/* Subtle etched Himalayan ridge texture across header */}
        <svg
          viewBox="0 0 1440 120"
          preserveAspectRatio="none"
          className="pointer-events-none absolute inset-0 h-full w-full opacity-[0.14]"
          aria-hidden="true"
        >
          <path
            d="M0 112 L160 76 L260 94 L410 42 L530 82 L680 30 L820 78 L980 22 L1130 74 L1280 46 L1440 92 L1440 120 L0 120 Z"
            fill="#C7B293"
          />
          <path
            d="M320 118 L490 66 L610 92 L780 46 L920 88 L1090 38 L1240 86 L1440 62 L1440 120 L320 120 Z"
            fill="#B89F7A"
            fillOpacity="0.45"
          />
        </svg>

        <div className="relative mx-auto flex h-16 sm:h-[70px] md:h-[74px] max-w-[88rem] items-center gap-2 sm:gap-4 px-3.5 sm:px-6 lg:px-8">
          <div className="shrink-0">
            <Wordmark />
          </div>

          <div className="hidden h-8 w-px bg-[#DFD2BD] lg:block" aria-hidden="true" />

          <div className="mx-1 hidden flex-1 min-w-0 md:flex max-w-2xl">
            <EcommerceSearchBar inputId="site-search-desktop" pill />
          </div>

          <div className="ml-auto flex shrink-0 items-center gap-1.5 sm:gap-2.5 lg:gap-3">
            {user?.roles.includes('admin') ? (
              <Link
                to="/admin"
                className="hidden items-center gap-1.5 whitespace-nowrap rounded-md border border-[#103C2F]/25 bg-[#E6F2EC] px-2.5 py-1.5 text-[11px] font-semibold uppercase tracking-wider text-[#103C2F] transition-colors hover:bg-[#103C2F] hover:text-[#FFF9F0] xl:inline-flex"
              >
                Admin
              </Link>
            ) : user?.roles.includes('seller') ? (
              <Link
                to="/seller"
                className="hidden items-center gap-1.5 whitespace-nowrap rounded-md border border-[#C76B46]/40 bg-[#F8F0E5] px-2.5 py-1.5 text-[11px] font-semibold uppercase tracking-wider text-[#9E472A] transition-colors hover:bg-[#C76B46] hover:text-white xl:inline-flex"
              >
                Seller Studio
              </Link>
            ) : (
              <Link
                to="/become-a-maker"
                className="hidden lg:inline-flex flex-col items-center justify-center rounded-lg px-2 py-1 text-center text-[#103C2F] transition-colors hover:bg-[#F3E9D8]/70 hover:text-[#C76B46]"
              >
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" className="h-[18px] w-[18px]" aria-hidden>
                  <path d="M3 9l1.5-5h15L21 9M4 9v10a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1V9M9 20v-6h6v6" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
                <span className="mt-0.5 text-[10px] font-medium leading-tight whitespace-nowrap">Become a Seller</span>
              </Link>
            )}

            <Link
              to="/account/wishlist"
              className={`relative inline-flex h-10 w-10 items-center justify-center rounded-full transition-colors ${
                wishlistCount > 0
                  ? 'text-[#C76B46] hover:bg-[#F3E9D8]'
                  : 'text-[#103C2F] hover:bg-[#F3E9D8] hover:text-[#C76B46]'
              }`}
              aria-label={`Saved wishlist (${wishlistCount} ${wishlistCount === 1 ? 'item' : 'items'})`}
            >
              <svg
                viewBox="0 0 24 24"
                fill={wishlistCount > 0 ? 'currentColor' : 'none'}
                stroke="currentColor"
                className={`h-[19px] w-[19px] transition-transform ${wishlistCount > 0 ? 'animate-heart-pop' : ''}`}
                aria-hidden
              >
                <path
                  d="M12 20.8 4.4 13.6a4.8 4.8 0 0 1 6.8-6.8l.8.9.8-.9a4.8 4.8 0 0 1 6.8 6.8L12 20.8Z"
                  strokeWidth="1.75"
                  strokeLinejoin="round"
                />
              </svg>
              {wishlistCount > 0 ? (
                <span
                  aria-hidden="true"
                  className="absolute right-0.5 top-0.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-[#C76B46] px-1 text-[9.5px] font-bold leading-none text-white tabular-nums shadow-2xs"
                >
                  {wishlistCount}
                </span>
              ) : null}
            </Link>

            <AccountMenu />

            <div className="hidden h-7 w-px bg-[#DFD2BD] sm:block" aria-hidden="true" />

            <Link
              to="/cart"
              aria-label={`Shopping bag (${cartCount} ${cartCount === 1 ? 'item' : 'items'})`}
              className="relative inline-flex h-11 items-center gap-1.5 rounded-xl px-2 sm:px-2.5 text-[12px] font-semibold text-[#103C2F] transition-colors hover:bg-[#F3E9D8]/80"
            >
              <span className="relative inline-flex">
                <Icon name="bag" className="h-[20px] w-[20px] shrink-0" />
                <span
                  aria-hidden="true"
                  className={`absolute -right-2 -top-1.5 flex h-4 min-w-4 items-center justify-center rounded-full px-1 text-[9.5px] font-bold tabular-nums shadow-2xs ${
                    cartCount > 0 ? 'bg-[#C76B46] text-white' : 'bg-[#C76B46] text-white'
                  }`}
                >
                  {cartCount}
                </span>
              </span>
              <span className="hidden sm:inline ml-1 text-[11.5px] font-medium">Cart</span>
            </Link>

            <button
              ref={menuButtonRef}
              type="button"
              className="inline-flex h-10 w-10 items-center justify-center rounded-full text-[#103C2F] transition-colors hover:bg-[#F3E9D8] hover:text-[#C76B46] lg:hidden"
              onClick={() => setMobileOpen(true)}
              aria-label="Open menu"
              aria-expanded={mobileOpen}
              aria-controls="mobile-menu"
            >
              <Icon name="menu" className="h-5 w-5" />
            </button>
          </div>
        </div>

        <div className="relative px-3.5 pb-2.5 md:hidden">
          <EcommerceSearchBar inputId="site-search-mobile" pill />
        </div>

        <nav
          aria-label="Category navigation"
          className="relative border-t border-[#E6D8C3] bg-[#FFF9F0]/95 text-[#112820]"
        >
          <div className="mx-auto flex max-w-[88rem] items-center gap-2 sm:gap-3 px-3 sm:px-6 lg:px-8 py-1.5">
            {/* Dark evergreen All Categories pill button + dropdown */}
            <div className="relative shrink-0" ref={allCatsRef}>
              <button
                type="button"
                onClick={() => setAllCatsOpen((v) => !v)}
                aria-expanded={allCatsOpen}
                aria-haspopup="menu"
                className="inline-flex min-h-9 items-center gap-2 rounded-lg bg-[#103C2F] px-3 sm:px-3.5 py-1.5 text-[12px] font-semibold text-[#FFF9F0] shadow-2xs transition-colors hover:bg-[#092A20]"
              >
                <svg viewBox="0 0 18 14" fill="none" stroke="currentColor" strokeWidth="1.8" className="h-3.5 w-3.5" aria-hidden>
                  <path d="M1 2h16M1 7h16M1 12h16" strokeLinecap="round" />
                </svg>
                <span>All Categories</span>
                <svg viewBox="0 0 20 20" fill="currentColor" className={`h-3.5 w-3.5 transition-transform ${allCatsOpen ? 'rotate-180' : ''}`} aria-hidden>
                  <path fillRule="evenodd" d="M5.23 7.21a.75.75 0 011.06.02L10 11.168l3.71-3.938a.75.75 0 111.08 1.04l-4.25 4.5a.75.75 0 01-1.08 0l-4.25-4.5a.75.75 0 01.02-1.06z" clipRule="evenodd" />
                </svg>
              </button>
              {allCatsOpen ? (
                <div role="menu" className="absolute left-0 top-full z-50 mt-1.5 w-60 rounded-xl border border-[#EBD6B8] bg-[#FFF9F0] py-1.5 text-[#112820] shadow-xl">
                  <Link
                    to="/shop"
                    role="menuitem"
                    onClick={() => setAllCatsOpen(false)}
                    className="flex min-h-9 items-center px-4 py-1.5 text-[12px] font-semibold text-[#103C2F] hover:bg-[#F8F0E5]"
                  >
                    Shop All Products
                  </Link>
                  <div className="my-1 border-t border-[#EBD6B8]/70" />
                  {CATEGORY_BAR_ITEMS.map((item) => (
                    <Link
                      key={item.to}
                      to={item.to}
                      role="menuitem"
                      onClick={() => setAllCatsOpen(false)}
                      className="flex min-h-9 items-center px-4 py-1.5 text-[12px] text-[#112820] transition-colors hover:bg-[#F8F0E5] hover:text-[#103C2F]"
                    >
                      {item.label}
                    </Link>
                  ))}
                </div>
              ) : null}
            </div>

            <div className="no-scrollbar flex flex-1 min-w-0 items-center gap-0.5 lg:gap-1.5 overflow-x-auto whitespace-nowrap text-[12px] font-medium">
              {CATEGORY_BAR_ITEMS.map((item) => {
                const active = location.pathname === item.to;
                return (
                  <Link
                    key={item.to}
                    to={item.to}
                    className={`inline-flex min-h-9 shrink-0 items-center gap-1.5 border-b-2 px-2 py-1 transition-colors ${
                      active
                        ? 'border-[#A24726] text-[#103C2F] font-semibold'
                        : item.isGifts
                          ? 'border-transparent text-[#8F3B1D] font-semibold hover:border-[#A24726]/60 hover:text-[#103C2F]'
                          : 'border-transparent text-[#112820]/85 hover:border-[#EBD6B8] hover:text-[#103C2F]'
                    }`}
                  >
                    {item.isGifts ? (
                      <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" className="h-3.5 w-3.5 text-[#C76B46]" aria-hidden>
                        <path
                          d="M8 13.4 2.7 8.4a3.2 3.2 0 0 1 4.6-4.5L8 4.6l.7-.7a3.2 3.2 0 0 1 4.6 4.5L8 13.4Z"
                          strokeWidth="1.6"
                          strokeLinejoin="round"
                        />
                      </svg>
                    ) : null}
                    <span>{item.label}</span>
                  </Link>
                );
              })}
            </div>

            <div className="relative shrink-0" ref={moreRef}>
              <button
                type="button"
                onClick={() => setMoreOpen((value) => !value)}
                className="flex min-h-9 items-center gap-1 rounded-md px-2.5 py-1 text-[12px] font-medium text-[#103C2F] hover:bg-[#F8F0E5] transition-colors"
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
                <div role="menu" className="absolute right-0 top-full z-50 mt-1.5 w-60 rounded-xl border border-[#EBD6B8] bg-[#FFF9F0] py-1.5 text-[#112820] shadow-xl">
                  {[
                    { label: 'Explore the Himalayas (Regions)', to: '/himalayan-handmade-products' },
                    { label: 'Shop by Craft', to: '/crafts/kullu-kinnauri-shawls' },
                    { label: 'Verified GI Hub', to: '/gi-tagged' },
                    { label: 'Meet the Makers', to: '/makers' },
                    { label: 'Mountain Journal (Blog)', to: '/blog' },
                    { label: 'Himalayan Craft Guides', to: '/guides' },
                    { label: 'The Sourcing Standard', to: '/sourcing' },
                    { label: 'Our Story & Heritage', to: '/about' },
                    { label: 'Authenticity & Proof', to: '/policies/authenticity' },
                  ].map((item) => (
                    <Link
                      key={item.to}
                      to={item.to}
                      role="menuitem"
                      onClick={() => setMoreOpen(false)}
                      className="flex min-h-10 items-center px-4 py-2 text-[12px] text-[#112820] transition-colors hover:bg-[#F8F0E5] hover:text-[#103C2F]"
                    >
                      {item.label}
                    </Link>
                  ))}
                </div>
              ) : null}
            </div>

            <div className="hidden h-5 w-px bg-[#DFD2BD] md:block" aria-hidden="true" />

            <Link
              to="/about"
              className="hidden md:inline-flex shrink-0 items-center gap-1.5 rounded-full bg-[#C76B46] px-4 py-1.5 text-[12px] font-semibold text-[#FFF9F0] shadow-2xs transition-colors hover:bg-[#B35B38]"
            >
              <svg viewBox="0 0 20 14" fill="none" stroke="currentColor" strokeWidth="1.6" className="h-3.5 w-4" aria-hidden>
                <path d="M1 12 L7 3 L11 8 L14 5 L19 12 Z" strokeLinejoin="round" />
              </svg>
              <span>Our Story</span>
            </Link>
          </div>
        </nav>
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
    '/gifts',
    '/collections',
    '/bulk-orders',
    '/himachali-gifts',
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
            <p data-nosnippet className="mt-4 max-w-xs text-sm leading-relaxed text-paper/70">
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
              <li><Link to="/gifts" className="hover:text-sand transition-colors">Gift Ideas (Under ₹199–₹999)</Link></li>
              <li><Link to="/gifts/valentines" className="hover:text-sand transition-colors">Valentine’s Day Crochet Gifts</Link></li>
              <li><Link to="/collections/crochet-bouquets" className="hover:text-sand transition-colors">Crochet Flower Bouquets</Link></li>
              <li><Link to="/collections/crochet-and-beaded-bags" className="hover:text-sand transition-colors">Crochet &amp; Beaded Bags</Link></li>
              <li><Link to="/collections/crochet-plushies" className="hover:text-sand transition-colors">Crochet Plushies &amp; Teddies</Link></li>
              <li><Link to="/collections/crochet-keychains" className="hover:text-sand transition-colors">Evil Eye &amp; Sunflower Keychains</Link></li>
              <li><Link to="/collections/crochet-home-decor" className="hover:text-sand transition-colors">Flower Pots &amp; Door Torans</Link></li>
              <li><Link to="/categories/shawls-and-weaves" className="hover:text-sand transition-colors">Winter Shawls &amp; Stoles</Link></li>
              <li><Link to="/categories/caps-and-headwear" className="hover:text-sand transition-colors">Himachali Topis &amp; Caps</Link></li>
              <li><Link to="/categories/fruits-and-fresh-produce" className="hover:text-sand transition-colors">Kinnaur Apples &amp; Oranges</Link></li>
              <li><Link to="/categories/dry-fruit-and-nuts" className="hover:text-sand transition-colors">Chamba Kagzi Walnuts</Link></li>
              <li><Link to="/makers" className="hover:text-sand transition-colors">Meet the sellers</Link></li>
            </ul>
          </div>

          <div>
            <h3 className="text-[10px] font-semibold uppercase tracking-[0.2em] text-sand/80">Information &amp; Trust</h3>
            <ul className="mt-4 space-y-2.5 text-sm text-paper/75">
              <li><Link to="/offers" className="hover:text-sand transition-colors">Coupons &amp; Offers</Link></li>
              <li><Link to="/bulk-orders" className="hover:text-sand transition-colors">Bulk &amp; Wedding Return Gifts</Link></li>
              <li><Link to="/about" className="hover:text-sand transition-colors">Our story &amp; philosophy</Link></li>
              <li><Link to="/sourcing" className="hover:text-sand transition-colors">The Sourcing Standard</Link></li>
              <li><Link to="/guides" className="hover:text-sand transition-colors">Himalayan Craft Guides</Link></li>
              <li><Link to="/gi-tagged" className="hover:text-sand transition-colors">GI-Tagged Himalayan Goods</Link></li>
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
            <p className="text-paper/70">
              Primary seller dispatch: <strong className="font-medium text-paper/90">Jaisinghpur, District Kangra, Himachal Pradesh 176095, India</strong> · WhatsApp:{' '}
              <a href="https://wa.me/919317932859?text=Namaste%20Dear%20Hills%2C%20I%20have%20a%20question." target="_blank" rel="noopener noreferrer" className="underline underline-offset-2 hover:text-sand">
                +91 9317932859
              </a>{' '}
              · Support &amp; Grievance:{' '}
              <a href="mailto:anshuar9065@gmail.com" className="underline underline-offset-2 hover:text-sand">
                anshuar9065@gmail.com
              </a>
            </p>
            <p className="text-paper/60">
              Razorpay Secure Payments · GST-Inclusive Pricing · 7-Day Returns on Eligible Items · Consumer Protection (E-Commerce) Rules, 2020 Compliant
            </p>
            <p>
              Photography is authentic and illustrative of Himachal Pradesh, sourced under creative licences listed on the{' '}
              <Link to="/credits" className="underline underline-offset-2 hover:text-paper">credits page</Link>.
            </p>
          </div>
          <div className="flex flex-wrap gap-4 text-paper/60">
            <Link to="/faq" className="hover:text-paper transition-colors">FAQ</Link>
            <Link to="/contact#legal" className="hover:text-paper transition-colors">Legal &amp; Grievance</Link>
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

function FloatingWhatsApp() {
  const { pathname } = useLocation();
  const keyboardOpen = useKeyboardOpen();
  const hide =
    keyboardOpen ||
    pathname.startsWith('/checkout') ||
    pathname.startsWith('/seller') ||
    pathname.startsWith('/admin') ||
    AUTH_PATHS.some((path) => pathname === path || pathname.startsWith(`${path}/`));
  if (hide) return null;

  const isCart = pathname === '/cart';
  const isProduct = pathname.startsWith('/shop/') || pathname.startsWith('/products/');
  const prefill = isCart
    ? 'Namaste Dear Hills, I need help completing my order on dearhills.in.'
    : isProduct
      ? `Namaste Dear Hills, I have a question about this product: https://www.dearhills.in${pathname}`
      : 'Namaste Dear Hills, I have a question about your products.';
  const href = `https://wa.me/919317932859?text=${encodeURIComponent(prefill)}`;

  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      aria-label="Chat on WhatsApp (+91 9317932859)"
      title="Chat on WhatsApp (+91 9317932859)"
      className="fixed bottom-24 right-4 z-30 inline-flex h-12 w-12 items-center justify-center rounded-full bg-[#15803D] text-white shadow-[0_8px_24px_rgba(21,128,61,0.35)] ring-1 ring-white/25 transition-all hover:scale-105 hover:bg-[#166534] focus:outline-none focus:ring-2 focus:ring-[#15803D] focus:ring-offset-2 sm:w-auto sm:gap-2 sm:px-4 md:bottom-6 md:right-6"
    >
      <svg viewBox="0 0 24 24" className="h-6 w-6 shrink-0 fill-current" aria-hidden="true">
        <path d="M20.52 3.48A11.86 11.86 0 0 0 12.06 0C5.47 0 .11 5.36.11 11.95c0 2.11.55 4.17 1.6 5.98L0 24l6.23-1.63a11.9 11.9 0 0 0 5.83 1.49h.01c6.58 0 11.94-5.36 11.94-11.95 0-3.19-1.24-6.19-3.49-8.43ZM12.07 21.8h-.01a9.87 9.87 0 0 1-5.04-1.38l-.36-.21-3.7.97.99-3.6-.23-.37a9.88 9.88 0 0 1-1.52-5.26c0-5.46 4.44-9.9 9.9-9.9 2.64 0 5.13 1.03 7 2.9a9.83 9.83 0 0 1 2.9 7c0 5.46-4.44 9.85-9.93 9.85Zm5.43-7.41c-.3-.15-1.76-.87-2.03-.97-.27-.1-.47-.15-.67.15-.2.3-.77.97-.94 1.17-.17.2-.35.22-.64.07-.3-.15-1.26-.46-2.4-1.48-.89-.79-1.49-1.77-1.66-2.07-.17-.3-.02-.46.13-.6.13-.14.3-.35.45-.52.15-.17.2-.3.3-.5.1-.2.05-.37-.02-.52-.08-.15-.67-1.62-.92-2.22-.24-.58-.49-.5-.67-.51h-.57c-.2 0-.52.07-.79.37-.27.3-1.04 1.02-1.04 2.48 0 1.46 1.07 2.88 1.22 3.08.15.2 2.1 3.21 5.08 4.5.71.31 1.27.49 1.7.63.71.22 1.36.19 1.87.12.57-.09 1.76-.72 2.01-1.41.25-.7.25-1.29.17-1.41-.07-.13-.27-.2-.57-.35Z" />
      </svg>
      <span className="hidden text-[12.5px] font-semibold tracking-wide sm:inline">WhatsApp</span>
    </a>
  );
}

export function PublicLayout() {
  const { pathname } = useLocation();
  const [searchModalOpen, setSearchModalOpen] = useState(false);
  const isCheckout = pathname.startsWith('/checkout');
  const showTabBar = shouldShowTabBar(pathname);
  const hasFlushFooter = pathname === '/' || pathname === '/makers' || pathname === '/cart' || pathname.startsWith('/checkout');
  return (
    <div className="flex min-h-screen flex-col">
      <ScrollToTop />
      <Header />
      <main className="flex-1">
        <Outlet />
      </main>
      {isCheckout ? <CheckoutFooter /> : <Footer flushTop={hasFlushFooter} extraBottomPad={showTabBar} />}
      <FloatingWhatsApp />
      <MobileTabBar onOpenSearch={() => setSearchModalOpen(true)} />
      <SearchModal open={searchModalOpen} onClose={() => setSearchModalOpen(false)} />
    </div>
  );
}

export { Wordmark };
