import { useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import {
  formatINR,
  type AccountCouponItem,
  type AccountCouponRedemption,
  type AccountPaymentTransaction,
  type AccountRefundSummary,
  type Address,
  type RecentlyViewedProduct,
} from '@shared/types';
import {
  Alert,
  Badge,
  Button,
  EmptyState,
  Field,
  Input,
  LinkButton,
  Modal,
  Select,
  StatusBadge,
} from '@/components/ui';
import { api, errorFields, errorMessage } from '@/lib/api';
import { formatDate, formatDateTime, orderStatusLabel, relativeDate } from '@/lib/format';
import { useToast } from '@/lib/toast';
import { usePageMeta } from '@/lib/usePageMeta';
import {
  AccountDashboardSkeleton,
  AccountErrorBanner,
  AccountIcon,
} from '@/pages/account/AccountComponents';

interface WishlistItem {
  productId: string;
  slug: string;
  name: string;
  pricePaise: number;
  imageUrl: string | null;
  imageAlt: string | null;
  sellerName: string;
  stock: number;
  available: boolean;
  variantId: string | null;
  variantLabel: string | null;
}

const INDIAN_STATES = [
  'Andhra Pradesh',
  'Arunachal Pradesh',
  'Assam',
  'Bihar',
  'Chhattisgarh',
  'Delhi',
  'Goa',
  'Gujarat',
  'Haryana',
  'Himachal Pradesh',
  'Jammu and Kashmir',
  'Jharkhand',
  'Karnataka',
  'Kerala',
  'Ladakh',
  'Madhya Pradesh',
  'Maharashtra',
  'Manipur',
  'Meghalaya',
  'Mizoram',
  'Nagaland',
  'Odisha',
  'Puducherry',
  'Punjab',
  'Rajasthan',
  'Sikkim',
  'Tamil Nadu',
  'Telangana',
  'Tripura',
  'Uttar Pradesh',
  'Uttarakhand',
  'West Bengal',
];

export function WishlistPage() {
  const { push } = useToast();
  const qc = useQueryClient();

  usePageMeta({ title: 'My Wishlist · Dear Hills', noindex: true });

  const wishlistQuery = useQuery({
    queryKey: ['wishlist'],
    queryFn: () => api<{ items: WishlistItem[] }>('/account/wishlist'),
  });

  const [busyId, setBusyId] = useState<string | null>(null);

  if (wishlistQuery.isLoading) return <AccountDashboardSkeleton />;
  if (wishlistQuery.isError || !wishlistQuery.data) {
    return <AccountErrorBanner error={wishlistQuery.error} onRetry={() => void wishlistQuery.refetch()} />;
  }

  const items = wishlistQuery.data.items;

  const moveToBag = async (item: WishlistItem) => {
    setBusyId(item.productId);
    try {
      await api('/cart/items', {
        method: 'POST',
        body: {
          productId: item.productId,
          quantity: 1,
          variantId: item.variantId ?? undefined,
        },
      });
      await qc.invalidateQueries({ queryKey: ['cart'] });
      push(`Added ${item.name} to your bag.`, 'success');
    } catch (err) {
      push(errorMessage(err), 'error');
    } finally {
      setBusyId(null);
    }
  };

  const removeItem = async (productId: string) => {
    setBusyId(productId);
    try {
      await api(`/account/wishlist/${encodeURIComponent(productId)}`, { method: 'DELETE' });
      await qc.invalidateQueries({ queryKey: ['wishlist'] });
      await qc.invalidateQueries({ queryKey: ['account'] });
      push('Removed from wishlist.', 'info');
    } catch (err) {
      push(errorMessage(err), 'error');
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-sand pb-4">
        <div>
          <h1 className="font-serif text-3xl text-forest">My Wishlist</h1>
          <p className="mt-1 text-sm text-muted">
            {items.length} saved product{items.length === 1 ? '' : 's'} with live stock and variant selections.
          </p>
        </div>
        <LinkButton to="/cart" variant="secondary" size="sm">
          Go to Bag
        </LinkButton>
      </div>

      {items.length === 0 ? (
        <EmptyState
          eyebrow="Wishlist empty"
          title="Save items you love for later"
          body="Tap the heart icon on any Dear Hills product to bookmark it here with your chosen size or colour."
          action={<LinkButton to="/products">Explore Products</LinkButton>}
        />
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {items.map((item) => (
            <article key={item.productId} className="flex flex-col rounded-lg border border-sand bg-surface overflow-hidden shadow-xs">
              <Link to={`/products/${item.slug}`} className="relative aspect-[4/3] bg-paper overflow-hidden">
                {item.imageUrl ? (
                  <img
                    src={item.imageUrl}
                    alt={item.imageAlt ?? item.name}
                    className="h-full w-full object-cover transition-transform duration-300 hover:scale-105"
                  />
                ) : (
                  <div className="flex h-full items-center justify-center text-xs text-muted">No product image</div>
                )}
              </Link>
              <div className="flex flex-1 flex-col justify-between p-4 space-y-3">
                <div>
                  <p className="text-[11px] font-medium uppercase tracking-[0.1em] text-muted">{item.sellerName}</p>
                  <Link to={`/products/${item.slug}`} className="mt-1 block font-serif text-lg leading-snug text-forest hover:underline">
                    {item.name}
                  </Link>
                  <div className="mt-2 flex flex-wrap items-center gap-2">
                    <span className="font-semibold text-sm text-ink">{formatINR(item.pricePaise)}</span>
                    {item.variantLabel ? <Badge tone="neutral">{item.variantLabel}</Badge> : null}
                    <Badge tone={item.available ? 'forest' : 'terra'}>
                      {!item.available ? 'Out of stock' : item.stock <= 5 ? `Only ${item.stock} left` : 'In stock'}
                    </Badge>
                  </div>
                </div>
                <div className="flex gap-2 pt-2 border-t border-sand/70">
                  <Button
                    size="sm"
                    className="flex-1"
                    disabled={!item.available}
                    loading={busyId === item.productId}
                    onClick={() => void moveToBag(item)}
                  >
                    Add to Bag
                  </Button>
                  <Button
                    size="sm"
                    variant="ghost"
                    loading={busyId === item.productId}
                    onClick={() => void removeItem(item.productId)}
                  >
                    Remove
                  </Button>
                </div>
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}

export function RecentlyViewedPage() {
  const { push } = useToast();
  const qc = useQueryClient();
  const [clearing, setClearing] = useState(false);

  usePageMeta({ title: 'Recently Viewed · Dear Hills', noindex: true });

  const query = useQuery({
    queryKey: ['account-recently-viewed'],
    queryFn: () => api<{ items: RecentlyViewedProduct[] }>('/account/recently-viewed'),
  });

  if (query.isLoading) return <AccountDashboardSkeleton />;
  if (query.isError || !query.data) {
    return <AccountErrorBanner error={query.error} onRetry={() => void query.refetch()} />;
  }

  const items = query.data.items;

  const clearHistory = async () => {
    setClearing(true);
    try {
      await api('/account/recently-viewed', { method: 'DELETE' });
      await qc.invalidateQueries({ queryKey: ['account-recently-viewed'] });
      await qc.invalidateQueries({ queryKey: ['account'] });
      push('Recently viewed history cleared.');
    } catch (err) {
      push(errorMessage(err), 'error');
    } finally {
      setClearing(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-sand pb-4">
        <div>
          <h1 className="font-serif text-3xl text-forest">Recently Viewed</h1>
          <p className="mt-1 text-sm text-muted">Products you opened recently while signed in.</p>
        </div>
        {items.length > 0 ? (
          <Button size="sm" variant="secondary" loading={clearing} onClick={() => void clearHistory()}>
            Clear History
          </Button>
        ) : null}
      </div>

      {items.length === 0 ? (
        <EmptyState
          eyebrow="No browsing history"
          title="No recently viewed products"
          body="As you browse handcrafted goods and Dear Hills Select products while signed in, they appear here."
          action={<LinkButton to="/products">Discover Products</LinkButton>}
        />
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {items.map((item) => (
            <Link
              key={item.id}
              to={`/products/${item.slug}`}
              className="group rounded-lg border border-sand bg-surface overflow-hidden shadow-xs transition-colors hover:border-forest/40"
            >
              <div className="aspect-square bg-paper overflow-hidden">
                {item.imageUrl ? (
                  <img
                    src={item.imageUrl}
                    alt={item.imageAlt ?? item.name}
                    className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
                  />
                ) : (
                  <div className="flex h-full items-center justify-center text-xs text-muted">No photo</div>
                )}
              </div>
              <div className="p-3.5 space-y-1">
                <p className="truncate font-serif text-base text-forest">{item.name}</p>
                <div className="flex items-center gap-2 text-xs">
                  <span className="font-semibold text-ink">{formatINR(item.pricePaise)}</span>
                  {item.compareAtPricePaise && item.compareAtPricePaise > item.pricePaise ? (
                    <span className="line-through text-muted">{formatINR(item.compareAtPricePaise)}</span>
                  ) : null}
                </div>
                <p className="text-[11px] text-muted">Viewed {relativeDate(item.viewedAt)}</p>
              </div>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}

export function CouponsOffersPage() {
  const { push } = useToast();
  usePageMeta({ title: 'Coupons & Offers · Dear Hills', noindex: true });

  const query = useQuery({
    queryKey: ['account-coupons'],
    queryFn: () => api<{ coupons: AccountCouponItem[]; redemptions: AccountCouponRedemption[] }>('/account/coupons'),
  });

  if (query.isLoading) return <AccountDashboardSkeleton />;
  if (query.isError || !query.data) {
    return <AccountErrorBanner error={query.error} onRetry={() => void query.refetch()} />;
  }

  const { coupons, redemptions } = query.data;

  const copyCode = async (code: string) => {
    try {
      await navigator.clipboard.writeText(code);
      push(`Copied code ${code} — apply it at checkout.`, 'success');
    } catch {
      push(`Coupon code: ${code}`, 'info');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-sand pb-4">
        <div>
          <h1 className="font-serif text-3xl text-forest">Coupons &amp; Offers</h1>
          <p className="mt-1 text-sm text-muted">Live marketplace promotion codes eligible at checkout.</p>
        </div>
        <LinkButton to="/cart" size="sm" variant="secondary">
          Apply in Bag
        </LinkButton>
      </div>

      <section className="space-y-4">
        <h2 className="font-serif text-xl text-forest">Active Promotional Codes</h2>
        {coupons.length === 0 ? (
          <EmptyState
            eyebrow="No active codes"
            title="No marketplace coupons are currently active"
            body="When seasonal offers or category promotions go live, active discount codes appear here automatically."
          />
        ) : (
          <div className="grid gap-4 sm:grid-cols-2">
            {coupons.map((c) => (
              <div key={c.id} className="rounded-lg border border-sand bg-surface p-5 shadow-xs space-y-3">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <span className="inline-block rounded border border-dashed border-forest/50 bg-butter/50 px-3 py-1 font-mono text-sm font-bold tracking-wider text-forest">
                      {c.code}
                    </span>
                    <p className="mt-2 font-medium text-ink">
                      {c.type === 'percent' ? `${c.value}% OFF` : `${formatINR(c.value)} OFF`}
                    </p>
                  </div>
                  <Button size="sm" variant="secondary" onClick={() => void copyCode(c.code)}>
                    Copy Code
                  </Button>
                </div>
                <p className="text-xs text-muted">{c.description}</p>
                <div className="flex flex-wrap gap-2 text-[11px] text-muted border-t border-sand pt-3">
                  {c.minOrderPaise > 0 ? <span>Min. order {formatINR(c.minOrderPaise)}</span> : <span>No minimum order</span>}
                  {c.maxDiscountPaise ? <span>· Up to {formatINR(c.maxDiscountPaise)} off</span> : null}
                  {c.endsAt ? <span>· Valid until {formatDate(c.endsAt)}</span> : null}
                  {c.remainingForUser !== null ? (
                    <span className="text-forest font-medium">
                      · {c.remainingForUser} use{c.remainingForUser === 1 ? '' : 's'} left
                    </span>
                  ) : null}
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {redemptions.length > 0 ? (
        <section className="rounded-lg border border-sand bg-surface p-5 shadow-xs">
          <h2 className="font-serif text-xl text-forest mb-3">Your Redeemed Coupons</h2>
          <div className="overflow-x-auto">
            <table className="w-full min-w-[460px] text-left text-xs">
              <thead>
                <tr className="border-b border-sand text-[11px] uppercase tracking-[0.1em] text-muted">
                  <th className="py-2 pr-3">Code</th>
                  <th className="py-2 pr-3">Order</th>
                  <th className="py-2 pr-3">Saved</th>
                  <th className="py-2">Date</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-sand/70">
                {redemptions.map((r) => (
                  <tr key={r.id}>
                    <td className="py-2.5 pr-3 font-mono font-semibold text-forest">{r.code}</td>
                    <td className="py-2.5 pr-3">
                      <Link to={`/account/orders/${r.orderNumber}`} className="font-mono hover:underline">
                        {r.orderNumber}
                      </Link>
                    </td>
                    <td className="py-2.5 pr-3 font-semibold text-ink">{formatINR(r.discountPaise)}</td>
                    <td className="py-2.5 text-muted">{formatDate(r.redeemedAt)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      ) : null}
    </div>
  );
}

const EMPTY_ADDR = {
  label: 'Home',
  fullName: '',
  phone: '',
  line1: '',
  line2: '',
  landmark: '',
  city: '',
  state: 'Himachal Pradesh',
  pincode: '',
  country: 'India',
  isDefault: false,
};

export function AddressesPage() {
  const { push } = useToast();
  const qc = useQueryClient();

  usePageMeta({ title: 'Saved Addresses · Dear Hills', noindex: true });

  const addressesQuery = useQuery({
    queryKey: ['addresses'],
    queryFn: () => api<{ addresses: Address[] }>('/account/addresses'),
  });

  const [editingId, setEditingId] = useState<string | null>(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [form, setForm] = useState(EMPTY_ADDR);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [fields, setFields] = useState<Record<string, string>>({});

  if (addressesQuery.isLoading) return <AccountDashboardSkeleton />;
  if (addressesQuery.isError || !addressesQuery.data) {
    return <AccountErrorBanner error={addressesQuery.error} onRetry={() => void addressesQuery.refetch()} />;
  }

  const addresses = addressesQuery.data.addresses;

  const openNew = () => {
    setEditingId(null);
    setForm({ ...EMPTY_ADDR, isDefault: addresses.length === 0 });
    setError(null);
    setFields({});
    setModalOpen(true);
  };

  const openEdit = (addr: Address) => {
    setEditingId(addr.id);
    setForm({
      label: addr.label || 'Home',
      fullName: addr.fullName,
      phone: addr.phone,
      line1: addr.line1,
      line2: addr.line2 ?? '',
      landmark: addr.landmark ?? '',
      city: addr.city,
      state: addr.state,
      pincode: addr.pincode,
      country: addr.country ?? 'India',
      isDefault: addr.isDefault,
    });
    setError(null);
    setFields({});
    setModalOpen(true);
  };

  const handleSave = async (e: FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError(null);
    setFields({});
    try {
      const payload = {
        label: form.label.trim() || 'Home',
        fullName: form.fullName.trim(),
        phone: form.phone.trim(),
        line1: form.line1.trim(),
        line2: form.line2.trim() || undefined,
        landmark: form.landmark.trim() || undefined,
        city: form.city.trim(),
        state: form.state.trim(),
        pincode: form.pincode.trim(),
        country: form.country.trim() || 'India',
        isDefault: form.isDefault,
      };
      if (editingId) {
        await api(`/account/addresses/${encodeURIComponent(editingId)}`, { method: 'PATCH', body: payload });
      } else {
        await api('/account/addresses', { method: 'POST', body: payload });
      }
      await qc.invalidateQueries({ queryKey: ['addresses'] });
      await qc.invalidateQueries({ queryKey: ['account'] });
      setModalOpen(false);
      push(editingId ? 'Address updated.' : 'Address added.');
    } catch (err) {
      setError(errorMessage(err));
      setFields(errorFields(err));
    } finally {
      setBusy(false);
    }
  };

  const handleSetDefault = async (id: string) => {
    try {
      await api(`/account/addresses/${encodeURIComponent(id)}/default`, { method: 'POST' });
      await qc.invalidateQueries({ queryKey: ['addresses'] });
      push('Default delivery address updated.');
    } catch (err) {
      push(errorMessage(err), 'error');
    }
  };

  const handleDelete = async (id: string) => {
    try {
      await api(`/account/addresses/${encodeURIComponent(id)}`, { method: 'DELETE' });
      await qc.invalidateQueries({ queryKey: ['addresses'] });
      await qc.invalidateQueries({ queryKey: ['account'] });
      push('Address deleted.', 'info');
    } catch (err) {
      push(errorMessage(err), 'error');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-sand pb-4">
        <div>
          <h1 className="font-serif text-3xl text-forest">Saved Addresses</h1>
          <p className="mt-1 text-sm text-muted">Delivery locations used during checkout across India.</p>
        </div>
        <Button size="sm" onClick={openNew}>
          Add New Address
        </Button>
      </div>

      {addresses.length === 0 ? (
        <EmptyState
          eyebrow="Address book empty"
          title="No saved delivery addresses"
          body="Add your Home, Work, or gift recipient address so checkout takes a single click."
          action={<Button onClick={openNew}>Add First Address</Button>}
        />
      ) : (
        <div className="grid gap-4 sm:grid-cols-2">
          {addresses.map((addr) => (
            <article
              key={addr.id}
              className={`flex flex-col justify-between rounded-lg border p-5 shadow-xs ${
                addr.isDefault ? 'border-forest bg-surface' : 'border-sand bg-surface'
              }`}
            >
              <div className="space-y-1.5 text-sm">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <Badge tone={addr.isDefault ? 'forest' : 'neutral'}>{addr.label}</Badge>
                    {addr.isDefault ? <Badge tone="terra">Default Address</Badge> : null}
                  </div>
                </div>
                <p className="pt-1 font-semibold text-forest">{addr.fullName}</p>
                <p className="text-ink/90">
                  {addr.line1}
                  {addr.line2 ? `, ${addr.line2}` : ''}
                </p>
                {addr.landmark ? <p className="text-xs text-muted">Landmark: {addr.landmark}</p> : null}
                <p className="text-muted">
                  {addr.city}, {addr.state} — <strong className="text-ink">{addr.pincode}</strong>
                </p>
                <p className="text-xs text-muted">{addr.country ?? 'India'}</p>
                <p className="pt-1 text-xs font-medium text-ink">Mobile: {addr.phone}</p>
              </div>

              <div className="mt-4 flex flex-wrap gap-2 border-t border-sand pt-3">
                <Button size="sm" variant="secondary" onClick={() => openEdit(addr)}>
                  Edit
                </Button>
                {!addr.isDefault ? (
                  <Button size="sm" variant="ghost" onClick={() => void handleSetDefault(addr.id)}>
                    Set as Default
                  </Button>
                ) : null}
                <Button
                  size="sm"
                  variant="ghost"
                  className="text-terra hover:bg-terra/10"
                  onClick={() => void handleDelete(addr.id)}
                >
                  Delete
                </Button>
              </div>
            </article>
          ))}
        </div>
      )}

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editingId ? 'Edit Address' : 'Add Delivery Address'}
        wide
        footer={
          <>
            <Button variant="ghost" onClick={() => setModalOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" form="address-modal-form" loading={busy}>
              Save Address
            </Button>
          </>
        }
      >
        <form id="address-modal-form" onSubmit={handleSave} className="space-y-4">
          {error ? <Alert tone="error">{error}</Alert> : null}

          <div>
            <p className="mb-1.5 text-xs font-semibold uppercase tracking-[0.12em] text-muted">Address Type</p>
            <div className="flex flex-wrap gap-2">
              {['Home', 'Work', 'Other'].map((tag) => (
                <button
                  key={tag}
                  type="button"
                  onClick={() => setForm((f) => ({ ...f, label: tag }))}
                  className={`min-h-9 rounded border px-3 text-xs font-semibold ${
                    form.label === tag ? 'border-forest bg-forest text-paper' : 'border-sand bg-paper text-ink'
                  }`}
                >
                  {tag}
                </button>
              ))}
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Recipient Full Name" error={fields.fullName}>
              <Input required value={form.fullName} onChange={(e) => setForm((f) => ({ ...f, fullName: e.target.value }))} />
            </Field>
            <Field label="10-Digit Mobile Number" error={fields.phone}>
              <Input
                required
                pattern="[6-9][0-9]{9}"
                placeholder="9876543210"
                value={form.phone}
                onChange={(e) => setForm((f) => ({ ...f, phone: e.target.value }))}
              />
            </Field>
          </div>

          <Field label="Flat / House / Street" error={fields.line1}>
            <Input required value={form.line1} onChange={(e) => setForm((f) => ({ ...f, line1: e.target.value }))} />
          </Field>

          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Area / Colony / Sector (optional)" error={fields.line2}>
              <Input value={form.line2} onChange={(e) => setForm((f) => ({ ...f, line2: e.target.value }))} />
            </Field>
            <Field label="Landmark (optional)" error={fields.landmark}>
              <Input value={form.landmark} placeholder="Near Post Office…" onChange={(e) => setForm((f) => ({ ...f, landmark: e.target.value }))} />
            </Field>
          </div>

          <div className="grid gap-4 sm:grid-cols-3">
            <Field label="City / Town" error={fields.city}>
              <Input required value={form.city} onChange={(e) => setForm((f) => ({ ...f, city: e.target.value }))} />
            </Field>
            <Field label="State" error={fields.state}>
              <Select value={form.state} onChange={(e) => setForm((f) => ({ ...f, state: e.target.value }))}>
                {INDIAN_STATES.map((st) => (
                  <option key={st} value={st}>
                    {st}
                  </option>
                ))}
              </Select>
            </Field>
            <Field label="PIN Code" error={fields.pincode}>
              <Input
                required
                pattern="[1-9][0-9]{5}"
                maxLength={6}
                placeholder="175131"
                value={form.pincode}
                onChange={(e) => setForm((f) => ({ ...f, pincode: e.target.value }))}
              />
            </Field>
          </div>

          <label className="flex items-center gap-2 text-xs text-ink">
            <input
              type="checkbox"
              checked={form.isDefault}
              onChange={(e) => setForm((f) => ({ ...f, isDefault: e.target.checked }))}
              className="accent-forest"
            />
            <span>Make this my default delivery address</span>
          </label>
        </form>
      </Modal>
    </div>
  );
}

export function PaymentsPage() {
  usePageMeta({ title: 'Payments & Refunds · Dear Hills', noindex: true });

  const query = useQuery({
    queryKey: ['account-payments'],
    queryFn: () =>
      api<{
        payments: AccountPaymentTransaction[];
        refunds: AccountRefundSummary[];
      }>('/account/payments'),
  });

  if (query.isLoading) return <AccountDashboardSkeleton />;
  if (query.isError || !query.data) {
    return <AccountErrorBanner error={query.error} onRetry={() => void query.refetch()} />;
  }

  const { payments, refunds } = query.data;

  return (
    <div className="space-y-6">
      <div className="border-b border-sand pb-4">
        <h1 className="font-serif text-3xl text-forest">Payments &amp; Transaction History</h1>
        <p className="mt-1 text-sm text-muted">
          Verified order payments, Razorpay payment references, Cash on Delivery records, and refund credits.
        </p>
      </div>

      <Alert tone="info" title="Secure checkout processing">
        Dear Hills processes online payments via Razorpay (UPI, cards, netbanking) and Cash on Delivery where eligible. Raw card numbers are never stored on our servers.
      </Alert>

      <section className="rounded-lg border border-sand bg-surface p-5 shadow-xs">
        <div className="mb-3 flex items-center gap-2">
          <AccountIcon name="creditCard" className="h-4 w-4 text-forest" />
          <h2 className="font-serif text-xl text-forest">Order Payment Transactions</h2>
        </div>
        {payments.length === 0 ? (
          <p className="text-xs text-muted">No recorded payment transactions yet.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[600px] text-left text-xs">
              <thead>
                <tr className="border-b border-sand text-[11px] uppercase tracking-[0.1em] text-muted">
                  <th className="py-2 pr-3">Order</th>
                  <th className="py-2 pr-3">Date</th>
                  <th className="py-2 pr-3">Method</th>
                  <th className="py-2 pr-3">Payment ID</th>
                  <th className="py-2 pr-3">Amount</th>
                  <th className="py-2">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-sand/70">
                {payments.map((p) => (
                  <tr key={p.id}>
                    <td className="py-3 pr-3 font-mono font-semibold text-forest">
                      <Link to={`/account/orders/${p.orderNumber}`} className="hover:underline">
                        {p.orderNumber}
                      </Link>
                    </td>
                    <td className="py-3 pr-3 text-muted whitespace-nowrap">{formatDateTime(p.verifiedAt ?? p.createdAt)}</td>
                    <td className="py-3 pr-3 text-ink">
                      {p.paymentMethod === 'cod' ? 'Cash on Delivery' : `Razorpay${p.method ? ` · ${p.method.toUpperCase()}` : ''}`}
                    </td>
                    <td className="py-3 pr-3 font-mono text-muted">{p.providerPaymentId ?? '—'}</td>
                    <td className="py-3 pr-3 font-semibold text-forest">{formatINR(p.amountPaise)}</td>
                    <td className="py-3">
                      <StatusBadge status={p.status} label={p.status === 'paid' ? 'Paid' : orderStatusLabel(p.status)} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <section className="rounded-lg border border-sand bg-surface p-5 shadow-xs">
        <h2 className="font-serif text-xl text-forest mb-3">Refund Credits</h2>
        {refunds.length === 0 ? (
          <p className="text-xs text-muted">No refund transactions on your account.</p>
        ) : (
          <div className="divide-y divide-sand text-xs">
            {refunds.map((rf) => (
              <div key={rf.id} className="flex flex-wrap items-center justify-between gap-2 py-3 first:pt-0 last:pb-0">
                <div>
                  <Link to={`/account/orders/${rf.orderNumber}`} className="font-mono font-semibold text-forest hover:underline">
                    {rf.orderNumber}
                  </Link>
                  <p className="text-muted">{rf.reason} · Ref: {rf.providerRefundId ?? 'Processing'}</p>
                  <p className="text-muted">{formatDateTime(rf.completedAt ?? rf.createdAt)}</p>
                </div>
                <div className="text-right">
                  <p className="font-semibold text-forest">{formatINR(rf.amountPaise)}</p>
                  <StatusBadge status={rf.status} />
                </div>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
