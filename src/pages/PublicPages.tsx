import { useState, type FormEvent } from 'react';
import { Link, useParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import type { ProductSummary } from '@shared/types';
import type { PolicyDocument } from '@shared/content';
import { cleanSeoText, isDemoSellerInput } from '@shared/seo';
import { ApiError, api, errorFields, errorMessage } from '@/lib/api';
import { trackGenerateLead } from '@/lib/analytics';
import { useAuth, useSiteContent } from '@/lib/session';
import { useToast } from '@/lib/toast';
import { usePageMeta } from '@/lib/usePageMeta';
import { ProductGrid } from '@/components/ProductCard';
import {
  Alert,
  Badge,
  Breadcrumbs,
  Button,
  EmptyState,
  ErrorState,
  Field,
  Input,
  LinkButton,
  LoadingBlock,
  PageHeader,
  Textarea,
} from '@/components/ui';

interface PublicSeller {
  id: string;
  name: string;
  slug: string;
  tagline: string | null;
  story: string | null;
  region: string | null;
  productCount: number;
  imageUrl: string | null;
  logoUrl: string | null;
  coverUrl: string | null;
}

const DEFAULT_MAKER_COVER = '/images/makers/kangra-dhauladhar-cover.webp';
const DEFAULT_MAKER_COVER_960 = '/images/makers/kangra-dhauladhar-cover-960.webp';
const DEFAULT_MAKER_AVATAR = '/images/makers/himalayan-peak-avatar.webp';

function formatDisplayLabel(value: string | null | undefined): string {
  if (!value) return '';
  return value
    .replaceAll('_', ' ')
    .trim()
    .split(/\s+/)
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1).toLowerCase())
    .join(' ');
}

export { MakersPage } from './MakersPage';

