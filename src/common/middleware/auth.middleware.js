const { verifyAccessToken } = require('../utils/jwt.util');
const { UnauthorizedError, ForbiddenError } = require('../errors');
const { getCache } = require('../utils/cache.util');
const { REDIS_KEYS } = require('../constants');
const prisma = require('../../config/database');

/**
 * Authenticate JWT from Authorization header or cookie
 */
const authenticate = async (req, res, next) => {
  try {
    let token = null;

    // Check Authorization header
    const authHeader = req.headers.authorization;
    if (authHeader && authHeader.startsWith('Bearer ')) {
      token = authHeader.substring(7);
    }

    // Fallback to cookie
    if (!token && req.cookies && req.cookies.accessToken) {
      token = req.cookies.accessToken;
    }

    if (!token) {
      throw new UnauthorizedError('Authentication token is required');
    }

    // Verify token
    const decoded = verifyAccessToken(token);

    // Check if token is blacklisted
    const blacklisted = await getCache(`${REDIS_KEYS.BLACKLIST_TOKEN}${token}`);
    if (blacklisted) {
      throw new UnauthorizedError('Token has been revoked', 'TOKEN_REVOKED');
    }

    // Attach user to request
    req.user = {
      id: decoded.sub,
      email: decoded.email,
      roleId: decoded.roleId,
      roleName: decoded.roleName,
    };

    next();
  } catch (err) {
    next(err);
  }
};

/**
 * Optional authentication - does not fail if no token
 */
const optionalAuthenticate = async (req, res, next) => {
  try {
    let token = null;
    const authHeader = req.headers.authorization;
    if (authHeader && authHeader.startsWith('Bearer ')) {
      token = authHeader.substring(7);
    }

    if (token) {
      const decoded = verifyAccessToken(token);
      req.user = {
        id: decoded.sub,
        email: decoded.email,
        roleId: decoded.roleId,
        roleName: decoded.roleName,
      };
    }
  } catch {
    // Ignore auth errors for optional auth
  }
  next();
};

/**
 * Require specific role(s)
 */
const requireRole = (...roles) => {
  return (req, _res, next) => {
    if (!req.user) {
      return next(new UnauthorizedError('Authentication required'));
    }
    if (!roles.includes(req.user.roleName)) {
      return next(new ForbiddenError(`Access requires role: ${roles.join(' or ')}`));
    }
    next();
  };
};

/**
 * Require a specific permission on a resource
 */
const requirePermission = (resource, action) => {
  return async (req, _res, next) => {
    try {
      if (!req.user) {
        return next(new UnauthorizedError('Authentication required'));
      }

      // Super admin bypasses all permission checks
      if (req.user.roleName === 'super_admin') {
        return next();
      }

      const permission = await prisma.rolePermission.findFirst({
        where: {
          roleId: req.user.roleId,
          permission: { resource, action },
        },
        include: { permission: true },
      });

      if (!permission) {
        return next(new ForbiddenError(`Missing permission: ${action} on ${resource}`));
      }

      next();
    } catch (err) {
      next(err);
    }
  };
};

/**
 * Ensure the requesting user owns the resource or has admin role
 */
const requireOwnerOrAdmin = (userIdParam = 'id') => {
  return (req, _res, next) => {
    if (!req.user) {
      return next(new UnauthorizedError('Authentication required'));
    }
    const targetUserId = req.params[userIdParam];
    const isOwner = req.user.id === targetUserId;
    const isAdmin = ['admin', 'super_admin'].includes(req.user.roleName);

    if (!isOwner && !isAdmin) {
      return next(new ForbiddenError('Access denied'));
    }
    next();
  };
};

module.exports = {
  authenticate,
  optionalAuthenticate,
  requireRole,
  requirePermission,
  requireOwnerOrAdmin,
};
