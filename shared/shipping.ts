/**
 * Shared client/server cart & checkout shipping fee calculation.
 * Ensures Cart, Checkout summary, Google Merchant feed, and server order creation
 * compute the exact same integer paise totals.
 */

export interface ShippingCalculableLine {
  sellerId: string;
  lineTotalPaise: number;
  fulfilmentMethod?: string | null;
  deliveryChargePaise?: number | null;
}

export interface CartShippingBreakdown {
  totalShippingPaise: number;
  standardShippingPaise: number;
  ownDeliveryShippingPaise: number;
  sellerShippingBySeller: Record<string, number>;
  hasCustomOwnDeliveryOnly: boolean;
  standardSubtotalPaise: number;
}

function splitProportional(amountPaise: number, weights: number[]): number[] {
  const totalWeight = weights.reduce((a, b) => a + b, 0);
  if (totalWeight <= 0 || amountPaise <= 0) return weights.map(() => 0);
  const raw = weights.map((w) => (amountPaise * w) / totalWeight);
  const floors = raw.map((v) => Math.floor(v));
  let remainder = amountPaise - floors.reduce((a, b) => a + b, 0);
  const order = raw
    .map((v, index) => ({ index, frac: v - Math.floor(v) }))
    .sort((a, b) => b.frac - a.frac || a.index - b.index);
  const out = [...floors];
  for (let i = 0; i < order.length && remainder > 0; i += 1) {
    out[order[i].index] += 1;
    remainder -= 1;
  }
  return out;
}

export function calculateCartShippingPaise(
  lines: ShippingCalculableLine[],
  discountPaise: number,
  flatShippingPaise: number,
  freeThresholdPaise: number,
): CartShippingBreakdown {
  const activeLines = lines.filter((l) => l.lineTotalPaise > 0);
  if (activeLines.length === 0) {
    return {
      totalShippingPaise: 0,
      standardShippingPaise: 0,
      ownDeliveryShippingPaise: 0,
      sellerShippingBySeller: {},
      hasCustomOwnDeliveryOnly: false,
      standardSubtotalPaise: 0,
    };
  }

  const totalSubtotal = activeLines.reduce((sum, l) => sum + l.lineTotalPaise, 0);
  const clampedDiscount = Math.max(0, Math.min(discountPaise, totalSubtotal));
  const ownFeeBySeller = new Map<string, number>();
  const stdSubtotalBySeller = new Map<string, number>();
  const allSellers = new Set<string>();
  let standardSubtotalRaw = 0;
  let customLineCount = 0;

  for (const line of activeLines) {
    allSellers.add(line.sellerId);
    const hasCustomOwnFee =
      line.fulfilmentMethod === 'OWN_DELIVERY' &&
      typeof line.deliveryChargePaise === 'number' &&
      Number.isFinite(line.deliveryChargePaise) &&
      line.deliveryChargePaise >= 0;

    if (hasCustomOwnFee) {
      customLineCount += 1;
      const fee = Math.round(line.deliveryChargePaise!);
      ownFeeBySeller.set(line.sellerId, Math.max(ownFeeBySeller.get(line.sellerId) ?? 0, fee));
    } else {
      standardSubtotalRaw += line.lineTotalPaise;
      stdSubtotalBySeller.set(line.sellerId, (stdSubtotalBySeller.get(line.sellerId) ?? 0) + line.lineTotalPaise);
    }
  }

  const afterDiscountTotal = Math.max(0, totalSubtotal - clampedDiscount);
  const standardBasisPaise =
    totalSubtotal > 0 && standardSubtotalRaw > 0
      ? standardSubtotalRaw === totalSubtotal
        ? afterDiscountTotal
        : Math.max(0, Math.round((standardSubtotalRaw * afterDiscountTotal) / totalSubtotal))
      : 0;

  const standardShippingPaise =
    standardBasisPaise <= 0
      ? 0
      : standardBasisPaise >= freeThresholdPaise
        ? 0
        : flatShippingPaise;

  const ownDeliveryShippingPaise = Array.from(ownFeeBySeller.values()).reduce((sum, v) => sum + v, 0);
  const sellerIds = [...allSellers];
  const stdWeights = sellerIds.map((id) => stdSubtotalBySeller.get(id) ?? 0);
  const stdAllocated = splitProportional(standardShippingPaise, stdWeights);

  const sellerShippingBySeller: Record<string, number> = {};
  sellerIds.forEach((id, idx) => {
    sellerShippingBySeller[id] = (ownFeeBySeller.get(id) ?? 0) + (stdAllocated[idx] ?? 0);
  });

  return {
    totalShippingPaise: ownDeliveryShippingPaise + standardShippingPaise,
    standardShippingPaise,
    ownDeliveryShippingPaise,
    sellerShippingBySeller,
    hasCustomOwnDeliveryOnly: customLineCount > 0 && customLineCount === activeLines.length,
    standardSubtotalPaise: standardSubtotalRaw,
  };
}
