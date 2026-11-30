import { Image, type ImageSource } from 'expo-image';
import { router } from 'expo-router';
import { useEffect, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { FontFamily, Palette, Radius, Shadow, Spacing } from '@/theme';
import { BrandAssets } from '@/utils/brandAssets';

interface HeroSlide {
  id: string;
  place: string;
  source: ImageSource;
}

const SLIDES: HeroSlide[] = [
  {
    id: 'sunrise',
    place: 'Kullu, Spiti & Garhwal Valleys',
    source: BrandAssets.heroSunrise,
  },
  {
    id: 'orchard',
    place: 'Kinnaur & Kangra Foothills',
    source: BrandAssets.heroOrchard,
  },
  {
    id: 'village',
    place: 'Ladakh, Sikkim & Darjeeling Hills',
    source: BrandAssets.heroVillage,
  },
];

export function HeroCarousel() {
  const [active, setActive] = useState(0);

  useEffect(() => {
    const timer = setInterval(() => {
      setActive((prev) => (prev + 1) % SLIDES.length);
    }, 5500);
    return () => clearInterval(timer);
  }, []);

  const current = SLIDES[active];

  return (
    <View style={styles.container}>
      <Image source={current.source} style={styles.image} contentFit="cover" transition={400} />
      <View style={styles.scrim} />

      <View style={styles.content}>
        <View style={styles.pill}>
          <View style={styles.pillDot} />
          <Text style={styles.pillText}>INDIAN HIMALAYAN ARTISANS</Text>
        </View>

        <Text style={styles.headline}>
          Handcrafted in the Hills,{' '}
          <Text style={styles.headlineItalic}>Delivered Pure.</Text>
        </Text>

        <Text numberOfLines={2} style={styles.description}>
          GI shawls, wild honey, Kangra tea &amp; organic produce directly from makers.
        </Text>

        <View style={styles.ctaRow}>
          <Pressable
            accessibilityRole="button"
            onPress={() => router.push('/(tabs)/shop')}
            style={({ pressed }) => [styles.primaryBtn, pressed && styles.pressed]}
          >
            <Text style={styles.primaryBtnText}>Shop Now →</Text>
          </Pressable>

          <Pressable
            accessibilityRole="button"
            onPress={() => router.push('/makers')}
            style={({ pressed }) => [styles.secondaryBtn, pressed && styles.pressed]}
          >
            <Text style={styles.secondaryBtnText}>Meet Makers</Text>
          </Pressable>
        </View>

        <View style={styles.footerRow}>
          <Text numberOfLines={1} style={styles.placeLabel}>
            {current.place}
          </Text>
          <View style={styles.dots}>
            {SLIDES.map((slide, index) => (
              <Pressable
                key={slide.id}
                accessibilityRole="button"
                accessibilityLabel={`Show slide ${index + 1}: ${slide.place}`}
                onPress={() => setActive(index)}
                hitSlop={10}
                style={[styles.dot, index === active && styles.dotActive]}
              />
            ))}
          </View>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    marginHorizontal: Spacing.md,
    marginTop: Spacing.md,
    borderRadius: Radius.lg,
    overflow: 'hidden',
    backgroundColor: Palette.forestDeep,
    minHeight: 236,
    justifyContent: 'flex-end',
    ...Shadow.elevated,
  },
  image: {
    position: 'absolute',
    inset: 0,
  },
  scrim: {
    position: 'absolute',
    inset: 0,
    backgroundColor: 'rgba(9, 52, 40, 0.62)',
  },
  content: {
    padding: Spacing.lg,
    gap: Spacing.sm,
  },
  pill: {
    alignSelf: 'flex-start',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    borderRadius: Radius.pill,
    borderWidth: 1,
    borderColor: 'rgba(253, 230, 138, 0.45)',
    backgroundColor: 'rgba(9, 52, 40, 0.65)',
    paddingHorizontal: Spacing.md,
    paddingVertical: 4,
  },
  pillDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: Palette.amber,
  },
  pillText: {
    fontFamily: FontFamily.sansBold,
    fontSize: 9.5,
    letterSpacing: 1.4,
    color: Palette.goldText,
  },
  headline: {
    fontFamily: FontFamily.serifSemi,
    fontSize: 27,
    lineHeight: 31,
    color: Palette.white,
  },
  headlineItalic: {
    fontFamily: FontFamily.serifItalic,
    color: Palette.goldText,
  },
  description: {
    fontFamily: FontFamily.sans,
    fontSize: 13,
    lineHeight: 18,
    color: 'rgba(255,255,255,0.92)',
  },
  ctaRow: {
    flexDirection: 'row',
    gap: Spacing.sm,
    marginTop: 2,
  },
  primaryBtn: {
    flex: 1,
    minHeight: 42,
    borderRadius: Radius.sm,
    backgroundColor: Palette.amber,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: Spacing.md,
  },
  primaryBtnText: {
    fontFamily: FontFamily.sansBold,
    fontSize: 13.5,
    color: Palette.forest,
  },
  secondaryBtn: {
    minHeight: 42,
    borderRadius: Radius.sm,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.6)',
    backgroundColor: 'rgba(255,255,255,0.14)',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: Spacing.md,
  },
  secondaryBtnText: {
    fontFamily: FontFamily.sansSemi,
    fontSize: 13,
    color: Palette.white,
  },
  pressed: {
    opacity: 0.85,
  },
  footerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingTop: 6,
    borderTopWidth: 1,
    borderTopColor: 'rgba(255,255,255,0.18)',
  },
  placeLabel: {
    fontFamily: FontFamily.sansMedium,
    fontSize: 11,
    color: 'rgba(255,255,255,0.88)',
  },
  dots: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  dot: {
    width: 12,
    height: 3,
    borderRadius: 2,
    backgroundColor: 'rgba(255,255,255,0.35)',
  },
  dotActive: {
    width: 24,
    backgroundColor: Palette.amber,
  },
});