export function MakerDetailPage() {
  const { slug = '' } = useParams();
  const toast = useToast();
  const [copied, setCopied] = useState(false);
  const [activeCategory, setActiveCategory] = useState('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [savedMaker, setSavedMaker] = useState(() => {
    try {
      return localStorage.getItem(`pr_saved_maker_${slug}`) === 'true';
    } catch {
      return false;
    }
  });

  const detail = useQuery({
    queryKey: ['maker', slug],
    queryFn: () =>
      api<{
        seller: PublicSeller & {
          village: string | null;
          approvedAt: string | null;
          sellerCategory?: string | null;
          craftSpecialty?: string | null;
          yearsOfPractice?: number | null;
          workshopPhotos?: string[];
        };
        products: { items: ProductSummary[] };
      }>(`/sellers/${encodeURIComponent(slug)}`),
    enabled: Boolean(slug),
  });

  const metaSeller = detail.data?.seller;
  const isMakerNotFound = detail.error instanceof ApiError && detail.error.status === 404;
  const isDemoMaker = isDemoSellerInput({ slug, name: metaSeller?.name });
  const makerImageRaw = metaSeller?.coverUrl ?? metaSeller?.logoUrl ?? DEFAULT_MAKER_COVER;
  const makerImageAbs = makerImageRaw.startsWith('http')
    ? makerImageRaw
    : `https://www.dearhills.in${makerImageRaw.startsWith('/') ? '' : '/'}${makerImageRaw}`;

  usePageMeta({
    enabled: !detail.isLoading && (!detail.isError || isMakerNotFound),
    title: metaSeller?.name
      ? `${metaSeller.name} — Mountain Artisan Story | Dear Hills`
      : isMakerNotFound
        ? 'Maker not available · Dear Hills'
        : 'Maker · Dear Hills',
    description:
      metaSeller?.tagline ??
      (isMakerNotFound
        ? 'This maker storefront is not currently visible.'
        : 'Meet a verified Himachali maker and shop their products directly on Dear Hills.'),
    canonicalPath: `/makers/${encodeURIComponent(slug)}`,
    image: makerImageRaw,
    ogType: 'profile',
    noindex: isDemoMaker || isMakerNotFound,
    jsonLd: metaSeller
      ? {
          '@context': 'https://schema.org',
          '@graph': [
            {
              '@type': 'Organization',
              name: metaSeller.name,
              url: `https://www.dearhills.in/makers/${metaSeller.slug}`,
              image: makerImageAbs,
              description:
                metaSeller.tagline ??
                `Meet ${metaSeller.name} from ${metaSeller.region ?? 'Himachal Pradesh'} on Dear Hills.`,
              address: {
                '@type': 'PostalAddress',
                addressLocality: metaSeller.village || metaSeller.region || 'Himachal Pradesh',
                addressRegion: 'Himachal Pradesh',
                addressCountry: 'IN',
              },
            },
            {
              '@type': 'BreadcrumbList',
              itemListElement: [
                { '@type': 'ListItem', position: 1, name: 'Home', item: 'https://www.dearhills.in' },
                { '@type': 'ListItem', position: 2, name: 'Makers', item: 'https://www.dearhills.in/makers' },
                {
                  '@type': 'ListItem',
                  position: 3,
                  name: metaSeller.name,
                  item: `https://www.dearhills.in/makers/${metaSeller.slug}`,
                },
              ],
            },
          ],
        }
      : undefined,
  });

  if (detail.isLoading) {
    return <div className="mx-auto max-w-7xl px-4 py-20 sm:px-6 lg:px-8"><LoadingBlock rows={3} /></div>;
  }
  if (detail.isError || !detail.data) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-20">
        <ErrorState
          title="This maker is not available"
          body="The storefront may not exist or may no longer be approved. Try the full list of makers."
          onRetry={() => void detail.refetch()}
        />
        <div className="mt-6 text-center"><LinkButton to="/makers" variant="secondary">All makers</LinkButton></div>
      </div>
    );
  }

  const { seller, products } = detail.data;

  const handleShare = async () => {
    try {
      await navigator.clipboard.writeText(window.location.href);
      setCopied(true);
      toast.push('Store link copied to clipboard!');
      setTimeout(() => setCopied(false), 2500);
    } catch {
      toast.push('Link ready: ' + window.location.href);
    }
  };

  const toggleSave = () => {
    const next = !savedMaker;
    setSavedMaker(next);
    try {
      localStorage.setItem(`pr_saved_maker_${slug}`, String(next));
    } catch {
      // ignore
    }
    toast.push(next ? 'Maker saved to your preferences' : 'Removed from saved makers');
  };

  // Extract categories for store filtering
  const storeCategories = ['all', ...Array.from(new Set(products.items.map((p) => p.categoryName).filter(Boolean)))];

  const filteredProducts = products.items.filter((item) => {
    const matchesCat = activeCategory === 'all' || item.categoryName === activeCategory;
    const matchesQuery = !searchQuery || item.name.toLowerCase().includes(searchQuery.toLowerCase()) || item.shortDescription.toLowerCase().includes(searchQuery.toLowerCase());
    return matchesCat && matchesQuery;
  });

  const hasCustomCover = Boolean(seller.coverUrl);
  const coverImage = seller.coverUrl || DEFAULT_MAKER_COVER;
  const avatarImage = seller.logoUrl || DEFAULT_MAKER_AVATAR;
  const villageLabel = formatDisplayLabel(seller.village);
  const regionLabel = formatDisplayLabel(seller.region) || 'Himachal Pradesh';
  const locationLabel = villageLabel ? `${villageLabel}, ${regionLabel}` : regionLabel;
  const sellerCategoryLabel = formatDisplayLabel(seller.sellerCategory) || null;

  return (
    <div className="bg-[#FBF5EC]">
      {/* Hero Cover Banner — Full Himalayan Vista with Crisp Readable Breadcrumbs */}
      <div className="relative h-64 sm:h-80 md:h-[380px] w-full overflow-hidden bg-[#132E26]">
        <img
          src={coverImage}
          srcSet={
            hasCustomCover
              ? undefined
              : `${DEFAULT_MAKER_COVER_960} 960w, ${DEFAULT_MAKER_COVER} 1600w`
          }
          sizes={hasCustomCover ? undefined : '100vw'}
          alt={`${seller.name} storefront Himalayan view`}
          className="h-full w-full object-cover object-[center_44%]"
        />
        <div className="absolute inset-0 bg-[linear-gradient(180deg,rgba(11,31,25,0.62)_0%,rgba(11,31,25,0.12)_48%,rgba(11,31,25,0.68)_100%)]" />

        {/* Readable Top Bar inside Max-Width Container */}
        <div className="absolute inset-x-0 top-4 sm:top-6 mx-auto flex max-w-7xl items-center justify-between gap-3 px-4 sm:px-6 lg:px-8">
          <nav
            aria-label="Breadcrumb"
            className="inline-flex items-center gap-2 rounded-full border border-white/18 bg-[#0B1F19]/48 px-3.5 py-1.5 text-xs text-white/85 backdrop-blur-sm"
          >
            <Link to="/" className="hover:text-white transition-colors">Home</Link>
            <span className="text-white/45" aria-hidden="true">/</span>
            <Link to="/makers" className="hover:text-white transition-colors">Makers</Link>
            <span className="text-white/45" aria-hidden="true">/</span>
            <span className="font-medium text-white truncate max-w-[160px] sm:max-w-none">{seller.name}</span>
          </nav>

          <span className="hidden sm:inline-flex items-center gap-1.5 rounded-full border border-[#EBD6B8]/35 bg-[#0B1F19]/48 px-3.5 py-1.5 text-[11px] font-medium tracking-wide text-[#F7E8CC] backdrop-blur-sm">
            <svg className="h-3.5 w-3.5 text-[#E5A676]" fill="currentColor" viewBox="0 0 20 20" aria-hidden="true">
              <path fillRule="evenodd" d="M5.05 4.05a7 7 0 119.9 9.9L10 18.9l-4.95-4.95a7 7 0 010-9.9zM10 11a2 2 0 100-4 2 2 0 000 4z" clipRule="evenodd" />
            </svg>
            <span>{locationLabel}</span>
          </span>
        </div>

        {/* Soft parchment wave blending into storefront profile */}
        <svg
          viewBox="0 0 1440 60"
          preserveAspectRatio="none"
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 bottom-0 block h-8 w-full sm:h-11"
        >
          <path
            d="M0 34 C240 4, 480 56, 760 28 C1040 2, 1260 44, 1440 22 L1440 60 L0 60 Z"
            fill="#FBF5EC"
            fillOpacity="0.35"
          />
          <path
            d="M0 44 C260 14, 520 62, 820 34 C1120 8, 1300 48, 1440 30 L1440 60 L0 60 Z"
            fill="#FBF5EC"
          />
        </svg>
      </div>

      {/* Artisan Studio Profile Card */}
      <div className="relative mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 -mt-20 sm:-mt-28">
        <div className="rounded-2xl border border-[#E5DDD0] bg-[#FFFDF9]/98 p-6 sm:p-8 lg:p-10 shadow-[0_20px_50px_rgba(19,46,38,0.1)] backdrop-blur-md">
          <div className="flex flex-col gap-6 sm:flex-row sm:items-start sm:justify-between">
            <div className="flex flex-col sm:flex-row items-start gap-5">
              {/* Workshop Mountain Profile Avatar */}
              <div className="relative h-24 w-24 sm:h-28 sm:w-28 shrink-0 overflow-hidden rounded-2xl border-[3px] border-white bg-[#132E26] shadow-lg ring-1 ring-[#132E26]/10">
                <img
                  src={avatarImage}
                  alt={seller.logoUrl ? `${seller.name} logo` : `${seller.name} Himalayan profile`}
                  className="h-full w-full object-cover"
                />
                <div className="absolute bottom-1.5 right-1.5 rounded-full border-2 border-white bg-[#132E26] p-1 text-[#F4D8B9] shadow" title="Approved seller">
                  <svg className="h-3 w-3" viewBox="0 0 20 20" fill="currentColor">
                    <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
                  </svg>
                </div>
              </div>

              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <span className="inline-flex items-center gap-1.5 rounded-full border border-[#132E26]/15 bg-[#EBF2EC] px-3 py-0.5 text-[11px] font-semibold tracking-wide text-[#1D4B3A]">
                    <span className="h-1.5 w-1.5 rounded-full bg-[#2B6E52]" />
                    Reviewed seller
                  </span>
                  {seller.approvedAt ? (
                    <span className="text-[11px] font-medium text-[#55615B]">
                      Since {new Date(seller.approvedAt).getFullYear()}
                    </span>
                  ) : null}
                </div>

                <h1 className="mt-2 font-serif text-3xl sm:text-4xl lg:text-5xl text-[#132E26]">{seller.name}</h1>

                <p className="mt-1.5 text-xs uppercase tracking-[0.14em] text-[#55615B] font-semibold">
                  {locationLabel}
                  {sellerCategoryLabel ? ` · ${sellerCategoryLabel}` : ''}
                </p>

                {seller.tagline ? (
                  <p className="mt-3 max-w-2xl font-serif text-lg leading-relaxed text-[#132E26]/80 italic">
                    "{seller.tagline}"
                  </p>
                ) : null}
              </div>
            </div>

            {/* Actions: Share & Save */}
            <div className="flex items-center gap-2.5 pt-2 sm:pt-0 w-full sm:w-auto">
              <Button
                size="sm"
                variant="secondary"
                onClick={handleShare}
                className="flex-1 sm:flex-initial min-h-[44px] rounded-full justify-center flex items-center gap-2 border-[#E5DDD0] bg-[#FFFDF9] px-5 hover:border-[#132E26]/40"
              >
                <svg className="h-4 w-4 text-[#C96B45]" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8.684 13.342C8.886 12.938 9 12.482 9 12c0-.482-.114-.938-.316-1.342m0 2.684a3 3 0 110-2.684m0 2.684l6.632 3.316m-6.632-6l6.632-3.316m0 0a3 3 0 105.367-2.684 3 3 0 00-5.367 2.684zm0 9.316a3 3 0 105.368 2.684 3 3 0 00-5.368-2.684z" />
                </svg>
                {copied ? 'Link Copied!' : 'Share Store'}
              </Button>
              <Button
                size="sm"
                variant={savedMaker ? 'primary' : 'secondary'}
                onClick={toggleSave}
                className={`flex-1 sm:flex-initial min-h-[44px] rounded-full justify-center flex items-center gap-2 px-5 ${
                  savedMaker ? '!bg-[#132E26] !border-[#132E26]' : 'border-[#E5DDD0] bg-[#FFFDF9] hover:border-[#132E26]/40'
                }`}
              >
                <svg className={`h-4 w-4 ${savedMaker ? 'fill-current text-white' : 'text-[#C96B45]'}`} viewBox="0 0 24 24" stroke="currentColor" fill="none">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4.318 6.318a4.5 4.5 0 000 6.364L12 20.364l7.682-7.682a4.5 4.5 0 00-6.364-6.364L12 7.636l-1.318-1.318a4.5 4.5 0 00-6.364 0z" />
                </svg>
                {savedMaker ? 'Saved' : 'Save Maker'}
              </Button>
            </div>
          </div>

          {/* Real storefront facts */}
          <div className="mt-6 flex flex-wrap items-center gap-2 border-t border-[#E5DDD0] pt-5 text-[11.5px]">
            <span className="font-semibold text-[#132E26]">Storefront facts:</span>
            <span className="rounded-full border border-[#E5DDD0] bg-[#FBF5EC] px-3 py-1 font-medium text-[#132E26]">
              {locationLabel}
            </span>
            {sellerCategoryLabel ? (
              <span className="rounded-full border border-[#E5DDD0] bg-[#FBF5EC] px-3 py-1 font-medium text-[#132E26]">
                {sellerCategoryLabel}
              </span>
            ) : null}
            <span className="rounded-full border border-[#1D4B3A]/20 bg-[#EBF2EC] px-3 py-1 font-semibold text-[#1D4B3A]">
              {seller.productCount} approved listing{seller.productCount === 1 ? '' : 's'}
            </span>
            {seller.approvedAt ? (
              <span className="rounded-full border border-[#E5DDD0] bg-[#FBF5EC] px-3 py-1 font-medium text-[#132E26]">
                Seller since {new Date(seller.approvedAt).getFullYear()}
              </span>
            ) : null}
          </div>
        </div>
      </div>

      {/* Editorial Maker Story & Production Process */}
      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="grid gap-8 lg:grid-cols-[1.1fr_0.9fr] lg:items-start">
          <div className="rounded-2xl border border-[#E5DDD0] bg-[#FFFDF9] p-6 sm:p-8 shadow-[0_8px_30px_rgba(19,46,38,0.04)]">
            <p className="eyebrow text-[#C96B45]">The Maker's Story</p>
            <h2 className="mt-2 font-serif text-2xl sm:text-3xl text-[#132E26]">In the maker's own words</h2>
            <div className="mt-4 space-y-4 text-[14.5px] leading-relaxed text-[#132E26]/82">
              {seller.story ? (
                <p className="whitespace-pre-line">{seller.story}</p>
              ) : (
                <p className="text-muted">This maker has not published a store story yet.</p>
              )}
            </div>

            <div className="mt-6 grid grid-cols-2 sm:grid-cols-3 gap-3 border-t border-[#E5DDD0] pt-5 text-center text-xs">
              <div className="rounded-xl border border-[#E5DDD0]/70 bg-[#FBF5EC] p-3.5">
                <p className="font-serif text-xl font-bold text-[#132E26]">{seller.productCount}</p>
                <p className="mt-0.5 text-[10px] font-medium uppercase tracking-wider text-[#55615B]">Approved listings</p>
              </div>
              <div className="rounded-xl border border-[#E5DDD0]/70 bg-[#FBF5EC] p-3.5">
                <p className="font-serif text-xl font-bold text-[#1D4B3A]">{regionLabel}</p>
                <p className="mt-0.5 text-[10px] font-medium uppercase tracking-wider text-[#55615B]">Seller region</p>
              </div>
              {seller.craftSpecialty ? (
                <div className="rounded-xl border border-[#E5DDD0]/70 bg-[#FBF5EC] p-3.5">
                  <p className="font-serif text-base font-bold text-[#132E26]">{formatDisplayLabel(seller.craftSpecialty)}</p>
                  <p className="mt-0.5 text-[10px] font-medium uppercase tracking-wider text-[#55615B]">Craft specialty</p>
                </div>
              ) : null}
              {seller.yearsOfPractice != null ? (
                <div className="rounded-xl border border-[#E5DDD0]/70 bg-[#FBF5EC] p-3.5">
                  <p className="font-serif text-xl font-bold text-[#C96B45]">{seller.yearsOfPractice} yrs</p>
                  <p className="mt-0.5 text-[10px] font-medium uppercase tracking-wider text-[#55615B]">Years of practice</p>
                </div>
              ) : (
                <div className="rounded-xl border border-[#E5DDD0]/70 bg-[#FBF5EC] p-3.5 col-span-2 sm:col-span-1">
                  <p className="font-serif text-xl font-bold text-[#C96B45]">Reviewed</p>
                  <p className="mt-0.5 text-[10px] font-medium uppercase tracking-wider text-[#55615B]">Seller status</p>
                </div>
              )}
            </div>
            {seller.workshopPhotos && seller.workshopPhotos.length > 0 ? (
              <div className="mt-6 grid grid-cols-2 sm:grid-cols-3 gap-3 border-t border-[#E5DDD0] pt-5">
                {seller.workshopPhotos.map((photoUrl, idx) => (
                  <img
                    key={`${photoUrl}-${idx}`}
                    src={photoUrl}
                    alt={`${seller.name} workshop scene ${idx + 1}`}
                    className="aspect-[4/3] w-full rounded-xl border border-[#E5DDD0] object-cover"
                    loading="lazy"
                  />
                ))}
              </div>
            ) : null}
          </div>

          {/* What the marketplace actually checks */}
          <div className="relative overflow-hidden rounded-2xl border border-[#132E26] bg-[#132E26] p-6 sm:p-8 text-white shadow-[0_14px_38px_rgba(19,46,38,0.14)]">
            <svg
              viewBox="0 0 320 96"
              aria-hidden="true"
              className="pointer-events-none absolute -bottom-1 right-0 h-24 w-72 opacity-15"
            >
              <path d="M0 96 L58 38 L104 68 L176 14 L244 58 L286 30 L320 66 L320 96 Z" fill="#FBF5EC" />
            </svg>
            <div className="relative">
              <span className="text-[10.5px] font-semibold uppercase tracking-[0.18em] text-[#E5A676]">
                How this storefront is reviewed
              </span>
              <h3 className="mt-2 font-serif text-2xl sm:text-[26px] text-[#FFFDF9]">Seller and listing checks</h3>
              <p className="mt-3 text-sm leading-relaxed text-[#FFFDF9]/80">
                A storefront becomes public only after the seller application is approved. Each product then passes its own
                moderation step before it can be listed, searched or added to a cart.
              </p>
              <ul className="mt-5 space-y-3 text-xs text-[#FFFDF9]/92">
                <li className="flex items-start gap-2.5">
                  <svg className="mt-0.5 h-4 w-4 shrink-0 text-[#E5A676]" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                  </svg>
                  <span>Seller identity and business details reviewed by an administrator</span>
                </li>
                <li className="flex items-start gap-2.5">
                  <svg className="mt-0.5 h-4 w-4 shrink-0 text-[#E5A676]" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                  </svg>
                  <span>Product details and claims moderated before publication</span>
                </li>
                <li className="flex items-start gap-2.5">
                  <svg className="mt-0.5 h-4 w-4 shrink-0 text-[#E5A676]" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                  </svg>
                  <span>Private documents and contact details are never shown publicly</span>
                </li>
              </ul>
              <div className="mt-6 pt-5 border-t border-white/15 flex items-center justify-between text-xs">
                <span className="text-white/65">Workshop location:</span>
                <span className="font-semibold text-[#F7E8CC]">{locationLabel}</span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Workshop Catalogue Section */}
      <div className="mx-auto max-w-7xl px-4 py-8 pb-16 sm:px-6 lg:px-8 border-t border-[#E5DDD0]">
        <div className="mb-6 flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div>
            <p className="eyebrow">From this workshop</p>
            <h2 className="mt-1 font-serif text-3xl text-[#172321]">Available Listings</h2>
            <p className="mt-1 text-xs text-muted">Approved listings from this seller.</p>
          </div>

          {/* Search within Store */}
          <div className="flex flex-wrap items-center gap-3 w-full sm:w-auto">
            <input
              type="text"
              placeholder="Search this maker..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full sm:w-auto rounded-xl border border-[#E4DACE] bg-white px-3.5 py-2.5 sm:py-1.5 text-xs text-ink placeholder:text-muted focus:outline-none focus:ring-1 focus:ring-[#66745A]"
            />
          </div>
        </div>

        {/* Category Filter Pills */}
        {storeCategories.length > 2 ? (
          <div className="mb-6 flex items-center gap-2 overflow-x-auto pb-1.5 scrollbar-none sm:flex-wrap">
            {storeCategories.map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setActiveCategory(cat)}
                className={`shrink-0 rounded-full px-3.5 py-1 text-xs transition-colors ${
                  activeCategory === cat
                    ? 'bg-[#172321] text-white'
                    : 'bg-white text-ink border border-[#E4DACE] hover:bg-[#F7F1E7]'
                }`}
              >
                {cat === 'all' ? 'All Products' : cat}
              </button>
            ))}
          </div>
        ) : null}

        {filteredProducts.length ? (
          <ProductGrid products={filteredProducts} />
        ) : (
          <EmptyState
            title="No matching products found"
            body={searchQuery ? 'Try clearing your search term to see all available items from this maker.' : 'This maker does not have an active listing in this category at the moment.'}
            action={searchQuery ? <Button size="sm" variant="secondary" onClick={() => { setSearchQuery(''); setActiveCategory('all'); }}>Clear filters</Button> : undefined}
          />
        )}
      </div>
    </div>
  );
}


