import { useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import type { CartLine, CartView, Paged, ProductSummary } from '@shared/types';
import { formatINR } from '@shared/types';
import { withProductImageRevision } from '@shared/seo';
import { api, errorMessage } from '@/lib/api';
import { trackRemoveFromCart, trackViewCart } from '@/lib/analytics';
import { useAuth, useCartQuery } from '@/lib/session';
import { useToast } from '@/lib/toast';
import { usePageMeta } from '@/lib/usePageMeta';
import { useKeyboardOpen } from '@/lib/useKeyboardOpen';
import { ProductCard } from '@/components/ProductCard';
import {
  CheckoutStepGlyph,
  HimalayanHorizonBackdrop,
  SummaryMountainPeaks,
  TrustPill,
} from '@/components/HimalayanAtmosphere';
import {
  Alert,
  EmptyState,
  ErrorState,
  LinkButton,
  LoadingBlock,
} from '@/components/ui';

const DEFAULT_COD_MIN_ORDER_PAISE = 24900;

interface AppliedCoupon {
  code: string;
  description: string | null;
  discountPaise: number;
  subtotalPaise: number;
}

export function CartPage() {
  const cartQuery = useCartQuery();
  const queryClient = useQueryClient();
  const toast = useToast();
  const { user, config } = useAuth();
  const keyboardOpen = useKeyboardOpen();

  const [couponInput, setCouponInput] = useState('');
  const [appliedCoupon, setAppliedCoupon] = useState<AppliedCoupon | null>(null);
  const [couponError, setCouponError] = useState<string | null>(null);
  const [couponChecking, setCouponChecking] = useState(false);
  const [promoDismissed, setPromoDismissed] = useState(false);

  const recomputeCart = (prev: CartView, nextLines: CartLine[]): CartView => {
    const subtotalPaise = nextLines.reduce((sum, l) => sum + l.lineTotalPaise, 0);
    const itemCount = nextLines.reduce((sum, l) => sum + l.quantity, 0);
    const allOwnDelivery =
      nextLines.length > 0 &&
      nextLines.every(
        (l) =>
          l.fulfilmentMethod === 'OWN_DELIVERY' &&
          typeof l.deliveryChargePaise === 'number' &&
          l.deliveryChargePaise >= 0,
      );
    const shippingEstimatePaise =
      nextLines.length === 0
        ? 0
        : allOwnDelivery
          ? nextLines.reduce((sum, l) => sum + (l.deliveryChargePaise ?? 0), 0)
          : subtotalPaise >= prev.freeShippingThresholdPaise
            ? 0
            : prev.shippingEstimatePaise;
    return {
      ...prev,
      lines: nextLines,
      itemCount,
      subtotalPaise,
      shippingEstimatePaise,
      hasUnavailable: nextLines.some((l) => l.status !== 'approved' || l.quantity > l.stock),
    };
  };

  const updateQuantity = useMutation({
    mutationFn: ({ productId, variantId, quantity }: { productId: string; variantId?: string | null; quantity: number }) =>
      api<{ cart: CartView }>('/cart/items/' + encodeURIComponent(productId), {
        method: 'PATCH',
        body: { quantity, ...(variantId ? { variantId } : {}) },
      }),
    onMutate: async ({ productId, variantId, quantity }) => {
      await queryClient.cancelQueries({ queryKey: ['cart'] });
      const previous = queryClient.getQueryData<{ cart: CartView }>(['cart']);
      if (previous?.cart) {
        const nextLines = previous.cart.lines.map((l) =>
          l.productId === productId && (l.variantId ?? '') === (variantId ?? '')
            ? { ...l, quantity, lineTotalPaise: l.unitPricePaise * quantity }
            : l,
        );
        queryClient.setQueryData(['cart'], { cart: recomputeCart(previous.cart, nextLines) });
      }
      return { previous };
    },
    onSuccess: (data) => {
      queryClient.setQueryData(['cart'], data);
    },
    onError: (error, _vars, context) => {
      if (context?.previous) queryClient.setQueryData(['cart'], context.previous);
      toast.push(errorMessage(error), 'error');
    },
  });

  const cart = cartQuery.data?.cart;
  const viewCartTrackedRef = useRef<string | null>(null);

  useEffect(() => {
    if (!cart || cart.lines.length === 0) {
      setAppliedCoupon(null);
      return;
    }
    const signature = cart.lines.map((l) => `${l.productId}:${l.quantity}`).join('|');
    if (viewCartTrackedRef.current === signature) return;
    viewCartTrackedRef.current = signature;
    trackViewCart(
      cart.lines.map((l) => ({
        productId: l.productId,
        sku: l.sku,
        name: l.name,
        pricePaise: l.unitPricePaise,
        quantity: l.quantity,
        variantLabel: l.variantLabel,
      })),
      cart.subtotalPaise,
    );
  }, [cart]);

  // Keep applied coupon synced with cart subtotal changes
  useEffect(() => {
    if (!appliedCoupon || !cart || cart.lines.length === 0) return;
    if (appliedCoupon.subtotalPaise === cart.subtotalPaise) return;
    const endpoint = user ? '/coupons/validate' : '/guest/coupons/validate';
    void api<AppliedCoupon>(endpoint, { method: 'POST', body: { code: appliedCoupon.code } })
      .then((res) => {
        setAppliedCoupon(res);
        setCouponError(null);
      })
      .catch(() => {
        setAppliedCoupon(null);
      });
  }, [cart?.subtotalPaise, cart?.lines.length, appliedCoupon, user]);

  const applyCouponCode = async (rawCode: string) => {
    const code = rawCode.trim().toUpperCase();
    if (code.length < 2) {
      setCouponError('Enter a coupon code.');
      return;
    }
    setCouponChecking(true);
    setCouponError(null);
    setCouponInput(code);
    try {
      const endpoint = user ? '/coupons/validate' : '/guest/coupons/validate';
      const result = await api<AppliedCoupon>(endpoint, { method: 'POST', body: { code } });
      setAppliedCoupon(result);
      setCouponInput(result.code);
      toast.push(`Coupon ${result.code} applied — you save ${formatINR(result.discountPaise)}.`);
    } catch (error) {
      setAppliedCoupon(null);
      setCouponError(errorMessage(error));
    } finally {
      setCouponChecking(false);
    }
  };

  const removeItem = useMutation({
    mutationFn: ({ productId, variantId }: { productId: string; variantId?: string | null; line?: CartLine }) =>
      api<{ cart: CartView }>(
        '/cart/items/' + encodeURIComponent(productId) + (variantId ? `?variantId=${encodeURIComponent(variantId)}` : ''),
        { method: 'DELETE' },
      ),
    onMutate: async ({ productId, variantId }) => {
      await queryClient.cancelQueries({ queryKey: ['cart'] });
      const previous = queryClient.getQueryData<{ cart: CartView }>(['cart']);
      if (previous?.cart) {
        const nextLines = previous.cart.lines.filter(
          (l) => !(l.productId === productId && (l.variantId ?? '') === (variantId ?? '')),
        );
        queryClient.setQueryData(['cart'], { cart: recomputeCart(previous.cart, nextLines) });
      }
      return { previous };
    },
    onSuccess: (data, variables) => {
      queryClient.setQueryData(['cart'], data);
      if (variables.line) {
        trackRemoveFromCart(
          {
            id: variables.line.productId,
            productId: variables.line.productId,
            sku: variables.line.sku,
            slug: variables.line.slug,
            name: variables.line.name,
            pricePaise: variables.line.unitPricePaise,
          },
          variables.line.quantity,
          variables.line.variantLabel,
        );
      }
      toast.push('Item removed from your bag.');
    },
    onError: (error, _vars, context) => {
      if (context?.previous) queryClient.setQueryData(['cart'], context.previous);
      toast.push(errorMessage(error), 'error');
    },
  });

  const suggestedQuery = useQuery({
    queryKey: ['cart-suggested-products'],
    queryFn: () => api<Paged<ProductSummary>>('/products?inStock=true&sort=popular&pageSize=12'),
    staleTime: 60_000,
  });

  const suggestedProducts = useMemo(() => {
    const items = suggestedQuery.data?.items ?? [];
    const inBagIds = new Set((cart?.lines ?? []).map((l) => l.productId));
    return items.filter((p) => !inBagIds.has(p.id) && p.stock > 0).slice(0, 4);
  }, [suggestedQuery.data?.items, cart?.lines]);

  const hasCustomOwnDeliveryOnly = Boolean(
    cart &&
      cart.lines.length > 0 &&
      cart.lines.every(
        (l) =>
          l.fulfilmentMethod === 'OWN_DELIVERY' &&
          typeof l.deliveryChargePaise === 'number' &&
          l.deliveryChargePaise > 0,
      ),
  );

  const discountPaise = appliedCoupon && cart ? Math.min(appliedCoupon.discountPaise, cart.subtotalPaise) : 0;
  const discountedSubtotalPaise = cart ? Math.max(0, cart.subtotalPaise - discountPaise) : 0;
  const effectiveShippingPaise = cart
    ? hasCustomOwnDeliveryOnly
      ? cart.shippingEstimatePaise
      : cart.freeShippingThresholdPaise > 0 && discountedSubtotalPaise >= cart.freeShippingThresholdPaise
        ? 0
        : cart.shippingEstimatePaise === 0 && cart.subtotalPaise >= cart.freeShippingThresholdPaise
          ? config?.shipping.flatRatePaise ?? 2900
          : cart.shippingEstimatePaise
    : 0;
  const estimatedTotalPaise = discountedSubtotalPaise + effectiveShippingPaise;

  const remainingForFreeShipping =
    cart && !hasCustomOwnDeliveryOnly ? Math.max(0, cart.freeShippingThresholdPaise - discountedSubtotalPaise) : 0;
  const progress =
    cart && !hasCustomOwnDeliveryOnly && cart.freeShippingThresholdPaise > 0
      ? Math.min(100, Math.round((discountedSubtotalPaise / cart.freeShippingThresholdPaise) * 100))
      : 0;
  const hasLines = Boolean(cart && cart.lines.length > 0);
  const codMinOrderPaise = config?.cod?.minOrderPaise ?? DEFAULT_COD_MIN_ORDER_PAISE;
  const codStrictOverMin = config?.cod?.strictOverMin ?? true;
  const codFeePaise = config?.cod?.feePaise ?? 900;
  const codMinInr = Math.round(codMinOrderPaise / 100);
  const codFeeInr = Math.round(codFeePaise / 100);
  const codUnlocked = Boolean(
    cart && (codStrictOverMin ? discountedSubtotalPaise > codMinOrderPaise : discountedSubtotalPaise >= codMinOrderPaise),
  );
  const remainingForCod = cart
    ? Math.max(0, codMinOrderPaise + (codStrictOverMin ? 100 : 0) - discountedSubtotalPaise)
    : 0;
  const remainingForWelcome = cart ? Math.max(0, 29900 - cart.subtotalPaise) : 0;
  const remainingForValentine = cart ? Math.max(0, 59900 - cart.subtotalPaise) : 0;
  const totalSavingsPaise = cart
    ? cart.lines.reduce(
        (sum, line) =>
          line.originalUnitPricePaise && line.originalUnitPricePaise > line.unitPricePaise
            ? sum + (line.originalUnitPricePaise - line.unitPricePaise) * line.quantity
            : sum,
        0,
      ) + discountPaise
    : 0;

  const checkoutHref = appliedCoupon ? `/checkout?coupon=${encodeURIComponent(appliedCoupon.code)}` : '/checkout';

  usePageMeta({
    title: 'Your Shopping Bag · Dear Hills',
    description: 'Review the authentic Himalayan and handmade products in your Dear Hills bag before checkout.',
    canonicalPath: '/cart',
    noindex: true,
  });

  return (
    <div className="bg-[#FBF5EC]">
      {/* Main Shopping Bag canvas with misty Himalayan pines rising behind the bottom corners */}
      <div className="relative overflow-x-clip bg-[#FBF5EC]">
        <HimalayanHorizonBackdrop className="absolute inset-x-0 bottom-0 z-0 h-[220px] sm:h-[290px] lg:h-[340px]" />

        <div className={`relative z-10 mx-auto max-w-[1220px] px-4 pt-6 sm:px-6 lg:px-8 lg:pt-8 ${hasLines ? 'pb-28 sm:pb-36 lg:pb-36' : 'pb-36'}`}>
        {/* Centered 3-step icon progress indicator matching mockup */}
        <nav aria-label="Checkout steps" className="mx-auto max-w-[780px] py-1 sm:py-2">
          <ol className="flex items-center justify-between gap-2 sm:gap-4">
            <li className="flex min-w-0 items-center gap-2 sm:gap-2.5">
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#132E26] text-[#FFFDF9] shadow-[0_6px_14px_-6px_rgba(19,46,38,0.55)]">
                <CheckoutStepGlyph icon="bag" className="h-[17px] w-[17px]" />
              </span>
              <span className="whitespace-nowrap text-[12px] font-bold text-[#132E26] sm:text-[13px]">
                <span className="hidden sm:inline">1. </span>Shopping Bag
              </span>
            </li>

            <li aria-hidden="true" className="h-px min-w-4 flex-1 bg-[#CFC7BA]" />

            <li className="flex min-w-0 items-center gap-2 sm:gap-2.5">
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-[#D9D0C1] bg-[#F3ECE1] text-[#4C5751]">
                <CheckoutStepGlyph icon="pin" className="h-[17px] w-[17px]" />
              </span>
              <span className="truncate whitespace-nowrap text-[12px] font-medium text-[#55615B] sm:text-[13px]">
                <span className="hidden sm:inline">2. </span>
                <span className="sm:hidden">Delivery</span>
                <span className="hidden sm:inline">Address &amp; Delivery</span>
              </span>
            </li>

            <li aria-hidden="true" className="h-px min-w-4 flex-1 bg-[#CFC7BA]" />

            <li className="flex min-w-0 items-center gap-2 sm:gap-2.5">
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-[#D9D0C1] bg-[#F3ECE1] text-[#4C5751]">
                <CheckoutStepGlyph icon="card" className="h-[17px] w-[17px]" />
              </span>
              <span className="whitespace-nowrap text-[12px] font-medium text-[#55615B] sm:text-[13px]">
                <span className="hidden sm:inline">3. </span>Payment
              </span>
            </li>
          </ol>
        </nav>

        {cartQuery.isLoading ? (
          <div className="mt-10"><LoadingBlock rows={3} /></div>
        ) : cartQuery.isError ? (
          <div className="mt-10"><ErrorState onRetry={() => void cartQuery.refetch()} /></div>
        ) : !cart || cart.lines.length === 0 ? (
          <div className="mt-10 rounded-2xl border border-[#E5DDD0] bg-[#FFFDF9]/95 p-8 shadow-[0_14px_34px_-22px_rgba(19,46,38,0.2)]">
            <EmptyState
              eyebrow="Nothing here yet"
              title="Your shopping bag is empty"
              body="Explore handmade crochet bouquets, artisan bags, Kullu shawls, and mountain pantry staples. Your bag is saved automatically in this browser."
              action={
                <LinkButton to="/shop" className="!rounded-xl !bg-[#132E26] !text-[#FFFDF9] hover:!bg-[#0B1F19]">
                  Browse the catalogue
                </LinkButton>
              }
            />
          </div>
        ) : (
          <div className="mt-7 grid gap-7 lg:mt-9 lg:grid-cols-[minmax(0,1fr)_375px] lg:items-start lg:gap-10">
            {/* Left Column: Heading + Item Cards + Trust Row */}
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-3">
                <h1 className="font-serif text-[34px] font-medium leading-[1.08] tracking-[-0.02em] text-[#132E26] sm:text-[44px]">
                  Your Shopping Bag
                </h1>
                <span className="inline-flex items-center rounded-full border border-[#DFD5C5] bg-[#EFE6D8] px-3 py-1 text-[12px] font-semibold text-[#132E26] tabular-nums">
                  {cart.itemCount} {cart.itemCount === 1 ? 'item' : 'items'}
                </span>
              </div>
              <p className="mt-2.5 flex items-center gap-2 text-[13px] text-[#4C5651]">
                <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.65" className="h-4 w-4 shrink-0 text-[#4C5651]" aria-hidden="true">
                  <rect x="4" y="8.8" width="12" height="8.2" rx="1.6" />
                  <path d="M6.8 8.8V6.3a3.2 3.2 0 0 1 6.4 0v2.5" strokeLinecap="round" />
                </svg>
                <span>Stock is reserved for 30 minutes once you place your order.</span>
              </p>

              {cart.hasUnavailable ? (
                <div className="mt-4">
                  <Alert tone="warning" title="One item needs attention">
                    An item in your bag is no longer available in the requested quantity. Update or remove it before checkout.
                  </Alert>
                </div>
              ) : null}

              <ul className="mt-5 space-y-4">
                {cart.lines.map((line) => (
                  <li
                    key={`${line.productId}::${line.variantId ?? ''}`}
                    className="rounded-2xl border border-[#E5DDD0] bg-[#FFFDF9] p-4 shadow-[0_12px_32px_-20px_rgba(19,46,38,0.22)] transition-all hover:border-[#D5C9B6] sm:p-6"
                  >
                    <div className="flex gap-4 sm:gap-6">
                      <Link
                        to={`/shop/${line.slug}`}
                        className="h-24 w-24 shrink-0 overflow-hidden rounded-xl border border-[#ECE4D7] bg-[#F5EFE6] sm:h-[124px] sm:w-[124px]"
                      >
                        {line.imageUrl ? (
                          <img
                            src={withProductImageRevision(line.imageUrl) ?? line.imageUrl}
                            alt={line.imageAlt ?? line.name}
                            className="h-full w-full object-cover transition-transform duration-300 hover:scale-105"
                          />
                        ) : null}
                      </Link>

                      <div className="flex min-w-0 flex-1 flex-col justify-between gap-4 sm:flex-row sm:gap-6">
                        <div className="min-w-0">
                          <div className="flex flex-wrap items-center gap-2">
                            <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-[#C96B45]">
                              {line.sellerName}
                            </p>
                            {line.fulfilmentMethod === 'OWN_DELIVERY' && typeof line.deliveryChargePaise === 'number' ? (
                              <span className="rounded-full border border-[#E5DDD0] bg-[#F5EFE6] px-2 py-0.5 text-[10px] font-medium text-[#132E26]">
                                {line.deliveryChargePaise === 0
                                  ? 'Free Own Delivery'
                                  : `${formatINR(line.deliveryChargePaise)} Own Delivery`}
                              </span>
                            ) : null}
                          </div>

                          <h2 className="mt-1 font-serif text-[20px] font-medium leading-[1.24] text-[#132E26] sm:text-[23px]">
                            <Link to={`/shop/${line.slug}`} className="transition-colors hover:text-[#C96B45]">
                              {line.name}
                            </Link>
                          </h2>

                          {line.variantLabel ? (
                            <p className="mt-1.5 inline-flex items-center rounded-md border border-[#E5DDD0] bg-[#F6F0E6] px-2 py-0.5 text-[11px] font-medium text-[#132E26]">
                              Option: {line.variantLabel}
                            </p>
                          ) : null}

                          <p className="mt-2 text-[14.5px] text-[#3E4943] tabular-nums">
                            <span className="font-semibold text-[#132E26]">{formatINR(line.unitPricePaise)}</span>{' '}
                            <span className="text-[#5C6660]">each</span>
                            {line.originalUnitPricePaise ? (
                              <span className="ml-2 text-[12.5px] text-[#7B847E] line-through">
                                {formatINR(line.originalUnitPricePaise)}
                              </span>
                            ) : null}
                            {line.stock <= 3 ? (
                              <span className="ml-2 text-[12px] font-semibold text-[#C96B45]">· Only {line.stock} left</span>
                            ) : null}
                          </p>

                          <div className="mt-3 flex flex-wrap items-center gap-2.5">
                            <span className="inline-flex items-center gap-1.5 rounded-full border border-[#E4DDD0] bg-[#EFEAE1] px-3 py-1 text-[11.5px] font-medium text-[#2A3B34]">
                              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" className="h-3.5 w-3.5 shrink-0" aria-hidden="true">
                                <path d="M1 4h14v12H1zM15 8h4l3 3.5V16h-7V8Z" strokeLinejoin="round" />
                                <circle cx="5.5" cy="17.5" r="2" />
                                <circle cx="17.5" cy="17.5" r="2" />
                              </svg>
                              Delivery in 5–7 days
                            </span>
                            {line.originalUnitPricePaise ? (
                              <span className="text-[11px] font-semibold text-[#C96B45]">Promo price</span>
                            ) : null}
                          </div>

                          {line.status !== 'approved' ? (
                            <p className="mt-2 text-[11.5px] font-medium text-[#C96B45]">This listing is no longer published.</p>
                          ) : line.quantity > line.stock ? (
                            <p className="mt-2 text-[11.5px] font-medium text-[#C96B45]">
                              Only {line.stock} available. Reduce quantity to continue.
                            </p>
                          ) : null}

                          <button
                            type="button"
                            onClick={() => removeItem.mutate({ productId: line.productId, variantId: line.variantId, line })}
                            disabled={
                              removeItem.isPending &&
                              removeItem.variables?.productId === line.productId &&
                              (removeItem.variables?.variantId ?? '') === (line.variantId ?? '')
                            }
                            className="mt-3 inline-flex min-h-8 items-center gap-1.5 text-[12px] font-medium text-[#5C6660] transition-colors hover:text-[#9B3D2D] disabled:opacity-50"
                          >
                            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.65" className="h-3.5 w-3.5" aria-hidden="true">
                              <path d="M4 7h16M9 7V4.5A1.5 1.5 0 0 1 10.5 3h3A1.5 1.5 0 0 1 15 4.5V7m-9 0 1 13h10l1-13M10 11v5M14 11v5" strokeLinecap="round" strokeLinejoin="round" />
                            </svg>
                            Remove
                          </button>
                        </div>

                        <div className="flex shrink-0 items-center justify-between gap-4 sm:flex-col sm:items-end sm:justify-between">
                          <div className="inline-flex h-11 items-center rounded-xl border border-[#DDD4C5] bg-[#FFFDF9] shadow-[0_2px_6px_rgba(19,46,38,0.04)]">
                            <button
                              type="button"
                              onClick={() =>
                                updateQuantity.mutate({
                                  productId: line.productId,
                                  variantId: line.variantId,
                                  quantity: Math.max(1, line.quantity - 1),
                                })
                              }
                              className="h-full min-w-10 px-2.5 text-base font-medium text-[#4A5650] transition-colors hover:text-[#132E26] disabled:opacity-35"
                              disabled={updateQuantity.isPending || line.quantity <= 1}
                              aria-label={`Decrease quantity of ${line.name}`}
                            >
                              −
                            </button>
                            <span className="w-8 text-center text-[13.5px] font-bold text-[#132E26] tabular-nums">
                              {line.quantity}
                            </span>
                            <button
                              type="button"
                              onClick={() =>
                                updateQuantity.mutate({
                                  productId: line.productId,
                                  variantId: line.variantId,
                                  quantity: Math.min(line.maxQuantity, line.quantity + 1),
                                })
                              }
                              className="h-full min-w-10 px-2.5 text-base font-medium text-[#4A5650] transition-colors hover:text-[#132E26] disabled:opacity-35"
                              disabled={updateQuantity.isPending || line.quantity >= line.maxQuantity}
                              aria-label={`Increase quantity of ${line.name}`}
                            >
                              +
                            </button>
                          </div>

                          <p className="text-[20px] font-bold text-[#132E26] tabular-nums">
                            {formatINR(line.lineTotalPaise)}
                          </p>
                        </div>
                      </div>
                    </div>
                  </li>
                ))}
              </ul>

              <div className="mt-6 flex flex-wrap items-center justify-between gap-3">
                <Link
                  to="/shop"
                  className="inline-flex items-center gap-1.5 text-[13.5px] font-semibold text-[#132E26] underline decoration-[#132E26]/45 underline-offset-4 transition-colors hover:text-[#C96B45] hover:decoration-[#C96B45]"
                >
                  ← Continue Shopping
                </Link>
                {totalSavingsPaise > 0 ? (
                  <span className="inline-flex items-center rounded-full border border-[#C4D9CA] bg-[#E7F0E9] px-3 py-1 text-[12px] font-semibold text-[#184234]">
                    Saving {formatINR(totalSavingsPaise)} on this bag
                  </span>
                ) : null}
              </div>

              {/* Trust Strip matching mockup */}
              <div className="mt-10 grid gap-5 border-t border-[#E5DDD0]/80 pt-7 sm:grid-cols-3 sm:gap-6">
                <TrustPill
                  icon={
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" className="h-[19px] w-[19px]" aria-hidden="true">
                      <path d="M12 3 4.5 6.2v5.4c0 4.6 3.2 8.7 7.5 9.9 4.3-1.2 7.5-5.3 7.5-9.9V6.2L12 3Z" strokeLinejoin="round" />
                      <path d="m8.8 12 2.2 2.2 4.3-4.4" strokeLinecap="round" strokeLinejoin="round" />
                    </svg>
                  }
                  title="Secure Payments"
                  subtitle="Razorpay verified & safe"
                />
                <TrustPill
                  icon={
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" className="h-[19px] w-[19px]" aria-hidden="true">
                      <path d="M1 4h14v12H1zM15 8h4l3 3.5V16h-7V8Z" strokeLinejoin="round" />
                      <circle cx="5.5" cy="17.5" r="2" />
                      <circle cx="17.5" cy="17.5" r="2" />
                    </svg>
                  }
                  title="Reliable Delivery"
                  subtitle="Across India · 7-day returns"
                />
                <TrustPill
                  icon={
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" className="h-[19px] w-[19px]" aria-hidden="true">
                      <path d="M4 13a8 8 0 0 1 16 0v4a2 2 0 0 1-2 2h-2v-6h4M4 13v4a2 2 0 0 0 2 2h2v-6H4" strokeLinejoin="round" />
                      <path d="M12 21h4" strokeLinecap="round" />
                    </svg>
                  }
                  title="Dedicated Support"
                  subtitle="WhatsApp +91 9317932859"
                />
              </div>
            </div>

            {/* Right Column: Order Summary Card with mountain peak sketch & working coupon */}
            <aside className="lg:sticky lg:top-28">
              <div className="relative overflow-hidden rounded-2xl border border-[#E5DDD0] bg-[#FFFDF9] p-6 shadow-[0_18px_42px_-24px_rgba(19,46,38,0.26)]">
                {/* Delicate snow peaks nestled in the top-right corner */}
                <SummaryMountainPeaks className="absolute right-0 top-0 h-[92px] w-[224px] opacity-95" />

                <h2 className="relative font-serif text-[30px] font-medium leading-none tracking-[-0.015em] text-[#132E26]">
                  Order Summary
                </h2>

                <dl className="relative mt-6 space-y-3 text-[14px]">
                  <div className="flex justify-between gap-4">
                    <dt className="text-[#4C5651]">
                      Subtotal ({cart.itemCount} {cart.itemCount === 1 ? 'item' : 'items'})
                    </dt>
                    <dd className="font-semibold text-[#132E26] tabular-nums">{formatINR(cart.subtotalPaise)}</dd>
                  </div>

                  {appliedCoupon && discountPaise > 0 ? (
                    <div className="flex items-center justify-between gap-4 text-[#1D573F]">
                      <dt className="flex items-center gap-2 font-medium">
                        <span>Coupon ({appliedCoupon.code})</span>
                        <button
                          type="button"
                          onClick={() => {
                            setAppliedCoupon(null);
                            setCouponInput('');
                            setCouponError(null);
                          }}
                          className="text-[11px] font-normal text-[#5C6660] underline underline-offset-2 hover:text-[#9B3D2D]"
                        >
                          Remove
                        </button>
                      </dt>
                      <dd className="font-semibold tabular-nums">−{formatINR(discountPaise)}</dd>
                    </div>
                  ) : null}

                  <div className="flex justify-between gap-4">
                    <dt className="text-[#4C5651]">Shipping Charges</dt>
                    <dd className="font-semibold text-[#132E26] tabular-nums">
                      {effectiveShippingPaise === 0 ? 'Free' : formatINR(effectiveShippingPaise)}
                    </dd>
                  </div>

                  <div className="flex items-baseline justify-between gap-4 border-t border-[#E5DDD0] pt-4">
                    <dt className="font-serif text-[22px] font-medium text-[#132E26]">Estimated Total</dt>
                    <dd className="text-[24px] font-bold text-[#132E26] tabular-nums">
                      {formatINR(estimatedTotalPaise)}
                    </dd>
                  </div>
                </dl>

                {/* Real working Coupon Box matching mockup */}
                <form
                  onSubmit={(event) => {
                    event.preventDefault();
                    void applyCouponCode(couponInput);
                  }}
                  className="mt-5 rounded-xl border border-[#E5DDD0] bg-[#F7F1E8] p-3.5"
                >
                  <label
                    htmlFor="cart-coupon-input"
                    className="flex items-center gap-2 text-[12.5px] font-semibold text-[#132E26]"
                  >
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" className="h-4 w-4 text-[#132E26]" aria-hidden="true">
                      <rect x="3" y="8" width="18" height="4" rx="1" />
                      <path d="M5 12v8h14v-8M12 8v12M12 8H8.5a2 2 0 1 1 0-4C11 4 12 8 12 8Zm0 0h3.5a2 2 0 1 0 0-4C13 4 12 8 12 8Z" strokeLinejoin="round" />
                    </svg>
                    Have a Coupon?
                  </label>
                  <div className="mt-2.5 flex gap-2">
                    <input
                      id="cart-coupon-input"
                      name="couponCode"
                      type="text"
                      value={couponInput}
                      onChange={(event) => {
                        setCouponInput(event.target.value.toUpperCase().replace(/\s/g, ''));
                        if (couponError) setCouponError(null);
                      }}
                      placeholder="Enter coupon code"
                      maxLength={40}
                      autoComplete="off"
                      className="h-10 min-w-0 flex-1 rounded-lg border border-[#DDD3C3] bg-[#FFFDF9] px-3 text-[12.5px] font-medium text-[#132E26] placeholder:text-[#868F89] focus:border-[#132E26] focus:outline-none focus:ring-1 focus:ring-[#132E26]"
                    />
                    <button
                      type="submit"
                      disabled={couponChecking || couponInput.trim().length < 2}
                      className="h-10 shrink-0 rounded-lg bg-[#132E26] px-4 text-[12.5px] font-semibold text-[#FFFDF9] transition-colors hover:bg-[#0B1F19] disabled:cursor-not-allowed disabled:opacity-50"
                    >
                      {couponChecking ? '…' : 'Apply'}
                    </button>
                  </div>
                  {couponError ? (
                    <p className="mt-1.5 text-[11px] font-medium text-[#9B3D2D]" role="alert">
                      {couponError}
                    </p>
                  ) : null}
                </form>

                {/* Soft sage promo banner matching mockup */}
                {!promoDismissed ? (
                  <div className="mt-3 flex items-center justify-between gap-2 rounded-xl border border-[#C4D9CA] bg-[#E7F0E9] px-3 py-2.5 text-[12px] text-[#173E31]">
                    <div className="flex min-w-0 items-center gap-2">
                      <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[#132E26] text-[#FFFDF9]">
                        <CheckoutStepGlyph icon="check" className="h-3 w-3" />
                      </span>
                      <div className="min-w-0 leading-snug">
                        {remainingForValentine === 0 && appliedCoupon?.code !== 'VALENTINE15' ? (
                          <button
                            type="button"
                            onClick={() => void applyCouponCode('VALENTINE15')}
                            className="text-left font-medium hover:underline"
                          >
                            Tap to apply <strong>VALENTINE15</strong> for 15% OFF (₹599+)!
                          </button>
                        ) : remainingForWelcome === 0 && !appliedCoupon ? (
                          <button
                            type="button"
                            onClick={() => void applyCouponCode('WELCOME10')}
                            className="text-left font-medium hover:underline"
                          >
                            Enjoy <strong>10% OFF</strong> above ₹299! Tap to apply <strong>WELCOME10</strong>.
                          </button>
                        ) : appliedCoupon ? (
                          <span className="font-medium">
                            <strong>{appliedCoupon.code}</strong> applied — saving {formatINR(discountPaise)}!
                          </span>
                        ) : (
                          <span>
                            Add <strong>{formatINR(remainingForWelcome)}</strong> for <strong>10% OFF</strong> above ₹299 (WELCOME10).
                          </span>
                        )}
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => setPromoDismissed(true)}
                      aria-label="Dismiss promo message"
                      className="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-[#4C6459] transition-colors hover:bg-[#D5E5D9] hover:text-[#132E26]"
                    >
                      ×
                    </button>
                  </div>
                ) : null}

                {/* Free shipping progress & live COD indicator */}
                <div className="mt-3 space-y-2">
                  {hasCustomOwnDeliveryOnly ? (
                    <p className="rounded-lg border border-[#E5DDD0] bg-[#F7F1E8] px-3 py-1.5 text-[11px] font-medium text-[#132E26]">
                      Own Delivery: {formatINR(cart.shippingEstimatePaise)} flat pan-India fee
                    </p>
                  ) : remainingForFreeShipping > 0 ? (
                    <div className="rounded-lg border border-[#E5DDD0] bg-[#F7F1E8] px-3 py-2">
                      <div className="flex items-center justify-between text-[11px] font-medium text-[#132E26]">
                        <span>Add {formatINR(remainingForFreeShipping)} for free shipping</span>
                        <span className="tabular-nums">{progress}%</span>
                      </div>
                      <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-[#E3D9C9]">
                        <div className="h-full rounded-full bg-[#132E26] transition-all" style={{ width: `${progress}%` }} />
                      </div>
                    </div>
                  ) : (
                    <p className="rounded-lg border border-[#C4D9CA]/70 bg-[#EFF5F0] px-3 py-1.5 text-[11px] font-semibold text-[#184234]">
                      ✓ Complimentary shipping unlocked
                    </p>
                  )}

                  <p className="px-0.5 text-[11px] text-[#4C5651]">
                    {codUnlocked ? (
                      <span>
                        <strong className="text-[#184234]">✓ COD available</strong> (+₹{codFeeInr} fee on checkout)
                      </span>
                    ) : (
                      <span>
                        Add <strong>{formatINR(remainingForCod)}</strong> more to unlock Cash on Delivery (&gt; ₹{codMinInr})
                      </span>
                    )}
                  </p>
                </div>

                <LinkButton
                  to={checkoutHref}
                  size="lg"
                  className="mt-5 h-12 w-full !rounded-xl !border-[#132E26] !bg-[#132E26] !text-[14.5px] !font-semibold !text-[#FFFDF9] shadow-[0_10px_22px_-12px_rgba(19,46,38,0.65)] transition-all hover:!bg-[#0B1F19]"
                >
                  Proceed to Checkout →
                </LinkButton>

                <p className="mt-3 text-center text-[11px] leading-relaxed text-[#5C6660]">
                  No account needed · Guest checkout available ·{' '}
                  <a
                    href={`https://wa.me/919317932859?text=${encodeURIComponent(`Namaste Dear Hills, I need help with my bag (${cart.itemCount} item${cart.itemCount === 1 ? '' : 's'}, ${formatINR(cart.subtotalPaise)}).`)}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="font-semibold text-[#15803D] underline underline-offset-2"
                  >
                    WhatsApp
                  </a>
                </p>
              </div>
            </aside>
          </div>
        )}
        </div>
      </div>

      {/* Suggested items sit cleanly on warm ivory surface below the misty pines */}
      {suggestedProducts.length > 0 ? (
        <section
          className={`relative z-10 border-t border-[#E5DDD0] bg-[#FAF4EB] px-4 py-12 sm:px-6 lg:px-8 ${hasLines ? 'pb-28 lg:pb-14' : ''}`}
          aria-labelledby="suggested-items-heading"
        >
          <div className="mx-auto max-w-[1220px]">
            <div className="flex flex-wrap items-end justify-between gap-3">
              <div>
                <p className="text-[10.5px] font-bold uppercase tracking-[0.18em] text-[#C96B45]">
                  Complete Your Bag
                </p>
                <h2 id="suggested-items-heading" className="mt-1 font-serif text-[28px] font-medium text-[#132E26]">
                  Suggested items you may love
                </h2>
              </div>
              <Link
                to="/shop"
                className="text-xs font-semibold text-[#132E26] underline underline-offset-4 hover:text-[#C96B45]"
              >
                View full collection →
              </Link>
            </div>
            <div className="mt-6 grid grid-cols-2 gap-3.5 sm:gap-5 lg:grid-cols-4">
              {suggestedProducts.map((item) => (
                <ProductCard key={item.id} product={item} />
              ))}
            </div>
          </div>
        </section>
      ) : null}

      {/* Mobile sticky bottom checkout bar */}
      {hasLines && cart && !keyboardOpen ? (
        <div className="fixed inset-x-0 bottom-0 z-40 border-t border-[#E5DDD0] bg-[#FFFDF9]/95 px-4 pb-[max(0.75rem,env(safe-area-inset-bottom))] pt-3 shadow-[0_-6px_24px_rgba(19,46,38,0.14)] backdrop-blur-md lg:hidden">
          <div className="mx-auto flex max-w-lg items-center justify-between gap-3">
            <div className="min-w-0">
              <p className="text-[10px] font-bold uppercase tracking-[0.12em] text-[#132E26]">
                {effectiveShippingPaise === 0 ? 'Free Shipping · ' : ''}
                {cart.itemCount} item{cart.itemCount === 1 ? '' : 's'}
              </p>
              <p className="font-serif text-[21px] font-bold text-[#132E26] tabular-nums">
                {formatINR(estimatedTotalPaise)}
              </p>
            </div>
            <LinkButton
              to={checkoutHref}
              size="md"
              className="shrink-0 !rounded-xl !border-[#132E26] !bg-[#132E26] !font-semibold !text-[#FFFDF9] shadow-sm"
            >
              Checkout →
            </LinkButton>
          </div>
        </div>
      ) : null}
    </div>
  );
}
