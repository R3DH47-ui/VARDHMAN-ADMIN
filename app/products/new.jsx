import React, { useState, useMemo } from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  StyleSheet,
  Alert,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import { useRouter, useLocalSearchParams } from 'expo-router';
import { colors, fonts, radii } from '@/theme';
import { AppHeader, StickyActionBar } from '@/components/layout';
import {
  Card,
  FormField,
  SegmentedControl,
  Chip,
  Toggle,
  BottomSheet,
  Icon,
} from '@/components/ui';
import { SizeStockTable } from '@/components/products/SizeStockTable';
import { PhotoUploader } from '@/components/products/PhotoUploader';
import { ClassChipGrid } from '@/components/schools/ClassChipGrid';
import { useAppStore } from '@/store/useAppStore';
import { PRODUCT_CATEGORIES, GENDERS } from '@/constants';
import { ALL_CLASSES } from '@/utils/classes';

function validateProductData({ name, sellingPrice, mrp, description, sizes }) {
  const trimmedName = name.trim();
  if (trimmedName.length < 2) {
    return 'Item name must be at least 2 characters.';
  }
  if (trimmedName.length > 150) {
    return 'Item name must not exceed 150 characters.';
  }

  const numPrice = Number(sellingPrice);
  if (!String(sellingPrice).trim() || Number.isNaN(numPrice) || numPrice <= 0 || numPrice > 1000000) {
    return 'Enter a valid selling price greater than ₹0.';
  }

  const numMrp = String(mrp).trim() ? Number(mrp) : numPrice;
  if (Number.isNaN(numMrp) || numMrp <= 0 || numMrp > 1000000) {
    return 'Enter a valid MRP greater than ₹0.';
  }

  if (numPrice > numMrp) {
    return `Selling price (₹${numPrice}) cannot exceed MRP (₹${numMrp}).`;
  }

  if (description.trim().length > 2000) {
    return 'Description must not exceed 2000 characters.';
  }

  if (!sizes || sizes.length === 0) {
    return 'Add at least one size variant.';
  }

  const seenKeys = new Set();
  for (const s of sizes) {
    const sizeLabel = String(s.size || '').trim();
    const colorLabel = String(s.color || 'Default').trim();
    if (!sizeLabel) {
      return 'Every row in the size table needs a size label (e.g. "28" or "M").';
    }
    const key = `${sizeLabel.toLowerCase()}::${colorLabel.toLowerCase()}`;
    if (seenKeys.has(key)) {
      return `Duplicate variant found for size "${sizeLabel}" (${colorLabel}).`;
    }
    seenKeys.add(key);

    const stockNum = Number(s.stock);
    if (Number.isNaN(stockNum) || stockNum < 0 || !Number.isInteger(stockNum)) {
      return `Stock for size "${sizeLabel}" must be a whole number >= 0.`;
    }
  }

  return null;
}

