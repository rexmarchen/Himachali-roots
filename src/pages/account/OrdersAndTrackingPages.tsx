import { useEffect, useState, type FormEvent } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import {
  formatINR,
  type AccountOrderSummary,
  type AccountRequestsOverview,
  type OrderView,
  type Paged,
} from '@shared/types';
import { OrderFulfilmentsTrackCard } from '@/components/shipping/FulfilmentComponents';
import {
  Alert,
  Badge,
  Breadcrumbs,
  Button,
  EmptyState,
  Field,
  Input,
  LinkButton,
  Modal,
  Pagination,
  Select,
  StatusBadge,
  Textarea,
} from '@/components/ui';
import { api, errorFields, errorMessage } from '@/lib/api';
import { formatDate, formatDateTime, orderStatusLabel, relativeDate, sellerOrderStatusLabel } from '@/lib/format';
import { useToast } from '@/lib/toast';
import { usePageMeta } from '@/lib/usePageMeta';
import {
  AccountDashboardSkeleton,
  AccountErrorBanner,
  AccountIcon,
  InvoiceModal,
} from '@/pages/account/AccountComponents';

const ORDER_STATUS_TABS = [
  { id: 'all', label: 'All Orders' },
  { id: 'processing', label: 'Processing' },
  { id: 'confirmed', label: 'Confirmed' },
  { id: 'shipped', label: 'Shipped' },
  { id: 'out_for_delivery', label: 'Out for Delivery' },
  { id: 'delivered', label: 'Delivered' },
  { id: 'cancelled', label: 'Cancelled' },
  { id: 'returns', label: 'Returns' },
] as const;

