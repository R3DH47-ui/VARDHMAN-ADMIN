import React, { useRef, useEffect, useState } from 'react';
import {
  View,
  Text,
  Pressable,
  Animated,
  AccessibilityInfo,
  StyleSheet,
  useWindowDimensions,
  Platform,
  UIManager,
  LayoutAnimation,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useRouter, usePathname } from 'expo-router';
import { colors, fonts, radii, layout } from '@/theme';
import { Icon } from '@/components/ui';
import { useAppStore } from '@/store/useAppStore';

if (Platform.OS === 'android' && UIManager.setLayoutAnimationEnabledExperimental) {
  UIManager.setLayoutAnimationEnabledExperimental(true);
}

const TABS = [
  { name: 'index', label: 'Dashboard', icon: 'dashboard', path: '/(tabs)' },
  { name: 'products', label: 'Products', icon: 'shopping-bag', path: '/(tabs)/products' },
  { name: 'schools', label: 'Schools', icon: 'school', path: '/(tabs)/schools' },
  { name: 'notifications', label: 'Alerts', icon: 'notifications', path: '/(tabs)/notifications' },
];

function TabItem({ tab, isFocused, onPress, unreadCount, reduceMotion }) {
  const iconScale = useRef(new Animated.Value(isFocused ? 1.08 : 1)).current;
  const labelOpacity = useRef(new Animated.Value(isFocused ? 1 : 0)).current;
  const pressScale = useRef(new Animated.Value(1)).current;
  const prevFocused = useRef(isFocused);

  useEffect(() => {
    if (isFocused === prevFocused.current) return;
    prevFocused.current = isFocused;

    if (reduceMotion) {
      iconScale.setValue(isFocused ? 1.08 : 1);
      labelOpacity.setValue(isFocused ? 1 : 0);
      return;
    }

    if (isFocused) {
      Animated.parallel([
        Animated.spring(iconScale, {
          toValue: 1.08,
          useNativeDriver: true,
          speed: 20,
          bounciness: 8,
        }),
        Animated.timing(labelOpacity, {
          toValue: 1,
          duration: 180,
          useNativeDriver: true,
        }),
      ]).start();
    } else {
      Animated.parallel([
        Animated.timing(iconScale, {
          toValue: 1,
          duration: 150,
          useNativeDriver: true,
        }),
        Animated.timing(labelOpacity, {
          toValue: 0,
          duration: 120,
          useNativeDriver: true,
        }),
      ]).start();
    }
  }, [isFocused, reduceMotion, iconScale, labelOpacity]);

  const handlePressIn = () => {
    if (reduceMotion) return;
    Animated.spring(pressScale, {
      toValue: 0.94,
      useNativeDriver: true,
      speed: 24,
      bounciness: 4,
    }).start();
  };

  const handlePressOut = () => {
    if (reduceMotion) return;
    Animated.spring(pressScale, {
      toValue: 1,
      useNativeDriver: true,
      speed: 20,
      bounciness: 8,
    }).start();
  };

  const isAlertTab = tab.name === 'notifications';
  const alertSuffix = isAlertTab && unreadCount > 0 ? `, ${unreadCount} unread alerts` : '';

  return (
    <Pressable
      accessibilityRole="tab"
      accessibilityState={isFocused ? { selected: true } : { selected: false }}
      accessibilityLabel={`${tab.label} tab${alertSuffix}`}
      onPress={onPress}
      onPressIn={handlePressIn}
      onPressOut={handlePressOut}
      style={styles.touchTarget}
      hitSlop={{ top: 8, bottom: 8, left: 4, right: 4 }}
    >
      <Animated.View
        style={[
          styles.itemPill,
          isFocused ? styles.activeItemPill : styles.inactiveItemPill,
          { transform: [{ scale: pressScale }] },
        ]}
      >
        <View style={styles.iconWrap}>
          <Animated.View style={{ transform: [{ scale: iconScale }] }}>
            <Icon
              name={tab.icon}
              size={22}
              color={isFocused ? colors.primary : colors.muted}
            />
          </Animated.View>

          {isAlertTab && unreadCount > 0 && (
            <View style={styles.badge}>
              <Text style={styles.badgeText}>
                {unreadCount > 9 ? '9+' : unreadCount}
              </Text>
            </View>
          )}
        </View>

        {isFocused && (
          <Animated.Text
            numberOfLines={1}
            ellipsizeMode="tail"
            style={[styles.activeLabel, { opacity: labelOpacity }]}
          >
            {tab.label}
          </Animated.Text>
        )}
      </Animated.View>
    </Pressable>
  );
}

