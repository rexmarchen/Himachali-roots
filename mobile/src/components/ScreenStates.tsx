import { ActivityIndicator, Pressable, StyleSheet, Text, View } from 'react-native';
import { FontFamily, Palette, Radius, Spacing } from '@/theme';

export function LoadingState({ label = 'Loading Himalayan crafts…' }: { label?: string }) {
  return (
    <View style={styles.center}>
      <ActivityIndicator size="large" color={Palette.forestBrand} />
      <Text style={styles.label}>{label}</Text>
    </View>
  );
}

export function ErrorState({
  title = 'Could not load this view',
  message,
  onRetry,
}: {
  title?: string;
  message?: string;
  onRetry: () => void;
}) {
  return (
    <View style={styles.center}>
      <Text style={styles.title}>{title}</Text>
      {message ? <Text style={styles.label}>{message}</Text> : null}
      <Pressable onPress={onRetry} style={styles.button} accessibilityRole="button">
        <Text style={styles.buttonText}>Try again</Text>
      </Pressable>
    </View>
  );
}

export function EmptyState({
  title,
  message,
  actionLabel,
  onAction,
}: {
  title: string;
  message: string;
  actionLabel?: string;
  onAction?: () => void;
}) {
  return (
    <View style={styles.center}>
      <Text style={styles.title}>{title}</Text>
      <Text style={styles.label}>{message}</Text>
      {actionLabel && onAction ? (
        <Pressable onPress={onAction} style={styles.button} accessibilityRole="button">
          <Text style={styles.buttonText}>{actionLabel}</Text>
        </Pressable>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  center: {
    paddingVertical: Spacing.xxl,
    paddingHorizontal: Spacing.xl,
    alignItems: 'center',
    justifyContent: 'center',
    gap: Spacing.md,
  },
  title: {
    fontFamily: FontFamily.serifSemi,
    fontSize: 22,
    color: Palette.forest,
    textAlign: 'center',
  },
  label: {
    fontFamily: FontFamily.sans,
    fontSize: 13.5,
    lineHeight: 20,
    color: Palette.muted,
    textAlign: 'center',
    maxWidth: 300,
  },
  button: {
    minHeight: 44,
    paddingHorizontal: Spacing.xl,
    borderRadius: Radius.sm,
    backgroundColor: Palette.forestBrand,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: Spacing.xs,
  },
  buttonText: {
    fontFamily: FontFamily.sansSemi,
    fontSize: 13.5,
    color: Palette.white,
  },
});
