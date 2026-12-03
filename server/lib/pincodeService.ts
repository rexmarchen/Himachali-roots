import type { PincodeDeliveryCheckResult } from '../../shared/types.js';
import { calculateCartShippingPaise } from '../../shared/shipping.js';
import { formatINR } from '../../shared/types.js';
import { queryOne, type Db } from '../db.js';
import { env } from '../env.js';
import { parseProductVariants } from './externalSourcing.js';
import { buildPublicProductShippingSummary } from './fulfilmentRouter.js';
import { badRequest, notFound } from './http.js';
import { checkShiprocketServiceability, type ShiprocketCourierOption } from './shiprocketService.js';

const INDIA_POST_TIMEOUT_MS = 4_500;
const PINCODE_VALID_TTL_MS = 24 * 60 * 60_000;
const PINCODE_INVALID_TTL_MS = 60 * 60_000;
const SHIPROCKET_ROUTE_TTL_MS = 15 * 60_000;
const MAX_CACHE_ENTRIES = 500;

export interface IndianPostalLocation {
  city: string;
  district: string;
  state: string;
  postOffice: string | null;
  country: 'India';
}

export type PostalLookupOutcome =
  | { status: 'found'; location: IndianPostalLocation }
  | { status: 'not_found' }
  | { status: 'unavailable' };

export interface ShiprocketRouteResult {
  serviceable: boolean;
  couriers: ShiprocketCourierOption[];
  fastestDays: number;
  cheapestRupees: number;
}

export interface PincodeServiceDeps {
  fetchImpl?: typeof globalThis.fetch;
  lookupPincode?: (pincode: string) => Promise<PostalLookupOutcome>;
  checkShiprocket?: (params: {
    pickupPincode: string;
    deliveryPincode: string;
    weightG: number;
    cod?: boolean;
  }) => Promise<ShiprocketRouteResult>;
  shiprocketConfigured?: boolean;
}

interface CacheEntry<T> {
  expiresAt: number;
  value: T;
}

const postalCache = new Map<string, CacheEntry<PostalLookupOutcome>>();
const shiprocketRouteCache = new Map<string, CacheEntry<ShiprocketRouteResult>>();

function readCache<T>(map: Map<string, CacheEntry<T>>, key: string): T | null {
  const entry = map.get(key);
  if (!entry) return null;
  if (Date.now() > entry.expiresAt) {
    map.delete(key);
    return null;
  }
  return entry.value;
}

function writeCache<T>(map: Map<string, CacheEntry<T>>, key: string, value: T, ttlMs: number): void {
  if (map.size >= MAX_CACHE_ENTRIES && !map.has(key)) {
    const oldestKey = map.keys().next().value;
    if (oldestKey !== undefined) map.delete(oldestKey);
  }
  map.set(key, { expiresAt: Date.now() + ttlMs, value });
}

export function resetPincodeServiceCaches(): void {
  postalCache.clear();
  shiprocketRouteCache.clear();
}

export function isValidIndianPinShape(pincode: string): boolean {
  return /^[1-9]\d{5}$/.test(pincode);
}

interface IndiaPostEntry {
  Name?: string;
  DeliveryStatus?: string;
  District?: string;
  Block?: string;
  Division?: string;
  State?: string;
}

interface IndiaPostApiBlock {
  Status?: string;
  Message?: string;
  PostOffice?: IndiaPostEntry[] | null;
}

/**
 * Queries India Post official directory for an Indian 6-digit PIN code.
 * Caches definitive found/not_found responses while never failing closed if the
 * government API temporarily times out or is unreachable.
 */
