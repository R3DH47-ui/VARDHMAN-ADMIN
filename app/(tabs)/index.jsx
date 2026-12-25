import React, { useState, useCallback } from 'react';
import {
  ScrollView,
  RefreshControl,
  StyleSheet,
  View,
  Text,
  TouchableOpacity,
  Alert,
} from 'react-native';
import { useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { colors, fonts, radii, getTabBarBottomClearance } from '@/theme';
import { TabHeaderCard } from '@/components/layout';
import { BottomSheet, FormField, Button, Icon } from '@/components/ui';
import {
  OverviewCard,
  KpiGrid,
  RecentOrdersCard,
  LowStockCard,
  PartnerSchoolsCard,
} from '@/components/dashboard';
import { useAppStore } from '@/store/useAppStore';
import { useAuthStore } from '@/store/useAuthStore';
import { formatINR } from '@/utils/format';

export default function DashboardScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const bottomClearance = getTabBarBottomClearance(insets.bottom);
  const [refreshing, setRefreshing] = useState(false);

  const [restockTarget, setRestockTarget] = useState(null);
  const [restockDelta, setRestockDelta] = useState('10');
  const [restockReason, setRestockReason] = useState('Restocked in demo preview');
  const [restocking, setRestocking] = useState(false);
  const [restockError, setRestockError] = useState('');

  const user = useAuthStore((s) => s.user);
  const schools = useAppStore((s) => s.schools);
  const orders = useAppStore((s) => s.recentOrders);
  const lowStockItems = useAppStore((s) => s.lowStockItems);
  const dashboardSummary = useAppStore((s) => s.dashboardSummary);
  const loadInitialData = useAppStore((s) => s.loadInitialData);
  const adjustVariantStock = useAppStore((s) => s.adjustVariantStock);

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    await loadInitialData();
    setRefreshing(false);
  }, [loadInitialData]);

  const openRestock = (item) => {
    setRestockTarget(item);
    setRestockDelta('10');
    setRestockReason('Restocked in demo preview');
    setRestockError('');
  };

  const handleConfirmRestock = async () => {
    if (!restockTarget?.variantId) {
      setRestockError('Missing variant ID for stock adjustment.');
      return;
    }
    const delta = Number.parseInt(restockDelta, 10);
    if (Number.isNaN(delta) || delta === 0) {
      setRestockError('Enter a non-zero integer quantity (e.g. 10 or -2).');
      return;
    }
    if (restockReason.trim().length < 2) {
      setRestockError('Please enter a short reason (min 2 chars).');
      return;
    }

    setRestocking(true);
    setRestockError('');
    try {
      const updated = await adjustVariantStock(
        restockTarget.variantId,
        delta,
        restockReason.trim()
      );
      setRestockTarget(null);
      Alert.alert(
        'Stock Updated',
        `${restockTarget.name} (${restockTarget.sizeInfo}) now has ${updated.stock} units in demo inventory.`
      );
    } catch (err) {
      setRestockError(err?.message || 'Failed to adjust stock.');
    } finally {
      setRestocking(false);
    }
  };

  const firstName = (user?.name || 'Admin').split(' ')[0];
  const isAdmin = user?.role === 'admin';

  return (
    <View style={styles.screen}>
      <TabHeaderCard />
      <ScrollView
        style={styles.container}
        contentContainerStyle={[styles.scrollContent, { paddingBottom: bottomClearance }]}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            tintColor={colors.primary}
            colors={[colors.primary]}
          />
        }
      >
        <OverviewCard
          actionCount={dashboardSummary?.actionItemsCount ?? 0}
          greeting={`Hello, ${firstName}`}
          subtitle="Interactive UI preview • All metrics update live from in-memory demo data."
          progressPercent={dashboardSummary?.targetPercent ?? 0}
        />

        {/* Quick Management Links */}
        <View style={styles.quickRow}>
          <TouchableOpacity
            style={styles.quickBtn}
            onPress={() => router.push('/orders')}
            activeOpacity={0.8}
          >
            <Icon name="shopping-bag" size={18} color={colors.primary} />
            <Text style={styles.quickText}>Orders</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.quickBtn}
            onPress={() => router.push('/exchanges')}
            activeOpacity={0.8}
          >
            <Icon name="swap-horiz" size={18} color={colors.warningText} />
            <Text style={styles.quickText}>Exchanges</Text>
          </TouchableOpacity>

          {isAdmin && (
            <TouchableOpacity
              style={styles.quickBtn}
              onPress={() => router.push('/staff')}
              activeOpacity={0.8}
            >
              <Icon name="tune" size={18} color={colors.ink} />
              <Text style={styles.quickText}>Staff</Text>
            </TouchableOpacity>
          )}
        </View>

        <KpiGrid
          ordersToday={dashboardSummary?.ordersToday ?? 0}
          ordersComparison={dashboardSummary?.ordersDiff ?? '0 awaiting dispatch'}
          revenue={formatINR(dashboardSummary?.revenue ?? 0)}
          revenueComparison={dashboardSummary?.revenueDiff ?? '0 active today'}
          activeSkus={dashboardSummary?.activeSkus ?? 0}
          schoolsCount={dashboardSummary?.schoolsCount ?? schools.length}
          lowStockItems={dashboardSummary?.lowStockCount ?? lowStockItems.length}
          onOrdersPress={() => router.push('/orders')}
          onRevenuePress={() => router.push('/orders')}
          onSkusPress={() => router.push('/(tabs)/products')}
          onLowStockPress={() =>
            router.push({ pathname: '/(tabs)/products', params: { lowStock: '1' } })
          }
        />

        <RecentOrdersCard
          orders={orders}
          onViewAll={() => router.push('/orders')}
          onOrderPress={(order) =>
            router.push({ pathname: '/orders/[id]', params: { id: order.id } })
          }
          onStatusPress={(status) =>
            router.push({ pathname: '/orders', params: { status } })
          }
        />

        <LowStockCard
          items={lowStockItems}
          onRestock={openRestock}
          onReportPress={() =>
            router.push({ pathname: '/(tabs)/products', params: { lowStock: '1' } })
          }
        />

        <PartnerSchoolsCard schools={schools} />
      </ScrollView>

      <BottomSheet
        visible={Boolean(restockTarget)}
        onClose={() => setRestockTarget(null)}
        title="Adjust Variant Stock"
      >
        {restockTarget && (
          <View style={styles.sheetBody}>
            <Text style={styles.sheetItemTitle}>{restockTarget.name}</Text>
            <Text style={styles.sheetItemMeta}>
              {restockTarget.school} • {restockTarget.sizeInfo} • {restockTarget.unitsLeft} left
            </Text>

            {restockError ? (
              <Text style={styles.sheetError}>{restockError}</Text>
            ) : null}

            <FormField
              label="Quantity Change (Delta)"
              value={restockDelta}
              onChangeText={setRestockDelta}
              keyboardType="numbers-and-punctuation"
              placeholder="e.g. 10 to add, -2 to remove"
              required
            />

            <FormField
              label="Reason"
              value={restockReason}
              onChangeText={setRestockReason}
              placeholder="e.g. Received shipment from tailor"
              required
            />

            <Button
              title={restocking ? 'SAVING...' : 'SAVE STOCK ADJUSTMENT'}
              onPress={handleConfirmRestock}
              loading={restocking}
              disabled={restocking}
              style={{ marginTop: 6 }}
            />
          </View>
        )}
      </BottomSheet>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: colors.background,
  },
  container: {
    flex: 1,
  },
  scrollContent: {
    paddingBottom: 28,
  },
  quickRow: {
    flexDirection: 'row',
    gap: 10,
    paddingHorizontal: 16,
    marginBottom: 14,
  },
  quickBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radii.md,
    paddingVertical: 11,
  },
  quickText: {
    fontFamily: fonts.semiBold,
    fontSize: 12,
    color: colors.ink,
  },
  sheetBody: {
    paddingBottom: 12,
  },
  sheetItemTitle: {
    fontFamily: fonts.bold,
    fontSize: 15,
    color: colors.ink,
  },
  sheetItemMeta: {
    fontFamily: fonts.regular,
    fontSize: 12,
    color: colors.muted,
    marginTop: 2,
    marginBottom: 14,
  },
  sheetError: {
    fontFamily: fonts.medium,
    fontSize: 12,
    color: colors.error,
    marginBottom: 10,
  },
});
