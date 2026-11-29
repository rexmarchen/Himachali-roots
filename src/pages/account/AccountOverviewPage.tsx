import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import {
  formatINR,
  type AccountNotificationItem,
  type AccountOrderSummary,
  type AccountOverview,
  type AccountSessionView,
  type Address,
  type Paged,
  type RecentlyViewedProduct,
} from '@shared/types';
import {
  Alert,
  Badge,
  Button,
  EmptyState,
  LinkButton,
  StatusBadge,
} from '@/components/ui';
import { api, errorMessage } from '@/lib/api';
import { formatDate, formatDateTime, orderStatusLabel, relativeDate } from '@/lib/format';
import { useToast } from '@/lib/toast';
import { usePageMeta } from '@/lib/usePageMeta';
import {
  AccountDashboardSkeleton,
  AccountErrorBanner,
  AccountIcon,
  CustomerAvatar,
  InvoiceModal,
} from '@/pages/account/AccountComponents';

interface WishlistItemSummary {
  productId: string;
  slug: string;
  name: string;
  pricePaise: number;
  imageUrl: string | null;
  imageAlt: string | null;
  sellerName: string;
  stock: number;
  available: boolean;
  variantId?: string | null;
  variantLabel?: string | null;
}

export function AccountOverviewPage() {
  const { push } = useToast();
  const qc = useQueryClient();

  usePageMeta({ title: 'Account Overview · Dear Hills', noindex: true });

  const [invoiceOrder, setInvoiceOrder] = useState<string | null>(null);
  const [buyAgainBusy, setBuyAgainBusy] = useState<string | null>(null);
  const [resendBusy, setResendBusy] = useState(false);
  const [resendPreviewUrl, setResendPreviewUrl] = useState<string | null>(null);

  const overviewQuery = useQuery({
    queryKey: ['account'],
    queryFn: () => api<AccountOverview>('/account'),
  });

  const recentOrdersQuery = useQuery({
    queryKey: ['account-orders', { page: 1, pageSize: 5, q: '', status: 'all', range: 'all', sort: 'newest' }],
    queryFn: () => api<Paged<AccountOrderSummary>>('/account/orders?page=1&pageSize=5&sort=newest'),
  });

  const addressesQuery = useQuery({
    queryKey: ['addresses'],
    queryFn: () => api<{ addresses: Address[] }>('/account/addresses'),
  });

  const notificationsQuery = useQuery({
    queryKey: ['account-notifications', 'all'],
    queryFn: () => api<{ notifications: AccountNotificationItem[]; unreadCount: number }>('/account/notifications?category=all'),
  });

  const recentlyViewedQuery = useQuery({
    queryKey: ['account-recently-viewed'],
    queryFn: () => api<{ items: RecentlyViewedProduct[] }>('/account/recently-viewed'),
  });

  const wishlistQuery = useQuery({
    queryKey: ['wishlist'],
    queryFn: () => api<{ items: WishlistItemSummary[] }>('/account/wishlist'),
  });

  const sessionsQuery = useQuery({
    queryKey: ['account-sessions'],
    queryFn: () => api<{ sessions: AccountSessionView[]; activity: { id: string; label: string; createdAt: string; ipMasked: string | null }[] }>('/account/sessions'),
  });

  if (overviewQuery.isLoading) return <AccountDashboardSkeleton />;
  if (overviewQuery.isError || !overviewQuery.data) {
    return <AccountErrorBanner error={overviewQuery.error} onRetry={() => void overviewQuery.refetch()} />;
  }

  const { profile, counts } = overviewQuery.data;
  const recentOrders = recentOrdersQuery.data?.items ?? [];
  const addresses = addressesQuery.data?.addresses ?? [];
  const notifications = (notificationsQuery.data?.notifications ?? []).slice(0, 4);
  const recentlyViewed = (recentlyViewedQuery.data?.items ?? []).slice(0, 4);
  const wishlistItems = (wishlistQuery.data?.items ?? []).slice(0, 3);
  const recentActivity = (sessionsQuery.data?.activity ?? []).slice(0, 3);
  const activeSessionsCount = sessionsQuery.data?.sessions.length ?? 0;

  const memberYear = profile.createdAt ? new Date(profile.createdAt).getFullYear() : null;

  const handleResendVerification = async () => {
    setResendBusy(true);
    try {
      const res = await api<{ ok: boolean; message?: string; devVerifyUrl?: string }>('/auth/resend-verification', {
        method: 'POST',
      });
      push(res.message ?? 'Verification link sent.', 'success');
      if (res.devVerifyUrl) setResendPreviewUrl(res.devVerifyUrl);
    } catch (err) {
      push(errorMessage(err), 'error');
    } finally {
      setResendBusy(false);
    }
  };

  const handleBuyAgain = async (orderNumber: string) => {
    setBuyAgainBusy(orderNumber);
    try {
      const res = await api<{
        ok: boolean;
        addedCount: number;
        skipped: Array<{ name: string; reason: string }>;
      }>(`/account/orders/${encodeURIComponent(orderNumber)}/buy-again`, { method: 'POST' });
      await qc.invalidateQueries({ queryKey: ['cart'] });
      if (res.addedCount > 0) {
        push(`Added ${res.addedCount} item${res.addedCount > 1 ? 's' : ''} to your bag.${res.skipped.length > 0 ? ` (${res.skipped.length} unavailable skipped)` : ''}`, 'success');
      } else {
        push(res.skipped[0]?.reason ?? 'None of the items in this order currently have stock.', 'info');
      }
    } catch (err) {
      push(errorMessage(err), 'error');
    } finally {
      setBuyAgainBusy(null);
    }
  };

  const summaryCards = [
    {
      label: 'Total Orders',
      value: counts.orders,
      hint: counts.orders === 0 ? 'No orders placed yet' : 'Across all makers',
      to: '/account/orders',
      icon: 'orders' as const,
      accent: 'text-forest',
    },
    {
      label: 'Active Orders',
      value: counts.activeOrders ?? 0,
      hint: (counts.activeOrders ?? 0) > 0 ? 'Track live progress' : 'All orders completed',
      to: '/account/track',
      icon: 'track' as const,
      accent: 'text-forest',
    },
    {
      label: 'Wishlist Items',
      value: counts.wishlist,
      hint: 'Saved for later',
      to: '/account/wishlist',
      icon: 'heart' as const,
      accent: 'text-terra',
    },
    {
      label: 'Saved Addresses',
      value: counts.addresses,
      hint: addresses.some((a) => a.isDefault) ? 'Default delivery set' : 'Add a checkout address',
      to: '/account/addresses',
      icon: 'mapPin' as const,
      accent: 'text-forest',
    },
  ];

  const sortedAddresses = [...addresses].sort((a, b) => Number(b.isDefault) - Number(a.isDefault)).slice(0, 2);

  return (
    <div className="space-y-6">
      {/* Compact Account Header / Profile Summary Card */}
      <section className="rounded-lg border border-sand bg-surface p-5 shadow-xs sm:p-6">
        <div className="flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex min-w-0 items-center gap-4">
            <CustomerAvatar
              fullName={profile.fullName}
              email={profile.email}
              avatarUrl={profile.avatarUrl}
              sizeClass="h-16 w-16 text-xl"
            />
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="truncate font-serif text-2xl font-medium text-forest sm:text-3xl">
                  {profile.fullName || 'Dear Hills Customer'}
                </h1>
                {memberYear ? (
                  <span className="rounded border border-sand bg-paper px-2 py-0.5 text-[11px] font-medium text-muted">
                    Member since {memberYear}
                  </span>
                ) : null}
              </div>

              <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs text-ink/85">
                <span className="inline-flex flex-wrap items-center gap-1.5 break-all">
                  <span className="text-muted">Email:</span>
                  <strong className="font-medium text-ink">{profile.email}</strong>
                  {profile.emailVerified ? (
                    <Badge tone="forest">Verified</Badge>
                  ) : (
                    <Badge tone="terra">Unverified</Badge>
                  )}
                </span>

                <span className="inline-flex flex-wrap items-center gap-1.5">
                  <span className="text-muted">Mobile:</span>
                  {profile.phone ? (
                    <>
                      <strong className="font-medium text-ink">{profile.phone}</strong>
                      <Badge tone="neutral">On file</Badge>
                    </>
                  ) : (
                    <span className="text-muted">Not added</span>
                  )}
                </span>
              </div>

              {profile.pendingEmail ? (
                <p className="mt-1.5 text-xs text-terra">
                  Email change pending confirmation for <strong>{profile.pendingEmail}</strong>. Check that inbox.
                </p>
              ) : null}
            </div>
          </div>

          <div className="flex shrink-0 flex-wrap items-center gap-2">
            {!profile.emailVerified ? (
              <Button size="sm" variant="secondary" loading={resendBusy} onClick={handleResendVerification}>
                Verify email
              </Button>
            ) : null}
            <LinkButton to="/account/profile" size="sm">
              Edit Profile
            </LinkButton>
            <LinkButton to="/account/security" size="sm" variant="ghost">
              Security
            </LinkButton>
          </div>
        </div>

        {resendPreviewUrl ? (
          <div className="mt-4">
            <Alert tone="info" title="Email confirmation preview link">
              <p className="break-all text-xs">
                Open to verify:{' '}
                <a href={resendPreviewUrl} className="font-semibold underline">
                  {resendPreviewUrl}
                </a>
              </p>
            </Alert>
          </div>
        ) : null}
      </section>

      {profile.deletionRequestedAt ? (
        <Alert tone="warning" title="Account deletion request recorded">
          Submitted on {formatDateTime(profile.deletionRequestedAt)}. Outstanding orders and returns must settle before closure.{' '}
          <Link to="/account/support" className="font-semibold underline">
            Contact support to cancel this request
          </Link>
          .
        </Alert>
      ) : null}

      {/* 4 Real Quick Summary Cards */}
      <section aria-label="Account summary" className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {summaryCards.map((card) => (
          <Link
            key={card.label}
            to={card.to}
            className="group rounded-lg border border-sand bg-surface p-4 transition-all hover:border-forest/40 hover:shadow-xs"
          >
            <div className="flex items-center justify-between gap-2">
              <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-muted">{card.label}</p>
              <span className={`${card.accent} opacity-80 group-hover:opacity-100`}>
                <AccountIcon name={card.icon} className="h-4 w-4" />
              </span>
            </div>
            <p className="mt-2 font-serif text-3xl font-medium text-forest">{card.value}</p>
            <p className="mt-1 truncate text-xs text-muted group-hover:text-forest">{card.hint} →</p>
          </Link>
        ))}
      </section>

      {/* Recent Orders Table */}
      <section className="rounded-lg border border-sand bg-surface shadow-xs">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-sand px-5 py-4">
          <div>
            <h2 className="font-serif text-2xl text-forest">Recent Orders</h2>
            <p className="text-xs text-muted">Latest purchases, invoices, shipment tracking and returns</p>
          </div>
          <div className="flex items-center gap-2">
            <LinkButton to="/account/track" variant="ghost" size="sm">
              Track shipments
            </LinkButton>
            <LinkButton to="/account/orders" variant="secondary" size="sm">
              View All Orders
            </LinkButton>
          </div>
        </div>

        {recentOrdersQuery.isLoading ? (
          <div className="p-5">
            <div className="h-32 rounded border border-sand bg-paper/40 shimmer" />
          </div>
        ) : recentOrdersQuery.isError ? (
          <div className="p-5">
            <AccountErrorBanner error={recentOrdersQuery.error} onRetry={() => void recentOrdersQuery.refetch()} />
          </div>
        ) : recentOrders.length === 0 ? (
          <div className="p-6">
            <EmptyState
              eyebrow="No orders yet"
              title="You have not placed any orders"
              body="Browse authentic Himalayan crafts, handlooms, and curated Dear Hills Select goods. Orders you place will appear here."
              action={<LinkButton to="/products">Explore Marketplace</LinkButton>}
            />
          </div>
        ) : (
          <>
            {/* Desktop Table */}
            <div className="hidden overflow-x-auto md:block">
              <table className="w-full min-w-[740px] border-collapse text-left text-sm">
                <thead>
                  <tr className="border-b border-sand bg-paper/60 text-[11px] font-semibold uppercase tracking-[0.1em] text-muted">
                    <th className="px-5 py-3">Order ID</th>
                    <th className="px-4 py-3">Order Date</th>
                    <th className="px-4 py-3">Product</th>
                    <th className="px-4 py-3">Total Amount</th>
                    <th className="px-4 py-3">Payment Status</th>
                    <th className="px-4 py-3">Delivery Status</th>
                    <th className="px-5 py-3 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-sand/70">
                  {recentOrders.map((order) => {
                    const paymentLabel =
                      order.paymentMethod === 'cod'
                        ? order.paymentStatus === 'paid'
                          ? 'COD · Paid'
                          : 'Cash on Delivery'
                        : order.paymentStatus === 'paid' || order.paidAt
                          ? 'Paid · Razorpay'
                          : order.paymentStatus === 'refunded'
                            ? 'Refunded'
                            : 'Payment pending';
                    return (
                      <tr key={order.id} className="hover:bg-paper/40">
                        <td className="px-5 py-3.5 align-top font-mono text-xs font-semibold text-forest whitespace-nowrap">
                          <Link to={`/account/orders/${order.orderNumber}`} className="hover:underline">
                            {order.orderNumber}
                          </Link>
                        </td>
                        <td className="px-4 py-3.5 align-top text-xs text-muted whitespace-nowrap">
                          {formatDate(order.placedAt)}
                        </td>
                        <td className="px-4 py-3.5 align-top">
                          <div className="flex items-center gap-3">
                            {order.imageUrl ? (
                              <img
                                src={order.imageUrl}
                                alt=""
                                className="h-10 w-10 shrink-0 rounded border border-sand object-cover bg-paper"
                              />
                            ) : (
                              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded border border-sand bg-paper text-[10px] text-muted">
                                DH
                              </span>
                            )}
                            <div className="min-w-0 max-w-[240px]">
                              <p className="truncate font-medium text-ink">{order.title}</p>
                              <p className="text-xs text-muted">
                                {order.itemCount} item{order.itemCount === 1 ? '' : 's'}
                                {order.sellerCount > 1 ? ` · ${order.sellerCount} shipments` : ''}
                              </p>
                            </div>
                          </div>
                        </td>
                        <td className="px-4 py-3.5 align-top font-semibold text-forest whitespace-nowrap">
                          {formatINR(order.totalPaise)}
                        </td>
                        <td className="px-4 py-3.5 align-top text-xs text-ink/85 whitespace-nowrap">
                          {paymentLabel}
                        </td>
                        <td className="px-4 py-3.5 align-top whitespace-nowrap">
                          <StatusBadge status={order.status} label={orderStatusLabel(order.status)} />
                        </td>
                        <td className="px-5 py-3.5 align-top text-right">
                          <div className="flex flex-wrap justify-end gap-1.5">
                            <LinkButton to={`/account/orders/${order.orderNumber}`} size="sm" variant="secondary">
                              View Order
                            </LinkButton>
                            {['confirmed', 'processing', 'shipped', 'out_for_delivery', 'dispatched'].includes(order.status) ? (
                              <LinkButton to={`/account/track?order=${encodeURIComponent(order.orderNumber)}`} size="sm" variant="ghost">
                                Track
                              </LinkButton>
                            ) : null}
                            {order.canDownloadInvoice ? (
                              <Button size="sm" variant="ghost" onClick={() => setInvoiceOrder(order.orderNumber)}>
                                Invoice
                              </Button>
                            ) : null}
                            <Button
                              size="sm"
                              variant="ghost"
                              loading={buyAgainBusy === order.orderNumber}
                              onClick={() => void handleBuyAgain(order.orderNumber)}
                            >
                              Buy Again
                            </Button>
                            {order.canRequestReturn ? (
                              <LinkButton to="/account/returns" size="sm" variant="ghost">
                                Return
                              </LinkButton>
                            ) : null}
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            {/* Mobile Order Cards */}
            <div className="divide-y divide-sand md:hidden">
              {recentOrders.map((order) => (
                <div key={order.id} className="space-y-3 p-4">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <Link to={`/account/orders/${order.orderNumber}`} className="font-mono text-xs font-semibold text-forest underline">
                        {order.orderNumber}
                      </Link>
                      <p className="text-xs text-muted">{formatDate(order.placedAt)}</p>
                    </div>
                    <StatusBadge status={order.status} label={orderStatusLabel(order.status)} />
                  </div>
                  <div className="flex items-center gap-3">
                    {order.imageUrl ? (
                      <img src={order.imageUrl} alt="" className="h-12 w-12 shrink-0 rounded border border-sand object-cover" />
                    ) : null}
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-medium text-ink">{order.title}</p>
                      <p className="text-xs text-muted">
                        {order.itemCount} item{order.itemCount === 1 ? '' : 's'} · <strong className="text-forest">{formatINR(order.totalPaise)}</strong>
                      </p>
                    </div>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    <LinkButton to={`/account/orders/${order.orderNumber}`} size="sm" variant="secondary">
                      View Order
                    </LinkButton>
                    {order.canDownloadInvoice ? (
                      <Button size="sm" variant="ghost" onClick={() => setInvoiceOrder(order.orderNumber)}>
                        Invoice
                      </Button>
                    ) : null}
                    <Button
                      size="sm"
                      variant="ghost"
                      loading={buyAgainBusy === order.orderNumber}
                      onClick={() => void handleBuyAgain(order.orderNumber)}
                    >
                      Buy Again
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          </>
        )}
      </section>

      {/* Bottom Grid: Saved Addresses + Activity & Quick Previews */}
      <div className="grid gap-6 lg:grid-cols-2">
        {/* Saved Addresses Summary */}
        <section className="rounded-lg border border-sand bg-surface p-5 shadow-xs">
          <div className="mb-4 flex items-center justify-between gap-3 border-b border-sand pb-3">
            <div>
              <h2 className="font-serif text-xl text-forest">Saved Addresses</h2>
              <p className="text-xs text-muted">Manage delivery addresses for faster checkout</p>
            </div>
            <LinkButton to="/account/addresses" size="sm" variant="secondary">
              {addresses.length === 0 ? 'Add address' : 'Manage'}
            </LinkButton>
          </div>

          {addressesQuery.isLoading ? (
            <div className="h-28 rounded border border-sand bg-paper/40 shimmer" />
          ) : sortedAddresses.length === 0 ? (
            <div className="rounded border border-dashed border-sand bg-paper/40 p-5 text-center">
              <p className="text-sm font-medium text-ink">No saved delivery addresses</p>
              <p className="mt-1 text-xs text-muted">Save a Home or Work address to speed up your next Dear Hills order.</p>
              <LinkButton to="/account/addresses" size="sm" className="mt-3">
                Add new address
              </LinkButton>
            </div>
          ) : (
            <div className="space-y-3">
              {sortedAddresses.map((addr) => (
                <div
                  key={addr.id}
                  className={`rounded border p-3.5 text-xs ${addr.isDefault ? 'border-forest/35 bg-paper/55' : 'border-sand bg-paper/20'}`}
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-semibold text-sm text-forest">{addr.fullName}</span>
                      <Badge tone={addr.isDefault ? 'forest' : 'neutral'}>{addr.label}</Badge>
                      {addr.isDefault ? <Badge tone="terra">Default</Badge> : null}
                    </div>
                    <Link to="/account/addresses" className="font-medium text-forest hover:underline">
                      Edit / Remove
                    </Link>
                  </div>
                  <p className="mt-1.5 text-ink/90">
                    {addr.line1}
                    {addr.line2 ? `, ${addr.line2}` : ''}
                    {addr.landmark ? ` (${addr.landmark})` : ''}
                  </p>
                  <p className="text-muted">
                    {addr.city}, {addr.state} — {addr.pincode}, {addr.country ?? 'India'}
                  </p>
                  <p className="mt-1 text-muted">Mobile: {addr.phone}</p>
                </div>
              ))}
            </div>
          )}
        </section>

        {/* Notifications, Wishlist & Security Snapshot */}
        <section className="rounded-lg border border-sand bg-surface p-5 shadow-xs space-y-5">
          <div>
            <div className="mb-3 flex items-center justify-between gap-2 border-b border-sand pb-3">
              <div>
                <h2 className="font-serif text-xl text-forest">Account Activity &amp; Updates</h2>
                <p className="text-xs text-muted">Notifications, recent logins, and saved items</p>
              </div>
              <LinkButton to="/account/notifications" size="sm" variant="ghost">
                All alerts {(counts.unreadNotifications ?? 0) > 0 ? `(${counts.unreadNotifications})` : ''}
              </LinkButton>
            </div>

            {notifications.length === 0 ? (
              <p className="text-xs text-muted">No customer notifications yet.</p>
            ) : (
              <ul className="space-y-2">
                {notifications.map((n) => (
                  <li key={n.id} className="flex items-start justify-between gap-3 rounded border border-sand/70 bg-paper/35 px-3 py-2 text-xs">
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5">
                        {!n.isRead ? <span className="h-2 w-2 shrink-0 rounded-full bg-terra" aria-label="Unread" /> : null}
                        <p className="truncate font-medium text-ink">{n.subject}</p>
                      </div>
                      <p className="text-[11px] text-muted">{relativeDate(n.createdAt)}</p>
                    </div>
                    <Link to="/account/notifications" className="shrink-0 text-forest hover:underline">
                      Open
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </div>

          {/* Security snapshot */}
          <div className="border-t border-sand pt-4">
            <div className="mb-2 flex items-center justify-between">
              <p className="text-xs font-semibold uppercase tracking-[0.12em] text-muted">Security &amp; Sessions</p>
              <Link to="/account/security#sessions" className="text-xs font-medium text-forest hover:underline">
                {activeSessionsCount} active session{activeSessionsCount === 1 ? '' : 's'} →
              </Link>
            </div>
            {recentActivity.length > 0 ? (
              <ul className="space-y-1 text-xs text-muted">
                {recentActivity.map((act) => (
                  <li key={act.id} className="flex items-center justify-between gap-2">
                    <span className="truncate text-ink/85">{act.label}</span>
                    <span className="shrink-0">{relativeDate(act.createdAt)}</span>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-xs text-muted">Two-step verification: {profile.mfaEnabled ? 'Enabled' : 'Off'}</p>
            )}
          </div>

          {/* Wishlist / Recently Viewed Compact Strip */}
          {recentlyViewed.length > 0 || wishlistItems.length > 0 ? (
            <div className="border-t border-sand pt-4">
              <div className="mb-2.5 flex items-center justify-between">
                <p className="text-xs font-semibold uppercase tracking-[0.12em] text-muted">
                  {recentlyViewed.length > 0 ? 'Recently Viewed' : 'Saved in Wishlist'}
                </p>
                <Link
                  to={recentlyViewed.length > 0 ? '/account/recently-viewed' : '/account/wishlist'}
                  className="text-xs font-medium text-forest hover:underline"
                >
                  View all →
                </Link>
              </div>
              <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
                {(recentlyViewed.length > 0
                  ? recentlyViewed.map((item) => ({
                      key: item.id,
                      slug: item.slug,
                      name: item.name,
                      imageUrl: item.imageUrl,
                      pricePaise: item.pricePaise,
                    }))
                  : wishlistItems.map((item) => ({
                      key: item.productId,
                      slug: item.slug,
                      name: item.name,
                      imageUrl: item.imageUrl,
                      pricePaise: item.pricePaise,
                    }))
                ).map((item) => (
                  <Link
                    key={item.key}
                    to={`/products/${item.slug}`}
                    className="group rounded border border-sand bg-paper/35 p-2 transition-colors hover:border-forest/40"
                  >
                    <div className="aspect-square overflow-hidden rounded bg-paper">
                      {item.imageUrl ? (
                        <img src={item.imageUrl} alt={item.name} className="h-full w-full object-cover" />
                      ) : (
                        <div className="flex h-full items-center justify-center text-[10px] text-muted">No image</div>
                      )}
                    </div>
                    <p className="mt-1.5 truncate text-xs font-medium text-ink group-hover:text-forest">{item.name}</p>
                    <p className="text-[11px] font-semibold text-forest">{formatINR(item.pricePaise)}</p>
                  </Link>
                ))}
              </div>
            </div>
          ) : null}
        </section>
      </div>

      <InvoiceModal orderNumber={invoiceOrder} open={Boolean(invoiceOrder)} onClose={() => setInvoiceOrder(null)} />
    </div>
  );
}
