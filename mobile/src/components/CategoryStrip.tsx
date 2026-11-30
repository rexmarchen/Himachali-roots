import { Image, type ImageSource } from 'expo-image';
import { router } from 'expo-router';
import { FlatList, Pressable, StyleSheet, Text, View } from 'react-native';
import type { Category } from '@/types/api';
import { FontFamily, Palette, Radius, Spacing } from '@/theme';
import { BrandAssets } from '@/utils/brandAssets';
import { resolveMediaUrl } from '@/utils/api';

const FALLBACK_IMAGES: Record<string, ImageSource> = {
  honey: BrandAssets.catHoney,
  'himalayan-honey': BrandAssets.catHoney,
  'pantry-and-preserves': BrandAssets.catHoney,
  tea: BrandAssets.catTea,
  'kangra-tea': BrandAssets.catTea,
  'tea-and-infusions': BrandAssets.catTea,
  wool: BrandAssets.catWool,
  'handloom-wool': BrandAssets.catWool,
  'shawls-and-weaves': BrandAssets.catWool,
  food: BrandAssets.catFoods,
  'pahadi-foods': BrandAssets.catFoods,
  fruits: BrandAssets.catFruits,
  'fruits-and-fresh-produce': BrandAssets.catFruits,
  crafts: BrandAssets.catCrafts,
  'crafts-and-handicrafts': BrandAssets.catCrafts,
};

const RING_COLORS = ['#10B981', '#F59E0B', '#F97316', '#06B6D4', '#EC4899', '#6366F1'];

const DEFAULT_CATEGORIES: Category[] = [
  { id: 'c1', name: 'Shawls', slug: 'shawls-and-weaves', description: null, parentId: null, imageUrl: null },
  { id: 'c2', name: 'Kangra Tea', slug: 'tea-and-infusions', description: null, parentId: null, imageUrl: null },
  { id: 'c3', name: 'Wild Honey', slug: 'pantry-and-preserves', description: null, parentId: null, imageUrl: null },
  { id: 'c4', name: 'Orchards', slug: 'fruits-and-fresh-produce', description: null, parentId: null, imageUrl: null },
  { id: 'c5', name: 'Crafts', slug: 'crafts-and-handicrafts', description: null, parentId: null, imageUrl: null },
  { id: 'c6', name: 'Dry Fruits', slug: 'dry-fruit-and-nuts', description: null, parentId: null, imageUrl: null },
];

function pickFallback(slug: string, name: string): ImageSource {
  const key = slug.toLowerCase();
  if (FALLBACK_IMAGES[key]) return FALLBACK_IMAGES[key];
  const lower = name.toLowerCase();
  if (lower.includes('honey') || lower.includes('pantry')) return BrandAssets.catHoney;
  if (lower.includes('tea')) return BrandAssets.catTea;
  if (lower.includes('wool') || lower.includes('shawl') || lower.includes('loom') || lower.includes('knit')) {
    return BrandAssets.catWool;
  }
  if (lower.includes('fruit') || lower.includes('apple') || lower.includes('apricot')) {
    return BrandAssets.catFruits;
  }
  if (lower.includes('craft') || lower.includes('cap')) return BrandAssets.catCrafts;
  return BrandAssets.catFoods;
}

export function CategoryStrip({ categories }: { categories?: Category[] }) {
  const live = categories && categories.length > 0 ? categories.filter((c) => (c.productCount ?? 1) > 0) : DEFAULT_CATEGORIES;
  const items: Array<{ id: string; name: string; slug: string; imageUrl: string | null; isGi?: boolean }> = [
    { id: 'gi-special', name: 'GI Tagged', slug: '__gi__', imageUrl: null, isGi: true },
    ...live,
  ];

  return (
    <View style={styles.section}>
      <FlatList
        data={items}
        horizontal
        showsHorizontalScrollIndicator={false}
        keyExtractor={(item) => item.id}
        contentContainerStyle={styles.listContent}
        renderItem={({ item, index }) => {
          const remoteUrl = resolveMediaUrl(item.imageUrl);
          const ringColor = item.isGi ? Palette.successBright : RING_COLORS[index % RING_COLORS.length];
          return (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={`Browse ${item.name}`}
              onPress={() =>
                item.isGi
                  ? router.push({ pathname: '/(tabs)/shop', params: { giTagged: 'true' } })
                  : router.push({ pathname: '/(tabs)/shop', params: { category: item.slug } })
              }
              style={({ pressed }) => [styles.tile, pressed && styles.pressed]}
            >
              <View style={[styles.avatarRing, { borderColor: ringColor }]}>
                <Image
                  source={
                    item.isGi
                      ? BrandAssets.catWool
                      : remoteUrl
                        ? { uri: remoteUrl }
                        : pickFallback(item.slug, item.name)
                  }
                  style={styles.avatarImage}
                  contentFit="cover"
                  transition={200}
                />
                {item.isGi ? (
                  <View style={styles.giMiniPill}>
                    <Text style={styles.giMiniText}>✓ GI</Text>
                  </View>
                ) : null}
              </View>
              <Text numberOfLines={2} style={styles.label}>
                {item.name}
              </Text>
            </Pressable>
          );
        }}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  section: {
    backgroundColor: Palette.white,
    paddingVertical: Spacing.md,
    borderBottomWidth: 1,
    borderBottomColor: Palette.sand,
  },
  listContent: {
    paddingHorizontal: Spacing.lg,
    gap: Spacing.md,
  },
  tile: {
    width: 70,
    alignItems: 'center',
    gap: 6,
  },
  avatarRing: {
    width: 62,
    height: 62,
    borderRadius: 18,
    borderWidth: 2,
    padding: 2,
    backgroundColor: Palette.white,
    position: 'relative',
  },
  avatarImage: {
    width: '100%',
    height: '100%',
    borderRadius: 14,
  },
  giMiniPill: {
    position: 'absolute',
    bottom: -4,
    alignSelf: 'center',
    backgroundColor: Palette.successBright,
    paddingHorizontal: 6,
    paddingVertical: 1,
    borderRadius: Radius.pill,
  },
  giMiniText: {
    fontFamily: FontFamily.sansBold,
    fontSize: 8.5,
    color: Palette.white,
  },
  label: {
    fontFamily: FontFamily.sansSemi,
    fontSize: 11,
    lineHeight: 14,
    textAlign: 'center',
    color: Palette.forest,
  },
  pressed: {
    opacity: 0.8,
  },
});
