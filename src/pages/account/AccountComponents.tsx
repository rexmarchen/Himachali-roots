import { useState, type FormEvent, type ReactNode } from 'react';
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { formatINR, type AccountOverview, type OrderInvoiceView } from '@shared/types';
import { GoogleSignIn } from '@/components/GoogleSignIn';
import {
  Alert,
  Badge,
  Button,
  ErrorState,
  Field,
  Input,
  LinkButton,
  Modal,
  StatusBadge,
} from '@/components/ui';
import { ApiError, api, errorFields, errorMessage } from '@/lib/api';
import { formatDateTime, orderStatusLabel } from '@/lib/format';
import { useAuth, useCartCount } from '@/lib/session';
import { useToast } from '@/lib/toast';
import { usePageMeta } from '@/lib/usePageMeta';
import { useWishlist } from '@/lib/wishlist';

export type AccountIconName =
  | 'overview'
  | 'user'
  | 'orders'
  | 'track'
  | 'returns'
  | 'cancel'
  | 'heart'
  | 'clock'
  | 'bag'
  | 'tag'
  | 'mapPin'
  | 'creditCard'
  | 'shield'
  | 'key'
  | 'globe'
  | 'devices'
  | 'lock'
  | 'bell'
  | 'help'
  | 'message'
  | 'logout'
  | 'chevronDown'
  | 'download'
  | 'repeat'
  | 'external';

export function AccountIcon({
  name,
  className = 'h-4 w-4 shrink-0',
}: {
  name: AccountIconName;
  className?: string;
}) {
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
    case 'overview':
      return (
        <svg {...common}>
          <rect x="3" y="3" width="7" height="7" rx="1" />
          <rect x="14" y="3" width="7" height="7" rx="1" />
          <rect x="3" y="14" width="7" height="7" rx="1" />
          <rect x="14" y="14" width="7" height="7" rx="1" />
        </svg>
      );
    case 'user':
      return (
        <svg {...common}>
          <circle cx="12" cy="8" r="4" />
          <path d="M4 20a8 8 0 0 1 16 0" />
        </svg>
      );
    case 'orders':
      return (
        <svg {...common}>
          <path d="M3 7.5 12 3l9 4.5v9L12 21l-9-4.5v-9Z" />
          <path d="M12 12 21 7.5M12 12v9M12 12 3 7.5" />
        </svg>
      );
    case 'track':
      return (
        <svg {...common}>
          <path d="M3 6h11v9H3z" />
          <path d="M14 9h4l3 3v3h-7" />
          <circle cx="7.5" cy="17.5" r="2" />
          <circle cx="17.5" cy="17.5" r="2" />
        </svg>
      );
    case 'returns':
      return (
        <svg {...common}>
          <path d="M3 10h11a5 5 0 0 1 0 10H9" />
          <path d="m7 6-4 4 4 4" />
        </svg>
      );
    case 'cancel':
      return (
        <svg {...common}>
          <circle cx="12" cy="12" r="9" />
          <path d="m9 9 6 6m0-6-6 6" />
        </svg>
      );
    case 'heart':
      return (
        <svg {...common}>
          <path d="M12 20.5s-7-4.5-8.5-9.2C2.3 7.6 4.7 4 8.1 4c1.9 0 3.3 1 3.9 2.1C12.6 5 14 4 15.9 4c3.4 0 5.8 3.6 4.6 7.3-1.5 4.7-8.5 9.2-8.5 9.2Z" />
        </svg>
      );
    case 'clock':
      return (
        <svg {...common}>
          <circle cx="12" cy="12" r="9" />
          <path d="M12 7v5l3 2" />
        </svg>
      );
    case 'bag':
      return (
        <svg {...common}>
          <path d="M6 2 3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4Z" />
          <path d="M3 6h18M16 10a4 4 0 0 1-8 0" />
        </svg>
      );
    case 'tag':
      return (
        <svg {...common}>
          <path d="M12 3H5a2 2 0 0 0-2 2v7l8.6 8.6a2 2 0 0 0 2.8 0l5.2-5.2a2 2 0 0 0 0-2.8L12 3Z" />
          <circle cx="7.5" cy="7.5" r="1.2" />
        </svg>
      );
    case 'mapPin':
      return (
        <svg {...common}>
          <path d="M12 21s-6-5.3-6-10a6 6 0 1 1 12 0c0 4.7-6 10-6 10Z" />
          <circle cx="12" cy="11" r="2.2" />
        </svg>
      );
    case 'creditCard':
      return (
        <svg {...common}>
          <rect x="2" y="5" width="20" height="14" rx="2" />
          <path d="M2 10h20M6 15h4" />
        </svg>
      );
    case 'shield':
      return (
        <svg {...common}>
          <path d="M12 3 4 6.5v5.8c0 4.6 3.4 8.1 8 9.7 4.6-1.6 8-5.1 8-9.7V6.5L12 3Z" />
          <path d="m9 12 2 2 4-4" />
        </svg>
      );
    case 'key':
      return (
        <svg {...common}>
          <circle cx="7.5" cy="15.5" r="4.5" />
          <path d="m10.8 12.2 8.2-8.2m-3 3 2.5 2.5" />
        </svg>
      );
    case 'globe':
      return (
        <svg {...common}>
          <circle cx="12" cy="12" r="9" />
          <path d="M3.6 9h16.8M3.6 15h16.8M12 3a13 13 0 0 1 0 18M12 3a13 13 0 0 0 0 18" />
        </svg>
      );
    case 'devices':
      return (
        <svg {...common}>
          <rect x="3" y="4" width="14" height="10" rx="1.5" />
          <path d="M7 18h6M10 14v4M18 9h3v11h-5v-3" />
        </svg>
      );
    case 'lock':
      return (
        <svg {...common}>
          <rect x="4" y="10" width="16" height="10" rx="2" />
          <path d="M8 10V7a4 4 0 0 1 8 0v3" />
        </svg>
      );
    case 'bell':
      return (
        <svg {...common}>
          <path d="M18 8a6 6 0 1 0-12 0c0 7-3 8-3 8h18s-3-1-3-8Z" />
          <path d="M10.3 20a1.9 1.9 0 0 0 3.4 0" />
        </svg>
      );
    case 'help':
      return (
        <svg {...common}>
          <circle cx="12" cy="12" r="9" />
          <path d="M9.5 9.5a2.5 2.5 0 0 1 4.8.8c0 1.7-2.3 2.2-2.3 3.7m0 3h.01" />
        </svg>
      );
    case 'message':
      return (
        <svg {...common}>
          <path d="M4 5h16v11H8l-4 4V5Z" />
        </svg>
      );
    case 'logout':
      return (
        <svg {...common}>
          <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4M16 17l5-5-5-5M21 12H9" />
        </svg>
      );
    case 'chevronDown':
      return (
        <svg {...common}>
          <path d="m6 9 6 6 6-6" />
        </svg>
      );
    case 'download':
      return (
        <svg {...common}>
          <path d="M12 4v11m0 0-4-4m4 4 4-4M4 19h16" />
        </svg>
      );
    case 'repeat':
      return (
        <svg {...common}>
          <path d="m17 2 4 4-4 4M3 11V9a4 4 0 0 1 4-4h14M7 22l-4-4 4-4M21 13v2a4 4 0 0 1-4 4H3" />
        </svg>
      );
    case 'external':
      return (
        <svg {...common}>
          <path d="M14 4h6v6M10 14 20 4M18 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h5" />
        </svg>
      );
  }
}

