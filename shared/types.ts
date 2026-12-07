// Shared API types between the React client and the Express server.
// Money is always integer paise.

export type Role = 'customer' | 'seller' | 'admin';

export type FulfilmentMethod = 'SHIPROCKET' | 'OWN_DELIVERY' | 'EXTERNAL_SUPPLIER';

export const FULFILMENT_METHODS: readonly FulfilmentMethod[] = [
  'SHIPROCKET',
  'OWN_DELIVERY',
  'EXTERNAL_SUPPLIER',
] as const;

export const FULFILMENT_METHOD_LABELS: Record<FulfilmentMethod, string> = {
  SHIPROCKET: 'Shiprocket',
  OWN_DELIVERY: 'Own Delivery',
  EXTERNAL_SUPPLIER: 'External Supplier Direct Delivery',
};

/**
 * Customer-facing fulfilment labels. Never reveal internal sourcing channels,
 * dropship/external supplier labels, or third-party marketplace references.
 */
export const PUBLIC_FULFILMENT_METHOD_LABELS: Record<FulfilmentMethod, string> = {
  SHIPROCKET: 'Standard Courier Dispatch',
  OWN_DELIVERY: 'Direct Local Delivery',
  EXTERNAL_SUPPLIER: 'Dear Hills Select Dispatch',
};

export const EXTERNAL_FIXED_MARKUP_PAISE = 10000;

export type AvailabilityPolicy = 'stock_tracked' | 'on_demand_external';
export type ImageAuthorizationStatus = 'pending_authorization' | 'authorized' | 'rejected';
export type ReturnShippingBearer = 'customer' | 'seller' | 'partner_defective_only' | 'non_returnable';

export interface ProductVariant {
  id: string;
  label: string;
  color?: string | null;
  colorHex?: string | null;
  size?: string | null;
  material?: string | null;
  skuSuffix?: string | null;
  priceDeltaPaise?: number;
  available: boolean;
  stockQty?: number | null;
}

export interface ProductSourcingSummary {
  productId: string;
  sourcingChannel: string;
  sourceUrl: string | null;
  supplierName: string | null;
  supplierCatalogId: string | null;
  supplierSkuRef: string | null;
  supplierPricePaise: number;
  supplierShippingPaise: number;
  otherSourcingCostPaise: number;
  landedCostPaise: number;
  markupPaise: number;
  recommendedSellingPricePaise: number;
  priceFloorLocked: boolean;
  priceVerified: boolean;
  lastPriceVerifiedAt: string | null;
  supplierAvailable: boolean;
  availabilityVerified: boolean;
  lastAvailabilityVerifiedAt: string | null;
  imageAuthorizationStatus: ImageAuthorizationStatus;
  imageAuthorizationNote: string | null;
  supplierReturnPolicyNote: string | null;
  internalNotes: string | null;
}

export const FULFILMENT_METHOD_DESCRIPTIONS: Record<FulfilmentMethod, string> = {
  SHIPROCKET:
    'Ship orders through Shiprocket. Order details will automatically be sent to Shiprocket when the customer order is confirmed.',
  OWN_DELIVERY: 'Deliver orders using your own delivery resources.',
  EXTERNAL_SUPPLIER: 'Orders are fulfilled directly by an external supplier.',
};

export const FULFILMENT_STATUS_LABELS: Record<string, string> = {
  pending_sync: 'Pending Shiprocket Sync',
  shiprocket_order_created: 'Shiprocket Order Created — Waiting Seller Ready-to-Ship',
  sync_failed: 'Shiprocket Sync Failed',
  ready_to_ship: 'Ready to Ship',
  awb_assigned: 'Courier & AWB Assigned',
  pickup_scheduled: 'Pickup Scheduled',
  picked_up: 'Picked Up',
  in_transit: 'In Transit',
  out_for_delivery: 'Out for Delivery',
  delivered: 'Delivered',
  rto_initiated: 'RTO Initiated',
  rto_delivered: 'RTO Delivered',
  order_confirmed: 'Order Confirmed',
  awaiting_admin_dispatch: 'Awaiting Admin Dispatch Choice',
  accepted: 'Shipping Confirmed',
  preparing: 'Preparing Order',
  delivery_failed: 'Delivery Failed',
  supplier_confirmed: 'Supplier Availability Confirmed',
  external_order_placed: 'External Supplier Order Placed',
  delivery_exception: 'Delivery Exception',
  cancelled: 'Cancelled',
  partial_cancelled: 'Partially Cancelled',
  flagged_admin_review: 'Flagged for Admin Review',
};

