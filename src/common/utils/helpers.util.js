const dayjs = require('dayjs');
const { ORDER_PREFIX, TICKET_PREFIX, INVOICE_PREFIX } = require('../constants');

/**
 * Generate a unique order number
 */
const generateOrderNumber = () => {
  const timestamp = Date.now().toString(36).toUpperCase();
  const random = Math.random().toString(36).substring(2, 6).toUpperCase();
  return `${ORDER_PREFIX}-${timestamp}-${random}`;
};

/**
 * Generate a unique ticket number
 */
const generateTicketNumber = () => {
  const timestamp = Date.now().toString(36).toUpperCase();
  const random = Math.random().toString(36).substring(2, 5).toUpperCase();
  return `${TICKET_PREFIX}-${timestamp}-${random}`;
};

/**
 * Generate a unique invoice number
 */
const generateInvoiceNumber = () => {
  const date = dayjs().format('YYYYMMDD');
  const random = Math.random().toString(36).substring(2, 6).toUpperCase();
  return `${INVOICE_PREFIX}-${date}-${random}`;
};

/**
 * Convert a string to a URL-friendly slug
 */
const slugify = (str) => {
  return str
    .toLowerCase()
    .trim()
    .replace(/[^\w\s-]/g, '')
    .replace(/[\s_-]+/g, '-')
    .replace(/^-+|-+$/g, '');
};

/**
 * Omit keys from an object
 */
const omit = (obj, keys) => {
  const result = { ...obj };
  keys.forEach((key) => delete result[key]);
  return result;
};

/**
 * Pick keys from an object
 */
const pick = (obj, keys) => {
  return keys.reduce((result, key) => {
    if (key in obj) result[key] = obj[key];
    return result;
  }, {});
};

/**
 * Sleep utility for async flows
 */
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

/**
 * Check if value is a valid UUID
 */
const isValidUUID = (str) => {
  const uuidRegex = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
  return uuidRegex.test(str);
};

/**
 * Calculate discount amount based on coupon type
 */
const calculateDiscount = (coupon, subtotal) => {
  if (!coupon) return 0;
  if (subtotal < Number(coupon.minCartValue)) return 0;

  let discount = 0;
  if (coupon.type === 'FLAT') {
    discount = Number(coupon.value);
  } else if (coupon.type === 'PERCENTAGE') {
    discount = (subtotal * Number(coupon.value)) / 100;
    if (coupon.maxDiscount) {
      discount = Math.min(discount, Number(coupon.maxDiscount));
    }
  }
  return Math.min(discount, subtotal);
};

/**
 * Get pagination params from query
 */
const getPaginationParams = (query, maxLimit = 100) => {
  const page = Math.max(1, parseInt(query.page, 10) || 1);
  const limit = Math.min(maxLimit, Math.max(1, parseInt(query.limit, 10) || 20));
  const skip = (page - 1) * limit;
  return { page, limit, skip };
};

module.exports = {
  generateOrderNumber,
  generateTicketNumber,
  generateInvoiceNumber,
  slugify,
  omit,
  pick,
  sleep,
  isValidUUID,
  calculateDiscount,
  getPaginationParams,
};
