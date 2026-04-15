const { getRedisClient } = require('../../config/redis');
const config = require('../../config');
const { OTP_LENGTH } = require('../constants');

/**
 * Generate a numeric OTP of given length
 */
const generateOTP = (length = OTP_LENGTH) => {
  const digits = '0123456789';
  let otp = '';
  for (let i = 0; i < length; i++) {
    otp += digits[Math.floor(Math.random() * 10)];
  }
  return otp;
};

/**
 * Store OTP in Redis
 */
const storeOTP = async (key, otp, expiryMinutes = null) => {
  const redis = getRedisClient();
  const ttl = (expiryMinutes || config.security.otpExpiryMinutes) * 60;
  await redis.setex(key, ttl, otp);
};

/**
 * Verify OTP from Redis
 */
const verifyOTP = async (key, otp) => {
  const redis = getRedisClient();
  const stored = await redis.get(key);
  if (!stored) return false;
  const valid = stored === otp;
  if (valid) await redis.del(key);
  return valid;
};

/**
 * Delete OTP from Redis
 */
const deleteOTP = async (key) => {
  const redis = getRedisClient();
  await redis.del(key);
};

/**
 * Store password reset token in Redis
 */
const storePasswordResetToken = async (email, token) => {
  const redis = getRedisClient();
  const key = `pwd_reset:${email}`;
  const ttl = config.security.passwordResetExpiryMinutes * 60;
  await redis.setex(key, ttl, token);
};

/**
 * Verify password reset token
 */
const verifyPasswordResetToken = async (email, token) => {
  const redis = getRedisClient();
  const key = `pwd_reset:${email}`;
  const stored = await redis.get(key);
  if (!stored) return false;
  const valid = stored === token;
  if (valid) await redis.del(key);
  return valid;
};

module.exports = {
  generateOTP,
  storeOTP,
  verifyOTP,
  deleteOTP,
  storePasswordResetToken,
  verifyPasswordResetToken,
};
