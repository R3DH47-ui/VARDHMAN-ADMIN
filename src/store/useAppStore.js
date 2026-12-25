import { create } from 'zustand';
import { ALLOWED_ORDER_NEXT, ALLOWED_EXCHANGE_NEXT, ORDER_STATUS_LABELS } from '@/constants';
import { formatClassRange } from '@/utils/classes';
import {
  createInitialSchools,
  createInitialProducts,
  createInitialOrders,
  createInitialExchanges,
  createInitialStaff,
  createInitialNotifications,
  makeId,
  formatNotification,
  formatOrder,
  normalizeProduct,
  computeSchoolsWithCounts,
  computeLowStockItems,
  buildRecentOrders,
  computeDashboardSummary,
  filterOrdersList,
  filterExchangesList,
} from '@/demo';

function deriveState({ schoolsRaw, productsRaw, allOrders, allExchanges, staff, rawNotifications }) {
  const products = productsRaw.map((p) => normalizeProduct(p, schoolsRaw));
  const schools = computeSchoolsWithCounts(schoolsRaw, products);
  const lowStockItems = computeLowStockItems(products, schools);
  const notifications = [...rawNotifications]
    .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
    .map(formatNotification);
  const recentOrders = buildRecentOrders(allOrders, 5);
  const dashboardSummary = computeDashboardSummary({
    orders: allOrders,
    products,
    schools,
    exchanges: allExchanges,
    notifications,
  });

  return {
    schoolsRaw,
    productsRaw,
    schools,
    products,
    allOrders,
    recentOrders,
    lowStockItems,
    allExchanges,
    exchanges: filterExchangesList(allExchanges),
    staff,
    rawNotifications,
    notifications,
    dashboardSummary,
    lastSyncedAt: new Date().toISOString(),
  };
}

function createFreshSeedState() {
  const schoolsRaw = createInitialSchools();
  const productsRaw = createInitialProducts();
  const allOrders = createInitialOrders();
  const allExchanges = createInitialExchanges();
  const staff = createInitialStaff();
  const rawNotifications = createInitialNotifications();
  const derived = deriveState({
    schoolsRaw,
    productsRaw,
    allOrders,
    allExchanges,
    staff,
    rawNotifications,
  });
  return {
    ...derived,
    orders: filterOrdersList(allOrders),
    ordersTotalCount: allOrders.length,
    loading: false,
    initError: null,
    productsError: null,
    schoolsError: null,
    ordersError: null,
    exchangesError: null,
    staffError: null,
    alertsError: null,
  };
}

/**
 * In-memory Demo App Store (no backend, no API imports, no network calls).
 * Every mutation updates source arrays and recomputes KPIs, low stock,
 * recent orders, and school product counts immediately.
 */
