import { Image } from 'expo-image';
import { router, useLocalSearchParams } from 'expo-router';
import { SymbolView } from 'expo-symbols';
import { useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Pressable,
  ScrollView,
  Share,
  StyleSheet,
  Text,
  TextInput,
  useWindowDimensions,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { BrandHeader } from '@/components/BrandHeader';
import { BrandAssets } from '@/utils/brandAssets';
import { ProductCard } from '@/components/ProductCard';
import { ErrorState, LoadingState } from '@/components/ScreenStates';
import {
  useAddToCart,
  useAuthSession,
  useCart,
  useProductDetail,
  useToggleWishlist,
  useWishlist,
} from '@/hooks/useDearHills';
import { FontFamily, Palette, Radius, Shadow, Spacing } from '@/theme';
import { formatINR, resolveMediaUrl } from '@/utils/api';

function estimatePincodeEta(pin: string, baseEstimate: string | null | undefined): string {
  const prefix = Number(pin.slice(0, 2));
  const zone =
    prefix === 17
      ? 'Himachal Express · Delivery in 2–4 days'
      : prefix >= 11 && prefix <= 26
        ? 'North India Priority · Delivery in 3–5 days'
        : prefix >= 70 && prefix <= 79
          ? 'Himalayan / East Route · Delivery in 4–6 days'
          : 'Insured Pan-India Courier · Delivery in 5–7 days';
  return `${zone}${baseEstimate ? ` (${baseEstimate})` : ''}`;
}

export function ProductDetailScreen() {
  const { slug } = useLocalSearchParams<{ slug: string }>();
  const { width } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const detailQuery = useProductDetail(slug);
  const cartQuery = useCart();
  const sessionQuery = useAuthSession();
  const signedIn = Boolean(sessionQuery.data?.user);
  const wishlistQuery = useWishlist(signedIn);
  const toggleWishlist = useToggleWishlist();
  const addToCart = useAddToCart();

  const [quantity, setQuantity] = useState(1);
  const [slideIndex, setSlideIndex] = useState(0);
  const [pincodeInput, setPincodeInput] = useState('');
  const [checkedPin, setCheckedPin] = useState('');
  const [pinError, setPinError] = useState<string | null>(null);

  const product = detailQuery.data?.product;
  const maxQty = product ? Math.max(1, Math.min(20, product.stock)) : 1;
  const isSaved =
    product ? wishlistQuery.data?.some((item) => item.productId === product.id) ?? false : false;

  const freeThreshold = cartQuery.data?.cart?.freeShippingThresholdPaise ?? 69900;

  const handleAdd = async (goToBag: boolean) => {
    if (!product || product.stock <= 0) return;
    await addToCart.mutateAsync({ productId: product.id, quantity });
    if (goToBag) {
      router.push('/(tabs)/bag');
    }
  };

  const handleShare = async () => {
    if (!product) return;
    try {
      await Share.share({
        message: `${product.name} (${formatINR(product.pricePaise)}) on Dear Hills — https://www.dearhills.in/shop/${product.slug}`,
      });
    } catch {
      /* User dismissed native share sheet */
    }
  };

  const handleWishlist = () => {
    if (!product) return;
    if (!signedIn) {
      Alert.alert(
        'Save to Wishlist',
        'Sign in on your Account tab to save favourite items.',
        [
          { text: 'Cancel', style: 'cancel' },
          { text: 'Sign in', onPress: () => router.push('/(tabs)/account') },
        ],
      );
      return;
    }
    toggleWishlist.mutate({ productId: product.id, saved: isSaved });
  };

  const handleCheckPin = () => {
    const clean = pincodeInput.replace(/\D/g, '').slice(0, 6);
    if (!/^\d{6}$/.test(clean)) {
      setPinError('Enter a valid 6-digit Indian PIN code.');
      return;
    }
    setPinError(null);
    setCheckedPin(clean);
  };

  const gallery = product
    ? product.images.length > 0
      ? product.images
      : [{ id: 'default', url: product.imageUrl || '', alt: product.name, credit: null }]
    : [];

  const strikePrice = product
    ? product.originalPricePaise && product.originalPricePaise > product.pricePaise
      ? product.originalPricePaise
      : product.compareAtPricePaise && product.compareAtPricePaise > product.pricePaise
        ? product.compareAtPricePaise
        : null
    : null;
  const discountPct =
    product && strikePrice
      ? Math.round(((strikePrice - product.pricePaise) / strikePrice) * 100)
      : product?.discountPercent ?? 0;

  const totalPaise = (product?.pricePaise ?? 0) * quantity;
  const remainingForFree = Math.max(0, freeThreshold - totalPaise);
  const shippingPct = freeThreshold > 0 ? Math.min(100, Math.round((totalPaise / freeThreshold) * 100)) : 100;

  return (
    <View style={styles.screen}>
      <BrandHeader showSearchBar={false} showBack title={product?.category?.name || 'Product'} />

      {detailQuery.isLoading && !product ? (
        <LoadingState label="Opening craft details…" />
      ) : detailQuery.isError || !product ? (
        <ErrorState
          message={detailQuery.error instanceof Error ? detailQuery.error.message : undefined}
          onRetry={() => void detailQuery.refetch()}
        />
      ) : (
        <>
          <ScrollView
            showsVerticalScrollIndicator={false}
            contentContainerStyle={{ paddingBottom: Math.max(insets.bottom, Spacing.lg) + 90 }}
          >
            <View style={styles.galleryContainer}>
              <ScrollView
                horizontal
                pagingEnabled
                showsHorizontalScrollIndicator={false}
                onMomentumScrollEnd={(e) => {
                  const idx = Math.round(e.nativeEvent.contentOffset.x / Math.max(width, 1));
                  setSlideIndex(idx);
                }}
                style={{ width }}
              >
                {gallery.map((img) => {
                  const uri = resolveMediaUrl(img.url);
                  return (
                    <View key={img.id} style={[styles.gallerySlide, { width }]}>
                      <Image
                        source={uri ? { uri } : BrandAssets.catFoods}
                        style={styles.galleryImage}
                        contentFit="cover"
                      />
                    </View>
                  );
                })}
              </ScrollView>

              <View style={styles.galleryFloatingActions}>
                <Pressable
                  onPress={handleWishlist}
                  accessibilityLabel={isSaved ? 'Remove from wishlist' : 'Save to wishlist'}
                  style={[styles.circleBtn, isSaved && styles.circleBtnActive]}
                >
                  <SymbolView
                    name={{ ios: isSaved ? 'heart.fill' : 'heart', android: isSaved ? 'favorite' : 'favorite_border', web: 'favorite' }}
                    size={19}
                    tintColor={isSaved ? Palette.white : Palette.forest}
                  />
                </Pressable>
                <Pressable
                  onPress={() => void handleShare()}
                  accessibilityLabel="Share product"
                  style={styles.circleBtn}
                >
                  <SymbolView
                    name={{ ios: 'square.and.arrow.up', android: 'share', web: 'share' }}
                    size={18}
                    tintColor={Palette.forest}
                  />
                </Pressable>
              </View>

              {gallery.length > 1 ? (
                <View style={styles.counterBadge}>
                  <Text style={styles.counterText}>
                    {slideIndex + 1} / {gallery.length}
                  </Text>
                </View>
              ) : null}
            </View>

            <View style={styles.body}>
              <View style={styles.metaTop}>
                <Text style={styles.categoryLabel}>{product.category.name}</Text>
                <View style={styles.badgeGroup}>
                  {product.giTagged ? (
                    <View style={[styles.verifiedPill, { backgroundColor: Palette.successBright }]}>
                      <Text style={[styles.verifiedText, { color: Palette.white }]}>✓ GI Tagged</Text>
                    </View>
                  ) : null}
                  {product.originVerified ? (
                    <View style={styles.verifiedPill}>
                      <Text style={styles.verifiedText}>✓ Origin Verified</Text>
                    </View>
                  ) : null}
                </View>
              </View>

              <Text style={styles.title}>{product.name}</Text>

              {product.reviewSummary.count > 0 && product.reviewSummary.average ? (
                <View style={styles.topRatingRow}>
                  <Text style={styles.ratingBadgeGreen}>
                    {product.reviewSummary.average.toFixed(1)} ★
                  </Text>
                  <Text style={styles.ratingMetaText}>
                    {product.reviewSummary.count} verified purchase{product.reviewSummary.count === 1 ? '' : 's'}
                  </Text>
                </View>
              ) : null}

              <View style={styles.priceBox}>
                <View style={styles.priceRow}>
                  <Text style={styles.price}>{formatINR(product.pricePaise)}</Text>
                  {strikePrice ? <Text style={styles.strike}>{formatINR(strikePrice)}</Text> : null}
                  {discountPct > 0 ? (
                    <View style={styles.discountChip}>
                      <Text style={styles.discountChipText}>{discountPct}% OFF</Text>
                    </View>
                  ) : null}
                </View>
                <Text style={styles.unit}>
                  Per {product.unit} · Inclusive of GST
                </Text>

                <Text style={[styles.stockText, product.stock <= 0 && { color: Palette.danger }]}>
                  {product.stock > 0
                    ? product.stock <= 3
                      ? `Only ${product.stock} left · ${product.shippingEstimate}`
                      : `In Stock (${product.stock}) · ${product.shippingEstimate}`
                    : 'Currently Out of Stock'}
                </Text>

                <View style={styles.shipBarWrap}>
                  <Text style={styles.shipBarText}>
                    {remainingForFree === 0
                      ? '🎉 Free insured shipping unlocked on this selection!'
                      : `Add ${formatINR(remainingForFree)} more to unlock Free Shipping`}
                  </Text>
                  <View style={styles.shipTrack}>
                    <View style={[styles.shipFill, { width: `${shippingPct}%` }]} />
                  </View>
                </View>
              </View>

              <View style={styles.pinCard}>
                <Text style={styles.pinHeading}>DELIVERY TO PIN CODE</Text>
                <View style={styles.pinRow}>
                  <TextInput
                    value={pincodeInput}
                    onChangeText={(txt) => {
                      setPincodeInput(txt.replace(/\D/g, '').slice(0, 6));
                      if (pinError) setPinError(null);
                    }}
                    placeholder="Enter 6-digit PIN (e.g. 175125)"
                    placeholderTextColor={Palette.muted}
                    keyboardType="numeric"
                    maxLength={6}
                    style={styles.pinInput}
                  />
                  <Pressable onPress={handleCheckPin} style={styles.pinBtn}>
                    <Text style={styles.pinBtnText}>Check</Text>
                  </Pressable>
                </View>
                {pinError ? (
                  <Text style={styles.pinError}>{pinError}</Text>
                ) : checkedPin ? (
                  <Text style={styles.pinSuccess}>
                    🚚 {estimatePincodeEta(checkedPin, product.shippingEstimate)} ·{' '}
                    {remainingForFree === 0 ? 'Free Delivery' : '₹29 standard shipping'}
                  </Text>
                ) : (
                  <Text style={styles.pinHint}>
                    Dispatched from {product.originPlace || product.seller.region || 'the Himalayas'} across India.
                  </Text>
                )}
              </View>

              <Pressable
                onPress={() =>
                  router.push({
                    pathname: '/makers/[slug]',
                    params: { slug: product.seller.slug },
                  })
                }
                style={styles.sellerCard}
              >
                <View style={styles.sellerMeta}>
                  <Text style={styles.sellerEyebrow}>CRAFTED BY VERIFIED SELLER</Text>
                  <Text style={styles.sellerName}>{product.seller.name}</Text>
                  <Text style={styles.sellerRegion}>
                    {product.originPlace || product.seller.region || 'Indian Himalayas'}
                  </Text>
                </View>
                <View style={styles.visitPill}>
                  <Text style={styles.sellerLink}>Visit Store →</Text>
                </View>
              </Pressable>

              <View style={styles.cardBlock}>
                <Text style={styles.sectionHeading}>About this product</Text>
                <Text style={styles.description}>{product.description}</Text>
              </View>

              <View style={styles.cardBlock}>
                <Text style={styles.sectionHeading}>Specifications &amp; Provenance</Text>
                {product.materials ? (
                  <Text style={styles.specLine}>• Materials: {product.materials}</Text>
                ) : null}
                {product.foodInfo ? (
                  <Text style={styles.specLine}>• Ingredients &amp; notes: {product.foodInfo}</Text>
                ) : null}
                {product.careInstructions ? (
                  <Text style={styles.specLine}>• Care instructions: {product.careInstructions}</Text>
                ) : null}
                {product.dimensions ? (
                  <Text style={styles.specLine}>• Dimensions: {product.dimensions}</Text>
                ) : null}
                {product.harvestInfo ? (
                  <Text style={styles.specLine}>• Harvest / Craft batch: {product.harvestInfo}</Text>
                ) : null}
                <Text style={styles.specLine}>• Returns: {product.returnPolicy}</Text>
              </View>

              {product.reviews.length > 0 ? (
                <View style={styles.cardBlock}>
                  <Text style={styles.sectionHeading}>Verified Buyer Reviews</Text>
                  {product.reviewSummary.average ? (
                    <View style={styles.reviewSummaryBox}>
                      <Text style={styles.bigRating}>{product.reviewSummary.average.toFixed(1)} ★</Text>
                      <Text style={styles.ratingMetaText}>
                        Based on {product.reviewSummary.count} delivered order
                        {product.reviewSummary.count === 1 ? '' : 's'}
                      </Text>
                    </View>
                  ) : null}
                  {product.reviews.slice(0, 4).map((rev) => (
                    <View key={rev.id} style={styles.reviewItem}>
                      <View style={styles.reviewTop}>
                        <Text style={styles.reviewStars}>
                          {'★'.repeat(rev.rating)}
                          {'☆'.repeat(Math.max(0, 5 - rev.rating))}
                        </Text>
                        {rev.verifiedPurchase ? (
                          <Text style={styles.verifiedBuyerText}>✓ Verified Purchase</Text>
                        ) : null}
                      </View>
                      {rev.title ? <Text style={styles.reviewTitle}>{rev.title}</Text> : null}
                      <Text style={styles.reviewBody}>{rev.body}</Text>
                      <Text style={styles.reviewAuthor}>{rev.authorName}</Text>
                    </View>
                  ))}
                </View>
              ) : null}

              {product.related.length > 0 ? (
                <View style={styles.relatedSection}>
                  <Text style={styles.sectionHeading}>Similar Products</Text>
                  <ScrollView
                    horizontal
                    showsHorizontalScrollIndicator={false}
                    contentContainerStyle={styles.relatedScroll}
                  >
                    {product.related.slice(0, 6).map((item) => (
                      <ProductCard key={item.id} product={item} width={166} />
                    ))}
                  </ScrollView>
                </View>
              ) : null}
            </View>
          </ScrollView>

          <View
            style={[
              styles.bottomBar,
              { paddingBottom: Math.max(insets.bottom, Spacing.md) },
            ]}
          >
            <View style={styles.qtyBox}>
              <Pressable
                onPress={() => setQuantity((q) => Math.max(1, q - 1))}
                style={styles.qtyBtn}
              >
                <Text style={styles.qtyGlyph}>−</Text>
              </Pressable>
              <Text style={styles.qtyVal}>{quantity}</Text>
              <Pressable
                onPress={() => setQuantity((q) => Math.min(maxQty, q + 1))}
                style={styles.qtyBtn}
              >
                <Text style={styles.qtyGlyph}>+</Text>
              </Pressable>
            </View>

            <Pressable
              disabled={product.stock <= 0 || addToCart.isPending}
              onPress={() => void handleAdd(false)}
              style={[styles.addBtn, product.stock <= 0 && styles.disabledBtn]}
            >
              {addToCart.isPending ? (
                <ActivityIndicator size="small" color={Palette.forest} />
              ) : (
                <Text style={styles.addBtnText}>Add to Cart</Text>
              )}
            </Pressable>

            <Pressable
              disabled={product.stock <= 0 || addToCart.isPending}
              onPress={() => void handleAdd(true)}
              style={[styles.buyBtn, product.stock <= 0 && styles.disabledBtn]}
            >
              <Text style={styles.buyBtnText}>Buy Now</Text>
            </Pressable>
          </View>
        </>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: Palette.paper,
  },
  galleryContainer: {
    position: 'relative',
    backgroundColor: Palette.white,
  },
  gallerySlide: {
    height: 340,
    backgroundColor: Palette.paperWarm,
  },
  galleryImage: {
    width: '100%',
    height: '100%',
  },
  galleryFloatingActions: {
    position: 'absolute',
    top: Spacing.md,
    right: Spacing.md,
    gap: Spacing.sm,
  },
  circleBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: 'rgba(255,255,255,0.95)',
    borderWidth: 1,
    borderColor: Palette.sand,
    alignItems: 'center',
    justifyContent: 'center',
    ...Shadow.card,
  },
  circleBtnActive: {
    backgroundColor: Palette.rose,
    borderColor: Palette.rose,
  },
  counterBadge: {
    position: 'absolute',
    bottom: Spacing.md,
    right: Spacing.md,
    backgroundColor: 'rgba(15, 23, 42, 0.72)',
    borderRadius: Radius.pill,
    paddingHorizontal: Spacing.sm + 2,
    paddingVertical: 3,
  },
  counterText: {
    fontFamily: FontFamily.sansBold,
    fontSize: 11,
    color: Palette.white,
  },
  body: {
    padding: Spacing.md,
    gap: Spacing.md,
  },
  metaTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    flexWrap: 'wrap',
    gap: 6,
  },
  categoryLabel: {
    fontFamily: FontFamily.sansBold,
    fontSize: 11,
    letterSpacing: 1.2,
    textTransform: 'uppercase',
    color: Palette.forestTeal,
  },
  badgeGroup: {
    flexDirection: 'row',
    gap: 6,
  },
  verifiedPill: {
    backgroundColor: Palette.successSoft,
    paddingHorizontal: Spacing.sm,
    paddingVertical: 3,
    borderRadius: Radius.pill,
  },
  verifiedText: {
    fontFamily: FontFamily.sansBold,
    fontSize: 10.5,
    color: Palette.success,
  },
  title: {
    fontFamily: FontFamily.serifSemi,
    fontSize: 27,
    lineHeight: 32,
    color: Palette.forest,
  },
  topRatingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
  },
  ratingBadgeGreen: {
    backgroundColor: Palette.successBright,
    color: Palette.white,
    fontFamily: FontFamily.sansBold,
    fontSize: 12,
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 6,
    overflow: 'hidden',
  },
  ratingMetaText: {
    fontFamily: FontFamily.sansMedium,
    fontSize: 12,
    color: Palette.muted,
  },
  priceBox: {
    backgroundColor: Palette.white,
    borderRadius: Radius.md,
    borderWidth: 1,
    borderColor: '#BBF7D0',
    padding: Spacing.md,
    gap: 6,
    ...Shadow.card,
  },
  priceRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
    flexWrap: 'wrap',
  },
  price: {
    fontFamily: FontFamily.sansBold,
    fontSize: 24,
    color: Palette.forest,
  },
  strike: {
    fontFamily: FontFamily.sans,
    fontSize: 15,
    color: Palette.muted,
    textDecorationLine: 'line-through',
  },
  discountChip: {
    backgroundColor: Palette.rose,
    borderRadius: 6,
    paddingHorizontal: 7,
    paddingVertical: 2,
  },
  discountChipText: {
    fontFamily: FontFamily.sansBold,
    fontSize: 11,
    color: Palette.white,
  },
  unit: {
    fontFamily: FontFamily.sans,
    fontSize: 12,
    color: Palette.muted,
  },
  stockText: {
    fontFamily: FontFamily.sansBold,
    fontSize: 12.5,
    color: Palette.success,
  },
  shipBarWrap: {
    marginTop: 4,
    backgroundColor: Palette.successSoft,
    borderRadius: Radius.sm,
    padding: Spacing.sm + 2,
    gap: 6,
  },
  shipBarText: {
    fontFamily: FontFamily.sansSemi,
    fontSize: 11.5,
    color: Palette.success,
  },
  shipTrack: {
    height: 6,
    borderRadius: 3,
    backgroundColor: '#BBF7D0',
    overflow: 'hidden',
  },
  shipFill: {
    height: '100%',
    backgroundColor: Palette.successBright,
  },
  pinCard: {
    backgroundColor: Palette.white,
    borderRadius: Radius.md,
    borderWidth: 1,
    borderColor: Palette.sand,
    padding: Spacing.md,
    gap: 8,
  },
  pinHeading: {
    fontFamily: FontFamily.sansBold,
    fontSize: 10.5,
    letterSpacing: 1,
    color: Palette.muted,
  },
  pinRow: {
    flexDirection: 'row',
    gap: Spacing.sm,
  },
  pinInput: {
    flex: 1,
    height: 42,
    borderRadius: Radius.sm,
    borderWidth: 1,
    borderColor: Palette.sandBorder,
    backgroundColor: Palette.surfaceMuted,
    paddingHorizontal: Spacing.md,
    fontFamily: FontFamily.sansMedium,
    fontSize: 13.5,
    color: Palette.forest,
  },
  pinBtn: {
    height: 42,
    paddingHorizontal: Spacing.lg,
    borderRadius: Radius.sm,
    backgroundColor: Palette.forestTeal,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pinBtnText: {
    fontFamily: FontFamily.sansBold,
    fontSize: 12.5,
    color: Palette.white,
  },
  pinError: {
    fontFamily: FontFamily.sansSemi,
    fontSize: 11.5,
    color: Palette.danger,
  },
  pinSuccess: {
    fontFamily: FontFamily.sansSemi,
    fontSize: 12,
    color: Palette.success,
  },
  pinHint: {
    fontFamily: FontFamily.sans,
    fontSize: 11.5,
    color: Palette.muted,
  },
  sellerCard: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: Palette.white,
    borderRadius: Radius.md,
    borderWidth: 1,
    borderColor: Palette.sand,
    padding: Spacing.md,
    ...Shadow.card,
  },
  sellerMeta: {
    flex: 1,
    gap: 2,
  },
  sellerEyebrow: {
    fontFamily: FontFamily.sansBold,
    fontSize: 9.5,
    letterSpacing: 1.2,
    color: Palette.terra,
  },
  sellerName: {
    fontFamily: FontFamily.serifSemi,
    fontSize: 19,
    color: Palette.forest,
  },
  sellerRegion: {
    fontFamily: FontFamily.sans,
    fontSize: 12,
    color: Palette.muted,
  },
  visitPill: {
    backgroundColor: Palette.indigoSoft,
    paddingHorizontal: Spacing.md,
    paddingVertical: 7,
    borderRadius: Radius.pill,
  },
  sellerLink: {
    fontFamily: FontFamily.sansBold,
    fontSize: 12,
    color: Palette.indigo,
  },
  cardBlock: {
    backgroundColor: Palette.white,
    borderRadius: Radius.md,
    borderWidth: 1,
    borderColor: Palette.sand,
    padding: Spacing.md,
    gap: 8,
  },
  sectionHeading: {
    fontFamily: FontFamily.serifBold,
    fontSize: 20,
    color: Palette.forest,
  },
  description: {
    fontFamily: FontFamily.sans,
    fontSize: 13.5,
    lineHeight: 21,
    color: Palette.forest,
  },
  specLine: {
    fontFamily: FontFamily.sans,
    fontSize: 12.5,
    lineHeight: 19,
    color: Palette.muted,
  },
  reviewSummaryBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.md,
    paddingBottom: Spacing.sm,
    borderBottomWidth: 1,
    borderBottomColor: Palette.sand,
  },
  bigRating: {
    fontFamily: FontFamily.sansBold,
    fontSize: 22,
    color: Palette.success,
  },
  reviewItem: {
    paddingTop: Spacing.sm,
    borderTopWidth: 1,
    borderTopColor: '#F1F5F9',
    gap: 4,
  },
  reviewTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  reviewStars: {
    fontSize: 12,
    color: Palette.amber,
  },
  verifiedBuyerText: {
    fontFamily: FontFamily.sansBold,
    fontSize: 10.5,
    color: Palette.success,
  },
  reviewTitle: {
    fontFamily: FontFamily.sansBold,
    fontSize: 13,
    color: Palette.forest,
  },
  reviewBody: {
    fontFamily: FontFamily.sans,
    fontSize: 12.5,
    lineHeight: 18,
    color: Palette.forest,
  },
  reviewAuthor: {
    fontFamily: FontFamily.sansMedium,
    fontSize: 11,
    color: Palette.muted,
  },
  relatedSection: {
    marginTop: Spacing.xs,
    gap: Spacing.sm,
  },
  relatedScroll: {
    gap: Spacing.sm + 2,
  },
  bottomBar: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: Palette.white,
    borderTopWidth: 1,
    borderTopColor: Palette.sand,
    paddingHorizontal: Spacing.md,
    paddingTop: Spacing.md,
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
    ...Shadow.elevated,
  },
  qtyBox: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: Palette.sandBorder,
    borderRadius: Radius.sm,
    backgroundColor: Palette.surfaceMuted,
    height: 46,
  },
  qtyBtn: {
    width: 32,
    height: 46,
    alignItems: 'center',
    justifyContent: 'center',
  },
  qtyGlyph: {
    fontFamily: FontFamily.sansBold,
    fontSize: 17,
    color: Palette.forest,
  },
  qtyVal: {
    minWidth: 20,
    textAlign: 'center',
    fontFamily: FontFamily.sansBold,
    fontSize: 13.5,
    color: Palette.forest,
  },
  addBtn: {
    flex: 1,
    minHeight: 46,
    borderRadius: Radius.sm,
    backgroundColor: Palette.amber,
    alignItems: 'center',
    justifyContent: 'center',
  },
  addBtnText: {
    fontFamily: FontFamily.sansBold,
    fontSize: 13.5,
    color: Palette.forest,
  },
  buyBtn: {
    flex: 1,
    minHeight: 46,
    borderRadius: Radius.sm,
    backgroundColor: Palette.terra,
    alignItems: 'center',
    justifyContent: 'center',
  },
  buyBtnText: {
    fontFamily: FontFamily.sansBold,
    fontSize: 13.5,
    color: Palette.white,
  },
  disabledBtn: {
    opacity: 0.45,
  },
});
