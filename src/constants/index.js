/**
 * Constants & Enums for Vardhman Admin UI Preview (Demo Mode)
 */

export const ORDER_STATUS = Object.freeze({
  NEW: 'new',
  PACKED: 'packed',
  SHIPPED: 'shipped',
  OUT_FOR_DELIVERY: 'out-for-delivery',
  DELIVERED: 'delivered',
  CANCELLED: 'cancelled',
});

export const ORDER_STATUS_LABELS = Object.freeze({
  new: 'New',
  placed: 'New',
  packed: 'Packed',
  shipped: 'Shipped',
  'out-for-delivery': 'Out for Delivery',
  delivered: 'Delivered',
  cancelled: 'Cancelled',
});

/**
 * Forward-only order transitions.
 */
export const ALLOWED_ORDER_NEXT = Object.freeze({
  new: ['packed', 'cancelled'],
  placed: ['packed', 'cancelled'],
  packed: ['shipped', 'cancelled'],
  shipped: ['out-for-delivery'],
  'out-for-delivery': ['delivered'],
  delivered: [],
  cancelled: [],
});

export const EXCHANGE_STATUS = Object.freeze({
  REQUESTED: 'requested',
  APPROVED: 'approved',
  REJECTED: 'rejected',
  COMPLETED: 'completed',
});

export const ALLOWED_EXCHANGE_NEXT = Object.freeze({
  requested: ['approved', 'rejected'],
  approved: ['completed', 'rejected'],
  rejected: [],
  completed: [],
});

export const PRODUCT_STATUS = Object.freeze({
  PUBLISHED: 'Published',
  LOW_STOCK: 'Low stock',
  OUT_OF_STOCK: 'Out of stock',
  DRAFT: 'Draft',
});

export const PRODUCT_CATEGORIES = Object.freeze([
  { id: 'all', slug: 'all', label: 'All' },
  { id: 'shirts', slug: 'shirts', label: 'Shirts' },
  { id: 'trousers', slug: 'trousers', label: 'Trousers' },
  { id: 'skirts', slug: 'skirts', label: 'Skirts' },
  { id: 'blazers', slug: 'blazers', label: 'Blazers' },
  { id: 'sweaters', slug: 'sweaters', label: 'Sweaters' },
  { id: 'accessories', slug: 'accessories', label: 'Accessories' },
  { id: 'footwear', slug: 'footwear', label: 'Footwear' },
]);

export const GENDERS = Object.freeze(['Boys', 'Girls', 'Unisex']);

export const AFFILIATION_BOARDS = Object.freeze([
  { value: 'CBSE', label: 'CBSE (Central Board of Secondary Education)' },
  { value: 'ICSE', label: 'ICSE / ISC (Council for the Indian School Cert.)' },
  { value: 'STATE', label: 'State Education Board' },
  { value: 'CAMBRIDGE', label: 'Cambridge Assessment International (CAIE)' },
  { value: 'IB', label: 'International Baccalaureate (IB)' },
]);

export const LOW_STOCK_THRESHOLD = 5;
