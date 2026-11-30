import { Image } from 'expo-image';
import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import {
  FlatList,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { BrandHeader } from '@/components/BrandHeader';
import { ProductCard } from '@/components/ProductCard';
import { EmptyState, ErrorState, LoadingState } from '@/components/ScreenStates';
import { useMakerDetail, useMakers } from '@/hooks/useDearHills';
import { FontFamily, Palette, Radius, Shadow, Spacing } from '@/theme';
import { BrandAssets } from '@/utils/brandAssets';
import { resolveMediaUrl } from '@/utils/api';

const VALLEY_FILTERS = [
  'All Regions',
  'Kullu',
  'Kangra',
  'Kinnaur',
  'Lahaul and Spiti',
  'Chamba',
  'Shimla',
];

export function MakersListScreen() {
  const [region, setRegion] = useState('All Regions');
  const makersQuery = useMakers({
    region: region === 'All Regions' ? undefined : region,
  });
  const makers = makersQuery.data?.makers ?? [];

  return (
    <View style={styles.screen}>
      <BrandHeader showSearchBar={false} showBack title="Himalayan Makers" />

      <View style={styles.filterBar}>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.filterScroll}>
          {VALLEY_FILTERS.map((val) => {
            const active = region === val;
            return (
              <Pressable
                key={val}
                onPress={() => setRegion(val)}
                style={[styles.chip, active && styles.chipActive]}
              >
                <Text style={[styles.chipText, active && styles.chipTextActive]}>{val}</Text>
              </Pressable>
            );
          })}
        </ScrollView>
      </View>

      {makersQuery.isLoading && makers.length === 0 ? (
        <LoadingState label="Visiting artisan workshops…" />
      ) : makersQuery.isError && makers.length === 0 ? (
        <ErrorState
          message={makersQuery.error instanceof Error ? makersQuery.error.message : undefined}
          onRetry={() => void makersQuery.refetch()}
        />
      ) : (
        <FlatList
          data={makers}
          keyExtractor={(item) => item.id}
          contentContainerStyle={styles.listContent}
          ListEmptyComponent={
            <EmptyState
              title="No makers matched"
              message="Try clearing the valley filter to explore all verified Himalayan makers."
              actionLabel="Show all makers"
              onAction={() => setRegion('All Regions')}
            />
          }
          renderItem={({ item }) => {
            const img = resolveMediaUrl(item.imageUrl);
            return (
              <Pressable
                onPress={() =>
                  router.push({
                    pathname: '/makers/[slug]',
                    params: { slug: item.slug },
                  })
                }
                style={styles.card}
              >
                <Image
                  source={img ? { uri: img } : BrandAssets.heroVillage}
                  style={styles.cardImage}
                  contentFit="cover"
                />
                <View style={styles.cardBody}>
                  <View style={styles.cardTopRow}>
                    <Text style={styles.region}>{item.region || 'Indian Himalayas'}</Text>
                    <Text style={styles.countBadge}>{item.productCount} listings</Text>
                  </View>
                  <Text style={styles.name}>{item.name}</Text>
                  <Text numberOfLines={2} style={styles.tagline}>
                    {item.tagline || `${item.productCount} authentic listings`}
                  </Text>
                </View>
              </Pressable>
            );
          }}
        />
      )}
    </View>
  );
}

