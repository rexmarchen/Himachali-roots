import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import type { Address, OrderView } from '@shared/types';
import { FLAT_SHIPPING_PAISE, formatINR } from '@shared/types';
import { api, ApiError, errorFields, errorMessage } from '@/lib/api';
import { trackAddPaymentInfo, trackAddShippingInfo, trackBeginCheckout, trackPurchase } from '@/lib/analytics';
import { useAuth, useCartQuery } from '@/lib/session';
import { useToast } from '@/lib/toast';
import { usePageMeta } from '@/lib/usePageMeta';
import { useKeyboardOpen } from '@/lib/useKeyboardOpen';
import { Alert, ErrorState, LoadingBlock, Modal } from '@/components/ui';
import { HimalayanHorizonBackdrop } from '@/components/HimalayanAtmosphere';
import { CheckoutAction, CheckoutProgress } from './checkout/CheckoutParts';
import { DeliveryStep, AddressFields } from './checkout/DeliveryStep';
import { OrderSummary } from './checkout/OrderSummary';
import { PaymentStep } from './checkout/PaymentStep';
import { ReviewStep } from './checkout/ReviewStep';
import { CheckoutPaymentPanel, OrderConfirmation } from './checkout/CheckoutPaymentPanel';
import {
  codEligibility,
  computeTotals,
  draftFromAddress,
  draftToAddressBody,
  EMPTY_ADDRESS_DRAFT,
  isOrderPaid,
  paymentOptions,
  toOrderAddress,
  validateAddressDraft,
  type AddressDraft,
  type AppliedCoupon,
  type CheckoutStage,
  type FieldErrors,
  type PaymentInit,
  type PaymentMethod,
} from './checkout/checkoutUtils';

const ADDRESS_FIELD_NAMES = new Set(['fullName', 'phone', 'line1', 'line2', 'city', 'state', 'pincode', 'label']);

function normalizeAddressFields(fields: Record<string, string>): FieldErrors {
  const next: FieldErrors = {};
  for (const [key, value] of Object.entries(fields)) {
    const name = key.startsWith('address.') ? key.slice('address.'.length) : key;
    if (ADDRESS_FIELD_NAMES.has(name)) next[name] = value;
  }
  return next;
}

function CheckoutShell({ children }: { children: ReactNode }) {
  return (
    <div className="relative min-h-[75vh] overflow-x-clip bg-[#FBF5EC]">
      <HimalayanHorizonBackdrop className="absolute inset-x-0 bottom-0 z-0 h-[220px] sm:h-[280px] opacity-85" />
      <div className="relative z-10 mx-auto w-full max-w-5xl px-4 py-10 pb-28 sm:px-6 lg:py-14 lg:pb-36">{children}</div>
    </div>
  );
}