export async function lookupIndianPincode(
  pincode: string,
  fetchImpl: typeof globalThis.fetch = globalThis.fetch,
): Promise<PostalLookupOutcome> {
  const clean = pincode.trim();
  if (!isValidIndianPinShape(clean)) {
    return { status: 'not_found' };
  }

  const cached = readCache(postalCache, clean);
  if (cached) return cached;

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), INDIA_POST_TIMEOUT_MS);
  try {
    const response = await fetchImpl(`https://api.postalpincode.in/pincode/${clean}`, {
      method: 'GET',
      signal: controller.signal,
      headers: { Accept: 'application/json' },
    });
    if (!response.ok) {
      return { status: 'unavailable' };
    }
    const body = (await response.json().catch(() => null)) as IndiaPostApiBlock[] | null;
    const first = Array.isArray(body) ? body[0] : null;
    if (!first) {
      return { status: 'unavailable' };
    }

    const postOffices = Array.isArray(first.PostOffice) ? first.PostOffice : [];
    if (first.Status === 'Success' && postOffices.length > 0) {
      const preferred =
        postOffices.find((entry) => String(entry.DeliveryStatus ?? '').toLowerCase() === 'delivery') ?? postOffices[0];
      const district = String(preferred.District ?? '').trim();
      const state = String(preferred.State ?? '').trim();
      const rawCity = String(preferred.Block || preferred.Division || district || '').trim();
      const city = rawCity && rawCity.toUpperCase() !== 'NA' ? rawCity : district || state;
      const postOffice = String(preferred.Name ?? '').trim() || null;

      if (district || state) {
        const result: PostalLookupOutcome = {
          status: 'found',
          location: {
            city: city || district,
            district: district || city,
            state: state || 'India',
            postOffice,
            country: 'India',
          },
        };
        writeCache(postalCache, clean, result, PINCODE_VALID_TTL_MS);
        return result;
      }
    }

    const msg = String(first.Message ?? '').toLowerCase();
    if (first.Status === 'Error' || msg.includes('no records')) {
      const notFoundResult: PostalLookupOutcome = { status: 'not_found' };
      writeCache(postalCache, clean, notFoundResult, PINCODE_INVALID_TTL_MS);
      return notFoundResult;
    }

    return { status: 'unavailable' };
  } catch {
    return { status: 'unavailable' };
  } finally {
    clearTimeout(timer);
  }
}

export function resolveSellerPickupPincode(
  db: Db,
  sellerId: string,
  preferredPickupLocationId: string | null | undefined,
  pickupAddressJson: string | null | undefined,
  operatingAddressJson: string | null | undefined,
): string {
  if (preferredPickupLocationId) {
    const chosen = queryOne<{ pincode: string | null }>(
      db,
      'SELECT pincode FROM seller_pickup_locations WHERE id = ? AND is_active = 1',
      preferredPickupLocationId,
    );
    if (chosen?.pincode && /^\d{6}$/.test(chosen.pincode.trim())) {
      return chosen.pincode.trim();
    }
  }

  const sellerLocation = queryOne<{ pincode: string | null }>(
    db,
    `SELECT pincode FROM seller_pickup_locations
      WHERE seller_id = ? AND is_active = 1
      ORDER BY is_approved DESC, is_verified DESC, is_default DESC, created_at ASC
      LIMIT 1`,
    sellerId,
  );
  if (sellerLocation?.pincode && /^\d{6}$/.test(sellerLocation.pincode.trim())) {
    return sellerLocation.pincode.trim();
  }

  for (const json of [pickupAddressJson, operatingAddressJson]) {
    if (!json) continue;
    try {
      const parsed = JSON.parse(json) as { pincode?: unknown };
      const pin = typeof parsed.pincode === 'string' ? parsed.pincode.trim() : '';
      if (/^\d{6}$/.test(pin)) return pin;
    } catch {
      // ignore invalid seller JSON
    }
  }

  return '175125';
}

export function parseDaysRange(text: string | null | undefined): { min: number; max: number } | null {
  if (!text) return null;
  const match = text.match(/(\d+)\s*(?:[-–to]+)\s*(\d+)/i);
  if (match) {
    const a = Number(match[1]);
    const b = Number(match[2]);
    if (Number.isFinite(a) && Number.isFinite(b) && a > 0 && b >= a) {
      return { min: a, max: b };
    }
  }
  const single = text.match(/(\d+)\s*(?:working\s*)?days?/i);
  if (single) {
    const n = Number(single[1]);
    if (Number.isFinite(n) && n > 0) {
      return { min: n, max: n };
    }
  }
  return null;
}

function formatLocationShort(location: IndianPostalLocation | null): string | null {
  if (!location) return null;
  if (location.district && location.state && location.district.toLowerCase() !== location.state.toLowerCase()) {
    return `${location.district}, ${location.state}`;
  }
  return location.city || location.state || null;
}

function estimateFallbackTransitDays(pickupPincode: string, destinationPincode: string, location: IndianPostalLocation | null): {
  min: number;
  max: number;
} {
  if (pickupPincode.slice(0, 2) === destinationPincode.slice(0, 2) || location?.state === 'Himachal Pradesh') {
    return { min: 2, max: 4 };
  }
  const firstTwo = Number(destinationPincode.slice(0, 2));
  if (firstTwo >= 11 && firstTwo <= 26) {
    return { min: 3, max: 5 };
  }
  return { min: 4, max: 7 };
}

