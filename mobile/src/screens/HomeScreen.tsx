import { Image } from 'expo-image';
import { router } from 'expo-router';
import { useMemo } from 'react';
import {
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { BrandHeader } from '@/components/BrandHeader';
import { CategoryStrip } from '@/components/CategoryStrip';
import { HeroCarousel } from '@/components/HeroCarousel';
import { ProductCard } from '@/components/ProductCard';
import { ErrorState, LoadingState } from '@/components/ScreenStates';
import { useHomeData } from '@/hooks/useDearHills';
import { FontFamily, Palette, Radius, Shadow, Spacing, TAB_BAR_INSET } from '@/theme';
import { BrandAssets } from '@/utils/brandAssets';
import { resolveMediaUrl } from '@/utils/api';

const HIMALAYAN_REGIONS = [
  { name: 'Himachal', query: 'Himachal', bg: Palette.successSoft, text: Palette.success },
  { name: 'Uttarakhand', query: 'Uttarakhand', bg: Palette.amberSoft, text: Palette.amberText },
  { name: 'Kashmir', query: 'Kashmir', bg: Palette.roseSoft, text: Palette.rose },
  { name: 'Ladakh', query: 'Ladakh', bg: Palette.indigoSoft, text: Palette.indigo },
  { name: 'Sikkim', query: 'Sikkim', bg: Palette.successSoft, text: Palette.forestTeal },
  { name: 'Darjeeling', query: 'Darjeeling', bg: Palette.amberSoft, text: Palette.terraDeep },
  { name: 'Arunachal', query: 'Arunachal', bg: Palette.indigoSoft, text: Palette.indigo },
];

export function HomeScreen() {
  const homeQuery = useHomeData();
  const data = homeQuery.data;

  const bestsellers = useMemo(() => {
    if (!data) return [];
    if (data.bestsellers.length > 0) return data.bestsellers.slice(0, 8);
    if (data.featured.length > 0) return data.featured.slice(0, 8);
    return (data.newArrivals ?? []).slice(0, 8);
  }, [data]);

  const newArrivals = useMemo(() => {
    if (!data) return [];
    return (data.newArrivals ?? data.catalogPreview ?? []).slice(0, 6);
  }, [data]);

  const gifting = useMemo(() => {
    if (!data) return [];
    return (data.gifting ?? []).slice(0, 6);
  }, [data]);

  return (
    <View style={styles.screen}>
      <BrandHeader showSearchBar />

      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={homeQuery.isRefetching}
            onRefresh={() => void homeQuery.refetch()}
            tintColor={Palette.forestTeal}
            colors={[Palette.forestTeal]}
          />
        }
      >
        <CategoryStrip categories={data?.categories} />

        <HeroCarousel />

        <View style={styles.trustGrid}>
          <Pressable
            onPress={() => router.push({ pathname: '/(tabs)/shop', params: { giTagged: 'true' } })}
            style={[styles.trustCard, { backgroundColor: Palette.successSoft, borderColor: '#BBF7D0' }]}
          >
            <Text style={[styles.trustTitle, { color: Palette.success }]}>✓ GI &amp; Origin</Text>
            <Text style={[styles.trustSub, { color: Palette.success }]}>Verified Makers</Text>
          </Pressable>
          <Pressable
            onPress={() => router.push('/(tabs)/shop')}
            style={[styles.trustCard, { backgroundColor: Palette.amberSoft, borderColor: Palette.amberBorder }]}
          >
            <Text style={[styles.trustTitle, { color: Palette.amberText }]}>🚚 Free Shipping</Text>
            <Text style={[styles.trustSub, { color: Palette.amberText }]}>Orders ₹699+</Text>
          </Pressable>
          <Pressable
            onPress={() => router.push('/makers')}
            style={[styles.trustCard, { backgroundColor: Palette.indigoSoft, borderColor: '#C7D2FE' }]}
          >
            <Text style={[styles.trustTitle, { color: Palette.indigo }]}>🏔️ Hill Direct</Text>
            <Text style={[styles.trustSub, { color: Palette.indigo }]}>No Middlemen</Text>
          </Pressable>
        </View>

        {homeQuery.isLoading && !data ? (
          <LoadingState label="Gathering Himalayan shelves…" />
        ) : homeQuery.isError && !data ? (
          <ErrorState
            message={homeQuery.error instanceof Error ? homeQuery.error.message : undefined}
            onRetry={() => void homeQuery.refetch()}
          />
        ) : (
          <>
            {data?.campaign && data.campaign.status === 'active' ? (
              <Pressable
                accessibilityRole="button"
                onPress={() => router.push('/(tabs)/shop')}
                style={({ pressed }) => [styles.campaignCard, pressed && styles.pressed]}
              >
                <View style={styles.campaignText}>
                  <View style={styles.campaignBadge}>
                    <Text style={styles.campaignBadgeText}>SEASONAL OFFER</Text>
                  </View>
                  <Text style={styles.campaignTitle}>{data.campaign.name}</Text>
                  <Text numberOfLines={2} style={styles.campaignBody}>
                    {data.campaign.description}
                  </Text>
                </View>
                <View style={styles.campaignCta}>
                  <Text style={styles.campaignCtaText}>
                    {data.campaign.maxDiscountPercent > 0
                      ? `Up to ${data.campaign.maxDiscountPercent}% OFF →`
                      : 'Explore →'}
                  </Text>
                </View>
              </Pressable>
            ) : null}

            {bestsellers.length > 0 ? (
              <View style={styles.dealsSection}>
                <View style={styles.sectionHeader}>
                  <View>
                    <Text style={[styles.pillEyebrow, { backgroundColor: Palette.terra, color: Palette.white }]}>
                      TRENDING DEALS
                    </Text>
                    <Text style={styles.sectionTitle}>Handpicked Bestsellers</Text>
                  </View>
                  <Pressable
                    onPress={() => router.push({ pathname: '/(tabs)/shop', params: { sort: 'popular' } })}
                    style={styles.seeAllPill}
                  >
                    <Text style={styles.seeAllText}>View all →</Text>
                  </Pressable>
                </View>

                <ScrollView
                  horizontal
                  showsHorizontalScrollIndicator={false}
                  contentContainerStyle={styles.horizontalRail}
                >
                  {bestsellers.map((item) => (
                    <ProductCard key={item.id} product={item} width={166} />
                  ))}
                </ScrollView>
              </View>
            ) : null}

            <View style={styles.regionsBand}>
              <View style={styles.sectionHeader}>
                <View>
                  <Text style={[styles.pillEyebrow, { backgroundColor: Palette.indigo, color: Palette.white }]}>
                    PAN-HIMALAYAN
                  </Text>
                  <Text style={styles.sectionTitle}>Explore by Region</Text>
                </View>
                <Pressable onPress={() => router.push('/(tabs)/shop')}>
                  <Text style={styles.linkMore}>All regions →</Text>
                </Pressable>
              </View>

              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                contentContainerStyle={styles.regionsScroll}
              >
                {HIMALAYAN_REGIONS.map((region) => (
                  <Pressable
                    key={region.query}
                    onPress={() =>
                      router.push({
                        pathname: '/(tabs)/shop',
                        params: { region: region.query },
                      })
                    }
                    style={[styles.regionTile, { backgroundColor: region.bg }]}
                  >
                    <Text style={[styles.regionTileText, { color: region.text }]}>
                      {region.name}
                    </Text>
                  </Pressable>
                ))}
              </ScrollView>
            </View>

            {newArrivals.length > 0 ? (
              <View style={styles.arrivalsSection}>
                <View style={styles.sectionHeader}>
                  <View>
                    <Text style={[styles.pillEyebrow, { backgroundColor: Palette.forestTeal, color: Palette.white }]}>
                      FRESH HARVEST
                    </Text>
                    <Text style={styles.sectionTitle}>New Arrivals</Text>
                  </View>
                  <Pressable
                    onPress={() =>
                      router.push({
                        pathname: '/(tabs)/shop',
                        params: { sort: 'newest' },
                      })
                    }
                    style={styles.seeAllPill}
                  >
                    <Text style={styles.seeAllText}>Newest →</Text>
                  </Pressable>
                </View>

                <View style={styles.grid}>
                  {newArrivals.map((item) => (
                    <View key={item.id} style={styles.gridCell}>
                      <ProductCard product={item} />
                    </View>
                  ))}
                </View>
              </View>
            ) : null}

            {data?.makers && data.makers.length > 0 ? (
              <View style={styles.makersSection}>
                <View style={styles.sectionHeader}>
                  <View>
                    <Text style={[styles.pillEyebrow, { backgroundColor: Palette.amber, color: Palette.forest }]}>
                      ARTISAN STUDIOS
                    </Text>
                    <Text style={styles.sectionTitle}>Meet the Makers</Text>
                  </View>
                  <Pressable onPress={() => router.push('/makers')} hitSlop={8}>
                    <Text style={styles.linkMore}>All makers →</Text>
                  </Pressable>
                </View>

                <ScrollView
                  horizontal
                  showsHorizontalScrollIndicator={false}
                  contentContainerStyle={styles.horizontalRail}
                >
                  {data.makers.map((maker) => {
                    const img = resolveMediaUrl(maker.imageUrl);
                    return (
                      <Pressable
                        key={maker.id}
                        accessibilityRole="button"
                        onPress={() =>
                          router.push({
                            pathname: '/makers/[slug]',
                            params: { slug: maker.slug },
                          })
                        }
                        style={({ pressed }) => [styles.makerCard, pressed && styles.pressed]}
                      >
                        <Image
                          source={
                            img
                              ? { uri: img }
                              : BrandAssets.heroVillage
                          }
                          style={styles.makerImage}
                          contentFit="cover"
                        />
                        <View style={styles.makerBody}>
                          <Text numberOfLines={1} style={styles.makerRegion}>
                            {maker.region || 'Indian Himalayas'}
                          </Text>
                          <Text numberOfLines={1} style={styles.makerName}>
                            {maker.name}
                          </Text>
                          <Text numberOfLines={2} style={styles.makerTagline}>
                            {maker.tagline || `${maker.productCount} active listings`}
                          </Text>
                        </View>
                      </Pressable>
                    );
                  })}
                </ScrollView>
              </View>
            ) : null}

            {gifting.length > 0 ? (
              <View style={styles.dealsSection}>
                <View style={styles.sectionHeader}>
                  <View>
                    <Text style={[styles.pillEyebrow, { backgroundColor: Palette.rose, color: Palette.white }]}>
                      GIFT HAMPERS
                    </Text>
                    <Text style={styles.sectionTitle}>Curated Gift Sets</Text>
                  </View>
                  <Pressable
                    onPress={() =>
                      router.push({ pathname: '/(tabs)/shop', params: { category: 'gifting' } })
                    }
                    style={styles.seeAllPill}
                  >
                    <Text style={styles.seeAllText}>Explore →</Text>
                  </Pressable>
                </View>
                <ScrollView
                  horizontal
                  showsHorizontalScrollIndicator={false}
                  contentContainerStyle={styles.horizontalRail}
                >
                  {gifting.map((item) => (
                    <ProductCard key={item.id} product={item} width={166} />
                  ))}
                </ScrollView>
              </View>
            ) : null}
          </>
        )}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: Palette.paper,
  },
  scroll: {
    flex: 1,
  },
  scrollContent: {
    paddingBottom: TAB_BAR_INSET + Spacing.xl,
  },
  trustGrid: {
    flexDirection: 'row',
    marginHorizontal: Spacing.md,
    marginTop: Spacing.md,
    gap: Spacing.sm,
  },
  trustCard: {
    flex: 1,
    borderRadius: Radius.md,
    borderWidth: 1,
    paddingVertical: Spacing.sm + 2,
    paddingHorizontal: Spacing.xs + 2,
    alignItems: 'center',
  },
  trustTitle: {
    fontFamily: FontFamily.sansBold,
    fontSize: 10.5,
    textAlign: 'center',
  },
  trustSub: {
    fontFamily: FontFamily.sansMedium,
    fontSize: 9.5,
    marginTop: 1,
    textAlign: 'center',
  },
  campaignCard: {
    marginHorizontal: Spacing.md,
    marginTop: Spacing.md,
    borderRadius: Radius.lg,
    backgroundColor: Palette.terra,
    padding: Spacing.lg,
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.md,
    ...Shadow.elevated,
  },
  campaignText: {
    flex: 1,
    gap: 4,
  },
  campaignBadge: {
    alignSelf: 'flex-start',
    backgroundColor: 'rgba(255,255,255,0.22)',
    borderRadius: Radius.pill,
    paddingHorizontal: Spacing.sm,
    paddingVertical: 2,
  },
  campaignBadgeText: {
    fontFamily: FontFamily.sansBold,
    fontSize: 9.5,
    letterSpacing: 1,
    color: Palette.white,
  },
  campaignTitle: {
    fontFamily: FontFamily.serifBold,
    fontSize: 21,
    color: Palette.white,
  },
  campaignBody: {
    fontFamily: FontFamily.sans,
    fontSize: 12,
    lineHeight: 16,
    color: 'rgba(255,255,255,0.92)',
  },
  campaignCta: {
    backgroundColor: Palette.white,
    borderRadius: Radius.sm,
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.sm + 2,
  },
  campaignCtaText: {
    fontFamily: FontFamily.sansBold,
    fontSize: 11.5,
    color: Palette.terra,
  },
  dealsSection: {
    marginTop: Spacing.md,
    marginHorizontal: Spacing.md,
    borderRadius: Radius.lg,
    backgroundColor: '#FFF7ED',
    borderWidth: 1,
    borderColor: Palette.amberBorder,
    paddingVertical: Spacing.md,
  },
  arrivalsSection: {
    marginTop: Spacing.md,
    marginHorizontal: Spacing.md,
    borderRadius: Radius.lg,
    backgroundColor: '#EEF2FF',
    borderWidth: 1,
    borderColor: '#C7D2FE',
    paddingVertical: Spacing.md,
  },
  regionsBand: {
    marginTop: Spacing.md,
    backgroundColor: Palette.white,
    paddingVertical: Spacing.md,
    borderTopWidth: 1,
    borderBottomWidth: 1,
    borderColor: Palette.sand,
  },
  makersSection: {
    marginTop: Spacing.md,
    backgroundColor: Palette.white,
    paddingVertical: Spacing.md,
    borderTopWidth: 1,
    borderBottomWidth: 1,
    borderColor: Palette.sand,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: Spacing.md,
    marginBottom: Spacing.md,
  },
  pillEyebrow: {
    alignSelf: 'flex-start',
    fontFamily: FontFamily.sansBold,
    fontSize: 9.5,
    letterSpacing: 1.2,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: Radius.pill,
    overflow: 'hidden',
    marginBottom: 4,
  },
  sectionTitle: {
    fontFamily: FontFamily.serifBold,
    fontSize: 22,
    color: Palette.forest,
  },
  seeAllPill: {
    backgroundColor: Palette.forestTeal,
    borderRadius: Radius.pill,
    paddingHorizontal: Spacing.md,
    paddingVertical: 6,
  },
  seeAllText: {
    fontFamily: FontFamily.sansBold,
    fontSize: 11.5,
    color: Palette.white,
  },
  linkMore: {
    fontFamily: FontFamily.sansBold,
    fontSize: 12.5,
    color: Palette.forestTeal,
  },
  horizontalRail: {
    paddingHorizontal: Spacing.md,
    gap: Spacing.sm + 2,
  },
  regionsScroll: {
    paddingHorizontal: Spacing.md,
    gap: Spacing.sm,
  },
  regionTile: {
    paddingHorizontal: Spacing.lg,
    paddingVertical: Spacing.sm + 2,
    borderRadius: Radius.pill,
    borderWidth: 1,
    borderColor: 'rgba(15, 23, 42, 0.08)',
  },
  regionTileText: {
    fontFamily: FontFamily.sansBold,
    fontSize: 12.5,
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    paddingHorizontal: Spacing.md,
    gap: Spacing.sm + 2,
  },
  gridCell: {
    width: '48.5%',
  },
  makerCard: {
    width: 210,
    borderRadius: Radius.md,
    backgroundColor: Palette.white,
    borderWidth: 1,
    borderColor: Palette.sand,
    overflow: 'hidden',
    ...Shadow.card,
  },
  makerImage: {
    width: '100%',
    height: 118,
    backgroundColor: Palette.paperWarm,
  },
  makerBody: {
    padding: Spacing.md,
    gap: 2,
  },
  makerRegion: {
    fontFamily: FontFamily.sansBold,
    fontSize: 9.5,
    letterSpacing: 1,
    textTransform: 'uppercase',
    color: Palette.forestTeal,
  },
  makerName: {
    fontFamily: FontFamily.serifSemi,
    fontSize: 18,
    color: Palette.forest,
  },
  makerTagline: {
    fontFamily: FontFamily.sans,
    fontSize: 11.5,
    lineHeight: 16,
    color: Palette.muted,
  },
  pressed: {
    opacity: 0.88,
  },
});
