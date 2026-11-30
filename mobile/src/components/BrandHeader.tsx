import { Image } from 'expo-image';
import { router } from 'expo-router';
import { SymbolView } from 'expo-symbols';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useAuthSession, useCart, useWishlist } from '@/hooks/useDearHills';
import { FontFamily, Palette, Radius, Spacing } from '@/theme';
import { BrandAssets } from '@/utils/brandAssets';

interface BrandHeaderProps {
  showSearchBar?: boolean;
  title?: string;
  showBack?: boolean;
}

export function BrandHeader({ showSearchBar = true, title, showBack = false }: BrandHeaderProps) {
  const insets = useSafeAreaInsets();
  const cartQuery = useCart();
  const sessionQuery = useAuthSession();
  const wishlistQuery = useWishlist(Boolean(sessionQuery.data?.user));
  const itemCount = cartQuery.data?.cart?.itemCount ?? 0;
  const savedCount = wishlistQuery.data?.length ?? 0;

  return (
    <View style={[styles.wrapper, { paddingTop: Math.max(insets.top, Spacing.sm) }]}>
      <View style={styles.topRow}>
        {showBack ? (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Go back"
            android_ripple={{ color: 'rgba(255,255,255,0.2)' }}
            onPress={() => router.back()}
            style={styles.iconButton}
          >
            <SymbolView
              name={{ ios: 'chevron.left', android: 'arrow_back', web: 'arrow_back' }}
              size={22}
              tintColor={Palette.white}
            />
          </Pressable>
        ) : (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Dear Hills Home"
            onPress={() => router.push('/(tabs)')}
            style={styles.brandRow}
          >
            <Image
              source={BrandAssets.appIcon}
              style={styles.emblem}
              contentFit="cover"
            />
            <View>
              <Text style={styles.wordmark}>DEAR HILLS</Text>
              <Text style={styles.subtitle}>HIMALAYAN MARKETPLACE</Text>
            </View>
          </Pressable>
        )}

        {title ? (
          <Text numberOfLines={1} style={styles.pageTitle}>
            {title}
          </Text>
        ) : (
          <View style={styles.spacer} />
        )}

        <View style={styles.actions}>
          {!showSearchBar ? (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Search products"
              android_ripple={{ color: 'rgba(255,255,255,0.2)' }}
              onPress={() => router.push('/(tabs)/search')}
              style={styles.iconButton}
            >
              <SymbolView
                name={{ ios: 'magnifyingglass', android: 'search', web: 'search' }}
                size={21}
                tintColor={Palette.white}
              />
            </Pressable>
          ) : null}

          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Saved wishlist items"
            android_ripple={{ color: 'rgba(255,255,255,0.2)' }}
            onPress={() => router.push('/(tabs)/account')}
            style={styles.iconButton}
          >
            <SymbolView
              name={{ ios: 'heart', android: 'favorite_border', web: 'favorite_border' }}
              size={20}
              tintColor={Palette.white}
            />
            {savedCount > 0 ? (
              <View style={[styles.badge, styles.wishlistBadge]}>
                <Text style={styles.wishlistBadgeText}>{savedCount > 99 ? '99+' : savedCount}</Text>
              </View>
            ) : null}
          </Pressable>

          <Pressable
            accessibilityRole="button"
            accessibilityLabel={`Shopping bag with ${itemCount} items`}
            android_ripple={{ color: 'rgba(255,255,255,0.2)' }}
            onPress={() => router.push('/(tabs)/bag')}
            style={styles.iconButton}
          >
            <SymbolView
              name={{ ios: 'bag', android: 'shopping_bag', web: 'shopping_bag' }}
              size={22}
              tintColor={Palette.white}
            />
            {itemCount > 0 ? (
              <View style={styles.badge}>
                <Text style={styles.badgeText}>{itemCount > 99 ? '99+' : itemCount}</Text>
              </View>
            ) : null}
          </Pressable>
        </View>
      </View>

      {showSearchBar ? (
        <Pressable
          accessibilityRole="search"
          accessibilityLabel="Search shawls, tea, honey, dry fruits"
          android_ripple={{ color: 'rgba(15, 76, 58, 0.08)' }}
          onPress={() => router.push('/(tabs)/search')}
          style={styles.searchPill}
        >
          <SymbolView
            name={{ ios: 'magnifyingglass', android: 'search', web: 'search' }}
            size={18}
            tintColor={Palette.forestTeal}
          />
          <Text numberOfLines={1} style={styles.searchPlaceholder}>
            Search shawls, Kangra tea, honey, walnuts…
          </Text>
          <View style={styles.searchActionChip}>
            <Text style={styles.searchActionText}>Explore</Text>
          </View>
        </Pressable>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    backgroundColor: Palette.forestBrand,
    paddingHorizontal: Spacing.lg,
    paddingBottom: Spacing.md,
    gap: Spacing.sm,
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    minHeight: 44,
    gap: Spacing.sm,
  },
  brandRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
    minHeight: 44,
  },
  emblem: {
    width: 34,
    height: 34,
    borderRadius: Radius.sm,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.25)',
  },
  wordmark: {
    fontFamily: FontFamily.serifBold,
    fontSize: 19,
    letterSpacing: 0.8,
    color: Palette.white,
  },
  subtitle: {
    fontFamily: FontFamily.sansBold,
    fontSize: 8.5,
    letterSpacing: 1.6,
    color: Palette.goldText,
    marginTop: 1,
  },
  pageTitle: {
    flex: 1,
    fontFamily: FontFamily.serifSemi,
    fontSize: 21,
    color: Palette.white,
  },
  spacer: {
    flex: 1,
  },
  actions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 2,
  },
  iconButton: {
    width: 42,
    height: 42,
    borderRadius: Radius.pill,
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
  },
  badge: {
    position: 'absolute',
    top: 3,
    right: 2,
    minWidth: 18,
    height: 18,
    borderRadius: 9,
    backgroundColor: Palette.amber,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 4,
  },
  badgeText: {
    fontFamily: FontFamily.sansBold,
    fontSize: 10,
    color: Palette.forest,
  },
  wishlistBadge: {
    backgroundColor: Palette.rose,
  },
  wishlistBadgeText: {
    fontFamily: FontFamily.sansBold,
    fontSize: 10,
    color: Palette.white,
  },
  searchPill: {
    height: 44,
    borderRadius: Radius.md,
    backgroundColor: Palette.white,
    paddingLeft: Spacing.md,
    paddingRight: 6,
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
  },
  searchPlaceholder: {
    flex: 1,
    fontFamily: FontFamily.sansMedium,
    fontSize: 13,
    color: Palette.muted,
  },
  searchActionChip: {
    backgroundColor: Palette.amberSoft,
    paddingHorizontal: Spacing.sm + 2,
    paddingVertical: 5,
    borderRadius: Radius.sm,
  },
  searchActionText: {
    fontFamily: FontFamily.sansBold,
    fontSize: 11,
    color: Palette.amberText,
  },
});