function formatShippingFeeLabel(
  fulfilmentMethod: 'SHIPROCKET' | 'OWN_DELIVERY' | 'EXTERNAL_SUPPLIER',
  deliveryChargePaise: number | null | undefined,
  shippingFeePaise: number,
): string {
  if (fulfilmentMethod === 'OWN_DELIVERY' && typeof deliveryChargePaise === 'number' && Number.isFinite(deliveryChargePaise)) {
    return shippingFeePaise > 0 ? `${formatINR(shippingFeePaise)} Own Delivery fee` : 'Free Own Delivery';
  }
  return shippingFeePaise === 0 ? 'Free Shipping' : `${formatINR(shippingFeePaise)} flat shipping`;
}

async function resolvePostalStatus(pincode: string, deps: PincodeServiceDeps): Promise<PostalLookupOutcome> {
  if (deps.lookupPincode) {
    return deps.lookupPincode(pincode);
  }
  if (env.isTest && !deps.fetchImpl) {
    return { status: 'unavailable' };
  }
  return lookupIndianPincode(pincode, deps.fetchImpl);
}

async function queryShiprocketCached(
  params: { pickupPincode: string; deliveryPincode: string; weightG: number; cod: boolean },
  deps: PincodeServiceDeps,
): Promise<ShiprocketRouteResult | null> {
  const checker = deps.checkShiprocket ?? checkShiprocketServiceability;
  const shiprocketActive = deps.shiprocketConfigured ?? (Boolean(deps.checkShiprocket) || (!env.isTest && env.shiprocket.configured));
  if (!shiprocketActive) {
    return null;
  }

  const cacheKey = `${params.pickupPincode}:${params.deliveryPincode}:${Math.max(100, Math.ceil(params.weightG / 250) * 250)}:${params.cod ? 1 : 0}`;
  const cached = !deps.checkShiprocket ? readCache(shiprocketRouteCache, cacheKey) : null;
  if (cached) return cached;

  try {
    const result = await checker(params);
    if (!deps.checkShiprocket) {
      writeCache(shiprocketRouteCache, cacheKey, result, SHIPROCKET_ROUTE_TTL_MS);
    }
    return result;
  } catch {
    return null;
  }
}