export function AboutPage() {
  const content = useSiteContent();
  const { config } = useAuth();
  const about = content.data?.content.about;
  const aboutDescription =
    cleanSeoText(about?.intro) ||
    'Dear Hills connects conscious global buyers with authentic Himalayan artisans, weavers, and organic farmers in Himachal Pradesh with verified provenance and fair pay.';
  usePageMeta({
    enabled: !content.isLoading,
    title: 'Our Story & Philosophy — Preserving Himalayan Living Heritage | Dear Hills',
    description: aboutDescription,
    canonicalPath: '/about',
    ogType: 'article',
    image: '/images/editorial-terrace.jpg',
    jsonLd: {
      '@context': 'https://schema.org',
      '@graph': [
        {
          '@type': 'AboutPage',
          name: 'About Dear Hills',
          url: 'https://www.dearhills.in/about',
          description: aboutDescription,
        },
        {
          '@type': 'BreadcrumbList',
          itemListElement: [
            { '@type': 'ListItem', position: 1, name: 'Home', item: 'https://www.dearhills.in' },
            { '@type': 'ListItem', position: 2, name: 'About', item: 'https://www.dearhills.in/about' },
          ],
        },
      ],
    },
  });
  return (
    <div>
      <div className="border-b border-line bg-surface">
        <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8 lg:py-16">
          <Breadcrumbs items={[{ label: 'Home', to: '/' }, { label: 'About' }]} />
          <div className="grid gap-10 lg:grid-cols-[1fr_0.8fr] lg:items-end">
            <div>
              <p className="eyebrow">About DEAR HILLS</p>
              <h1 className="mt-3 max-w-3xl text-4xl leading-[1.05] sm:text-6xl">{about?.title ?? 'A marketplace with mud on its boots'}</h1>
              <p className="mt-6 max-w-2xl text-[15px] leading-[1.85] text-ink/75">{about?.intro}</p>
            </div>
            <figure>
              <div className="aspect-[4/3] overflow-hidden bg-sand/40">
                <img src="/images/editorial-terrace.jpg" alt="Terraced fields in Himachal Pradesh" className="h-full w-full object-cover" />
              </div>
              <figcaption className="mt-2 text-[10px] text-muted">Illustrative photograph via Wikimedia Commons — see image credits.</figcaption>
            </figure>
          </div>
        </div>
      </div>
      <div className="mx-auto grid max-w-7xl gap-12 px-4 py-14 sm:px-6 lg:grid-cols-[0.35fr_0.65fr] lg:px-8">
        <aside className="border-t border-line pt-5">
          <p className="eyebrow">In this document</p>
          <ul className="mt-4 space-y-2 text-sm text-muted">
            {(about?.sections ?? []).map((section, index) => (
              <li key={section.heading}>{String(index + 1).padStart(2, '0')} · {section.heading}</li>
            ))}
          </ul>
          {config?.devMode ? (
            <div className="mt-8 border border-terra/25 bg-[#fff8f4] p-4 text-[11.5px] leading-relaxed text-[#7d3d28]">
              This is a development build. Legal entity details, registrations and policy documents are placeholders pending
              completion and professional review.
            </div>
          ) : null}
        </aside>
        <article className="prose-editorial max-w-3xl">
          {(about?.sections ?? []).map((section) => (
            <section key={section.heading}>
              <h2>{section.heading}</h2>
              <p>{section.body}</p>
            </section>
          ))}
          <h2>How to reach a person</h2>
          <p>
            Questions about a seller, a claim or an order go to the support queue. Use the{' '}
            <Link to="/contact">contact form</Link> and include your order number where relevant.
          </p>
        </article>
      </div>
    </div>
  );
}

