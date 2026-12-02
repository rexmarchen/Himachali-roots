import type { ProductDetail, ProductSummary } from '@shared/types';

declare global {
  interface Window {
    dataLayer?: unknown[];
    gtag?: (...args: unknown[]) => void;
  }
}

let initializedMeasurementId: string | null = null;

function isValidGaId(id: string | null | undefined): id is string {
  return Boolean(id && /^(G|AW|GT)-[A-Z0-9]+$/i.test(id.trim()));
}

/**
 * Loads Google Analytics 4 lazily ONLY when a real GA4 measurement ID is
 * provided via runtime server config or Vite env, preserving strict privacy
 * defaults when unconfigured.
 */
export function initAnalytics(measurementId?: string | null): void {
  if (typeof window === 'undefined') return;
  const candidate = (measurementId || import.meta.env.VITE_GA_MEASUREMENT_ID || '').trim();
  if (!isValidGaId(candidate) || initializedMeasurementId === candidate) return;
  initializedMeasurementId = candidate;

  window.dataLayer = window.dataLayer || [];
  window.gtag = function gtag(...args: unknown[]) {
    window.dataLayer!.push(args);
  };
  window.gtag('js', new Date());
  window.gtag('config', candidate, { send_page_view: false, anonymize_ip: true });
  trackPageView(`${window.location.pathname}${window.location.search}`);

  const scriptId = 'dearhills-ga4-script';
  if (!document.getElementById(scriptId)) {
    const script = document.createElement('script');
    script.id = scriptId;
    script.async = true;
    script.src = `https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(candidate)}`;
    document.head.appendChild(script);
  }
}

function emitEvent(eventName: string, params: Record<string, unknown>): void {
  if (typeof window === 'undefined' || typeof window.gtag !== 'function') return;
  window.gtag('event', eventName, params);
}

export function trackPageView(pagePath: string, pageTitle?: string): void {
  if (typeof window === 'undefined' || typeof window.gtag !== 'function' || !initializedMeasurementId) return;
  window.gtag('event', 'page_view', {
    page_path: pagePath,
    page_location: window.location.href,
    page_title: pageTitle ?? document.title,
  });
}

export function trackSearch(searchTerm: string, resultCount?: number): void {
  const clean = searchTerm.trim();
  if (!clean) return;
  emitEvent('search', {
    search_term: clean,
    ...(typeof resultCount === 'number' ? { result_count: resultCount } : {}),
  });
}

export function trackViewItem(product: ProductDetail): void {
  emitEvent('view_item', {
    currency: 'INR',
    value: Number((product.pricePaise / 100).toFixed(2)),
    items: [
      {
        item_id: product.sku || product.id,
        item_name: product.name,
        item_brand: product.sellerName || 'Dear Hills',
        item_category: product.categoryName,
        price: Number((product.pricePaise / 100).toFixed(2)),
      },
    ],
  });
}

export function trackViewItemList(listName: string, items: ProductSummary[]): void {
  if (!items.length) return;
  emitEvent('view_item_list', {
    item_list_name: listName,
    items: items.slice(0, 12).map((item, idx) => ({
      item_id: item.slug,
      item_name: item.name,
      item_brand: item.sellerName || 'Dear Hills',
      item_category: item.categoryName,
      index: idx + 1,
      price: Number((item.pricePaise / 100).toFixed(2)),
    })),
  });
}

export function trackAddToCart(
  product: { id: string; slug: string; name: string; categoryName?: string; sellerName?: string; pricePaise: number },
  quantity: number,
): void {
  const unitPrice = Number((product.pricePaise / 100).toFixed(2));
  emitEvent('add_to_cart', {
    currency: 'INR',
    value: Number((unitPrice * quantity).toFixed(2)),
    items: [
      {
        item_id: product.slug || product.id,
        item_name: product.name,
        item_brand: product.sellerName || 'Dear Hills',
        item_category: product.categoryName ?? 'Dear Hills',
        price: unitPrice,
        quantity,
      },
    ],
  });
}

export function trackBeginCheckout(
  lines: { productId: string; name: string; pricePaise: number; quantity: number }[],
  totalPaise: number,
): void {
  emitEvent('begin_checkout', {
    currency: 'INR',
    value: Number((totalPaise / 100).toFixed(2)),
    items: lines.map((line) => ({
      item_id: line.productId,
      item_name: line.name,
      price: Number((line.pricePaise / 100).toFixed(2)),
      quantity: line.quantity,
    })),
  });
}

export function trackPurchase(
  orderNumber: string,
  totalPaise: number,
  shippingPaise: number,
  items: { productId: string; name: string; pricePaise: number; quantity: number }[],
): void {
  emitEvent('purchase', {
    transaction_id: orderNumber,
    currency: 'INR',
    value: Number((totalPaise / 100).toFixed(2)),
    shipping: Number((shippingPaise / 100).toFixed(2)),
    items: items.map((item) => ({
      item_id: item.productId,
      item_name: item.name,
      price: Number((item.pricePaise / 100).toFixed(2)),
      quantity: item.quantity,
    })),
  });
}
