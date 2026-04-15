module.exports = {
  // JWT
  JWT_ACCESS_TOKEN: 'access_token',
  JWT_REFRESH_TOKEN: 'refresh_token',

  // Redis key prefixes
  REDIS_KEYS: {
    REFRESH_TOKEN: 'rt:',
    OTP: 'otp:',
    PASSWORD_RESET: 'pwd_reset:',
    BLACKLIST_TOKEN: 'bl:',
    CACHE_USER: 'user:',
    CACHE_PRODUCT: 'product:',
    CACHE_CATEGORY: 'cat:',
    CART: 'cart:',
    SESSION: 'session:',
  },

  // Roles
  ROLES: {
    SUPER_ADMIN: 'super_admin',
    ADMIN: 'admin',
    BUYER: 'buyer',
    STUDENT: 'student',
    SALES: 'sales',
    SUPPORT: 'support',
    SERVICE_PROVIDER: 'service_provider',
  },

  // User statuses
  USER_STATUS: {
    ACTIVE: 'ACTIVE',
    INACTIVE: 'INACTIVE',
    SUSPENDED: 'SUSPENDED',
    PENDING_VERIFY: 'PENDING_VERIFY',
  },

  // Order statuses
  ORDER_STATUS: {
    PLACED: 'PLACED',
    CONFIRMED: 'CONFIRMED',
    PACKED: 'PACKED',
    SHIPPED: 'SHIPPED',
    DELIVERED: 'DELIVERED',
    CANCELLED: 'CANCELLED',
    RETURNED: 'RETURNED',
  },

  // Payment statuses
  PAYMENT_STATUS: {
    PENDING: 'PENDING',
    PAID: 'PAID',
    FAILED: 'FAILED',
    REFUNDED: 'REFUNDED',
    PARTIALLY_REFUNDED: 'PARTIALLY_REFUNDED',
  },

  // Ticket statuses
  TICKET_STATUS: {
    OPEN: 'OPEN',
    ACKNOWLEDGED: 'ACKNOWLEDGED',
    DIAGNOSING: 'DIAGNOSING',
    IN_PROGRESS: 'IN_PROGRESS',
    COMPLETED: 'COMPLETED',
    CLOSED: 'CLOSED',
    ESCALATED: 'ESCALATED',
  },

  // Review statuses
  REVIEW_STATUS: {
    PENDING: 'PENDING',
    APPROVED: 'APPROVED',
    REJECTED: 'REJECTED',
  },

  // Coupon types
  COUPON_TYPE: {
    FLAT: 'FLAT',
    PERCENTAGE: 'PERCENTAGE',
  },

  // HTTP status codes
  HTTP: {
    OK: 200,
    CREATED: 201,
    NO_CONTENT: 204,
    BAD_REQUEST: 400,
    UNAUTHORIZED: 401,
    FORBIDDEN: 403,
    NOT_FOUND: 404,
    CONFLICT: 409,
    UNPROCESSABLE: 422,
    TOO_MANY_REQUESTS: 429,
    INTERNAL_ERROR: 500,
    SERVICE_UNAVAILABLE: 503,
  },

  // Cache TTLs (seconds)
  CACHE_TTL: {
    SHORT: 300,       // 5 minutes
    MEDIUM: 1800,     // 30 minutes
    LONG: 3600,       // 1 hour
    VERY_LONG: 86400, // 24 hours
  },

  // OTP
  OTP_LENGTH: 6,

  // Order number prefix
  ORDER_PREFIX: 'ORD',
  TICKET_PREFIX: 'TKT',
  INVOICE_PREFIX: 'INV',

  // Pagination
  DEFAULT_PAGE_LIMIT: 20,
  MAX_PAGE_LIMIT: 100,

  // Shipment status
  SHIPMENT_STATUS: {
    CREATED: 'CREATED',
    PICKED_UP: 'PICKED_UP',
    IN_TRANSIT: 'IN_TRANSIT',
    OUT_FOR_DELIVERY: 'OUT_FOR_DELIVERY',
    DELIVERED: 'DELIVERED',
    FAILED: 'FAILED',
    RETURNED: 'RETURNED',
  },
};