export function AccountErrorBanner({ error, onRetry }: { error: unknown; onRetry: () => void }) {
  const { refresh } = useAuth();
  if (error instanceof ApiError && error.status === 401) {
    return (
      <Alert tone="warning" title="Your session has expired">
        <p>Please sign in again to continue viewing and managing your account.</p>
        <div className="mt-3 flex flex-wrap gap-2">
          <LinkButton to="/login?next=%2Faccount" size="sm">
            Sign in again
          </LinkButton>
          <Button size="sm" variant="ghost" onClick={() => void refresh()}>
            Recheck session
          </Button>
        </div>
      </Alert>
    );
  }
  if (error instanceof ApiError && error.status === 403) {
    return (
      <Alert tone="error" title="Permission denied">
        This action is not permitted for your account. Sign in with the owning customer account or contact support.
      </Alert>
    );
  }
  if (error instanceof ApiError && error.status === 0) {
    return (
      <ErrorState
        title="Network connection issue"
        body={error.message}
        onRetry={onRetry}
      />
    );
  }
  return <ErrorState body={errorMessage(error)} onRetry={onRetry} />;
}

export function AccountDashboardSkeleton() {
  return (
    <div className="space-y-6" aria-busy="true" aria-label="Loading account data">
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {[1, 2, 3, 4].map((i) => (
          <div key={i} className="h-24 rounded-lg border border-sand bg-surface shimmer" />
        ))}
      </div>
      <div className="h-64 rounded-lg border border-sand bg-surface shimmer" />
      <div className="grid gap-4 lg:grid-cols-2">
        <div className="h-48 rounded-lg border border-sand bg-surface shimmer" />
        <div className="h-48 rounded-lg border border-sand bg-surface shimmer" />
      </div>
    </div>
  );
}

export function CustomerAvatar({
  fullName,
  email,
  avatarUrl,
  sizeClass = 'h-14 w-14 text-lg',
}: {
  fullName: string;
  email: string;
  avatarUrl?: string | null;
  sizeClass?: string;
}) {
  const [imgFailed, setImgFailed] = useState(false);
  const initial = (fullName || email || 'D').trim().slice(0, 1).toUpperCase();
  if (avatarUrl && !imgFailed) {
    return (
      <img
        src={avatarUrl}
        alt={fullName || 'Customer portrait'}
        onError={() => setImgFailed(true)}
        className={`${sizeClass} shrink-0 rounded-full border border-sand object-cover bg-paper`}
      />
    );
  }
  return (
    <span
      className={`${sizeClass} inline-flex shrink-0 items-center justify-center rounded-full border border-forest/20 bg-forest text-paper font-serif font-medium`}
      aria-hidden
    >
      {initial}
    </span>
  );
}