export const useAppStore = create((set, get) => ({
  ...createFreshSeedState(),

  loadInitialData: async () => {
    const state = get();
    set({
      ...deriveState({
        schoolsRaw: state.schoolsRaw,
        productsRaw: state.productsRaw,
        allOrders: state.allOrders,
        allExchanges: state.allExchanges,
        staff: state.staff,
        rawNotifications: state.rawNotifications,
      }),
      loading: false,
      initError: null,
    });
  },

  initData: async () => get().loadInitialData(),

  resetDemoData: () => {
    set(createFreshSeedState());
  },

  resetData: () => {
    // On logout, restore clean demo state so next preview starts fresh.
    set(createFreshSeedState());
  },

  getUnreadCount: () => get().rawNotifications.filter((n) => !n.read).length,

  // ── Products ────────────────────────────────────────────────
  fetchProducts: async () => {
    const state = get();
    const derived = deriveState(state);
    set({ ...derived, productsError: null });
    return derived.products;
  },

  addProduct: async (payload) => {
    const state = get();
    const newId = makeId('prod');
    const cleanSku = `VSU-DEMO-${Math.floor(100 + Math.random() * 900)}`;
    const newProduct = {
      id: newId,
      sku: cleanSku,
      name: payload.name,
      schoolId: payload.schoolId || null,
      category: payload.category || 'shirts',
      gender: payload.gender || 'Unisex',
      description: payload.description || '',
      sellingPrice: Number(payload.sellingPrice ?? payload.price) || 0,
      price: Number(payload.sellingPrice ?? payload.price) || 0,
      mrp: Number(payload.mrp ?? payload.sellingPrice ?? payload.price) || 0,
      classes: Array.isArray(payload.classes) ? payload.classes : [],
      image: payload.localImage || null,
      photos: Array.isArray(payload.photos) ? payload.photos : [],
      isSetItem: Boolean(payload.isSetItem),
      draft: Boolean(payload.draft),
      sizes: (payload.sizes || []).map((s, idx) => ({
        variantId: s.variantId || `${newId}-v${idx}`,
        size: String(s.size || '').trim(),
        color: String(s.color || 'Default').trim() || 'Default',
        stock: Math.max(0, Number.parseInt(s.stock, 10) || 0),
      })),
    };

    const productsRaw = [newProduct, ...state.productsRaw];
    const note = {
      id: makeId('ntf'),
      type: 'NEW_ORDER',
      category: 'inventory',
      title: newProduct.draft ? `Draft Saved: ${newProduct.name}` : `Product Published: ${newProduct.name}`,
      description: `${newProduct.sizes.length} size variants added to demo catalog.`,
      tags: ['CATALOG', newProduct.draft ? 'DRAFT' : 'LIVE'],
      read: false,
      createdAt: new Date().toISOString(),
      targetRoute: `/products/new?editId=${newId}`,
    };
    const rawNotifications = [note, ...state.rawNotifications];
    const derived = deriveState({ ...state, productsRaw, rawNotifications });
    set({ ...derived, productsError: null });
    return derived.products.find((p) => p.id === newId);
  },

  updateProduct: async (id, payload) => {
    const state = get();
    const targetId = String(id);
    const productsRaw = state.productsRaw.map((p) => {
      if (String(p.id) !== targetId) return p;
      return {
        ...p,
        name: payload.name,
        schoolId: payload.schoolId || null,
        category: payload.category || p.category,
        gender: payload.gender || p.gender,
        description: payload.description ?? p.description,
        sellingPrice: Number(payload.sellingPrice ?? payload.price) || 0,
        price: Number(payload.sellingPrice ?? payload.price) || 0,
        mrp: Number(payload.mrp ?? payload.sellingPrice ?? payload.price) || 0,
        classes: Array.isArray(payload.classes) ? payload.classes : p.classes,
        photos: Array.isArray(payload.photos) ? payload.photos : p.photos,
        isSetItem: Boolean(payload.isSetItem),
        draft: Boolean(payload.draft),
        sizes: (payload.sizes || p.sizes).map((s, idx) => ({
          variantId: s.variantId || `${targetId}-v${idx}-${Date.now()}`,
          size: String(s.size || '').trim(),
          color: String(s.color || 'Default').trim() || 'Default',
          stock: Math.max(0, Number.parseInt(s.stock, 10) || 0),
        })),
      };
    });

    const derived = deriveState({ ...state, productsRaw });
    set({ ...derived, productsError: null });
    return derived.products.find((p) => String(p.id) === targetId);
  },

  deleteProduct: async (id) => {
    const state = get();
    const targetId = String(id);
    const productsRaw = state.productsRaw.filter((p) => String(p.id) !== targetId);
    const derived = deriveState({ ...state, productsRaw });
    set({ ...derived, productsError: null });
  },

  adjustVariantStock: async (variantId, delta, reason = 'Manual adjustment') => {
    const state = get();
    const change = Number.parseInt(delta, 10);
    if (Number.isNaN(change) || change === 0) {
      throw new Error('Enter a non-zero integer stock change.');
    }

    let updatedInfo = null;
    const productsRaw = state.productsRaw.map((p) => {
      let touched = false;
      const sizes = (p.sizes || []).map((v) => {
        if (String(v.variantId) !== String(variantId)) return v;
        touched = true;
        const nextStock = Math.max(0, (Number(v.stock) || 0) + change);
        updatedInfo = {
          productName: p.name,
          size: v.size,
          stock: nextStock,
          available: nextStock,
        };
        return { ...v, stock: nextStock };
      });
      return touched ? { ...p, sizes } : p;
    });

    if (!updatedInfo) {
      throw new Error('Variant not found in demo inventory.');
    }

    const note = {
      id: makeId('ntf'),
      type: 'LOW_STOCK',
      category: 'inventory',
      title: `Stock Adjusted: ${updatedInfo.productName} (${updatedInfo.size})`,
      description: `${change > 0 ? `+${change}` : change} units • ${reason}. New stock: ${updatedInfo.stock}.`,
      tags: ['STOCK', change > 0 ? 'RESTOCK' : 'DEDUCT'],
      read: false,
      createdAt: new Date().toISOString(),
      targetRoute: '/(tabs)/products?lowStock=1',
    };
    const rawNotifications = [note, ...state.rawNotifications];
    const derived = deriveState({ ...state, productsRaw, rawNotifications });
    set({ ...derived });
    return updatedInfo;
  },

  // ── Schools ─────────────────────────────────────────────────
  fetchSchools: async () => {
    const state = get();
    const derived = deriveState(state);
    set({ ...derived, schoolsError: null });
    return derived.schools;
  },

  addSchool: async (payload) => {
    const state = get();
    const id = makeId('sch');
    const classes = Array.isArray(payload.classes) ? payload.classes : [];
    const newSchool = {
      id,
      name: payload.name,
      shortName: (payload.shortName || payload.name.split(' ')[0] || 'SCHOOL').toUpperCase(),
      board: payload.board || 'CBSE',
      affiliationBoard: payload.board || 'CBSE',
      location: payload.location || '',
      address: payload.address || '',
      classes,
      classRangeDisplay: formatClassRange(classes),
      logoUrl: payload.logoUrl || null,
      showInCustomerApp: payload.showInCustomerApp !== false,
      productCount: 0,
    };
    const schoolsRaw = [...state.schoolsRaw, newSchool];
    const derived = deriveState({ ...state, schoolsRaw });
    set({ ...derived, schoolsError: null });
    return derived.schools.find((s) => s.id === id);
  },

  updateSchool: async (id, payload) => {
    const state = get();
    const targetId = String(id);
    const schoolsRaw = state.schoolsRaw.map((s) => {
      if (String(s.id) !== targetId) return s;
      const classes = Array.isArray(payload.classes) ? payload.classes : s.classes;
      return {
        ...s,
        name: payload.name,
        shortName: (payload.shortName || s.shortName || payload.name.split(' ')[0]).toUpperCase(),
        board: payload.board || s.board,
        affiliationBoard: payload.board || s.affiliationBoard,
        location: payload.location ?? s.location,
        address: payload.address ?? s.address,
        classes,
        classRangeDisplay: formatClassRange(classes),
        logoUrl: payload.logoUrl !== undefined ? payload.logoUrl : s.logoUrl,
        showInCustomerApp:
          payload.showInCustomerApp !== undefined
            ? payload.showInCustomerApp
            : s.showInCustomerApp,
      };
    });
    const derived = deriveState({ ...state, schoolsRaw });
    set({ ...derived, schoolsError: null });
    return derived.schools.find((s) => String(s.id) === targetId);
  },

  deleteSchool: async (id) => {
    const state = get();
    const targetId = String(id);
    const schoolsRaw = state.schoolsRaw.filter((s) => String(s.id) !== targetId);
    // Reassign deleted school's products to Universal so catalog remains consistent.
    const productsRaw = state.productsRaw.map((p) =>
      String(p.schoolId || '') === targetId ? { ...p, schoolId: null } : p
    );
    const derived = deriveState({ ...state, schoolsRaw, productsRaw });
    set({ ...derived, schoolsError: null });
  },

  // ── Orders ──────────────────────────────────────────────────
  fetchOrders: async ({ status, query } = {}) => {
    const filtered = filterOrdersList(get().allOrders, { status, query });
    set({
      orders: filtered,
      ordersTotalCount: filtered.length,
      ordersError: null,
    });
    return filtered;
  },

  getOrderById: (id) => {
    const found = get().allOrders.find((o) => String(o.id) === String(id));
    return found ? formatOrder(found) : null;
  },

  updateOrderStatus: async (id, payload) => {
    const state = get();
    const targetId = String(id);
    const existing = state.allOrders.find((o) => String(o.id) === targetId);
    if (!existing) throw new Error('Order not found.');

    const nextStatus = payload.status;
    const allowed = ALLOWED_ORDER_NEXT[existing.status] || [];
    if (!allowed.includes(nextStatus)) {
      throw new Error(
        `Cannot move order from ${ORDER_STATUS_LABELS[existing.status] || existing.status} to ${ORDER_STATUS_LABELS[nextStatus] || nextStatus}.`
      );
    }

    const nowIso = new Date().toISOString();
    const event = {
      id: makeId('ev'),
      status: nextStatus,
      note:
        payload.note ||
        (nextStatus === 'cancelled' && payload.cancelReason
          ? payload.cancelReason
          : `Moved to ${ORDER_STATUS_LABELS[nextStatus] || nextStatus}.`),
      createdAt: nowIso,
    };

    const updatedOrder = {
      ...existing,
      status: nextStatus,
      courier: payload.courier || existing.courier,
      trackingNumber: payload.trackingNumber || existing.trackingNumber,
      eta: payload.eta || (nextStatus === 'delivered' ? 'Delivered' : existing.eta),
      cancelReason:
        nextStatus === 'cancelled' ? payload.cancelReason || 'Cancelled in demo' : existing.cancelReason,
      paymentStatus:
        nextStatus === 'delivered' && existing.paymentMethod === 'cod'
          ? 'paid'
          : nextStatus === 'cancelled' && existing.paymentStatus === 'paid'
          ? 'refunded'
          : existing.paymentStatus,
      events: [...(existing.events || []), event],
    };

    const allOrders = state.allOrders.map((o) =>
      String(o.id) === targetId ? updatedOrder : o
    );

    // If order is cancelled, restock its items in demo inventory.
    let productsRaw = state.productsRaw;
    if (nextStatus === 'cancelled' && existing.items?.length) {
      productsRaw = state.productsRaw.map((p) => ({
        ...p,
        sizes: (p.sizes || []).map((v) => {
          const match = existing.items.find((i) => i.variantId === v.variantId);
          return match ? { ...v, stock: v.stock + (Number(match.qty) || 0) } : v;
        }),
      }));
    }

    const note = {
      id: makeId('ntf'),
      type: 'NEW_ORDER',
      category: 'orders',
      title: `Order #${updatedOrder.number} → ${ORDER_STATUS_LABELS[nextStatus] || nextStatus}`,
      description: event.note,
      tags: [String(updatedOrder.school || 'ORDER').toUpperCase(), nextStatus.toUpperCase()],
      read: false,
      createdAt: nowIso,
      targetRoute: `/orders/${updatedOrder.id}`,
    };

    const rawNotifications = [note, ...state.rawNotifications];
    const derived = deriveState({ ...state, productsRaw, allOrders, rawNotifications });
    set({
      ...derived,
      orders: filterOrdersList(allOrders),
      ordersTotalCount: allOrders.length,
      ordersError: null,
    });
    return formatOrder(updatedOrder);
  },

  // ── Exchanges ───────────────────────────────────────────────
  fetchExchanges: async ({ status } = {}) => {
    const filtered = filterExchangesList(get().allExchanges, { status });
    set({ exchanges: filtered, exchangesError: null });
    return filtered;
  },

  updateExchangeStatus: async (id, payload) => {
    const state = get();
    const targetId = String(id);
    const existing = state.allExchanges.find((e) => String(e.id) === targetId);
    if (!existing) throw new Error('Exchange request not found.');

    const allowed = ALLOWED_EXCHANGE_NEXT[existing.status] || [];
    if (!allowed.includes(payload.status)) {
      throw new Error(`Invalid transition from ${existing.status} to ${payload.status}.`);
    }

    const updated = {
      ...existing,
      status: payload.status,
      adminNote: payload.adminNote ?? existing.adminNote,
    };

    const allExchanges = state.allExchanges.map((e) =>
      String(e.id) === targetId ? updated : e
    );

    let productsRaw = state.productsRaw;
    if (payload.status === 'completed' && payload.restockReturned && existing.originalVariantId) {
      productsRaw = state.productsRaw.map((p) => ({
        ...p,
        sizes: (p.sizes || []).map((v) =>
          v.variantId === existing.originalVariantId
            ? { ...v, stock: v.stock + (Number(existing.qty) || 1) }
            : v
        ),
      }));
    }

    const note = {
      id: makeId('ntf'),
      type: 'EXCHANGE_REQUEST',
      category: 'exchanges',
      title: `Exchange ${payload.status.toUpperCase()} (#${existing.orderNumber})`,
      description: `${existing.originalItemName} (${existing.originalSize} → ${existing.requestedSize})${payload.restockReturned && payload.status === 'completed' ? ' • Returned unit restocked' : ''}.`,
      tags: ['EXCHANGE', payload.status.toUpperCase()],
      read: false,
      createdAt: new Date().toISOString(),
      targetRoute: '/exchanges',
    };

    const rawNotifications = [note, ...state.rawNotifications];
    const derived = deriveState({ ...state, productsRaw, allExchanges, rawNotifications });
    set({ ...derived, exchangesError: null });
    return updated;
  },

  // ── Staff ───────────────────────────────────────────────────
  fetchStaff: async () => {
    set({ staffError: null });
    return get().staff;
  },

  inviteStaff: async (payload) => {
    const state = get();
    const email = String(payload.email || '').trim().toLowerCase();
    if (state.staff.some((m) => m.email.toLowerCase() === email)) {
      throw new Error('A staff account with this email already exists.');
    }
    const newMember = {
      id: makeId('staff'),
      name: payload.name.trim(),
      email,
      role: payload.role === 'admin' ? 'admin' : 'staff',
      active: true,
      createdAt: new Date().toISOString(),
    };
    const staff = [...state.staff, newMember];
    set({ staff, staffError: null });
    return newMember;
  },

  updateStaff: async (id, payload) => {
    const state = get();
    const staff = state.staff.map((m) =>
      String(m.id) === String(id) ? { ...m, ...payload } : m
    );
    set({ staff, staffError: null });
    return staff.find((m) => String(m.id) === String(id));
  },

  // ── Notifications ───────────────────────────────────────────
  markNotificationAsRead: async (id) => {
    const state = get();
    const rawNotifications = state.rawNotifications.map((n) =>
      String(n.id) === String(id) ? { ...n, read: true } : n
    );
    const derived = deriveState({ ...state, rawNotifications });
    set({ ...derived, alertsError: null });
  },

  markAllNotificationsAsRead: async () => {
    const state = get();
    const rawNotifications = state.rawNotifications.map((n) => ({ ...n, read: true }));
    const derived = deriveState({ ...state, rawNotifications });
    set({ ...derived, alertsError: null });
  },
}));
