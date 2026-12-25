import React, { useState, useMemo, useCallback } from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  RefreshControl,
  StyleSheet,
} from 'react-native';
import { useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { colors, fonts, getTabBarBottomClearance } from '@/theme';
import { TabHeaderCard } from '@/components/layout';
import { Chip, EmptyState } from '@/components/ui';
import { NotificationItem } from '@/components/notifications/NotificationItem';
import { useAppStore } from '@/store/useAppStore';

const FILTERS = [
  { id: 'all', label: 'All' },
  { id: 'orders', label: 'Orders' },
  { id: 'stock', label: 'Stock Alerts' },
  { id: 'exchanges', label: 'Exchanges' },
];

export function NotificationsScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const bottomClearance = getTabBarBottomClearance(insets.bottom);
  const notifications = useAppStore((s) => s.notifications);
  const markAsRead = useAppStore((s) => s.markNotificationAsRead);
  const markAllAsRead = useAppStore((s) => s.markAllNotificationsAsRead);
  const loadInitialData = useAppStore((s) => s.loadInitialData);

  const [activeFilter, setActiveFilter] = useState('all');
  const [refreshing, setRefreshing] = useState(false);

  const unreadCount = useAppStore((s) => s.getUnreadCount());

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    await loadInitialData();
    setRefreshing(false);
  }, [loadInitialData]);

  const handleOpenNotification = async (item) => {
    await markAsRead(item.id);
    if (item.targetRoute) {
      router.push(item.targetRoute);
    }
  };

  const matchesFilter = (n, filterId) => {
    const t = String(n.type || '').toUpperCase();
    const c = String(n.category || '').toLowerCase();
    if (filterId === 'all') return true;
    if (filterId === 'orders') return t.includes('ORDER') || c === 'orders';
    if (filterId === 'stock') return t.includes('STOCK') || c === 'inventory';
    if (filterId === 'exchanges') return t.includes('EXCHANGE') || c === 'exchanges';
    return true;
  };

  const filtered = useMemo(
    () => (notifications || []).filter((n) => matchesFilter(n, activeFilter)),
    [notifications, activeFilter]
  );

  const todayItems = useMemo(
    () => filtered.filter((n) => String(n.group || '').toUpperCase() === 'TODAY'),
    [filtered]
  );
  const yesterdayItems = useMemo(
    () => filtered.filter((n) => String(n.group || '').toUpperCase() === 'YESTERDAY'),
    [filtered]
  );
  const earlierItems = useMemo(
    () =>
      filtered.filter((n) => {
        const g = String(n.group || '').toUpperCase();
        return g !== 'TODAY' && g !== 'YESTERDAY';
      }),
    [filtered]
  );

  const allRead = unreadCount === 0;

  return (
    <View style={styles.screen}>
      <TabHeaderCard />

      <View style={styles.pageTitleRow}>
        <View style={styles.pageTitleLeft}>
          <Text style={styles.pageTitle}>Admin Alerts</Text>
          <Text style={styles.pageSubtitle}>Demo stream • Tap any alert to open details</Text>
        </View>
        <TouchableOpacity
          onPress={markAllAsRead}
          disabled={allRead}
          hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
          activeOpacity={0.6}
        >
          <Text style={[styles.markAllText, allRead && styles.markAllTextDisabled]}>
            Mark all read
          </Text>
        </TouchableOpacity>
      </View>

      <View style={styles.noticeBar}>
        <View style={[styles.noticeDot, allRead && styles.noticeDotRead]} />
        <Text style={[styles.noticeText, allRead && styles.noticeTextRead]}>
          {unreadCount > 0
            ? `${unreadCount} unread alert${unreadCount === 1 ? '' : 's'}`
            : 'All caught up — no unread alerts'}
        </Text>
      </View>

      <View style={styles.filtersWrapper}>
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.chipsScroll}
        >
          {FILTERS.map((f) => {
            const count = (notifications || []).filter((n) => matchesFilter(n, f.id)).length;
            return (
              <Chip
                key={f.id}
                label={f.label}
                count={count}
                selected={activeFilter === f.id}
                onPress={() => setActiveFilter(f.id)}
                size="sm"
              />
            );
          })}
        </ScrollView>
      </View>

      <ScrollView
        style={styles.content}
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
        {filtered.length === 0 ? (
          <EmptyState
            icon="notifications-none"
            title="No alerts in this filter"
            subtitle="Try switching filters or interact with orders and stock to generate demo alerts."
          />
        ) : (
          <>
            {todayItems.length > 0 && (
              <View style={styles.section}>
                <View style={styles.sectionHeader}>
                  <Text style={styles.sectionTitle}>TODAY</Text>
                  <Text style={styles.sectionAction}>Recent first</Text>
                </View>
                <View style={styles.cardBox}>
                  {todayItems.map((item) => (
                    <NotificationItem
                      key={item.id}
                      notification={item}
                      onPress={() => handleOpenNotification(item)}
                    />
                  ))}
                </View>
              </View>
            )}

            {yesterdayItems.length > 0 && (
              <View style={styles.section}>
                <View style={styles.sectionHeader}>
                  <Text style={styles.sectionTitle}>YESTERDAY</Text>
                  <Text style={styles.sectionAction}>IST</Text>
                </View>
                <View style={styles.cardBox}>
                  {yesterdayItems.map((item) => (
                    <NotificationItem
                      key={item.id}
                      notification={item}
                      onPress={() => handleOpenNotification(item)}
                    />
                  ))}
                </View>
              </View>
            )}

            {earlierItems.length > 0 && (
              <View style={styles.section}>
                <View style={styles.sectionHeader}>
                  <Text style={styles.sectionTitle}>EARLIER</Text>
                  <Text style={styles.sectionAction}>Archive</Text>
                </View>
                <View style={styles.cardBox}>
                  {earlierItems.map((item) => (
                    <NotificationItem
                      key={item.id}
                      notification={item}
                      onPress={() => handleOpenNotification(item)}
                    />
                  ))}
                </View>
              </View>
            )}
          </>
        )}

        <View style={styles.caughtUpContainer}>
          <Text style={styles.caughtUpSub}>
            Demo alerts update immediately when you adjust stock, orders, or exchanges.
          </Text>
        </View>
      </ScrollView>
    </View>
  );
}