export function SourcingPage() {
  const content = useSiteContent();
  const { config } = useAuth();
  const sourcing = content.data?.content.sourcing;
  const sourcingDescription =
    cleanSeoText(sourcing?.intro) ||
    'Every shawl, tea harvest, honey jar, and handloom piece is verified at source in the mountain valleys of Himachal Pradesh.';
  usePageMeta({
    enabled: !content.isLoading,
    title: 'How We Source — Pure Alpine Origin & Ethical Provenance | Dear Hills',
    description: sourcingDescription,
    canonicalPath: '/sourcing',
    ogType: 'article',
    image: '/images/weaving.jpg',
    jsonLd: {
      '@context': 'https://schema.org',
      '@graph': [
        {
          '@type': 'WebPage',
          name: 'How We Source',
          url: 'https://www.dearhills.in/sourcing',
          description: sourcingDescription,
        },
        {
          '@type': 'BreadcrumbList',
          itemListElement: [
            { '@type': 'ListItem', position: 1, name: 'Home', item: 'https://www.dearhills.in' },
            { '@type': 'ListItem', position: 2, name: 'How we source', item: 'https://www.dearhills.in/sourcing' },
          ],
        },
      ],
    },
  });
  return (
    <div>
      <div className="border-b border-line">
        <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8 lg:py-16">
          <Breadcrumbs items={[{ label: 'Home', to: '/' }, { label: 'How we source' }]} />
          <p className="eyebrow">The standard</p>
          <h1 className="mt-3 max-w-4xl text-4xl leading-[1.04] sm:text-6xl">{sourcing?.title ?? 'How we choose what we sell'}</h1>
          <p className="mt-6 max-w-2xl text-[15px] leading-[1.85] text-ink/75">{sourcing?.intro}</p>
        </div>
      </div>
      <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
        <div className="grid gap-10 lg:grid-cols-[1.15fr_0.85fr]">
          <div className="space-y-9">
            {(sourcing?.sections ?? []).map((section, index) => (
              <section key={section.heading} className="border-t border-line pt-6">
                <p className="text-[10px] tabular-nums tracking-[0.16em] text-terra">{String(index + 1).padStart(2, '0')}</p>
                <h2 className="mt-2 text-2xl">{section.heading}</h2>
                <p className="mt-3 max-w-2xl text-[14.5px] leading-[1.8] text-ink/70">{section.body}</p>
              </section>
            ))}
          </div>
          <aside className="space-y-6">
            <figure>
              <div className="aspect-[4/5] overflow-hidden bg-sand/40">
                <img src="/images/weaving.jpg" alt="Hands at a wooden handloom" className="h-full w-full object-cover" loading="lazy" />
              </div>
              <figcaption className="mt-2 text-[10px] text-muted">Illustrative photograph via Wikimedia Commons — see image credits.</figcaption>
            </figure>
            <div className="border border-line bg-surface p-5">
              <h2 className="text-lg">What the badges mean</h2>
              <dl className="mt-4 space-y-4 text-[12.5px] leading-relaxed text-muted">
                <div>
                  <dt className="font-medium text-ink">Origin verified</dt>
                  <dd>Shown only where our team has recorded supporting documentation for the stated place of origin.</dd>
                </div>
                <div>
                  <dt className="font-medium text-ink">Verified purchase</dt>
                  <dd>A review attached to a delivered order item. We do not seed reviews or display testimonials from people who did not buy.</dd>
                </div>
                {config?.devMode ? (
                  <div>
                    <dt className="font-medium text-ink">Demo data</dt>
                    <dd>Seeded development records. They are not real businesses, real stock, or evidence of real sales.</dd>
                  </div>
                ) : null}
              </dl>
            </div>
          </aside>
        </div>
      </div>
    </div>
  );
}

