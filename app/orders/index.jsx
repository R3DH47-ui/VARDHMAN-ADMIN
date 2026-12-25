import React, { useState, useEffect, useCallback } from 'react';
import {
  View,
  Text,
  FlatList,
  ScrollView,
  TouchableOpacity,
  RefreshControl,
  StyleSheet,
} from 'react-native';
import { useRouter, useLocalSearchParams } from 'expo-router';
import { colors, fonts, radii } from '@/theme';
import { AppHeader } from '@/components/layout';
import { Chip, SearchBar, StatusBadge, EmptyState } from '@/components/ui';
import { useAppStore } from '@/store/useAppStore';
import { formatINR } from '@/utils/format';

const ORDER_TABS = [
  { id: 'all', label: 'All' },
  { id: 'new', label: 'New' },
  { id: 'packed', label: 'Packed' },
  { id: 'shipped', label: 'Shipped' },
  { id: 'out-for-delivery', label: 'Out for Delivery' },
  { id: 'delivered', label: 'Delivered' },
  { id: 'cancelled', label: 'Cancelled' },
];

const VALID_STATUS_IDS = new Set(ORDER_TABS.map((t) => t.id));

function resolveStatusParam(raw) {
  if (!raw) return 'all';
  const normalized = String(raw).toLowerCase().trim();
  return VALID_STATUS_IDS.has(normalized) ? normalized : 'all';
}

export default function OrdersListScreen() {
  const router = useRouter();
  const params = useLocalSearchParams();
  const orders = useAppStore((s) => s.orders);
  const allOrders = useAppStore((s) => s.allOrders);
  const ordersTotalCount = useAppStore((s) => s.ordersTotalCount);
  const fetchOrders = useAppStore((s) => s.fetchOrders);

  const [activeStatus, setActiveStatus] = useState(() => resolveStatusParam(params.status));
  const [searchQuery, setSearchQuery] = useState('');
  const [refreshing, setRefreshing] = useState(false);

  // Sync status filter when opened via a Home status badge tap
  useEffect(() => {
    if (params.status !== undefined) {
      setActiveStatus(resolveStatusParam(params.status));
    }
  }, [params.status]);

  const load = useCallback(async () => {
    await fetchOrders({
      status: activeStatus !== 'all' ? activeStatus : undefined,
      query: searchQuery.trim() || undefined,
    });
  }, [activeStatus, searchQuery, fetchOrders]);

  useEffect(() => {
    load();
  }, [load, allOrders]);

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    await load();
    setRefreshing(false);
  }, [load]);

  return (
    <View style={styles.screen}>
      <AppHeader
        title="Orders & Dispatch"
        subtitle={`${ordersTotalCount} matching demo ${ordersTotalCount === 1 ? 'order' : 'orders'}`}
        showBack
      />

      <View style={styles.searchWrap}>
        <SearchBar
          value={searchQuery}
          onChangeText={setSearchQuery}
          placeholder="Search order # (VU-1008) or customer"
        />
      </View>

      <View style={styles.filtersWrap}>
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.chipsScroll}
        >
          {ORDER_TABS.map((tab) => {
            const count =
              tab.id === 'all'
                ? allOrders.length
                : allOrders.filter((o) => o.status === tab.id).length;
            return (
              <Chip
                key={tab.id}
                label={tab.label}
                count={count}
                selected={activeStatus === tab.id}
                onPress={() => setActiveStatus(tab.id)}
                size="sm"
              />
            );
          })}
        </ScrollView>
      </View>

      <FlatList
        data={orders}
        keyExtractor={(item) => String(item.id)}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            tintColor={colors.primary}
            colors={[colors.primary]}
          />
        }
        contentContainerStyle={styles.listContent}
        ItemSeparatorComponent={() => <View style={{ height: 10 }} />}
        renderItem={({ item }) => {
          const firstItem = item.items?.[0];
          const customerName = item.addressSnapshot?.name || 'Customer';
          const extra = item.items?.length > 1 ? ` +${item.items.length - 1} more` : '';
          return (
            <TouchableOpacity
              style={styles.card}
              activeOpacity={0.75}
              onPress={() =>
                router.push({ pathname: '/orders/[id]', params: { id: item.id } })
              }
            >
              <View style={styles.topRow}>
                <Text style={styles.orderNum}>#{item.number}</Text>
                <StatusBadge status={item.status} />
              </View>

              <Text style={styles.customerName} numberOfLines={1}>
                {customerName} • {item.paymentMethod.toUpperCase()} ({item.paymentStatus})
              </Text>

              {firstItem ? (
                <Text style={styles.itemSummary} numberOfLines={1}>
                  {firstItem.name} (Size {firstItem.size} × {firstItem.qty}){extra}
                </Text>
              ) : null}

              <View style={styles.bottomRow}>
                <Text style={styles.timeText}>{item.timeFormatted}</Text>
                <Text style={styles.amountText}>{formatINR(item.total)}</Text>
              </View>
            </TouchableOpacity>
          );
        }}
        ListEmptyComponent={
          <EmptyState
            icon="shopping-bag"
            title="No orders found"
            subtitle={
              activeStatus !== 'all' || searchQuery.trim()
                ? 'Try switching status tabs or clearing search.'
                : 'No demo orders match your current selection.'
            }
            actionTitle={
              activeStatus !== 'all' || searchQuery.trim() ? 'Reset Filters' : undefined
            }
            onAction={
              activeStatus !== 'all' || searchQuery.trim()
                ? () => {
                    setActiveStatus('all');
                    setSearchQuery('');
                  }
                : undefined
            }
          />
        }
      />
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: colors.background,
  },
  searchWrap: {
    paddingHorizontal: 16,
    paddingTop: 10,
    paddingBottom: 8,
    backgroundColor: colors.surface,
  },
  filtersWrap: {
    backgroundColor: colors.surface,
    paddingBottom: 10,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  chipsScroll: {
    paddingHorizontal: 16,
    gap: 8,
  },
  listContent: {
    padding: 16,
    paddingBottom: 40,
  },
  card: {
    backgroundColor: colors.surface,
    borderRadius: radii.card,
    borderWidth: 1,
    borderColor: colors.border,
    padding: 14,
  },
  topRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 6,
  },
  orderNum: {
    fontFamily: fonts.bold,
    fontSize: 15,
    color: colors.ink,
  },
  customerName: {
    fontFamily: fonts.medium,
    fontSize: 12,
    color: colors.secondary,
    marginBottom: 3,
  },
  itemSummary: {
    fontFamily: fonts.regular,
    fontSize: 12,
    color: colors.muted,
    marginBottom: 8,
  },
  bottomRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    borderTopWidth: 1,
    borderTopColor: '#F3F0EC',
    paddingTop: 8,
  },
  timeText: {
    fontFamily: fonts.regular,
    fontSize: 11,
    color: colors.muted,
  },
  amountText: {
    fontFamily: fonts.bold,
    fontSize: 15,
    color: colors.ink,
  },
});