export function OrdersPage() {
  const [params, setParams] = useSearchParams();
  const { push } = useToast();
  const qc = useQueryClient();

  const status = params.get('status') || 'all';
  const range = params.get('range') || 'all';
  const sort = params.get('sort') || 'newest';
  const page = Math.max(1, Number(params.get('page') || 1));
  const urlQuery = params.get('q') || '';
  const [searchText, setSearchText] = useState(urlQuery);

  const [invoiceOrder, setInvoiceOrder] = useState<string | null>(null);
  const [buyAgainBusy, setBuyAgainBusy] = useState<string | null>(null);

  useEffect(() => {
    setSearchText(urlQuery);
  }, [urlQuery]);

  usePageMeta({ title: 'My Orders · Dear Hills', noindex: true });

  const ordersQuery = useQuery({
    queryKey: ['account-orders', { page, pageSize: 10, q: urlQuery, status, range, sort }],
    queryFn: () => {
      const qs = new URLSearchParams({
        page: String(page),
        pageSize: '10',
        status,
        range,
        sort,
      });
      if (urlQuery.trim()) qs.set('q', urlQuery.trim());
      return api<Paged<AccountOrderSummary>>(`/account/orders?${qs.toString()}`);
    },
  });

  const updateParam = (updates: Record<string, string | null>) => {
    const next = new URLSearchParams(params);
    for (const [key, val] of Object.entries(updates)) {
      if (!val || val === 'all' && (key === 'status' || key === 'range')) {
        next.delete(key);
      } else {
        next.set(key, val);
      }
    }
    if (!('page' in updates)) next.delete('page');
    setParams(next);
  };

  const handleSearchSubmit = (e: FormEvent) => {
    e.preventDefault();
    updateParam({ q: searchText.trim() || null });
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
        push(
          `Added ${res.addedCount} item${res.addedCount > 1 ? 's' : ''} to bag.${res.skipped.length > 0 ? ` (${res.skipped.length} unavailable skipped)` : ''}`,
          'success',
        );
      } else {
        push(res.skipped[0]?.reason ?? 'Items in this order are currently unavailable.', 'info');
      }
    } catch (err) {
      push(errorMessage(err), 'error');
    } finally {
      setBuyAgainBusy(null);
    }
  };

  const orders = ordersQuery.data?.items ?? [];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-sand pb-4">
        <div>
          <h1 className="font-serif text-3xl text-forest">My Orders</h1>
          <p className="mt-1 text-sm text-muted">
            Search your orders, inspect shipments, download receipts, reorder, or request a return.
          </p>
        </div>
        <LinkButton to="/account/returns" variant="secondary" size="sm">
          Returns &amp; Refunds
        </LinkButton>
      </div>

      {/* Status Filter Tabs */}
      <div className="flex gap-1.5 overflow-x-auto pb-1">
        {ORDER_STATUS_TABS.map((tab) => {
          const active = status === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => updateParam({ status: tab.id })}
              className={`min-h-10 shrink-0 rounded-md border px-3.5 text-xs font-semibold transition-colors ${
                active
                  ? 'border-forest bg-forest text-paper'
                  : 'border-sand bg-surface text-ink/80 hover:border-forest/40 hover:text-forest'
              }`}
            >
              {tab.label}
            </button>
          );
        })}
      </div>

      {/* Search, Date Range, Sort Controls */}
      <form
        onSubmit={handleSearchSubmit}
        className="grid gap-3 rounded-lg border border-sand bg-surface p-4 sm:grid-cols-[1fr_170px_170px_auto]"
      >
        <Input
          aria-label="Search orders by Order ID or product name"
          placeholder="Search by Order ID or product name…"
          value={searchText}
          onChange={(e) => setSearchText(e.target.value)}
        />
        <Select
          aria-label="Filter orders by date range"
          value={range}
          onChange={(e) => updateParam({ range: e.target.value })}
        >
          <option value="all">All dates</option>
          <option value="30d">Last 30 days</option>
          <option value="6m">Last 6 months</option>
          <option value="year">This year</option>
        </Select>
        <Select
          aria-label="Sort orders"
          value={sort}
          onChange={(e) => updateParam({ sort: e.target.value })}
        >
          <option value="newest">Newest first</option>
          <option value="oldest">Oldest first</option>
          <option value="highest">Highest amount</option>
          <option value="lowest">Lowest amount</option>
        </Select>
        <div className="flex gap-2">
          <Button type="submit" size="sm" className="w-full sm:w-auto">
            Search
          </Button>
          {urlQuery || status !== 'all' || range !== 'all' || sort !== 'newest' ? (
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={() => {
                setSearchText('');
                setParams(new URLSearchParams());
              }}
            >
              Reset
            </Button>
          ) : null}
        </div>
      </form>

      {ordersQuery.isLoading ? (
        <AccountDashboardSkeleton />
      ) : ordersQuery.isError ? (
        <AccountErrorBanner error={ordersQuery.error} onRetry={() => void ordersQuery.refetch()} />
      ) : orders.length === 0 ? (
        <EmptyState
          eyebrow={urlQuery || status !== 'all' || range !== 'all' ? 'No matching orders' : 'No orders placed'}
          title={
            urlQuery || status !== 'all' || range !== 'all'
              ? 'No orders matched those filters'
              : 'You have not placed an order yet'
          }
          body={
            urlQuery || status !== 'all' || range !== 'all'
              ? 'Try clearing your search or choosing another status tab.'
              : 'When you purchase handcrafts or curated essentials on Dear Hills, every order appears here.'
          }
          action={
            urlQuery || status !== 'all' || range !== 'all' ? (
              <Button variant="secondary" onClick={() => setParams(new URLSearchParams())}>
                Clear all filters
              </Button>
            ) : (
              <LinkButton to="/products">Browse products</LinkButton>
            )
          }
        />
      ) : (
        <div className="space-y-4">
          {orders.map((order) => (
            <article key={order.id} className="rounded-lg border border-sand bg-surface shadow-xs overflow-hidden">
              {/* Order Card Top Strip */}
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-sand bg-paper/65 px-5 py-3 text-xs">
                <div className="flex flex-wrap items-center gap-x-5 gap-y-1">
                  <div>
                    <span className="text-muted">Order ID </span>
                    <Link
                      to={`/account/orders/${order.orderNumber}`}
                      className="font-mono font-semibold text-forest hover:underline"
                    >
                      {order.orderNumber}
                    </Link>
                  </div>
                  <div>
                    <span className="text-muted">Placed </span>
                    <span className="font-medium text-ink">{formatDate(order.placedAt)}</span>
                  </div>
                  <div>
                    <span className="text-muted">Total </span>
                    <span className="font-semibold text-forest">{formatINR(order.totalPaise)}</span>
                  </div>
                  <div>
                    <span className="text-muted">Payment </span>
                    <span className="font-medium text-ink">
                      {order.paymentMethod === 'cod'
                        ? order.paymentStatus === 'paid'
                          ? 'COD (Paid)'
                          : 'Cash on Delivery'
                        : order.paymentStatus === 'paid' || order.paidAt
                          ? 'Razorpay (Paid)'
                          : 'Razorpay (Pending)'}
                    </span>
                  </div>
                </div>
                <StatusBadge status={order.status} label={orderStatusLabel(order.status)} />
              </div>

              {/* Order Items Preview */}
              <div className="p-5 space-y-4">
                {order.trackingSummary && (order.trackingSummary.courierName || order.trackingSummary.trackingNumber || order.trackingSummary.estimatedDeliveryText) ? (
                  <div className="flex flex-wrap items-center justify-between gap-2 rounded border border-sand bg-paper/40 px-3.5 py-2 text-xs">
                    <div className="flex flex-wrap items-center gap-2 text-ink">
                      <AccountIcon name="track" className="h-3.5 w-3.5 text-forest" />
                      {order.trackingSummary.courierName ? (
                        <span>
                          Courier: <strong>{order.trackingSummary.courierName}</strong>
                        </span>
                      ) : null}
                      {order.trackingSummary.trackingNumber ? (
                        <span className="font-mono text-muted">({order.trackingSummary.trackingNumber})</span>
                      ) : null}
                      {order.trackingSummary.estimatedDeliveryText ? (
                        <span className="text-forest">· {order.trackingSummary.estimatedDeliveryText}</span>
                      ) : null}
                    </div>
                    <Link to={`/account/track?order=${encodeURIComponent(order.orderNumber)}`} className="font-semibold text-forest hover:underline">
                      Live tracking →
                    </Link>
                  </div>
                ) : null}

                <div className="space-y-3">
                  {(order.itemsPreview ?? []).length > 0 ? (
                    order.itemsPreview!.map((item) => (
                      <div key={item.id} className="flex items-center justify-between gap-4">
                        <div className="flex min-w-0 items-center gap-3">
                          {item.imageUrl ? (
                            <img
                              src={item.imageUrl}
                              alt={item.name}
                              className="h-14 w-14 shrink-0 rounded border border-sand object-cover bg-paper"
                            />
                          ) : (
                            <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded border border-sand bg-paper text-[10px] text-muted">
                              No photo
                            </div>
                          )}
                          <div className="min-w-0">
                            {item.slug ? (
                              <Link to={`/products/${item.slug}`} className="truncate block font-medium text-ink hover:text-forest hover:underline">
                                {item.name}
                              </Link>
                            ) : (
                              <p className="truncate font-medium text-ink">{item.name}</p>
                            )}
                            <p className="text-xs text-muted">
                              {item.variantLabel ? `${item.variantLabel} · ` : ''}
                              Qty: {item.quantity} · Sold by {item.sellerName}
                            </p>
                          </div>
                        </div>
                        <p className="shrink-0 text-sm font-medium text-ink">{formatINR(item.unitPricePaise * item.quantity)}</p>
                      </div>
                    ))
                  ) : (
                    <div className="flex items-center gap-3">
                      {order.imageUrl ? (
                        <img src={order.imageUrl} alt="" className="h-14 w-14 rounded border border-sand object-cover" />
                      ) : null}
                      <div>
                        <p className="font-medium text-ink">{order.title}</p>
                        <p className="text-xs text-muted">{order.itemCount} item{order.itemCount === 1 ? '' : 's'}</p>
                      </div>
                    </div>
                  )}
                </div>

                {/* Action Row */}
                <div className="flex flex-wrap items-center justify-between gap-2 border-t border-sand/70 pt-3">
                  <div className="flex flex-wrap gap-2">
                    <LinkButton to={`/account/orders/${order.orderNumber}`} size="sm">
                      View Order Details
                    </LinkButton>
                    {['confirmed', 'processing', 'shipped', 'out_for_delivery', 'dispatched', 'delivered'].includes(order.status) ? (
                      <LinkButton to={`/account/track?order=${encodeURIComponent(order.orderNumber)}`} size="sm" variant="secondary">
                        Track Shipment
                      </LinkButton>
                    ) : null}
                    {order.canDownloadInvoice ? (
                      <Button size="sm" variant="secondary" onClick={() => setInvoiceOrder(order.orderNumber)}>
                        Download Invoice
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
                      <LinkButton to={`/account/orders/${order.orderNumber}#return`} size="sm" variant="ghost">
                        Request Return
                      </LinkButton>
                    ) : null}
                  </div>
                  <Link
                    to={`/account/support?order=${encodeURIComponent(order.orderNumber)}`}
                    className="text-xs font-medium text-muted hover:text-forest hover:underline"
                  >
                    Need help with this order?
                  </Link>
                </div>
              </div>
            </article>
          ))}

          {ordersQuery.data ? (
            <Pagination
              page={ordersQuery.data.page}
              totalPages={ordersQuery.data.totalPages}
              onChange={(target) => updateParam({ page: target > 1 ? String(target) : null })}
            />
          ) : null}
        </div>
      )}

      <InvoiceModal orderNumber={invoiceOrder} open={Boolean(invoiceOrder)} onClose={() => setInvoiceOrder(null)} />
    </div>
  );
}

