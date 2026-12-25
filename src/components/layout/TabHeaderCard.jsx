import React, { useState } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Alert } from 'react-native';
import { Image } from 'expo-image';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { colors, fonts, radii } from '@/theme';
import { Icon, BottomSheet } from '@/components/ui';
import { useAppStore } from '@/store/useAppStore';
import { useAuthStore } from '@/store/useAuthStore';

const VSU_LOGO = require('../../../assets/vsu-logo.jpeg');

export function TabHeaderCard() {
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const unreadCount = useAppStore((state) => state.getUnreadCount());
  const resetDemoData = useAppStore((state) => state.resetDemoData);
  const user = useAuthStore((s) => s.user);
  const logout = useAuthStore((s) => s.logout);
  const [menuOpen, setMenuOpen] = useState(false);

  const initials = user?.initials || (user?.name ? user.name.slice(0, 2).toUpperCase() : 'AD');
  const isAdmin = user?.role === 'admin';

  const handleResetDemo = () => {
    setMenuOpen(false);
    Alert.alert(
      'Reset Demo Data',
      'Restore all sample schools, products, orders, exchanges, staff, and alerts back to their starting state?',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Reset',
          onPress: () => {
            resetDemoData();
            Alert.alert('Demo Reset', 'All in-memory demo data has been restored.');
          },
        },
      ]
    );
  };

  const handleLogout = () => {
    setMenuOpen(false);
    Alert.alert('Log Out', 'Return to the Demo Sign In screen?', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Log Out',
        style: 'destructive',
        onPress: async () => {
          await logout();
          router.replace('/login');
        },
      },
    ]);
  };

  return (
    <View style={[styles.wrapper, { paddingTop: Math.max(insets.top, 8) + 4 }]}>
      <View style={styles.card}>
        <View style={styles.logoCircle}>
          <Image
            source={VSU_LOGO}
            style={styles.logoImage}
            contentFit="contain"
            accessibilityLabel="Vardhman Logo"
          />
        </View>

        <View style={styles.brandCol}>
          <Text style={styles.brandTitle} numberOfLines={1} ellipsizeMode="tail">
            Vardhman
          </Text>
          <View style={styles.subRow}>
            <Text style={styles.brandSubtitle} numberOfLines={1} ellipsizeMode="tail">
              Admin Portal
            </Text>
            <View style={styles.demoChip}>
              <Text style={styles.demoChipText}>DEMO</Text>
            </View>
          </View>
        </View>

        <View style={styles.rightActions}>
          <TouchableOpacity
            onPress={() => router.push('/(tabs)/products')}
            style={styles.actionBtn}
            hitSlop={{ top: 10, bottom: 10, left: 6, right: 6 }}
            accessibilityRole="button"
            accessibilityLabel="Search catalog"
          >
            <Icon name="search" size={20} color={colors.ink} />
          </TouchableOpacity>

          <TouchableOpacity
            onPress={() => router.push('/(tabs)/notifications')}
            style={styles.actionBtn}
            hitSlop={{ top: 10, bottom: 10, left: 6, right: 6 }}
            accessibilityRole="button"
            accessibilityLabel="Notifications"
          >
            <Icon name="notifications" size={20} color={colors.ink} />
            {unreadCount > 0 && (
              <View style={styles.notificationDot}>
                <Text style={styles.notificationDotText}>
                  {unreadCount > 9 ? '9+' : unreadCount}
                </Text>
              </View>
            )}
          </TouchableOpacity>

          <TouchableOpacity
            onPress={() => setMenuOpen(true)}
            style={styles.avatarBtn}
            hitSlop={{ top: 8, bottom: 8, left: 6, right: 6 }}
            accessibilityRole="button"
            accessibilityLabel="Account menu"
          >
            <Text style={styles.avatarText}>{initials}</Text>
          </TouchableOpacity>
        </View>
      </View>

      <BottomSheet
        visible={menuOpen}
        onClose={() => setMenuOpen(false)}
        title={user?.name || 'Demo Account'}
      >
        <View style={styles.menuContainer}>
          <View style={styles.menuUserMeta}>
            <Text style={styles.menuEmail}>{user?.email || 'demo@vardhman.demo'}</Text>
            <View style={styles.rolePill}>
              <Text style={styles.roleText}>{(user?.role || 'staff').toUpperCase()}</Text>
            </View>
          </View>

          <TouchableOpacity
            style={styles.menuRow}
            onPress={() => {
              setMenuOpen(false);
              router.push('/orders');
            }}
          >
            <Icon name="shopping-bag" size={20} color={colors.ink} />
            <Text style={styles.menuRowText}>Orders &amp; Dispatch</Text>
            <Icon name="chevron-right" size={18} color={colors.muted} />
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.menuRow}
            onPress={() => {
              setMenuOpen(false);
              router.push('/exchanges');
            }}
          >
            <Icon name="swap-horiz" size={20} color={colors.ink} />
            <Text style={styles.menuRowText}>Exchange Requests</Text>
            <Icon name="chevron-right" size={18} color={colors.muted} />
          </TouchableOpacity>

          {isAdmin && (
            <TouchableOpacity
              style={styles.menuRow}
              onPress={() => {
                setMenuOpen(false);
                router.push('/staff');
              }}
            >
              <Icon name="tune" size={20} color={colors.ink} />
              <Text style={styles.menuRowText}>Staff Management</Text>
              <Icon name="chevron-right" size={18} color={colors.muted} />
            </TouchableOpacity>
          )}

          <TouchableOpacity style={styles.menuRow} onPress={handleResetDemo}>
            <Icon name="refresh" size={20} color={colors.secondary} />
            <Text style={styles.menuRowText}>Reset Demo Data</Text>
            <Icon name="chevron-right" size={18} color={colors.muted} />
          </TouchableOpacity>

          <TouchableOpacity style={[styles.menuRow, styles.logoutRow]} onPress={handleLogout}>
            <Icon name="close" size={20} color={colors.error} />
            <Text style={styles.logoutText}>Log Out</Text>
          </TouchableOpacity>
        </View>
      </BottomSheet>
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    paddingHorizontal: 16,
    paddingBottom: 8,
    backgroundColor: colors.background,
  },
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    height: 66,
    borderRadius: 33,
    backgroundColor: '#FFFFFF',
    borderWidth: 1.5,
    borderColor: '#B0000F',
    paddingHorizontal: 9,
    shadowColor: '#B0000F',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.16,
    shadowRadius: 8,
    elevation: 3,
  },
  logoCircle: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: '#FFFFFF',
    overflow: 'hidden',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 2.5,
  },
  logoImage: {
    width: '100%',
    height: '100%',
  },
  brandCol: {
    marginLeft: 8,
    flex: 1,
    justifyContent: 'center',
  },
  brandTitle: {
    fontFamily: fonts.brand,
    fontSize: 21,
    lineHeight: 24,
    color: '#B0000F',
  },
  subRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginTop: 0.5,
  },
  brandSubtitle: {
    fontFamily: fonts.semiBold,
    fontSize: 12,
    lineHeight: 15,
    color: '#5F5E5E',
  },
  demoChip: {
    backgroundColor: colors.amberTile,
    borderWidth: 1,
    borderColor: colors.warningTagBorder,
    borderRadius: radii.sm,
    paddingHorizontal: 4,
    paddingVertical: 1,
  },
  demoChipText: {
    fontFamily: fonts.bold,
    fontSize: 8,
    color: colors.warningText,
    letterSpacing: 0.4,
  },
  rightActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    marginLeft: 4,
  },
  actionBtn: {
    width: 34,
    height: 34,
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
  },
  avatarBtn: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: colors.blush,
    borderWidth: 1,
    borderColor: colors.blushBorder,
    alignItems: 'center',
    justifyContent: 'center',
    marginLeft: 2,
  },
  avatarText: {
    fontFamily: fonts.bold,
    fontSize: 11,
    color: colors.primary,
  },
  notificationDot: {
    position: 'absolute',
    top: 2,
    right: 2,
    minWidth: 16,
    height: 16,
    borderRadius: 8,
    backgroundColor: '#B0000F',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 3,
    borderWidth: 1.5,
    borderColor: '#FFFFFF',
  },
  notificationDotText: {
    fontFamily: fonts.bold,
    fontSize: 9,
    color: '#FFFFFF',
    lineHeight: 11,
  },
  menuContainer: {
    paddingBottom: 12,
  },
  menuUserMeta: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingBottom: 12,
    marginBottom: 4,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  menuEmail: {
    fontFamily: fonts.regular,
    fontSize: 12,
    color: colors.muted,
    flex: 1,
    marginRight: 8,
  },
  rolePill: {
    backgroundColor: colors.blush,
    borderWidth: 1,
    borderColor: colors.blushBorder,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: radii.full,
  },
  roleText: {
    fontFamily: fonts.bold,
    fontSize: 10,
    color: colors.primary,
    letterSpacing: 0.5,
  },
  menuRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 14,
    gap: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#F3F0EC',
  },
  menuRowText: {
    flex: 1,
    fontFamily: fonts.medium,
    fontSize: 14,
    color: colors.ink,
  },
  logoutRow: {
    borderBottomWidth: 0,
    marginTop: 6,
  },
  logoutText: {
    flex: 1,
    fontFamily: fonts.bold,
    fontSize: 14,
    color: colors.error,
  },
});
