import { LOW_STOCK_THRESHOLD, ORDER_STATUS_LABELS } from '../constants';
import { formatClassRange } from '../utils/classes';
import { formatShortTime } from '../utils/format';
import { DEMO_USERS } from './demoData';

const IST_OFFSET_MS = 5.5 * 60 * 60 * 1000;

export function makeId(prefix = 'id') {
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`;
}

function toIstDayKey(dateInput) {
  const date = new Date(dateInput);
  if (Number.isNaN(date.getTime())) return '';
  const ist = new Date(date.getTime() + IST_OFFSET_MS);
  return `${ist.getUTCFullYear()}-${ist.getUTCMonth()}-${ist.getUTCDate()}`;
}

export function getIstDateGroup(isoString) {
  const todayKey = toIstDayKey(Date.now());
  const yesterdayKey = toIstDayKey(Date.now() - 24 * 60 * 60 * 1000);
  const itemKey = toIstDayKey(isoString);
  if (itemKey === todayKey) return 'TODAY';
  if (itemKey === yesterdayKey) return 'YESTERDAY';
  return 'EARLIER';
}

export function formatNotification(notification) {
  return {
    ...notification,
    group: getIstDateGroup(notification.createdAt),
    timestamp: formatShortTime(notification.createdAt),
  };
}

export function formatOrder(order) {
  return {
    ...order,
    timeFormatted: formatShortTime(order.createdAt),
  };
}

export function formatExchange(exchange) {
  return {
    ...exchange,
    timeFormatted: formatShortTime(exchange.createdAt),
  };
}

export function normalizeProduct(product, schools = []) {
  const schoolObj = product.schoolId
    ? schools.find((s) => String(s.id) === String(product.schoolId))
    : null;
  const sizes = Array.isArray(product.sizes)
    ? product.sizes.map((s, idx) => ({
        variantId: s.variantId || `${product.id}-var-${idx}-${s.size}`,
        size: String(s.size ?? ''),
        color: s.color || 'Default',
        stock: Math.max(0, Number.parseInt(s.stock, 10) || 0),
      }))
    : [];
  const totalStock = sizes.reduce((sum, s) => sum + s.stock, 0);
  const hasLowVariant = sizes.some((s) => s.stock > 0 && s.stock <= LOW_STOCK_THRESHOLD);

  let status = 'PUBLISHED';
  if (product.draft) status = 'DRAFT';
  else if (totalStock === 0) status = 'OUT_OF_STOCK';
  else if (hasLowVariant || totalStock <= LOW_STOCK_THRESHOLD) status = 'LOW_STOCK';

  const classes = Array.isArray(product.classes) ? product.classes : [];

  return {
    ...product,
    sizes,
    totalStock,
    stock: totalStock,
    status,
    sellingPrice: Number(product.sellingPrice ?? product.price) || 0,
    price: Number(product.sellingPrice ?? product.price) || 0,
    mrp: Number(product.mrp ?? product.sellingPrice ?? product.price) || 0,
    schoolName: schoolObj ? schoolObj.shortName || schoolObj.name : 'Universal',
    school: schoolObj ? schoolObj.name : 'Universal',
    classesSummary: formatClassRange(classes),
  };
}

export function computeSchoolsWithCounts(schools = [], products = []) {
  return schools.map((school) => {
    const productCount = products.filter(
      (p) => String(p.schoolId || '') === String(school.id)
    ).length;
    return {
      ...school,
      board: school.board || school.affiliationBoard || 'CBSE',
      affiliationBoard: school.affiliationBoard || school.board || 'CBSE',
      classRangeDisplay: school.classRangeDisplay || formatClassRange(school.classes || []),
      productCount,
    };
  });
}

export function computeLowStockItems(
  products = [],
  schools = [],
  threshold = LOW_STOCK_THRESHOLD
) {
  const items = [];
  for (const product of products) {
    if (product.draft) continue;
    const schoolObj = product.schoolId
      ? schools.find((s) => String(s.id) === String(product.schoolId))
      : null;
    const schoolLabel = schoolObj ? schoolObj.shortName || schoolObj.name : 'Universal';

    for (const variant of product.sizes || []) {
      const qty = Number(variant.stock) || 0;
      if (qty <= threshold) {
        items.push({
          id: variant.variantId,
          variantId: variant.variantId,
          productId: product.id,
          name: product.name,
          title: product.name,
          school: schoolLabel,
          size: variant.size,
          color: variant.color || 'Default',
          sizeInfo: `Size ${variant.size}${variant.color && variant.color !== 'Default' ? ` (${variant.color})` : ''}`,
          unitsLeft: qty,
          unitsLeftText: qty === 0 ? 'Out of stock' : `Only ${qty} left`,
        });
      }
    }
  }
  return items.sort((a, b) => a.unitsLeft - b.unitsLeft);
}

export function buildRecentOrders(orders = [], limit = 5) {
  return [...orders]
    .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
    .slice(0, limit)
    .map((order) => {
      const firstItem = order.items?.[0];
      const extraCount = (order.items?.length || 0) - 1;
      const itemLabel = firstItem
        ? `${firstItem.name}${extraCount > 0 ? ` +${extraCount} more` : ''}`
        : 'Uniform order';
      return {
        id: order.id,
        orderNumber: order.number,
        school: order.school || 'UNIVERSAL',
        item: itemLabel,
        amount: Number(order.total) || 0,
        status: order.status,
        statusLabel: ORDER_STATUS_LABELS[order.status] || order.status,
        time: formatShortTime(order.createdAt),
      };
    });
}

export function computeDashboardSummary({
  orders = [],
  products = [],
  schools = [],
  exchanges = [],
  notifications = [],
  targetRevenue = 10000,
}) {
  const todayKey = toIstDayKey(Date.now());
  const nonCancelled = orders.filter((o) => o.status !== 'cancelled');
  const todayOrders = orders.filter((o) => toIstDayKey(o.createdAt) === todayKey);
  const todayNonCancelled = nonCancelled.filter((o) => toIstDayKey(o.createdAt) === todayKey);

  const revenue = todayNonCancelled.reduce((sum, o) => sum + (Number(o.total) || 0), 0);
  const lowStockCount = computeLowStockItems(products, schools).length;
  const activeSkus = products.filter((p) => !p.draft).length;
  const pendingOrdersCount = orders.filter(
    (o) => o.status === 'new' || o.status === 'packed'
  ).length;
  const pendingExchangesCount = exchanges.filter(
    (e) => e.status === 'requested' || e.status === 'approved'
  ).length;
  const unreadAlertsCount = notifications.filter((n) => !n.read).length;

  const targetPercent =
    targetRevenue > 0 ? Math.min(100, Math.round((revenue / targetRevenue) * 100)) : 0;

  return {
    ordersToday: todayOrders.length,
    ordersDiff: `${pendingOrdersCount} awaiting dispatch`,
    revenue,
    revenueDiff: `${todayNonCancelled.length} paid/active today`,
    activeSkus,
    schoolsCount: schools.length,
    lowStockCount,
    targetPercent,
    actionItemsCount: pendingOrdersCount + pendingExchangesCount + lowStockCount,
    pendingOrdersCount,
    pendingExchangesCount,
    unreadAlertsCount,
  };
}

export function filterOrdersList(orders = [], { status, query } = {}) {
  let list = [...orders].sort(
    (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
  );
  if (status && status !== 'all') {
    const normalized = String(status).toLowerCase();
    list = list.filter((o) => String(o.status || '').toLowerCase() === normalized);
  }
  if (query && query.trim()) {
    const q = query.trim().toLowerCase();
    list = list.filter(
      (o) =>
        (o.number || '').toLowerCase().includes(q) ||
        (o.school || '').toLowerCase().includes(q) ||
        (o.addressSnapshot?.name || '').toLowerCase().includes(q) ||
        (o.items || []).some((item) => (item.name || '').toLowerCase().includes(q))
    );
  }
  return list.map(formatOrder);
}

export function filterExchangesList(exchanges = [], { status } = {}) {
  let list = [...exchanges].sort(
    (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
  );
  if (status && status !== 'all') {
    list = list.filter((e) => e.status === status);
  }
  return list.map(formatExchange);
}

export const demoAuthService = {
  loginWithCredentials(email, password) {
    const cleanEmail = String(email || '').trim().toLowerCase();
    if (!cleanEmail || !cleanEmail.includes('@')) {
      throw new Error('Please enter a valid demo email address.');
    }
    if (!password || String(password).length < 4) {
      throw new Error('Enter any password (min 4 characters) for demo sign in.');
    }
    if (cleanEmail === DEMO_USERS.staff.email) {
      return { user: { ...DEMO_USERS.staff }, token: 'demo-session-staff' };
    }
    // Derive a friendly display name for custom demo emails while defaulting to admin role.
    const isAdminEmail =
      cleanEmail === DEMO_USERS.admin.email || !cleanEmail.includes('staff');
    const baseUser = isAdminEmail ? DEMO_USERS.admin : DEMO_USERS.staff;
    return {
      user: {
        ...baseUser,
        email: cleanEmail,
      },
      token: `demo-session-${baseUser.role}`,
    };
  },
  loginAsRole(role = 'admin') {
    const picked = role === 'staff' ? DEMO_USERS.staff : DEMO_USERS.admin;
    return {
      user: { ...picked },
      token: `demo-session-${picked.role}`,
    };
  },
};