export function MakerDetailScreen() {
  const { slug } = useLocalSearchParams<{ slug: string }>();
  const makerQuery = useMakerDetail(slug);
  const seller = makerQuery.data?.seller;
  const products = makerQuery.data?.products?.items ?? [];

  return (
    <View style={styles.screen}>
      <BrandHeader showSearchBar={false} showBack title={seller?.name || 'Workshop'} />

      {makerQuery.isLoading && !seller ? (
        <LoadingState label="Opening maker storefront…" />
      ) : makerQuery.isError || !seller ? (
        <ErrorState
          message={makerQuery.error instanceof Error ? makerQuery.error.message : undefined}
          onRetry={() => void makerQuery.refetch()}
        />
      ) : (
        <ScrollView contentContainerStyle={styles.detailContent}>
          <View style={styles.heroCard}>
            <View style={styles.verifiedRow}>
              <Text style={styles.region}>{seller.region || 'Indian Himalayas'}</Text>
              <Text style={styles.verifiedTag}>✓ Verified Workshop</Text>
            </View>
            <Text style={styles.detailTitle}>{seller.name}</Text>
            {seller.tagline ? <Text style={styles.detailTag}>{seller.tagline}</Text> : null}
            {seller.story ? <Text style={styles.story}>{seller.story}</Text> : null}
          </View>

          <Text style={styles.productsHeading}>Listings from {seller.name}</Text>
          <View style={styles.grid}>
            {products.map((item) => (
              <View key={item.id} style={styles.gridCell}>
                <ProductCard product={item} />
              </View>
            ))}
          </View>
        </ScrollView>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: Palette.paper,
  },
  filterBar: {
    backgroundColor: Palette.white,
    borderBottomWidth: 1,
    borderBottomColor: Palette.sand,
    paddingVertical: Spacing.sm,
  },
  filterScroll: {
    paddingHorizontal: Spacing.md,
    gap: Spacing.sm,
  },
  chip: {
    minHeight: 36,
    paddingHorizontal: Spacing.md,
    borderRadius: Radius.pill,
    borderWidth: 1,
    borderColor: Palette.sandBorder,
    backgroundColor: Palette.surfaceMuted,
    alignItems: 'center',
    justifyContent: 'center',
  },
  chipActive: {
    backgroundColor: Palette.forestTeal,
    borderColor: Palette.forestTeal,
  },
  chipText: {
    fontFamily: FontFamily.sansSemi,
    fontSize: 12,
    color: Palette.forest,
  },
  chipTextActive: {
    color: Palette.white,
  },
  listContent: {
    padding: Spacing.md,
    gap: Spacing.md,
  },
  card: {
    backgroundColor: Palette.white,
    borderRadius: Radius.md,
    borderWidth: 1,
    borderColor: Palette.sand,
    overflow: 'hidden',
    ...Shadow.card,
  },
  cardImage: {
    width: '100%',
    height: 156,
    backgroundColor: Palette.paperWarm,
  },
  cardBody: {
    padding: Spacing.md,
    gap: 4,
  },
  cardTopRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  region: {
    fontFamily: FontFamily.sansBold,
    fontSize: 10,
    letterSpacing: 1.1,
    textTransform: 'uppercase',
    color: Palette.forestTeal,
  },
  countBadge: {
    fontFamily: FontFamily.sansBold,
    fontSize: 10,
    color: Palette.amberText,
    backgroundColor: Palette.amberSoft,
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: Radius.pill,
    overflow: 'hidden',
  },
  name: {
    fontFamily: FontFamily.serifBold,
    fontSize: 22,
    color: Palette.forest,
  },
  tagline: {
    fontFamily: FontFamily.sans,
    fontSize: 12.5,
    lineHeight: 18,
    color: Palette.muted,
  },
  detailContent: {
    padding: Spacing.md,
    gap: Spacing.lg,
  },
  heroCard: {
    backgroundColor: Palette.white,
    borderRadius: Radius.lg,
    borderWidth: 1,
    borderColor: Palette.sand,
    padding: Spacing.lg,
    gap: Spacing.sm,
    ...Shadow.card,
  },
  verifiedRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  verifiedTag: {
    fontFamily: FontFamily.sansBold,
    fontSize: 10.5,
    color: Palette.success,
    backgroundColor: Palette.successSoft,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: Radius.pill,
    overflow: 'hidden',
  },
  detailTitle: {
    fontFamily: FontFamily.serifBold,
    fontSize: 27,
    color: Palette.forest,
  },
  detailTag: {
    fontFamily: FontFamily.serifItalic,
    fontSize: 16.5,
    color: Palette.forestTeal,
  },
  story: {
    fontFamily: FontFamily.sans,
    fontSize: 13.5,
    lineHeight: 21,
    color: Palette.muted,
  },
  productsHeading: {
    fontFamily: FontFamily.serifBold,
    fontSize: 22,
    color: Palette.forest,
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Spacing.sm + 2,
  },
  gridCell: {
    width: '48.5%',
  },
});