export function CheckoutPage() {
  usePageMeta({
    title: 'Checkout · Dear Hills',
    description: 'A secure checkout for authentic Himachali goods, shipped across India by the makers themselves.',
    canonicalPath: '/checkout',
    noindex: true,
  });

  const { user, loading: authLoading, config, refresh } = useAuth();
  const isGuest = !user;
  const toast = useToast();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [searchParams] = useSearchParams();
  const resumeOrderNumber = searchParams.get('resume');
  const initialCouponCode = (searchParams.get('coupon') ?? '').trim().toUpperCase();
  const autoAppliedCoupon = useRef(false);

  const cartQuery = useCartQuery();
  const addressesQuery = useQuery({
    queryKey: ['addresses'],
    queryFn: () => api<{ addresses: Address[] }>('/account/addresses'),
    enabled: Boolean(user),
  });

  const resumeOrderQuery = useQuery({
    queryKey: ['order', resumeOrderNumber],
    queryFn: () => api<{ order: OrderView }>(`/orders/${encodeURIComponent(resumeOrderNumber!)}`),
    enabled: Boolean(resumeOrderNumber),
    retry: false,
  });
  const resumeStatus = resumeOrderQuery.data?.order.status;
  const resumePaymentQuery = useQuery({
    queryKey: ['checkout-payment', resumeOrderNumber],
    queryFn: () =>
      api<{ payment: PaymentInit; order: OrderView }>(
        `/orders/${encodeURIComponent(resumeOrderNumber!)}/payment`,
        { method: 'POST' },
      ),
    enabled: Boolean(resumeOrderNumber) && resumeStatus === 'pending_payment',
    retry: false,
    staleTime: Infinity,
  });

  const [stage, setStage] = useState<CheckoutStage>(1);
  const [guestEmail, setGuestEmail] = useState('');
  const [guestEmailError, setGuestEmailError] = useState<string | null>(null);
  const [mobileSummaryOpen, setMobileSummaryOpen] = useState(false);
  const keyboardOpen = useKeyboardOpen();
  const [selectedAddressId, setSelectedAddressId] = useState<string | 'new' | null>(null);
  const [draft, setDraft] = useState<AddressDraft>(EMPTY_ADDRESS_DRAFT);
  const [saveNewAddress, setSaveNewAddress] = useState(true);
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});
  const [note, setNote] = useState('');
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod | null>(null);
  const [couponInput, setCouponInput] = useState('');
  const [coupon, setCoupon] = useState<AppliedCoupon | null>(null);
  const [couponError, setCouponError] = useState<string | null>(null);
  const [couponChecking, setCouponChecking] = useState(false);
  const [orderError, setOrderError] = useState<string | null>(null);
  const [savingAddress, setSavingAddress] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [created, setCreated] = useState<{ order: OrderView; payment: PaymentInit } | null>(null);
  const [confirmedOrder, setConfirmedOrder] = useState<OrderView | null>(null);
  const [editingAddress, setEditingAddress] = useState<Address | null>(null);
  const [editDraft, setEditDraft] = useState<AddressDraft>(EMPTY_ADDRESS_DRAFT);
  const [editErrors, setEditErrors] = useState<FieldErrors>({});
  const [savingEdit, setSavingEdit] = useState(false);
  const idempotencyKey = useRef(crypto.randomUUID());

  const cart = cartQuery.data?.cart;

  useEffect(() => {
    if (authLoading || autoAppliedCoupon.current || !initialCouponCode || !cart || cart.lines.length === 0) return;
    autoAppliedCoupon.current = true;
    setCouponInput(initialCouponCode);
    const endpoint = user ? '/coupons/validate' : '/guest/coupons/validate';
    void api<AppliedCoupon>(endpoint, { method: 'POST', body: { code: initialCouponCode } })
      .then((res) => {
        setCoupon(res);
        setCouponInput(res.code);
      })
      .catch(() => {
        setCouponError(`Coupon ${initialCouponCode} could not be applied automatically.`);
      });
  }, [authLoading, initialCouponCode, cart, user]);
  const addressList = useMemo(() => addressesQuery.data?.addresses ?? [], [addressesQuery.data]);
  const preferredAddressId = addressList.find((address) => address.isDefault)?.id ?? addressList[0]?.id;
  const selectedAddress = addressList.find((address) => address.id === selectedAddressId);
  // A selected address can disappear in another tab. Fall back to the
  // new-address form rather than silently using a different saved address.
  const effectiveAddressId: string | 'new' = selectedAddressId
    ? (selectedAddress?.id ?? 'new')
    : (preferredAddressId ?? 'new');

  const orderAddress = useMemo(() => {
    if (effectiveAddressId !== 'new') {
      const match = addressList.find((address) => address.id === effectiveAddressId);
      if (match) return toOrderAddress(match);
    }
    return toOrderAddress(draft);
  }, [effectiveAddressId, addressList, draft]);

  const options = paymentOptions(config);
  const codCheck = codEligibility(cart, coupon?.discountPaise ?? 0, config);
  const effectiveMethod: PaymentMethod | null =
    paymentMethod === 'cod' && options.cod && codCheck.eligible
      ? 'cod'
      : paymentMethod === 'razorpay' && options.razorpay
        ? 'razorpay'
        : paymentMethod === 'development' && options.development
          ? 'development'
          : options.razorpay
            ? 'razorpay'
            : options.development
              ? 'development'
              : options.cod && codCheck.eligible
                ? 'cod'
                : null;
  const totals = cart
    ? computeTotals(
        cart,
        coupon?.discountPaise ?? 0,
        config?.shipping.flatRatePaise ?? FLAT_SHIPPING_PAISE,
        effectiveMethod,
        codCheck.feePaise,
      )
    : null;

  const resumeOrder = resumeOrderQuery.data?.order;
  const resumePaidOrder =
    resumeOrder &&
    isOrderPaid(resumeOrder) &&
    !['refunded', 'partially_refunded', 'cancelled'].includes(resumeOrder.status)
      ? resumeOrder
      : null;
  const resumePendingOrder =
    resumeOrderQuery.data?.order.status === 'pending_payment' ? resumeOrderQuery.data.order : null;
  const resumeUnauthorized = resumeOrderQuery.error instanceof ApiError && resumeOrderQuery.error.status === 401;
  const resumePaymentUnauthorized =
    resumePaymentQuery.error instanceof ApiError && resumePaymentQuery.error.status === 401;

  const goToStage = (next: CheckoutStage) => {
    setStage(next);
    if (next === 3) {
      setMobileSummaryOpen(true);
    }
    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    window.scrollTo({ top: 0, behavior: reduceMotion ? 'auto' : 'smooth' });
  };

  const handleConfirmed = (order: OrderView) => {
    trackPurchase(
      order.orderNumber,
      order.totalPaise,
      order.shippingPaise,
      order.sellerOrders.flatMap((so) =>
        so.items.map((item) => ({
          productId: item.sku || item.id,
          sku: item.sku,
          name: item.name,
          pricePaise: item.unitPricePaise,
          quantity: item.quantity,
          variantLabel: item.variantLabel,
        })),
      ),
      {
        couponCode: coupon?.code,
      },
    );
    setCreated(null);
    setOrderError(null);
    setConfirmedOrder(order);
    queryClient.setQueryData(['order', order.orderNumber], { order });
    void queryClient.invalidateQueries({ queryKey: ['orders'] });
    void queryClient.invalidateQueries({ queryKey: ['cart'] });
  };

  const updateDraft = (patch: Partial<AddressDraft>) => {
    setDraft((current) => ({ ...current, ...patch }));
    setFieldErrors((current) => {
      if (!Object.keys(patch).some((key) => key in current)) return current;
      const next = { ...current };
      for (const key of Object.keys(patch)) delete next[key];
      return next;
    });
  };

  const continueFromDelivery = async () => {
    setOrderError(null);
    if (addressesQuery.isLoading) return;
    if (!cart || cart.lines.length === 0) {
      setOrderError('Your bag is empty. Add something from the catalogue before checking out.');
      return;
    }
    if (cart.hasUnavailable) {
      setOrderError('One or more items in your bag are no longer available. Edit your bag before continuing.');
      return;
    }
    if (isGuest) {
      const trimmedEmail = guestEmail.trim();
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)) {
        setGuestEmailError('Enter a valid email address for order updates.');
        setOrderError('Enter a valid email address and delivery address to continue.');
        return;
      }
      setGuestEmailError(null);
    }
    if (effectiveAddressId === 'new') {
      const errors = validateAddressDraft(draft);
      setFieldErrors(errors);
      if (Object.keys(errors).length > 0) {
        setOrderError('Complete the delivery address to continue.');
        return;
      }
    }

    if (!isGuest && effectiveAddressId === 'new' && saveNewAddress) {
      setSavingAddress(true);
      try {
        const result = await api<{ id: string }>('/account/addresses', {
          method: 'POST',
          body: draftToAddressBody({ ...draft, isDefault: addressList.length === 0 }),
        });
        setSelectedAddressId(result.id);
        await queryClient.invalidateQueries({ queryKey: ['addresses'] });
      } catch (error) {
        const errors = normalizeAddressFields(errorFields(error));
        if (Object.keys(errors).length > 0) {
          setFieldErrors(errors);
          setOrderError(errorMessage(error));
          setSavingAddress(false);
          return;
        }
        toast.push(`This address will be used for this order, but it could not be saved. ${errorMessage(error)}`, 'error');
      } finally {
        setSavingAddress(false);
      }
    }

    const hasCustomOwnOnly = cart.lines.every(
      (l) => l.fulfilmentMethod === 'OWN_DELIVERY' && typeof l.deliveryChargePaise === 'number' && l.deliveryChargePaise >= 0,
    );
    trackAddShippingInfo(
      cart.lines.map((line) => ({
        productId: line.productId,
        sku: line.sku,
        name: line.name,
        pricePaise: line.unitPricePaise,
        quantity: line.quantity,
        variantLabel: line.variantLabel,
      })),
      totals?.totalPaise ?? cart.subtotalPaise + cart.shippingEstimatePaise,
      hasCustomOwnOnly ? 'Direct Own Delivery' : 'Standard Pan-India Delivery',
    );
    goToStage(2);
  };

  const applyCoupon = async () => {
    const code = couponInput.trim();
    if (code.length < 2) {
      setCouponError('Enter a coupon code.');
      return;
    }
    setCouponChecking(true);
    setCouponError(null);
    try {
      const endpoint = user ? '/coupons/validate' : '/guest/coupons/validate';
      const result = await api<AppliedCoupon>(endpoint, { method: 'POST', body: { code } });
      setCoupon(result);
      setCouponInput(result.code);
      setOrderError(null);
      toast.push(`Coupon ${result.code} applied.`);
    } catch (error) {
      setCoupon(null);
      setCouponError(errorMessage(error));
    } finally {
      setCouponChecking(false);
    }
  };

  const removeCoupon = () => {
    setCoupon(null);
    setCouponInput('');
    setCouponError(null);
  };

  const continueToReview = async () => {
    setOrderError(null);
    if (!cart || cart.lines.length === 0) {
      setOrderError('Your bag is empty. Add something from the catalogue before checking out.');
      return;
    }
    if (cart.hasUnavailable) {
      setOrderError('One or more items in your bag are no longer available. Edit your bag before continuing.');
      return;
    }
    if (!effectiveMethod) {
      setOrderError('Choose an available payment method before continuing.');
      return;
    }
    if (coupon) {
      setCouponChecking(true);
      try {
        const endpoint = user ? '/coupons/validate' : '/guest/coupons/validate';
        const result = await api<AppliedCoupon>(endpoint, {
          method: 'POST',
          body: { code: coupon.code },
        });
        setCoupon(result);
        if (effectiveMethod === 'cod' && !codEligibility(cart, result.discountPaise, config).eligible) {
          setPaymentMethod(options.razorpay ? 'razorpay' : null);
          setOrderError(
            `Coupon discount brought the product total to ${formatINR(config?.cod?.minOrderPaise ?? 24900)} or below, so COD is no longer eligible. Switched to online payment.`,
          );
          setCouponChecking(false);
          return;
        }
      } catch (error) {
        setCoupon(null);
        setCouponError(errorMessage(error));
        setOrderError(
          `The coupon ${coupon.code} is no longer valid for this bag. Remove or change it, then continue.`,
        );
        setCouponChecking(false);
        return;
      } finally {
        setCouponChecking(false);
      }
    }
    if (cart?.lines.length) {
      const mappedLines = cart.lines.map((line) => ({
        productId: line.productId,
        sku: line.sku,
        name: line.name,
        pricePaise: line.unitPricePaise,
        quantity: line.quantity,
        variantLabel: line.variantLabel,
      }));
      const checkoutVal = totals?.totalPaise ?? cart.subtotalPaise + cart.shippingEstimatePaise;
      trackAddPaymentInfo(mappedLines, checkoutVal, effectiveMethod, coupon?.code);
      trackBeginCheckout(mappedLines, checkoutVal, coupon?.code);
    }
    goToStage(3);
  };

  const placeOrder = async () => {
    if (!cart || !effectiveMethod) return;
    setSubmitting(true);
    setOrderError(null);
    setFieldErrors({});
    try {
      const endpoint = isGuest ? '/guest/checkout' : '/checkout';
      const result = await api<{ order: OrderView; payment: PaymentInit }>(endpoint, {
        method: 'POST',
        body: {
          ...(isGuest ? { email: guestEmail.trim() } : {}),
          address: {
            ...orderAddress,
            line2: orderAddress.line2 || undefined,
          },
          couponCode: coupon?.code,
          customerNote: note.trim() || undefined,
          idempotencyKey: idempotencyKey.current,
          paymentMethod: effectiveMethod === 'cod' ? 'cod' : 'razorpay',
        },
      });
      if (isGuest) {
        await refresh();
        void queryClient.invalidateQueries({ queryKey: ['addresses'] });
      }
      void queryClient.invalidateQueries({ queryKey: ['cart'] });
      void queryClient.invalidateQueries({ queryKey: ['orders'] });
      if (result.order.paymentMethod === 'cod' || result.payment.provider === 'cod') {
        handleConfirmed(result.order);
      } else {
        setCreated(result);
      }
    } catch (error) {
      const message = errorMessage(error);
      setOrderError(message);
      const rawFields = errorFields(error);
      if (error instanceof ApiError && error.code === 'account_exists') {
        setGuestEmailError('An account already exists with this email. Sign in to complete your order.');
        goToStage(1);
        return;
      }
      const addressErrors = normalizeAddressFields(rawFields);
      if (Object.keys(addressErrors).length > 0) {
        setFieldErrors(addressErrors);
        goToStage(1);
      }
      if (rawFields.email) {
        setGuestEmailError(rawFields.email);
        goToStage(1);
      }
      if (rawFields.coupon) {
        setCoupon(null);
        setCouponError(rawFields.coupon);
      }
      if (
        error instanceof ApiError &&
        ['reservation_expired', 'insufficient_stock', 'item_unavailable'].includes(error.code)
      ) {
        await queryClient.invalidateQueries({ queryKey: ['cart'] });
      }
      if (error instanceof ApiError && error.status === 401) {
        navigate(`/login?next=${encodeURIComponent('/checkout')}`, { replace: true });
      }
    } finally {
      setSubmitting(false);
    }
  };

  const openAddressEditor = (address: Address) => {
    setEditingAddress(address);
    setEditDraft(draftFromAddress(address));
    setEditErrors({});
  };

  const saveAddressEdit = async () => {
    if (!editingAddress) return;
    const errors = validateAddressDraft(editDraft);
    setEditErrors(errors);
    if (Object.keys(errors).length > 0) return;
    setSavingEdit(true);
    try {
      await api(`/account/addresses/${encodeURIComponent(editingAddress.id)}`, {
        method: 'PATCH',
        body: draftToAddressBody(editDraft),
      });
      setSelectedAddressId(editingAddress.id);
      setEditingAddress(null);
      await queryClient.invalidateQueries({ queryKey: ['addresses'] });
      toast.push('Delivery address updated.');
    } catch (error) {
      setEditErrors(normalizeAddressFields(errorFields(error)));
      toast.push(errorMessage(error), 'error');
    } finally {
      setSavingEdit(false);
    }
  };

  if (confirmedOrder) {
    return (
      <CheckoutShell>
        <OrderConfirmation order={confirmedOrder} />
      </CheckoutShell>
    );
  }

  if (created) {
    return (
      <CheckoutShell>
        <CheckoutPaymentPanel
          order={created.order}
          payment={created.payment}
          customer={{
            name: created.order.shippingAddress.fullName,
            email: created.order.email,
            phone: created.order.shippingAddress.phone,
          }}
          developmentAllowed={Boolean(config?.devMode)}
          onConfirmed={handleConfirmed}
        />
      </CheckoutShell>
    );
  }

  if (resumeOrderNumber) {
    if (resumeOrderQuery.isLoading) {
      return (
        <CheckoutShell>
          <div className="mx-auto max-w-2xl">
            <h1 className="font-serif text-3xl text-forest">Loading your order</h1>
            <p className="mt-2 text-[12.5px] text-muted">Checking the payment status of order {resumeOrderNumber}…</p>
            <div className="mt-6">
              <LoadingBlock rows={3} label="Loading order" />
            </div>
          </div>
        </CheckoutShell>
      );
    }

    if (resumeOrderQuery.isError) {
      return (
        <CheckoutShell>
          <div className="mx-auto max-w-2xl">
            <ErrorState
              title="We could not load that order"
              body={`${errorMessage(resumeOrderQuery.error)} Check your account orders, or return to your bag and start again.`}
              onRetry={() => void resumeOrderQuery.refetch()}
            />
            <div className="mt-4 flex flex-wrap justify-center gap-4 text-[12px]">
              {resumeUnauthorized ? (
                <Link
                  to={`/login?next=${encodeURIComponent(`/checkout?resume=${resumeOrderNumber}`)}`}
                  className="text-forest underline underline-offset-4"
                >
                  Sign in again
                </Link>
              ) : null}
              <Link to="/account/orders" className="text-forest underline underline-offset-4">
                Your orders
              </Link>
              <Link to="/cart" className="text-forest underline underline-offset-4">
                Your bag
              </Link>
            </div>
          </div>
        </CheckoutShell>
      );
    }

    if (resumePaidOrder) {
      return (
        <CheckoutShell>
          <OrderConfirmation order={resumePaidOrder} />
        </CheckoutShell>
      );
    }

    if (resumePendingOrder) {
      if (resumePaymentQuery.isLoading) {
        return (
          <CheckoutShell>
            <div className="mx-auto max-w-2xl">
              <h1 className="font-serif text-3xl text-forest">Preparing secure payment</h1>
              <p className="mt-2 text-[12.5px] text-muted">Reopening payment for order {resumePendingOrder.orderNumber}…</p>
              <div className="mt-6">
                <LoadingBlock rows={2} label="Preparing payment" />
              </div>
            </div>
          </CheckoutShell>
        );
      }

      if (resumePaymentQuery.data) {
        return (
          <CheckoutShell>
            <CheckoutPaymentPanel
              order={resumePaymentQuery.data.order}
              payment={resumePaymentQuery.data.payment}
              customer={{
                name: resumePaymentQuery.data.order.shippingAddress.fullName,
                email: resumePaymentQuery.data.order.email,
                phone: resumePaymentQuery.data.order.shippingAddress.phone,
              }}
              developmentAllowed={Boolean(config?.devMode)}
              onConfirmed={handleConfirmed}
            />
          </CheckoutShell>
        );
      }

      return (
        <CheckoutShell>
          <div className="mx-auto max-w-2xl">
            <Alert tone="error" title="Payment could not be restarted">
              {resumePaymentQuery.error
                ? errorMessage(resumePaymentQuery.error)
                : 'The server did not return payment details for this order.'}{' '}
              The order may still be awaiting payment; do not pay twice. Check the order page before trying again.
            </Alert>
            <div className="mt-4 flex flex-wrap items-center gap-4">
              <CheckoutAction
                variant="secondary"
                onClick={() => void resumePaymentQuery.refetch()}
                loading={resumePaymentQuery.isFetching}
              >
                Try again
              </CheckoutAction>
              {resumePaymentUnauthorized ? (
                <Link
                  to={`/login?next=${encodeURIComponent(`/checkout?resume=${resumeOrderNumber}`)}`}
                  className="text-[12px] text-forest underline underline-offset-4"
                >
                  Sign in again
                </Link>
              ) : null}
              <Link
                to={`/account/orders/${encodeURIComponent(resumePendingOrder.orderNumber)}`}
                className="text-[12px] text-forest underline underline-offset-4"
              >
                View the saved order
              </Link>
            </div>
          </div>
        </CheckoutShell>
      );
    }

    const statusOrder = resumeOrderQuery.data?.order;
    if (!statusOrder) {
      return (
        <CheckoutShell>
          <ErrorState
            title="We could not load that order"
            body="The server did not return this order. Check your account orders, or return to your bag and start again."
            onRetry={() => void resumeOrderQuery.refetch()}
          />
        </CheckoutShell>
      );
    }

    return (
      <CheckoutShell>
        <div className="mx-auto max-w-2xl">
          <Alert
            tone={statusOrder.status === 'cancelled' ? 'warning' : 'error'}
            title={statusOrder.status === 'expired' ? 'This payment window expired' : 'This order cannot take a payment'}
          >
            {statusOrder.status === 'expired'
              ? 'Stock was released when the reservation expired. Return to your bag and place the order again.'
              : `Order ${statusOrder.orderNumber} is currently marked “${statusOrder.status.replaceAll('_', ' ')}”, so there is no payment to complete.`}
          </Alert>
          <div className="mt-4 flex flex-wrap gap-4 text-[12px]">
            <Link to="/cart" className="text-forest underline underline-offset-4">
              Return to your bag
            </Link>
            <Link
              to={`/account/orders/${encodeURIComponent(statusOrder.orderNumber)}`}
              className="text-forest underline underline-offset-4"
            >
              View order details
            </Link>
          </div>
        </div>
      </CheckoutShell>
    );
  }

  if (cartQuery.isLoading) {
    return (
      <CheckoutShell>
        <div className="mx-auto max-w-4xl">
          <LoadingBlock rows={4} label="Loading your bag" />
        </div>
      </CheckoutShell>
    );
  }

  if (cartQuery.isError || !cart) {
    return (
      <CheckoutShell>
        <div className="mx-auto max-w-3xl">
          <ErrorState onRetry={() => void cartQuery.refetch()} />
        </div>
      </CheckoutShell>
    );
  }

  if (cart.lines.length === 0) {
    return (
      <CheckoutShell>
        <div className="mx-auto max-w-xl border border-line bg-white p-8 text-center">
          <p className="text-[10px] font-semibold uppercase tracking-[0.18em] text-terra">Checkout</p>
          <h1 className="mt-2 font-serif text-[34px] text-forest">Your bag is empty</h1>
          <p className="mx-auto mt-2 max-w-sm text-[12.5px] leading-relaxed text-muted">
            Add something from the catalogue before checking out. Saved addresses and your account stay exactly as they are.
          </p>
          <Link
            to="/shop"
            className="mt-6 inline-flex h-11 items-center justify-center border border-forest bg-forest px-5 text-[13px] font-medium text-paper transition-colors hover:bg-forest-deep"
          >
            Browse the catalogue
          </Link>
        </div>
      </CheckoutShell>
    );
  }

  const unavailable = cart.hasUnavailable;
  const activeAddressId = effectiveAddressId;
  const cartEmpty = cart.lines.length === 0;

  return (
    <div className="relative min-h-[78vh] overflow-x-clip bg-[#FBF5EC]">
      <HimalayanHorizonBackdrop className="absolute inset-x-0 bottom-0 z-0 h-[220px] sm:h-[280px] lg:h-[320px] opacity-80" />
      <div className={`relative z-10 mx-auto w-full max-w-[1200px] px-4 ${keyboardOpen ? 'pb-6' : 'pb-28'} pt-7 sm:px-6 lg:px-8 lg:pb-36 lg:pt-10`}>
        <header className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-terra">Secure checkout</p>
            <h1 className="mt-1 font-serif text-[34px] leading-none text-forest sm:text-[42px]">Checkout</h1>
            <p className="mt-2 max-w-xl text-[12px] leading-relaxed text-muted">
              Three short steps. The maker dispatches directly, and every total is checked again by the server before your
              order is created.
            </p>
          </div>
          <div className="flex items-center gap-2 text-[10.5px] text-muted">
            <svg viewBox="0 0 20 20" className="h-4 w-4 text-forest" fill="none" aria-hidden>
              <rect x="4" y="8.5" width="12" height="8.5" rx="1" stroke="currentColor" strokeWidth="1.4" />
              <path d="M7 8.5V6.4a3 3 0 0 1 6 0v2.1" stroke="currentColor" strokeWidth="1.4" />
            </svg>
            Payment confirmed only after server verification
          </div>
        </header>

        <div className="mt-5">
          <CheckoutProgress
            stage={stage}
            onNavigate={(next) => {
              if (next < stage) goToStage(next);
            }}
          />
        </div>

        {ordersNote(unavailable, cartEmpty)}

        {totals ? (
          <button
            type="button"
            onClick={() => setMobileSummaryOpen((open) => !open)}
            aria-expanded={mobileSummaryOpen}
            className="mt-4 flex min-h-12 w-full items-center justify-between gap-3 rounded-xl border border-[#E5DDD0] bg-[#FFFDF9] px-4 py-2.5 text-left shadow-[0_4px_14px_-8px_rgba(19,46,38,0.18)] lg:hidden"
          >
            <span className="text-xs font-semibold text-[#132E26]">
              {mobileSummaryOpen
                ? 'Hide order summary & promo code'
                : `Order summary · ${cart.itemCount} item${cart.itemCount === 1 ? '' : 's'} · Coupon`}
            </span>
            <span className="flex items-center gap-2 font-serif text-lg font-bold text-[#132E26] tabular-nums">
              {formatINR(totals.totalPaise)}
              <svg
                viewBox="0 0 20 20"
                className={`h-4 w-4 text-[#132E26] transition-transform ${mobileSummaryOpen ? 'rotate-180' : ''}`}
                fill="none"
                stroke="currentColor"
                aria-hidden
              >
                <path d="M5 7.5 10 12.5 15 7.5" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            </span>
          </button>
        ) : null}

        <div className="mt-6 grid gap-8 lg:grid-cols-[minmax(0,1fr)_390px] lg:items-start lg:gap-10">
          <div className="min-w-0 space-y-4">
            {orderError && stage !== 3 ? <Alert tone="error">{orderError}</Alert> : null}

            {stage === 1 ? (
              <DeliveryStep
                isGuest={isGuest}
                guestEmail={guestEmail}
                guestEmailError={guestEmailError}
                onGuestEmailChange={(value) => {
                  setGuestEmail(value);
                  if (guestEmailError) setGuestEmailError(null);
                  if (orderError) setOrderError(null);
                }}
                addresses={addressList}
                addressesLoading={Boolean(user) && addressesQuery.isLoading}
                addressesError={addressesQuery.isError ? errorMessage(addressesQuery.error) : null}
                selectedId={activeAddressId}
                onSelect={(id) => {
                  setSelectedAddressId(id);
                  setFieldErrors({});
                  setOrderError(null);
                }}
                draft={draft}
                onChangeDraft={updateDraft}
                errors={fieldErrors}
                note={note}
                onNoteChange={setNote}
                saveNewAddress={saveNewAddress}
                onSaveNewAddressChange={setSaveNewAddress}
                onEditAddress={openAddressEditor}
                onContinue={() => void continueFromDelivery()}
                saving={savingAddress}
              />
            ) : null}

            {stage === 2 ? (
              <PaymentStep
                config={config}
                cart={cart}
                discountPaise={coupon?.discountPaise ?? 0}
                method={effectiveMethod}
                onSelect={setPaymentMethod}
                amountPaise={totals?.totalPaise ?? 0}
                onBack={() => goToStage(1)}
                onContinue={() => void continueToReview()}
                checkingCoupon={couponChecking}
                cartUnavailable={unavailable}
              />
            ) : null}

            {stage === 3 && totals ? (
              <ReviewStep
                cart={cart}
                address={orderAddress}
                guestEmail={isGuest ? guestEmail.trim() : undefined}
                method={effectiveMethod ?? 'razorpay'}
                config={config}
                coupon={coupon}
                note={note.trim()}
                totals={totals}
                cartUnavailable={unavailable}
                onEditDelivery={() => goToStage(1)}
                onEditPayment={() => goToStage(2)}
                onPlaceOrder={() => void placeOrder()}
                submitting={submitting}
                error={orderError}
              />
            ) : null}
          </div>

          {totals ? (
            <aside className={mobileSummaryOpen ? 'order-first lg:order-none lg:sticky lg:top-[96px]' : 'hidden lg:block lg:sticky lg:top-[96px]'}>
              <OrderSummary
                cart={cart}
                totals={totals}
                coupon={coupon}
                couponInput={couponInput}
                couponError={couponError}
                applyingCoupon={couponChecking}
                onCouponInput={setCouponInput}
                onApplyCoupon={() => void applyCoupon()}
                onRemoveCoupon={removeCoupon}
              />
            </aside>
          ) : null}
        </div>
      </div>

      {totals ? (
        <div
          className={
            keyboardOpen
              ? 'mx-auto w-full max-w-[1200px] border-t border-[#E5DDD0] bg-[#FFFDF9] px-4 pb-8 pt-3 sm:px-6 lg:hidden'
              : 'fixed inset-x-0 bottom-0 z-30 border-t border-[#E5DDD0] bg-[#FFFDF9]/98 px-4 pb-[max(0.75rem,env(safe-area-inset-bottom))] pt-3 shadow-[0_-6px_24px_rgba(19,46,38,0.12)] backdrop-blur lg:hidden'
          }
        >
          <div className="mx-auto flex max-w-[1200px] items-center gap-4">
            <div className="min-w-0 flex-1">
              <p className="text-[9.5px] font-bold uppercase tracking-[0.14em] text-[#1D573F]">Total payable</p>
              <p className="font-serif text-[21px] font-bold leading-tight text-[#132E26] tabular-nums">{formatINR(totals.totalPaise)}</p>
            </div>
            {stage === 1 ? (
              <CheckoutAction
                type="button"
                onClick={() => void continueFromDelivery()}
                loading={savingAddress || addressesQuery.isLoading}
                className="shrink-0"
              >
                Continue →
              </CheckoutAction>
            ) : stage === 2 ? (
              <CheckoutAction
                type="button"
                onClick={() => void continueToReview()}
                loading={couponChecking}
                disabled={!effectiveMethod || unavailable}
                className="shrink-0"
              >
                Review order →
              </CheckoutAction>
            ) : (
              <CheckoutAction
                type="button"
                onClick={() => void placeOrder()}
                loading={submitting}
                disabled={unavailable}
                className="shrink-0"
              >
                Place order
              </CheckoutAction>
            )}
          </div>
        </div>
      ) : null}

      <Modal
        open={Boolean(editingAddress)}
        onClose={() => {
          if (!savingEdit) setEditingAddress(null);
        }}
        title="Edit delivery address"
        wide
        footer={
          <div className="flex items-center justify-end gap-2">
            <CheckoutAction
              type="button"
              variant="quiet"
              onClick={() => setEditingAddress(null)}
              disabled={savingEdit}
            >
              Cancel
            </CheckoutAction>
            <CheckoutAction type="button" onClick={() => void saveAddressEdit()} loading={savingEdit}>
              Save address
            </CheckoutAction>
          </div>
        }
      >
        <div className="space-y-4">
          <AddressFields
            draft={editDraft}
            errors={editErrors}
            onChange={(patch) => {
              setEditDraft((current) => ({ ...current, ...patch }));
              setEditErrors((current) => {
                const next = { ...current };
                for (const key of Object.keys(patch)) delete next[key];
                return next;
              });
            }}
            idPrefix="edit-address"
          />
          <label className="flex cursor-pointer items-start gap-2.5 text-[11.5px] leading-relaxed text-muted">
            <input
              type="checkbox"
              checked={editDraft.isDefault}
              onChange={(event) => setEditDraft((current) => ({ ...current, isDefault: event.target.checked }))}
              className="mt-0.5 h-4 w-4 accent-forest"
            />
            Make this my default delivery address.
          </label>
        </div>
      </Modal>
    </div>
  );
}

function ordersNote(unavailable: boolean, empty: boolean) {
  if (empty) return null;
  if (!unavailable) return null;
  return (
    <div className="mt-4">
      <Alert tone="error" title="Some items in your bag are unavailable">
        Remove or replace the unavailable items in your{' '}
        <Link to="/cart" className="underline underline-offset-2">
          bag
        </Link>{' '}
        before continuing. Stock and prices are checked again when the order is placed.
      </Alert>
    </div>
  );
}
