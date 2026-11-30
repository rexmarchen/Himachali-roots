import * as Updates from 'expo-updates';
import { useCallback, useEffect, useRef, useState } from 'react';
import { ActivityIndicator, AppState, Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { FontFamily, Palette, Radius, Shadow, Spacing, TAB_BAR_INSET } from '@/theme';

const CHECK_THROTTLE_MS = 45_000;

function canRunLiveUpdates(): boolean {
  return Updates.isEnabled && !__DEV__ && process.env.EXPO_OS !== 'web';
}

/**
 * Non-blocking floating banner that automatically checks for & fetches EAS Updates
 * on app launch and foreground resume, then offers one-tap instant apply.
 */
export function OtaUpdateBanner() {
  const insets = useSafeAreaInsets();
  const { isUpdateAvailable, isUpdatePending, isDownloading } = Updates.useUpdates();
  const [dismissed, setDismissed] = useState(false);
  const [reloading, setReloading] = useState(false);
  const lastCheckAtRef = useRef(0);
  const enabled = canRunLiveUpdates();

  const checkQuietly = useCallback(async () => {
    if (!enabled) return;
    const now = Date.now();
    if (now - lastCheckAtRef.current < CHECK_THROTTLE_MS) return;
    lastCheckAtRef.current = now;
    try {
      const result = await Updates.checkForUpdateAsync();
      if (result.isAvailable) {
        setDismissed(false);
      }
    } catch {
      // Offline or transient network issues should stay silent.
    }
  }, [enabled]);

  useEffect(() => {
    void checkQuietly();
    const sub = AppState.addEventListener('change', (state) => {
      if (state === 'active') {
        void checkQuietly();
      }
    });
    return () => sub.remove();
  }, [checkQuietly]);

  useEffect(() => {
    if (!enabled || !isUpdateAvailable || isUpdatePending || isDownloading) return;
    void Updates.fetchUpdateAsync().catch(() => {
      // Ignored; user can retry manually from Account -> Check for Live Updates.
    });
  }, [enabled, isUpdateAvailable, isUpdatePending, isDownloading]);

  if (!enabled || !isUpdatePending || dismissed) {
    return null;
  }

  return (
    <View
      pointerEvents="box-none"
      style={[
        styles.bannerWrap,
        { bottom: TAB_BAR_INSET + Math.max(insets.bottom, 6) + Spacing.sm },
      ]}
    >
      <View style={styles.bannerCard}>
        <View style={styles.bannerTextWrap}>
          <Text style={styles.bannerTitle}>New Dear Hills Update Ready</Text>
          <Text style={styles.bannerSub}>Tap Apply to load the latest UI &amp; features now.</Text>
        </View>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Apply live app update"
          disabled={reloading}
          onPress={() => {
            setReloading(true);
            void Updates.reloadAsync().catch(() => setReloading(false));
          }}
          style={styles.applyBtn}
        >
          {reloading ? (
            <ActivityIndicator size="small" color={Palette.forest} />
          ) : (
            <Text style={styles.applyBtnText}>Apply</Text>
          )}
        </Pressable>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Dismiss update notice"
          onPress={() => setDismissed(true)}
          style={styles.closeBtn}
        >
          <Text style={styles.closeText}>✕</Text>
        </Pressable>
      </View>
    </View>
  );
}

/**
 * Account settings card showing active OTA bundle state and a manual live-update checker.
 */
export function LiveUpdateStatusCard() {
  const { currentlyRunning, isUpdatePending, isChecking, isDownloading } = Updates.useUpdates();
  const [feedback, setFeedback] = useState<string | null>(null);
  const [reloading, setReloading] = useState(false);
  const enabled = canRunLiveUpdates();

  const handleCheck = async () => {
    if (!enabled) {
      setFeedback('Live OTA updates are active in installed APK builds.');
      return;
    }
    setFeedback(null);
    try {
      const check = await Updates.checkForUpdateAsync();
      if (!check.isAvailable) {
        setFeedback('You already have the latest version.');
        return;
      }
      setFeedback('Downloading live update…');
      await Updates.fetchUpdateAsync();
      setFeedback('Update downloaded! Tap Restart below to apply.');
    } catch (err) {
      setFeedback(err instanceof Error ? err.message : 'Unable to reach Expo update service.');
    }
  };

  return (
    <View style={styles.card}>
      <View style={styles.cardTop}>
        <View style={styles.cardMeta}>
          <Text style={styles.cardTitle}>Dear Hills App · v{currentlyRunning.runtimeVersion || '1.1.0'}</Text>
          <Text style={styles.cardSub}>
            Channel: {currentlyRunning.channel || 'preview'} ·{' '}
            {currentlyRunning.isEmbeddedLaunch ? 'APK base bundle' : 'Live OTA bundle active'}
          </Text>
        </View>
        <View style={styles.badge}>
          <Text style={styles.badgeText}>{enabled ? 'AUTO-OTA' : 'DEV'}</Text>
        </View>
      </View>

      {feedback ? <Text style={styles.feedback}>{feedback}</Text> : null}

      {isUpdatePending ? (
        <Pressable
          accessibilityRole="button"
          disabled={reloading}
          onPress={() => {
            setReloading(true);
            void Updates.reloadAsync().catch(() => setReloading(false));
          }}
          style={[styles.cardBtn, styles.cardBtnApply]}
        >
          <Text style={styles.cardBtnApplyText}>
            {reloading ? 'Restarting…' : 'Restart to Apply Update'}
          </Text>
        </Pressable>
      ) : (
        <Pressable
          accessibilityRole="button"
          disabled={isChecking || isDownloading}
          onPress={() => void handleCheck()}
          style={styles.cardBtn}
        >
          {isChecking || isDownloading ? (
            <ActivityIndicator size="small" color={Palette.white} />
          ) : (
            <Text style={styles.cardBtnText}>Check for Live Updates</Text>
          )}
        </Pressable>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  bannerWrap: {
    position: 'absolute',
    left: Spacing.md,
    right: Spacing.md,
    zIndex: 50,
  },
  bannerCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
    borderRadius: Radius.md,
    backgroundColor: Palette.forestDeep,
    borderWidth: 1,
    borderColor: Palette.forestTeal,
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.sm,
    ...Shadow.card,
  },
  bannerTextWrap: {
    flex: 1,
  },
  bannerTitle: {
    fontFamily: FontFamily.sansBold,
    fontSize: 12.5,
    color: Palette.white,
  },
  bannerSub: {
    fontFamily: FontFamily.sans,
    fontSize: 11,
    color: Palette.goldText,
  },
  applyBtn: {
    minHeight: 34,
    paddingHorizontal: Spacing.md,
    borderRadius: Radius.pill,
    backgroundColor: Palette.amber,
    alignItems: 'center',
    justifyContent: 'center',
  },
  applyBtnText: {
    fontFamily: FontFamily.sansBold,
    fontSize: 12,
    color: Palette.forest,
  },
  closeBtn: {
    paddingHorizontal: 6,
    paddingVertical: 4,
  },
  closeText: {
    fontFamily: FontFamily.sansBold,
    fontSize: 13,
    color: 'rgba(255,255,255,0.75)',
  },
  card: {
    marginTop: Spacing.sm,
    borderRadius: Radius.lg,
    borderWidth: 1,
    borderColor: Palette.sand,
    backgroundColor: Palette.surface,
    padding: Spacing.md,
    gap: Spacing.sm,
    ...Shadow.card,
  },
  cardTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: Spacing.sm,
  },
  cardMeta: {
    flex: 1,
    gap: 2,
  },
  cardTitle: {
    fontFamily: FontFamily.sansBold,
    fontSize: 13,
    color: Palette.forest,
  },
  cardSub: {
    fontFamily: FontFamily.sans,
    fontSize: 11.5,
    color: Palette.muted,
  },
  badge: {
    borderRadius: Radius.pill,
    backgroundColor: Palette.successSoft,
    paddingHorizontal: 8,
    paddingVertical: 3,
  },
  badgeText: {
    fontFamily: FontFamily.sansBold,
    fontSize: 10,
    color: Palette.success,
  },
  feedback: {
    fontFamily: FontFamily.sansMedium,
    fontSize: 12,
    color: Palette.forestTeal,
  },
  cardBtn: {
    minHeight: 40,
    borderRadius: Radius.sm,
    backgroundColor: Palette.forestBrand,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cardBtnText: {
    fontFamily: FontFamily.sansBold,
    fontSize: 12.5,
    color: Palette.white,
  },
  cardBtnApply: {
    backgroundColor: Palette.amber,
  },
  cardBtnApplyText: {
    fontFamily: FontFamily.sansBold,
    fontSize: 12.5,
    color: Palette.forest,
  },
});