export function FaqPage() {
  const content = useSiteContent();
  const faq = content.data?.content.faq;
  const [open, setOpen] = useState<number | null>(0);
  usePageMeta({
    title: 'Frequently Asked Questions — Shipping, Returns & Sourcing | Dear Hills',
    description: 'Answers about shipping, returns, maker verification and paying on Dear Hills.',
    canonicalPath: '/faq',
    jsonLd: faq?.items.length
      ? {
          '@context': 'https://schema.org',
          '@graph': [
            {
              '@type': 'FAQPage',
              mainEntity: faq.items.map((item) => ({
                '@type': 'Question',
                name: item.question,
                acceptedAnswer: {
                  '@type': 'Answer',
                  text: item.answer,
                },
              })),
            },
            {
              '@type': 'BreadcrumbList',
              itemListElement: [
                { '@type': 'ListItem', position: 1, name: 'Home', item: 'https://www.dearhills.in' },
                { '@type': 'ListItem', position: 2, name: 'FAQ', item: 'https://www.dearhills.in/faq' },
              ],
            },
          ],
        }
      : undefined,
  });
  return (
    <div className="mx-auto max-w-4xl px-4 py-10 sm:px-6 lg:py-16">
      <Breadcrumbs items={[{ label: 'Home', to: '/' }, { label: 'FAQ' }]} />
      <PageHeader
        eyebrow="Help"
        title={faq?.title ?? 'Questions, answered plainly'}
        lede={faq?.intro ?? 'If something is missing, write to us and a person will read it.'}
      />
      <div className="mt-8 divide-y divide-line border-y border-line">
        {(faq?.items ?? []).map((item, index) => {
          const expanded = open === index;
          return (
            <div key={item.question}>
              <button
                type="button"
                className="flex w-full items-start justify-between gap-5 py-5 text-left"
                onClick={() => setOpen(expanded ? null : index)}
                aria-expanded={expanded}
              >
                <span className="font-serif text-lg text-forest">{item.question}</span>
                <span className="mt-1 text-muted" aria-hidden>{expanded ? '−' : '+'}</span>
              </button>
              {expanded ? <p className="max-w-3xl pb-5 pr-8 text-sm leading-[1.8] text-ink/70">{item.answer}</p> : null}
            </div>
          );
        })}
      </div>
      <div className="mt-10 flex flex-col gap-4 border border-line bg-surface p-6 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-xl">Still unsure about something?</h2>
          <p className="mt-1 text-sm text-muted">Include an order number if your question is about a purchase.</p>
        </div>
        <LinkButton to="/contact" variant="secondary">Contact us</LinkButton>
      </div>
    </div>
  );
}

