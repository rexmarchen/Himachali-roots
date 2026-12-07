import type { ProductDetail, ProductSummary } from '@shared/types';

declare global {
  interface Window {
    dataLayer?: unknown[];
    gtag?: (...args: unknown[]) => void;
  }
}

const CONSENT_STORAGE_KEY = 'dearhills_consent_v1';
const ATTRIBUTION_STORAGE_KEY = 'dearhills_attribution_v1';
const PURCHASE_DEDUPE_PREFIX = 'dh_ga_purchase_';

const TRACKED_ATTRIBUTION_KEYS = [
  'utm_source',
  'utm_medium',
  'utm_campaign',
  'utm_term',
  'utm_content',
  'gclid',
  'fbclid',
  'wbraid',
  'gbraid',
] as const;

let activeMeasurementId: string | null = null;
const recordedPurchasesMemory = new Set<string>();

function isExcludedAnalyticsRoute(path = typeof window !== 'undefined' ? window.location.pathname : ''): boolean {
  return /^\/(admin|ops|internal|dev)(\/|$)/i.test(path);
}

function captureAttributionFromUrl(): Record<string, string> {
  if (typeof window === 'undefined') return {};
  try {
    const params = new URLSearchParams(window.location.search);
    const existingRaw = window.sessionStorage.getItem(ATTRIBUTION_STORAGE_KEY);
    const stored: Record<string, string> = existingRaw ? (JSON.parse(existingRaw) as Record<string, string>) : {};
    let changed = false;
    for (const key of TRACKED_ATTRIBUTION_KEYS) {
      const val = params.get(key)?.trim();
      if (val) {
        stored[key] = val.slice(0, 120);
        changed = true;
      }
    }
    if (!stored.landing_page && window.location.pathname) {
      stored.landing_page = window.location.pathname.slice(0, 180);
      changed = true;
    }
    if (changed) {
      window.sessionStorage.setItem(ATTRIBUTION_STORAGE_KEY, JSON.stringify(stored));
    }
    return stored;
  } catch {
    return {};
  }
}

export function getStoredAttribution(): Record<string, string> {
  if (typeof window === 'undefined') return {};
  return captureAttributionFromUrl();
}

function readConsentGranted(): boolean {
  if (typeof window === 'undefined') return true;
  try {
    const raw = window.localStorage.getItem(CONSENT_STORAGE_KEY);
    if (raw === 'denied') return false;
  } catch {
    // Ignore storage read failure and fall back to default.
  }
  return true;
}

function canonicalItemId(item: { sku?: string | null; productId?: string; id?: string; slug?: string }): string {
  const sku = typeof item.sku === 'string' ? item.sku.trim() : '';
  if (sku) return sku;
  if (item.productId) return item.productId;
  if (item.id) return item.id;
  return item.slug ?? 'unknown';
}

function toGa4Item(
  item: {
    id?: string;
    productId?: string;
    sku?: string | null;
    slug?: string;
    name: string;
    categoryName?: string;
    sellerName?: string;
    pricePaise: number;
  },
  quantity = 1,
  variantLabel?: string | null,
  index?: number,
) {
  return {
    item_id: canonicalItemId(item),
    item_name: item.name,
    item_brand: 'Dear Hills',
    ...(item.categoryName ? { item_category: item.categoryName } : {}),
    ...(item.sellerName ? { affiliation: item.sellerName } : {}),
    ...(variantLabel ? { item_variant: variantLabel } : {}),
    ...(typeof index === 'number' ? { index } : {}),
    price: Number((item.pricePaise / 100).toFixed(2)),
    quantity,
  };
}

function pushEvent(eventName: string, params: Record<string, unknown>): void {
  if (typeof window === 'undefined' || !activeMeasurementId || typeof window.gtag !== 'function') return;
  if (isExcludedAnalyticsRoute()) return;
  const attribution = captureAttributionFromUrl();
  window.gtag('event', eventName, {
    ...params,
    ...(attribution.utm_source ? { campaign_source: attribution.utm_source } : {}),
    ...(attribution.utm_medium ? { campaign_medium: attribution.utm_medium } : {}),
    ...(attribution.utm_campaign ? { campaign_name: attribution.utm_campaign } : {}),
    ...(attribution.gclid ? { gclid: attribution.gclid } : {}),
  });
}

