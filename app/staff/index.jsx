import React, { useState, useCallback } from 'react';
import {
  View,
  Text,
  FlatList,
  TouchableOpacity,
  RefreshControl,
  Alert,
  StyleSheet,
} from 'react-native';
import { colors, fonts, radii } from '@/theme';
import { AppHeader } from '@/components/layout';
import {
  StatusBadge,
  EmptyState,
  Button,
  BottomSheet,
  FormField,
  SegmentedControl,
  Icon,
} from '@/components/ui';
import { useAppStore } from '@/store/useAppStore';
import { useAuthStore } from '@/store/useAuthStore';

export default function StaffManagementScreen() {
  const currentUser = useAuthStore((s) => s.user);
  const isAdmin = currentUser?.role === 'admin';

  const staff = useAppStore((s) => s.staff);
  const fetchStaff = useAppStore((s) => s.fetchStaff);
  const inviteStaff = useAppStore((s) => s.inviteStaff);
  const updateStaff = useAppStore((s) => s.updateStaff);

  const [refreshing, setRefreshing] = useState(false);

  const [inviteOpen, setInviteOpen] = useState(false);
  const [inviteName, setInviteName] = useState('');
  const [inviteEmail, setInviteEmail] = useState('');
  const [inviteRole, setInviteRole] = useState('staff');
  const [inviting, setInviting] = useState(false);

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    await fetchStaff();
    setRefreshing(false);
  }, [fetchStaff]);

  const handleInvite = async () => {
    if (inviteName.trim().length < 2) {
      Alert.alert('Validation Error', 'Name must be at least 2 characters.');
      return;
    }
    if (!inviteEmail.trim().includes('@')) {
      Alert.alert('Validation Error', 'Enter a valid email address.');
      return;
    }

    setInviting(true);
    try {
      await inviteStaff({
        name: inviteName.trim(),
        email: inviteEmail.trim().toLowerCase(),
        role: inviteRole,
      });
      setInviteOpen(false);
      setInviteName('');
      setInviteEmail('');
      setInviteRole('staff');
      Alert.alert('Added', 'Demo staff member added to in-memory team list.');
    } catch (err) {
      Alert.alert('Invite Failed', err?.message || 'Could not add staff member.');
    } finally {
      setInviting(false);
    }
  };

  const handleToggleActive = (member) => {
    if (member.id === currentUser?.id) {
      Alert.alert('Blocked', 'You cannot disable your own demo admin account.');
      return;
    }
    const nextActive = !member.active;
    Alert.alert(
      nextActive ? 'Reactivate Staff' : 'Disable Staff',
      `${nextActive ? 'Enable' : 'Disable'} ${member.name}?`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: nextActive ? 'Enable' : 'Disable',
          style: nextActive ? 'default' : 'destructive',
          onPress: async () => {
            await updateStaff(member.id, { active: nextActive });
          },
        },
      ]
    );
  };

  const handleToggleRole = (member) => {
    if (member.id === currentUser?.id) {
      Alert.alert('Blocked', 'You cannot demote your own demo admin account.');
      return;
    }
    const nextRole = member.role === 'admin' ? 'staff' : 'admin';
    Alert.alert(
      'Change Role',
      `Change ${member.name}'s role to ${nextRole.toUpperCase()}?`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Confirm',
          onPress: async () => {
            await updateStaff(member.id, { role: nextRole });
          },
        },
      ]
    );
  };

  if (!isAdmin) {
    return (
      <View style={styles.screen}>
        <AppHeader title="Staff Management" subtitle="ADMIN ONLY" showBack />
        <EmptyState
          icon="info"
          title="Admin access required"
          subtitle="Sign in with Demo Admin to view and manage team accounts."
        />
      </View>
    );
  }

  return (
    <View style={styles.screen}>
      <AppHeader
        title="Staff Management"
        subtitle={`${staff.length} demo team ${staff.length === 1 ? 'member' : 'members'}`}
        showBack
      />

      <FlatList
        data={staff}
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
          const isSelf = item.id === currentUser?.id;
          return (
            <View style={styles.card}>
              <View style={styles.topRow}>
                <View style={{ flex: 1, marginRight: 8 }}>
                  <Text style={styles.name}>
                    {item.name} {isSelf ? '(You)' : ''}
                  </Text>
                  <Text style={styles.email}>{item.email}</Text>
                </View>
                <StatusBadge
                  status={item.active ? 'active' : 'disabled'}
                  label={item.active ? 'ACTIVE' : 'DISABLED'}
                />
              </View>

              <View style={styles.bottomRow}>
                <Text style={styles.roleText}>Role: {item.role.toUpperCase()}</Text>
                {!isSelf && (
                  <View style={styles.actions}>
                    <Button
                      title={item.role === 'admin' ? 'MAKE STAFF' : 'MAKE ADMIN'}
                      onPress={() => handleToggleRole(item)}
                      variant="outline"
                      size="sm"
                    />
                    <Button
                      title={item.active ? 'DISABLE' : 'ENABLE'}
                      onPress={() => handleToggleActive(item)}
                      variant={item.active ? 'dark' : 'primary'}
                      size="sm"
                    />
                  </View>
                )}
              </View>
            </View>
          );
        }}
        ListEmptyComponent={
          <EmptyState
            icon="info"
            title="No staff accounts"
            subtitle="Tap ADD STAFF to add a demo team member."
          />
        }
      />

      <TouchableOpacity
        style={styles.fab}
        onPress={() => setInviteOpen(true)}
        activeOpacity={0.85}
      >
        <Icon name="add" size={20} color="#FFFFFF" />
        <Text style={styles.fabText}>ADD STAFF</Text>
      </TouchableOpacity>

      <BottomSheet
        visible={inviteOpen}
        onClose={() => setInviteOpen(false)}
        title="Add Demo Staff Member"
      >
        <View style={{ paddingBottom: 12 }}>
          <FormField
            label="Full Name"
            value={inviteName}
            onChangeText={setInviteName}
            placeholder="e.g. Rohan Joshi"
            required
          />
          <FormField
            label="Email Address"
            value={inviteEmail}
            onChangeText={setInviteEmail}
            placeholder="rohan@vardhman.demo"
            keyboardType="email-address"
            autoCapitalize="none"
            required
          />
          <Text style={styles.subLabel}>Role</Text>
          <SegmentedControl
            options={[
              { value: 'staff', label: 'Staff' },
              { value: 'admin', label: 'Admin' },
            ]}
            value={inviteRole}
            onChange={setInviteRole}
          />

          <Button
            title={inviting ? 'ADDING...' : 'ADD MEMBER'}
            onPress={handleInvite}
            loading={inviting}
            disabled={inviting}
            style={{ marginTop: 16 }}
          />
        </View>
      </BottomSheet>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: colors.background,
  },
  listContent: {
    padding: 16,
    paddingBottom: 100,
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
    alignItems: 'flex-start',
    marginBottom: 8,
  },
  name: {
    fontFamily: fonts.bold,
    fontSize: 14,
    color: colors.ink,
  },
  email: {
    fontFamily: fonts.regular,
    fontSize: 12,
    color: colors.muted,
    marginTop: 2,
  },
  bottomRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderTopWidth: 1,
    borderTopColor: '#F3F0EC',
    paddingTop: 10,
    gap: 8,
  },
  roleText: {
    fontFamily: fonts.semiBold,
    fontSize: 11,
    color: colors.secondary,
  },
  actions: {
    flexDirection: 'row',
    gap: 8,
  },
  subLabel: {
    fontFamily: fonts.semiBold,
    fontSize: 12,
    color: colors.secondary,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
    marginBottom: 8,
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
});