export function ContactPage() {
  const toast = useToast();
  const [form, setForm] = useState({ name: '', email: '', subject: '', message: '', orderNumber: '', website: '' });
  const [submitting, setSubmitting] = useState(false);
  const [fields, setFields] = useState<Record<string, string>>({});
  const [reference, setReference] = useState<string | null>(null);
  const { config } = useAuth();
  usePageMeta({
    title: 'Contact & Bulk Order Helpdesk — Kangra | Dear Hills',
    description:
      'Contact Dear Hills for order tracking, 7-day returns, bulk inquiries & maker support. Dispatched from Jaisinghpur, Kangra, Himachal Pradesh, India.',
    canonicalPath: '/contact',
    jsonLd: {
      '@context': 'https://schema.org',
      '@graph': [
        {
          '@type': 'ContactPage',
          name: 'Contact Dear Hills — Helpdesk & Bulk Orders',
          url: 'https://www.dearhills.in/contact',
          description:
            'Contact Dear Hills for order tracking, 7-day returns, bulk inquiries & maker support. Dispatched from Jaisinghpur, Kangra, Himachal Pradesh, India.',
        },
        {
          '@type': 'BreadcrumbList',
          itemListElement: [
            { '@type': 'ListItem', position: 1, name: 'Home', item: 'https://www.dearhills.in' },
            { '@type': 'ListItem', position: 2, name: 'Contact Dear Hills', item: 'https://www.dearhills.in/contact' },
          ],
        },
      ],
    },
  });

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    setSubmitting(true);
    setFields({});
    try {
      const result = await api<{ reference: string; message: string }>('/contact', { method: 'POST', body: form });
      trackGenerateLead('contact_form', { hasOrderNumber: Boolean(form.orderNumber.trim()) });
      setReference(result.reference);
      setForm({ name: '', email: '', subject: '', message: '', orderNumber: '', website: '' });
      toast.push('Your message has been recorded.');
    } catch (error) {
      setFields(errorFields(error));
      toast.push(errorMessage(error), 'error');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6 lg:py-16">
      <Breadcrumbs items={[{ label: 'Home', to: '/' }, { label: 'Contact' }]} />
      <PageHeader
        eyebrow="Contact"
        title="Write to a person"
        lede="Order questions, seller concerns, image credits or corrections. The support queue is reviewed by the marketplace team."
      />
      <div className="mt-10 grid gap-10 lg:grid-cols-[1fr_0.7fr]">
        {reference ? (
          <div>
            <Alert tone="success" title="Message recorded">
              <p>
                Your reference is <strong>{reference}</strong>. Email delivery may not be configured on this deployment,
                but the message is stored in the support queue.
              </p>
            </Alert>
            <Button className="mt-5" variant="secondary" onClick={() => setReference(null)}>Send another message</Button>
          </div>
        ) : (
          <form onSubmit={submit} className="space-y-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Your name" required error={fields.name}>
                <Input required value={form.name} onChange={(event) => setForm({ ...form, name: event.target.value })} autoComplete="name" />
              </Field>
              <Field label="Email address" required error={fields.email}>
                <Input type="email" required value={form.email} onChange={(event) => setForm({ ...form, email: event.target.value })} autoComplete="email" />
              </Field>
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Subject" required error={fields.subject}>
                <Input required value={form.subject} onChange={(event) => setForm({ ...form, subject: event.target.value })} />
              </Field>
              <Field label="Order number" hint="Optional">
                <Input value={form.orderNumber} onChange={(event) => setForm({ ...form, orderNumber: event.target.value })} placeholder="PR-XXXXXX" />
              </Field>
            </div>
            <Field label="Message" required hint="At least 20 characters" error={fields.message}>
              <Textarea required minLength={20} rows={7} value={form.message} onChange={(event) => setForm({ ...form, message: event.target.value })} />
            </Field>
            <input
              tabIndex={-1}
              autoComplete="off"
              aria-hidden
              className="hidden"
              value={form.website}
              onChange={(event) => setForm({ ...form, website: event.target.value })}
            />
            <div className="flex flex-wrap items-center gap-4">
              <Button type="submit" loading={submitting}>Send message</Button>
              <span className="text-[11px] text-muted">We will not publish your message or email address.</span>
            </div>
          </form>
        )}
        <aside className="space-y-5">
          <div className="rounded-2xl sm:rounded-none border border-slate-200 sm:border-line bg-white sm:bg-surface p-5 shadow-2xs sm:shadow-none">
            <p className="eyebrow">Support &amp; business email</p>
            <a
              href={`mailto:${config?.supportEmail && !config.supportEmailIsPlaceholder ? config.supportEmail : 'anshuar9065@gmail.com'}`}
              className="mt-2 inline-block break-all text-sm font-medium text-forest underline underline-offset-2 hover:text-terra"
            >
              {config?.supportEmail && !config.supportEmailIsPlaceholder ? config.supportEmail : 'anshuar9065@gmail.com'}
            </a>
            <p className="mt-1.5 text-[11.5px] leading-relaxed text-muted">
              Official helpdesk &amp; bulk order inquiries: <span className="font-medium text-ink">anshuar9065@gmail.com</span>
            </p>
            <div className="mt-3 flex flex-wrap items-center gap-3 border-t border-line pt-3 text-[12px]">
              <a
                href="https://wa.me/919317932859?text=Namaste%20Dear%20Hills%2C%20I%20have%20an%20inquiry."
                target="_blank"
                rel="noopener noreferrer"
                className="font-semibold text-[#15803D] underline underline-offset-2 hover:text-forest"
              >
                WhatsApp: +91 9317932859
              </a>
              <a href="tel:+919317932859" className="text-muted underline underline-offset-2 hover:text-forest">
                Call
              </a>
            </div>
          </div>
          <div id="legal" className="rounded-2xl sm:rounded-none border border-slate-200 sm:border-line bg-white sm:bg-surface p-5 shadow-2xs sm:shadow-none">
            <p className="eyebrow">Dispatch address &amp; legal info</p>
            <dl className="mt-3 space-y-2.5 text-[12.5px] leading-relaxed text-muted">
              <div>
                <dt className="font-semibold text-ink">Platform</dt>
                <dd>Dear Hills (dearhills.in)</dd>
              </div>
              <div>
                <dt className="font-semibold text-ink">Seller Shipping &amp; Dispatch Location</dt>
                <dd>Jaisinghpur, District Kangra, Himachal Pradesh 176095, India</dd>
              </div>
              <div>
                <dt className="font-semibold text-ink">Phone &amp; WhatsApp Support</dt>
                <dd>
                  <a
                    href="https://wa.me/919317932859?text=Namaste%20Dear%20Hills%2C%20I%20have%20a%20question."
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-forest underline underline-offset-2 hover:text-terra"
                  >
                    +91 9317932859
                  </a>
                </dd>
              </div>
              <div>
                <dt className="font-semibold text-ink">Grievance Officer (E-Commerce Rules, 2020)</dt>
                <dd>
                  Founder &amp; Grievance Desk, Dear Hills ·{' '}
                  <a href="mailto:anshuar9065@gmail.com" className="text-forest underline underline-offset-2 hover:text-terra">
                    anshuar9065@gmail.com
                  </a>
                  <span className="block text-[11px]">Acknowledgement within 48 hours · Resolution within 30 days.</span>
                </dd>
              </div>
              <div>
                <dt className="font-semibold text-ink">Jurisdiction &amp; Tax Invoices</dt>
                <dd>Governed by the laws of India (Kangra, Himachal Pradesh). GST-inclusive pricing is displayed before checkout, and applicable tax invoices are issued with orders.</dd>
              </div>
              <div>
                <dt className="font-semibold text-ink">Buyer Protection</dt>
                <dd>Razorpay-verified UPI, cards &amp; net-banking (zero card/UPI PIN storage), COD on eligible orders over ₹{Math.round((config?.cod?.minOrderPaise ?? 24900) / 100)}, and a 7-day return window for eligible unused items.</dd>
              </div>
            </dl>
            <div className="mt-4 flex flex-wrap gap-x-3 gap-y-1.5 border-t border-line pt-3 text-[11px]">
              <Link to="/policies/shipping" className="text-forest underline underline-offset-2 hover:text-terra">Shipping</Link>
              <Link to="/policies/returns" className="text-forest underline underline-offset-2 hover:text-terra">Returns</Link>
              <Link to="/policies/authenticity" className="text-forest underline underline-offset-2 hover:text-terra">Authenticity</Link>
              <Link to="/policies/privacy" className="text-forest underline underline-offset-2 hover:text-terra">Privacy</Link>
              <Link to="/policies/terms" className="text-forest underline underline-offset-2 hover:text-terra">Terms</Link>
            </div>
          </div>
          <div className="rounded-2xl sm:rounded-none border border-slate-200 sm:border-line bg-white sm:bg-surface p-5 shadow-2xs sm:shadow-none">
            <p className="eyebrow">Before you write</p>
            <ul className="mt-3 space-y-3 text-[12.5px] leading-relaxed text-muted">
              <li>Order delays: include the order number and the seller shipment reference.</li>
              <li>Returns: start the request from the order page so the item and seller are recorded.</li>
              <li>Seller applications: use the seller dashboard for status and document requests.</li>
              <li>Privacy: request access or deletion from account settings; retention obligations may delay erasure.</li>
            </ul>
          </div>
          <div className="rounded-2xl sm:rounded-none border border-emerald-200 sm:border-line bg-emerald-50/70 sm:bg-[#efe7d9] p-5 text-[12px] leading-relaxed text-emerald-950 sm:text-ink/70">
            <strong className="text-forest">Dedicated ticket queue.</strong> Every enquiry creates a trackable reference number
            reviewed directly by our marketplace support desk.
          </div>
        </aside>
      </div>
    </div>
  );
}

