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
import { Card, FormField, Toggle, BottomSheet, Icon } from '@/components/ui';
import { ClassChipGrid } from '@/components/schools/ClassChipGrid';
import { LogoUploader } from '@/components/schools/LogoUploader';
import { useAppStore } from '@/store/useAppStore';
import { AFFILIATION_BOARDS } from '@/constants';
import { ALL_CLASSES } from '@/utils/classes';

export default function AddSchoolScreen() {
  const router = useRouter();
  const params = useLocalSearchParams();
  const editId = params.editId ? String(params.editId) : null;

  const schools = useAppStore((s) => s.schools);
  const addSchool = useAppStore((s) => s.addSchool);
  const updateSchool = useAppStore((s) => s.updateSchool);
  const deleteSchool = useAppStore((s) => s.deleteSchool);

  const existingSchool = useMemo(
    () => (editId ? schools.find((s) => String(s.id) === editId) : null),
    [editId, schools]
  );

  const [logoUrl, setLogoUrl] = useState(existingSchool?.logoUrl || null);
  const [schoolName, setSchoolName] = useState(existingSchool?.name || '');
  const [shortName, setShortName] = useState(existingSchool?.shortName || '');
  const [board, setBoard] = useState(existingSchool?.board || 'CBSE');
  const [address, setAddress] = useState(existingSchool?.address || '');
  const [location, setLocation] = useState(existingSchool?.location || '');
  const [selectedClasses, setSelectedClasses] = useState(
    existingSchool?.classes?.length > 0 ? [...existingSchool.classes] : ALL_CLASSES.slice(0, 11)
  );
  const [showInCustomerApp, setShowInCustomerApp] = useState(
    existingSchool?.showInCustomerApp !== undefined
      ? existingSchool.showInCustomerApp
      : true
  );

  const [boardSheetVisible, setBoardSheetVisible] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);

  const activeBoardLabel =
    AFFILIATION_BOARDS.find((b) => b.value === board)?.label || board;

  const handleSaveSchool = async () => {
    const trimmedName = schoolName.trim();
    if (trimmedName.length < 2) {
      Alert.alert('Validation Error', 'School name must be at least 2 characters.');
      return;
    }
    if (trimmedName.length > 150) {
      Alert.alert('Validation Error', 'School name must not exceed 150 characters.');
      return;
    }
    if (selectedClasses.length === 0) {
      Alert.alert('Validation Error', 'Please select at least one class.');
      return;
    }

    setIsSubmitting(true);
    try {
      const payload = {
        name: trimmedName,
        shortName: shortName.trim() || undefined,
        board,
        address: address.trim(),
        location: location.trim(),
        classes: selectedClasses,
        logoUrl: logoUrl || null,
        showInCustomerApp,
      };

      if (existingSchool) {
        await updateSchool(existingSchool.id, payload);
        Alert.alert('Updated', 'School details updated in demo store!', [
          { text: 'OK', onPress: () => router.back() },
        ]);
      } else {
        await addSchool(payload);
        Alert.alert('Saved', 'New demo school added!', [
          { text: 'OK', onPress: () => router.back() },
        ]);
      }
    } catch (err) {
      Alert.alert('Save Failed', err?.message || 'Failed to save school.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDelete = () => {
    if (!existingSchool) return;
    Alert.alert(
      'Delete School',
      `Remove "${existingSchool.name}"? Its products will switch to Universal.`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: async () => {
            setIsDeleting(true);
            try {
              await deleteSchool(existingSchool.id);
              router.back();
            } catch (err) {
              Alert.alert('Delete Failed', err?.message || 'Could not delete school.');
            } finally {
              setIsDeleting(false);
            }
          },
        },
      ]
    );
  };

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      style={styles.screen}
    >
      <AppHeader
        title={existingSchool ? 'Edit School' : 'Add School'}
        subtitle="PARTNER INSTITUTION (DEMO)"
        showBack
        rightActions={
          existingSchool ? (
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
          <LogoUploader logoUri={logoUrl} onChangeLogo={setLogoUrl} />
        </Card>

        <Card style={styles.formCard}>
          <Text style={styles.cardHeader}>School Details</Text>

          <FormField
            label="School Name"
            value={schoolName}
            onChangeText={setSchoolName}
            placeholder="e.g. Greenfield Public School"
            required
          />

          <FormField
            label="Short Name (Optional)"
            value={shortName}
            onChangeText={setShortName}
            placeholder="e.g. GREENFIELD"
          />

          <FormField
            label="Affiliation Board"
            value={activeBoardLabel}
            editable={false}
            onPress={() => setBoardSheetVisible(true)}
            rightIcon={<Icon name="expand-more" size={20} color={colors.secondary} />}
          />

          <FormField
            label="City / Area (Location)"
            value={location}
            onChangeText={setLocation}
            placeholder="e.g. Civil Lines, Ludhiana"
          />

          <FormField
            label="Full Address"
            value={address}
            onChangeText={setAddress}
            placeholder="Campus address, sector, city, pin code..."
            multiline
            numberOfLines={2}
          />
        </Card>

        <Card style={styles.formCard}>
          <Text style={styles.cardHeader}>Classes covered by this school</Text>
          <Text style={styles.cardSub}>Select every class this school has.</Text>

          <ClassChipGrid
            selectedClasses={selectedClasses}
            onChangeClasses={setSelectedClasses}
            availableClasses={ALL_CLASSES}
            showPresets={true}
          />
        </Card>

        <Card style={styles.formCard}>
          <Toggle
            value={showInCustomerApp}
            onValueChange={setShowInCustomerApp}
            label="Show in customer app"
            description="Toggle demo visibility flag for customer storefront"
          />
        </Card>
      </ScrollView>

      <StickyActionBar
        leftTitle="CANCEL"
        onLeftPress={() => router.back()}
        rightTitle={existingSchool ? 'UPDATE SCHOOL' : 'SAVE SCHOOL'}
        onRightPress={handleSaveSchool}
        rightLoading={isSubmitting}
      />

      <BottomSheet
        visible={boardSheetVisible}
        onClose={() => setBoardSheetVisible(false)}
        title="Select Affiliation Board"
      >
        <View style={styles.boardList}>
          {AFFILIATION_BOARDS.map((b) => {
            const isSelected = b.value === board;
            return (
              <TouchableOpacity
                key={b.value}
                onPress={() => {
                  setBoard(b.value);
                  setBoardSheetVisible(false);
                }}
                style={[styles.boardOptionRow, isSelected && styles.boardOptionRowActive]}
              >
                <Text
                  style={[
                    styles.boardOptionText,
                    isSelected && styles.boardOptionTextActive,
                  ]}
                >
                  {b.label}
                </Text>
                {isSelected && <Icon name="check" size={18} color={colors.primary} />}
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
    marginBottom: 4,
  },
  cardSub: {
    fontFamily: fonts.regular,
    fontSize: 12,
    color: colors.muted,
    marginBottom: 12,
  },
  boardList: {
    paddingBottom: 12,
  },
  boardOptionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 14,
    borderBottomWidth: 1,
    borderBottomColor: '#F3F0EC',
  },
  boardOptionRowActive: {
    backgroundColor: colors.blush,
    paddingHorizontal: 10,
    borderRadius: radii.md,
  },
  boardOptionText: {
    fontFamily: fonts.medium,
    fontSize: 13,
    color: colors.ink,
    flex: 1,
    marginRight: 8,
  },
  boardOptionTextActive: {
    fontFamily: fonts.bold,
    color: colors.primary,
  },
});