export function InvoiceModal({
  orderNumber,
  open,
  onClose,
}: {
  orderNumber: string | null;
  open: boolean;
  onClose: () => void;
}) {
  const invoiceQuery = useQuery({
    queryKey: ['account-invoice', orderNumber],
    queryFn: () => api<{ invoice: OrderInvoiceView }>(`/account/orders/${encodeURIComponent(orderNumber ?? '')}/invoice`),
    enabled: open && Boolean(orderNumber),
    retry: false,
  });

  const downloadInvoiceText = (inv: OrderInvoiceView) => {
    const lines: string[] = [
      'DEAR HILLS — TAX & ORDER RECEIPT',
      `Invoice Number : ${inv.invoiceNumber}`,
      `Order Number   : ${inv.orderNumber}`,
      `Issued Date    : ${formatDateTime(inv.issuedAt)}`,
      `Status         : ${orderStatusLabel(inv.status)}`,
      `Payment Method : ${inv.paymentMethod === 'cod' ? 'Cash on Delivery' : 'Online Payment (Razorpay)'}`,
      `Payment Status : ${inv.paymentStatus ?? '—'}`,
      inv.providerPaymentId ? `Transaction ID : ${inv.providerPaymentId}` : '',
      '',
      'DELIVERY RECIPIENT',
      `${inv.shippingAddress.fullName} (${inv.billingEmail})`,
      `${inv.shippingAddress.line1}${inv.shippingAddress.line2 ? `, ${inv.shippingAddress.line2}` : ''}`,
      `${inv.shippingAddress.city}, ${inv.shippingAddress.state} ${inv.shippingAddress.pincode}`,
      `Phone: ${inv.shippingAddress.phone}`,
      '',
      'ITEMS',
    ].filter(Boolean);

    for (const sec of inv.sellerSections) {
      lines.push(`--- Seller: ${sec.sellerName} (${sec.reference}) ---`);
      for (const item of sec.items) {
        lines.push(
          `  * ${item.name}${item.variantLabel ? ` (${item.variantLabel})` : ''} [SKU: ${item.sku}] × ${item.quantity} @ ${formatINR(item.unitPricePaise)} = ${formatINR(item.lineSubtotalPaise)}`,
        );
      }
    }
    lines.push('');
    lines.push(`Subtotal      : ${formatINR(inv.subtotalPaise)}`);
    if (inv.discountPaise > 0) lines.push(`Discount      : -${formatINR(inv.discountPaise)}`);
    lines.push(`Shipping      : ${inv.shippingPaise > 0 ? formatINR(inv.shippingPaise) : 'Free'}`);
    if (inv.codFeePaise > 0) lines.push(`COD Fee       : ${formatINR(inv.codFeePaise)}`);
    if (inv.taxPaise > 0) lines.push(`Tax Included  : ${formatINR(inv.taxPaise)}`);
    lines.push(`TOTAL         : ${formatINR(inv.totalPaise)}`);

    const blob = new Blob([lines.join('\n')], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${inv.invoiceNumber}.txt`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={invoiceQuery.data ? `Invoice ${invoiceQuery.data.invoice.invoiceNumber}` : `Invoice · ${orderNumber ?? ''}`}
      wide
      footer={
        invoiceQuery.data ? (
          <>
            <Button variant="ghost" onClick={onClose}>
              Close
            </Button>
            <Button variant="secondary" onClick={() => downloadInvoiceText(invoiceQuery.data.invoice)}>
              <AccountIcon name="download" />
              Download receipt
            </Button>
            <Button onClick={() => window.print()}>Print / Save PDF</Button>
          </>
        ) : (
          <Button variant="ghost" onClick={onClose}>
            Close
          </Button>
        )
      }
    >
      {invoiceQuery.isLoading ? <AccountDashboardSkeleton /> : null}
      {invoiceQuery.isError ? (
        <AccountErrorBanner error={invoiceQuery.error} onRetry={() => void invoiceQuery.refetch()} />
      ) : null}
      {invoiceQuery.data ? (
        <div className="space-y-5 text-sm">
          <div className="flex flex-wrap items-start justify-between gap-4 border-b border-sand pb-4">
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-muted">Dear Hills Marketplace</p>
              <h3 className="mt-1 font-serif text-2xl text-forest">{invoiceQuery.data.invoice.invoiceNumber}</h3>
              <p className="mt-0.5 text-xs text-muted">
                Order {invoiceQuery.data.invoice.orderNumber} · Issued {formatDateTime(invoiceQuery.data.invoice.issuedAt)}
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              <StatusBadge
                status={invoiceQuery.data.invoice.status}
                label={orderStatusLabel(invoiceQuery.data.invoice.status)}
              />
              {invoiceQuery.data.invoice.paymentStatus ? (
                <Badge tone={invoiceQuery.data.invoice.paymentStatus === 'paid' ? 'forest' : 'sand'}>
                  {invoiceQuery.data.invoice.paymentStatus}
                </Badge>
              ) : null}
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="rounded border border-sand bg-paper/50 p-3.5 text-xs">
              <p className="font-semibold uppercase tracking-[0.12em] text-muted">Billed &amp; Delivered To</p>
              <p className="mt-1.5 font-semibold text-forest">{invoiceQuery.data.invoice.billingName}</p>
              <p className="mt-0.5 text-muted">
                {invoiceQuery.data.invoice.shippingAddress.line1}
                {invoiceQuery.data.invoice.shippingAddress.line2 ? `, ${invoiceQuery.data.invoice.shippingAddress.line2}` : ''}
              </p>
              <p className="text-muted">
                {invoiceQuery.data.invoice.shippingAddress.city}, {invoiceQuery.data.invoice.shippingAddress.state}{' '}
                {invoiceQuery.data.invoice.shippingAddress.pincode}
              </p>
              <p className="mt-1 text-muted">
                {invoiceQuery.data.invoice.shippingAddress.phone} · {invoiceQuery.data.invoice.billingEmail}
              </p>
            </div>
            <div className="rounded border border-sand bg-paper/50 p-3.5 text-xs">
              <p className="font-semibold uppercase tracking-[0.12em] text-muted">Payment Reference</p>
              <p className="mt-1.5 font-medium text-ink">
                {invoiceQuery.data.invoice.paymentMethod === 'cod' ? 'Cash on Delivery (COD)' : 'Online Checkout (Razorpay)'}
              </p>
              {invoiceQuery.data.invoice.providerPaymentId ? (
                <p className="mt-0.5 break-all font-mono text-[11px] text-muted">
                  ID: {invoiceQuery.data.invoice.providerPaymentId}
                </p>
              ) : null}
              {invoiceQuery.data.invoice.couponCode ? (
                <p className="mt-1 text-forest">Coupon applied: {invoiceQuery.data.invoice.couponCode}</p>
              ) : null}
            </div>
          </div>

          <div className="overflow-x-auto rounded border border-sand">
            <table className="w-full min-w-[460px] text-left text-xs">
              <thead className="border-b border-sand bg-paper text-[10.5px] uppercase tracking-[0.12em] text-muted">
                <tr>
                  <th className="px-3.5 py-2.5">Item</th>
                  <th className="px-3.5 py-2.5">Seller</th>
                  <th className="px-3.5 py-2.5 text-right">Qty</th>
                  <th className="px-3.5 py-2.5 text-right">Rate</th>
                  <th className="px-3.5 py-2.5 text-right">Amount</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-sand bg-surface">
                {invoiceQuery.data.invoice.sellerSections.flatMap((sec) =>
                  sec.items.map((item, idx) => (
                    <tr key={`${sec.reference}-${item.sku}-${idx}`}>
                      <td className="px-3.5 py-2.5">
                        <p className="font-medium text-ink">{item.name}</p>
                        <p className="text-[11px] text-muted">
                          SKU {item.sku}
                          {item.variantLabel ? ` · ${item.variantLabel}` : ''}
                        </p>
                      </td>
                      <td className="px-3.5 py-2.5 text-muted">{sec.sellerName}</td>
                      <td className="px-3.5 py-2.5 text-right tabular-nums">{item.quantity}</td>
                      <td className="px-3.5 py-2.5 text-right tabular-nums">{formatINR(item.unitPricePaise)}</td>
                      <td className="px-3.5 py-2.5 text-right font-medium text-ink tabular-nums">
                        {formatINR(item.lineSubtotalPaise)}
                      </td>
                    </tr>
                  )),
                )}
              </tbody>
            </table>
          </div>

          <div className="ml-auto max-w-xs space-y-1.5 text-xs">
            <div className="flex justify-between text-muted">
              <span>Items subtotal</span>
              <span className="tabular-nums">{formatINR(invoiceQuery.data.invoice.subtotalPaise)}</span>
            </div>
            {invoiceQuery.data.invoice.discountPaise > 0 ? (
              <div className="flex justify-between text-forest">
                <span>Discount</span>
                <span className="tabular-nums">−{formatINR(invoiceQuery.data.invoice.discountPaise)}</span>
              </div>
            ) : null}
            <div className="flex justify-between text-muted">
              <span>Shipping</span>
              <span className="tabular-nums">
                {invoiceQuery.data.invoice.shippingPaise ? formatINR(invoiceQuery.data.invoice.shippingPaise) : 'Free'}
              </span>
            </div>
            {invoiceQuery.data.invoice.codFeePaise > 0 ? (
              <div className="flex justify-between text-muted">
                <span>COD handling fee</span>
                <span className="tabular-nums">{formatINR(invoiceQuery.data.invoice.codFeePaise)}</span>
              </div>
            ) : null}
            {invoiceQuery.data.invoice.taxPaise > 0 ? (
              <div className="flex justify-between text-muted">
                <span>Taxes included</span>
                <span className="tabular-nums">{formatINR(invoiceQuery.data.invoice.taxPaise)}</span>
              </div>
            ) : null}
            <div className="flex justify-between border-t border-sand pt-2 text-sm font-semibold text-forest">
              <span>Grand total</span>
              <span className="tabular-nums">{formatINR(invoiceQuery.data.invoice.totalPaise)}</span>
            </div>
          </div>
        </div>
      ) : null}
    </Modal>
  );
}

/**
 * Guest experience rendered cleanly when an unauthenticated customer opens any `/account*` URL,
 * supporting both email/password & Google authentication while preserving exact intended route.
 */
export function AccountGuestGate() {
  const location = useLocation();
  const navigate = useNavigate();
  const { config, refresh } = useAuth();
  const { guestItems, removeGuestItem } = useWishlist();
  const queryClient = useQueryClient();
  const toast = useToast();
  const showGuestWishlist = location.pathname.startsWith('/account/wishlist') && guestItems.length > 0;

  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [fullName, setFullName] = useState('');
  const [acceptedTerms, setAcceptedTerms] = useState(false);
  const [challengeToken, setChallengeToken] = useState<string | null>(null);
  const [mfaCode, setMfaCode] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [fields, setFields] = useState<Record<string, string>>({});

  const intended = `${location.pathname}${location.search}${location.hash}`;

  const onAuthed = async (msg: string) => {
    await Promise.all([
      queryClient.invalidateQueries({ queryKey: ['session'] }),
      queryClient.invalidateQueries({ queryKey: ['cart'] }),
      queryClient.invalidateQueries({ queryKey: ['account'] }),
    ]);
    await refresh();
    toast.push(msg);
    navigate(intended, { replace: true });
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError(null);
    setFields({});
    try {
      if (challengeToken) {
        await api('/auth/mfa/verify', { method: 'POST', body: { challengeToken, code: mfaCode } });
        await onAuthed('Signed in.');
        return;
      }
      if (mode === 'login') {
        const res = await api<{ mfaRequired?: boolean; challengeToken?: string }>('/auth/login', {
          method: 'POST',
          body: { email, password },
        });
        if (res.mfaRequired && res.challengeToken) {
          setChallengeToken(res.challengeToken);
          setPassword('');
          return;
        }
        await onAuthed('Welcome back to Dear Hills.');
      } else {
        if (!acceptedTerms) {
          setError('Please accept the Dear Hills terms to create an account.');
          setBusy(false);
          return;
        }
        await api('/auth/register', {
          method: 'POST',
          body: { fullName, email, password, acceptedTerms: true, marketingConsent: false },
        });
        await onAuthed('Account created.');
      }
    } catch (err) {
      setError(errorMessage(err));
      setFields(errorFields(err));
    } finally {
      setBusy(false);
    }
  };

  const handleGoogle = async (credential: string) => {
    setError(null);
    const res = await api<{ linkingRequired?: boolean; mfaRequired?: boolean }>('/auth/google', {
      method: 'POST',
      body: { credential },
    });
    if (res.linkingRequired || res.mfaRequired) {
      navigate(`/login?next=${encodeURIComponent(intended)}`);
      return;
    }
    await onAuthed('Signed in with Google.');
  };

  usePageMeta({ title: 'Sign in to your account · Dear Hills', noindex: true });

  return (
    <div className="mx-auto max-w-5xl px-4 py-10 sm:px-6 lg:px-8 lg:py-14 space-y-8">
      {showGuestWishlist ? (
        <div className="rounded-xl border border-[#EBD6B8] bg-[#FFF9F0] p-6 shadow-xs">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#EBD6B8] pb-4">
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-[#C76B46]">Saved on this device</p>
              <h2 className="mt-1 font-serif text-2xl text-[#103C2F]">
                Your Wishlist ({guestItems.length} {guestItems.length === 1 ? 'item' : 'items'})
              </h2>
            </div>
            <p className="text-xs text-[#52635C]">Sign in below to sync your wishlist across sessions and devices.</p>
          </div>
          <div className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {guestItems.map((item) => (
              <div key={item.productId} className="flex items-center gap-3 rounded-lg border border-[#EBD6B8] bg-white p-3">
                <Link to={`/shop/${item.slug}`} className="h-16 w-16 shrink-0 overflow-hidden rounded-md bg-[#F8F0E5]">
                  {item.imageUrl ? (
                    <img src={item.imageUrl} alt={item.imageAlt ?? item.name} className="h-full w-full object-cover" />
                  ) : null}
                </Link>
                <div className="min-w-0 flex-1">
                  <Link to={`/shop/${item.slug}`} className="line-clamp-2 font-serif text-[15px] text-[#103C2F] hover:text-[#C76B46]">
                    {item.name}
                  </Link>
                  <p className="mt-0.5 text-xs font-semibold text-[#103C2F]">{formatINR(item.pricePaise)}</p>
                  <button
                    type="button"
                    onClick={() => removeGuestItem(item.productId)}
                    className="mt-1 text-[11px] font-medium text-[#52635C] underline underline-offset-2 hover:text-[#C76B46]"
                  >
                    Remove
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      ) : null}
      <div className="grid gap-8 rounded-lg border border-sand bg-surface p-6 shadow-xs sm:p-8 lg:grid-cols-[1.05fr_0.95fr]">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-terra">Customer account</p>
          <h1 className="mt-2 font-serif text-3xl text-forest sm:text-4xl">
            {mode === 'login' ? 'Sign in to continue' : 'Create your Dear Hills account'}
          </h1>
          <p className="mt-2 text-sm leading-relaxed text-muted">
            Sign in to view your orders, track shipments across Himalayan makers, download invoices, manage saved
            addresses, request returns, and contact customer support.
          </p>

          <ul className="mt-6 space-y-3 border-t border-sand pt-6 text-xs text-ink/85">
            {[
              { icon: 'track' as const, title: 'Live order tracking', body: 'Courier tracking IDs and split-shipment timelines.' },
              { icon: 'returns' as const, title: 'Returns & refunds', body: '7-day eligible returns and transparent refund progress.' },
              { icon: 'mapPin' as const, title: 'Saved delivery addresses', body: 'Home and Work addresses verified for faster checkout.' },
              { icon: 'shield' as const, title: 'Protected account security', body: 'Session control, password tools, and two-step verification.' },
            ].map((item) => (
              <li key={item.title} className="flex items-start gap-3">
                <span className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded border border-sand bg-paper text-forest">
                  <AccountIcon name={item.icon} className="h-3.5 w-3.5" />
                </span>
                <div>
                  <p className="font-semibold text-forest">{item.title}</p>
                  <p className="text-muted">{item.body}</p>
                </div>
              </li>
            ))}
          </ul>
        </div>

        <div className="rounded border border-sand bg-paper/45 p-5 sm:p-6">
          <div className="mb-5 grid grid-cols-2 rounded border border-sand bg-surface p-1 text-xs font-semibold">
            <button
              type="button"
              onClick={() => {
                setMode('login');
                setChallengeToken(null);
                setError(null);
              }}
              className={`min-h-10 rounded-sm transition-colors ${mode === 'login' ? 'bg-forest text-paper' : 'text-muted hover:text-ink'}`}
            >
              Sign in
            </button>
            <button
              type="button"
              onClick={() => {
                setMode('register');
                setChallengeToken(null);
                setError(null);
              }}
              className={`min-h-10 rounded-sm transition-colors ${mode === 'register' ? 'bg-forest text-paper' : 'text-muted hover:text-ink'}`}
            >
              Create account
            </button>
          </div>

          {error ? <div className="mb-4"><Alert tone="error">{error}</Alert></div> : null}

          <form onSubmit={handleSubmit} className="space-y-4">
            {challengeToken ? (
              <Field label="6-digit authenticator code" required>
                <Input
                  inputMode="numeric"
                  maxLength={6}
                  required
                  value={mfaCode}
                  onChange={(e) => setMfaCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
                />
              </Field>
            ) : (
              <>
                {mode === 'register' ? (
                  <Field label="Full name" required error={fields.fullName}>
                    <Input required value={fullName} onChange={(e) => setFullName(e.target.value)} autoComplete="name" />
                  </Field>
                ) : null}
                <Field label="Email address" required error={fields.email}>
                  <Input type="email" required value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="email" />
                </Field>
                <Field
                  label="Password"
                  required
                  hint={mode === 'register' ? '10+ chars, letters & numbers' : undefined}
                  error={fields.password}
                >
                  <Input
                    type="password"
                    required
                    minLength={mode === 'register' ? 10 : 1}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    autoComplete={mode === 'register' ? 'new-password' : 'current-password'}
                  />
                </Field>
                {mode === 'login' ? (
                  <div className="text-right text-xs">
                    <Link to="/forgot-password" className="text-forest underline underline-offset-2 hover:text-terra">
                      Forgot password?
                    </Link>
                  </div>
                ) : (
                  <label className="flex items-start gap-2 text-xs text-muted">
                    <input
                      type="checkbox"
                      checked={acceptedTerms}
                      onChange={(e) => setAcceptedTerms(e.target.checked)}
                      className="mt-0.5 accent-forest"
                    />
                    <span>
                      I agree to the{' '}
                      <Link to="/policies/terms" className="text-forest underline">
                        Terms of Service
                      </Link>{' '}
                      and{' '}
                      <Link to="/policies/privacy" className="text-forest underline">
                        Privacy Policy
                      </Link>
                      .
                    </span>
                  </label>
                )}
              </>
            )}

            <Button type="submit" loading={busy} className="w-full">
              {challengeToken ? 'Verify & continue' : mode === 'login' ? 'Sign in to account' : 'Create account'}
            </Button>
          </form>

          {config?.googleEnabled && config.googleClientId && !challengeToken ? (
            <div className="mt-5 border-t border-sand pt-4">
              <p className="mb-3 text-center text-[11px] uppercase tracking-[0.14em] text-muted">Or continue with</p>
              <GoogleSignIn clientId={config.googleClientId} onCredential={handleGoogle} />
            </div>
          ) : null}
        </div>
      </div>
    </div>
  );
}

interface SidebarNavItem {
  label: string;
  to: string;
  icon: AccountIconName;
  end?: boolean;
  badge?: number;
  externalSearchMatch?: string;
}

interface SidebarSection {
  heading: string;
  items: SidebarNavItem[];
}

export function AccountLayout() {
  const { user, loading, signOut } = useAuth();
  const cartCount = useCartCount();
  const location = useLocation();
  const navigate = useNavigate();
  const [mobileNavOpen, setMobileNavOpen] = useState(false);

  const overview = useQuery({
    queryKey: ['account'],
    queryFn: () => api<AccountOverview>('/account'),
    enabled: Boolean(user),
    staleTime: 20_000,
  });

  usePageMeta({ title: 'Your Account · Dear Hills', noindex: true });

  if (loading) {
    return (
      <div className="mx-auto max-w-[88rem] px-4 py-8 sm:px-6 lg:px-8">
        <AccountDashboardSkeleton />
      </div>
    );
  }

  if (!user) {
    return <AccountGuestGate />;
  }

  const unreadCount = overview.data?.counts.unreadNotifications ?? 0;

  const sections: SidebarSection[] = [
    {
      heading: 'MY ACCOUNT',
      items: [
        { label: 'Account Overview', to: '/account', icon: 'overview', end: true },
        { label: 'Personal Information', to: '/account/profile', icon: 'user' },
      ],
    },
    {
      heading: 'ORDERS',
      items: [
        { label: 'My Orders', to: '/account/orders', icon: 'orders', end: true },
        { label: 'Track Orders', to: '/account/track', icon: 'track' },
        { label: 'Returns & Refunds', to: '/account/returns', icon: 'returns' },
        {
          label: 'Cancelled Orders',
          to: '/account/orders?status=cancelled',
          icon: 'cancel',
          externalSearchMatch: '?status=cancelled',
        },
      ],
    },
    {
      heading: 'SHOPPING',
      items: [
        { label: 'My Wishlist', to: '/account/wishlist', icon: 'heart', badge: overview.data?.counts.wishlist },
        { label: 'Recently Viewed', to: '/account/recently-viewed', icon: 'clock' },
        { label: 'My Bag', to: '/cart', icon: 'bag', badge: cartCount },
        { label: 'Coupons & Offers', to: '/account/coupons', icon: 'tag' },
      ],
    },
    {
      heading: 'MY DETAILS',
      items: [
        { label: 'Saved Addresses', to: '/account/addresses', icon: 'mapPin' },
        { label: 'Payments', to: '/account/payments', icon: 'creditCard' },
      ],
    },
    {
      heading: 'ACCOUNT SECURITY',
      items: [
        { label: 'Login & Security', to: '/account/security', icon: 'shield', end: true },
        { label: 'Change Password', to: '/account/security#password', icon: 'key' },
        { label: 'Google Connections', to: '/account/security#connections', icon: 'globe' },
        { label: 'Manage Sessions', to: '/account/security#sessions', icon: 'devices' },
        { label: 'Privacy Settings', to: '/account/security#privacy', icon: 'lock' },
      ],
    },
    {
      heading: 'SUPPORT',
      items: [
        { label: 'Notifications', to: '/account/notifications', icon: 'bell', badge: unreadCount },
        { label: 'Help Centre', to: '/account/support', icon: 'help', end: true },
        { label: 'Contact Support', to: '/account/support#new-ticket', icon: 'message' },
        { label: 'FAQs', to: '/account/support#faqs', icon: 'help' },
      ],
    },
  ];

  const isNavItemActive = (item: SidebarNavItem, routerIsActive: boolean): boolean => {
    const [basePath, hashPart] = item.to.split('#');
    if (hashPart) {
      return location.pathname === basePath && location.hash === `#${hashPart}`;
    }
    if (item.externalSearchMatch) {
      return (
        location.pathname === '/account/orders' &&
        new URLSearchParams(location.search).get('status') === 'cancelled'
      );
    }
    if (item.to === '/account/orders') {
      return (
        (location.pathname === '/account/orders' &&
          new URLSearchParams(location.search).get('status') !== 'cancelled') ||
        location.pathname.startsWith('/account/orders/')
      );
    }
    if (item.to === '/account/returns') {
      return location.pathname === '/account/returns' || location.pathname === '/account/requests';
    }
    if (item.to === '/account/security') {
      return location.pathname === '/account/security' && !location.hash;
    }
    if (item.to === '/account/support') {
      return location.pathname === '/account/support' && !location.hash;
    }
    return routerIsActive;
  };

  const renderSidebarList = (onNavigate?: () => void): ReactNode => (
    <div className="space-y-5">
      {sections.map((section) => (
        <div key={section.heading}>
          <p className="px-3 text-[10px] font-bold uppercase tracking-[0.16em] text-muted">{section.heading}</p>
          <ul className="mt-1.5 space-y-0.5">
            {section.items.map((item) => {
              const targetPath = item.to.split('?')[0].split('#')[0];
              return (
                <li key={item.to}>
                  <NavLink
                    to={item.to}
                    end={item.end}
                    onClick={onNavigate}
                    className={({ isActive }) => {
                      const active = isNavItemActive(item, isActive) || (Boolean(item.externalSearchMatch) && location.pathname + location.search === item.to);
                      return `flex min-h-10 items-center justify-between gap-2 rounded-md border-l-2 px-3 py-2 text-[13px] transition-colors ${
                        active && targetPath === location.pathname
                          ? 'border-terra bg-forest text-paper font-medium shadow-2xs'
                          : 'border-transparent text-ink/85 hover:bg-paper hover:text-forest'
                      }`;
                    }}
                  >
                    <span className="flex min-w-0 items-center gap-2.5">
                      <AccountIcon name={item.icon} className="h-4 w-4 shrink-0" />
                      <span className="truncate">{item.label}</span>
                    </span>
                    {typeof item.badge === 'number' && item.badge > 0 ? (
                      <span className="inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-butter px-1.5 text-[10.5px] font-semibold text-forest tabular-nums">
                        {item.badge}
                      </span>
                    ) : null}
                  </NavLink>
                </li>
              );
            })}
          </ul>
        </div>
      ))}
      <div className="border-t border-sand pt-3">
        <button
          type="button"
          onClick={async () => {
            onNavigate?.();
            await signOut();
            navigate('/account');
          }}
          className="flex min-h-11 w-full items-center gap-2.5 rounded-md px-3 py-2 text-left text-[13px] font-medium text-[#9b3d2d] transition-colors hover:bg-[#f8e9e5]"
        >
          <AccountIcon name="logout" className="h-4 w-4 shrink-0" />
          <span>Logout</span>
        </button>
      </div>
    </div>
  );

  const profileAvatar = overview.data?.profile.avatarUrl ?? user?.avatarUrl ?? null;
  const displayName = overview.data?.profile.fullName || user?.fullName || 'Customer Account';

  return (
    <div className="bg-paper/65 min-h-[75vh]">
      <div className="mx-auto max-w-[88rem] px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
        {/* Compact Account Identity Bar — utility-first, no oversized hero */}
        <div className="flex flex-col gap-4 rounded-lg border border-sand bg-surface px-5 py-4 shadow-2xs sm:flex-row sm:items-center sm:justify-between">
          <div className="flex min-w-0 items-center gap-3.5">
            <CustomerAvatar fullName={displayName} email={user?.email ?? ''} avatarUrl={profileAvatar} />
            <div className="min-w-0">
              <p className="text-[10.5px] font-bold uppercase tracking-[0.16em] text-terra">Dear Hills Customer Portal</p>
              <p className="truncate font-serif text-xl text-forest sm:text-2xl">{displayName}</p>
              <p className="truncate text-xs text-muted">{user?.email}</p>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {user?.emailVerified ? <Badge tone="forest">Verified email</Badge> : <Badge tone="terra">Unverified email</Badge>}
            {user?.mfaEnabled ? <Badge tone="forest">2FA active</Badge> : null}
            {user?.roles.includes('seller') ? (
              <LinkButton to="/seller" size="sm" variant="secondary">
                Seller Studio
              </LinkButton>
            ) : null}
            {user?.roles.includes('admin') ? (
              <LinkButton to="/admin" size="sm" variant="secondary">
                Admin Console
              </LinkButton>
            ) : null}
          </div>
        </div>

        {/* Mobile Quick Bar + Collapsible Sidebar Navigation */}
        <div className="mt-4 lg:hidden">
          <div className="flex items-center justify-between gap-2 rounded-lg border border-sand bg-surface px-4 py-2.5">
            <button
              type="button"
              onClick={() => setMobileNavOpen((prev) => !prev)}
              aria-expanded={mobileNavOpen}
              className="flex min-h-10 items-center gap-2 text-xs font-semibold text-forest"
            >
              <AccountIcon name="overview" className="h-4 w-4" />
              <span>Account Menu</span>
              <AccountIcon name="chevronDown" className={`h-4 w-4 transition-transform ${mobileNavOpen ? 'rotate-180' : ''}`} />
            </button>
            <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar">
              {[
                { label: 'Overview', to: '/account' },
                { label: 'Orders', to: '/account/orders' },
                { label: 'Wishlist', to: '/account/wishlist' },
                { label: 'Support', to: '/account/support' },
              ].map((quick) => (
                <Link
                  key={quick.to}
                  to={quick.to}
                  className="shrink-0 rounded-full border border-sand bg-paper px-3 py-1.5 text-[11px] font-medium text-forest"
                >
                  {quick.label}
                </Link>
              ))}
            </div>
          </div>
          {mobileNavOpen ? (
            <nav aria-label="Account sections mobile" className="mt-2 rounded-lg border border-sand bg-surface p-3 shadow-sm">
              {renderSidebarList(() => setMobileNavOpen(false))}
            </nav>
          ) : null}
        </div>

        {/* Desktop Two-Column Dashboard Shell */}
        <div className="mt-6 grid gap-6 lg:grid-cols-[260px_minmax(0,1fr)] lg:items-start">
          <aside className="hidden lg:block lg:sticky lg:top-24 rounded-lg border border-sand bg-surface p-3 shadow-2xs">
            <nav aria-label="Account sections">{renderSidebarList()}</nav>
          </aside>
          <main className="min-w-0">
            <Outlet />
          </main>
        </div>
      </div>
    </div>
  );
}
