export const spacing = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 20,
  xxl: 24,
};

export const radii = {
  sm: 6,
  md: 8,
  lg: 12,
  card: 16,
  formCard: 14,
  full: 9999,
};

export const layout = {
  headerHeight: 64,
  tabBarHeight: 64,
  floatingTabBarHeight: 56,
  floatingTabBarBottom: 12,
  floatingTabBarGap: 16,
  contentBottomClearance: 88,
  stickyBarHeight: 72,
  buttonHeight: 48,
  minTouchTarget: 44,
  pageGutter: 16,
};

export function getTabBarBottomClearance(bottomInset = 0) {
  const tabBottom = Math.max(bottomInset, layout.floatingTabBarBottom);
  return Math.max(
    layout.contentBottomClearance,
    layout.floatingTabBarHeight + tabBottom + layout.floatingTabBarGap
  );
}