export interface SellerPickupLocation {
  id: string;
  sellerId: string;
  nickname: string;
  shiprocketLocationName: string;
  shiprocketPickupId: string | null;
  contactName: string;
  phone: string;
  email: string | null;
  line1: string;
  line2: string | null;
  city: string;
  state: string;
  pincode: string;
  country: string;
  isVerified: boolean;
  isApproved: boolean;
  isDefault: boolean;
  isActive: boolean;
  verificationNote: string | null;
  verifiedAt: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface ShiprocketProductConfig {
  fulfilmentMethod: 'SHIPROCKET';
  pickupLocationId: string;
  packageWeightG: number;
  packageLengthCm: number;
  packageBreadthCm: number;
  packageHeightCm: number;
  handlingDays: number;
  shippingNotes?: string;
}

export interface OwnDeliveryProductConfig {
  fulfilmentMethod: 'OWN_DELIVERY';
  deliveryArea: string;
  serviceablePincodes: string[];
  deliveryRadiusKm?: number | null;
  deliveryChargePaise: number;
  estimatedDeliveryDays: string;
  contactName: string;
  contactPhone: string;
  deliveryInstructions?: string;
}

export interface ExternalSupplierProductConfig {
  fulfilmentMethod: 'EXTERNAL_SUPPLIER';
  supplierName: string;
  supplierReference?: string;
  processingTimeDays: number;
  estimatedDeliveryDays: string;
  fulfilmentInstructions?: string;
}

export type ProductShippingConfig =
  | ShiprocketProductConfig
  | OwnDeliveryProductConfig
  | ExternalSupplierProductConfig;

export interface OrderFulfilmentEventView {
  id: string;
  source: string;
  status: string;
  description: string | null;
  actorRole: string | null;
  occurredAt: string;
}

export interface OrderFulfilmentItemView {
  id: string;
  productId: string;
  name: string;
  sku: string;
  imageUrl: string | null;
  quantity: number;
  unitPricePaise: number;
  lineSubtotalPaise: number;
  status: string;
  fulfilmentMethod: FulfilmentMethod | string;
  variantId?: string | null;
  variantLabel?: string | null;
  sourceUrl?: string | null;
}

export interface OrderFulfilmentView {
  id: string;
  orderId: string;
  orderNumber?: string;
  sellerOrderId: string;
  sellerOrderReference?: string;
  sellerId: string;
  sellerName: string;
  fulfilmentMethod: FulfilmentMethod | 'UNKNOWN';
  status: string;
  provider: string;
  pickupLocationId: string | null;
  pickupLocationSummary: {
    nickname?: string;
    shiprocketLocationName?: string;
    city?: string;
    state?: string;
    pincode?: string;
  } | null;
  packageWeightG: number;
  packageLengthCm: number;
  packageBreadthCm: number;
  packageHeightCm: number;
  shiprocketOrderId: number | null;
  shiprocketShipmentId: number | null;
  shiprocketSyncStatus: string;
  syncAttempts: number;
  lastSyncError: string | null;
  lastSyncedAt: string | null;
  courierCompanyId: number | null;
  courierName: string | null;
  awbCode: string | null;
  trackingNumber: string | null;
  trackingUrl: string | null;
  labelUrl: string | null;
  pickupScheduledAt: string | null;
  pickupToken: string | null;
  readyToShipAt: string | null;
  dispatchedAt: string | null;
  deliveredAt: string | null;
  cancelledAt: string | null;
  externalSupplierName: string | null;
  externalOrderRef: string | null;
  ownDeliveryEvidence: {
    recipientName?: string;
    note?: string;
    proofUrl?: string;
    failedReason?: string;
    recordedAt?: string;
  } | null;
  estimatedDeliveryText: string | null;
  adminReviewReason: string | null;
  shippingConfigSnapshot?: Record<string, unknown> | null;
  sourcingExceptionType?: 'supplier_out_of_stock' | 'supplier_price_increased' | 'supplier_delayed' | null;
  sourcingExceptionNewCostPaise?: number | null;
  sourcingExceptionNote?: string | null;
  sourcingExceptionResolvedAction?: string | null;
  items: OrderFulfilmentItemView[];
  events: OrderFulfilmentEventView[];
  createdAt: string;
  updatedAt: string;
}

export type ProductStatus = 'draft' | 'pending' | 'approved' | 'rejected' | 'paused' | 'archived';
export type ProductWorkflowStatus = 'draft' | 'submitted' | 'changes_requested' | 'approved' | 'published' | 'rejected' | 'paused' | 'archived';
export type SellerStatus =
  | 'draft'
  | 'submitted'
  | 'under_review'
  | 'approved'
  | 'rejected'
  | 'suspended'
  | 'more_info_required';
export type ApplicationStatus =
  | 'draft'
  | 'submitted'
  | 'under_review'
  | 'changes_requested'
  | 'approved'
  | 'rejected'
  | 'suspended'
  | 'withdrawn';
export type StoreStatus = 'setup_incomplete' | 'pending_activation' | 'active' | 'suspended';
export type SellerCategoryId =
  | 'farmer_grower'
  | 'artisan_craftsperson'
  | 'food_producer'
  | 'home_business'
  | 'local_brand'
  | 'retailer';
export type PayoutStatus = 'not_started' | 'pending_configuration' | 'pending_verification' | 'verified' | 'blocked';

export interface SessionUser {
  id: string;
  email: string;
  fullName: string;
  roles: Role[];
  sellerId: string | null;
  sellerStatus: SellerStatus | null;
  emailVerified: boolean;
  /** Customer-uploaded avatar (/uploads/...) or linked provider portrait fallback. */
  avatarUrl?: string | null;
  /** Pending new email awaiting confirmation link verification. */
  pendingEmail?: string | null;
  /** ISO-8601 account creation timestamp. */
  createdAt?: string | null;
  /** True when TOTP two-factor authentication is enrolled and active. */
  mfaEnabled?: boolean;
  /** True when the active isolated admin session has a recent TOTP step-up verification. */
  adminStepUpActive?: boolean;
  /** False for accounts created through a provider until a password is set. */
  hasPassword?: boolean;
  /** Linked sign-in providers, e.g. ["google"]. */
  authProviders?: string[];
}

export interface Category {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  parentId: string | null;
  imageUrl: string | null;
  productCount?: number;
  seoTitle?: string | null;
  seoMetaDescription?: string | null;
  primaryKeyword?: string | null;
  seoIntroCopy?: string | null;
}

export interface ManagedBlogPost {
  id: string;
  slug: string;
  title: string;
  metaTitle: string;
  metaDescription: string;
  primaryKeyword: string | null;
  category: string;
  author: {
    name: string;
    role: string;
    avatar: string;
  };
  publishedAt: string;
  readTime: string;
  coverImage: string;
  coverAlt: string;
  summary: string;
  content: string;
  relatedProductSlugs: string[];
  relatedCategorySlugs: string[];
  tags: string[];
  faqs: { question: string; answer: string }[];
  status: 'draft' | 'published' | 'archived';
  isFeatured: boolean;
  seoNoindex: boolean;
  createdAt?: string;
  updatedAt?: string;
}

export type ProductTechnique =
  | 'handloom'
  | 'hand-embroidered'
  | 'hand-carved'
  | 'hand-painted'
  | 'organic'
  | 'wild-harvested'
  | 'orthodox'
  | 'cold-pressed'
  | 'small-batch';

export interface HubFaq {
  question: string;
  answer: string;
}

export interface RegionEntity {
  id: string;
  name: string;
  slug: string;
  shortName: string;
  introText: string;
  heroImage: string | null;
  famousCrafts: string[];
  famousFoods: string[];
  faqs: HubFaq[];
  sortOrder: number;
  isActive: boolean;
  productCount?: number;
}

export interface CraftEntity {
  id: string;
  name: string;
  slug: string;
  introText: string;
  history: string;
  howToIdentify: string;
  heroImage: string | null;
  faqs: HubFaq[];
  sortOrder: number;
  isActive: boolean;
  productCount?: number;
}

export interface ProductImage {
  id: string;
  url: string;
  alt: string;
  credit: string | null;
}

export interface ProductSummary {
  id: string;
  slug: string;
  name: string;
  shortDescription: string;
  pricePaise: number;
  compareAtPricePaise: number | null;
  imageUrl: string | null;
  imageAlt: string | null;
  sellerName: string;
  sellerSlug: string;
  categoryName: string;
  categorySlug: string;
  stock: number;
  isDemo: boolean;
  region: string | null;
  originVerified?: boolean;
  regionSlug?: string | null;
  districtVillage?: string | null;
  craftType?: string | null;
  craftSlug?: string | null;
  technique?: string | null;
  giTagged?: boolean;
  giName?: string | null;
  giRegistrationRef?: string | null;
  madeToOrder?: boolean;
  isFeatured: boolean;
  ratingAverage: number | null;
  ratingCount: number;
  /** Pre-campaign selling price, present only while a valid campaign price applies. */
  originalPricePaise?: number | null;
  /** Rounded discount percentage derived from originalPricePaise and pricePaise. */
  discountPercent?: number | null;
  campaignSlug?: string | null;
  campaignName?: string | null;
  campaignStartsAt?: string | null;
  campaignEndsAt?: string | null;
  isSelectCurated?: boolean;
  availabilityPolicy?: AvailabilityPolicy;
  variantCount?: number;
  sku?: string | null;
}

export interface ProductDetail extends ProductSummary {
  description: string;
  descriptionWordCount?: number;
  needsDescriptionRewrite?: boolean;
  sku: string;
  unit: string;
  weightG: number | null;
  dimensions: string | null;
  materials: string | null;
  careInstructions: string | null;
  foodInfo: string | null;
  originPlace: string | null;
  originVerified: boolean;
  giRequested?: boolean;
  giVerifiedAt?: string | null;
  varietyGrade?: string | null;
  harvestInfo?: string | null;
  dispatchConditions?: string | null;
  attributes: Record<string, string> | null;
  taxRateBp: number;
  images: ProductImage[];
  seller: {
    id: string;
    name: string;
    slug: string;
    tagline: string | null;
    story: string | null;
    region: string | null;
    craftSpecialty?: string | null;
    yearsOfPractice?: number | null;
    workshopPhotos?: string[];
    logoUrl: string | null;
    coverUrl: string | null;
  };
  category: { id: string; name: string; slug: string };
  reviews: Review[];
  reviewSummary: { average: number | null; count: number; distribution: Record<string, number> };
  related: ProductSummary[];
  returnPolicy: string;
  returnWindowDays?: number | null;
  returnShippingBearer?: ReturnShippingBearer | null;
  maxOrderQuantity?: number;
  variants?: ProductVariant[];
  createdAt?: string;
  shippingEstimate: string;
  fulfilmentMethod?: FulfilmentMethod;
  handlingDays?: number;
  shippingSummary?: {
    fulfilmentMethod: FulfilmentMethod;
    methodLabel: string;
    estimatedDeliveryText: string | null;
    deliveryArea?: string | null;
    serviceablePincodes?: string[];
    deliveryChargePaise?: number | null;
  };
  seoTitle?: string | null;
  seoMetaDescription?: string | null;
  primaryKeyword?: string | null;
  seoCanonicalUrl?: string | null;
  seoNoindex?: boolean;
}

export interface Review {
  id: string;
  rating: number;
  title: string | null;
  body: string;
  authorName: string;
  createdAt: string;
  verifiedPurchase: boolean;
}

export interface CartLine {
  productId: string;
  sku?: string | null;
  slug: string;
  name: string;
  imageUrl: string | null;
  imageAlt: string | null;
  unitPricePaise: number;
  originalUnitPricePaise?: number | null;
  quantity: number;
  lineTotalPaise: number;
  stock: number;
  sellerId: string;
  sellerName: string;
  status: ProductStatus;
  maxQuantity: number;
  fulfilmentMethod?: FulfilmentMethod;
  deliveryChargePaise?: number | null;
  isSourcedProduct?: boolean;
  variantId?: string | null;
  variantLabel?: string | null;
  sourceUrl?: string | null;
}

export type CampaignStatus = 'draft' | 'scheduled' | 'active' | 'expired' | 'archived';

export interface CampaignSummary {
  id: string;
  name: string;
  slug: string;
  description: string;
  posterUrl: string | null;
  posterAlt: string | null;
  status: CampaignStatus;
  startsAt: string | null;
  endsAt: string | null;
  maxDiscountBp: number;
  productCount: number;
  /** Deepest saving actually available in this campaign today, rounded. */
  maxDiscountPercent: number;
}

export interface CartView {
  lines: CartLine[];
  subtotalPaise: number;
  itemCount: number;
  hasUnavailable: boolean;
  shippingEstimatePaise: number;
  freeShippingThresholdPaise: number;
}

export interface OrderAddress {
  fullName: string;
  phone: string;
  line1: string;
  line2?: string;
  city: string;
  state: string;
  pincode: string;
}

export interface OrderItemSummary {
  id: string;
  name: string;
  sku: string;
  imageUrl: string | null;
  quantity: number;
  unitPricePaise: number;
  originalUnitPricePaise: number | null;
  lineSubtotalPaise: number;
  status: string;
  sellerName: string;
  sellerOrderId: string;
  fulfilmentMethod?: FulfilmentMethod | string;
  fulfilmentId?: string | null;
  isSourced?: boolean;
  variantId?: string | null;
  variantLabel?: string | null;
  sourceUrl?: string | null;
  canReview: boolean;
  reviewed: boolean;
}

export interface ShipmentView {
  carrier: string;
  trackingNumber: string;
  trackingUrl: string | null;
  status: string;
  shippedAt: string;
  deliveredAt: string | null;
  events: { status: string; description: string | null; occurredAt: string }[];
}

export interface SellerOrderView {
  id: string;
  reference: string;
  status: string;
  sellerName: string;
  subtotalPaise: number;
  shippingPaise: number;
  discountPaise: number;
  taxPaise: number;
  totalPaise: number;
  /** Present only in staff responses; never returned to customers. */
  commissionPaise?: number;
  sellerEarningPaise?: number;
  items: OrderItemSummary[];
  shipment: ShipmentView | null;
  fulfilments?: OrderFulfilmentView[];
  dispatchBy: string | null;
  shippedAt: string | null;
  deliveredAt: string | null;
}

export interface OrderEventView {
  type: string;
  description: string;
  actorRole: string | null;
  occurredAt: string;
}

export type AdminDispatchStatus =
  | 'pending_admin_review'
  | 'confirmed_shiprocket'
  | 'confirmed_own_delivery'
  | 'not_required';

export interface OrderView {
  id: string;
  orderNumber: string;
  status: string;
  paymentMethod?: 'razorpay' | 'cod';
  adminDispatchStatus?: AdminDispatchStatus | null;
  email: string;
  subtotalPaise: number;
  discountPaise: number;
  shippingPaise: number;
  codFeePaise?: number;
  taxPaise: number;
  totalPaise: number;
  couponCode: string | null;
  placedAt: string;
  confirmedAt?: string | null;
  paidAt: string | null;
  shippingAddress: OrderAddress;
  sellerOrders: SellerOrderView[];
  fulfilments?: OrderFulfilmentView[];
  payment: { provider: string; status: string; providerPaymentId: string | null } | null;
  canCancel: boolean;
  canRequestReturn: boolean;
  reservationExpiresAt: string | null;
  timeline: OrderEventView[];
  isDemo?: boolean;
}

export interface Address {
  id: string;
  label: string;
  fullName: string;
  phone: string;
  line1: string;
  line2: string | null;
  landmark?: string | null;
  city: string;
  state: string;
  pincode: string;
  country?: string;
  isDefault: boolean;
}

export interface SellerProduct {
  id: string;
  name: string;
  slug: string;
  status: ProductStatus;
  workflowStatus?: ProductWorkflowStatus;
  moderationNote?: string | null;
  pricePaise: number;
  sku: string;
  stock: number;
  reserved: number;
  categoryName: string;
  imageUrl: string | null;
  rejectionReason: string | null;
  updatedAt: string;
  isDemo: boolean;
  fulfilmentMethod?: FulfilmentMethod;
  pickupLocationId?: string | null;
  isSelectCurated?: boolean;
  availabilityPolicy?: AvailabilityPolicy;
  sourcing?: ProductSourcingSummary | null;
}

export interface Paged<T> {
  items: T[];
  page: number;
  pageSize: number;
  total: number;
  totalPages: number;
}

export interface ApiErrorShape {
  error: { code: string; message: string; fields?: Record<string, string> };
}

export const FREE_SHIPPING_THRESHOLD_PAISE = 69900;
export const FLAT_SHIPPING_PAISE = 2900;
export const COD_MIN_ORDER_PAISE = 40000;
export const COD_STRICT_OVER_MIN = true;
export const COD_FEE_PAISE = 1900;
export const DEFAULT_COMMISSION_BP = 1200;

export const ORDER_STATUS_LABELS: Record<string, string> = {
  pending_payment: 'Awaiting payment',
  pending_cod_confirmation: 'COD — Pending confirmation',
  confirmed: 'Confirmed — Preparing',
  paid: 'Paid',
  partially_fulfilled: 'Dispatched',
  fulfilled: 'Delivered',
  cancelled: 'Cancelled',
  partially_refunded: 'Partially refunded',
  refunded: 'Refunded',
  expired: 'Payment expired',
};

export const APPLICATION_STATUS_LABELS: Record<string, string> = {
  draft: 'Draft',
  submitted: 'Submitted for review',
  under_review: 'Under review',
  changes_requested: 'Changes requested',
  approved: 'Approved',
  rejected: 'Not approved',
  suspended: 'Suspended',
  withdrawn: 'Withdrawn',
};

export const STORE_STATUS_LABELS: Record<string, string> = {
  setup_incomplete: 'Setup incomplete',
  pending_activation: 'Pending activation',
  active: 'Active',
  suspended: 'Suspended',
};

export const PRODUCT_WORKFLOW_LABELS: Record<string, string> = {
  draft: 'Draft',
  submitted: 'Submitted for review',
  changes_requested: 'Changes requested',
  approved: 'Approved',
  published: 'Published',
  rejected: 'Rejected',
  paused: 'Paused',
  archived: 'Archived',
};

export const SELLER_ORDER_STATUS_LABELS: Record<string, string> = {
  pending: 'New — confirm stock',
  confirmed: 'Confirmed',
  packed: 'Packed',
  shipped: 'Shipped',
  delivered: 'Delivered',
  cancelled: 'Cancelled',
  returned: 'Returned',
  refunded: 'Refunded',
};

export function formatINR(paise: number): string {
  const sign = paise < 0 ? '-' : '';
  const value = Math.abs(paise);
  return `${sign}₹${(value / 100).toLocaleString('en-IN', {
    minimumFractionDigits: value % 100 === 0 ? 0 : 2,
    maximumFractionDigits: 2,
  })}`;
}

export interface PublicMakerCategory {
  id: string;
  name: string;
  slug: string;
}

export interface PublicMaker {
  id: string;
  name: string;
  slug: string;
  sellerType: string;
  sellerCategory: SellerCategoryId | string | null;
  tagline: string | null;
  story: string | null;
  region: string | null;
  village: string | null;
  craftSpecialty?: string | null;
  yearsOfPractice?: number | null;
  workshopPhotos?: string[];
  logoUrl: string | null;
  coverUrl: string | null;
  imageUrl: string | null;
  productCount: number;
  categories: PublicMakerCategory[];
  specialities: string[];
  isVerified: boolean;
  yearsOperating: number | null;
  approvedAt: string | null;
  createdAt: string;
}

export interface MakersQueryResponse {
  makers: PublicMaker[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
  filters: {
    categories: { id: string; name: string; slug: string; count: number }[];
    regions: { region: string; count: number }[];
  };
}

export interface AccountOverview {
  profile: {
    fullName: string;
    email: string;
    pendingEmail?: string | null;
    phone: string | null;
    phoneVerified?: boolean;
    avatarUrl?: string | null;
    marketingConsent: boolean;
    emailVerified: boolean;
    deletionRequestedAt: string | null;
    createdAt?: string | null;
    roles: string[];
    hasPassword?: boolean;
    authProviders?: string[];
    mfaEnabled?: boolean;
  };
  counts: {
    orders: number;
    activeOrders?: number;
    wishlist: number;
    addresses: number;
    returns: number;
    unreadNotifications?: number;
    openSupportTickets?: number;
    recentlyViewed?: number;
  };
}

export interface AccountOrderItemPreview {
  id: string;
  productId: string;
  slug: string | null;
  name: string;
  sku: string;
  imageUrl: string | null;
  quantity: number;
  unitPricePaise: number;
  sellerName: string;
  variantId?: string | null;
  variantLabel?: string | null;
}

export interface AccountOrderSummary {
  id: string;
  orderNumber: string;
  status: string;
  paymentMethod: 'razorpay' | 'cod';
  paymentStatus: string | null;
  codFeePaise: number;
  totalPaise: number;
  placedAt: string;
  paidAt: string | null;
  itemCount: number;
  title: string;
  imageUrl: string | null;
  sellerCount: number;
  shipmentStatus: string | null;
  trackingSummary?: {
    courierName: string | null;
    trackingNumber: string | null;
    trackingUrl: string | null;
    estimatedDeliveryText: string | null;
  } | null;
  itemsPreview?: AccountOrderItemPreview[];
  canCancel?: boolean;
  canRequestReturn?: boolean;
  canDownloadInvoice?: boolean;
  hasReturnOrRefund?: boolean;
}

export interface OrderInvoiceView {
  invoiceNumber: string;
  orderNumber: string;
  issuedAt: string;
  status: string;
  paymentMethod: 'razorpay' | 'cod';
  paymentStatus: string | null;
  providerPaymentId: string | null;
  billingName: string;
  billingEmail: string;
  shippingAddress: OrderAddress;
  sellerSections: Array<{
    reference: string;
    sellerName: string;
    items: Array<{
      name: string;
      sku: string;
      variantLabel: string | null;
      quantity: number;
      unitPricePaise: number;
      lineSubtotalPaise: number;
      taxPaise: number;
    }>;
    subtotalPaise: number;
    shippingPaise: number;
    discountPaise: number;
    taxPaise: number;
    totalPaise: number;
  }>;
  subtotalPaise: number;
  discountPaise: number;
  shippingPaise: number;
  codFeePaise: number;
  taxPaise: number;
  totalPaise: number;
  couponCode: string | null;
}

export interface AccountPaymentTransaction {
  id: string;
  orderNumber: string;
  orderStatus: string;
  paymentMethod: 'razorpay' | 'cod';
  provider: string;
  providerPaymentId: string | null;
  amountPaise: number;
  currency: string;
  status: string;
  method: string | null;
  verifiedAt: string | null;
  createdAt: string;
}

export interface AccountRefundSummary {
  id: string;
  orderNumber: string;
  sellerName: string | null;
  amountPaise: number;
  reason: string;
  status: string;
  providerRefundId: string | null;
  completedAt: string | null;
  createdAt: string;
}

export interface AccountReturnEligibleOrder {
  orderNumber: string;
  sellerOrderId: string;
  sellerName: string;
  deliveredAt: string | null;
  returnDeadline: string | null;
  totalPaise: number;
  itemCount: number;
  firstItemName: string;
}

export interface AccountRequestsOverview {
  returns: {
    id: string;
    orderNumber: string;
    sellerName: string | null;
    reason: string;
    description: string | null;
    requestedAmountPaise: number;
    status: string;
    resolutionNote: string | null;
    createdAt: string;
  }[];
  cancellations: {
    id: string;
    orderNumber: string;
    reason: string;
    status: string;
    resolutionNote: string | null;
    createdAt: string;
  }[];
  refunds: AccountRefundSummary[];
  eligibleOrders: AccountReturnEligibleOrder[];
}

export interface AccountCouponItem {
  id: string;
  code: string;
  description: string;
  type: 'percent' | 'fixed';
  value: number;
  minOrderPaise: number;
  maxDiscountPaise: number | null;
  startsAt: string | null;
  endsAt: string | null;
  perUserLimit: number | null;
  userUsedCount: number;
  remainingForUser: number | null;
}

export interface AccountCouponRedemption {
  id: string;
  code: string;
  description: string;
  orderNumber: string;
  discountPaise: number;
  redeemedAt: string;
}

export interface AccountNotificationItem {
  id: string;
  type: string;
  category: 'orders' | 'shipping' | 'returns' | 'security' | 'promotions' | 'general';
  subject: string;
  status: string;
  isRead: boolean;
  readAt: string | null;
  createdAt: string;
  sentAt: string | null;
}

export interface AccountSupportTicket {
  id: string;
  reference: string;
  subject: string;
  message: string;
  orderNumber: string | null;
  status: string;
  createdAt: string;
}

export interface AccountSessionView {
  id: string;
  scope: 'standard' | 'admin';
  isCurrent: boolean;
  deviceLabel: string;
  ipMasked: string | null;
  mfaVerified: boolean;
  createdAt: string;
  lastSeenAt: string;
  expiresAt: string;
}

export interface AccountSecurityActivity {
  id: string;
  action: string;
  label: string;
  ipMasked: string | null;
  createdAt: string;
}

export interface RecentlyViewedProduct {
  id: string;
  slug: string;
  name: string;
  pricePaise: number;
  compareAtPricePaise: number | null;
  imageUrl: string | null;
  imageAlt: string | null;
  sellerName: string;
  stock: number;
  available: boolean;
  viewedAt: string;
}

export interface PincodeDeliveryCheckResult {
  pincode: string;
  validPincode: boolean;
  serviceable: boolean;
  fulfilmentMethod: 'SHIPROCKET' | 'OWN_DELIVERY' | 'EXTERNAL_SUPPLIER';
  verificationSource:
    | 'shiprocket_live'
    | 'india_post_and_seller_rules'
    | 'seller_rules_fallback'
    | 'india_post_invalid';
  location: {
    city: string;
    district: string;
    state: string;
    postOffice: string | null;
    country: 'India';
  } | null;
  courierName: string | null;
  availableCouriersCount: number | null;
  estimatedDaysMin: number | null;
  estimatedDaysMax: number | null;
  etaText: string;
  shippingFeePaise: number;
  shippingFeeLabel: string;
  pickupPincode: string | null;
  message: string;
}

