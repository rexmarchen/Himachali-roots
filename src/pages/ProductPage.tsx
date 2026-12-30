import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import type { PincodeDeliveryCheckResult, ProductDetail } from '@shared/types';
import { formatINR } from '@shared/types';
import {
  BRAND_ALTERNATE_NAMES,
  BRAND_NAME,
  buildProductFallbackDescription,
  buildProductImageAlt,
  buildProductSeoTitle,
  cleanSeoText,
  isDemoProductInput,
  isValidBreadcrumbCraftSlug,
  resolveCanonicalBreadcrumbRegion,
  withProductImageRevision,
} from '@shared/seo';
import { BLOG_POSTS } from '@shared/blog';
import { ApiError, api, errorMessage } from '@/lib/api';
import { trackAddToCart, trackAddToWishlist, trackGenerateLead, trackViewItem } from '@/lib/analytics';
import { useAuth } from '@/lib/session';
import { useToast } from '@/lib/toast';
import { useWishlist } from '@/lib/wishlist';
import { usePageMeta } from '@/lib/usePageMeta';
import { ProductGrid } from '@/components/ProductCard';
import {
  Alert,
  Breadcrumbs,
  Button,
  ErrorState,
  LinkButton,
  Modal,
  Spinner,
} from '@/components/ui';

/* ---------------- Line icons ---------------- */

function MountainIcon({ className = 'h-4 w-4' }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="m8 3 4 8 5-5 5 11H2L8 3z" />
    </svg>
  );
}

function ShoppingBagIcon({ className = 'h-4 w-4' }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M6 2 3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4Z" />
      <path d="M3 6h18" />
      <path d="M16 10a4 4 0 0 1-8 0" />
    </svg>
  );
}

function FlashIcon({ className = 'h-4 w-4' }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M13 2 3 14h9l-1 8 10-12h-9l1-8z" />
    </svg>
  );
}

function TruckIcon({ className = 'h-4 w-4' }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <rect x="2" y="5" width="13" height="11" rx="1" />
      <path d="M15 8h4l3 3v5h-7V8z" />
      <circle cx="6" cy="18" r="2" />
      <circle cx="18" cy="18" r="2" />
    </svg>
  );
}

function ShieldCheckIcon({ className = 'h-4 w-4' }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
      <path d="m9 12 2 2 4-4" />
    </svg>
  );
}

function CreditCardIcon({ className = 'h-4 w-4' }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <rect width="20" height="14" x="2" y="5" rx="2" />
      <line x1="2" x2="22" y1="10" y2="10" />
    </svg>
  );
}

function Stars({ rating, className = 'text-terra' }: { rating: number; className?: string }) {
  const rounded = Math.round(rating);
  return (
    <span className={className} aria-label={`${rating} out of 5 stars`}>
      {'★'.repeat(rounded)}
      <span className="text-line">{'★'.repeat(Math.max(0, 5 - rounded))}</span>
    </span>
  );
}

type DetailTab = 'story' | 'ingredients' | 'maker' | 'care' | 'shipping';

const PINCODE_STORAGE_KEY = 'dear-hills-pincode';

const INDIAN_PIN_RE = /^[1-9]\d{5}$/;

function readSavedPincode(): string {
  try {
    const val = window.localStorage.getItem(PINCODE_STORAGE_KEY) ?? '';
    return INDIAN_PIN_RE.test(val) ? val : '';
  } catch {
    return '';
  }
}

function formatVerificationFootnote(delivery: PincodeDeliveryCheckResult): string {
  if (delivery.verificationSource === 'shiprocket_live') {
    const courierCount = delivery.availableCouriersCount ?? 1;
    return `Verified via India Post & Shiprocket (${courierCount} courier${courierCount === 1 ? '' : 's'} available${delivery.pickupPincode ? ` from pickup PIN ${delivery.pickupPincode}` : ''}).`;
  }
  if (delivery.verificationSource === 'india_post_and_seller_rules') {
    const postOffice = delivery.location?.postOffice ? `${delivery.location.postOffice} PO` : 'India Post';
    return delivery.fulfilmentMethod === 'OWN_DELIVERY'
      ? `PIN verified via ${postOffice} · Direct Seller Own Delivery.`
      : delivery.fulfilmentMethod === 'EXTERNAL_SUPPLIER'
        ? `PIN verified via ${postOffice} · Affiliated Dispatch Partner.`
        : `PIN verified via ${postOffice} · Estimated courier transit.`;
  }
  return 'Estimated schedule (live postal/courier verification temporarily unavailable).';
}