export async function checkProductPincodeDelivery(
  db: Db,
  params: {
    productSlugOrId: string;
    pincode: string;
    quantity?: number;
    variantId?: string | null;
  },
  deps: PincodeServiceDeps = {},
): Promise<PincodeDeliveryCheckResult> {
  const cleanPin = params.pincode.replace(/\D/g, '').slice(0, 6);
  if (!isValidIndianPinShape(cleanPin)) {
    throw badRequest('Enter a valid 6-digit Indian PIN code.');
  }

  const row = queryOne<{
    id: string;
    seller_id: string;
    price_paise: number;
    promo_price_paise: number | null;
    variants_json: string | null;
    fulfilment_method: string | null;
    pickup_location_id: string | null;
    weight_g: number | null;
    handling_days: number | null;
    shipping_config_json: string | null;
    pickup_address: string | null;
    operating_address: string | null;
  }>(
    db,
    `SELECT p.id, p.seller_id, p.price_paise, acp.promo_price_paise, p.variants_json,
            p.fulfilment_method, p.pickup_location_id, p.weight_g, p.handling_days,
            p.shipping_config_json, s.pickup_address, s.operating_address
       FROM products p
       JOIN seller_profiles s ON s.id = p.seller_id
       LEFT JOIN active_campaign_prices acp ON acp.product_id = p.id
      WHERE (p.slug = ? OR p.id = ?) AND p.status = 'approved' AND s.status = 'approved' AND s.store_status = 'active'`,
    params.productSlugOrId,
    params.productSlugOrId,
  );
  if (!row) {
    throw notFound('Product not found.');
  }

  const quantity = Math.max(1, Math.min(20, Math.round(params.quantity ?? 1)));
  const variants = parseProductVariants(row.variants_json);
  const chosenVariant = params.variantId ? variants.find((v) => v.id === params.variantId) : undefined;
  const unitBasePaise =
    row.promo_price_paise !== null && row.promo_price_paise < row.price_paise
      ? Math.max(100, row.promo_price_paise + (chosenVariant?.priceDeltaPaise ?? 0))
      : Math.max(100, row.price_paise + (chosenVariant?.priceDeltaPaise ?? 0));

  const shippingSummary = buildPublicProductShippingSummary({
    fulfilment_method: row.fulfilment_method,
    handling_days: row.handling_days,
    shipping_config_json: row.shipping_config_json,
  });

  const shippingBreakdown = calculateCartShippingPaise(
    [
      {
        sellerId: row.seller_id,
        lineTotalPaise: unitBasePaise * quantity,
        fulfilmentMethod: shippingSummary.fulfilmentMethod,
        deliveryChargePaise: shippingSummary.deliveryChargePaise ?? null,
      },
    ],
    0,
    env.flatShippingPaise,
    env.freeShippingThresholdPaise,
  );
  const shippingFeePaise = shippingBreakdown.totalShippingPaise;
  const shippingFeeLabel = formatShippingFeeLabel(
    shippingSummary.fulfilmentMethod,
    shippingSummary.deliveryChargePaise,
    shippingFeePaise,
  );

  const postalOutcome = await resolvePostalStatus(cleanPin, deps);
  const location = postalOutcome.status === 'found' ? postalOutcome.location : null;
  const placeLabel = formatLocationShort(location);

  if (postalOutcome.status === 'not_found') {
    return {
      pincode: cleanPin,
      validPincode: false,
      serviceable: false,
      fulfilmentMethod: shippingSummary.fulfilmentMethod,
      verificationSource: 'india_post_invalid',
      location: null,
      courierName: null,
      availableCouriersCount: null,
      estimatedDaysMin: null,
      estimatedDaysMax: null,
      etaText: '',
      shippingFeePaise,
      shippingFeeLabel,
      pickupPincode: null,
      message: `PIN code ${cleanPin} was not found in the India Post directory. Please check and enter a valid 6-digit Indian PIN code.`,
    };
  }

  const handlingDays = Math.max(0, Math.round(Number(row.handling_days ?? 2)));

  if (shippingSummary.fulfilmentMethod === 'OWN_DELIVERY') {
    const allowedPins = (shippingSummary.serviceablePincodes ?? [])
      .map((p) => p.trim())
      .filter((p) => /^\d{6}$/.test(p));

    if (allowedPins.length > 0 && !allowedPins.includes(cleanPin)) {
      const placeSuffix = placeLabel ? ` (${placeLabel})` : '';
      return {
        pincode: cleanPin,
        validPincode: true,
        serviceable: false,
        fulfilmentMethod: 'OWN_DELIVERY',
        verificationSource: postalOutcome.status === 'found' ? 'india_post_and_seller_rules' : 'seller_rules_fallback',
        location,
        courierName: shippingSummary.methodLabel,
        availableCouriersCount: null,
        estimatedDaysMin: null,
        estimatedDaysMax: null,
        etaText: '',
        shippingFeePaise,
        shippingFeeLabel,
        pickupPincode: null,
        message: `Seller direct delivery covers: ${allowedPins.slice(0, 6).join(', ')}. PIN ${cleanPin}${placeSuffix} is outside that local zone.`,
      };
    }

    let rawCfgEtd: string | null = null;
    try {
      const cfg = row.shipping_config_json ? (JSON.parse(row.shipping_config_json) as { estimatedDeliveryDays?: unknown }) : null;
      if (typeof cfg?.estimatedDeliveryDays === 'string' && cfg.estimatedDeliveryDays.trim()) {
        rawCfgEtd = cfg.estimatedDeliveryDays.trim();
      }
    } catch {
      rawCfgEtd = null;
    }

    const range = parseDaysRange(rawCfgEtd) ?? { min: 4, max: 7 };
    const etaWindow = rawCfgEtd ?? `${range.min}–${range.max} days`;
    const areaSuffix = shippingSummary.deliveryArea ? ` · ${shippingSummary.deliveryArea}` : '';
    const etaText = `Expected in ${etaWindow}${areaSuffix}`;

    return {
      pincode: cleanPin,
      validPincode: true,
      serviceable: true,
      fulfilmentMethod: 'OWN_DELIVERY',
      verificationSource: postalOutcome.status === 'found' ? 'india_post_and_seller_rules' : 'seller_rules_fallback',
      location,
      courierName: shippingSummary.deliveryArea || shippingSummary.methodLabel,
      availableCouriersCount: null,
      estimatedDaysMin: range.min,
      estimatedDaysMax: range.max,
      etaText,
      shippingFeePaise,
      shippingFeeLabel,
      pickupPincode: null,
      message: placeLabel ? `Delivery to ${placeLabel} · ${etaText}` : etaText,
    };
  }

  if (shippingSummary.fulfilmentMethod === 'EXTERNAL_SUPPLIER') {
    const range = parseDaysRange(shippingSummary.estimatedDeliveryText) ?? { min: 5, max: 8 };
    const etaWindow = shippingSummary.estimatedDeliveryText ?? `${range.min}–${range.max} working days`;
    const etaText = `Expected in ${etaWindow}`;
    return {
      pincode: cleanPin,
      validPincode: true,
      serviceable: true,
      fulfilmentMethod: 'EXTERNAL_SUPPLIER',
      verificationSource: postalOutcome.status === 'found' ? 'india_post_and_seller_rules' : 'seller_rules_fallback',
      location,
      courierName: shippingSummary.methodLabel,
      availableCouriersCount: null,
      estimatedDaysMin: range.min,
      estimatedDaysMax: range.max,
      etaText,
      shippingFeePaise,
      shippingFeeLabel,
      pickupPincode: null,
      message: placeLabel ? `Delivery to ${placeLabel} · ${etaText}` : etaText,
    };
  }

  // SHIPROCKET fulfilment: verify real courier serviceability between seller pickup PIN & destination PIN
  const pickupPincode = resolveSellerPickupPincode(
    db,
    row.seller_id,
    row.pickup_location_id,
    row.pickup_address,
    row.operating_address,
  );
  const totalWeightG = Math.max(100, Math.round(Number(row.weight_g ?? 500)) * quantity);
  const sr = await queryShiprocketCached(
    {
      pickupPincode,
      deliveryPincode: cleanPin,
      weightG: totalWeightG,
      cod: env.cod.enabled,
    },
    deps,
  );

  if (sr) {
    if (!sr.serviceable || sr.couriers.length === 0) {
      const placeSuffix = placeLabel ? ` (${placeLabel})` : '';
      return {
        pincode: cleanPin,
        validPincode: true,
        serviceable: false,
        fulfilmentMethod: 'SHIPROCKET',
        verificationSource: 'shiprocket_live',
        location,
        courierName: null,
        availableCouriersCount: 0,
        estimatedDaysMin: null,
        estimatedDaysMax: null,
        etaText: '',
        shippingFeePaise,
        shippingFeeLabel,
        pickupPincode,
        message: `No courier partners are currently serviceable to ${cleanPin}${placeSuffix} from pickup PIN ${pickupPincode}.`,
      };
    }

    const fastestSorted = [...sr.couriers].sort(
      (a, b) => a.estimatedDeliveryDays - b.estimatedDeliveryDays || a.freightChargeRupees - b.freightChargeRupees,
    );
    const fastestCourier = fastestSorted[0];
    const transitMin = Math.max(1, sr.fastestDays || fastestCourier.estimatedDeliveryDays);
    const estimatedDaysMin = transitMin + Math.max(0, handlingDays - 1);
    const estimatedDaysMax = Math.max(estimatedDaysMin + 1, transitMin + handlingDays);
    const etaText = `Expected in ${estimatedDaysMin}–${estimatedDaysMax} business days (${fastestCourier.courierName})`;

    return {
      pincode: cleanPin,
      validPincode: true,
      serviceable: true,
      fulfilmentMethod: 'SHIPROCKET',
      verificationSource: 'shiprocket_live',
      location,
      courierName: fastestCourier.courierName,
      availableCouriersCount: sr.couriers.length,
      estimatedDaysMin,
      estimatedDaysMax,
      etaText,
      shippingFeePaise,
      shippingFeeLabel,
      pickupPincode,
      message: placeLabel ? `Delivery to ${placeLabel} · ${etaText}` : etaText,
    };
  }

  const fallbackTransit = estimateFallbackTransitDays(pickupPincode, cleanPin, location);
  const estimatedDaysMin = fallbackTransit.min + Math.max(0, handlingDays - 1);
  const estimatedDaysMax = Math.max(estimatedDaysMin + 1, fallbackTransit.max + Math.max(0, handlingDays - 1));
  const etaText = `Estimated ${estimatedDaysMin}–${estimatedDaysMax} business days`;

  return {
    pincode: cleanPin,
    validPincode: true,
    serviceable: true,
    fulfilmentMethod: 'SHIPROCKET',
    verificationSource: postalOutcome.status === 'found' ? 'india_post_and_seller_rules' : 'seller_rules_fallback',
    location,
    courierName: 'Standard Tracked Courier',
    availableCouriersCount: null,
    estimatedDaysMin,
    estimatedDaysMax,
    etaText,
    shippingFeePaise,
    shippingFeeLabel,
    pickupPincode,
    message: placeLabel ? `Delivery to ${placeLabel} · ${etaText}` : etaText,
  };
}
