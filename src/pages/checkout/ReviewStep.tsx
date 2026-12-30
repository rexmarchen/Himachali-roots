import { Link } from 'react-router-dom';
import type { CartView, OrderAddress } from '@shared/types';
import { formatINR } from '@shared/types';
import { Alert } from '@/components/ui';
import type { SiteConfig } from '@/lib/session';
import { BackLink, CheckoutAction, CheckoutPanel, SectionHeading } from './CheckoutParts';
import type { AppliedCoupon, PaymentMethod, Totals } from './checkoutUtils';

function EditButton({ onClick }: { onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="inline-flex min-h-11 sm:min-h-8 items-center px-2 -mr-2 text-[11px] text-muted underline decoration-line underline-offset-4 transition-colors hover:text-forest"
    >
      Edit
    </button>
  );
}

export function ReviewStep({
  cart,
  address,
  guestEmail,
  method,
  config,
  coupon,
  note,
  totals,
  cartUnavailable,
  onEditDelivery,
  onEditPayment,
  onPlaceOrder,
  submitting,
  error,
}: {
  cart: CartView;
  address: OrderAddress;
  guestEmail?: string;
  method: PaymentMethod;
  config: SiteConfig | null;
  coupon: AppliedCoupon | null;
  note: string;
  totals: Totals;
  cartUnavailable: boolean;
  onEditDelivery: () => void;
  onEditPayment: () => void;
  onPlaceOrder: () => void;
  submitting: boolean;
  error: string | null;
}) {
  const methodLabel =
    method === 'razorpay'
      ? config?.payments.mode === 'test'
        ? 'Razorpay secure checkout · test mode'
        : 'Razorpay secure checkout'
      : method === 'cod'
        ? `Cash on Delivery (COD · +${formatINR(totals.codFeePaise)} fee)`
        : 'Development test payment (no money moves)';

  return (
    <CheckoutPanel className="p-5 sm:p-6">
      <SectionHeading
        step="Step three"
        title="Review and place your order"
        description="Check the delivery details and payment method. The server recalculates stock, coupon, shipping and the final payable amount when you place the order."
      />

      <div className="mt-5 grid gap-3 sm:grid-cols-2">
        <div className="border border-line p-4">
          <div className="flex items-center justify-between gap-3">
            <h3 className="text-[10px] font-semibold uppercase tracking-[0.14em] text-muted">Delivery address</h3>
            <EditButton onClick={onEditDelivery} />
          </div>
          <p className="mt-2 text-[13px] font-medium text-forest">{address.fullName}</p>
          <p className="mt-1 text-[11.5px] leading-relaxed text-muted">
            {address.line1}
            {address.line2 ? `, ${address.line2}` : ''}
            <br />
            {address.city}, {address.state} {address.pincode}
            <br />
            +91 {address.phone}
            {guestEmail ? (
              <>
                <br />
                {guestEmail}
              </>
            ) : null}
          </p>
        </div>

        <div className="border border-line p-4">
          <div className="flex items-center justify-between gap-3">
            <h3 className="text-[10px] font-semibold uppercase tracking-[0.14em] text-muted">Payment</h3>
            <EditButton onClick={onEditPayment} />
          </div>
          <p className="mt-2 text-[13px] font-medium text-forest">{methodLabel}</p>
          <p className="mt-1 text-[11.5px] leading-relaxed text-muted">
            {method === 'razorpay'
              ? 'After the order is saved you will be asked to pay in Razorpay’s secure window. The order is confirmed only after server-side verification.'
              : method === 'cod'
                ? 'Your COD order is reviewed and confirmed by the Dear Hills team before dispatch via Shiprocket or Own Delivery. Pay on delivery.'
                : 'The order is saved first, then marked paid through the local development simulation. This order is a demo, not a real sale.'}
          </p>
        </div>
      </div>

      <div className="mt-4 border border-line">
        <div className="flex items-center justify-between gap-3 border-b border-line px-4 py-2.5">
          <h3 className="text-[10px] font-semibold uppercase tracking-[0.14em] text-muted">
            Items · {cart.itemCount}
          </h3>
          <Link
            to="/cart"
            className="text-[11px] text-muted underline decoration-line underline-offset-4 hover:text-forest"
          >
            Edit bag
          </Link>
        </div>
        <ul className="divide-y divide-line px-4">
          {cart.lines.map((line) => (
            <li key={line.productId} className="flex items-baseline justify-between gap-4 py-2.5 text-[12px]">
              <span className="min-w-0">
                <span className="block truncate text-forest">{line.name}</span>
                <span className="text-[10.5px] text-muted">
                  {line.sellerName} · Qty {line.quantity}
                </span>
              </span>
              <span className="shrink-0 tabular-nums text-forest">{formatINR(line.lineTotalPaise)}</span>
            </li>
          ))}
        </ul>
      </div>

      {coupon ? (
        <p className="mt-4 border border-forest/20 bg-forest/[0.04] px-4 py-2.5 text-[11.5px] text-forest">
          Coupon <span className="font-semibold">{coupon.code}</span> applied — {formatINR(totals.discountPaise)} off. It will
          be checked once more on the server.
        </p>
      ) : null}

      {note ? (
        <div className="mt-4 border-l-2 border-terra bg-paper px-4 py-3">
          <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-muted">Delivery instructions</p>
          <p className="mt-1 whitespace-pre-line text-[11.5px] leading-relaxed text-muted">{note}</p>
        </div>
      ) : null}

      <div className="mt-4 flex items-baseline justify-between border border-line bg-paper px-4 py-3">
        <span className="text-[12.5px] text-muted">Total payable</span>
        <span className="font-serif text-[26px] leading-none text-forest">{formatINR(totals.totalPaise)}</span>
      </div>

      {cartUnavailable ? (
        <div className="mt-4">
          <Alert tone="error" title="One or more items are no longer available">
            Return to your bag and remove or replace the unavailable item before placing the order.{' '}
            <Link to="/cart" className="underline underline-offset-2">
              Edit bag
            </Link>
          </Alert>
        </div>
      ) : null}

      {method === 'development' ? (
        <div className="mt-4">
          <Alert tone="warning" title="Development simulation">
            Placing this order creates a demonstration order. No payment provider is contacted, no money moves, and the order
            will be labelled as a demo. Do not use this for a real purchase.
          </Alert>
        </div>
      ) : null}

      {error ? (
        <div className="mt-4">
          <Alert tone="error">{error}</Alert>
        </div>
      ) : null}

      <div className="mt-6 flex flex-col-reverse items-stretch gap-3 border-t border-line pt-5 sm:flex-row sm:items-center sm:justify-between">
        <BackLink onClick={onEditPayment}>Payment method</BackLink>
        <div className="w-full sm:w-auto">
          <CheckoutAction
            type="button"
            onClick={onPlaceOrder}
            loading={submitting}
            disabled={cartUnavailable}
            fullWidth
          >
            {method === 'cod' ? 'Place COD order' : 'Place order'}
            <span className="opacity-70">·</span>
            <span className="tabular-nums">{formatINR(totals.totalPaise)}</span>
          </CheckoutAction>
        </div>
      </div>

      <p className="mt-3 text-[10px] leading-relaxed text-muted">
        By placing this order you accept our{' '}
        <Link to="/policies/terms" className="underline underline-offset-2 hover:text-forest">
          terms
        </Link>{' '}
        and{' '}
        <Link to="/policies/returns" className="underline underline-offset-2 hover:text-forest">
          returns policy
        </Link>
        .{' '}
        {method === 'cod'
          ? 'Your COD order is verified by our team before shipping via Shiprocket.'
          : 'Your order is confirmed after secure server payment verification.'}
      </p>
    </CheckoutPanel>
  );
}