export function TrackOrdersPage() {
  const [params, setParams] = useSearchParams();
  const [lookupInput, setLookupInput] = useState(params.get('order') || '');
  const selectedOrderNumber = params.get('order') || '';

  usePageMeta({ title: 'Track Orders · Dear Hills', noindex: true });

  const ordersQuery = useQuery({
    queryKey: ['account-orders', { page: 1, pageSize: 25, q: '', status: 'all', range: 'all', sort: 'newest' }],
    queryFn: () => api<Paged<AccountOrderSummary>>('/account/orders?page=1&pageSize=25&sort=newest'),
  });

  const activeOrders = (ordersQuery.data?.items ?? []).filter((o) =>
    ['pending_cod_confirmation', 'confirmed', 'processing', 'shipped', 'out_for_delivery', 'dispatched'].includes(o.status),
  );
  const inspectedNumber = selectedOrderNumber || activeOrders[0]?.orderNumber || ordersQuery.data?.items[0]?.orderNumber || '';

  const detailQuery = useQuery({
    queryKey: ['order', inspectedNumber],
    queryFn: () => api<{ order: OrderView }>(`/account/orders/${encodeURIComponent(inspectedNumber)}`),
    enabled: Boolean(inspectedNumber),
    retry: false,
  });

  const handleLookup = (e: FormEvent) => {
    e.preventDefault();
    const cleaned = lookupInput.trim();
    const next = new URLSearchParams(params);
    if (cleaned) next.set('order', cleaned);
    else next.delete('order');
    setParams(next);
  };

  return (
    <div className="space-y-6">
      <div className="border-b border-sand pb-4">
        <h1 className="font-serif text-3xl text-forest">Track Orders</h1>
        <p className="mt-1 text-sm text-muted">
          Follow real-time dispatch, courier AWBs, and delivery milestones across your orders.
        </p>
      </div>

      <form onSubmit={handleLookup} className="flex flex-wrap gap-3 rounded-lg border border-sand bg-surface p-4">
        <Input
          placeholder="Enter an Order ID (e.g. PR-...)"
          value={lookupInput}
          onChange={(e) => setLookupInput(e.target.value)}
          className="flex-1 min-w-[200px]"
        />
        <Button type="submit" size="sm">
          Track Order
        </Button>
      </form>

      {ordersQuery.isLoading ? (
        <AccountDashboardSkeleton />
      ) : ordersQuery.isError ? (
        <AccountErrorBanner error={ordersQuery.error} onRetry={() => void ordersQuery.refetch()} />
      ) : (ordersQuery.data?.items.length ?? 0) === 0 ? (
        <EmptyState
          eyebrow="No shipments yet"
          title="No orders available to track"
          body="Once you complete an order on Dear Hills, shipment progress and courier tracking details will appear here."
          action={<LinkButton to="/products">Shop now</LinkButton>}
        />
      ) : (
        <div className="grid gap-6 lg:grid-cols-[300px_1fr]">
          {/* Select Order Sidebar List */}
          <aside className="space-y-2">
            <p className="text-xs font-semibold uppercase tracking-[0.12em] text-muted">
              {activeOrders.length > 0 ? 'Active & Recent Orders' : 'Your Recent Orders'}
            </p>
            {(ordersQuery.data?.items ?? []).map((ord) => {
              const selected = ord.orderNumber === inspectedNumber;
              return (
                <button
                  key={ord.id}
                  type="button"
                  onClick={() => {
                    setLookupInput(ord.orderNumber);
                    const next = new URLSearchParams(params);
                    next.set('order', ord.orderNumber);
                    setParams(next);
                  }}
                  className={`w-full rounded-md border p-3 text-left transition-colors ${
                    selected
                      ? 'border-forest bg-forest/[0.05]'
                      : 'border-sand bg-surface hover:border-forest/40'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono text-xs font-semibold text-forest">{ord.orderNumber}</span>
                    <StatusBadge status={ord.status} label={orderStatusLabel(ord.status)} />
                  </div>
                  <p className="mt-1 truncate text-xs text-ink">{ord.title}</p>
                  <p className="mt-0.5 text-[11px] text-muted">{formatDate(ord.placedAt)} · {formatINR(ord.totalPaise)}</p>
                </button>
              );
            })}
          </aside>

          {/* Shipment Timeline Details */}
          <div className="space-y-4">
            {detailQuery.isLoading ? (
              <AccountDashboardSkeleton />
            ) : detailQuery.isError ? (
              <AccountErrorBanner error={detailQuery.error} onRetry={() => void detailQuery.refetch()} />
            ) : detailQuery.data ? (
              <div className="space-y-5">
                <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-sand bg-surface p-5">
                  <div>
                    <p className="font-mono text-xs text-muted">ORDER {detailQuery.data.order.orderNumber}</p>
                    <h2 className="mt-1 font-serif text-2xl text-forest">
                      {orderStatusLabel(detailQuery.data.order.status, detailQuery.data.order.sellerOrders)}
                    </h2>
                    <p className="text-xs text-muted">Placed on {formatDateTime(detailQuery.data.order.placedAt)}</p>
                  </div>
                  <LinkButton to={`/account/orders/${detailQuery.data.order.orderNumber}`} size="sm" variant="secondary">
                    Full Order Summary
                  </LinkButton>
                </div>

                {detailQuery.data.order.fulfilments && detailQuery.data.order.fulfilments.length > 0 ? (
                  <OrderFulfilmentsTrackCard fulfilments={detailQuery.data.order.fulfilments} />
                ) : (
                  detailQuery.data.order.sellerOrders.map((so) => (
                    <section key={so.id} className="rounded-lg border border-sand bg-surface p-5 space-y-3">
                      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-sand pb-3">
                        <div>
                          <p className="text-xs font-semibold text-forest">{so.sellerName}</p>
                          <p className="text-xs text-muted">Shipment {so.reference}</p>
                        </div>
                        <StatusBadge status={so.status} label={sellerOrderStatusLabel(so.status)} />
                      </div>
                      {so.shipment ? (
                        <div className="text-xs space-y-1">
                          <p>
                            Courier: <strong>{so.shipment.carrier}</strong> · Tracking: <span className="font-mono">{so.shipment.trackingNumber}</span>
                          </p>
                          <p className="text-muted">Shipped {formatDateTime(so.shipment.shippedAt)}</p>
                        </div>
                      ) : (
                        <p className="text-xs text-muted">Preparing dispatch with {so.sellerName}.</p>
                      )}
                    </section>
                  ))
                )}

                {detailQuery.data.order.timeline.length > 0 ? (
                  <section className="rounded-lg border border-sand bg-surface p-5">
                    <h3 className="font-serif text-lg text-forest mb-3">Activity Log</h3>
                    <ol className="space-y-2.5 border-l-2 border-sand pl-4 text-xs">
                      {detailQuery.data.order.timeline.map((ev, idx) => (
                        <li key={`${ev.type}-${idx}`} className="relative">
                          <p className="font-medium text-ink">{ev.description}</p>
                          <p className="text-muted">{formatDateTime(ev.occurredAt)}</p>
                        </li>
                      ))}
                    </ol>
                  </section>
                ) : null}
              </div>
            ) : null}
          </div>
        </div>
      )}
    </div>
  );
}

export function OrderDetailPage() {
  const { orderNumber } = useParams();
  const navigate = useNavigate();
  const qc = useQueryClient();
  const { push } = useToast();

  usePageMeta({ title: orderNumber ? `Order ${orderNumber} · Dear Hills` : 'Order Details · Dear Hills', noindex: true });

  const orderQuery = useQuery({
    queryKey: ['order', orderNumber],
    queryFn: () => api<{ order: OrderView }>(`/account/orders/${encodeURIComponent(orderNumber ?? '')}`),
    enabled: Boolean(orderNumber),
    retry: false,
  });

  const [invoiceOpen, setInvoiceOpen] = useState(false);
  const [buyAgainBusy, setBuyAgainBusy] = useState(false);
  const [cancelTarget, setCancelTarget] = useState<{ sellerOrderId?: string; label: string } | null>(null);
  const [cancelReason, setCancelReason] = useState('');
  const [returnSellerOrderId, setReturnSellerOrderId] = useState<string | null>(null);
  const [returnReason, setReturnReason] = useState('Received damaged or defective item');
  const [returnDescription, setReturnDescription] = useState('');
  const [reviewItemId, setReviewItemId] = useState<string | null>(null);
  const [reviewRating, setReviewRating] = useState(5);
  const [reviewTitle, setReviewTitle] = useState('');
  const [reviewBody, setReviewBody] = useState('');
  const [actionBusy, setActionBusy] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);

  if (orderQuery.isLoading) return <AccountDashboardSkeleton />;
  if (orderQuery.isError || !orderQuery.data) {
    return <AccountErrorBanner error={orderQuery.error} onRetry={() => void orderQuery.refetch()} />;
  }

  const order = orderQuery.data.order;
  const canDownloadInvoice = !['pending_payment', 'payment_failed'].includes(order.status);

  const handleBuyAgain = async () => {
    setBuyAgainBusy(true);
    try {
      const res = await api<{
        ok: boolean;
        addedCount: number;
        skipped: Array<{ name: string; reason: string }>;
      }>(`/account/orders/${encodeURIComponent(order.orderNumber)}/buy-again`, { method: 'POST' });
      await qc.invalidateQueries({ queryKey: ['cart'] });
      if (res.addedCount > 0) {
        push(`Added ${res.addedCount} item${res.addedCount > 1 ? 's' : ''} to bag.`, 'success');
        navigate('/cart');
      } else {
        push(res.skipped[0]?.reason ?? 'Out of stock.', 'info');
      }
    } catch (err) {
      push(errorMessage(err), 'error');
    } finally {
      setBuyAgainBusy(false);
    }
  };

  const handleCancelSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!cancelTarget) return;
    setActionBusy(true);
    setActionError(null);
    try {
      const res = await api<{ status: string; message?: string }>(`/account/orders/${encodeURIComponent(order.orderNumber)}/cancel`, {
        method: 'POST',
        body: {
          sellerOrderId: cancelTarget.sellerOrderId,
          reason: cancelReason,
        },
      });
      await qc.invalidateQueries({ queryKey: ['order', orderNumber] });
      await qc.invalidateQueries({ queryKey: ['account-orders'] });
      await qc.invalidateQueries({ queryKey: ['account'] });
      setCancelTarget(null);
      setCancelReason('');
      push(res.message ?? 'Cancellation request submitted.');
    } catch (err) {
      setActionError(errorMessage(err));
    } finally {
      setActionBusy(false);
    }
  };

  const handleReturnSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!returnSellerOrderId) return;
    setActionBusy(true);
    setActionError(null);
    try {
      const res = await api<{ message: string }>(`/account/orders/${encodeURIComponent(order.orderNumber)}/returns`, {
        method: 'POST',
        body: {
          sellerOrderId: returnSellerOrderId,
          reason: returnReason,
          description: returnDescription.trim() || undefined,
        },
      });
      await qc.invalidateQueries({ queryKey: ['order', orderNumber] });
      await qc.invalidateQueries({ queryKey: ['account-requests'] });
      setReturnSellerOrderId(null);
      setReturnDescription('');
      push(res.message);
    } catch (err) {
      setActionError(errorMessage(err));
    } finally {
      setActionBusy(false);
    }
  };

  const handleReviewSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!reviewItemId) return;
    setActionBusy(true);
    setActionError(null);
    try {
      const res = await api<{ message: string }>('/account/reviews', {
        method: 'POST',
        body: {
          orderItemId: reviewItemId,
          rating: reviewRating,
          title: reviewTitle.trim() || undefined,
          body: reviewBody.trim(),
        },
      });
      await qc.invalidateQueries({ queryKey: ['order', orderNumber] });
      setReviewItemId(null);
      setReviewTitle('');
      setReviewBody('');
      push(res.message);
    } catch (err) {
      setActionError(errorMessage(err));
    } finally {
      setActionBusy(false);
    }
  };

  return (
    <div className="space-y-6">
      <Breadcrumbs
        items={[
          { label: 'Account', to: '/account' },
          { label: 'Orders', to: '/account/orders' },
          { label: order.orderNumber },
        ]}
      />

      {/* Order Header Card */}
      <section className="rounded-lg border border-sand bg-surface p-5 shadow-xs">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <div className="flex flex-wrap items-center gap-2.5">
              <h1 className="font-serif text-3xl text-forest">{order.orderNumber}</h1>
              <StatusBadge status={order.status} label={orderStatusLabel(order.status, order.sellerOrders)} />
            </div>
            <p className="mt-1 text-xs text-muted">
              Placed on {formatDateTime(order.placedAt)}
              {order.paidAt ? ` · Paid on ${formatDateTime(order.paidAt)}` : ''}
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            {canDownloadInvoice ? (
              <Button size="sm" variant="secondary" onClick={() => setInvoiceOpen(true)}>
                <AccountIcon name="download" />
                Invoice / Receipt
              </Button>
            ) : null}
            <Button size="sm" variant="secondary" loading={buyAgainBusy} onClick={() => void handleBuyAgain()}>
              <AccountIcon name="repeat" />
              Buy Again
            </Button>
            {['pending_payment', 'pending_cod_confirmation'].includes(order.status) && !order.paidAt ? (
              <Button
                size="sm"
                variant="ghost"
                onClick={() => {
                  setActionError(null);
                  setCancelTarget({ label: `Cancel order ${order.orderNumber}` });
                }}
              >
                Cancel Order
              </Button>
            ) : null}
            <LinkButton to={`/account/support?order=${encodeURIComponent(order.orderNumber)}`} size="sm" variant="ghost">
              Support
            </LinkButton>
          </div>
        </div>
      </section>

      {/* Shipment Fulfilments Overview */}
      {order.fulfilments && order.fulfilments.length > 0 ? (
        <OrderFulfilmentsTrackCard fulfilments={order.fulfilments} />
      ) : null}

      {/* Seller Shipments & Items */}
      <div className="space-y-4">
        {order.sellerOrders.map((so) => {
          const canCancelSeller =
            order.paidAt && ['confirmed', 'processing', 'awaiting_dispatch'].includes(so.status);
          const canReturnSeller = so.status === 'delivered';
          return (
            <section key={so.id} id="return" className="rounded-lg border border-sand bg-surface p-5 shadow-xs space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-sand pb-3">
                <div>
                  <p className="text-xs font-semibold uppercase tracking-[0.12em] text-muted">
                    Fulfilled via {so.sellerName}
                  </p>
                  <p className="text-xs text-muted">Sub-order {so.reference}</p>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <StatusBadge status={so.status} label={sellerOrderStatusLabel(so.status)} />
                  {canCancelSeller ? (
                    <Button
                      size="sm"
                      variant="ghost"
                      onClick={() => {
                        setActionError(null);
                        setCancelTarget({ sellerOrderId: so.id, label: `Cancel shipment ${so.reference}` });
                      }}
                    >
                      Cancel shipment
                    </Button>
                  ) : null}
                  {canReturnSeller ? (
                    <Button
                      size="sm"
                      variant="secondary"
                      onClick={() => {
                        setActionError(null);
                        setReturnSellerOrderId(so.id);
                      }}
                    >
                      Request Return
                    </Button>
                  ) : null}
                </div>
              </div>

              <div className="divide-y divide-sand/70">
                {so.items.map((item) => (
                  <div key={item.id} className="flex flex-col gap-3 py-3 first:pt-0 last:pb-0 sm:flex-row sm:items-center sm:justify-between">
                    <div className="flex min-w-0 items-center gap-3">
                      {item.imageUrl ? (
                        <img
                          src={item.imageUrl}
                          alt={item.name}
                          className="h-16 w-16 shrink-0 rounded border border-sand object-cover bg-paper"
                        />
                      ) : (
                        <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded border border-sand bg-paper text-[10px] text-muted">
                          No image
                        </div>
                      )}
                      <div className="min-w-0">
                        <p className="font-medium text-ink">{item.name}</p>
                        <p className="text-xs text-muted">
                          SKU: <span className="font-mono">{item.sku}</span>
                          {item.variantLabel ? ` · ${item.variantLabel}` : ''} · Qty: {item.quantity}
                        </p>
                        {item.canReview && !item.reviewed ? (
                          <button
                            type="button"
                            onClick={() => {
                              setActionError(null);
                              setReviewItemId(item.id);
                            }}
                            className="mt-1 text-xs font-semibold text-terra hover:underline"
                          >
                            Write a verified review
                          </button>
                        ) : item.reviewed ? (
                          <span className="mt-1 inline-block text-xs text-forest">✓ Review published</span>
                        ) : null}
                      </div>
                    </div>
                    <div className="text-left sm:text-right">
                      <p className="font-semibold text-forest">{formatINR(item.lineSubtotalPaise)}</p>
                      <p className="text-xs text-muted">
                        {formatINR(item.unitPricePaise)} each
                        {item.originalUnitPricePaise && item.originalUnitPricePaise > item.unitPricePaise ? (
                          <span className="ml-1.5 line-through">{formatINR(item.originalUnitPricePaise)}</span>
                        ) : null}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            </section>
          );
        })}
      </div>

      {/* Bottom 2-column: Delivery Address + Totals Breakdown */}
      <div className="grid gap-6 lg:grid-cols-2">
        <section className="rounded-lg border border-sand bg-surface p-5 shadow-xs space-y-2 text-xs">
          <h2 className="font-serif text-xl text-forest mb-2">Delivery Address &amp; Payment</h2>
          <p className="text-sm font-semibold text-ink">{order.shippingAddress.fullName}</p>
          <p className="text-ink/90">
            {order.shippingAddress.line1}
            {order.shippingAddress.line2 ? `, ${order.shippingAddress.line2}` : ''}
          </p>
          <p className="text-muted">
            {order.shippingAddress.city}, {order.shippingAddress.state} — {order.shippingAddress.pincode}
          </p>
          <p className="text-muted">Phone: {order.shippingAddress.phone}</p>
          <div className="border-t border-sand pt-3 mt-3 space-y-1">
            <p>
              <span className="text-muted">Payment Method:</span>{' '}
              <strong>{order.paymentMethod === 'cod' ? 'Cash on Delivery' : 'Razorpay Online Payment'}</strong>
            </p>
            {order.payment?.providerPaymentId ? (
              <p>
                <span className="text-muted">Payment Ref:</span>{' '}
                <span className="font-mono">{order.payment.providerPaymentId}</span>
              </p>
            ) : null}
          </div>
        </section>

        <section className="rounded-lg border border-sand bg-surface p-5 shadow-xs space-y-2 text-sm">
          <h2 className="font-serif text-xl text-forest mb-2">Order Summary</h2>
          <div className="flex justify-between">
            <span className="text-muted">Subtotal</span>
            <span>{formatINR(order.subtotalPaise)}</span>
          </div>
          {order.discountPaise > 0 ? (
            <div className="flex justify-between text-forest">
              <span>Discount {order.couponCode ? `(${order.couponCode})` : ''}</span>
              <span>-{formatINR(order.discountPaise)}</span>
            </div>
          ) : null}
          <div className="flex justify-between">
            <span className="text-muted">Shipping</span>
            <span>{order.shippingPaise > 0 ? formatINR(order.shippingPaise) : 'Free'}</span>
          </div>
          {order.codFeePaise && order.codFeePaise > 0 ? (
            <div className="flex justify-between">
              <span className="text-muted">COD Handling Fee</span>
              <span>{formatINR(order.codFeePaise)}</span>
            </div>
          ) : null}
          {order.taxPaise > 0 ? (
            <div className="flex justify-between">
              <span className="text-muted">Taxes Included</span>
              <span>{formatINR(order.taxPaise)}</span>
            </div>
          ) : null}
          <div className="flex justify-between border-t border-sand pt-2.5 text-base font-semibold text-forest">
            <span>Total Paid / Payable</span>
            <span>{formatINR(order.totalPaise)}</span>
          </div>
        </section>
      </div>

      {/* Cancel Order Modal */}
      <Modal
        open={Boolean(cancelTarget)}
        onClose={() => setCancelTarget(null)}
        title={cancelTarget?.label ?? 'Cancel order'}
        footer={
          <>
            <Button variant="ghost" onClick={() => setCancelTarget(null)}>
              Keep order
            </Button>
            <Button type="submit" form="cancel-order-form" loading={actionBusy}>
              Confirm cancellation
            </Button>
          </>
        }
      >
        <form id="cancel-order-form" onSubmit={handleCancelSubmit} className="space-y-4">
          {actionError ? <Alert tone="error">{actionError}</Alert> : null}
          <Field label="Reason for cancellation" hint="Minimum 10 characters">
            <Textarea
              rows={3}
              required
              minLength={10}
              value={cancelReason}
              onChange={(e) => setCancelReason(e.target.value)}
              placeholder="Tell us why you want to cancel…"
            />
          </Field>
        </form>
      </Modal>

      {/* Return Modal */}
      <Modal
        open={Boolean(returnSellerOrderId)}
        onClose={() => setReturnSellerOrderId(null)}
        title="Request a Return"
        footer={
          <>
            <Button variant="ghost" onClick={() => setReturnSellerOrderId(null)}>
              Cancel
            </Button>
            <Button type="submit" form="return-order-form" loading={actionBusy}>
              Submit return request
            </Button>
          </>
        }
      >
        <form id="return-order-form" onSubmit={handleReturnSubmit} className="space-y-4">
          {actionError ? <Alert tone="error">{actionError}</Alert> : null}
          <Field label="Reason for return">
            <Select value={returnReason} onChange={(e) => setReturnReason(e.target.value)}>
              <option value="Received damaged or defective item">Received damaged or defective item</option>
              <option value="Wrong product, size or variant delivered">Wrong product, size or variant delivered</option>
              <option value="Quality or finish differed from listing">Quality or finish differed from listing</option>
              <option value="Missing accessories or parts">Missing accessories or parts</option>
            </Select>
          </Field>
          <Field label="Additional details (optional)">
            <Textarea
              rows={3}
              value={returnDescription}
              onChange={(e) => setReturnDescription(e.target.value)}
              placeholder="Share details so the team can verify quickly…"
            />
          </Field>
        </form>
      </Modal>

      {/* Review Modal */}
      <Modal
        open={Boolean(reviewItemId)}
        onClose={() => setReviewItemId(null)}
        title="Write a Verified Purchase Review"
        footer={
          <>
            <Button variant="ghost" onClick={() => setReviewItemId(null)}>
              Cancel
            </Button>
            <Button type="submit" form="review-item-form" loading={actionBusy}>
              Publish Review
            </Button>
          </>
        }
      >
        <form id="review-item-form" onSubmit={handleReviewSubmit} className="space-y-4">
          {actionError ? <Alert tone="error">{actionError}</Alert> : null}
          <Field label="Rating">
            <Select value={String(reviewRating)} onChange={(e) => setReviewRating(Number(e.target.value))}>
              <option value="5">5 stars — Excellent craft &amp; quality</option>
              <option value="4">4 stars — Very good</option>
              <option value="3">3 stars — Good</option>
              <option value="2">2 stars — Below expectations</option>
              <option value="1">1 star — Poor</option>
            </Select>
          </Field>
          <Field label="Headline (optional)">
            <Input
              value={reviewTitle}
              onChange={(e) => setReviewTitle(e.target.value)}
              placeholder="Warm wool texture and clean finish"
            />
          </Field>
          <Field label="Your review" hint={`${reviewBody.trim().length}/20 min characters`}>
            <Textarea
              rows={4}
              required
              minLength={20}
              value={reviewBody}
              onChange={(e) => setReviewBody(e.target.value)}
              placeholder="Describe quality, sizing, finish and packaging…"
            />
          </Field>
        </form>
      </Modal>

      <InvoiceModal orderNumber={order.orderNumber} open={invoiceOpen} onClose={() => setInvoiceOpen(false)} />
    </div>
  );
}

export function ReturnsRefundsPage() {
  const { push } = useToast();
  const qc = useQueryClient();

  usePageMeta({ title: 'Returns & Refunds · Dear Hills', noindex: true });

  const requestsQuery = useQuery({
    queryKey: ['account-requests'],
    queryFn: () => api<AccountRequestsOverview>('/account/requests'),
  });

  const [selectedEligible, setSelectedEligible] = useState<{
    orderNumber: string;
    sellerOrderId: string;
    sellerName: string;
  } | null>(null);
  const [reason, setReason] = useState('Received damaged or defective item');
  const [description, setDescription] = useState('');
  const [busy, setBusy] = useState(false);
  const [modalError, setModalError] = useState<string | null>(null);
  const [fields, setFields] = useState<Record<string, string>>({});

  if (requestsQuery.isLoading) return <AccountDashboardSkeleton />;
  if (requestsQuery.isError || !requestsQuery.data) {
    return <AccountErrorBanner error={requestsQuery.error} onRetry={() => void requestsQuery.refetch()} />;
  }

  const { eligibleOrders, returns, refunds, cancellations } = requestsQuery.data;

  const submitReturn = async (e: FormEvent) => {
    e.preventDefault();
    if (!selectedEligible) return;
    setBusy(true);
    setModalError(null);
    setFields({});
    try {
      const res = await api<{ message: string }>(
        `/account/orders/${encodeURIComponent(selectedEligible.orderNumber)}/returns`,
        {
          method: 'POST',
          body: {
            sellerOrderId: selectedEligible.sellerOrderId,
            reason,
            description: description.trim() || undefined,
          },
        },
      );
      await qc.invalidateQueries({ queryKey: ['account-requests'] });
      await qc.invalidateQueries({ queryKey: ['account'] });
      setSelectedEligible(null);
      setDescription('');
      push(res.message);
    } catch (err) {
      setModalError(errorMessage(err));
      setFields(errorFields(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="border-b border-sand pb-4">
        <h1 className="font-serif text-3xl text-forest">Returns &amp; Refunds</h1>
        <p className="mt-1 text-sm text-muted">
          Track return eligibility, submitted return or cancellation requests, and refund payouts.
        </p>
      </div>

      {/* Return Eligible Delivered Orders */}
      <section className="rounded-lg border border-sand bg-surface p-5 shadow-xs">
        <h2 className="font-serif text-xl text-forest">Eligible for Return (7-Day Window)</h2>
        {eligibleOrders.length === 0 ? (
          <p className="mt-2 text-xs text-muted">No delivered orders are currently within an open return window.</p>
        ) : (
          <div className="mt-4 grid gap-3 sm:grid-cols-2">
            {eligibleOrders.map((item) => (
              <div key={item.sellerOrderId} className="rounded border border-sand bg-paper/45 p-4 text-xs space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <Link to={`/account/orders/${item.orderNumber}`} className="font-mono font-semibold text-forest hover:underline">
                    {item.orderNumber}
                  </Link>
                  {item.returnDeadline ? <Badge tone="terra">Return by {formatDate(item.returnDeadline)}</Badge> : null}
                </div>
                <p className="text-sm font-medium text-ink">{item.firstItemName}</p>
                <p className="text-muted">
                  Seller: {item.sellerName} · {item.itemCount} item{item.itemCount === 1 ? '' : 's'} ·{' '}
                  <strong className="text-forest">{formatINR(item.totalPaise)}</strong>
                </p>
                <Button
                  size="sm"
                  onClick={() => {
                    setModalError(null);
                    setSelectedEligible({
                      orderNumber: item.orderNumber,
                      sellerOrderId: item.sellerOrderId,
                      sellerName: item.sellerName,
                    });
                  }}
                >
                  Request Return
                </Button>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Return Requests */}
      <section className="rounded-lg border border-sand bg-surface p-5 shadow-xs">
        <h2 className="font-serif text-xl text-forest mb-3">Return Requests</h2>
        {returns.length === 0 ? (
          <p className="text-xs text-muted">No return requests submitted yet.</p>
        ) : (
          <div className="divide-y divide-sand">
            {returns.map((ret) => (
              <div key={ret.id} className="flex flex-wrap items-start justify-between gap-3 py-3 first:pt-0 last:pb-0 text-xs">
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <Link to={`/account/orders/${ret.orderNumber}`} className="font-mono font-semibold text-forest hover:underline">
                      {ret.orderNumber}
                    </Link>
                    {ret.sellerName ? <span className="text-muted">({ret.sellerName})</span> : null}
                  </div>
                  <p className="text-sm font-medium text-ink">{ret.reason}</p>
                  {ret.description ? <p className="text-muted">{ret.description}</p> : null}
                  {ret.resolutionNote ? <p className="text-forest">Note: {ret.resolutionNote}</p> : null}
                  <p className="text-muted">Submitted {relativeDate(ret.createdAt)}</p>
                </div>
                <div className="text-right space-y-1">
                  <StatusBadge status={ret.status} />
                  <p className="font-semibold text-forest">{formatINR(ret.requestedAmountPaise)}</p>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Refunds History */}
      <section className="rounded-lg border border-sand bg-surface p-5 shadow-xs">
        <h2 className="font-serif text-xl text-forest mb-3">Refunds</h2>
        {refunds.length === 0 ? (
          <p className="text-xs text-muted">No refunds have been initiated on this account.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[540px] text-left text-xs">
              <thead>
                <tr className="border-b border-sand text-[11px] uppercase tracking-[0.1em] text-muted">
                  <th className="py-2 pr-3">Order</th>
                  <th className="py-2 pr-3">Amount</th>
                  <th className="py-2 pr-3">Reason</th>
                  <th className="py-2 pr-3">Reference</th>
                  <th className="py-2">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-sand/70">
                {refunds.map((rf) => (
                  <tr key={rf.id}>
                    <td className="py-2.5 pr-3 font-mono font-semibold text-forest">
                      <Link to={`/account/orders/${rf.orderNumber}`} className="hover:underline">
                        {rf.orderNumber}
                      </Link>
                    </td>
                    <td className="py-2.5 pr-3 font-semibold text-ink">{formatINR(rf.amountPaise)}</td>
                    <td className="py-2.5 pr-3 text-muted">{rf.reason}</td>
                    <td className="py-2.5 pr-3 font-mono text-muted">{rf.providerRefundId ?? 'Pending bank ref'}</td>
                    <td className="py-2.5">
                      <StatusBadge status={rf.status} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {/* Cancellation Requests */}
      {cancellations.length > 0 ? (
        <section className="rounded-lg border border-sand bg-surface p-5 shadow-xs">
          <h2 className="font-serif text-xl text-forest mb-3">Cancellation Requests</h2>
          <div className="divide-y divide-sand text-xs">
            {cancellations.map((c) => (
              <div key={c.id} className="flex flex-wrap items-start justify-between gap-2 py-3 first:pt-0 last:pb-0">
                <div>
                  <Link to={`/account/orders/${c.orderNumber}`} className="font-mono font-semibold text-forest hover:underline">
                    {c.orderNumber}
                  </Link>
                  <p className="mt-0.5 text-sm text-ink">{c.reason}</p>
                  {c.resolutionNote ? <p className="text-muted">Update: {c.resolutionNote}</p> : null}
                  <p className="text-muted">{formatDateTime(c.createdAt)}</p>
                </div>
                <StatusBadge status={c.status} />
              </div>
            ))}
          </div>
        </section>
      ) : null}

      <Modal
        open={Boolean(selectedEligible)}
        onClose={() => setSelectedEligible(null)}
        title={`Request Return · ${selectedEligible?.orderNumber ?? ''}`}
        footer={
          <>
            <Button variant="ghost" onClick={() => setSelectedEligible(null)}>
              Cancel
            </Button>
            <Button type="submit" form="eligible-return-form" loading={busy}>
              Submit request
            </Button>
          </>
        }
      >
        <form id="eligible-return-form" onSubmit={submitReturn} className="space-y-4">
          {modalError ? <Alert tone="error">{modalError}</Alert> : null}
          <Field label="Reason" error={fields.reason}>
            <Select value={reason} onChange={(e) => setReason(e.target.value)}>
              <option value="Received damaged or defective item">Received damaged or defective item</option>
              <option value="Wrong product, size or variant delivered">Wrong product, size or variant delivered</option>
              <option value="Quality or finish differed from listing">Quality or finish differed from listing</option>
              <option value="Missing accessories or parts">Missing accessories or parts</option>
            </Select>
          </Field>
          <Field label="Details (optional)" error={fields.description}>
            <Textarea
              rows={3}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Explain what arrived and how we can resolve it…"
            />
          </Field>
        </form>
      </Modal>
    </div>
  );
}
