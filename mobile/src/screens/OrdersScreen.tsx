import { router } from 'expo-router';
import { FlatList, Pressable, RefreshControl, StyleSheet, Text, View } from 'react-native';
import * as WebBrowser from 'expo-web-browser';
import { BrandHeader } from '@/components/BrandHeader';
import { EmptyState, ErrorState, LoadingState } from '@/components/ScreenStates';
import { useAuthSession, useOrders } from '@/hooks/useDearHills';
import { FontFamily, Palette, Radius, Shadow, Spacing } from '@/theme';
import { formatINR, resolveAuthenticatedWebUrl } from '@/utils/api';

function statusBadgeStyle(status: string) {
  const s = status.toLowerCase();
  if (s === 'delivered' || s === 'paid' || s === 'completed') {
    return { bg: Palette.successSoft, text: Palette.success };
  }
  if (s === 'shipped' || s === 'in_transit' || s === 'packed') {
    return { bg: Palette.indigoSoft, text: Palette.indigo };
  }
  if (s === 'cancelled' || s === 'refunded') {
    return { bg: Palette.dangerSoft, text: Palette.danger };
  }
  return { bg: Palette.amberSoft, text: Palette.amberText };
}

export function OrdersScreen() {
  const sessionQuery = useAuthSession();
  const signedIn = Boolean(sessionQuery.data?.user);
  const ordersQuery = useOrders(signedIn);
  const orders = ordersQuery.data ?? [];

  return (
    <View style={styles.screen}>
      <BrandHeader showSearchBar={false} showBack title="Your Orders" />

      {!signedIn ? (
        <EmptyState
          title="Sign in to view orders"
          message="Your mountain orders and delivery updates live inside your Dear Hills account."
          actionLabel="Go to Account"
          onAction={() => router.replace('/(tabs)/account')}
        />
      ) : ordersQuery.isLoading && orders.length === 0 ? (
        <LoadingState label="Loading your order history…" />
      ) : ordersQuery.isError && orders.length === 0 ? (
        <ErrorState
          message={ordersQuery.error instanceof Error ? ordersQuery.error.message : undefined}
          onRetry={() => void ordersQuery.refetch()}
        />
      ) : (
        <FlatList
          data={orders}
          keyExtractor={(item) => item.id}
          contentContainerStyle={styles.listContent}
          refreshControl={
            <RefreshControl
              refreshing={ordersQuery.isRefetching}
              onRefresh={() => void ordersQuery.refetch()}
              tintColor={Palette.forestTeal}
            />
          }
          ListEmptyComponent={
            <EmptyState
              title="No orders yet"
              message="When you order mountain honey, wool or tea, your tracking details appear here."
              actionLabel="Browse collection"
              onAction={() => router.replace('/(tabs)/shop')}
            />
          }
          renderItem={({ item }) => {
            const tone = statusBadgeStyle(item.status);
            return (
              <Pressable
                onPress={() => {
                  const target =
                    item.status === 'pending_payment'
                      ? `/checkout?resume=${encodeURIComponent(item.orderNumber)}`
                      : `/account/orders/${encodeURIComponent(item.orderNumber)}`;
                  void resolveAuthenticatedWebUrl(target)
                    .then((url) => WebBrowser.openBrowserAsync(url))
                    .then(() => void ordersQuery.refetch());
                }}
                style={styles.card}
              >
                <View style={styles.topRow}>
                  <Text style={styles.orderNum}>#{item.orderNumber}</Text>
                  <Text style={styles.amount}>{formatINR(item.totalPaise)}</Text>
                </View>
                <Text style={styles.title}>{item.title || `${item.itemCount} item(s)`}</Text>
                <View style={styles.statusRow}>
                  <View style={[styles.statusBadge, { backgroundColor: tone.bg }]}>
                    <Text style={[styles.statusText, { color: tone.text }]}>
                      {item.status.replace(/_/g, ' ')}
                    </Text>
                  </View>
                  {item.shipmentStatus ? (
                    <Text style={styles.shipStatus}>· {item.shipmentStatus.replace(/_/g, ' ')}</Text>
                  ) : null}
                </View>
                <View style={styles.bottomRow}>
                  <Text style={styles.date}>
                    Placed {new Date(item.placedAt).toLocaleDateString('en-IN')}
                  </Text>
                  <Text style={styles.trackLink}>Track Parcel →</Text>
                </View>
              </Pressable>
            );
          }}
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
  listContent: {
    padding: Spacing.md,
    gap: Spacing.md,
  },
  card: {
    backgroundColor: Palette.white,
    borderRadius: Radius.md,
    borderWidth: 1,
    borderColor: Palette.sand,
    padding: Spacing.lg,
    gap: 6,
    ...Shadow.card,
  },
  topRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  orderNum: {
    fontFamily: FontFamily.sansBold,
    fontSize: 13.5,
    color: Palette.forestTeal,
  },
  amount: {
    fontFamily: FontFamily.sansBold,
    fontSize: 15.5,
    color: Palette.forest,
  },
  title: {
    fontFamily: FontFamily.serifSemi,
    fontSize: 19,
    color: Palette.forest,
  },
  statusRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  statusBadge: {
    borderRadius: Radius.pill,
    paddingHorizontal: 8,
    paddingVertical: 3,
  },
  statusText: {
    fontFamily: FontFamily.sansBold,
    fontSize: 10.5,
    textTransform: 'uppercase',
  },
  shipStatus: {
    fontFamily: FontFamily.sansMedium,
    fontSize: 11.5,
    color: Palette.muted,
    textTransform: 'capitalize',
  },
  bottomRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 4,
    paddingTop: 8,
    borderTopWidth: 1,
    borderTopColor: '#F1F5F9',
  },
  date: {
    fontFamily: FontFamily.sans,
    fontSize: 11.5,
    color: Palette.muted,
  },
  trackLink: {
    fontFamily: FontFamily.sansBold,
    fontSize: 12,
    color: Palette.forestTeal,
  },
});
