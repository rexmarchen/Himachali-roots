import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import type { ProductSummary } from '@shared/types';
import { formatINR } from '@shared/types';
import { withProductImageRevision } from '@shared/seo';
import { api, errorMessage } from '@/lib/api';
import { trackAddToCart } from '@/lib/analytics';
import { useAuth, useCartQuery } from '@/lib/session';
import { useToast } from '@/lib/toast';
import { useWishlist } from '@/lib/wishlist';
import { useInView } from '@/lib/useInView';

export function ProductCard({
  product,
  priority = false,
  showAddToCart = true,
}: {
  product: ProductSummary;
  priority?: boolean;
  showAddToCart?: boolean;
}) {
  const { config } = useAuth();
  const cartQuery = useCartQuery();
  const toast = useToast();
  const queryClient = useQueryClient();
  const wishlist = useWishlist();
  const [imageError, setImageError] = useState(false);

  const qtyInCart = cartQuery.data?.cart.lines.find((line) => line.productId === product.id)?.quantity ?? 0;
  const freeShippingThreshold = config?.shipping.freeThresholdPaise ?? 69900;
  const freeDeliveryEligible = freeShippingThreshold > 0 && product.pricePaise >= freeShippingThreshold;

  const isSaved = wishlist.isSaved(product.id);
  const soldOut = product.stock <= 0;
  const campaignOriginal =
    product.originalPricePaise && product.originalPricePaise > product.pricePaise ? product.originalPricePaise : null;
  const compareOriginal =
    product.compareAtPricePaise && product.compareAtPricePaise > product.pricePaise ? product.compareAtPricePaise : null;
  const strikePrice = campaignOriginal ?? compareOriginal;
  const discountPercent =
    campaignOriginal && product.discountPercent
      ? product.discountPercent
      : compareOriginal
        ? Math.round(((compareOriginal - product.pricePaise) / compareOriginal) * 100)
        : null;

  const addToCart = useMutation({
    mutationFn: () => api<{ cart: unknown }>('/cart/items', { method: 'POST', body: { productId: product.id, quantity: 1 } }),
    onSuccess: (data) => {
      queryClient.setQueryData(['cart'], data);
      trackAddCartSafe();
      toast.push(`${product.name} added to your bag.`);
    },
    onError: (err) => toast.push(errorMessage(err), 'error'),
  });

  function trackAddCartSafe() {
    trackAddToCart(product, 1);
  }

  return (
    <article className="group relative flex flex-col justify-between transition-all duration-300 ease-out hover:-translate-y-1 hover:shadow-[0_14px_30px_rgba(9,42,32,0.1)] hover:border-[#C76B46]/60 bg-[#FFF9F0] rounded-xl border border-[#EBD6B8] shadow-[0_2px_10px_rgba(9,42,32,0.04)] p-2.5 sm:p-3 h-full w-full min-w-0">
      <div>
        <div className="relative aspect-square sm:aspect-[4/5] w-full overflow-hidden rounded-lg bg-[#F8F0E5] border border-[#EBD6B8]/70">
          <Link to={`/shop/${product.slug}`} className="block h-full w-full" aria-label={`View ${product.name}`}>
            {product.imageUrl && !imageError ? (
              <img
                src={withProductImageRevision(product.imageUrl) ?? product.imageUrl}
                alt={product.imageAlt?.trim() || `${product.name} — Dear Hills`}
                width={400}
                height={500}
                loading={priority ? 'eager' : 'lazy'}
                fetchPriority={priority ? 'high' : 'auto'}
                decoding={priority ? 'sync' : 'async'}
                onError={() => setImageError(true)}
                className="h-full w-full object-cover transition-transform duration-500 ease-out group-hover:scale-[1.045]"
              />
            ) : (
              <div className="flex h-full flex-col items-center justify-center p-2.5 text-center text-xs text-muted bg-[#F8F0E5]">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" className="h-5 w-5 text-muted/70 mb-1" aria-hidden>
                  <rect width="18" height="18" x="3" y="3" rx="2" strokeWidth="1.5" />
                  <circle cx="8.5" cy="8.5" r="1.5" strokeWidth="1.5" />
                  <path d="M21 15l-5-5L5 21" strokeWidth="1.5" />
                </svg>
                <span className="text-[10px]">No photo</span>
              </div>
            )}
          </Link>

          {/* Top-left cohesive status badges */}
          <div className="absolute left-2 top-2 flex flex-col items-start gap-1 pointer-events-none">
            {product.isSelectCurated ? (
              <span className="rounded-sm border border-[#EBD6B8]/40 bg-[#092A20]/90 px-2 py-0.5 text-[9px] font-semibold uppercase tracking-[0.12em] text-[#FFF9F0] shadow-xs">
                Dear Hills Select
              </span>
            ) : null}
            {discountPercent ? (
              <span className="rounded-sm bg-[#C76B46] px-2 py-0.5 text-[9.5px] sm:text-[10px] font-bold uppercase tracking-wider text-white shadow-xs">
                {discountPercent}% OFF
              </span>
            ) : null}
            {product.giTagged ? (
              <span className="rounded-sm bg-[#103C2F] px-2 py-0.5 text-[9px] font-bold uppercase tracking-wider text-[#FFF9F0] shadow-xs">
                ✓ GI Tagged
              </span>
            ) : null}
            {soldOut ? (
              <span className="rounded-sm border border-[#103C2F]/20 bg-[#F8F0E5]/95 px-2 py-0.5 text-[9.5px] font-semibold uppercase tracking-wider text-[#103C2F] shadow-xs">
                Sold out
              </span>
            ) : null}
          </div>

          {/* Wishlist heart button (44px accessible touch target) */}
          <button
            type="button"
            disabled={wishlist.isPending(product.id)}
            onClick={(e) => {
              e.preventDefault();
              e.stopPropagation();
              wishlist.toggle(product);
            }}
            aria-pressed={isSaved}
            aria-label={isSaved ? `Remove ${product.name} from wishlist` : `Save ${product.name} to wishlist`}
            className={`absolute right-2 top-2 flex h-11 w-11 sm:h-10 sm:w-10 items-center justify-center rounded-full border transition-all duration-200 hover:scale-105 active:scale-90 ${
              isSaved
                ? 'border-[#C76B46] bg-[#C76B46] text-white shadow-sm'
                : 'border-[#EBD6B8] bg-[#FFF9F0]/95 text-[#103C2F] hover:border-[#C76B46] hover:bg-white hover:text-[#C76B46] shadow-xs'
            }`}
          >
            <svg
              viewBox="0 0 24 24"
              fill={isSaved ? 'currentColor' : 'none'}
              stroke="currentColor"
              className={`h-[18px] w-[18px] transition-all duration-200 ${isSaved ? 'animate-heart-pop scale-105' : ''}`}
              aria-hidden
            >
              <path
                d="M12 20.8 4.4 13.6a4.8 4.8 0 0 1 6.8-6.8l.8.9.8-.9a4.8 4.8 0 0 1 6.8 6.8L12 20.8Z"
                strokeWidth="1.75"
                strokeLinejoin="round"
              />
            </svg>
          </button>
        </div>

        {/* Content */}
        <div className="mt-2.5 sm:mt-3 flex flex-col px-0.5">
          <div className="flex items-center justify-between gap-1.5 text-[9.5px] sm:text-[10.5px] uppercase tracking-[0.1em] text-muted">
            <span className="min-w-0 truncate font-bold text-[#103C2F]">{product.sellerName}</span>
            {product.originVerified && product.region ? (
              <span
                title="Verified origin"
                className="shrink-0 truncate max-w-[52%] rounded-sm border border-[#103C2F]/20 bg-[#E6F2EC] px-2 py-0.5 text-[9px] sm:text-[9.5px] font-semibold text-[#103C2F]"
              >
                ✓ {product.region}
              </span>
            ) : null}
          </div>

          <h3 className="mt-1.5 line-clamp-2 text-[13.5px] sm:font-serif sm:text-[17px] font-semibold sm:font-medium leading-snug text-[#112820] group-hover:text-[#C76B46] transition-colors min-h-[36px] sm:min-h-[44px]">
            <Link to={`/shop/${product.slug}`} className="hover:text-[#C76B46] transition-colors duration-150">
              {product.name}
            </Link>
          </h3>

          <div className="mt-1 flex items-center justify-between gap-1.5 text-[10.5px] sm:text-[11px] text-[#52635C]">
            <span className="min-w-0 truncate">
              {product.categoryName}
              {product.campaignName ? <span className="text-[#C76B46] font-semibold"> · {product.campaignName}</span> : null}
            </span>
            {product.ratingCount > 0 && product.ratingAverage ? (
              <span className="sm:hidden inline-flex items-center gap-0.5 rounded-sm bg-[#103C2F] px-1.5 py-0.5 text-[9.5px] font-bold text-[#FFF9F0] shrink-0 tabular-nums">
                {product.ratingAverage.toFixed(1)} ★ <span className="font-normal opacity-90">({product.ratingCount})</span>
              </span>
            ) : null}
          </div>
        </div>
      </div>

      <div className="mt-auto px-0.5">
        <div className="mt-2.5 flex flex-wrap items-baseline justify-between gap-x-2 gap-y-1 border-t border-[#EBD6B8] pt-2.5">
          <div className="flex min-w-0 flex-wrap items-baseline gap-x-1.5 gap-y-0.5">
            <span className="text-[15.5px] sm:text-[16px] font-extrabold sm:font-bold text-[#103C2F] tabular-nums">
              {formatINR(product.pricePaise)}
            </span>
            {strikePrice ? (
              <span className="text-[10.5px] sm:text-xs text-[#52635C] line-through tabular-nums">
                {formatINR(strikePrice)}
              </span>
            ) : null}
          </div>

          <div className="shrink-0">
            {product.ratingCount > 0 && product.ratingAverage ? (
              <div className="hidden sm:flex items-center gap-1 text-[11px] text-muted tabular-nums">
                <span className="text-[#C76B46]">★</span>
                <span className="font-semibold text-[#112820]">{product.ratingAverage.toFixed(1)}</span>
                <span className="text-muted/75">({product.ratingCount})</span>
              </div>
            ) : !soldOut && product.stock <= 3 ? (
              <span className="rounded-sm bg-[#FFF3E6] px-2 py-0.5 text-[9.5px] font-semibold text-[#9A5016]">Only {product.stock} left</span>
            ) : freeDeliveryEligible && !soldOut ? (
              <span className="rounded-sm bg-[#E6F2EC] px-2 py-0.5 text-[9.5px] font-semibold text-[#103C2F]">Free Delivery</span>
            ) : null}
          </div>
        </div>

        {!soldOut && (product.variantCount ?? 0) > 1 ? (
          <Link
            to={`/shop/${product.slug}`}
            className={`mt-2.5 inline-flex min-h-11 sm:min-h-10 w-full items-center justify-center gap-1.5 rounded-lg border border-[#103C2F] bg-[#103C2F] px-3 py-2 text-[11.5px] font-bold tracking-[0.06em] uppercase text-[#FFF9F0] shadow-xs transition-all hover:bg-[#092A20] active:scale-[0.98] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-terra ${showAddToCart ? '' : 'sm:hidden'}`}
            aria-label={`Choose options for ${product.name}`}
          >
            Choose Options
          </Link>
        ) : (
          <button
            type="button"
            onClick={() => addToCart.mutate()}
            disabled={soldOut || addToCart.isPending}
            className={`mt-2.5 inline-flex min-h-11 sm:min-h-10 w-full items-center justify-center gap-1.5 rounded-lg border px-3 py-2 text-[11.5px] font-bold tracking-[0.06em] uppercase transition-all active:scale-[0.98] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-terra disabled:cursor-not-allowed disabled:border-[#EBD6B8] disabled:bg-[#F8F0E5] disabled:text-[#7D8581] ${
              qtyInCart > 0
                ? 'border-[#103C2F] bg-[#19644A] text-white shadow-xs hover:bg-[#103C2F]'
                : 'border-[#103C2F] bg-[#103C2F] text-[#FFF9F0] shadow-xs hover:bg-[#092A20]'
            } ${showAddToCart ? '' : 'sm:hidden'}`}
            aria-label={
              soldOut
                ? `Out of stock: ${product.name}`
                : qtyInCart > 0
                  ? `In Bag (${qtyInCart}) · +1 ${product.name}`
                  : `Add to Cart: ${product.name}`
            }
          >
            {soldOut
              ? 'Out of stock'
              : addToCart.isPending
                ? 'Adding…'
                : qtyInCart > 0
                  ? `In Bag (${qtyInCart}) · +1`
                  : 'Add to Cart'}
          </button>
        )}
      </div>
    </article>
  );
}

