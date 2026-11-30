import { Image } from 'expo-image';
import { router } from 'expo-router';
import { SymbolView } from 'expo-symbols';
import { ActivityIndicator, Alert, Pressable, StyleSheet, Text, View } from 'react-native';
import type { ProductSummary } from '@/types/api';
import { useAddToCart, useAuthSession, useCart, useToggleWishlist, useWishlist } from '@/hooks/useDearHills';
import { FontFamily, Palette, Radius, Shadow, Spacing } from '@/theme';
import { BrandAssets } from '@/utils/brandAssets';
import { formatINR, resolveMediaUrl } from '@/utils/api';

interface ProductCardProps {
  product: ProductSummary;
  width?: number;
}

export function ProductCard({ product, width }: ProductCardProps) {
  const addToCart = useAddToCart();
  const cartQuery = useCart();
  const sessionQuery = useAuthSession();
  const signedIn = Boolean(sessionQuery.data?.user);
  const wishlistQuery = useWishlist(signedIn);
  const toggleWishlist = useToggleWishlist();

  const imgUrl = resolveMediaUrl(product.imageUrl);
  const strikePrice =
    product.originalPricePaise && product.originalPricePaise > product.pricePaise
      ? product.originalPricePaise
      : product.compareAtPricePaise && product.compareAtPricePaise > product.pricePaise
        ? product.compareAtPricePaise
        : null;
  const discountPct =
    product.discountPercent && product.discountPercent > 0
      ? product.discountPercent
      : strikePrice
        ? Math.round(((strikePrice - product.pricePaise) / strikePrice) * 100)
        : 0;
  const outOfStock = product.stock <= 0;
  const freeThreshold = cartQuery.data?.cart?.freeShippingThresholdPaise ?? 69900;
  const freeDelivery = product.pricePaise >= freeThreshold && !outOfStock;
  const qtyInBag =
    cartQuery.data?.cart?.lines.find((line) => line.productId === product.id)?.quantity ?? 0;
  const isSaved =
    wishlistQuery.data?.some((item) => item.productId === product.id) ?? false;

  const handleHeart = () => {
    if (!signedIn) {
      Alert.alert(
        'Save to Wishlist',
        'Sign in on your Account tab to save favourite items across sessions.',
        [
          { text: 'Not now', style: 'cancel' },
          { text: 'Sign in', onPress: () => router.push('/(tabs)/account') },
        ],
      );
      return;
    }
    toggleWishlist.mutate({ productId: product.id, saved: isSaved });
  };

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${product.name}, ${formatINR(product.pricePaise)}`}
      onPress={() =>
        router.push({
          pathname: '/product/[slug]',
          params: { slug: product.slug },
        })
      }
      style={({ pressed }) => [
        styles.card,
        width ? { width } : styles.flexCard,
        pressed && styles.cardPressed,
      ]}
    >
      <View style={styles.imageWrap}>
        <Image
          source={imgUrl ? { uri: imgUrl } : BrandAssets.catFoods}
          style={styles.image}
          contentFit="cover"
          transition={200}
        />

        <View style={styles.badgeCol}>
          {discountPct > 0 ? (
            <View style={styles.discountBadge}>
              <Text style={styles.discountText}>{discountPct}% OFF</Text>
            </View>
          ) : null}
          {product.giTagged ? (
            <View style={styles.giBadge}>
              <Text style={styles.giText}>✓ GI</Text>
            </View>
          ) : null}
        </View>

        <Pressable
          accessibilityRole="button"
          accessibilityLabel={isSaved ? `Remove ${product.name} from wishlist` : `Save ${product.name}`}
          onPress={(e) => {
            e.stopPropagation?.();
            handleHeart();
          }}
          hitSlop={6}
          style={[styles.heartBtn, isSaved && styles.heartBtnActive]}
        >
          <SymbolView
            name={{ ios: isSaved ? 'heart.fill' : 'heart', android: isSaved ? 'favorite' : 'favorite_border', web: 'favorite' }}
            size={16}
            tintColor={isSaved ? Palette.white : Palette.forest}
          />
        </Pressable>

        {product.region ? (
          <View style={styles.regionBadge}>
            <Text numberOfLines={1} style={styles.regionText}>
              {product.region}
            </Text>
          </View>
        ) : null}
      </View>

      <View style={styles.body}>
        <View>
          <Text numberOfLines={1} style={styles.seller}>
            {product.sellerName}
          </Text>
          <Text numberOfLines={2} style={styles.title}>
            {product.name}
          </Text>

          <View style={styles.metaRow}>
            {product.ratingCount > 0 && product.ratingAverage ? (
              <View style={styles.ratingPill}>
                <Text style={styles.ratingPillText}>
                  {product.ratingAverage.toFixed(1)} ★
                </Text>
                <Text style={styles.ratingCount}>({product.ratingCount})</Text>
              </View>
            ) : freeDelivery ? (
              <Text style={styles.freeTag}>Free Delivery</Text>
            ) : !outOfStock && product.stock <= 3 ? (
              <Text style={styles.lowStockTag}>Only {product.stock} left</Text>
            ) : (
              <View style={{ height: 18 }} />
            )}
          </View>
        </View>

        <View>
          <View style={styles.priceRow}>
            <Text style={styles.price}>{formatINR(product.pricePaise)}</Text>
            {strikePrice ? <Text style={styles.strike}>{formatINR(strikePrice)}</Text> : null}
          </View>

          <Pressable
            accessibilityRole="button"
            accessibilityLabel={`Add ${product.name} to bag`}
            android_ripple={{ color: 'rgba(15, 23, 42, 0.12)' }}
            disabled={outOfStock || addToCart.isPending}
            onPress={(e) => {
              e.stopPropagation?.();
              addToCart.mutate({ productId: product.id, quantity: 1 });
            }}
            style={[
              styles.addBtn,
              qtyInBag > 0 && styles.inBagBtn,
              outOfStock && styles.addBtnDisabled,
            ]}
          >
            {addToCart.isPending ? (
              <ActivityIndicator size="small" color={qtyInBag > 0 ? Palette.white : Palette.forest} />
            ) : (
              <Text
                style={[
                  styles.addBtnText,
                  qtyInBag > 0 && styles.inBagBtnText,
                  outOfStock && styles.addBtnTextDisabled,
                ]}
              >
                {outOfStock ? 'Out of Stock' : qtyInBag > 0 ? `In Bag (${qtyInBag}) · +1` : 'Add to Cart'}
              </Text>
            )}
          </Pressable>
        </View>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: Palette.surface,
    borderRadius: Radius.md,
    borderWidth: 1,
    borderColor: Palette.sand,
    overflow: 'hidden',
    ...Shadow.card,
  },
  flexCard: {
    flex: 1,
  },
  cardPressed: {
    opacity: 0.93,
  },
  imageWrap: {
    width: '100%',
    aspectRatio: 0.92,
    backgroundColor: Palette.paperWarm,
    position: 'relative',
  },
  image: {
    width: '100%',
    height: '100%',
  },
  badgeCol: {
    position: 'absolute',
    top: Spacing.sm,
    left: Spacing.sm,
    gap: 4,
    alignItems: 'flex-start',
  },
  discountBadge: {
    backgroundColor: Palette.rose,
    borderRadius: 6,
    paddingHorizontal: 7,
    paddingVertical: 3,
  },
  discountText: {
    fontFamily: FontFamily.sansBold,
    fontSize: 9.5,
    color: Palette.white,
  },
  giBadge: {
    backgroundColor: Palette.successBright,
    borderRadius: 6,
    paddingHorizontal: 6,
    paddingVertical: 2,
  },
  giText: {
    fontFamily: FontFamily.sansBold,
    fontSize: 9,
    color: Palette.white,
  },
  heartBtn: {
    position: 'absolute',
    top: 6,
    right: 6,
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: 'rgba(255,255,255,0.94)',
    borderWidth: 1,
    borderColor: Palette.sand,
    alignItems: 'center',
    justifyContent: 'center',
  },
  heartBtnActive: {
    backgroundColor: Palette.rose,
    borderColor: Palette.rose,
  },
  regionBadge: {
    position: 'absolute',
    bottom: 6,
    left: 6,
    maxWidth: '88%',
    backgroundColor: Palette.amberSoft,
    borderWidth: 1,
    borderColor: Palette.amberBorder,
    borderRadius: 99,
    paddingHorizontal: 7,
    paddingVertical: 2,
  },
  regionText: {
    fontFamily: FontFamily.sansBold,
    fontSize: 9.5,
    color: Palette.amberText,
  },
  body: {
    padding: Spacing.md,
    gap: 6,
    flex: 1,
    justifyContent: 'space-between',
  },
  seller: {
    fontFamily: FontFamily.sansBold,
    fontSize: 10,
    textTransform: 'uppercase',
    letterSpacing: 0.7,
    color: Palette.forestTeal,
  },
  title: {
    fontFamily: FontFamily.sansSemi,
    fontSize: 13.5,
    lineHeight: 18,
    color: Palette.forest,
    minHeight: 36,
    marginTop: 2,
  },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 4,
    minHeight: 18,
  },
  ratingPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  ratingPillText: {
    backgroundColor: Palette.successBright,
    color: Palette.white,
    fontFamily: FontFamily.sansBold,
    fontSize: 10,
    paddingHorizontal: 5,
    paddingVertical: 1.5,
    borderRadius: 4,
    overflow: 'hidden',
  },
  ratingCount: {
    fontFamily: FontFamily.sansMedium,
    fontSize: 11,
    color: Palette.muted,
  },
  freeTag: {
    fontFamily: FontFamily.sansBold,
    fontSize: 10.5,
    color: Palette.success,
  },
  lowStockTag: {
    fontFamily: FontFamily.sansBold,
    fontSize: 10.5,
    color: Palette.terra,
  },
  priceRow: {
    flexDirection: 'row',
    alignItems: 'baseline',
    gap: 6,
    paddingTop: 6,
    borderTopWidth: 1,
    borderTopColor: '#F1F5F9',
  },
  price: {
    fontFamily: FontFamily.sansBold,
    fontSize: 16,
    color: Palette.forest,
  },
  strike: {
    fontFamily: FontFamily.sans,
    fontSize: 11.5,
    color: Palette.muted,
    textDecorationLine: 'line-through',
  },
  addBtn: {
    marginTop: Spacing.sm,
    minHeight: 38,
    borderRadius: Radius.sm,
    backgroundColor: Palette.amber,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: Spacing.sm,
  },
  inBagBtn: {
    backgroundColor: Palette.forestTeal,
  },
  addBtnDisabled: {
    backgroundColor: Palette.paperWarm,
  },
  addBtnText: {
    fontFamily: FontFamily.sansBold,
    fontSize: 12,
    color: Palette.forest,
  },
  inBagBtnText: {
    color: Palette.white,
  },
  addBtnTextDisabled: {
    color: Palette.muted,
  },
});
