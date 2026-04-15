const prisma = require('../../config/database');
const logger = require('../../config/logger');

/**
 * Audit log middleware factory
 * Creates an audit log entry for specified actions
 */
const auditLog = (action, resource) => {
  return async (req, _res, next) => {
    // Store audit info on request for post-execution logging
    req.auditInfo = {
      action,
      resource,
      userId: req.user?.id,
      ipAddress: req.ip,
      userAgent: req.headers['user-agent'],
    };
    next();
  };
};

/**
 * Log an audit event directly (for use inside controllers/services)
 */
const logAuditEvent = async ({ userId, action, resource, resourceId, oldValues, newValues, ipAddress, userAgent }) => {
  try {
    await prisma.auditLog.create({
      data: {
        userId: userId || null,
        action,
        resource,
        resourceId: resourceId || null,
        oldValues: oldValues || undefined,
        newValues: newValues || undefined,
        ipAddress: ipAddress || null,
        userAgent: userAgent || null,
      },
    });
  } catch (err) {
    logger.error({ err }, 'Failed to create audit log');
  }
};

module.exports = { auditLog, logAuditEvent };