function ProductGridItem({
  product,
  index,
  showAddToCart,
  prioritizeFirstRow,
}: {
  product: ProductSummary;
  index: number;
  showAddToCart: boolean;
  prioritizeFirstRow: boolean;
}) {
  const { ref, isInView } = useInView({ threshold: 0.05, rootMargin: '0px 0px -30px 0px' });

  return (
    <div
      ref={ref}
      className={`flex flex-col h-full transition-all duration-500 ease-out transform ${
        isInView ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-8'
      }`}
      style={{ transitionDelay: isInView ? `${(index % 4) * 75}ms` : '0ms' }}
    >
      <ProductCard product={product} priority={prioritizeFirstRow && index < 4} showAddToCart={showAddToCart} />
    </div>
  );
}

export function ProductGrid({
  products,
  showAddToCart = false,
  prioritizeFirstRow = false,
}: {
  products: ProductSummary[];
  showAddToCart?: boolean;
  prioritizeFirstRow?: boolean;
}) {
  return (
    <div className="grid grid-cols-2 gap-2 sm:gap-x-6 sm:gap-y-11 md:grid-cols-3 xl:grid-cols-4">
      {products.map((product, index) => (
        <ProductGridItem
          key={product.id}
          product={product}
          index={index}
          showAddToCart={showAddToCart}
          prioritizeFirstRow={prioritizeFirstRow}
        />
      ))}
    </div>
  );
}
