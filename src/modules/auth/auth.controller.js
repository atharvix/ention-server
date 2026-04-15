const authService = require('./auth.service');
const { successResponse, createdResponse } = require('../../common/responses');

class AuthController {
  /**
   * POST /auth/register
   */
  async register(req, res, next) {
    try {
      const user = await authService.register(req.body);
      return createdResponse(res, { user }, 'Registration successful');
    } catch (err) {
      next(err);
    }
  }

  /**
   * POST /auth/login
   */
  async login(req, res, next) {
    try {
      const { email, password } = req.body;
      const meta = { userAgent: req.headers['user-agent'], ipAddress: req.ip };
      const result = await authService.login(email, password, meta);

      // Set refresh token as httpOnly cookie
      res.cookie('refreshToken', result.refreshToken, {
        httpOnly: true,
        secure: process.env.NODE_ENV === 'production',
        sameSite: 'strict',
        maxAge: 7 * 24 * 60 * 60 * 1000,
        path: '/api/v1/auth',
      });

      return successResponse(
        res,
        { user: result.user, accessToken: result.accessToken },
        'Login successful',
      );
    } catch (err) {
      next(err);
    }
  }

  /**
   * POST /auth/refresh
   */
  async refreshToken(req, res, next) {
    try {
      const token = req.cookies?.refreshToken || req.body?.refreshToken;
      if (!token) {
        return next(require('../../common/errors').UnauthorizedError('Refresh token required'));
      }
      const meta = { userAgent: req.headers['user-agent'], ipAddress: req.ip };
      const tokens = await authService.refreshToken(token, meta);

      res.cookie('refreshToken', tokens.refreshToken, {
        httpOnly: true,
        secure: process.env.NODE_ENV === 'production',
        sameSite: 'strict',
        maxAge: 7 * 24 * 60 * 60 * 1000,
        path: '/api/v1/auth',
      });

      return successResponse(res, { accessToken: tokens.accessToken }, 'Token refreshed');
    } catch (err) {
      next(err);
    }
  }

  /**
   * POST /auth/logout
   */
  async logout(req, res, next) {
    try {
      const refreshToken = req.cookies?.refreshToken || req.body?.refreshToken;
      const accessToken = req.headers.authorization?.substring(7);
      await authService.logout(refreshToken, accessToken);

      res.clearCookie('refreshToken', { path: '/api/v1/auth' });
      return successResponse(res, null, 'Logged out successfully');
    } catch (err) {
      next(err);
    }
  }

  /**
   * POST /auth/forgot-password
   */
  async forgotPassword(req, res, next) {
    try {
      await authService.forgotPassword(req.body.email);
      return successResponse(res, null, 'If this email exists, a reset link has been sent');
    } catch (err) {
      next(err);
    }
  }

  /**
   * POST /auth/reset-password
   */
  async resetPassword(req, res, next) {
    try {
      const { email, token, password } = req.body;
      await authService.resetPassword(email, token, password);
      return successResponse(res, null, 'Password reset successfully');
    } catch (err) {
      next(err);
    }
  }

  /**
   * GET /auth/me
   */
  async me(req, res, next) {
    try {
      const user = await require('./auth.repository').findUserById(req.user.id);
      if (!user) return next(require('../../common/errors').NotFoundError('User not found'));
      const { passwordHash, ...safe } = user;
      return successResponse(res, { user: safe }, 'Profile retrieved');
    } catch (err) {
      next(err);
    }
  }
}

module.exports = new AuthController();
