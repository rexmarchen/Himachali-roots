import { useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import {
  FlatList,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { BrandHeader } from '@/components/BrandHeader';
import { ProductCard } from '@/components/ProductCard';
import { EmptyState, ErrorState, LoadingState } from '@/components/ScreenStates';
import { useCategories, useProducts } from '@/hooks/useDearHills';
import { FontFamily, Palette, Radius, Spacing, TAB_BAR_INSET } from '@/theme';

const SORT_OPTIONS = [
  { value: 'relevance', label: 'Featured' },
  { value: 'newest', label: 'Newest' },
  { value: 'price_asc', label: 'Price: Low' },
  { value: 'price_desc', label: 'Price: High' },
  { value: 'popular', label: 'Popular' },
] as const;

const REGION_CHIPS = [
  'Himachal Pradesh',
  'Uttarakhand',
  'Jammu & Kashmir',
  'Ladakh',
  'Sikkim',
  'Darjeeling',
];

type SortValue = (typeof SORT_OPTIONS)[number]['value'];

export function ShopScreen() {
  const params = useLocalSearchParams<{
    category?: string;
    region?: string;
    giTagged?: string;
    sort?: SortValue;
  }>();
  const [selectedCategory, setSelectedCategory] = useState<string>(params.category ?? '');
  const [selectedRegion, setSelectedRegion] = useState<string>(params.region ?? '');
  const [giTagged, setGiTagged] = useState<boolean>(params.giTagged === 'true');
  const [inStock, setInStock] = useState<boolean>(false);
  const [sort, setSort] = useState<SortValue>(params.sort ?? 'relevance');

  useEffect(() => {
    if (typeof params.category === 'string') setSelectedCategory(params.category);
    if (typeof params.region === 'string') setSelectedRegion(params.region);
    if (typeof params.giTagged === 'string') setGiTagged(params.giTagged === 'true');
    if (params.sort) setSort(params.sort);
  }, [params.category, params.region, params.giTagged, params.sort]);

  const categoriesQuery = useCategories();
  const productsQuery = useProducts({
    category: selectedCategory || undefined,
    region: selectedRegion || undefined,
    giTagged: giTagged || undefined,
    inStock: inStock || undefined,
    sort,
    pageSize: 30,
  });

  const categories = categoriesQuery.data?.categories ?? [];
  const items = productsQuery.data?.items ?? [];
  const hasActiveFilters = Boolean(selectedCategory || selectedRegion || giTagged || inStock || sort !== 'relevance');

  const resetAll = () => {
    setSelectedCategory('');
    setSelectedRegion('');
    setGiTagged(false);
    setInStock(false);
    setSort('relevance');
  };

  return (
    <View style={styles.screen}>
      <BrandHeader showSearchBar />

      <View style={styles.filtersBar}>
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.chipsScroll}
        >
          <Pressable
            onPress={() => setSelectedCategory('')}
            style={[styles.chip, !selectedCategory && styles.chipActive]}
          >
            <Text style={[styles.chipText, !selectedCategory && styles.chipTextActive]}>
              All Shelves
            </Text>
          </Pressable>
          {categories.map((cat) => {
            const active = selectedCategory === cat.slug;
            return (
              <Pressable
                key={cat.id}
                onPress={() => setSelectedCategory(active ? '' : cat.slug)}
                style={[styles.chip, active && styles.chipActive]}
              >
                <Text style={[styles.chipText, active && styles.chipTextActive]}>{cat.name}</Text>
              </Pressable>
            );
          })}
        </ScrollView>

        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.sortScroll}
        >
          <Pressable
            onPress={() => setGiTagged((v) => !v)}
            style={[styles.toggleChip, giTagged && styles.giChipActive]}
          >
            <Text style={[styles.toggleText, giTagged && styles.toggleTextWhite]}>
              ✓ GI Tagged
            </Text>
          </Pressable>

          <Pressable
            onPress={() => setInStock((v) => !v)}
            style={[styles.toggleChip, inStock && styles.stockChipActive]}
          >
            <Text style={[styles.toggleText, inStock && styles.stockTextDark]}>
              In Stock
            </Text>
          </Pressable>

          {SORT_OPTIONS.map((opt) => {
            const active = sort === opt.value;
            return (
              <Pressable
                key={opt.value}
                onPress={() => setSort(opt.value)}
                style={[styles.sortChip, active && styles.sortChipActive]}
              >
                <Text style={[styles.sortText, active && styles.sortTextActive]}>{opt.label}</Text>
              </Pressable>
            );
          })}

          {REGION_CHIPS.map((reg) => {
            const active = selectedRegion.toLowerCase() === reg.toLowerCase();
            return (
              <Pressable
                key={reg}
                onPress={() => setSelectedRegion(active ? '' : reg)}
                style={[styles.sortChip, active && styles.regionChipActive]}
              >
                <Text style={[styles.sortText, active && styles.regionTextActive]}>📍 {reg}</Text>
              </Pressable>
            );
          })}
        </ScrollView>
      </View>

      {productsQuery.isLoading && items.length === 0 ? (
        <LoadingState label="Fetching Dear Hills catalogue…" />
      ) : productsQuery.isError && items.length === 0 ? (
        <ErrorState
          message={productsQuery.error instanceof Error ? productsQuery.error.message : undefined}
          onRetry={() => void productsQuery.refetch()}
        />
      ) : (
        <FlatList
          data={items}
          numColumns={2}
          keyExtractor={(item) => item.id}
          columnWrapperStyle={styles.columnWrap}
          contentContainerStyle={styles.listContent}
          showsVerticalScrollIndicator={false}
          refreshControl={
            <RefreshControl
              refreshing={productsQuery.isRefetching}
              onRefresh={() => void productsQuery.refetch()}
              tintColor={Palette.forestTeal}
              colors={[Palette.forestTeal]}
            />
          }
          ListHeaderComponent={
            <View style={styles.metaBar}>
              <Text style={styles.resultCount}>
                {productsQuery.data?.total ?? items.length} handcrafted item
                {(productsQuery.data?.total ?? items.length) === 1 ? '' : 's'}
                {selectedRegion ? ` in ${selectedRegion}` : ''}
              </Text>
              {hasActiveFilters ? (
                <Pressable onPress={resetAll} style={styles.clearBtn}>
                  <Text style={styles.clearText}>Clear all ✕</Text>
                </Pressable>
              ) : null}
            </View>
          }
          ListEmptyComponent={
            <EmptyState
              title="No products match those filters"
              message="Try clearing filters or browsing all Himalayan categories."
              actionLabel="Show all products"
              onAction={resetAll}
            />
          }
          renderItem={({ item }) => <ProductCard product={item} />}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: Palette.paper,
  },
  filtersBar: {
    backgroundColor: Palette.white,
    borderBottomWidth: 1,
    borderBottomColor: Palette.sand,
    paddingVertical: Spacing.sm + 2,
    gap: Spacing.sm,
  },
  chipsScroll: {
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
  sortScroll: {
    paddingHorizontal: Spacing.md,
    gap: Spacing.sm,
  },
  toggleChip: {
    minHeight: 32,
    paddingHorizontal: Spacing.md,
    borderRadius: Radius.pill,
    borderWidth: 1,
    borderColor: Palette.sandBorder,
    backgroundColor: Palette.white,
    alignItems: 'center',
    justifyContent: 'center',
  },
  giChipActive: {
    backgroundColor: Palette.successBright,
    borderColor: Palette.successBright,
  },
  stockChipActive: {
    backgroundColor: Palette.amber,
    borderColor: Palette.amber,
  },
  toggleText: {
    fontFamily: FontFamily.sansBold,
    fontSize: 11.5,
    color: Palette.forest,
  },
  toggleTextWhite: {
    color: Palette.white,
  },
  stockTextDark: {
    color: Palette.forest,
  },
  sortChip: {
    minHeight: 32,
    paddingHorizontal: Spacing.md,
    borderRadius: Radius.pill,
    backgroundColor: Palette.paperWarm,
    alignItems: 'center',
    justifyContent: 'center',
  },
  sortChipActive: {
    backgroundColor: Palette.indigoSoft,
    borderWidth: 1,
    borderColor: Palette.indigo,
  },
  regionChipActive: {
    backgroundColor: Palette.amberSoft,
    borderWidth: 1,
    borderColor: Palette.amber,
  },
  sortText: {
    fontFamily: FontFamily.sansMedium,
    fontSize: 11.5,
    color: Palette.muted,
  },
  sortTextActive: {
    color: Palette.indigo,
    fontFamily: FontFamily.sansBold,
  },
  regionTextActive: {
    color: Palette.amberText,
    fontFamily: FontFamily.sansBold,
  },
  listContent: {
    padding: Spacing.md,
    paddingBottom: TAB_BAR_INSET + Spacing.xl,
    gap: Spacing.sm + 2,
  },
  columnWrap: {
    gap: Spacing.sm + 2,
  },
  metaBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 2,
  },
  resultCount: {
    fontFamily: FontFamily.sansSemi,
    fontSize: 12,
    color: Palette.muted,
  },
  clearBtn: {
    backgroundColor: Palette.roseSoft,
    paddingHorizontal: Spacing.sm + 2,
    paddingVertical: 4,
    borderRadius: Radius.pill,
  },
  clearText: {
    fontFamily: FontFamily.sansBold,
    fontSize: 11,
    color: Palette.rose,
  },
});
