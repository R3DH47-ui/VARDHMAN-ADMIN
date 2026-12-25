import React, { useState, useMemo, useCallback, useEffect } from 'react';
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
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { colors, fonts, radii, getTabBarBottomClearance } from '@/theme';
import { TabHeaderCard } from '@/components/layout';
import {
  SearchBar,
  Chip,
  Icon,
  EmptyState,
  BottomSheet,
} from '@/components/ui';
import { ProductRow } from '@/components/products/ProductRow';
import { useAppStore } from '@/store/useAppStore';
import { PRODUCT_CATEGORIES, LOW_STOCK_THRESHOLD } from '@/constants';

const SORT_OPTIONS = [
  { id: 'newest', label: 'Name: A to Z' },
  { id: 'price_asc', label: 'Price: Low to High' },
  { id: 'price_desc', label: 'Price: High to Low' },
  { id: 'stock_asc', label: 'Stock: Low to High' },
];

export function ProductListScreen() {
  const router = useRouter();
  const params = useLocalSearchParams();
  const insets = useSafeAreaInsets();
  const fabBottom = getTabBarBottomClearance(insets.bottom);

  const products = useAppStore((s) => s.products);
  const schools = useAppStore((s) => s.schools);
  const fetchProducts = useAppStore((s) => s.fetchProducts);
  const fetchSchools = useAppStore((s) => s.fetchSchools);

  const [refreshing, setRefreshing] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedSchoolId, setSelectedSchoolId] = useState(
    params.schoolId ? String(params.schoolId) : 'all'
  );
  const [selectedCategory, setSelectedCategory] = useState('all');
  const [lowStockOnly, setLowStockOnly] = useState(params.lowStock === '1');
  const [sortBy, setSortBy] = useState('newest');
  const [sortSheetVisible, setSortSheetVisible] = useState(false);

  // Sync incoming navigation params whenever user taps Dashboard KPIs or Partner Schools
  useEffect(() => {
    if (params.schoolId !== undefined) {
      setSelectedSchoolId(params.schoolId ? String(params.schoolId) : 'all');
    }
  }, [params.schoolId]);

  useEffect(() => {
    if (params.lowStock !== undefined) {
      setLowStockOnly(params.lowStock === '1');
    }
  }, [params.lowStock]);

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    await Promise.allSettled([fetchProducts(), fetchSchools()]);
    setRefreshing(false);
  }, [fetchProducts, fetchSchools]);

  const filteredProducts = useMemo(() => {
    let result = [...(products || [])];

    if (selectedSchoolId !== 'all') {
      if (selectedSchoolId === 'universal') {
        result = result.filter((p) => !p.schoolId);
      } else {
        result = result.filter((p) => String(p.schoolId) === String(selectedSchoolId));
      }
    }

    if (selectedCategory !== 'all') {
      result = result.filter(
        (p) => String(p.category || '').toLowerCase() === selectedCategory.toLowerCase()
      );
    }

    if (lowStockOnly) {
      result = result.filter((p) =>
        (p.sizes || []).some((v) => (Number(v.stock) || 0) <= LOW_STOCK_THRESHOLD)
      );
    }

    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase().trim();
      result = result.filter(
        (p) =>
          (p.name || '').toLowerCase().includes(q) ||
          (p.schoolName || p.school || '').toLowerCase().includes(q) ||
          (p.sku || '').toLowerCase().includes(q) ||
          (p.description || '').toLowerCase().includes(q)
      );
    }

    result.sort((a, b) => {
      const priceA = Number(a.sellingPrice ?? a.price) || 0;
      const priceB = Number(b.sellingPrice ?? b.price) || 0;
      const stockA = Number(a.totalStock ?? a.stock) || 0;
      const stockB = Number(b.totalStock ?? b.stock) || 0;

      switch (sortBy) {
        case 'price_asc':
          return priceA - priceB;
        case 'price_desc':
          return priceB - priceA;
        case 'stock_asc':
          return stockA - stockB;
        case 'newest':
        default:
          return (a.name || '').localeCompare(b.name || '');
      }
    });

    return result;
  }, [products, selectedSchoolId, selectedCategory, lowStockOnly, searchQuery, sortBy]);

  const activeSortLabel =
    SORT_OPTIONS.find((s) => s.id === sortBy)?.label || 'Name: A to Z';

  const hasFilters =
    Boolean(searchQuery) ||
    selectedCategory !== 'all' ||
    selectedSchoolId !== 'all' ||
    lowStockOnly;

  return (
    <View style={styles.screen}>
      <TabHeaderCard />

      <View style={styles.pageTitleRow}>
        <Text style={styles.pageTitle}>Products</Text>
        <Text style={styles.pageSubtitle}>
          {products.length} {products.length === 1 ? 'item' : 'items'} in demo catalog
        </Text>
      </View>

      <View style={styles.searchContainer}>
        <SearchBar
          value={searchQuery}
          onChangeText={setSearchQuery}
          placeholder="Search items, schools or SKU"
        />
      </View>

      <View style={styles.filtersWrapper}>
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.chipsScroll}
        >
          <Chip
            label="Low stock"
            selected={lowStockOnly}
            onPress={() => setLowStockOnly((prev) => !prev)}
            size="sm"
          />
          <Chip
            label="All schools"
            selected={selectedSchoolId === 'all'}
            onPress={() => setSelectedSchoolId('all')}
            size="sm"
          />
          <Chip
            label="Universal"
            selected={selectedSchoolId === 'universal'}
            onPress={() => setSelectedSchoolId('universal')}
            size="sm"
          />
          {schools.map((s) => (
            <Chip
              key={s.id}
              label={s.shortName || s.name}
              selected={String(selectedSchoolId) === String(s.id)}
              onPress={() => setSelectedSchoolId(String(s.id))}
              size="sm"
            />
          ))}
        </ScrollView>
      </View>

      <View style={styles.categoriesWrapper}>
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.chipsScroll}
        >
          {PRODUCT_CATEGORIES.map((cat) => {
            const isSelected = selectedCategory === cat.slug;
            return (
              <Chip
                key={cat.slug}
                label={cat.label}
                selected={isSelected}
                onPress={() => setSelectedCategory(cat.slug)}
                size="sm"
                variant="outline"
                textStyle={
                  isSelected
                    ? { color: colors.primary, fontFamily: fonts.bold }
                    : undefined
                }
                style={
                  isSelected
                    ? { backgroundColor: colors.blush, borderColor: colors.primary }
                    : undefined
                }
              />
            );
          })}
        </ScrollView>
      </View>

      <View style={styles.resultsBar}>
        <Text style={styles.countText}>Showing {filteredProducts.length} items</Text>
        <TouchableOpacity
          onPress={() => setSortSheetVisible(true)}
          style={styles.sortButton}
          activeOpacity={0.7}
        >
          <Text style={styles.sortLabel}>Sort: {activeSortLabel}</Text>
          <Icon name="expand-more" size={16} color={colors.secondary} />
        </TouchableOpacity>
      </View>

      <FlatList
        data={filteredProducts}
        keyExtractor={(item) => String(item.id)}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            tintColor={colors.primary}
            colors={[colors.primary]}
          />
        }
        renderItem={({ item }) => (
          <ProductRow
            product={item}
            onPress={() => {
              router.push({
                pathname: '/products/new',
                params: { editId: String(item.id) },
              });
            }}
          />
        )}
        ListEmptyComponent={
          <EmptyState
            icon="inventory"
            title="No products found"
            subtitle={
              hasFilters
                ? 'Try clearing filters or changing your search terms.'
                : 'Tap ADD PRODUCT to create your first uniform item.'
            }
            actionTitle={hasFilters ? 'Reset Filters' : 'Add Product'}
            onAction={() => {
              if (hasFilters) {
                setSearchQuery('');
                setSelectedSchoolId('all');
                setSelectedCategory('all');
                setLowStockOnly(false);
              } else {
                router.push('/products/new');
              }
            }}
          />
        }
        contentContainerStyle={[styles.listContent, { paddingBottom: fabBottom + 64 }]}
      />

      <TouchableOpacity
        style={[styles.fab, { bottom: fabBottom }]}
        onPress={() => router.push('/products/new')}
        activeOpacity={0.85}
      >
        <Icon name="add" size={20} color="#FFFFFF" />
        <Text style={styles.fabText}>ADD PRODUCT</Text>
      </TouchableOpacity>

      <BottomSheet
        visible={sortSheetVisible}
        onClose={() => setSortSheetVisible(false)}
        title="Sort Products By"
      >
        <View style={styles.sortList}>
          {SORT_OPTIONS.map((opt) => {
            const isSelected = opt.id === sortBy;
            return (
              <TouchableOpacity
                key={opt.id}
                onPress={() => {
                  setSortBy(opt.id);
                  setSortSheetVisible(false);
                }}
                style={[
                  styles.sortOptionRow,
                  isSelected && styles.sortOptionRowActive,
                ]}
              >
                <Text
                  style={[
                    styles.sortOptionText,
                    isSelected && styles.sortOptionTextActive,
                  ]}
                >
                  {opt.label}
                </Text>
                {isSelected && (
                  <Icon name="check" size={18} color={colors.primary} />
                )}
              </TouchableOpacity>
            );
          })}
        </View>
      </BottomSheet>
    </View>
  );
}