export default NotificationsScreen;

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: colors.background,
  },
  pageTitleRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingTop: 4,
    paddingBottom: 10,
    backgroundColor: colors.background,
  },
  pageTitleLeft: {
    flex: 1,
  },
  pageTitle: {
    fontFamily: fonts.bold,
    fontSize: 20,
    color: colors.ink,
    lineHeight: 24,
  },
  pageSubtitle: {
    fontFamily: fonts.regular,
    fontSize: 11,
    color: colors.muted,
    marginTop: 2,
    textTransform: 'uppercase',
    letterSpacing: 0.4,
  },
  markAllText: {
    fontFamily: fonts.semiBold,
    fontSize: 12,
    color: colors.primary,
    marginTop: 4,
  },
  markAllTextDisabled: {
    color: colors.muted,
    opacity: 0.5,
  },
  noticeBar: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 8,
    backgroundColor: colors.surface,
    gap: 6,
  },
  noticeDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: colors.primary,
  },
  noticeDotRead: {
    backgroundColor: colors.success,
  },
  noticeText: {
    fontFamily: fonts.medium,
    fontSize: 11,
    color: colors.primary,
  },
  noticeTextRead: {
    color: colors.success,
  },
  filtersWrapper: {
    backgroundColor: colors.surface,
    paddingBottom: 10,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  chipsScroll: {
    paddingHorizontal: 16,
    gap: 8,
  },
  content: {
    flex: 1,
  },
  scrollContent: {
    paddingBottom: 36,
  },
  section: {
    marginTop: 14,
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 16,
    marginBottom: 6,
  },
  sectionTitle: {
    fontFamily: fonts.bold,
    fontSize: 11,
    color: colors.muted,
    letterSpacing: 1.2,
  },
  sectionAction: {
    fontFamily: fonts.regular,
    fontSize: 11,
    color: colors.muted,
  },
  cardBox: {
    backgroundColor: colors.surface,
    borderTopWidth: 1,
    borderBottomWidth: 1,
    borderColor: colors.border,
  },
  caughtUpContainer: {
    alignItems: 'center',
    paddingVertical: 24,
    paddingHorizontal: 20,
    gap: 3,
  },
  caughtUpSub: {
    fontFamily: fonts.regular,
    fontSize: 11,
    color: colors.muted,
    textAlign: 'center',
  },
});
