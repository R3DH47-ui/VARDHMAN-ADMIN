import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { colors, fonts, radii } from '@/theme';
import { Icon } from '@/components/ui';

function KpiCard({ label, icon, iconColor, value, valueColor, sub, subStyle, onPress }) {
  const Container = onPress ? TouchableOpacity : View;
  return (
    <Container
      style={styles.card}
      onPress={onPress}
      activeOpacity={0.75}
      accessibilityRole={onPress ? 'button' : undefined}
      accessibilityLabel={onPress ? `${label}: ${value}` : undefined}
    >
      <View style={styles.cardHeader}>
        <Text style={styles.cardLabel}>{label}</Text>
        <Icon name={icon} size={16} color={iconColor} />
      </View>
      <Text style={[styles.kpiValue, valueColor ? { color: valueColor } : null]}>{value}</Text>
      <Text style={subStyle}>{sub}</Text>
    </Container>
  );
}

export function KpiGrid({
  ordersToday = 0,
  ordersComparison = '0%',
  revenue = '₹0',
  revenueComparison = '0%',
  activeSkus = 0,
  schoolsCount = 0,
  lowStockItems = 0,
  onOrdersPress,
  onRevenuePress,
  onSkusPress,
  onLowStockPress,
}) {
  return (
    <View style={styles.grid}>
      <KpiCard
        label="Orders Today"
        icon="shopping-bag"
        iconColor={colors.secondary}
        value={ordersToday}
        sub={ordersComparison}
        subStyle={styles.trendPositive}
        onPress={onOrdersPress}
      />
      <KpiCard
        label="Revenue"
        icon="trending-up"
        iconColor={colors.success}
        value={revenue}
        sub={revenueComparison}
        subStyle={styles.trendPositive}
        onPress={onRevenuePress}
      />
      <KpiCard
        label="Active SKUs"
        icon="inventory"
        iconColor={colors.secondary}
        value={activeSkus}
        sub={`Across ${schoolsCount} ${schoolsCount === 1 ? 'school' : 'schools'}`}
        subStyle={styles.trendNeutral}
        onPress={onSkusPress}
      />
      <KpiCard
        label="Low Stock Items"
        icon="warning"
        iconColor={colors.error}
        value={lowStockItems}
        valueColor={lowStockItems > 0 ? colors.error : colors.ink}
        sub={lowStockItems > 0 ? 'Needs restock' : 'Stock healthy'}
        subStyle={lowStockItems > 0 ? styles.trendWarning : styles.trendNeutral}
        onPress={onLowStockPress}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
    paddingHorizontal: 16,
    marginBottom: 16,
  },
  card: {
    width: '47%',
    flexGrow: 1,
    backgroundColor: colors.surface,
    borderRadius: radii.card,
    borderWidth: 1,
    borderColor: colors.border,
    padding: 14,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.04,
    shadowRadius: 2,
    elevation: 1,
  },
  cardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 6,
  },
  cardLabel: {
    fontFamily: fonts.medium,
    fontSize: 12,
    color: colors.secondary,
  },
  kpiValue: {
    fontFamily: fonts.bold,
    fontSize: 22,
    color: colors.ink,
    marginBottom: 4,
  },
  trendPositive: {
    fontFamily: fonts.medium,
    fontSize: 11,
    color: colors.success,
  },
  trendNeutral: {
    fontFamily: fonts.regular,
    fontSize: 11,
    color: colors.muted,
  },
  trendWarning: {
    fontFamily: fonts.medium,
    fontSize: 11,
    color: colors.error,
  },
});