export default ProductListScreen;

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: colors.background,
  },
  pageTitleRow: {
    paddingHorizontal: 16,
    paddingTop: 4,
    paddingBottom: 8,
    backgroundColor: colors.background,
  },
  pageTitle: {
    fontFamily: fonts.bold,
    fontSize: 20,
    color: colors.ink,
    lineHeight: 24,
  },
  pageSubtitle: {
    fontFamily: fonts.regular,
    fontSize: 12,
    color: colors.muted,
    marginTop: 2,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  searchContainer: {
    paddingHorizontal: 16,
    paddingTop: 10,
    paddingBottom: 8,
    backgroundColor: colors.surface,
  },
  filtersWrapper: {
    backgroundColor: colors.surface,
    paddingBottom: 8,
  },
  categoriesWrapper: {
    backgroundColor: colors.surface,
    paddingBottom: 10,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  chipsScroll: {
    paddingHorizontal: 16,
    gap: 8,
  },
  resultsBar: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 10,
    backgroundColor: colors.background,
  },
  countText: {
    fontFamily: fonts.medium,
    fontSize: 12,
    color: colors.muted,
  },
  sortButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 2,
  },
  sortLabel: {
    fontFamily: fonts.semiBold,
    fontSize: 12,
    color: colors.secondary,
  },
  listContent: {
    paddingBottom: 120,
  },
  fab: {
    position: 'absolute',
    bottom: 20,
    right: 20,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.primary,
    paddingVertical: 12,
    paddingHorizontal: 18,
    borderRadius: radii.full,
    gap: 6,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.25,
    shadowRadius: 6,
    elevation: 6,
  },
  fabText: {
    fontFamily: fonts.bold,
    fontSize: 12,
    color: '#FFFFFF',
    letterSpacing: 0.5,
  },
  sortList: {
    paddingBottom: 12,
  },
  sortOptionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 14,
    borderBottomWidth: 1,
    borderBottomColor: '#F3F0EC',
  },
  sortOptionRowActive: {
    backgroundColor: colors.blush,
    paddingHorizontal: 10,
    borderRadius: radii.md,
  },
  sortOptionText: {
    fontFamily: fonts.medium,
    fontSize: 14,
    color: colors.ink,
  },
  sortOptionTextActive: {
    fontFamily: fonts.bold,
    color: colors.primary,
  },
});