export function CreditsPage() {
  const { config } = useAuth();
  const content = useSiteContent();
  const credits = content.data?.content.credits;
  usePageMeta({
    title: 'Image Credits & Attribution | Dear Hills',
    description: 'Photography attribution and licences for images used on Dear Hills.',
    canonicalPath: '/credits',
    noindex: true,
    jsonLd: {
      '@context': 'https://schema.org',
      '@graph': [
        {
          '@type': 'WebPage',
          name: 'Image Credits & Attribution',
          url: 'https://www.dearhills.in/credits',
          description: 'Photography attribution and licences for images used on Dear Hills.',
        },
        {
          '@type': 'BreadcrumbList',
          itemListElement: [
            { '@type': 'ListItem', position: 1, name: 'Home', item: 'https://www.dearhills.in' },
            { '@type': 'ListItem', position: 2, name: 'Image credits', item: 'https://www.dearhills.in/credits' },
          ],
        },
      ],
    },
  });
  return (
    <div className="mx-auto max-w-5xl px-4 py-10 sm:px-6 lg:py-16">
      <Breadcrumbs items={[{ label: 'Home', to: '/' }, { label: 'Image credits' }]} />
      <PageHeader eyebrow="Attribution" title="Image credits" lede={credits?.intro ?? 'Loading attribution…'} />
      <div className="mt-8 divide-y divide-line border-y border-line">
        {(credits?.items ?? []).map((item) => (
          <div key={`${item.title}-${item.sourceUrl}`} className="grid gap-2 py-4 sm:grid-cols-[1fr_1fr]">
            <div>
              <p className="font-serif text-lg text-forest">{item.title}</p>
              <p className="text-xs text-muted">{item.author}</p>
            </div>
            <div className="text-[12px] leading-relaxed text-muted">
              <p>{item.license} · used for {item.usedFor}</p>
              <a href={item.sourceUrl} target="_blank" rel="noreferrer" className="mt-1 inline-block break-all text-forest underline underline-offset-2">
                Source page
              </a>
            </div>
          </div>
        ))}
        {credits && credits.items.length === 0 ? (
          <p className="py-6 text-sm text-muted">
            Attribution data is not loaded. Run the image fetch script and reseed the site content.
          </p>
        ) : null}
      </div>
      {config?.devMode ? (
        <div className="mt-8 border border-terra/25 bg-[#fff8f4] p-5 text-[12px] leading-relaxed text-[#7d3d28]">
          Photographs are development assets, not original product photography. Replace them with photographs of the actual
          products and makers before launch, and keep signed model or property releases where required.
        </div>
      ) : (
        <div className="mt-8 border border-line bg-surface p-5 text-[12px] leading-relaxed text-muted">
          Editorial landscape and heritage craft photographs listed above are credited under their respective open licences;
          live product photographs belong to their verified sellers or curated sourcing partners.
        </div>
      )}
    </div>
  );
}

