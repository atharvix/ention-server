const { getRedisClient } = require('../../config/redis');

/**
 * Get a cached value from Redis
 */
const getCache = async (key) => {
  const redis = getRedisClient();
  const value = await redis.get(key);
  if (!value) return null;
  try {
    return JSON.parse(value);
  } catch {
    return value;
  }
};

/**
 * Set a value in Redis cache
 */
const setCache = async (key, value, ttlSeconds = 3600) => {
  const redis = getRedisClient();
  const serialized = typeof value === 'string' ? value : JSON.stringify(value);
  await redis.setex(key, ttlSeconds, serialized);
};

/**
 * Delete a cache key
 */
const deleteCache = async (key) => {
  const redis = getRedisClient();
  await redis.del(key);
};

/**
 * Delete multiple cache keys by pattern
 */
const deleteCachePattern = async (pattern) => {
  const redis = getRedisClient();
  const keys = await redis.keys(pattern);
  if (keys.length > 0) {
    await redis.del(...keys);
  }
};

/**
 * Cache-aside pattern helper
 */
const withCache = async (key, ttl, fetchFn) => {
  const cached = await getCache(key);
  if (cached !== null) return cached;
  const fresh = await fetchFn();
  if (fresh !== null && fresh !== undefined) {
    await setCache(key, fresh, ttl);
  }
  return fresh;
};

module.exports = {
  getCache,
  setCache,
  deleteCache,
  deleteCachePattern,
  withCache,
};
