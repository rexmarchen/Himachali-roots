import { useEffect, useMemo, useRef } from 'react';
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
  Alert,
  Breadcrumbs,
  EmptyState,
  ErrorState,
  LinkButton,
  LoadingBlock,
} from '@/components/ui';

const DEFAULT_COD_MIN_ORDER_PAISE = 24900;

export function CartPage() {
  const cartQuery = useCartQuery();
  const queryClient = useQueryClient();
  const toast = useToast();
  const { user, config } = useAuth();
  const keyboardOpen = useKeyboardOpen();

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
    if (!cart || cart.lines.length === 0) return;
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
  const remainingForFreeShipping =
    cart && !hasCustomOwnDeliveryOnly ? Math.max(0, cart.freeShippingThresholdPaise - cart.subtotalPaise) : 0;
  const progress =
    cart && !hasCustomOwnDeliveryOnly && cart.freeShippingThresholdPaise > 0
      ? Math.min(100, Math.round((cart.subtotalPaise / cart.freeShippingThresholdPaise) * 100))
      : 0;
  const hasLines = Boolean(cart && cart.lines.length > 0);
  const codMinOrderPaise = config?.cod?.minOrderPaise ?? DEFAULT_COD_MIN_ORDER_PAISE;
  const codStrictOverMin = config?.cod?.strictOverMin ?? true;
  const codFeePaise = config?.cod?.feePaise ?? 900;
  const codMinInr = Math.round(codMinOrderPaise / 100);
  const codFeeInr = Math.round(codFeePaise / 100);
  const codUnlocked = Boolean(
    cart && (codStrictOverMin ? cart.subtotalPaise > codMinOrderPaise : cart.subtotalPaise >= codMinOrderPaise),
  );
  const remainingForCod = cart
    ? Math.max(0, codMinOrderPaise + (codStrictOverMin ? 100 : 0) - cart.subtotalPaise)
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
      )
    : 0;

  usePageMeta({
    title: 'Your bag · Dear Hills',
    description: 'Review the authentic Himalayan and handmade products in your Dear Hills bag before checkout.',
    canonicalPath: '/cart',
    noindex: true,
  });

  return (
    <div className={`mx-auto max-w-7xl px-3.5 py-5 sm:px-6 lg:px-8 lg:py-10 ${hasLines ? 'pb-28 lg:pb-12' : ''}`}>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Breadcrumbs items={[{ label: 'Home', to: '/' }, { label: 'Shopping Bag' }]} />
        <ol className="hidden sm:flex items-center gap-2 text-[11px] font-medium text-muted" aria-label="Checkout steps">
          <li className="inline-flex items-center gap-1.5 rounded-full bg-[#103C2F] px-2.5 py-1 text-[#FFF9F0]">
            <span className="inline-flex h-4 w-4 items-center justify-center rounded-full bg-[#FFF9F0]/20 text-[10px] font-bold">1</span>
            Bag
          </li>
          <span aria-hidden="true" className="text-sand">→</span>
          <li className="inline-flex items-center gap-1.5 rounded-full border border-[#EBD6B8] bg-[#FFF9F0] px-2.5 py-1 text-forest/75">
            <span className="inline-flex h-4 w-4 items-center justify-center rounded-full bg-[#F8F0E5] text-[10px] font-bold">2</span>
            Address &amp; Delivery
          </li>
          <span aria-hidden="true" className="text-sand">→</span>
          <li className="inline-flex items-center gap-1.5 rounded-full border border-[#EBD6B8] bg-[#FFF9F0] px-2.5 py-1 text-forest/75">
            <span className="inline-flex h-4 w-4 items-center justify-center rounded-full bg-[#F8F0E5] text-[10px] font-bold">3</span>
            Payment
          </li>
        </ol>
      </div>

      <div className="mt-4 rounded-2xl border border-[#EBD6B8] bg-[#FFF9F0] px-4 py-4 shadow-[0_2px_12px_rgba(9,42,32,0.04)] sm:px-6 sm:py-5">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <p className="text-[10.5px] font-bold uppercase tracking-[0.18em] text-[#C76B46]">Your Selection</p>
            <div className="mt-1 flex flex-wrap items-baseline gap-2.5">
              <h1 className="font-serif text-2xl font-medium text-[#103C2F] sm:text-3xl">
                Shopping Bag
              </h1>
              {hasLines && cart ? (
                <span className="rounded-full border border-[#EBD6B8] bg-[#F8F0E5] px-2.5 py-0.5 text-xs font-medium text-[#103C2F] tabular-nums">
                  {cart.itemCount} {cart.itemCount === 1 ? 'item' : 'items'}
                </span>
              ) : null}
            </div>
            <p className="mt-1 text-xs text-muted">
              Stock is reserved for 30 minutes once you place your order. Delivery and payment options are confirmed on the next step.
            </p>
          </div>
          {totalSavingsPaise > 0 ? (
            <div className="inline-flex items-center gap-1.5 rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-900">
              <span>You save {formatINR(totalSavingsPaise)} on this bag</span>
            </div>
          ) : null}
        </div>
      </div>

      {cartQuery.isLoading ? (
        <div className="mt-8"><LoadingBlock rows={3} /></div>
      ) : cartQuery.isError ? (
        <div className="mt-8"><ErrorState onRetry={() => void cartQuery.refetch()} /></div>
      ) : !cart || cart.lines.length === 0 ? (
        <div className="mt-8">
          <EmptyState
            eyebrow="Nothing here yet"
            title="Your bag is empty"
            body="Explore handmade crochet bouquets, artisan bags, Kullu shawls, and mountain pantry staples. Your bag is saved automatically in this browser."
            action={<LinkButton to="/shop">Browse the catalogue</LinkButton>}
          />
        </div>
      ) : (
        <div className="mt-6 grid gap-6 lg:grid-cols-[1.45fr_0.75fr] lg:items-start lg:gap-8">
          <div>
            {!hasCustomOwnDeliveryOnly && remainingForFreeShipping === 0 && cart.freeShippingThresholdPaise > 0 ? (
              <div className="mb-4 flex items-center gap-2.5 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-xs font-semibold text-emerald-900 lg:hidden">
                <span>Complimentary shipping unlocked on this order</span>
              </div>
            ) : !hasCustomOwnDeliveryOnly && remainingForFreeShipping > 0 ? (
              <div className="mb-4 rounded-xl border border-amber-200 bg-amber-50 px-4 py-2.5 lg:hidden">
                <div className="flex items-center justify-between text-xs font-semibold text-amber-950">
                  <span>Add {formatINR(remainingForFreeShipping)} for complimentary shipping</span>
                  <span className="tabular-nums">{progress}%</span>
                </div>
                <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-amber-200/70">
                  <div className="h-full rounded-full bg-[#103C2F] transition-all" style={{ width: `${progress}%` }} />
                </div>
              </div>
            ) : null}

            {cart.hasUnavailable ? (
              <div className="mb-4">
                <Alert tone="warning" title="One item needs attention">
                  An item in your bag is no longer available in the requested quantity. Update or remove it before checkout.
                </Alert>
              </div>
            ) : null}

            <ul className="space-y-3.5">
              {cart.lines.map((line) => (
                <li
                  key={`${line.productId}::${line.variantId ?? ''}`}
                  className="flex gap-3.5 rounded-2xl border border-[#EBD6B8] bg-[#FFF9F0] p-3.5 shadow-[0_2px_10px_rgba(9,42,32,0.03)] transition-colors hover:border-[#C76B46]/50 sm:gap-5 sm:p-4.5"
                >
                  <Link
                    to={`/shop/${line.slug}`}
                    className="h-24 w-24 shrink-0 overflow-hidden rounded-xl border border-[#EBD6B8]/70 bg-[#F8F0E5] sm:h-28 sm:w-28"
                  >
                    {line.imageUrl ? (
                      <img
                        src={withProductImageRevision(line.imageUrl) ?? line.imageUrl}
                        alt={line.imageAlt ?? line.name}
                        className="h-full w-full object-cover transition-transform duration-300 hover:scale-105"
                      />
                    ) : null}
                  </Link>
                  <div className="flex min-w-0 flex-1 flex-col justify-between gap-3 sm:flex-row">
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <p className="text-[10px] font-bold uppercase tracking-[0.14em] text-[#C76B46]">
                          {line.sellerName}
                        </p>
                        {line.fulfilmentMethod === 'OWN_DELIVERY' && typeof line.deliveryChargePaise === 'number' ? (
                          <span className="rounded-full border border-[#EBD6B8] bg-[#F8F0E5] px-2 py-0.5 text-[10px] font-medium text-[#103C2F]">
                            {line.deliveryChargePaise === 0
                              ? 'Free Own Delivery'
                              : `${formatINR(line.deliveryChargePaise)} Own Delivery`}
                          </span>
                        ) : null}
                      </div>
                      <h2 className="mt-1 font-serif text-base font-medium leading-snug text-[#103C2F] sm:text-lg">
                        <Link to={`/shop/${line.slug}`} className="hover:text-[#C76B46] transition-colors">
                          {line.name}
                        </Link>
                      </h2>
                      {line.variantLabel ? (
                        <p className="mt-1 inline-flex items-center rounded-md border border-[#EBD6B8]/80 bg-[#F8F0E5] px-2 py-0.5 text-[11px] font-medium text-[#103C2F]">
                          Option: {line.variantLabel}
                        </p>
                      ) : null}
                      <p className="mt-1.5 text-xs text-muted tabular-nums">
                        <span className="font-medium text-ink">{formatINR(line.unitPricePaise)}</span> each
                        {line.originalUnitPricePaise ? (
                          <span className="ml-1.5 line-through text-muted/80">{formatINR(line.originalUnitPricePaise)}</span>
                        ) : null}
                        {line.stock <= 3 ? (
                          <span className="ml-2 font-medium text-[#C76B46]">· Only {line.stock} left</span>
                        ) : null}
                      </p>
                      {line.originalUnitPricePaise ? (
                        <p className="mt-1 text-[11px] font-medium text-[#C76B46]">Promotional pricing applied</p>
                      ) : null}
                      {line.status !== 'approved' ? (
                        <p className="mt-2 text-[11px] font-medium text-[#C76B46]">This listing is no longer published.</p>
                      ) : line.quantity > line.stock ? (
                        <p className="mt-2 text-[11px] font-medium text-[#C76B46]">
                          Only {line.stock} available. Reduce quantity to continue.
                        </p>
                      ) : null}
                      <div className="mt-2 flex items-center gap-3">
                        <button
                          type="button"
                          onClick={() => removeItem.mutate({ productId: line.productId, variantId: line.variantId, line })}
                          disabled={
                            removeItem.isPending &&
                            removeItem.variables?.productId === line.productId &&
                            (removeItem.variables?.variantId ?? '') === (line.variantId ?? '')
                          }
                          className="inline-flex min-h-9 items-center text-[11.5px] font-medium text-muted underline underline-offset-4 hover:text-[#C76B46] disabled:opacity-50"
                        >
                          Remove
                        </button>
                      </div>
                    </div>

                    <div className="flex items-center justify-between gap-4 sm:flex-col sm:items-end sm:justify-between">
                      <div className="inline-flex h-10 items-center rounded-xl border border-[#EBD6B8] bg-white shadow-2xs">
                        <button
                          type="button"
                          onClick={() =>
                            updateQuantity.mutate({
                              productId: line.productId,
                              variantId: line.variantId,
                              quantity: Math.max(1, line.quantity - 1),
                            })
                          }
                          className="h-full min-w-10 px-2.5 text-sm font-medium text-muted hover:text-[#103C2F] disabled:opacity-35"
                          disabled={updateQuantity.isPending || line.quantity <= 1}
                          aria-label={`Decrease quantity of ${line.name}`}
                        >
                          −
                        </button>
                        <span className="w-8 text-center text-xs font-semibold text-[#103C2F] tabular-nums">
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
                          className="h-full min-w-10 px-2.5 text-sm font-medium text-muted hover:text-[#103C2F] disabled:opacity-35"
                          disabled={updateQuantity.isPending || line.quantity >= line.maxQuantity}
                          aria-label={`Increase quantity of ${line.name}`}
                        >
                          +
                        </button>
                      </div>
                      <div className="text-right">
                        <p className="text-[10.5px] uppercase tracking-wider text-muted sm:hidden">Total</p>
                        <p className="text-base font-semibold text-[#103C2F] tabular-nums">
                          {formatINR(line.lineTotalPaise)}
                        </p>
                      </div>
                    </div>
                  </div>
                </li>
              ))}
            </ul>

            <div className="mt-5 flex flex-wrap items-center justify-between gap-3">
              <Link
                to="/shop"
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#103C2F] underline underline-offset-4 hover:text-[#C76B46]"
              >
                ← Continue browsing
              </Link>
              <Link
                to="/categories/gifting"
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#C76B46] hover:underline underline-offset-4"
              >
                Explore Curated Gifts →
              </Link>
            </div>
          </div>

          <aside>
            <div className="sticky top-28 rounded-2xl border border-[#EBD6B8] bg-[#FFF9F0] p-5 shadow-[0_6px_24px_rgba(9,42,32,0.06)] sm:p-6">
              <h2 className="font-serif text-xl font-medium text-[#103C2F]">Order summary</h2>
              <dl className="mt-4 space-y-2.5 text-sm">
                <div className="flex justify-between gap-4">
                  <dt className="text-muted">
                    Subtotal ({cart.itemCount} item{cart.itemCount === 1 ? '' : 's'})
                  </dt>
                  <dd className="font-medium text-ink tabular-nums">{formatINR(cart.subtotalPaise)}</dd>
                </div>
                {totalSavingsPaise > 0 ? (
                  <div className="flex justify-between gap-4 text-emerald-800">
                    <dt>Promotional savings</dt>
                    <dd className="font-medium tabular-nums">−{formatINR(totalSavingsPaise)}</dd>
                  </div>
                ) : null}
                <div className="flex justify-between gap-4">
                  <dt className="text-muted">Shipping estimate</dt>
                  <dd className="font-medium text-ink tabular-nums">
                    {cart.shippingEstimatePaise === 0 ? 'Complimentary' : formatINR(cart.shippingEstimatePaise)}
                  </dd>
                </div>
                <div className="flex justify-between gap-4 border-t border-[#EBD6B8] pt-3.5 text-base font-semibold text-[#103C2F]">
                  <dt>Estimated total</dt>
                  <dd className="text-lg tabular-nums">{formatINR(cart.subtotalPaise + cart.shippingEstimatePaise)}</dd>
                </div>
              </dl>

              <p className="mt-2.5 text-[11px] leading-relaxed text-muted">
                GST is included in listed prices. Coupons and final courier/COD fee are confirmed on checkout.
              </p>

              <div className="mt-4 space-y-2.5">
                {hasCustomOwnDeliveryOnly ? (
                  <div className="rounded-xl border border-[#EBD6B8] bg-[#F8F0E5]/80 px-3.5 py-2.5 text-[11.5px] font-medium text-[#103C2F]">
                    Dear Hills Own Delivery: {formatINR(cart.shippingEstimatePaise)} flat pan-India fee
                  </div>
                ) : (
                  <div className="rounded-xl border border-[#EBD6B8] bg-[#F8F0E5]/70 p-3">
                    <div className="flex items-center justify-between text-[11px] font-medium text-[#103C2F]">
                      <span>
                        {remainingForFreeShipping > 0
                          ? `Add ${formatINR(remainingForFreeShipping)} for complimentary shipping`
                          : 'Complimentary shipping unlocked'}
                      </span>
                      <span className="tabular-nums">{progress}%</span>
                    </div>
                    <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-[#EBD6B8]">
                      <div className="h-full rounded-full bg-[#103C2F] transition-all" style={{ width: `${progress}%` }} />
                    </div>
                  </div>
                )}

                <div
                  className={`rounded-xl border px-3.5 py-2 text-[11.5px] font-medium ${
                    codUnlocked
                      ? 'border-emerald-200 bg-emerald-50 text-emerald-900'
                      : 'border-[#EBD6B8] bg-white/80 text-muted'
                  }`}
                >
                  {codUnlocked
                    ? `Eligible for Cash on Delivery (₹${codFeeInr} COD fee on checkout)`
                    : `Add ${formatINR(remainingForCod)} more to unlock Cash on Delivery (> ₹${codMinInr})`}
                </div>

                <div className="rounded-xl border border-[#C76B46]/30 bg-[#FFF4EE] px-3.5 py-2.5 text-[11.5px] leading-snug text-[#7d3d28]">
                  {remainingForValentine === 0 ? (
                    <span>
                      Use code <strong className="font-bold text-[#103C2F]">VALENTINE15</strong> at checkout for <strong>15% off</strong> (₹599+).
                    </span>
                  ) : remainingForWelcome === 0 ? (
                    <span>
                      Use code <strong className="font-bold text-[#103C2F]">WELCOME10</strong> for <strong>10% off</strong> — or add{' '}
                      <strong>{formatINR(remainingForValentine)}</strong> for <strong>15% off</strong> (VALENTINE15).
                    </span>
                  ) : (
                    <span>
                      Add <strong>{formatINR(remainingForWelcome)}</strong> more to unlock{' '}
                      <strong className="font-bold text-[#103C2F]">WELCOME10</strong> (10% off orders ₹299+).
                    </span>
                  )}
                </div>
              </div>

              {user ? (
                <LinkButton to="/checkout" size="lg" className="mt-5 w-full rounded-xl !bg-[#103C2F] hover:!bg-[#092A20] !text-[#FFF9F0]">
                  Continue to checkout →
                </LinkButton>
              ) : (
                <>
                  <LinkButton
                    to={`/login?next=${encodeURIComponent('/checkout')}`}
                    size="lg"
                    className="mt-5 w-full rounded-xl !bg-[#103C2F] hover:!bg-[#092A20] !text-[#FFF9F0]"
                  >
                    Sign in to checkout →
                  </LinkButton>
                  <p className="mt-3 text-center text-[11px] leading-relaxed text-muted">
                    Sign in or create an account to save delivery details, track your order, and receive email updates.
                  </p>
                </>
              )}

              <div className="mt-5 grid grid-cols-2 gap-2 border-t border-[#EBD6B8] pt-4 text-[10.5px] text-muted">
                <div className="rounded-lg bg-[#F8F0E5]/70 px-2.5 py-2">
                  <p className="font-semibold text-[#103C2F]">
                    {config?.payments.configured ? 'Razorpay Verified' : 'Secure Payments'}
                  </p>
                  <p>UPI, Cards &amp; Netbanking</p>
                </div>
                <div className="rounded-lg bg-[#F8F0E5]/70 px-2.5 py-2">
                  <p className="font-semibold text-[#103C2F]">7-Day Returns</p>
                  <p>Direct dispatch support</p>
                </div>
              </div>
              <p className="mt-3 text-center text-[11px] text-muted">
                Need help? <Link to="/contact" className="font-medium text-[#103C2F] underline underline-offset-2">Contact support</Link>
              </p>
            </div>
          </aside>
        </div>
      )}

      {suggestedProducts.length > 0 ? (
        <section className="mt-12 border-t border-[#EBD6B8] pt-8 sm:mt-14 sm:pt-10" aria-labelledby="suggested-items-heading">
          <div className="flex flex-wrap items-end justify-between gap-3">
            <div>
              <p className="text-[10.5px] font-bold uppercase tracking-[0.18em] text-[#C76B46]">
                Complete Your Bag
              </p>
              <h2 id="suggested-items-heading" className="mt-1 font-serif text-2xl font-medium text-[#103C2F]">
                Suggested items you may love
              </h2>
            </div>
            <Link
              to="/shop"
              className="text-xs font-semibold text-[#103C2F] underline underline-offset-4 hover:text-[#C76B46]"
            >
              View full collection →
            </Link>
          </div>
          <div className="mt-5 grid grid-cols-2 gap-3.5 sm:gap-5 lg:grid-cols-4">
            {suggestedProducts.map((item) => (
              <ProductCard key={item.id} product={item} />
            ))}
          </div>
        </section>
      ) : null}

      {hasLines && cart && !keyboardOpen ? (
        <div className="fixed inset-x-0 bottom-0 z-40 border-t border-[#EBD6B8] bg-[#FFF9F0]/95 px-4 pb-[max(0.75rem,env(safe-area-inset-bottom))] pt-3 shadow-[0_-6px_24px_rgba(9,42,32,0.12)] backdrop-blur-md lg:hidden">
          <div className="mx-auto flex max-w-lg items-center justify-between gap-3">
            <div className="min-w-0">
              <p className="text-[10px] font-bold uppercase tracking-[0.12em] text-[#103C2F]">
                {cart.shippingEstimatePaise === 0 ? 'Free Shipping · ' : ''}{cart.itemCount} item{cart.itemCount === 1 ? '' : 's'}
              </p>
              <p className="font-serif text-xl font-bold text-[#103C2F] tabular-nums">
                {formatINR(cart.subtotalPaise + cart.shippingEstimatePaise)}
              </p>
            </div>
            {user ? (
              <LinkButton to="/checkout" size="md" className="shrink-0 rounded-xl !bg-[#103C2F] !text-[#FFF9F0] font-semibold shadow-sm">
                Continue to Checkout →
              </LinkButton>
            ) : (
              <LinkButton to={`/login?next=${encodeURIComponent('/checkout')}`} size="md" className="shrink-0 rounded-xl !bg-[#103C2F] !text-[#FFF9F0] font-semibold shadow-sm">
                Sign in &amp; Checkout →
              </LinkButton>
            )}
          </div>
        </div>
      ) : null}
    </div>
  );
}