export function PolicyPage() {
  const { key = '' } = useParams();
  const { config } = useAuth();
  const policy = useQuery({
    queryKey: ['policy', key],
    queryFn: () => api<{ policy: PolicyDocument }>(`/policies/${encodeURIComponent(key)}`),
    enabled: Boolean(key),
    retry: false,
  });

  const policyTitle = policy.data?.policy.title;
  const policySummary = cleanSeoText(policy.data?.policy.summary);
  const policyCanonical = `/policies/${encodeURIComponent(key)}`;
  const isPolicyNotFound = policy.error instanceof ApiError && policy.error.status === 404;

  usePageMeta({
    enabled: !policy.isLoading && (!policy.isError || isPolicyNotFound),
    title: policyTitle
      ? `${policyTitle} | Dear Hills`
      : isPolicyNotFound
        ? 'Policy not found · Dear Hills'
        : 'Policies · Dear Hills',
    description: policySummary || 'Shipping, returns, privacy and marketplace policy documents for Dear Hills.',
    canonicalPath: isPolicyNotFound ? '/policies' : policyCanonical,
    ogType: 'article',
    noindex: isPolicyNotFound,
    jsonLd: policyTitle
      ? {
          '@context': 'https://schema.org',
          '@graph': [
            {
              '@type': 'WebPage',
              name: policyTitle,
              url: `https://www.dearhills.in${policyCanonical}`,
              description: policySummary || 'Shipping, returns, privacy and marketplace policy documents for Dear Hills.',
            },
            {
              '@type': 'BreadcrumbList',
              itemListElement: [
                { '@type': 'ListItem', position: 1, name: 'Home', item: 'https://www.dearhills.in' },
                { '@type': 'ListItem', position: 2, name: policyTitle, item: `https://www.dearhills.in${policyCanonical}` },
              ],
            },
          ],
        }
      : undefined,
  });

  if (policy.isLoading) return <div className="mx-auto max-w-4xl min-h-[70vh] px-4 py-12 sm:py-16"><LoadingBlock rows={8} /></div>;
  if (policy.isError || !policy.data) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-20">
        <ErrorState title="That policy is not available" body="The document may have been renamed or is not published." onRetry={() => void policy.refetch()} />
        <div className="mt-6 text-center"><LinkButton to="/" variant="secondary">Back home</LinkButton></div>
      </div>
    );
  }

  const document = policy.data.policy;
  return (
    <div className="mx-auto max-w-4xl px-4 py-8 sm:px-6 lg:py-16">
      <Breadcrumbs items={[{ label: 'Home', to: '/' }, { label: document.title }]} />
      <PageHeader
        eyebrow="Policy"
        title={document.title}
        lede={document.summary}
        actions={
          config?.devMode || document.status === 'published' ? (
            <Badge tone={document.status === 'published' ? 'forest' : 'terra'}>
              {document.status === 'published' ? 'Published' : 'Draft — not legally reviewed'}
            </Badge>
          ) : undefined
        }
      />
      <p className="mt-3 text-[11px] font-medium text-muted">Last updated: {document.lastUpdated}</p>
      {document.status === 'draft' && config?.devMode ? (
        <div className="mt-6">
          <Alert tone="warning" title="Draft document">
            This policy is a draft prepared for a development build. It must be reviewed by a qualified Indian lawyer and
            completed with the legal entity's details before it is relied on.
          </Alert>
        </div>
      ) : null}
      {key === 'authenticity' ? (
        <div className="mt-6 rounded-2xl border border-[#D98263]/40 bg-gradient-to-r from-[#FFF7F2] via-[#FAF4EC] to-[#F3EDE2] p-5 shadow-2xs">
          <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-[#B95D3E]">
            Important Transparency Notice
          </p>
          <p className="mt-1.5 text-sm leading-relaxed text-[#172321]">
            Not all products sold on DEAR HILLS are original in-house creations. Our store curates both{' '}
            <strong className="font-semibold">direct Himalayan harvests/maker goods</strong> and{' '}
            <strong className="font-semibold">affiliated partner-sourced products</strong> (clearly disclosed in each listing&apos;s description, material specification, and sourcing note).
          </p>
        </div>
      ) : null}
      {key === 'privacy' ? (
        <div className="mt-6 rounded-2xl border border-[#173630]/20 bg-gradient-to-r from-[#EFF6F3] via-[#F6F9F7] to-[#FAF7F2] p-5 shadow-2xs">
          <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-[#173630]">
            Current Data Protection &amp; Retention Summary
          </p>
          <p className="mt-1.5 text-sm leading-relaxed text-[#172321]">
            Updated through <strong className="font-semibold">{document.lastUpdated}</strong>. We never sell personal data or store raw card/UPI credentials, and you can manage or request account deletion anytime via{' '}
            <Link to="/account" className="font-semibold text-[#0F766E] underline underline-offset-2 hover:text-[#172321]">
              Account Settings
            </Link>{' '}
            or our{' '}
            <Link to="/contact" className="font-semibold text-[#0F766E] underline underline-offset-2 hover:text-[#172321]">
              Contact Support desk
            </Link>.
          </p>
        </div>
      ) : null}
      <article className="mt-8 space-y-5">
        {document.sections.map((section) => {
          const lines = section.body.split('\n').map((line) => line.trim()).filter(Boolean);
          const blocks: Array<{ type: 'p'; text: string } | { type: 'ul'; items: string[] }> = [];
          for (const line of lines) {
            if (line.startsWith('- ')) {
              const prev = blocks[blocks.length - 1];
              if (prev && prev.type === 'ul') prev.items.push(line.slice(2).trim());
              else blocks.push({ type: 'ul', items: [line.slice(2).trim()] });
            } else {
              blocks.push({ type: 'p', text: line });
            }
          }
          return (
            <section
              key={section.heading}
              className="rounded-2xl border border-[#E4DACE]/90 bg-white/95 p-5 sm:p-6 shadow-[0_2px_10px_rgba(23,35,33,0.03)]"
            >
              <h2 className="font-serif text-xl sm:text-2xl font-medium text-forest">{section.heading}</h2>
              <div className="mt-3 space-y-2.5 text-sm leading-[1.75] text-ink/85">
                {blocks.map((block, bIdx) =>
                  block.type === 'ul' ? (
                    <ul key={bIdx} className="space-y-2 pl-5 list-disc marker:text-[#C85A3B]">
                      {block.items.map((item) => (
                        <li key={item.slice(0, 48)}>{item}</li>
                      ))}
                    </ul>
                  ) : (
                    <p key={bIdx}>{block.text}</p>
                  ),
                )}
              </div>
            </section>
          );
        })}
      </article>
      <div className="mt-12 flex flex-wrap gap-4 border-t border-line pt-6 text-xs">
        <Link to="/policies/shipping" className="link-underline text-muted hover:text-forest">Shipping</Link>
        <Link to="/policies/returns" className="link-underline text-muted hover:text-forest">Returns</Link>
        <Link to="/policies/privacy" className="link-underline text-muted hover:text-forest">Privacy</Link>
        <Link to="/policies/authenticity" className="link-underline text-muted hover:text-forest">Authenticity &amp; sourcing</Link>
        <Link to="/policies/cookies" className="link-underline text-muted hover:text-forest">Cookies</Link>
        <Link to="/policies/terms" className="link-underline text-muted hover:text-forest">Terms</Link>
        <Link to="/policies/seller-terms" className="link-underline text-muted hover:text-forest">Seller terms</Link>
        <Link to="/contact" className="link-underline text-muted hover:text-forest">Contact</Link>
      </div>
    </div>
  );
}

export { BecomeAMakerPage as SellPage } from './BecomeAMakerPage';

export function NotFoundPage() {
  usePageMeta({ title: 'Page not found · Dear Hills', noindex: true });
  return (
    <div className="mx-auto flex min-h-[60vh] max-w-3xl flex-col items-center justify-center px-4 py-20 text-center">
      <p className="eyebrow">404</p>
      <h1 className="mt-3 text-5xl">This path does not exist</h1>
      <p className="mt-4 max-w-md text-sm leading-relaxed text-muted">
        The page may have moved, or the link may be incomplete. Nothing has been charged or changed by visiting this
        address.
      </p>
      <div className="mt-8 flex flex-wrap justify-center gap-3">
        <LinkButton to="/">Back home</LinkButton>
        <LinkButton to="/shop" variant="secondary">Browse the shop</LinkButton>
      </div>
    </div>
  );
}
