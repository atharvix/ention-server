const Redis = require('ioredis');
const config = require('./index');
const logger = require('./logger');

let redisClient = null;

const createRedisClient = () => {
  const client = new Redis({
    host: config.redis.host,
    port: config.redis.port,
    password: config.redis.password || undefined,
    db: config.redis.db,
    retryStrategy: (times) => {
      if (times > 5) {
        logger.error('Redis: max retries reached, giving up');
        return null;
      }
      const delay = Math.min(times * 200, 2000);
      logger.warn({ attempt: times, delay }, 'Redis: reconnecting');
      return delay;
    },
    lazyConnect: false,
    enableReadyCheck: true,
  });

  client.on('connect', () => logger.info('Redis: connected'));
  client.on('ready', () => logger.info('Redis: ready'));
  client.on('error', (err) => logger.error({ err }, 'Redis: error'));
  client.on('close', () => logger.warn('Redis: connection closed'));
  client.on('reconnecting', () => logger.info('Redis: reconnecting'));

  return client;
};

const getRedisClient = () => {
  if (!redisClient) {
    redisClient = createRedisClient();
  }
  return redisClient;
};

module.exports = { getRedisClient };
