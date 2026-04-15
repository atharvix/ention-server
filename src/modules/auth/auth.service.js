const crypto = require('crypto');
const dayjs = require('dayjs');
const authRepository = require('./auth.repository');
const { hashPassword, comparePassword } = require('../../common/utils/bcrypt.util');
const { signAccessToken, signRefreshToken, verifyRefreshToken } = require('../../common/utils/jwt.util');
const { storePasswordResetToken, verifyPasswordResetToken } = require('../../common/utils/otp.util');
const { setCache, deleteCache } = require('../../common/utils/cache.util');
const { sendTemplatedEmail } = require('../../common/utils/email.util');
const { REDIS_KEYS, ROLES } = require('../../common/constants');
const {
  BadRequestError,
  UnauthorizedError,
  NotFoundError,
  ConflictError,
} = require('../../common/errors');
const config = require('../../config');

class AuthService {
  /**
   * Register a new user
   */
  async register(data) {
    const { email, password, firstName, lastName, phone } = data;

    // Check if email already exists
    const existing = await authRepository.findUserByEmail(email);
    if (existing) {
      throw new ConflictError('Email is already registered');
    }

    // Get default buyer role
    const role = await authRepository.findRoleByName(ROLES.BUYER);
    if (!role) throw new BadRequestError('Default role not found. Run seed first.');

    const passwordHash = await hashPassword(password);

    const user = await authRepository.createUser({
      email,
      passwordHash,
      firstName,
      lastName,
      phone: phone || undefined,
      roleId: role.id,
      status: 'ACTIVE', // Auto-activate; use PENDING_VERIFY if email verification needed
    });

    // Send welcome email (non-blocking)
    sendTemplatedEmail(email, 'welcome', { firstName }).catch(() => {});

    return this._sanitizeUser(user);
  }

  /**
   * Login user and return tokens
   */
  async login(email, password, meta = {}) {
    const user = await authRepository.findUserByEmail(email);

    if (!user) {
      throw new UnauthorizedError('Invalid email or password');
    }

    if (user.status === 'SUSPENDED') {
      throw new UnauthorizedError('Your account has been suspended', 'ACCOUNT_SUSPENDED');
    }

    if (user.status === 'INACTIVE') {
      throw new UnauthorizedError('Your account is inactive', 'ACCOUNT_INACTIVE');
    }

    const passwordMatch = await comparePassword(password, user.passwordHash);
    if (!passwordMatch) {
      throw new UnauthorizedError('Invalid email or password');
    }

    const tokens = await this._issueTokens(user, meta);

    // Update last login
    await authRepository.updateUser(user.id, { lastLoginAt: new Date() });

    return { user: this._sanitizeUser(user), ...tokens };
  }

  /**
   * Refresh access token
   */
  async refreshToken(token, meta = {}) {
    const stored = await authRepository.findRefreshToken(token);

    if (!stored || stored.isRevoked) {
      throw new UnauthorizedError('Invalid or expired refresh token', 'INVALID_REFRESH_TOKEN');
    }

    if (dayjs().isAfter(dayjs(stored.expiresAt))) {
      throw new UnauthorizedError('Refresh token expired', 'REFRESH_TOKEN_EXPIRED');
    }

    // Rotate refresh token
    await authRepository.revokeRefreshToken(token);

    const user = stored.user;
    if (!user || user.status !== 'ACTIVE') {
      throw new UnauthorizedError('Account is not active');
    }

    return this._issueTokens(user, meta);
  }

  /**
   * Logout user - revoke refresh token and blacklist access token
   */
  async logout(refreshToken, accessToken) {
    if (refreshToken) {
      await authRepository.revokeRefreshToken(refreshToken).catch(() => {});
    }

    // Blacklist access token for its remaining TTL
    if (accessToken) {
      const ttl = config.jwt.accessExpiresIn === '15m' ? 900 : 3600;
      await setCache(`${REDIS_KEYS.BLACKLIST_TOKEN}${accessToken}`, '1', ttl);
    }
  }

  /**
   * Initiate password reset
   */
  async forgotPassword(email) {
    const user = await authRepository.findUserByEmail(email);

    // Don't reveal if email exists
    if (!user) return;

    const token = crypto.randomBytes(32).toString('hex');
    await storePasswordResetToken(email, token);

    await sendTemplatedEmail(email, 'passwordReset', {
      firstName: user.firstName,
      token,
      email,
    }).catch(() => {});
  }

  /**
   * Reset password using token
   */
  async resetPassword(email, token, newPassword) {
    const valid = await verifyPasswordResetToken(email, token);
    if (!valid) {
      throw new BadRequestError('Invalid or expired password reset token');
    }

    const user = await authRepository.findUserByEmail(email);
    if (!user) {
      throw new NotFoundError('User not found');
    }

    const passwordHash = await hashPassword(newPassword);
    await authRepository.updateUser(user.id, { passwordHash });

    // Revoke all refresh tokens on password reset
    await authRepository.revokeAllUserRefreshTokens(user.id);
  }

  /**
   * Verify OTP (placeholder for phone OTP)
   */
  async verifyOtp(userId, otp) {
    // Placeholder - integrate with SMS provider
    // const key = `${REDIS_KEYS.OTP}${userId}`;
    // const valid = await verifyOTP(key, otp);
    // if (!valid) throw new BadRequestError('Invalid or expired OTP');
    await authRepository.updateUser(userId, {
      isPhoneVerified: true,
      status: 'ACTIVE',
    });
    return true;
  }

  // ========================
  // Private helpers
  // ========================

  async _issueTokens(user, meta = {}) {
    const payload = {
      sub: user.id,
      email: user.email,
      roleId: user.roleId,
      roleName: user.role.name,
    };

    const accessToken = signAccessToken(payload);
    const refreshToken = signRefreshToken({ sub: user.id });

    const expiresAt = dayjs().add(7, 'day').toDate();
    await authRepository.createRefreshToken({
      userId: user.id,
      token: refreshToken,
      expiresAt,
      userAgent: meta.userAgent,
      ipAddress: meta.ipAddress,
    });

    return { accessToken, refreshToken };
  }

  _sanitizeUser(user) {
    const { passwordHash, ...safe } = user;
    return safe;
  }
}

module.exports = new AuthService();