export function ProductPage() {
  const { slug = '' } = useParams();
  const [selectedImage, setSelectedImage] = useState(0);
  const [selectedVariantId, setSelectedVariantId] = useState<string | null>(null);
  const [quantity, setQuantity] = useState(1);
  const [activeTab, setActiveTab] = useState<DetailTab>('story');
  const [showStickyBar, setShowStickyBar] = useState(false);
  const [lightboxOpen, setLightboxOpen] = useState(false);
  const [pincodeInput, setPincodeInput] = useState<string>(readSavedPincode);
  const [checkedPincode, setCheckedPincode] = useState<string>(readSavedPincode);
  const [pincodeError, setPincodeError] = useState<string | null>(null);
  const buyBoxRef = useRef<HTMLDivElement>(null);
  const touchStartX = useRef<number | null>(null);

  const queryClient = useQueryClient();
  const { user, config } = useAuth();
  const toast = useToast();
  const wishlist = useWishlist();
  const navigate = useNavigate();

  const productQuery = useQuery({
    queryKey: ['product', slug],
    queryFn: () => api<{ product: ProductDetail }>(`/products/${encodeURIComponent(slug)}`),
    retry: false,
  });

  const deliveryCheckQuery = useQuery({
    queryKey: ['pincode-delivery', slug, checkedPincode, quantity, selectedVariantId],
    queryFn: () => {
      const qs = new URLSearchParams({
        pincode: checkedPincode,
        quantity: String(quantity),
      });
      if (selectedVariantId) qs.set('variantId', selectedVariantId);
      return api<{ delivery: PincodeDeliveryCheckResult }>(
        `/products/${encodeURIComponent(slug)}/delivery-check?${qs.toString()}`,
      );
    },
    enabled: Boolean(slug) && INDIAN_PIN_RE.test(checkedPincode),
    staleTime: 5 * 60_000,
    retry: false,
  });

  useEffect(() => {
    setSelectedVariantId(null);
    setSelectedImage(0);
    setQuantity(1);
  }, [slug]);

  useEffect(() => {
    const product = productQuery.data?.product;
    if (!product) return;
    trackViewItem(product);
    if (!user?.id) return;
    void api(`/account/recently-viewed/${encodeURIComponent(product.id)}`, { method: 'POST' })
      .then(() => queryClient.invalidateQueries({ queryKey: ['account-recently-viewed'] }))
      .catch(() => {});
  }, [user?.id, productQuery.data?.product, queryClient]);

  // Track scroll position to show/hide the sticky buy bar
  useEffect(() => {
    const handleScroll = () => {
      if (!buyBoxRef.current) return;
      const rect = buyBoxRef.current.getBoundingClientRect();
      setShowStickyBar(rect.bottom < 0);
    };

    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  const addToCart = useMutation({
    mutationFn: (qty?: number) => {
      const variants = productQuery.data?.product.variants ?? [];
      const activeVar =
        variants.find((v) => v.id === selectedVariantId) ?? variants.find((v) => v.available) ?? variants[0];
      return api('/cart/items', {
        method: 'POST',
        body: {
          productId: productQuery.data?.product.id,
          quantity: qty ?? quantity,
          ...(activeVar ? { variantId: activeVar.id } : {}),
        },
      });
    },
    onSuccess: async () => {
      if (productQuery.data?.product) {
        const p = productQuery.data.product;
        const activeVar =
          (p.variants ?? []).find((v) => v.id === selectedVariantId) ??
          (p.variants ?? []).find((v) => v.available) ??
          (p.variants ?? [])[0];
        trackAddToCart(
          { ...p, pricePaise: Math.max(100, p.pricePaise + (activeVar?.priceDeltaPaise ?? 0)) },
          quantity,
          activeVar?.label,
        );
      }
      await queryClient.invalidateQueries({ queryKey: ['cart'] });
      toast.push(`${quantity} × ${productQuery.data?.product.name ?? 'item'} added to your bag.`);
    },
    onError: (error) => toast.push(errorMessage(error), 'error'),
  });

  const buyNow = useMutation({
    mutationFn: async () => {
      const variants = productQuery.data?.product.variants ?? [];
      const activeVar =
        variants.find((v) => v.id === selectedVariantId) ?? variants.find((v) => v.available) ?? variants[0];
      await api('/cart/items', {
        method: 'POST',
        body: {
          productId: productQuery.data?.product.id,
          quantity,
          ...(activeVar ? { variantId: activeVar.id } : {}),
        },
      });
    },
    onSuccess: async () => {
      if (productQuery.data?.product) {
        const p = productQuery.data.product;
        const activeVar =
          (p.variants ?? []).find((v) => v.id === selectedVariantId) ??
          (p.variants ?? []).find((v) => v.available) ??
          (p.variants ?? [])[0];
        trackAddToCart(
          { ...p, pricePaise: Math.max(100, p.pricePaise + (activeVar?.priceDeltaPaise ?? 0)) },
          quantity,
          activeVar?.label,
        );
      }
      await queryClient.invalidateQueries({ queryKey: ['cart'] });
      navigate('/checkout');
    },
    onError: (error) => toast.push(errorMessage(error), 'error'),
  });

  const handleToggleWishlist = () => {
    if (!productQuery.data) return;
    const p = productQuery.data.product;
    const activeVar =
      (p.variants ?? []).find((v) => v.id === selectedVariantId) ??
      (p.variants ?? []).find((v) => v.available) ??
      (p.variants ?? [])[0];
    if (!wishlist.isSaved(p.id)) {
      trackAddToWishlist(
        {
          id: p.id,
          sku: p.sku,
          name: p.name,
          categoryName: p.categoryName,
          pricePaise: Math.max(100, p.pricePaise + (activeVar?.priceDeltaPaise ?? 0)),
        },
        activeVar?.label,
      );
    }
    wishlist.toggle({
      productId: p.id,
      slug: p.slug,
      name: p.name,
      pricePaise: Math.max(100, p.pricePaise + (activeVar?.priceDeltaPaise ?? 0)),
      imageUrl: p.images[0]?.url ?? null,
      imageAlt: p.images[0]?.alt ?? null,
      sellerName: p.seller.name,
      stock: p.stock,
      available: p.stock > 0,
      variantId: activeVar?.id ?? null,
      variantLabel: activeVar?.label ?? null,
    });
  };

  const metaProduct = productQuery.data?.product;
  const isProductNotFound = productQuery.error instanceof ApiError && productQuery.error.status === 404;
  const metaHasReviews =
    Boolean(metaProduct) &&
    (metaProduct?.reviewSummary.count ?? 0) > 0 &&
    metaProduct?.reviewSummary.average !== null;
  const isDemoListing = metaProduct ? isDemoProductInput(metaProduct) : false;

  const freeThreshold = config?.shipping.freeThresholdPaise ?? 39900;
  const flatShipping = config?.shipping.flatRatePaise ?? 2900;
  const fallbackProductImage = 'https://www.dearhills.in/images/home/kalpa-dawn-1100.jpg';
  const metaImages = metaProduct?.images.length
    ? metaProduct.images.map((img) =>
        img.url.startsWith('http') ? img.url : `https://www.dearhills.in${img.url}`,
      )
    : [fallbackProductImage];
  const metaDescription = metaProduct
    ? cleanSeoText(metaProduct.seoMetaDescription, 160) ||
      cleanSeoText(metaProduct.shortDescription) ||
      cleanSeoText(metaProduct.description) ||
      buildProductFallbackDescription({
        name: metaProduct.name,
        categorySlug: metaProduct.categorySlug,
        categoryName: metaProduct.categoryName,
        originPlace: metaProduct.originPlace,
        region: metaProduct.region || metaProduct.seller?.region,
        materials: metaProduct.materials,
        dimensions: metaProduct.dimensions,
        originVerified: metaProduct.originVerified,
        fulfilmentMethod: metaProduct.shippingSummary?.fulfilmentMethod,
      })
    : isProductNotFound
      ? 'This listing may be paused, awaiting review, or removed.'
      : 'Reviewed winter shawls, traditional caps, and mountain produce on Dear Hills.';
  const metaTitle = metaProduct
    ? buildProductSeoTitle({
        name: metaProduct.name,
        categorySlug: metaProduct.categorySlug,
        categoryName: metaProduct.categoryName,
        region: metaProduct.region || metaProduct.seller?.region,
        craftType: metaProduct.craftType,
        materials: metaProduct.materials,
        dimensions: metaProduct.dimensions,
        originVerified: metaProduct.originVerified,
        fulfilmentMethod: metaProduct.shippingSummary?.fulfilmentMethod,
        seoTitle: metaProduct.seoTitle,
      })
    : isProductNotFound
      ? `Listing not available · ${BRAND_NAME}`
      : `Shop Product Details · ${BRAND_NAME}`;

  const productJsonLd = metaProduct
    ? {
        '@context': 'https://schema.org',
        '@graph': [
          {
            '@type': 'Product',
            '@id': `https://www.dearhills.in/shop/${metaProduct.slug}#product`,
            name: metaProduct.name,
            url: `https://www.dearhills.in/shop/${metaProduct.slug}`,
            image: metaImages,
            description: metaDescription,
            sku: metaProduct.sku || metaProduct.id,
            mpn: metaProduct.sku || metaProduct.id,
            category: metaProduct.categoryName,
            ...(metaProduct.materials ? { material: metaProduct.materials } : {}),
            ...(metaProduct.weightG && metaProduct.weightG >= 20
              ? {
                  weight: {
                    '@type': 'QuantitativeValue',
                    value: metaProduct.weightG,
                    unitCode: 'GRM',
                  },
                }
              : {}),
            additionalProperty: [
              ...(metaProduct.region ? [{ '@type': 'PropertyValue', name: 'Region', value: metaProduct.region }] : []),
              ...(metaProduct.districtVillage || metaProduct.originPlace
                ? [
                    {
                      '@type': 'PropertyValue',
                      name: 'District / Village',
                      value: metaProduct.districtVillage || metaProduct.originPlace,
                    },
                  ]
                : []),
              ...(metaProduct.craftType ? [{ '@type': 'PropertyValue', name: 'Craft', value: metaProduct.craftType }] : []),
              ...(metaProduct.technique ? [{ '@type': 'PropertyValue', name: 'Technique', value: metaProduct.technique }] : []),
              {
                '@type': 'PropertyValue',
                name: 'GI Tagged',
                value: metaProduct.giTagged && metaProduct.originVerified ? metaProduct.giName || 'Verified GI Tagged' : 'No',
              },
            ],
            brand: {
              '@type': 'Brand',
              name: BRAND_NAME,
              alternateName: [...BRAND_ALTERNATE_NAMES],
            },
            countryOfOrigin: {
              '@type': 'Country',
              name: 'India',
            },
            offers: {
              '@type': 'Offer',
              url: `https://www.dearhills.in/shop/${metaProduct.slug}`,
              priceCurrency: 'INR',
              price: (metaProduct.pricePaise / 100).toFixed(2),
              validFrom: (metaProduct.campaignStartsAt ?? metaProduct.createdAt ?? '2026-11-01').slice(0, 10),
              priceValidUntil: metaProduct.campaignEndsAt ? metaProduct.campaignEndsAt.slice(0, 10) : '2027-12-31',
              availability:
                metaProduct.stock <= 0
                  ? 'https://schema.org/OutOfStock'
                  : 'https://schema.org/InStock',
              itemCondition: 'https://schema.org/NewCondition',
              seller: {
                '@type': 'Organization',
                name: metaProduct.seller?.name || 'Dear Hills Artisan',
                url: `https://www.dearhills.in/makers/${metaProduct.sellerSlug}`,
              },
              shippingDetails: {
                '@type': 'OfferShippingDetails',
                shippingRate: {
                  '@type': 'MonetaryAmount',
                  value:
                    metaProduct.shippingSummary?.fulfilmentMethod === 'OWN_DELIVERY' &&
                    typeof metaProduct.shippingSummary.deliveryChargePaise === 'number'
                      ? (metaProduct.shippingSummary.deliveryChargePaise / 100).toFixed(2)
                      : metaProduct.pricePaise <= 0 || freeThreshold <= 0 || metaProduct.pricePaise >= freeThreshold
                        ? '0.00'
                        : (flatShipping / 100).toFixed(2),
                  currency: 'INR',
                },
                shippingDestination: {
                  '@type': 'DefinedRegion',
                  addressCountry: 'IN',
                },
                deliveryTime: {
                  '@type': 'ShippingDeliveryTime',
                  handlingTime: {
                    '@type': 'QuantitativeValue',
                    minValue: 1,
                    maxValue: 2,
                    unitCode: 'DAY',
                  },
                  transitTime: {
                    '@type': 'QuantitativeValue',
                    minValue: 3,
                    maxValue: 7,
                    unitCode: 'DAY',
                  },
                },
              },
              hasMerchantReturnPolicy: {
                '@type': 'MerchantReturnPolicy',
                applicableCountry: 'IN',
                returnPolicyCategory:
                  metaProduct.returnShippingBearer === 'non_returnable' || metaProduct.returnWindowDays === 0
                    ? 'https://schema.org/MerchantReturnNotPermitted'
                    : 'https://schema.org/MerchantReturnFiniteReturnWindow',
                ...(metaProduct.returnShippingBearer !== 'non_returnable' && metaProduct.returnWindowDays !== 0
                  ? { merchantReturnDays: metaProduct.returnWindowDays ?? 7 }
                  : {}),
                returnMethod: 'https://schema.org/ReturnByMail',
                returnFees: 'https://schema.org/ReturnFeesCustomerResponsibility',
              },
            },
            ...(metaHasReviews
              ? {
                  aggregateRating: {
                    '@type': 'AggregateRating',
                    ratingValue: metaProduct.reviewSummary.average,
                    reviewCount: metaProduct.reviewSummary.count,
                    bestRating: 5,
                    worstRating: 1,
                  },
                  review: metaProduct.reviews.slice(0, 3).map((rev) => ({
                    '@type': 'Review',
                    author: { '@type': 'Person', name: rev.authorName },
                    datePublished: rev.createdAt.slice(0, 10),
                    reviewRating: {
                      '@type': 'Rating',
                      ratingValue: rev.rating,
                      bestRating: 5,
                      worstRating: 1,
                    },
                    ...(rev.title ? { name: rev.title } : {}),
                    reviewBody: rev.body,
                  })),
                }
              : {}),
          },
          {
            '@type': 'BreadcrumbList',
            itemListElement: (() => {
              const items: Array<{ '@type': string; position: number; name: string; item: string }> = [
                { '@type': 'ListItem', position: 1, name: 'Home', item: 'https://www.dearhills.in' },
              ];
              const regionCrumb = resolveCanonicalBreadcrumbRegion(metaProduct.regionSlug, metaProduct.region);
              if (regionCrumb) {
                items.push({
                  '@type': 'ListItem',
                  position: items.length + 1,
                  name: regionCrumb.name,
                  item: `https://www.dearhills.in${regionCrumb.path}`,
                });
              }
              if (metaProduct.craftType && isValidBreadcrumbCraftSlug(metaProduct.craftSlug)) {
                items.push({
                  '@type': 'ListItem',
                  position: items.length + 1,
                  name: metaProduct.craftType,
                  item: `https://www.dearhills.in/crafts/${encodeURIComponent(metaProduct.craftSlug!)}`,
                });
              } else {
                items.push({
                  '@type': 'ListItem',
                  position: items.length + 1,
                  name: metaProduct.categoryName,
                  item: `https://www.dearhills.in/categories/${metaProduct.categorySlug}`,
                });
              }
              items.push({
                '@type': 'ListItem',
                position: items.length + 1,
                name: metaProduct.name,
                item: `https://www.dearhills.in/shop/${metaProduct.slug}`,
              });
              return items;
            })(),
          },
        ],
      }
    : undefined;

  usePageMeta({
    title: metaTitle,
    description: metaDescription,
    canonicalPath: metaProduct
      ? metaProduct.seoCanonicalUrl || `/shop/${metaProduct.slug}`
      : slug
        ? `/shop/${encodeURIComponent(slug)}`
        : '/shop',
    image: metaProduct?.images[0]?.url ?? null,
    ogType: 'product',
    jsonLd: productJsonLd,
    noindex: isDemoListing || Boolean(metaProduct?.seoNoindex) || isProductNotFound,
    enabled: !productQuery.isLoading && (!productQuery.isError || isProductNotFound),
  });

  if (productQuery.isLoading) {
    return (
      <div key="product-loading" className="mx-auto max-w-7xl px-3.5 py-4 sm:py-8 sm:px-6 lg:px-8 lg:py-12 pb-28">
        <div className="mb-4 h-4 w-48 animate-pulse rounded bg-sand/40" />
        <div className="grid gap-6 sm:gap-10 lg:grid-cols-[1.05fr_0.95fr] lg:gap-16">
          <div>
            <div className="aspect-square lg:aspect-[4/5] lg:max-h-[540px] w-full animate-pulse rounded-2xl sm:rounded-sm border border-line bg-sand/30" />
            <div className="mt-3 flex gap-2">
              <div className="h-16 w-16 animate-pulse rounded-sm bg-sand/30" />
              <div className="h-16 w-16 animate-pulse rounded-sm bg-sand/30" />
            </div>
          </div>
          <div className="space-y-4">
            <div className="h-4 w-40 animate-pulse rounded bg-sand/40" />
            <div className="h-10 w-3/4 animate-pulse rounded bg-sand/40" />
            <div className="h-4 w-full animate-pulse rounded bg-sand/30" />
            <div className="h-12 w-36 animate-pulse rounded bg-sand/40" />
            <div className="h-32 w-full animate-pulse rounded bg-sand/25" />
          </div>
        </div>
      </div>
    );
  }

  if (productQuery.isError || !productQuery.data) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-24">
        <ErrorState
          title="This listing is not available"
          body="It may be paused, awaiting review, or removed. No order was placed."
          onRetry={() => void productQuery.refetch()}
        />
        <div className="mt-6 text-center">
          <LinkButton to="/shop" variant="secondary">
            Back to the catalogue
          </LinkButton>
        </div>
      </div>
    );
  }

  const product = productQuery.data.product;
  const variants = product.variants ?? [];
  const activeVariant =
    variants.find((v) => v.id === selectedVariantId) ?? variants.find((v) => v.available) ?? variants[0] ?? null;
  const image = product.images[selectedImage] ?? product.images[0];
  const isSaved = wishlist.isSaved(product.id);
  const soldOut = product.stock <= 0 || (variants.length > 0 && variants.every((v) => !v.available));
  const maxQuantity = Math.max(1, Math.min(product.maxOrderQuantity ?? 10, product.stock));
  const hasReviews = product.reviewSummary.count > 0 && product.reviewSummary.average !== null;
  const attributeEntries = Object.entries(product.attributes ?? {}).filter(
    ([key, value]) => key.trim() && value.trim(),
  );

  const currentItemPrice = Math.max(100, product.pricePaise + (activeVariant?.priceDeltaPaise ?? 0));
  const campaignOriginal =
    product.originalPricePaise && product.originalPricePaise > currentItemPrice ? product.originalPricePaise : null;
  const strikeOriginalPrice =
    campaignOriginal ??
    (product.compareAtPricePaise && product.compareAtPricePaise > currentItemPrice
      ? product.compareAtPricePaise
      : null);
  const calculatedTotal = currentItemPrice * quantity;
  const isCustomOwnDelivery =
    product.shippingSummary?.fulfilmentMethod === 'OWN_DELIVERY' &&
    typeof product.shippingSummary.deliveryChargePaise === 'number';
  const customOwnDeliveryFeePaise = isCustomOwnDelivery
    ? Math.max(0, Math.round(product.shippingSummary!.deliveryChargePaise!))
    : null;
  const freeShippingThreshold = isCustomOwnDelivery ? 0 : (config?.shipping.freeThresholdPaise ?? 0);
  const showFreeShipping = freeShippingThreshold > 0;
  const amountToFreeShipping = Math.max(0, freeShippingThreshold - calculatedTotal);
  const shippingProgress = showFreeShipping
    ? Math.min(100, Math.round((calculatedTotal / freeShippingThreshold) * 100))
    : 0;

  const detailTabs: { id: DetailTab; label: string }[] = [
    { id: 'story', label: 'Description' },
    ...(product.foodInfo || product.materials || attributeEntries.length
      ? [{ id: 'ingredients' as DetailTab, label: 'Ingredients & materials' }]
      : []),
    ...(product.seller.story || product.seller.tagline
      ? [{ id: 'maker' as DetailTab, label: 'Maker notes' }]
      : []),
    ...(product.careInstructions ? [{ id: 'care' as DetailTab, label: 'Care & storage' }] : []),
    { id: 'shipping', label: 'Shipping & returns' },
  ];

  const quickFacts = [
    product.originPlace ? { label: 'Origin', value: product.originPlace } : null,
    product.varietyGrade ? { label: 'Variety / grade', value: product.varietyGrade } : null,
    product.harvestInfo ? { label: 'Harvest / crafting', value: product.harvestInfo } : null,
    product.dispatchConditions ? { label: 'Dispatch', value: product.dispatchConditions } : null,
  ].filter((fact): fact is { label: string; value: string } => Boolean(fact));

  const hasMeaningfulWeight = Boolean(
    product.weightG &&
      product.weightG >= 5 &&
      !/\d+\s*(kg|g|gm|ml|l)\b/i.test(product.unit),
  );

  return (
    <div key="product-loaded" className={`mx-auto max-w-7xl px-3.5 py-4 sm:py-8 sm:px-6 lg:px-8 lg:py-12 ${!soldOut ? 'pb-28' : 'pb-10'} ${showStickyBar ? 'md:pb-24' : 'md:pb-12'}`}>
      <Breadcrumbs
        items={[
          { label: 'Home', to: '/' },
          { label: 'Shop', to: '/shop' },
          { label: product.categoryName, to: `/categories/${product.categorySlug}` },
          { label: product.name },
        ]}
      />

      <div className="grid gap-6 sm:gap-10 lg:grid-cols-[1.05fr_0.95fr] lg:gap-16">
        {/* Left column: gallery and real listing facts */}
        <div>
          <div
            className="group relative aspect-square sm:aspect-square lg:aspect-[4/5] lg:max-h-[540px] w-full overflow-hidden rounded-2xl sm:rounded-sm border border-slate-200/80 sm:border-line bg-gradient-to-b from-[#FAF7F2] to-[#F1E9DE] shadow-sm sm:shadow-xs"
            onTouchStart={(event) => {
              touchStartX.current = event.touches[0]?.clientX ?? null;
            }}
            onTouchEnd={(event) => {
              if (touchStartX.current === null || product.images.length < 2) return;
              const delta = (event.changedTouches[0]?.clientX ?? touchStartX.current) - touchStartX.current;
              touchStartX.current = null;
              if (Math.abs(delta) < 40) return;
              setSelectedImage((index) =>
                (index + (delta < 0 ? 1 : -1) + product.images.length) % product.images.length,
              );
            }}
          >
            {image ? (
              <button
                type="button"
                onClick={() => setLightboxOpen(true)}
                aria-label={`Inspect ${product.name} photograph in fullscreen`}
                className="block h-full w-full cursor-zoom-in focus-visible:outline-none"
              >
                <img
                  src={withProductImageRevision(image.url)}
                  alt={
                    image.alt && image.alt.trim().length > 10 && !/photograph$/i.test(image.alt.trim())
                      ? image.alt
                      : buildProductImageAlt(product.name, product.region || product.seller.region, product.sellerName, {
                          categorySlug: product.categorySlug,
                          originVerified: product.originVerified,
                          materials: product.materials,
                        })
                  }
                  width={800}
                  height={1000}
                  loading="eager"
                  fetchPriority="high"
                  decoding="sync"
                  className="h-full w-full object-cover transition-transform duration-500 sm:group-hover:scale-[1.02]"
                />
              </button>
            ) : (
              <div className="flex h-full items-center justify-center text-sm text-muted">No photograph</div>
            )}

            <div className="pointer-events-none absolute left-3 top-3 flex flex-wrap gap-1.5">
              {campaignOriginal && product.discountPercent ? (
                <span className="sm:hidden inline-flex items-center rounded-md bg-gradient-to-r from-[#E11D48] to-[#F97316] px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-white shadow-sm">
                  {product.discountPercent}% OFF
                </span>
              ) : null}
              {product.originVerified ? (
                <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-200 sm:border-forest/25 bg-white/95 sm:bg-paper/95 px-2.5 py-1 text-[10px] sm:text-[10.5px] font-bold sm:font-semibold uppercase tracking-[0.1em] text-emerald-800 sm:text-forest shadow-sm backdrop-blur-sm">
                  <span className="h-1.5 w-1.5 rounded-full bg-emerald-600" aria-hidden />
                  Origin verified
                </span>
              ) : null}
            </div>

            {/* Mobile top-right floating Wishlist + Share quick buttons (Flipkart style) */}
            <div className="sm:hidden absolute right-3 top-3 z-10 flex flex-col gap-2">
              <button
                type="button"
                onClick={handleToggleWishlist}
                aria-label={isSaved ? 'Remove from saved items' : 'Save item to wishlist'}
                className={`flex h-10 w-10 items-center justify-center rounded-full border shadow-md backdrop-blur-sm transition-transform active:scale-90 ${
                  isSaved ? 'border-[#C76B46] bg-[#C76B46] text-white' : 'border-slate-200 bg-white/95 text-slate-700'
                }`}
              >
                <span className="text-base leading-none">{isSaved ? '♥' : '♡'}</span>
              </button>
              <a
                href={`https://api.whatsapp.com/send?text=${encodeURIComponent(`${product.name} (${formatINR(currentItemPrice)}) on Dear Hills — https://www.dearhills.in/shop/${product.slug}`)}`}
                target="_blank"
                rel="noopener noreferrer"
                aria-label="Share on WhatsApp"
                className="flex h-10 w-10 items-center justify-center rounded-full border border-slate-200 bg-white/95 text-[#0F766E] shadow-md backdrop-blur-sm"
              >
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="h-4 w-4" aria-hidden>
                  <circle cx="18" cy="5" r="3" />
                  <circle cx="6" cy="12" r="3" />
                  <circle cx="18" cy="19" r="3" />
                  <path d="M8.59 13.51l6.83 3.98M15.41 6.51l-6.82 3.98" />
                </svg>
              </a>
            </div>

            {image ? (
              <button
                type="button"
                onClick={() => setLightboxOpen(true)}
                aria-label="Zoom photograph"
                className="absolute bottom-3 right-3 z-10 inline-flex min-h-11 sm:min-h-9 items-center gap-1.5 rounded-full border border-white/25 bg-black/55 px-3.5 text-[11px] font-medium text-white backdrop-blur-sm transition-colors hover:bg-black/75"
              >
                <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.7" className="h-3.5 w-3.5" aria-hidden>
                  <circle cx="9" cy="9" r="5" />
                  <path d="m13 13 4 4M9 7v4M7 9h4" strokeLinecap="round" />
                </svg>
                <span>Zoom</span>
              </button>
            ) : null}

            {/* Mobile swipe dot indicator */}
            {product.images.length > 1 && (
              <div className="sm:hidden absolute bottom-3.5 left-0 right-0 z-10 flex justify-center gap-1.5 pointer-events-none">
                {product.images.map((_, idx) => (
                  <span
                    key={idx}
                    className={`h-1.5 rounded-full transition-all shadow-2xs ${
                      idx === selectedImage ? 'w-5 bg-white' : 'w-1.5 bg-white/55'
                    }`}
                  />
                ))}
              </div>
            )}
          </div>

          {product.images.length > 1 ? (
            <div className="no-scrollbar mt-3 flex gap-2 overflow-x-auto pb-1">
              {product.images.map((item, index) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setSelectedImage(index)}
                  aria-label={`View image ${index + 1} of ${product.images.length}`}
                  aria-pressed={index === selectedImage}
                  className={`h-16 w-16 shrink-0 overflow-hidden rounded-sm border transition-opacity ${
                    index === selectedImage ? 'border-forest ring-2 ring-forest/70' : 'border-line opacity-75 hover:opacity-100'
                  }`}
                >
                  <img
                    src={withProductImageRevision(item.url)}
                    alt={item.alt?.trim() || `${product.name} — view ${index + 1}`}
                    width={64}
                    height={64}
                    loading="lazy"
                    decoding="async"
                    className="h-full w-full object-cover"
                  />
                </button>
              ))}
            </div>
          ) : null}

          {image?.credit ? (
            <p className="mt-3 text-[10px] leading-relaxed text-muted">
              {image.credit} · <Link to="/credits" className="underline underline-offset-2">Credits</Link>
            </p>
          ) : null}

          {quickFacts.length ? (
            <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-4">
              {quickFacts.map((fact) => (
                <div key={fact.label} className="rounded-sm border border-sand bg-surface p-3">
                  <p className="text-[10px] font-semibold uppercase tracking-wider text-muted">{fact.label}</p>
                  <p className="mt-1 text-[11.5px] font-semibold leading-snug text-forest">{fact.value}</p>
                </div>
              ))}
            </div>
          ) : null}
        </div>

        {/* Right column: buy box */}
        <div ref={buyBoxRef}>
          <div className="flex flex-wrap items-center gap-2">
            <Link to={`/makers/${product.sellerSlug}`} className="text-[11px] font-bold uppercase tracking-[0.16em] text-terra hover:underline">
              {product.sellerName}
            </Link>
            <span className="h-3 w-px bg-sand" aria-hidden />
            <span className="text-[11px] uppercase tracking-[0.14em] text-muted">{product.region ?? 'Himachal Pradesh'}</span>
            {hasReviews ? (
              <>
                <span className="h-3 w-px bg-sand" aria-hidden />
                <span className="whitespace-nowrap rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-0.5 text-[11px] font-medium text-emerald-800">
                  <Stars rating={product.reviewSummary.average ?? 0} className="text-terra" /> {product.reviewSummary.average} · {product.reviewSummary.count} review{product.reviewSummary.count === 1 ? '' : 's'}
                </span>
              </>
            ) : null}
          </div>

          <h1 className="mt-3 text-3xl font-serif font-normal leading-[1.08] text-forest sm:text-[2.65rem]">{product.name}</h1>
          <p className="mt-3 max-w-lg text-sm leading-relaxed text-ink/75">{product.shortDescription}</p>

          <div className="mt-3.5 flex flex-wrap items-center gap-2">
            {product.isSelectCurated ? (
              <span className="inline-flex items-center gap-1 rounded-full border border-[#D4AF37]/45 bg-[#172321] px-2.5 py-0.5 text-[10.5px] font-semibold uppercase tracking-[0.12em] text-[#F7EEDB]">
                Dear Hills Select
              </span>
            ) : null}
            {product.giTagged && product.originVerified ? (
              <Link
                to="/gi-tagged"
                className="inline-flex items-center gap-1 rounded-full border border-emerald-700/30 bg-emerald-50 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-800 hover:bg-emerald-100"
              >
                ✓ GI Tagged{product.giName ? `: ${product.giName}` : ''}
              </Link>
            ) : null}
            {product.originVerified ? (
              <Link
                to="/policies/authenticity"
                className="inline-flex items-center gap-1 rounded-full bg-[#66745A]/15 px-2.5 py-0.5 text-[11px] font-semibold text-[#556349] hover:underline"
              >
                <span className="h-1.5 w-1.5 rounded-full bg-[#556349]" />
                Origin verified
              </Link>
            ) : null}
            {product.madeToOrder ? (
              <span className="inline-flex items-center rounded-full border border-amber-700/25 bg-amber-50 px-2.5 py-0.5 text-[11px] font-medium text-amber-900">
                Made to order
              </span>
            ) : null}
            {product.technique ? (
              <span className="inline-flex items-center rounded-full border border-[#E4DACE] bg-[#FAF7F2] px-2.5 py-0.5 text-[11px] font-medium text-[#172321]/85 capitalize">
                {product.technique}
              </span>
            ) : null}
            {product.varietyGrade ? (
              <span className="inline-flex items-center rounded-full border border-[#D98263]/30 bg-[#FAF3EF] px-2.5 py-0.5 text-[11px] font-medium text-[#B85738]">
                {product.varietyGrade}
              </span>
            ) : null}
            {product.originPlace || product.districtVillage ? (
              <span className="inline-flex items-center rounded-full border border-[#E4DACE] bg-[#FAF7F2] px-2.5 py-0.5 text-[11px] font-medium text-[#172321]/80">
                📍 {product.districtVillage || product.originPlace}
              </span>
            ) : null}
            {product.regionSlug && product.region ? (
              <Link
                to={`/regions/${product.regionSlug}`}
                className="inline-flex items-center rounded-full border border-forest/20 bg-surface px-2.5 py-0.5 text-[11px] font-medium text-forest hover:border-terra hover:text-terra"
              >
                {product.region}
              </Link>
            ) : null}
            {product.craftSlug && product.craftType ? (
              <Link
                to={`/crafts/${product.craftSlug}`}
                className="inline-flex items-center rounded-full border border-forest/20 bg-surface px-2.5 py-0.5 text-[11px] font-medium text-forest hover:border-terra hover:text-terra"
              >
                {product.craftType}
              </Link>
            ) : null}
          </div>

          <div className="mt-5 rounded-2xl sm:rounded-sm border border-emerald-200/80 sm:border-line bg-gradient-to-br from-white via-[#FBFDFC] to-emerald-50/40 sm:bg-none sm:bg-surface p-4 sm:p-5 shadow-xs">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div className="min-w-0">
                <div className="flex flex-wrap items-baseline gap-2.5">
                  <span className="font-serif text-3xl font-bold sm:font-medium text-slate-950 sm:text-forest tabular-nums">{formatINR(currentItemPrice)}</span>
                  {strikeOriginalPrice ? (
                    <span className="text-sm text-slate-400 sm:text-muted line-through tabular-nums">{formatINR(strikeOriginalPrice)}</span>
                  ) : null}
                  {campaignOriginal && product.discountPercent ? (
                    <span className="rounded bg-gradient-to-r from-[#E11D48] to-[#F97316] sm:bg-none sm:bg-terra px-2 py-0.5 text-[10px] font-bold uppercase tracking-[0.12em] text-white">
                      {product.discountPercent}% off
                    </span>
                  ) : null}
                </div>
                <p className="mt-1 text-[11.5px] text-muted">
                  {product.unit}
                  {hasMeaningfulWeight ? ` · ${product.weightG} g` : ''} · Inclusive of applicable taxes
                </p>
                {product.campaignSlug && product.campaignName ? (
                  <p className="mt-1.5 text-[11px] text-rose-600 sm:text-terra font-medium">
                    <Link to={`/offers/${product.campaignSlug}`} className="underline underline-offset-4 hover:text-forest">
                      {product.campaignName}
                    </Link>{' '}
                    promotional price
                  </p>
                ) : null}
              </div>

              <div className="shrink-0">
                <span className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-3 py-1 text-[11px] font-bold ${soldOut ? 'bg-slate-200 text-slate-700' : 'bg-emerald-600 sm:bg-emerald-100/75 text-white sm:text-emerald-800'}`}>
                  <span className={`h-2 w-2 shrink-0 rounded-full ${soldOut ? 'bg-slate-500' : 'bg-white sm:bg-emerald-600'}`} />
                  {soldOut
                    ? 'Out of stock'
                    : product.availabilityPolicy === 'on_demand_external'
                      ? 'Available to order'
                      : product.stock <= 3
                        ? `Only ${product.stock} left`
                        : `${product.stock} in stock`}
                </span>
              </div>
            </div>

            {variants.length > 0 ? (
              <div className="mt-4 border-t border-line/60 pt-3.5">
                <p className="text-[11px] font-bold uppercase tracking-wider text-muted">
                  Option: <span className="font-semibold text-forest">{activeVariant?.label}</span>
                </p>
                <div className="mt-2 flex flex-wrap gap-2">
                  {variants.map((variant) => {
                    const selected = activeVariant?.id === variant.id;
                    return (
                      <button
                        key={variant.id}
                        type="button"
                        disabled={!variant.available}
                        onClick={() => setSelectedVariantId(variant.id)}
                        className={`inline-flex min-h-9 items-center gap-2 rounded-sm border px-3 py-1.5 text-xs font-medium transition-colors ${
                          !variant.available
                            ? 'cursor-not-allowed border-line/60 bg-sand/15 text-muted/60 line-through'
                            : selected
                              ? 'border-forest bg-forest text-paper'
                              : 'border-sand bg-white text-forest hover:border-forest'
                        }`}
                      >
                        {variant.colorHex ? (
                          <span
                            className="h-3 w-3 rounded-full border border-black/15"
                            style={{ backgroundColor: variant.colorHex }}
                            aria-hidden
                          />
                        ) : null}
                        <span>{variant.label}</span>
                        {variant.priceDeltaPaise ? (
                          <span className="text-[10px] opacity-80">
                            ({variant.priceDeltaPaise > 0 ? '+' : ''}
                            {formatINR(variant.priceDeltaPaise)})
                          </span>
                        ) : null}
                      </button>
                    );
                  })}
                </div>
              </div>
            ) : null}

            {showFreeShipping ? (
              <div className="mt-4 rounded-xl sm:rounded-sm border border-emerald-200 sm:border-sand/70 bg-emerald-50/75 sm:bg-sand/25 p-3 sm:p-3.5">
                <div className="flex items-center justify-between text-xs font-medium text-forest">
                  <span className="flex items-center gap-2">
                    <TruckIcon className="h-4 w-4 shrink-0 text-emerald-700 sm:text-forest/70" />
                    {amountToFreeShipping === 0 ? (
                      <span className="font-bold text-emerald-800">Free delivery unlocked on this order</span>
                    ) : (
                      <span>Add {formatINR(amountToFreeShipping)} more for <strong className="text-emerald-800">FREE delivery</strong></span>
                    )}
                  </span>
                  <span className="text-[11px] font-bold text-emerald-800 sm:text-muted tabular-nums">{shippingProgress}%</span>
                </div>
                <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-emerald-200/70 sm:bg-sand/60">
                  <div
                    className="h-full bg-emerald-600 sm:bg-forest transition-all duration-300"
                    style={{ width: `${shippingProgress}%` }}
                  />
                </div>
              </div>
            ) : isCustomOwnDelivery && customOwnDeliveryFeePaise !== null ? (
              <div className="mt-4 rounded-xl sm:rounded-sm border border-emerald-200 sm:border-sand/70 bg-emerald-50/75 sm:bg-sand/25 p-3 sm:p-3.5">
                <div className="flex items-center justify-between text-xs font-medium text-forest">
                  <span className="flex items-center gap-2">
                    <TruckIcon className="h-4 w-4 shrink-0 text-emerald-700 sm:text-forest/70" />
                    {customOwnDeliveryFeePaise === 0 ? (
                      <span className="font-bold text-emerald-800">Free pan-India dispatch by seller/partner</span>
                    ) : (
                      <span>
                        Flat pan-India dispatch charge:{' '}
                        <strong className="text-forest">{formatINR(customOwnDeliveryFeePaise)}</strong>
                      </span>
                    )}
                  </span>
                </div>
              </div>
            ) : null}

            {/* Pincode Delivery Checker */}
            <div className="mt-4 rounded-xl sm:rounded-sm border border-slate-200 sm:border-line bg-white p-3">
              <div className="flex items-center justify-between gap-2">
                <label htmlFor="pdp-pincode-check" className="text-[11px] font-bold uppercase tracking-wider text-slate-600">
                  Check Delivery to PIN Code
                </label>
                {deliveryCheckQuery.data?.delivery.serviceable ? (
                  <span className="text-[11px] font-semibold text-emerald-700">
                    ✓ {deliveryCheckQuery.data.delivery.pincode}
                    {deliveryCheckQuery.data.delivery.location
                      ? ` · ${deliveryCheckQuery.data.delivery.location.district}, ${deliveryCheckQuery.data.delivery.location.state}`
                      : ''}
                  </span>
                ) : null}
              </div>
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  const clean = pincodeInput.replace(/\D/g, '').slice(0, 6);
                  if (!INDIAN_PIN_RE.test(clean)) {
                    setPincodeError('Enter a valid 6-digit Indian PIN code (cannot start with 0).');
                    return;
                  }
                  setPincodeError(null);
                  trackGenerateLead('pincode_check', { pincode: clean, productSlug: product.slug });
                  if (clean === checkedPincode) {
                    void deliveryCheckQuery.refetch();
                  } else {
                    setCheckedPincode(clean);
                  }
                  try {
                    window.localStorage.setItem(PINCODE_STORAGE_KEY, clean);
                  } catch {
                    /* ignore */
                  }
                }}
                className="mt-2 flex gap-2"
              >
                <input
                  id="pdp-pincode-check"
                  type="text"
                  inputMode="numeric"
                  maxLength={6}
                  value={pincodeInput}
                  onChange={(e) => {
                    setPincodeInput(e.target.value.replace(/\D/g, '').slice(0, 6));
                    if (pincodeError) setPincodeError(null);
                  }}
                  placeholder="Enter 6-digit PIN (e.g. 176095)"
                  className="h-10 min-w-0 flex-1 rounded-lg border border-slate-300 px-3 text-xs font-medium text-slate-900 placeholder:text-slate-400 focus:border-[#0F766E] focus:outline-none"
                />
                <button
                  type="submit"
                  disabled={deliveryCheckQuery.isFetching}
                  className="h-10 shrink-0 rounded-lg bg-[#0F766E] px-4 text-xs font-bold text-white transition-colors hover:bg-[#0D5C55] disabled:opacity-60"
                >
                  {deliveryCheckQuery.isFetching ? 'Checking…' : 'Check'}
                </button>
              </form>
              {pincodeError ? (
                <p className="mt-1.5 text-[11px] font-medium text-rose-600">{pincodeError}</p>
              ) : checkedPincode ? (
                deliveryCheckQuery.isFetching ? (
                  <p className="mt-2 text-[11.5px] font-medium text-slate-600">
                    Checking PIN code and serviceability for {checkedPincode}…
                  </p>
                ) : deliveryCheckQuery.isError ? (
                  <p className="mt-2 text-[11.5px] font-medium text-rose-600">
                    {errorMessage(deliveryCheckQuery.error)}
                  </p>
                ) : deliveryCheckQuery.data?.delivery ? (
                  deliveryCheckQuery.data.delivery.serviceable ? (
                    <div className="mt-2 space-y-0.5">
                      <p className="text-[11.5px] font-medium text-emerald-800">
                        🚚 {deliveryCheckQuery.data.delivery.message} · {deliveryCheckQuery.data.delivery.shippingFeeLabel}
                      </p>
                      <p className="text-[10.5px] text-slate-500">
                        {formatVerificationFootnote(deliveryCheckQuery.data.delivery)}
                      </p>
                    </div>
                  ) : (
                    <p className="mt-2 text-[11.5px] font-medium text-rose-600">
                      {deliveryCheckQuery.data.delivery.message}
                    </p>
                  )
                ) : null
              ) : (
                <p className="mt-1.5 text-[11px] text-slate-500">
                  {product.shippingSummary
                    ? `${product.shippingSummary.methodLabel}${product.shippingSummary.deliveryArea ? ` (${product.shippingSummary.deliveryArea})` : ''}${
                        isCustomOwnDelivery && customOwnDeliveryFeePaise! > 0
                          ? ` · ${formatINR(customOwnDeliveryFeePaise!)} delivery fee`
                          : ''
                      }. `
                    : ''}
                  Dispatched directly from {product.seller.region ?? product.region ?? 'the Himalayas'}.
                </p>
              )}
            </div>

            {soldOut ? (
              <div className="mt-5">
                <Alert tone="warning" title="Currently out of stock">
                  This listing has no available stock right now. Check back later or browse the rest of the catalogue.
                </Alert>
              </div>
            ) : (
              <div className="mt-5 space-y-3">
                <div className="flex items-center gap-3">
                  <div className="flex h-12 items-center rounded-sm border border-sand bg-surface shadow-xs">
                    <button
                      type="button"
                      onClick={() => setQuantity((value) => Math.max(1, value - 1))}
                      className="h-full min-w-11 px-4 text-lg text-muted transition-colors hover:text-ink disabled:opacity-40"
                      disabled={quantity <= 1}
                      aria-label="Decrease quantity"
                    >
                      −
                    </button>
                    <span className="w-10 text-center text-sm font-semibold tabular-nums">{quantity}</span>
                    <button
                      type="button"
                      onClick={() => setQuantity((value) => Math.min(maxQuantity, value + 1))}
                      className="h-full min-w-11 px-4 text-lg text-muted transition-colors hover:text-ink disabled:opacity-40"
                      disabled={quantity >= maxQuantity}
                      aria-label="Increase quantity"
                    >
                      +
                    </button>
                  </div>

                  <div className="flex-1 pl-2 text-right sm:text-left">
                    <p className="text-[10.5px] uppercase tracking-wider text-muted">Total amount</p>
                    <p className="font-serif text-lg font-bold text-forest tabular-nums">{formatINR(calculatedTotal)}</p>
                  </div>
                </div>

                <div className="grid grid-cols-1 gap-3 pt-1 sm:grid-cols-2">
                  <Button
                    size="lg"
                    loading={addToCart.isPending}
                    onClick={() => addToCart.mutate()}
                    className="flex w-full items-center justify-center gap-2 rounded-xl sm:rounded-sm min-h-[48px] bg-forest font-semibold text-paper shadow-xs hover:bg-forest-deep"
                  >
                    <ShoppingBagIcon className="h-4 w-4" />
                    <span>Add to Bag</span>
                  </Button>

                  <button
                    type="button"
                    disabled={buyNow.isPending}
                    onClick={() => buyNow.mutate()}
                    className="flex h-12 min-h-[48px] w-full items-center justify-center gap-2 rounded-xl sm:rounded-sm bg-terra text-sm font-semibold tracking-[0.01em] text-white shadow-xs transition-all duration-150 hover:bg-[#b9694c] hover:shadow-md active:scale-[0.99] disabled:opacity-50"
                  >
                    {buyNow.isPending ? <Spinner className="h-4 w-4" /> : (
                      <>
                        <FlashIcon className="h-4 w-4" />
                        <span>Buy Now</span>
                      </>
                    )}
                  </button>
                </div>

                {/* High-trust conversion strip right under Buy Now / Add to Bag */}
                <div className="rounded-xl border border-emerald-200/80 bg-emerald-50/60 px-3.5 py-2.5 text-[11px] leading-relaxed text-emerald-950">
                  <div className="flex flex-wrap items-center gap-x-3 gap-y-1 font-medium">
                    <span>✓ Dispatched from Jaisinghpur, Kangra 176095</span>
                    <span>✓ 7-Day Returns</span>
                    <span>✓ Razorpay Secure</span>
                    <span>
                      ✓ COD over ₹{Math.round((config?.cod?.minOrderPaise ?? 24900) / 100)}
                    </span>
                  </div>
                  <div className="mt-1 flex flex-wrap items-center justify-between gap-2 text-[10.5px] text-emerald-900/90">
                    <span>
                      Extra savings: <strong>WELCOME10</strong> (10% off ₹299+) · <strong>VALENTINE15</strong> (15% off ₹599+)
                    </span>
                    <a
                      href={`https://wa.me/919317932859?text=${encodeURIComponent(`Namaste Dear Hills, I have a question about ${product.name} (${formatINR(currentItemPrice)}): https://www.dearhills.in/shop/${product.slug}`)}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="font-semibold text-[#15803D] underline underline-offset-2 hover:text-forest"
                    >
                      Ask on WhatsApp
                    </a>
                  </div>
                </div>
              </div>
            )}

            <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-line/60 pt-3 text-xs text-muted">
              <button
                type="button"
                onClick={handleToggleWishlist}
                className="flex min-h-11 sm:min-h-9 items-center gap-1.5 underline underline-offset-4 transition-colors hover:text-[#C76B46]"
              >
                <span>{isSaved ? '♥' : '♡'}</span> {isSaved ? 'In wishlist' : 'Save to wishlist'}
              </button>

              <div className="flex items-center gap-3">
                <a
                  href={`https://api.whatsapp.com/send?text=${encodeURIComponent(`${product.name} (${formatINR(currentItemPrice)}) from ${product.seller.name} on Dear Hills — https://www.dearhills.in/shop/${product.slug}`)}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex min-h-9 items-center gap-1 font-medium text-[#128C7E] underline underline-offset-4 hover:text-[#0b6b60]"
                >
                  Share on WhatsApp
                </a>
                <button
                  type="button"
                  onClick={async () => {
                    const url = `https://www.dearhills.in/shop/${product.slug}`;
                    try {
                      await navigator.clipboard.writeText(url);
                      toast.push('Product link copied.');
                    } catch {
                      toast.push(url);
                    }
                  }}
                  className="inline-flex min-h-11 sm:min-h-9 items-center underline underline-offset-4 transition-colors hover:text-forest"
                >
                  Copy link
                </button>
              </div>
            </div>
          </div>

          {/* Real listing, maker and payment facts only */}
          <div className="mt-5 grid grid-cols-1 gap-3.5 rounded-sm border border-line bg-surface/70 p-4 text-xs text-ink/80 sm:grid-cols-2 [&>*:last-child:nth-child(odd)]:sm:col-span-2">
            <div className="flex items-start gap-2.5">
              <MountainIcon className="mt-0.5 h-4 w-4 shrink-0 text-terra" />
              <div>
                <p className="font-semibold text-forest">Sold by {product.seller.name}</p>
                <p className="text-[11px] text-muted">{product.seller.region ?? product.region ?? 'Himachal Pradesh'}</p>
              </div>
            </div>
            <div className="flex items-start gap-2.5">
              <TruckIcon className="mt-0.5 h-4 w-4 shrink-0 text-terra" />
              <div>
                <p className="font-semibold text-forest">Dispatch estimate</p>
                <p className="text-[11px] text-muted">{product.shippingEstimate}</p>
              </div>
            </div>
            {product.materials ? (
              <div className="flex items-start gap-2.5">
                <ShieldCheckIcon className="mt-0.5 h-4 w-4 shrink-0 text-terra" />
                <div>
                  <p className="font-semibold text-forest">Maker-declared materials</p>
                  <p className="text-[11px] text-muted">{product.materials}</p>
                </div>
              </div>
            ) : null}
            <div className="flex items-start gap-2.5">
              <CreditCardIcon className="mt-0.5 h-4 w-4 shrink-0 text-terra" />
              <div>
                <p className="font-semibold text-forest">
                  {config?.payments.configured ? 'Secure online payment' : 'Online payment not configured'}
                </p>
                <p className="text-[11px] leading-relaxed text-muted">
                  {config?.payments.configured
                    ? (!config?.cod?.shiprocketOnly || product.fulfilmentMethod === 'SHIPROCKET') && config?.cod?.enabled !== false
                      ? `Cards, UPI & netbanking via Razorpay. Cash on Delivery (COD) available on orders over ${formatINR(config?.cod?.minOrderPaise ?? 40000)} (+${formatINR(config?.cod?.feePaise ?? 1900)} fee).`
                      : product.fulfilmentMethod !== 'SHIPROCKET'
                        ? 'Cards, UPI & netbanking are processed securely by Razorpay. Prepaid online payment required for this selection.'
                        : 'Cards, UPI and netbanking are processed securely by Razorpay. Cash on delivery is not offered.'
                    : 'This deployment cannot collect online payments yet.'}
                </p>
              </div>
            </div>
          </div>

          <div className="mt-6 rounded-sm border border-line bg-surface p-4">
            <div className="flex items-start justify-between gap-4">
              <div className="flex items-start gap-3">
                {product.seller.logoUrl ? (
                  <img
                    src={product.seller.logoUrl}
                    alt={`${product.seller.name} storefront badge`}
                    width={48}
                    height={48}
                    className="h-12 w-12 shrink-0 rounded-sm object-cover"
                  />
                ) : null}
                <div>
                  <p className="text-[10px] uppercase tracking-[0.14em] text-muted">Sold & dispatched by</p>
                  <Link to={`/makers/${product.sellerSlug}`} className="mt-1 block font-serif text-lg font-medium text-forest hover:text-terra">
                    {product.seller.name}
                  </Link>
                  <p className="mt-0.5 text-xs text-muted">{product.seller.region ?? 'Himachal Pradesh'}</p>
                </div>
              </div>
              <Link to={`/makers/${product.sellerSlug}`} className="shrink-0 rounded-sm bg-sand/40 px-2.5 py-1.5 text-xs font-semibold text-forest hover:bg-sand" aria-label="View maker">
                View maker profile ↗
              </Link>
            </div>
            {product.seller.tagline ? <p className="mt-2.5 text-[12.5px] leading-relaxed text-ink/70">{product.seller.tagline}</p> : null}
          </div>
        </div>
      </div>

      {/* Listing details */}
      <section className="mt-16 border-t border-line pt-12">
        <div className="mx-auto max-w-2xl text-center">
          <p className="eyebrow-terra">Listing details</p>
          <h2 className="mt-2 font-serif text-3xl text-forest sm:text-4xl">{product.name}</h2>
          <p className="mt-3 text-sm leading-relaxed text-muted">{product.shortDescription}</p>
        </div>

        <div className="no-scrollbar mt-8 flex justify-start sm:justify-center overflow-x-auto border-b border-line">
          <div className="flex min-w-max gap-1 sm:gap-6 px-1">
            {detailTabs.map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`min-h-11 whitespace-nowrap border-b-2 px-3 py-3 text-xs font-semibold tracking-wide transition-colors sm:text-sm ${
                  activeTab === tab.id
                    ? 'border-terra text-forest'
                    : 'border-transparent text-muted hover:text-forest'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        <div className="mx-auto mt-8 max-w-4xl">
          {activeTab === 'story' && (
            <div className="space-y-6 rounded-sm border border-line bg-surface p-6 text-[14.5px] leading-relaxed text-ink/80 sm:p-8">
              <div className="flex items-center justify-between border-b border-line pb-3">
                <h3 className="font-serif text-2xl text-forest">{product.name}</h3>
                <span className="text-xs font-semibold uppercase tracking-wider text-[#66745A]">
                  {product.categoryName}
                </span>
              </div>
              {(() => {
                const raw = product.description ?? '';
                const markerMatch = raw.match(/\n{2,}(?=(?:⚠\s*Affiliated Product|This product is affiliated))/i);
                const mainDesc = markerMatch ? raw.slice(0, markerMatch.index).trimEnd() : raw;
                const affiliatedNote = markerMatch ? raw.slice((markerMatch.index ?? 0)).trim() : '';
                return (
                  <>
                    <p className="whitespace-pre-line text-sm leading-relaxed text-ink/85">{mainDesc}</p>
                    {affiliatedNote ? (
                      <p className="mt-3 border-t border-line/60 pt-2.5 whitespace-pre-line text-[10px] leading-snug text-muted/75">
                        {affiliatedNote}
                      </p>
                    ) : null}
                  </>
                );
              })()}

              {attributeEntries.length ? (
                <div className="border-t border-line pt-5">
                  <h4 className="mb-3 font-serif text-lg text-forest">Maker-declared attributes</h4>
                  <dl className="grid gap-3 sm:grid-cols-2">
                    {attributeEntries.map(([key, value]) => (
                      <div key={key} className="rounded-sm border border-sand/80 bg-sand/10 px-3 py-2">
                        <dt className="text-[10px] font-semibold uppercase tracking-wider text-muted">{key}</dt>
                        <dd className="mt-0.5 text-xs font-medium text-ink">{value}</dd>
                      </div>
                    ))}
                  </dl>
                </div>
              ) : null}

              <div className="mt-6 overflow-hidden rounded-sm border border-line bg-white">
                <div className="flex items-center justify-between border-b border-line bg-[#FAF7F2] px-4 py-3">
                  <span className="font-serif text-sm font-bold text-forest">Listing specifications</span>
                  <span className={`rounded px-2 py-0.5 text-[10.5px] font-semibold uppercase tracking-wider ${product.originVerified ? 'bg-emerald-100/70 text-emerald-800' : 'bg-sand/40 text-muted'}`}>
                    {product.originVerified ? 'Origin verified' : 'Maker-declared origin'}
                  </span>
                </div>
                <dl className="divide-y divide-line text-xs">
                  {product.varietyGrade ? (
                    <div className="grid grid-cols-1 gap-0.5 sm:grid-cols-3 px-4 py-2.5">
                      <dt className="font-medium text-muted">Variety / grade</dt>
                      <dd className="sm:col-span-2 font-semibold text-ink">{product.varietyGrade}</dd>
                    </div>
                  ) : null}
                  {product.originPlace || product.districtVillage || product.region ? (
                    <div className="grid grid-cols-1 gap-0.5 sm:grid-cols-3 px-4 py-2.5">
                      <dt className="font-medium text-muted">Origin / region</dt>
                      <dd className="sm:col-span-2 text-ink">
                        {[product.districtVillage || product.originPlace, product.region ?? 'Indian Himalayas'].filter(Boolean).join(', ')}
                      </dd>
                    </div>
                  ) : null}
                  {product.craftType ? (
                    <div className="grid grid-cols-1 gap-0.5 sm:grid-cols-3 px-4 py-2.5">
                      <dt className="font-medium text-muted">Craft &amp; technique</dt>
                      <dd className="sm:col-span-2 text-ink">
                        {product.craftSlug ? (
                          <Link to={`/crafts/${product.craftSlug}`} className="font-medium text-terra hover:underline">
                            {product.craftType}
                          </Link>
                        ) : (
                          product.craftType
                        )}
                        {product.technique ? ` · ${product.technique}` : ''}
                      </dd>
                    </div>
                  ) : null}
                  <div className="grid grid-cols-1 gap-0.5 sm:grid-cols-3 px-4 py-2.5">
                    <dt className="font-medium text-muted">GI tag status</dt>
                    <dd className="sm:col-span-2 text-ink">
                      {product.giTagged && product.originVerified
                        ? `Verified GI Tagged${product.giName ? ` — ${product.giName}` : ''}${product.giRegistrationRef ? ` (Ref: ${product.giRegistrationRef})` : ''}`
                        : 'Not GI-verified on this listing'}
                    </dd>
                  </div>
                  {product.careInstructions ? (
                    <div className="grid grid-cols-1 gap-0.5 sm:grid-cols-3 px-4 py-2.5">
                      <dt className="font-medium text-muted">Care instructions</dt>
                      <dd className="sm:col-span-2 text-ink">{product.careInstructions}</dd>
                    </div>
                  ) : null}
                  <div className="grid grid-cols-1 gap-0.5 sm:grid-cols-3 px-4 py-2.5">
                    <dt className="font-medium text-muted">Shipping &amp; returns</dt>
                    <dd className="sm:col-span-2 text-ink">
                      {product.shippingEstimate} {product.returnPolicy}{' '}
                      <Link to="/policies/authenticity" className="text-terra underline underline-offset-2">
                        Authenticity check
                      </Link>
                    </dd>
                  </div>
                  {product.harvestInfo ? (
                    <div className="grid grid-cols-1 gap-0.5 sm:grid-cols-3 px-4 py-2.5">
                      <dt className="font-medium text-muted">Harvest / crafting</dt>
                      <dd className="sm:col-span-2 text-ink">{product.harvestInfo}</dd>
                    </div>
                  ) : null}
                  {product.dispatchConditions ? (
                    <div className="grid grid-cols-1 gap-0.5 sm:grid-cols-3 px-4 py-2.5">
                      <dt className="font-medium text-muted">Dispatch conditions</dt>
                      <dd className="sm:col-span-2 text-ink">{product.dispatchConditions}</dd>
                    </div>
                  ) : null}
                  {product.materials ? (
                    <div className="grid grid-cols-1 gap-0.5 sm:grid-cols-3 px-4 py-2.5">
                      <dt className="font-medium text-muted">Materials / ingredients</dt>
                      <dd className="sm:col-span-2 text-ink">{product.materials}</dd>
                    </div>
                  ) : null}
                  {product.dimensions ? (
                    <div className="grid grid-cols-1 gap-0.5 sm:grid-cols-3 px-4 py-2.5">
                      <dt className="font-medium text-muted">Dimensions / sizing</dt>
                      <dd className="sm:col-span-2 text-ink">{product.dimensions}</dd>
                    </div>
                  ) : null}
                  <div className="grid grid-cols-1 gap-0.5 sm:grid-cols-3 px-4 py-2.5">
                    <dt className="font-medium text-muted">Artisan / producer</dt>
                    <dd className="sm:col-span-2 text-ink">
                      <Link to={`/makers/${product.sellerSlug}`} className="font-medium text-terra hover:underline">
                        {product.sellerName}
                      </Link>
                    </dd>
                  </div>
                  <div className="grid grid-cols-1 gap-0.5 sm:grid-cols-3 px-4 py-2.5">
                    <dt className="font-medium text-muted">Unit / net quantity</dt>
                    <dd className="sm:col-span-2 text-ink">
                      {product.unit}
                      {product.weightG && !(product.weightG === 1 && /\b1\s*g\b/i.test(product.unit))
                        ? ` · Packed weight: ${product.weightG} g`
                        : ''}
                    </dd>
                  </div>
                </dl>
              </div>
            </div>
          )}

          {activeTab === 'ingredients' && (
            <div className="space-y-5 rounded-sm border border-line bg-surface p-6 text-[14.5px] leading-relaxed text-ink/80 sm:p-8">
              <h3 className="font-serif text-2xl text-forest">Ingredients & materials</h3>
              {product.foodInfo ? (
                <div>
                  <h4 className="mb-1 text-sm font-semibold text-forest">Food information</h4>
                  <p className="whitespace-pre-line text-sm leading-relaxed text-ink/80">{product.foodInfo}</p>
                </div>
              ) : null}
              {product.materials ? (
                <div>
                  <h4 className="mb-1 text-sm font-semibold text-forest">Materials / ingredients declared by the maker</h4>
                  <p className="whitespace-pre-line text-sm leading-relaxed text-ink/80">{product.materials}</p>
                </div>
              ) : null}
              {attributeEntries.length ? (
                <div>
                  <h4 className="mb-2 text-sm font-semibold text-forest">Attributes</h4>
                  <dl className="grid gap-3 sm:grid-cols-2">
                    {attributeEntries.map(([key, value]) => (
                      <div key={key} className="rounded-sm border border-sand/80 bg-sand/10 px-3 py-2">
                        <dt className="text-[10px] font-semibold uppercase tracking-wider text-muted">{key}</dt>
                        <dd className="mt-0.5 text-xs font-medium text-ink">{value}</dd>
                      </div>
                    ))}
                  </dl>
                </div>
              ) : null}
            </div>
          )}

          {activeTab === 'maker' && (
            <div className="space-y-4 rounded-sm border border-line bg-surface p-6 text-[14.5px] leading-relaxed text-ink/80 sm:p-8">
              <div className="flex items-center justify-between border-b border-line pb-3">
                <h3 className="font-serif text-2xl text-forest">{product.seller.name}</h3>
                <Link to={`/makers/${product.sellerSlug}`} className="text-xs font-semibold text-terra hover:underline">
                  View maker profile ↗
                </Link>
              </div>
              {product.seller.tagline ? <p className="font-medium text-forest">{product.seller.tagline}</p> : null}
              {product.seller.story ? (
                <p className="whitespace-pre-line text-sm leading-relaxed text-ink/80">{product.seller.story}</p>
              ) : (
                <p className="text-sm text-muted">This maker has not published a store story yet.</p>
              )}
            </div>
          )}

          {activeTab === 'care' && (
            <div className="space-y-4 rounded-sm border border-line bg-surface p-6 text-[14.5px] leading-relaxed text-ink/80 sm:p-8">
              <h3 className="font-serif text-2xl text-forest">Care & storage</h3>
              <p className="whitespace-pre-line text-sm leading-relaxed text-ink/80">{product.careInstructions}</p>
            </div>
          )}

          {activeTab === 'shipping' && (
            <div className="grid gap-5 rounded-sm border border-line bg-surface p-6 text-[14.5px] leading-relaxed text-ink/80 sm:grid-cols-2 sm:p-8">
              <div>
                <h3 className="mb-2 font-serif text-2xl text-forest">Dispatch</h3>
                <p className="text-sm leading-relaxed text-ink/80">{product.shippingEstimate}</p>
                {product.dispatchConditions ? (
                  <p className="mt-2 text-xs text-muted">{product.dispatchConditions}</p>
                ) : null}
              </div>
              <div>
                <h3 className="mb-2 font-serif text-2xl text-forest">Returns</h3>
                <p className="text-sm leading-relaxed text-ink/80">{product.returnPolicy}</p>
                <p className="mt-3 text-xs text-muted">
                  Read the full <Link to="/policies/shipping" className="underline underline-offset-2">shipping policy</Link> and{' '}
                  <Link to="/policies/returns" className="underline underline-offset-2">returns policy</Link>.
                </p>
              </div>
            </div>
          )}
        </div>
      </section>

      {/* Reviews: rendered only from published, order-linked reviews */}
      <section className="mt-16 border-t border-line pt-12">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div>
            <p className="eyebrow-terra">Customer reviews</p>
            <h2 className="mt-2 font-serif text-3xl text-forest">What buyers said</h2>
            {hasReviews ? (
              <div className="mt-2 flex flex-wrap items-center gap-2">
                <Stars rating={product.reviewSummary.average ?? 0} className="text-xs tracking-wider text-terra" />
                <span className="text-sm font-semibold text-forest">{product.reviewSummary.average} out of 5</span>
                <span className="text-xs text-muted">· {product.reviewSummary.count} verified review{product.reviewSummary.count === 1 ? '' : 's'}</span>
              </div>
            ) : (
              <p className="mt-2 text-sm text-muted">
                No published reviews yet. Reviews can only be written after a delivered, paid order.
              </p>
            )}
          </div>
          <Link to={user ? '/account/orders' : '/login'} className="text-xs font-semibold text-terra hover:underline">
            {user ? 'Review a delivered order →' : 'Sign in to review a purchase →'}
          </Link>
        </div>

        {hasReviews ? (
          <>
            <div className="mt-8 grid gap-6 sm:grid-cols-[240px_1fr]">
              <div className="rounded-sm border border-line bg-surface p-5">
                <p className="font-serif text-4xl text-forest">{product.reviewSummary.average}</p>
                <Stars rating={product.reviewSummary.average ?? 0} className="mt-1 block text-sm text-terra" />
                <p className="mt-1 text-xs text-muted">{product.reviewSummary.count} verified review{product.reviewSummary.count === 1 ? '' : 's'}</p>
                <div className="mt-4 space-y-1.5">
                  {[5, 4, 3, 2, 1].map((rating) => {
                    const count = product.reviewSummary.distribution[String(rating)] ?? 0;
                    const width = product.reviewSummary.count ? Math.round((count / product.reviewSummary.count) * 100) : 0;
                    return (
                      <div key={rating} className="flex items-center gap-2 text-[11px] text-muted">
                        <span className="w-3 text-right tabular-nums">{rating}</span>
                        <span className="text-terra">★</span>
                        <span className="h-1.5 flex-1 overflow-hidden rounded-full bg-sand/60">
                          <span className="block h-full bg-terra/70" style={{ width: `${width}%` }} />
                        </span>
                        <span className="w-6 text-right tabular-nums">{count}</span>
                      </div>
                    );
                  })}
                </div>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                {product.reviews.slice(0, 6).map((review) => (
                  <article key={review.id} className="flex h-full flex-col rounded-sm border border-line bg-surface p-5 shadow-xs">
                    <Stars rating={review.rating} className="text-xs tracking-wider text-terra" />
                    {review.title ? <h3 className="mt-2 font-serif text-lg text-forest">{review.title}</h3> : null}
                    <p className="mt-2 flex-1 text-xs leading-relaxed text-ink/75">{review.body}</p>
                    <p className="mt-4 border-t border-line/60 pt-3 text-[11px] text-muted">
                      {review.authorName} · {new Date(review.createdAt).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}
                      {review.verifiedPurchase ? <span className="ml-2 font-medium text-emerald-700">Verified purchase</span> : null}
                    </p>
                  </article>
                ))}
              </div>
            </div>
            {product.reviews.length > 6 ? (
              <p className="mt-4 text-xs text-muted">Showing the 6 most recent of {product.reviews.length} published reviews.</p>
            ) : null}
          </>
        ) : null}
      </section>

      {/* Helpful Buying, Styling & Care Guides */}
      {(() => {
        const matchingGuides = BLOG_POSTS.filter(
          (post) =>
            post.relatedProductSlugs.includes(product.slug) ||
            post.relatedCategorySlugs.includes(product.categorySlug),
        )
          .sort((a, b) => {
            const aExact = a.relatedProductSlugs.includes(product.slug) ? 1 : 0;
            const bExact = b.relatedProductSlugs.includes(product.slug) ? 1 : 0;
            if (bExact !== aExact) return bExact - aExact;
            return b.publishedAt.localeCompare(a.publishedAt);
          })
          .slice(0, 3);
        if (!matchingGuides.length) return null;
        return (
          <section className="mt-14 border-t border-line pt-10">
            <div className="mb-5 flex items-center justify-between">
              <div>
                <p className="eyebrow-terra">Mountain Journal</p>
                <h2 className="mt-1 font-serif text-2xl text-forest">Buying, Styling &amp; Care Guides</h2>
              </div>
              <Link to={`/categories/${product.categorySlug}`} className="text-xs font-semibold text-terra hover:underline">
                Browse {product.categoryName} →
              </Link>
            </div>
            <div className="grid gap-4 md:grid-cols-3">
              {matchingGuides.map((post) => (
                <Link
                  key={post.id}
                  to={`/blog/${post.slug}`}
                  className="group rounded-sm border border-line bg-surface p-4 transition-colors hover:border-forest/40"
                >
                  <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-terra">{post.category}</p>
                  <h3 className="mt-1.5 font-serif text-lg leading-snug text-forest group-hover:text-terra">
                    {post.title}
                  </h3>
                  <p className="mt-2 line-clamp-2 text-xs leading-relaxed text-muted">{post.summary}</p>
                </Link>
              ))}
            </div>
          </section>
        );
      })()}

      {/* Related items */}
      {product.related.length ? (
        <section className="mt-16 border-t border-line pt-12">
          <div className="mb-6 flex items-center justify-between">
            <h2 className="font-serif text-2xl text-forest">From the same mountain shelves</h2>
            <Link to={`/categories/${product.categorySlug}`} className="text-xs font-semibold text-terra hover:underline">
              Explore {product.categoryName} →
            </Link>
          </div>
          <ProductGrid products={product.related} />
        </section>
      ) : null}

      {/* Sticky Flipkart-style buy bar: always visible on mobile (< sm) when in stock, scroll-revealed on desktop */}
      {!soldOut && (
        <div
          className={`fixed bottom-0 left-0 right-0 z-40 border-t border-slate-200 sm:border-[#E4DACE] bg-white/98 px-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] pt-2.5 shadow-[0_-6px_24px_rgba(15,23,42,0.12)] backdrop-blur-md transition-all duration-300 sm:px-4 ${
            showStickyBar ? 'block' : 'block sm:hidden'
          }`}
        >
          <div className="mx-auto flex max-w-7xl items-center justify-between gap-2.5 sm:gap-3">
            <div className="flex min-w-0 items-center gap-2.5">
              {image && (
                <img
                  src={withProductImageRevision(image.url)}
                  alt={image.alt?.trim() || `${product.name} thumbnail`}
                  width={40}
                  height={40}
                  className="hidden min-[380px]:block h-10 w-10 rounded-lg border border-slate-200 object-cover shrink-0"
                />
              )}
              <div className="min-w-0">
                <p className="line-clamp-1 text-xs font-semibold text-slate-900 sm:text-forest">{product.name}</p>
                <p className="text-sm font-extrabold text-slate-950 sm:text-[11px] sm:font-normal sm:text-muted tabular-nums">
                  {formatINR(calculatedTotal)}
                  <span className="hidden sm:inline"> · {product.unit}{product.weightG ? ` · ${product.weightG} g` : ''}</span>
                </p>
              </div>
            </div>

            <div className="flex shrink-0 items-center gap-2">
              <div className="hidden h-10 items-center rounded-sm border border-sand bg-surface sm:flex">
                <button
                  type="button"
                  onClick={() => setQuantity((value) => Math.max(1, value - 1))}
                  className="h-full min-w-10 px-2 text-sm text-muted hover:text-ink disabled:opacity-40"
                  disabled={quantity <= 1}
                  aria-label="Decrease quantity"
                >
                  −
                </button>
                <span className="w-7 text-center text-xs font-semibold tabular-nums">{quantity}</span>
                <button
                  type="button"
                  onClick={() => setQuantity((value) => Math.min(maxQuantity, value + 1))}
                  className="h-full min-w-10 px-2 text-sm text-muted hover:text-ink disabled:opacity-40"
                  disabled={quantity >= maxQuantity}
                  aria-label="Increase quantity"
                >
                  +
                </button>
              </div>

              <Button
                size="sm"
                loading={addToCart.isPending}
                onClick={() => addToCart.mutate()}
                className="flex h-11 items-center gap-1.5 rounded-xl sm:rounded-sm !border-[#F59E0B] !bg-gradient-to-r !from-[#FF9F00] !to-[#F59E0B] sm:!bg-none sm:!border-forest sm:!bg-forest font-bold sm:font-medium !text-slate-950 sm:!text-paper px-3.5 sm:px-4"
              >
                <ShoppingBagIcon className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">Add to Bag</span>
                <span className="sm:hidden">Add</span>
              </Button>

              <button
                type="button"
                disabled={buyNow.isPending}
                onClick={() => buyNow.mutate()}
                className="flex h-11 items-center gap-1.5 rounded-xl sm:rounded-sm bg-gradient-to-r from-[#FB641B] to-[#E05A3B] sm:bg-none sm:bg-terra px-4 text-xs font-bold text-white shadow-sm transition-colors hover:brightness-95 disabled:opacity-60"
              >
                {buyNow.isPending ? (
                  <Spinner className="h-3 w-3" />
                ) : (
                  <>
                    <FlashIcon className="h-3.5 w-3.5" />
                    <span className="hidden sm:inline">Buy Now ({formatINR(calculatedTotal)})</span>
                    <span className="sm:hidden">Buy Now</span>
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      )}

      {image ? (
        <Modal
          open={lightboxOpen}
          onClose={() => setLightboxOpen(false)}
          title={`${product.name} (${selectedImage + 1}/${product.images.length})`}
          wide
        >
          <div className="space-y-4">
            <div className="relative flex max-h-[68vh] items-center justify-center overflow-hidden rounded-lg border border-line bg-[#FAF7F2]">
              <img
                src={withProductImageRevision(image.url)}
                alt={image.alt}
                className="max-h-[66vh] w-auto max-w-full object-contain"
              />
              {product.images.length > 1 ? (
                <>
                  <button
                    type="button"
                    onClick={() =>
                      setSelectedImage((index) => (index - 1 + product.images.length) % product.images.length)
                    }
                    aria-label="Previous image"
                    className="absolute left-3 top-1/2 flex h-11 w-11 -translate-y-1/2 items-center justify-center rounded-full border border-line bg-white/90 text-forest shadow-md hover:bg-white"
                  >
                    ‹
                  </button>
                  <button
                    type="button"
                    onClick={() => setSelectedImage((index) => (index + 1) % product.images.length)}
                    aria-label="Next image"
                    className="absolute right-3 top-1/2 flex h-11 w-11 -translate-y-1/2 items-center justify-center rounded-full border border-line bg-white/90 text-forest shadow-md hover:bg-white"
                  >
                    ›
                  </button>
                </>
              ) : null}
            </div>
            {product.images.length > 1 ? (
              <div className="no-scrollbar flex gap-2 overflow-x-auto pb-1">
                {product.images.map((item, index) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setSelectedImage(index)}
                    aria-label={`Select photograph ${index + 1}`}
                    aria-pressed={index === selectedImage}
                    className={`h-14 w-14 shrink-0 overflow-hidden rounded border ${
                      index === selectedImage ? 'border-forest ring-2 ring-forest/70' : 'border-line opacity-70 hover:opacity-100'
                    }`}
                  >
                    <img
                      src={withProductImageRevision(item.url)}
                      alt={item.alt?.trim() || `${product.name} — fullscreen thumbnail ${index + 1}`}
                      width={56}
                      height={56}
                      className="h-full w-full object-cover"
                    />
                  </button>
                ))}
              </div>
            ) : null}
          </div>
        </Modal>
      ) : null}
    </div>
  );
}
