import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { colors, fonts, radii } from '@/theme';

export function StatusBadge({ status, label, style, textStyle, onPress, accessibilityLabel }) {
  const normStatus = (status || label || '').toLowerCase().replace(/[\s-]/g, '_');

  let bg = colors.surface;
  let text = colors.ink;
  let border = colors.border;
  let displayText = label || status;

  switch (normStatus) {
    case 'new':
    case 'placed':
      bg = colors.blush;
      text = colors.primary;
      border = colors.blushBorder;
      displayText = label || 'NEW';
      break;
    case 'packed':
      bg = colors.amberTile;
      text = colors.warningText;
      border = '#FDE68A';
      displayText = label || 'PACKED';
      break;
    case 'shipped':
      bg = '#EFF6FF';
      text = '#1E40AF';
      border = '#BFDBFE';
      displayText = label || 'SHIPPED';
      break;
    case 'out_for_delivery':
      bg = '#FFF7ED';
      text = '#C2410C';
      border = '#FED7AA';
      displayText = label || 'OUT FOR DELIVERY';
      break;
    case 'delivered':
    case 'completed':
    case 'active':
    case 'published':
    case 'approved':
      bg = colors.successBg;
      text = colors.success;
      border = colors.successBorder;
      displayText = label || displayText;
      break;
    case 'requested':
    case 'low_stock':
      bg = colors.warningBg;
      text = colors.warningText;
      border = colors.warningTagBorder;
      displayText = label || String(displayText).replace(/_/g, ' ');
      break;
    case 'cancelled':
    case 'rejected':
    case 'out_of_stock':
      bg = colors.blush;
      text = colors.error;
      border = colors.blushBorder;
      displayText = label || String(displayText).replace(/_/g, ' ');
      break;
    case 'draft':
    case 'disabled':
      bg = colors.draftBg;
      text = colors.muted;
      border = colors.border;
      displayText = label || displayText;
      break;
    default:
      break;
  }

  const badgeBody = (
    <View style={[styles.badge, { backgroundColor: bg, borderColor: border }, style]}>
      <Text style={[styles.text, { color: text }, textStyle]}>{displayText}</Text>
    </View>
  );

  if (onPress) {
    return (
      <TouchableOpacity
        onPress={onPress}
        activeOpacity={0.7}
        hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
        accessibilityRole="button"
        accessibilityLabel={accessibilityLabel || `Filter by ${displayText}`}
      >
        {badgeBody}
      </TouchableOpacity>
    );
  }

  return badgeBody;
}

const styles = StyleSheet.create({
  badge: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: radii.sm,
    borderWidth: 1,
    alignSelf: 'flex-start',
    alignItems: 'center',
    justifyContent: 'center',
  },
  text: {
    fontFamily: fonts.bold,
    fontSize: 10,
    lineHeight: 12,
    letterSpacing: 0.5,
    textTransform: 'uppercase',
  },
});
