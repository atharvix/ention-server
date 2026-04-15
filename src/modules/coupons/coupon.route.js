const express = require('express');
const { authenticate, requireRole } = require('../../common/middleware/auth.middleware');
const { validate } = require('../../common/middleware/validate.middleware');
const { successResponse, createdResponse } = require('../../common/responses');
const { body } = require('express-validator');
const prisma = require('../../config/database');
const { NotFoundError, ConflictError } = require('../../common/errors');

const router = express.Router();
router.use(authenticate);

class CouponService {
  async getCoupons() {
    return prisma.coupon.findMany({ where: { deletedAt: null } });
  }

  async createCoupon(data, adminId) {
    const existing = await prisma.coupon.findUnique({ where: { code: data.code.toUpperCase() } });
    if (existing) throw new ConflictError('Coupon code already exists');
    
    data.code = data.code.toUpperCase();
    data.createdBy = adminId;
    return prisma.coupon.create({ data });
  }
}

const couponService = new CouponService();

router.get('/', requireRole('admin', 'super_admin'), async (req, res, next) => {
  try {
    const coupons = await couponService.getCoupons();
    return successResponse(res, { coupons });
  } catch (err) { next(err); }
});

router.post('/', requireRole('admin', 'super_admin'),
  [
    body('code').isString().notEmpty(),
    body('type').isIn(['FLAT', 'PERCENTAGE']),
    body('value').isFloat({ min: 0 }),
    body('minCartValue').optional().isFloat({ min: 0 }),
    body('expiresAt').isISO8601().toDate()
  ], validate,
  async (req, res, next) => {
    try {
      const coupon = await couponService.createCoupon(req.body, req.user.id);
      return createdResponse(res, { coupon }, 'Coupon created');
    } catch (err) { next(err); }
  });

module.exports = router;
