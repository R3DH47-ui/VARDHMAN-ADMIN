import { LOW_STOCK_THRESHOLD } from '../constants';

export { LOW_STOCK_THRESHOLD };

/**
 * Formats an amount into Indian Rupee representation (e.g. ₹42,860)
 * @param {number} amount
 * @returns {string}
 */
export function formatINR(amount) {
  if (amount === undefined || amount === null || Number.isNaN(Number(amount))) return '₹0';
  const formatted = new Intl.NumberFormat('en-IN', {
    maximumFractionDigits: 0,
  }).format(Number(amount));
  return `₹${formatted}`;
}

/**
 * Format ISO timestamp into a short readable string for lists.
 */
export function formatShortTime(value) {
  if (!value) return '';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return String(value);

  const diffMs = Date.now() - date.getTime();
  if (diffMs >= 0 && diffMs < 60 * 1000) return 'Just now';
  if (diffMs >= 60 * 1000 && diffMs < 60 * 60 * 1000) {
    return `${Math.floor(diffMs / 60000)}m ago`;
  }
  if (diffMs >= 60 * 60 * 1000 && diffMs < 24 * 60 * 60 * 1000) {
    return `${Math.floor(diffMs / 3600000)}h ago`;
  }

  return date.toLocaleString('en-IN', {
    day: '2-digit',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export function isValidHttpsUrl(value) {
  if (!value || typeof value !== 'string') return false;
  try {
    return new URL(value.trim()).protocol === 'https:';
  } catch (_) {
    return false;
  }
}

export function plural(count, singular, pluralForm) {
  return count === 1 ? singular : pluralForm;
}
