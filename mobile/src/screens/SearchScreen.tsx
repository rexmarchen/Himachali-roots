import { router } from 'expo-router';
import { SymbolView } from 'expo-symbols';
import { useState } from 'react';
import {
  FlatList,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { BrandHeader } from '@/components/BrandHeader';
import { ProductCard } from '@/components/ProductCard';
import { EmptyState, ErrorState, LoadingState } from '@/components/ScreenStates';
import { useProducts } from '@/hooks/useDearHills';
import { FontFamily, Palette, Radius, Spacing, TAB_BAR_INSET } from '@/theme';

const POPULAR_KEYWORDS = [
  'Himalayan Honey',
  'Kangra Tea',
  'Kinnauri Shawl',
  'Pashmina',
  'Apricot Oil',
  'Chamba Rajma',
  'Kullu Cap',
  'Walnuts',
];

const QUICK_REGIONS = [
  'Himachal Pradesh',
  'Ladakh',
  'Kashmir',
  'Uttarakhand',
  'Sikkim',
  'Darjeeling',
];

export function SearchScreen() {
  const [queryText, setQueryText] = useState('');
  const [submitted, setSubmitted] = useState('');
  const [recent, setRecent] = useState<string[]>(['Kangra Tea', 'Wild Honey']);

  const productsQuery = useProducts({
    q: submitted.trim() || undefined,
    pageSize: 24,
  }, submitted.trim().length > 0);

  const runSearch = (term: string) => {
    const cleaned = term.trim();
    setQueryText(cleaned);
    setSubmitted(cleaned);
    if (cleaned) {
      setRecent((prev) => [cleaned, ...prev.filter((item) => item.toLowerCase() !== cleaned.toLowerCase())].slice(0, 6));
    }
  };

  const items = productsQuery.data?.items ?? [];

  return (
    <View style={styles.screen}>
      <BrandHeader showSearchBar={false} title="Search" />

      <View style={styles.searchBoxWrap}>
        <View style={styles.inputRow}>
          <SymbolView
            name={{ ios: 'magnifyingglass', android: 'search', web: 'search' }}
            size={18}
            tintColor={Palette.forestTeal}
          />
          <TextInput
            value={queryText}
            onChangeText={setQueryText}
            onSubmitEditing={() => runSearch(queryText)}
            placeholder="Search honey, shawls, Kangra tea, walnuts…"
            placeholderTextColor={Palette.muted}
            returnKeyType="search"
            autoCapitalize="none"
            autoCorrect={false}
            style={styles.input}
          />
          {queryText.length > 0 ? (
            <Pressable
              onPress={() => {
                setQueryText('');
                setSubmitted('');
              }}
              hitSlop={10}
              accessibilityLabel="Clear search"
            >
              <SymbolView
                name={{ ios: 'xmark.circle.fill', android: 'cancel', web: 'cancel' }}
                size={18}
                tintColor={Palette.muted}
              />
            </Pressable>
          ) : null}
        </View>
      </View>

      {!submitted.trim() ? (
        <ScrollView contentContainerStyle={styles.discoverWrap} keyboardShouldPersistTaps="handled">
          {recent.length > 0 ? (
            <View style={styles.block}>
              <Text style={styles.blockTitle}>Recent Searches</Text>
              <View style={styles.tags}>
                {recent.map((term) => (
                  <Pressable key={term} onPress={() => runSearch(term)} style={styles.tag}>
                    <Text style={styles.tagText}>🕒 {term}</Text>
                  </Pressable>
                ))}
              </View>
            </View>
          ) : null}

          <View style={styles.block}>
            <Text style={styles.blockTitle}>Trending Across the Himalayas</Text>
            <View style={styles.tags}>
              {POPULAR_KEYWORDS.map((term) => (
                <Pressable key={term} onPress={() => runSearch(term)} style={styles.popularTag}>
                  <Text style={styles.popularText}>{term}</Text>
                </Pressable>
              ))}
            </View>
          </View>

          <View style={styles.block}>
            <Text style={styles.blockTitle}>Browse by Origin Region</Text>
            <View style={styles.tags}>
              {QUICK_REGIONS.map((region) => (
                <Pressable
                  key={region}
                  onPress={() =>
                    router.push({ pathname: '/(tabs)/shop', params: { region } })
                  }
                  style={styles.regionTag}
                >
                  <Text style={styles.regionTagText}>📍 {region}</Text>
                </Pressable>
              ))}
              <Pressable
                onPress={() =>
                  router.push({ pathname: '/(tabs)/shop', params: { giTagged: 'true' } })
                }
                style={styles.giTag}
              >
                <Text style={styles.giTagText}>✓ Verified GI Products</Text>
              </Pressable>
            </View>
          </View>
        </ScrollView>
      ) : productsQuery.isLoading && items.length === 0 ? (
        <LoadingState label={`Searching "${submitted}"…`} />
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
          ListHeaderComponent={
            <Text style={styles.resultHeader}>
              {productsQuery.data?.total ?? items.length} results for “{submitted}”
            </Text>
          }
          ListEmptyComponent={
            <EmptyState
              title="No crafts matched"
              message="Try a simpler mountain keyword like honey, tea, shawl or walnut."
              actionLabel="Reset search"
              onAction={() => {
                setQueryText('');
                setSubmitted('');
              }}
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
  searchBoxWrap: {
    backgroundColor: Palette.white,
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.md,
    borderBottomWidth: 1,
    borderBottomColor: Palette.sand,
  },
  inputRow: {
    height: 46,
    borderRadius: Radius.md,
    backgroundColor: Palette.surfaceMuted,
    borderWidth: 1.5,
    borderColor: Palette.forestTeal,
    paddingHorizontal: Spacing.md,
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
  },
  input: {
    flex: 1,
    fontFamily: FontFamily.sansMedium,
    fontSize: 14.5,
    color: Palette.forest,
  },
  discoverWrap: {
    padding: Spacing.lg,
    gap: Spacing.xl,
    paddingBottom: TAB_BAR_INSET + Spacing.xl,
  },
  block: {
    gap: Spacing.md,
  },
  blockTitle: {
    fontFamily: FontFamily.serifBold,
    fontSize: 20,
    color: Palette.forest,
  },
  tags: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Spacing.sm,
  },
  tag: {
    minHeight: 38,
    paddingHorizontal: Spacing.md,
    borderRadius: Radius.pill,
    borderWidth: 1,
    borderColor: Palette.sandBorder,
    backgroundColor: Palette.white,
    justifyContent: 'center',
  },
  tagText: {
    fontFamily: FontFamily.sansMedium,
    fontSize: 12.5,
    color: Palette.forest,
  },
  popularTag: {
    minHeight: 38,
    paddingHorizontal: Spacing.md,
    borderRadius: Radius.pill,
    backgroundColor: Palette.amberSoft,
    borderWidth: 1,
    borderColor: Palette.amberBorder,
    justifyContent: 'center',
  },
  popularText: {
    fontFamily: FontFamily.sansBold,
    fontSize: 12.5,
    color: Palette.amberText,
  },
  regionTag: {
    minHeight: 38,
    paddingHorizontal: Spacing.md,
    borderRadius: Radius.pill,
    backgroundColor: Palette.indigoSoft,
    borderWidth: 1,
    borderColor: '#C7D2FE',
    justifyContent: 'center',
  },
  regionTagText: {
    fontFamily: FontFamily.sansBold,
    fontSize: 12.5,
    color: Palette.indigo,
  },
  giTag: {
    minHeight: 38,
    paddingHorizontal: Spacing.md,
    borderRadius: Radius.pill,
    backgroundColor: Palette.successSoft,
    borderWidth: 1,
    borderColor: '#BBF7D0',
    justifyContent: 'center',
  },
  giTagText: {
    fontFamily: FontFamily.sansBold,
    fontSize: 12.5,
    color: Palette.success,
  },
  listContent: {
    padding: Spacing.md,
    paddingBottom: TAB_BAR_INSET + Spacing.xl,
    gap: Spacing.sm + 2,
  },
  columnWrap: {
    gap: Spacing.sm + 2,
  },
  resultHeader: {
    fontFamily: FontFamily.sansSemi,
    fontSize: 12.5,
    color: Palette.muted,
  },
});
