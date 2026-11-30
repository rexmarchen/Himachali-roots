import { Image } from 'expo-image';
import { router } from 'expo-router';
import { SymbolView } from 'expo-symbols';
import * as WebBrowser from 'expo-web-browser';
import { useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  Pressable,
  RefreshControl,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { BrandHeader } from '@/components/BrandHeader';
import { BrandAssets } from '@/utils/brandAssets';
import { EmptyState, ErrorState, LoadingState } from '@/components/ScreenStates';
import {
  useAuthSession,
  useCart,
  useRemoveCartItem,
  useUpdateCartQuantity,
  useValidateCoupon,
} from '@/hooks/useDearHills';
import { FontFamily, Palette, Radius, Shadow, Spacing, TAB_BAR_INSET } from '@/theme';
import type { CouponValidation } from '@/types/api';
import { errorMessage, formatINR, resolveAuthenticatedWebUrl, resolveMediaUrl } from '@/utils/api';

export function BagScreen() {
  const cartQuery = useCart();
  const sessionQuery = useAuthSession();
  const updateQty = useUpdateCartQuantity();
  const removeItem = useRemoveCartItem();
  const validateCoupon = useValidateCoupon();

  const [couponInput, setCouponInput] = useState('');
  const [coupon, setCoupon] = useState<CouponValidation | null>(null);
  const [couponErr, setCouponErr] = useState<string | null>(null);

  const user = sessionQuery.data?.user ?? null;
  const cart = cartQuery.data?.cart;
  const lines = cart?.lines ?? [];
  const remainingFree = cart
    ? Math.max(0, cart.freeShippingThresholdPaise - cart.subtotalPaise)
    : 0;
  const progressPct =
    cart && cart.freeShippingThresholdPaise > 0
      ? Math.min(100, Math.round((cart.subtotalPaise / cart.freeShippingThresholdPaise) * 100))
      : 100;

  const lineSavingsPaise = lines.reduce(
    (sum, line) =>
      line.originalUnitPricePaise && line.originalUnitPricePaise > line.unitPricePaise
        ? sum + (line.originalUnitPricePaise - line.unitPricePaise) * line.quantity
        : sum,
    0,
  );
  const couponDiscount = coupon?.discountPaise ?? 0;
  const totalSavings = lineSavingsPaise + couponDiscount;
  const payable = Math.max(0, (cart?.subtotalPaise ?? 0) - couponDiscount + (cart?.shippingEstimatePaise ?? 0));

  const applyCoupon = async () => {
    const code = couponInput.trim().toUpperCase();
    if (code.length < 2) {
      setCouponErr('Enter a valid coupon code.');
      return;
    }
    setCouponErr(null);
    try {
      const valid = await validateCoupon.mutateAsync(code);
      setCoupon(valid);
      setCouponInput(valid.code);
    } catch (e) {
      setCoupon(null);
      setCouponErr(errorMessage(e));
    }
  };

  const openWebCheckout = async () => {
    if (!user) {
      router.push('/(tabs)/account');
      return;
    }
    const target = coupon?.code
      ? `/checkout?coupon=${encodeURIComponent(coupon.code)}`
      : '/checkout';
    const url = await resolveAuthenticatedWebUrl(target);
    await WebBrowser.openBrowserAsync(url);
    void cartQuery.refetch();
  };

  return (
    <View style={styles.screen}>
      <BrandHeader showSearchBar={false} title="Your Bag" />

      {cartQuery.isLoading && !cart ? (
        <LoadingState label="Loading your mountain bag…" />
      ) : cartQuery.isError && !cart ? (
        <ErrorState
          message={cartQuery.error instanceof Error ? cartQuery.error.message : undefined}
          onRetry={() => void cartQuery.refetch()}
        />
      ) : lines.length === 0 ? (
        <EmptyState
          title="Your bag is empty"
          message="Add Himalayan honey, Kangra tea, handloom shawls or orchard fruit to start your order."
          actionLabel="Browse collection"
          onAction={() => router.push('/(tabs)/shop')}
        />
      ) : (
        <>
          <FlatList
            data={lines}
            keyExtractor={(item) => item.productId}
            contentContainerStyle={styles.listContent}
            showsVerticalScrollIndicator={false}
            refreshControl={
              <RefreshControl
                refreshing={cartQuery.isRefetching}
                onRefresh={() => void cartQuery.refetch()}
                tintColor={Palette.forestTeal}
                colors={[Palette.forestTeal]}
              />
            }
            ListHeaderComponent={
              cart ? (
                <View style={styles.headerStack}>
                  <View style={[styles.shippingCard, remainingFree === 0 && styles.shippingUnlocked]}>
                    <Text style={[styles.shippingText, remainingFree === 0 && { color: Palette.success }]}>
                      {remainingFree === 0
                        ? '🎉 Free insured Himalayan delivery unlocked!'
                        : `Add ${formatINR(remainingFree)} more to unlock Free Shipping`}
                    </Text>
                    <View style={styles.progressTrack}>
                      <View
                        style={[
                          styles.progressFill,
                          { width: `${progressPct}%`, backgroundColor: remainingFree === 0 ? Palette.successBright : Palette.amber },
                        ]}
                      />
                    </View>
                  </View>

                  {totalSavings > 0 ? (
                    <View style={styles.savingsPill}>
                      <Text style={styles.savingsText}>
                        ✨ You are saving {formatINR(totalSavings)} on this order
                      </Text>
                    </View>
                  ) : null}
                </View>
              ) : undefined
            }
            renderItem={({ item }) => {
              const imgUrl = resolveMediaUrl(item.imageUrl);
              const busy = updateQty.isPending || removeItem.isPending;

              return (
                <View style={styles.lineCard}>
                  <Pressable
                    onPress={() =>
                      router.push({
                        pathname: '/product/[slug]',
                        params: { slug: item.slug },
                      })
                    }
                  >
                    <Image
                      source={imgUrl ? { uri: imgUrl } : BrandAssets.catFoods}
                      style={styles.lineImage}
                      contentFit="cover"
                    />
                  </Pressable>

                  <View style={styles.lineBody}>
                    <View style={styles.lineTop}>
                      <View style={styles.lineMeta}>
                        <Text numberOfLines={1} style={styles.seller}>
                          {item.sellerName}
                        </Text>
                        <Text numberOfLines={2} style={styles.name}>
                          {item.name}
                        </Text>
                        {item.originalUnitPricePaise ? (
                          <Text style={styles.promoNote}>Festive discount applied</Text>
                        ) : null}
                      </View>
                      <Pressable
                        onPress={() => removeItem.mutate(item.productId)}
                        disabled={busy}
                        hitSlop={10}
                        accessibilityLabel={`Remove ${item.name}`}
                        style={styles.removeBtn}
                      >
                        <SymbolView
                          name={{ ios: 'trash', android: 'delete_outline', web: 'delete' }}
                          size={18}
                          tintColor={Palette.muted}
                        />
                      </Pressable>
                    </View>

                    <View style={styles.lineBottom}>
                      <View style={styles.stepper}>
                        <Pressable
                          accessibilityLabel="Decrease quantity"
                          disabled={busy}
                          onPress={() =>
                            updateQty.mutate({
                              productId: item.productId,
                              quantity: Math.max(0, item.quantity - 1),
                            })
                          }
                          style={styles.stepBtn}
                        >
                          <Text style={styles.stepGlyph}>−</Text>
                        </Pressable>
                        <Text style={styles.qty}>{item.quantity}</Text>
                        <Pressable
                          accessibilityLabel="Increase quantity"
                          disabled={busy || item.quantity >= item.maxQuantity}
                          onPress={() =>
                            updateQty.mutate({
                              productId: item.productId,
                              quantity: Math.min(item.maxQuantity, item.quantity + 1),
                            })
                          }
                          style={styles.stepBtn}
                        >
                          <Text style={styles.stepGlyph}>+</Text>
                        </Pressable>
                      </View>

                      <Text style={styles.lineTotal}>{formatINR(item.lineTotalPaise)}</Text>
                    </View>
                  </View>
                </View>
              );
            }}
            ListFooterComponent={
              cart ? (
                <View style={styles.footerStack}>
                  <View style={styles.couponCard}>
                    <Text style={styles.couponTitle}>APPLY PROMO COUPON</Text>
                    {coupon ? (
                      <View style={styles.couponApplied}>
                        <View style={{ flex: 1 }}>
                          <Text style={styles.couponCode}>{coupon.code} applied</Text>
                          <Text style={styles.couponSub}>Saving {formatINR(coupon.discountPaise)}</Text>
                        </View>
                        <Pressable
                          onPress={() => {
                            setCoupon(null);
                            setCouponInput('');
                          }}
                        >
                          <Text style={styles.removeCoupon}>Remove</Text>
                        </Pressable>
                      </View>
                    ) : (
                      <>
                        <View style={styles.couponRow}>
                          <TextInput
                            value={couponInput}
                            onChangeText={(txt) => setCouponInput(txt.toUpperCase().replace(/\s/g, ''))}
                            placeholder={user ? 'Enter coupon code' : 'Sign in to validate coupon'}
                            placeholderTextColor={Palette.muted}
                            editable={Boolean(user)}
                            style={styles.couponInput}
                          />
                          <Pressable
                            onPress={() => void applyCoupon()}
                            disabled={!user || validateCoupon.isPending}
                            style={[styles.couponBtn, !user && { opacity: 0.45 }]}
                          >
                            <Text style={styles.couponBtnText}>
                              {validateCoupon.isPending ? '…' : 'Apply'}
                            </Text>
                          </Pressable>
                        </View>
                        {couponErr ? <Text style={styles.couponErr}>{couponErr}</Text> : null}
                      </>
                    )}
                  </View>

                  <View style={styles.summaryCard}>
                    <View style={styles.summaryRow}>
                      <Text style={styles.summaryLabel}>Subtotal ({cart.itemCount} items)</Text>
                      <Text style={styles.summaryValue}>{formatINR(cart.subtotalPaise)}</Text>
                    </View>
                    {couponDiscount > 0 ? (
                      <View style={styles.summaryRow}>
                        <Text style={[styles.summaryLabel, { color: Palette.success }]}>Coupon discount</Text>
                        <Text style={[styles.summaryValue, { color: Palette.success }]}>
                          −{formatINR(couponDiscount)}
                        </Text>
                      </View>
                    ) : null}
                    <View style={styles.summaryRow}>
                      <Text style={styles.summaryLabel}>Shipping</Text>
                      <Text style={[styles.summaryValue, cart.shippingEstimatePaise === 0 && { color: Palette.success }]}>
                        {cart.shippingEstimatePaise === 0 ? 'Free' : formatINR(cart.shippingEstimatePaise)}
                      </Text>
                    </View>
                    <View style={styles.divider} />
                    <View style={styles.summaryRow}>
                      <Text style={styles.totalLabel}>Total Payable</Text>
                      <Text style={styles.totalValue}>{formatINR(payable)}</Text>
                    </View>
                  </View>
                </View>
              ) : undefined
            }
          />

          <View style={styles.stickyCheckout}>
            <View style={{ flex: 1 }}>
              <Text style={styles.stickyLabel}>
                {cart?.shippingEstimatePaise === 0 ? 'FREE SHIPPING · ' : ''}
                {cart?.itemCount} ITEM{cart?.itemCount === 1 ? '' : 'S'}
              </Text>
              <Text style={styles.stickyTotal}>{formatINR(payable)}</Text>
            </View>
            <Pressable
              accessibilityRole="button"
              onPress={() => void openWebCheckout()}
              disabled={Boolean(cart?.hasUnavailable)}
              style={({ pressed }) => [
                styles.checkoutBtn,
                Boolean(cart?.hasUnavailable) && styles.checkoutDisabled,
                pressed && styles.pressed,
              ]}
            >
              {cartQuery.isFetching ? (
                <ActivityIndicator size="small" color={Palette.white} />
              ) : (
                <Text style={styles.checkoutText}>
                  {user ? 'Place Order →' : 'Sign In & Order →'}
                </Text>
              )}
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
  listContent: {
    padding: Spacing.md,
    paddingBottom: TAB_BAR_INSET + 96,
    gap: Spacing.md,
  },
  headerStack: {
    gap: Spacing.sm,
  },
  shippingCard: {
    backgroundColor: Palette.amberSoft,
    borderRadius: Radius.md,
    borderWidth: 1,
    borderColor: Palette.amberBorder,
    padding: Spacing.md,
    gap: Spacing.sm,
  },
  shippingUnlocked: {
    backgroundColor: Palette.successSoft,
    borderColor: '#BBF7D0',
  },
  shippingText: {
    fontFamily: FontFamily.sansBold,
    fontSize: 12.5,
    color: Palette.amberText,
  },
  progressTrack: {
    height: 6,
    borderRadius: 3,
    backgroundColor: 'rgba(15, 23, 42, 0.1)',
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
  },
  savingsPill: {
    backgroundColor: Palette.indigoSoft,
    borderRadius: Radius.sm,
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.sm,
  },
  savingsText: {
    fontFamily: FontFamily.sansBold,
    fontSize: 12,
    color: Palette.indigo,
  },
  lineCard: {
    flexDirection: 'row',
    backgroundColor: Palette.white,
    borderRadius: Radius.md,
    borderWidth: 1,
    borderColor: Palette.sand,
    padding: Spacing.md,
    gap: Spacing.md,
    ...Shadow.card,
  },
  lineImage: {
    width: 84,
    height: 98,
    borderRadius: Radius.sm,
    backgroundColor: Palette.paperWarm,
  },
  lineBody: {
    flex: 1,
    justifyContent: 'space-between',
    gap: Spacing.sm,
  },
  lineTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: Spacing.sm,
  },
  lineMeta: {
    flex: 1,
    gap: 2,
  },
  seller: {
    fontFamily: FontFamily.sansBold,
    fontSize: 10,
    textTransform: 'uppercase',
    color: Palette.forestTeal,
  },
  name: {
    fontFamily: FontFamily.sansSemi,
    fontSize: 14.5,
    lineHeight: 19,
    color: Palette.forest,
  },
  promoNote: {
    fontFamily: FontFamily.sansBold,
    fontSize: 10.5,
    color: Palette.rose,
  },
  removeBtn: {
    width: 34,
    height: 34,
    alignItems: 'center',
    justifyContent: 'center',
  },
  lineBottom: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  stepper: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: Palette.sandBorder,
    borderRadius: Radius.sm,
    backgroundColor: Palette.surfaceMuted,
  },
  stepBtn: {
    width: 36,
    height: 36,
    alignItems: 'center',
    justifyContent: 'center',
  },
  stepGlyph: {
    fontFamily: FontFamily.sansBold,
    fontSize: 16,
    color: Palette.forest,
  },
  qty: {
    minWidth: 26,
    textAlign: 'center',
    fontFamily: FontFamily.sansBold,
    fontSize: 13.5,
    color: Palette.forest,
  },
  lineTotal: {
    fontFamily: FontFamily.sansBold,
    fontSize: 15.5,
    color: Palette.forest,
  },
  footerStack: {
    gap: Spacing.md,
  },
  couponCard: {
    backgroundColor: Palette.white,
    borderRadius: Radius.md,
    borderWidth: 1,
    borderColor: Palette.sand,
    padding: Spacing.md,
    gap: Spacing.sm,
  },
  couponTitle: {
    fontFamily: FontFamily.sansBold,
    fontSize: 10.5,
    letterSpacing: 1,
    color: Palette.muted,
  },
  couponRow: {
    flexDirection: 'row',
    gap: Spacing.sm,
  },
  couponInput: {
    flex: 1,
    height: 42,
    borderRadius: Radius.sm,
    borderWidth: 1,
    borderColor: Palette.sandBorder,
    backgroundColor: Palette.surfaceMuted,
    paddingHorizontal: Spacing.md,
    fontFamily: FontFamily.sansSemi,
    fontSize: 13,
    color: Palette.forest,
  },
  couponBtn: {
    height: 42,
    paddingHorizontal: Spacing.lg,
    borderRadius: Radius.sm,
    backgroundColor: Palette.forestTeal,
    alignItems: 'center',
    justifyContent: 'center',
  },
  couponBtnText: {
    fontFamily: FontFamily.sansBold,
    fontSize: 12.5,
    color: Palette.white,
  },
  couponErr: {
    fontFamily: FontFamily.sansSemi,
    fontSize: 11.5,
    color: Palette.danger,
  },
  couponApplied: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Palette.successSoft,
    borderRadius: Radius.sm,
    padding: Spacing.sm + 2,
  },
  couponCode: {
    fontFamily: FontFamily.sansBold,
    fontSize: 12.5,
    color: Palette.success,
  },
  couponSub: {
    fontFamily: FontFamily.sansMedium,
    fontSize: 11.5,
    color: Palette.success,
  },
  removeCoupon: {
    fontFamily: FontFamily.sansBold,
    fontSize: 12,
    color: Palette.danger,
  },
  summaryCard: {
    backgroundColor: Palette.white,
    borderRadius: Radius.md,
    borderWidth: 1,
    borderColor: Palette.sand,
    padding: Spacing.lg,
    gap: Spacing.sm,
  },
  summaryRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  summaryLabel: {
    fontFamily: FontFamily.sans,
    fontSize: 13.5,
    color: Palette.muted,
  },
  summaryValue: {
    fontFamily: FontFamily.sansBold,
    fontSize: 13.5,
    color: Palette.forest,
  },
  divider: {
    height: 1,
    backgroundColor: Palette.sand,
    marginVertical: Spacing.xs,
  },
  totalLabel: {
    fontFamily: FontFamily.serifBold,
    fontSize: 19,
    color: Palette.forest,
  },
  totalValue: {
    fontFamily: FontFamily.sansBold,
    fontSize: 18,
    color: Palette.forest,
  },
  stickyCheckout: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: TAB_BAR_INSET,
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.sm + 2,
    backgroundColor: Palette.white,
    borderTopWidth: 1,
    borderTopColor: Palette.sand,
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.md,
    ...Shadow.elevated,
  },
  stickyLabel: {
    fontFamily: FontFamily.sansBold,
    fontSize: 10,
    color: Palette.success,
  },
  stickyTotal: {
    fontFamily: FontFamily.sansBold,
    fontSize: 18,
    color: Palette.forest,
  },
  checkoutBtn: {
    minHeight: 46,
    borderRadius: Radius.sm,
    backgroundColor: Palette.terra,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: Spacing.xl,
  },
  checkoutDisabled: {
    backgroundColor: Palette.sandBorder,
  },
  checkoutText: {
    fontFamily: FontFamily.sansBold,
    fontSize: 14,
    color: Palette.white,
  },
  pressed: {
    opacity: 0.88,
  },
});