export function initAnalytics(measurementId?: string | null): void {
  if (typeof window === 'undefined') return;
  captureAttributionFromUrl();
  const cleanId = measurementId?.trim();
  if (!cleanId || !/^G-[A-Z0-9]+$/i.test(cleanId)) return;
  if (activeMeasurementId === cleanId) return;

  activeMeasurementId = cleanId;
  window.dataLayer = window.dataLayer || [];
  if (typeof window.gtag !== 'function') {
    window.gtag = function gtag(...args: unknown[]) {
      window.dataLayer!.push(args);
    };
  }

  const consentGranted = readConsentGranted();
  window.gtag('consent', 'default', {
    ad_storage: consentGranted ? 'granted' : 'denied',
    ad_user_data: consentGranted ? 'granted' : 'denied',
    ad_personalization: consentGranted ? 'granted' : 'denied',
    analytics_storage: consentGranted ? 'granted' : 'denied',
    wait_for_update: 500,
  });

  if (!document.querySelector(`script[data-ga4-id="${cleanId}"]`)) {
    const script = document.createElement('script');
    script.async = true;
    script.src = `https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(cleanId)}`;
    script.dataset.ga4Id = cleanId;
    document.head.appendChild(script);
  }

  window.gtag('js', new Date());
  window.gtag('config', cleanId, { send_page_view: false });
  trackPageView(`${window.location.pathname}${window.location.search}`);
}

export function updateAnalyticsConsent(granted: boolean): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(CONSENT_STORAGE_KEY, granted ? 'granted' : 'denied');
  } catch {
    // Ignore storage errors
  }
  if (typeof window.gtag === 'function') {
    const state = granted ? 'granted' : 'denied';
    window.gtag('consent', 'update', {
      ad_storage: state,
      ad_user_data: state,
      ad_personalization: state,
      analytics_storage: state,
    });
  }
}

export function trackPageView(pagePath: string, pageTitle?: string): void {
  if (!activeMeasurementId || typeof window === 'undefined' || typeof window.gtag !== 'function') return;
  if (isExcludedAnalyticsRoute(pagePath)) return;
  window.gtag('event', 'page_view', {
    page_path: pagePath,
    page_title: pageTitle ?? document.title,
    page_location: window.location.href,
  });
}

export function trackSearch(searchTerm: string, resultCount?: number): void {
  const clean = searchTerm.trim();
  if (!clean) return;
  pushEvent('search', {
    search_term: clean,
    ...(typeof resultCount === 'number' ? { result_count: resultCount } : {}),
  });
}

export function trackViewItem(product: ProductDetail, variantLabel?: string | null): void {
  if (product.isDemo) return;
  pushEvent('view_item', {
    currency: 'INR',
    value: Number((product.pricePaise / 100).toFixed(2)),
    items: [toGa4Item(product, 1, variantLabel ?? product.variants?.[0]?.label ?? null)],
  });
}

export function trackViewItemList(listName: string, items: ProductSummary[]): void {
  const realItems = items.filter((item) => !item.isDemo);
  if (!realItems.length) return;
  pushEvent('view_item_list', {
    item_list_name: listName,
    items: realItems.slice(0, 20).map((item, idx) => toGa4Item(item, 1, null, idx + 1)),
  });
}

export function trackSelectItem(
  listName: string,
  product: { id: string; sku?: string | null; slug?: string; name: string; categoryName?: string; pricePaise: number },
  index?: number,
): void {
  pushEvent('select_item', {
    item_list_name: listName,
    items: [toGa4Item(product, 1, null, index)],
  });
}

export function trackAddToCart(
  product: {
    id: string;
    sku?: string | null;
    slug: string;
    name: string;
    categoryName?: string;
    sellerName?: string;
    pricePaise: number;
  },
  quantity: number,
  variantLabel?: string | null,
): void {
  pushEvent('add_to_cart', {
    currency: 'INR',
    value: Number(((product.pricePaise * quantity) / 100).toFixed(2)),
    items: [toGa4Item(product, quantity, variantLabel)],
  });
}

export function trackRemoveFromCart(
  product: {
    id: string;
    productId?: string;
    sku?: string | null;
    slug?: string;
    name: string;
    categoryName?: string;
    pricePaise: number;
  },
  quantity: number,
  variantLabel?: string | null,
): void {
  pushEvent('remove_from_cart', {
    currency: 'INR',
    value: Number(((product.pricePaise * quantity) / 100).toFixed(2)),
    items: [toGa4Item(product, quantity, variantLabel)],
  });
}

export function trackViewCart(
  lines: { productId: string; sku?: string | null; name: string; pricePaise: number; quantity: number; variantLabel?: string | null }[],
  totalPaise: number,
): void {
  if (!lines.length) return;
  pushEvent('view_cart', {
    currency: 'INR',
    value: Number((totalPaise / 100).toFixed(2)),
    items: lines.map((line) => toGa4Item(line, line.quantity, line.variantLabel)),
  });
}

