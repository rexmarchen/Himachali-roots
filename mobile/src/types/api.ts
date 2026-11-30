export type Role = 'customer' | 'seller' | 'admin';

export interface SessionUser {
  id: string;
  email: string;
  fullName: string;
  roles: Role[];
  sellerId: string | null;
  sellerStatus: string | null;
  emailVerified: boolean;
}

export interface Category {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  parentId: string | null;
  imageUrl: string | null;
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
  originalPricePaise?: number | null;
  discountPercent?: number | null;
  campaignSlug?: string | null;
  campaignName?: string | null;
  campaignEndsAt?: string | null;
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

export interface ProductDetail extends ProductSummary {
  description: string;
  sku: string;
  unit: string;
  weightG: number | null;
  dimensions: string | null;
  materials: string | null;
  careInstructions: string | null;
  foodInfo: string | null;
  originPlace: string | null;
  originVerified: boolean;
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
    logoUrl: string | null;
    coverUrl: string | null;
  };
  category: { id: string; name: string; slug: string };
  reviews: Review[];
  reviewSummary: { average: number | null; count: number; distribution: Record<string, number> };
  related: ProductSummary[];
  returnPolicy: string;
  shippingEstimate: string;
}

export interface CampaignSummary {
  id: string;
  name: string;
  slug: string;
  description: string;
  posterUrl: string | null;
  posterAlt: string | null;
  status: string;
  endsAt: string | null;
  productCount: number;
  maxDiscountPercent: number;
}

export interface CartLine {
  productId: string;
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
  maxQuantity: number;
}

export interface CartView {
  lines: CartLine[];
  subtotalPaise: number;
  itemCount: number;
  hasUnavailable: boolean;
  shippingEstimatePaise: number;
  freeShippingThresholdPaise: number;
}

export interface MakerSummary {
  id: string;
  name: string;
  slug: string;
  tagline: string | null;
  region: string | null;
  productCount: number;
  imageUrl: string | null;
  village?: string | null;
  isVerified?: boolean;
  story?: string | null;
  specialities?: string[];
  coverUrl?: string | null;
  logoUrl?: string | null;
}

export interface HomeResponse {
  categories: Category[];
  makers: MakerSummary[];
  campaign: CampaignSummary | null;
  bestsellers: (ProductSummary & { unitsSold?: number })[];
  featured: ProductSummary[];
  newArrivals: ProductSummary[];
  catalogPreview?: ProductSummary[];
  gifting: ProductSummary[];
  regions: { region: string; productCount: number }[];
  counts: { products: number; sellers: number; regions: number };
}

export interface ProductListResponse {
  items: ProductSummary[];
  page: number;
  pageSize: number;
  total: number;
  totalPages: number;
  filters: {
    categories: Category[];
    sellers: { name: string; slug: string }[];
    regions: { region: string; productCount: number }[];
    priceRangePaise: { min: number | null; max: number | null };
  };
}

export interface OrderSummaryRow {
  id: string;
  orderNumber: string;
  status: string;
  totalPaise: number;
  placedAt: string;
  paidAt: string | null;
  itemCount: number;
  title: string | null;
  imageUrl: string | null;
  sellerCount: number;
  shipmentStatus: string | null;
}

export interface WishlistItem {
  productId: string;
  slug: string;
  name: string;
  pricePaise: number;
  imageUrl: string | null;
  imageAlt: string | null;
  sellerName: string;
  stock: number;
  available: boolean;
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
  productCount?: number;
}

export interface CraftEntity {
  id: string;
  name: string;
  slug: string;
  introText: string;
  heroImage: string | null;
  productCount?: number;
}

export interface CouponValidation {
  code: string;
  description: string | null;
  discountPaise: number;
  eligibleSubtotalPaise: number;
}