export function TabBar({ state, navigation }) {
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const pathname = usePathname();
  const unreadCount = useAppStore((s) => s.getUnreadCount());
  const { width: windowWidth } = useWindowDimensions();

  const [reduceMotion, setReduceMotion] = useState(false);

  useEffect(() => {
    const checkMotion = async () => {
      try {
        const isReduced = await AccessibilityInfo.isReduceMotionEnabled();
        setReduceMotion(isReduced);
      } catch (_) {
        /* ignore */
      }
    };
    void checkMotion();
    const sub = AccessibilityInfo.addEventListener('reduceMotionChanged', (val) => {
      setReduceMotion(val);
    });
    return () => {
      if (sub?.remove) sub.remove();
    };
  }, []);

  const routes = state?.routes || TABS.map((t) => ({ name: t.name, key: t.name }));
  const bottomMargin = Math.max(insets.bottom, layout.floatingTabBarBottom);
  const maxPillWidth = Math.min(windowWidth - 32, 420);

  return (
    <View
      style={[styles.floatingWrapper, { bottom: bottomMargin }]}
      pointerEvents="box-none"
    >
      <View style={[styles.pillContainer, { maxWidth: maxPillWidth }]}>
        {routes.map((route, index) => {
          const isFocused = state ? state.index === index : pathname.includes(route.name);
          const tabConfig = TABS.find((t) => t.name === route.name) || {
            label: route.name,
            icon: 'help-outline',
            path: `/(tabs)/${route.name}`,
          };

          const handlePress = () => {
            if (!reduceMotion) {
              LayoutAnimation.configureNext({
                duration: 220,
                create: {
                  type: LayoutAnimation.Types.easeInEaseOut,
                  property: LayoutAnimation.Properties.opacity,
                },
                update: {
                  type: LayoutAnimation.Types.easeInEaseOut,
                },
                delete: {
                  type: LayoutAnimation.Types.easeInEaseOut,
                  property: LayoutAnimation.Properties.opacity,
                },
              });
            }

            if (navigation && typeof navigation.emit === 'function') {
              const event = navigation.emit({
                type: 'tabPress',
                target: route.key,
                canPreventDefault: true,
              });
              if (event?.defaultPrevented) return;
            }

            if (navigation && typeof navigation.navigate === 'function') {
              navigation.navigate(route.name);
            } else if (route.name === 'index') {
              router.navigate('/(tabs)');
            } else {
              router.navigate(`/(tabs)/${route.name}`);
            }
          };

          return (
            <TabItem
              key={route.key || route.name}
              tab={tabConfig}
              isFocused={isFocused}
              onPress={handlePress}
              unreadCount={unreadCount}
              reduceMotion={reduceMotion}
            />
          );
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  floatingWrapper: {
    position: 'absolute',
    left: 0,
    right: 0,
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 999,
  },
  pillContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.surface,
    borderRadius: radii.full,
    paddingHorizontal: 6,
    paddingVertical: 5,
    borderWidth: 1,
    borderColor: colors.border,
    gap: 4,
    ...Platform.select({
      ios: {
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 6 },
        shadowOpacity: 0.12,
        shadowRadius: 14,
      },
      android: {
        elevation: 8,
      },
      default: {
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 6 },
        shadowOpacity: 0.12,
        shadowRadius: 14,
      },
    }),
  },
  touchTarget: {
    minHeight: 44,
    minWidth: 44,
    alignItems: 'center',
    justifyContent: 'center',
  },
  itemPill: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: radii.full,
  },
  activeItemPill: {
    backgroundColor: colors.blush,
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderWidth: 1,
    borderColor: colors.blushBorder,
  },
  inactiveItemPill: {
    backgroundColor: 'transparent',
    paddingHorizontal: 10,
    paddingVertical: 8,
  },
  iconWrap: {
    position: 'relative',
    alignItems: 'center',
    justifyContent: 'center',
    width: 26,
    height: 26,
  },
  badge: {
    position: 'absolute',
    top: -4,
    right: -8,
    minWidth: 16,
    height: 16,
    borderRadius: 8,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 3,
    borderWidth: 1.5,
    borderColor: colors.surface,
    zIndex: 10,
  },
  badgeText: {
    color: '#FFFFFF',
    fontFamily: fonts.bold,
    fontSize: 8.5,
    lineHeight: 11,
  },
  activeLabel: {
    fontFamily: fonts.semiBold,
    fontSize: 13,
    color: colors.primary,
    marginLeft: 6,
    letterSpacing: -0.2,
  },
});