export default function AddProductScreen() {
  const router = useRouter();
  const params = useLocalSearchParams();
  const editId = params.editId ? String(params.editId) : null;

  const schools = useAppStore((s) => s.schools);
  const products = useAppStore((s) => s.products);
  const addProduct = useAppStore((s) => s.addProduct);
  const updateProduct = useAppStore((s) => s.updateProduct);
  const deleteProduct = useAppStore((s) => s.deleteProduct);

  const existingProduct = useMemo(
    () => (editId ? products.find((p) => String(p.id) === editId) : null),
    [editId, products]
  );

  const [photos, setPhotos] = useState(
    existingProduct?.photos ? [...existingProduct.photos] : []
  );
  const [schoolId, setSchoolId] = useState(
    existingProduct ? existingProduct.schoolId || '' : ''
  );
  const [selectedClasses, setSelectedClasses] = useState(
    existingProduct?.classes ? [...existingProduct.classes] : ['Class 1', 'Class 2', 'Class 3']
  );
  const [name, setName] = useState(existingProduct?.name || '');
  const [category, setCategory] = useState(existingProduct?.category || 'shirts');
  const [gender, setGender] = useState(existingProduct?.gender || 'Unisex');
  const [description, setDescription] = useState(existingProduct?.description || '');
  const [sellingPrice, setSellingPrice] = useState(
    existingProduct ? String(existingProduct.sellingPrice ?? existingProduct.price ?? '') : ''
  );
  const [mrp, setMrp] = useState(
    existingProduct ? String(existingProduct.mrp ?? '') : ''
  );
  const [sizes, setSizes] = useState(
    existingProduct?.sizes?.length > 0
      ? existingProduct.sizes.map((s) => ({
          variantId: s.variantId || null,
          size: String(s.size ?? ''),
          color: s.color || 'Default',
          stock: String(s.stock ?? 0),
        }))
      : [{ variantId: null, size: '28', color: 'Default', stock: '10' }]
  );
  const [includeInSet, setIncludeInSet] = useState(
    existingProduct ? Boolean(existingProduct.isSetItem) : false
  );
  const [isDraft, setIsDraft] = useState(
    existingProduct ? Boolean(existingProduct.draft) : false
  );

  const [schoolSheetVisible, setSchoolSheetVisible] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);

  const selectedSchool = useMemo(
    () => (schoolId ? schools.find((s) => String(s.id) === String(schoolId)) : null),
    [schools, schoolId]
  );

  const availableClasses =
    selectedSchool?.classes?.length > 0 ? selectedSchool.classes : ALL_CLASSES;

  const handleSave = async (draftOverride = null) => {
    const validationError = validateProductData({
      name,
      sellingPrice,
      mrp,
      description,
      sizes,
    });
    if (validationError) {
      Alert.alert('Validation Error', validationError);
      return;
    }

    const numPrice = Number(sellingPrice);
    const numMrp = String(mrp).trim() ? Number(mrp) : numPrice;

    const payload = {
      name: name.trim(),
      schoolId: schoolId || null,
      category,
      gender,
      description: description.trim(),
      sellingPrice: numPrice,
      price: numPrice,
      mrp: numMrp,
      classes: selectedClasses,
      photos,
      sizes,
      isSetItem: includeInSet,
      draft: draftOverride !== null ? draftOverride : isDraft,
    };

    setIsSubmitting(true);
    try {
      if (existingProduct) {
        await updateProduct(existingProduct.id, payload);
        Alert.alert('Updated', 'Product updated in demo catalog.', [
          { text: 'OK', onPress: () => router.back() },
        ]);
      } else {
        await addProduct(payload);
        Alert.alert('Saved', payload.draft ? 'Draft saved in demo catalog.' : 'Product published!', [
          { text: 'OK', onPress: () => router.back() },
        ]);
      }
    } catch (err) {
      Alert.alert('Save Failed', err?.message || 'Could not save product.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDelete = () => {
    if (!existingProduct) return;
    Alert.alert('Delete Product', `Remove "${existingProduct.name}" from the demo catalog?`, [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: async () => {
          setIsDeleting(true);
          try {
            await deleteProduct(existingProduct.id);
            router.back();
          } catch (err) {
            Alert.alert('Delete Failed', err?.message || 'Could not delete product.');
          } finally {
            setIsDeleting(false);
          }
        },
      },
    ]);
  };

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      style={styles.screen}
    >
      <AppHeader
        title={existingProduct ? 'Edit Product' : 'Add Product'}
        subtitle={existingProduct ? existingProduct.sku || existingProduct.id.slice(0, 8) : 'Demo catalog item'}
        showBack
        rightActions={
          existingProduct ? (
            <TouchableOpacity onPress={handleDelete} disabled={isDeleting}>
              <Icon name="delete" size={20} color={colors.error} />
            </TouchableOpacity>
          ) : null
        }
      />

      <ScrollView
        style={styles.container}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        <Card style={styles.formCard}>
          <PhotoUploader photos={photos} onChangePhotos={setPhotos} />
        </Card>

        <Card style={styles.formCard}>
          <Text style={styles.cardHeader}>School &amp; Class Mapping</Text>

          <FormField
            label="School"
            value={selectedSchool ? selectedSchool.name : 'Universal (All Schools)'}
            editable={false}
            onPress={() => setSchoolSheetVisible(true)}
            rightIcon={<Icon name="expand-more" size={20} color={colors.secondary} />}
          />

          <Text style={styles.subLabel}>Applies to classes</Text>
          <ClassChipGrid
            selectedClasses={selectedClasses}
            onChangeClasses={setSelectedClasses}
            availableClasses={availableClasses}
            showPresets={false}
          />
        </Card>

        <Card style={styles.formCard}>
          <Text style={styles.cardHeader}>Item Details</Text>

          <FormField
            label="Item name"
            value={name}
            onChangeText={setName}
            placeholder="e.g. Full-Sleeve Oxford Cotton Shirt"
            required
          />

          <Text style={styles.subLabel}>Category</Text>
          <View style={styles.categoryChipsGrid}>
            {PRODUCT_CATEGORIES.filter((c) => c.slug !== 'all').map((cat) => (
              <Chip
                key={cat.slug}
                label={cat.label}
                selected={category === cat.slug}
                onPress={() => setCategory(cat.slug)}
                size="sm"
                variant="dark"
              />
            ))}
          </View>

          <Text style={[styles.subLabel, { marginTop: 14 }]}>For</Text>
          <SegmentedControl options={GENDERS} value={gender} onChange={setGender} />

          <FormField
            label="Description"
            value={description}
            onChangeText={setDescription}
            placeholder="Fabric specs, features, washing instructions..."
            multiline
            numberOfLines={3}
            style={{ marginTop: 14 }}
          />
        </Card>

        <Card style={styles.formCard}>
          <Text style={styles.cardHeader}>Price &amp; Size Variants</Text>

          <View style={styles.priceRow}>
            <View style={styles.priceCol}>
              <FormField
                label="Selling Price (₹)"
                value={sellingPrice}
                onChangeText={setSellingPrice}
                keyboardType="numeric"
                prefix={<Text style={styles.currencyPrefix}>₹</Text>}
                required
              />
            </View>
            <View style={styles.priceCol}>
              <FormField
                label="MRP (₹)"
                value={mrp}
                onChangeText={setMrp}
                keyboardType="numeric"
                prefix={<Text style={styles.currencyPrefix}>₹</Text>}
              />
            </View>
          </View>

          <Text style={styles.helperText}>
            Sizes stay as strings (e.g. &quot;28&quot;, &quot;30&quot;, &quot;M&quot;, &quot;XL&quot;).
          </Text>
          <SizeStockTable sizes={sizes} onChangeSizes={setSizes} />
        </Card>

        <Card style={styles.formCard}>
          <Toggle
            value={includeInSet}
            onValueChange={setIncludeInSet}
            label="Mark as IN SET item"
            description="Highlights this garment as part of a prescribed school set"
          />
          <View style={{ height: 12 }} />
          <Toggle
            value={isDraft}
            onValueChange={setIsDraft}
            label="Keep as draft"
            description="Hidden from active SKUs until published"
          />
        </Card>
      </ScrollView>

      <StickyActionBar
        leftTitle="SAVE DRAFT"
        onLeftPress={() => handleSave(true)}
        rightTitle={existingProduct ? 'UPDATE ITEM' : 'PUBLISH ITEM'}
        onRightPress={() => handleSave(false)}
        rightLoading={isSubmitting}
      />

      <BottomSheet
        visible={schoolSheetVisible}
        onClose={() => setSchoolSheetVisible(false)}
        title="Select School"
      >
        <View style={styles.schoolList}>
          <TouchableOpacity
            onPress={() => {
              setSchoolId('');
              setSchoolSheetVisible(false);
            }}
            style={[styles.schoolOptionRow, !schoolId && styles.schoolOptionRowActive]}
          >
            <View>
              <Text style={[styles.schoolOptionName, !schoolId && styles.schoolOptionNameActive]}>
                Universal (No specific school)
              </Text>
              <Text style={styles.schoolOptionMeta}>Visible for all schools</Text>
            </View>
            {!schoolId && <Icon name="check" size={20} color={colors.primary} />}
          </TouchableOpacity>

          {schools.map((school) => {
            const isSelected = String(school.id) === String(schoolId);
            return (
              <TouchableOpacity
                key={school.id}
                onPress={() => {
                  setSchoolId(String(school.id));
                  if (school.classes?.length > 0) {
                    setSelectedClasses(school.classes);
                  }
                  setSchoolSheetVisible(false);
                }}
                style={[styles.schoolOptionRow, isSelected && styles.schoolOptionRowActive]}
              >
                <View>
                  <Text
                    style={[
                      styles.schoolOptionName,
                      isSelected && styles.schoolOptionNameActive,
                    ]}
                  >
                    {school.name}
                  </Text>
                  <Text style={styles.schoolOptionMeta}>
                    {school.board} • {school.productCount || 0} products
                  </Text>
                </View>
                {isSelected && <Icon name="check" size={20} color={colors.primary} />}
              </TouchableOpacity>
            );
          })}
        </View>
      </BottomSheet>
    </KeyboardAvoidingView>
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
    padding: 16,
    gap: 14,
    paddingBottom: 32,
  },
  formCard: {
    marginBottom: 0,
  },
  cardHeader: {
    fontFamily: fonts.bold,
    fontSize: 15,
    color: colors.ink,
    marginBottom: 6,
  },
  helperText: {
    fontFamily: fonts.regular,
    fontSize: 11,
    color: colors.muted,
    lineHeight: 15,
    marginBottom: 8,
  },
  subLabel: {
    fontFamily: fonts.semiBold,
    fontSize: 12,
    color: colors.secondary,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
    marginBottom: 8,
    marginTop: 6,
  },
  categoryChipsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  priceRow: {
    flexDirection: 'row',
    gap: 12,
  },
  priceCol: {
    flex: 1,
  },
  currencyPrefix: {
    fontFamily: fonts.bold,
    fontSize: 14,
    color: colors.secondary,
  },
  schoolList: {
    paddingBottom: 12,
  },
  schoolOptionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#F3F0EC',
  },
  schoolOptionRowActive: {
    backgroundColor: colors.blush,
    paddingHorizontal: 10,
    borderRadius: radii.md,
  },
  schoolOptionName: {
    fontFamily: fonts.semiBold,
    fontSize: 14,
    color: colors.ink,
  },
  schoolOptionNameActive: {
    color: colors.primary,
  },
  schoolOptionMeta: {
    fontFamily: fonts.regular,
    fontSize: 11,
    color: colors.muted,
    marginTop: 2,
  },
});