export function trackAddToWishlist(
  product: { id: string; sku?: string | null; name: string; categoryName?: string; pricePaise: number },
  variantLabel?: string | null,
): void {
  pushEvent('add_to_wishlist', {
    currency: 'INR',
    value: Number((product.pricePaise / 100).toFixed(2)),
    items: [toGa4Item(product, 1, variantLabel)],
  });
}

export function trackBeginCheckout(
  lines: {
    productId: string;
    sku?: string | null;
    name: string;
    pricePaise: number;
    quantity: number;
    variantLabel?: string | null;
    categoryName?: string;
  }[],
  totalPaise: number,
  couponCode?: string | null,
): void {
  if (!lines.length) return;
  pushEvent('begin_checkout', {
    currency: 'INR',
    value: Number((totalPaise / 100).toFixed(2)),
    ...(couponCode ? { coupon: couponCode } : {}),
    items: lines.map((line) => toGa4Item(line, line.quantity, line.variantLabel)),
  });
}

export function trackAddShippingInfo(
  lines: { productId: string; sku?: string | null; name: string; pricePaise: number; quantity: number; variantLabel?: string | null }[],
  totalPaise: number,
  shippingTier = 'Pan-India Shipping',
): void {
  if (!lines.length) return;
  pushEvent('add_shipping_info', {
    currency: 'INR',
    value: Number((totalPaise / 100).toFixed(2)),
    shipping_tier: shippingTier,
    items: lines.map((line) => toGa4Item(line, line.quantity, line.variantLabel)),
  });
}

export function trackAddPaymentInfo(
  lines: { productId: string; sku?: string | null; name: string; pricePaise: number; quantity: number; variantLabel?: string | null }[],
  totalPaise: number,
  paymentType: string,
  couponCode?: string | null,
): void {
  if (!lines.length) return;
  pushEvent('add_payment_info', {
    currency: 'INR',
    value: Number((totalPaise / 100).toFixed(2)),
    payment_type: paymentType,
    ...(couponCode ? { coupon: couponCode } : {}),
    items: lines.map((line) => toGa4Item(line, line.quantity, line.variantLabel)),
  });
}

function wasPurchaseAlreadyRecorded(orderNumber: string): boolean {
  if (recordedPurchasesMemory.has(orderNumber)) return true;
  if (typeof window === 'undefined') return false;
  const key = `${PURCHASE_DEDUPE_PREFIX}${orderNumber}`;
  try {
    if (window.localStorage.getItem(key) || window.sessionStorage.getItem(key)) {
      recordedPurchasesMemory.add(orderNumber);
      return true;
    }
  } catch {
    // Ignore storage read restrictions
  }
  return false;
}

function markPurchaseRecorded(orderNumber: string): void {
  recordedPurchasesMemory.add(orderNumber);
  if (typeof window === 'undefined') return;
  const key = `${PURCHASE_DEDUPE_PREFIX}${orderNumber}`;
  const ts = String(Date.now());
  try {
    window.localStorage.setItem(key, ts);
  } catch {
    // Ignore quota/storage restrictions
  }
  try {
    window.sessionStorage.setItem(key, ts);
  } catch {
    // Ignore quota/storage restrictions
  }
}

export function trackPurchase(
  orderNumber: string,
  totalPaise: number,
  shippingPaise: number,
  items: {
    productId: string;
    sku?: string | null;
    name: string;
    pricePaise: number;
    quantity: number;
    variantLabel?: string | null;
    categoryName?: string;
  }[],
  options?: { couponCode?: string | null; isDemoOrder?: boolean },
): void {
  if (!orderNumber || options?.isDemoOrder) return;
  if (wasPurchaseAlreadyRecorded(orderNumber)) return;
  markPurchaseRecorded(orderNumber);

  pushEvent('purchase', {
    transaction_id: orderNumber,
    currency: 'INR',
    value: Number((totalPaise / 100).toFixed(2)),
    shipping: Number((shippingPaise / 100).toFixed(2)),
    ...(options?.couponCode ? { coupon: options.couponCode } : {}),
    items: items.map((item) => toGa4Item(item, item.quantity, item.variantLabel)),
  });
}

export function trackGenerateLead(
  leadType: 'contact_form' | 'pincode_check' | 'seller_interest',
  metadata: Record<string, string | number | boolean> = {},
): void {
  pushEvent('generate_lead', {
    lead_type: leadType,
    ...metadata,
  });
}

export function trackSellerFunnel(
  eventName:
    | 'seller_registration_started'
    | 'seller_kyc_completed'
    | 'seller_application_submitted'
    | 'first_product_listed',
  metadata: Record<string, string | number | boolean> = {},
): void {
  pushEvent(eventName, metadata);
}
