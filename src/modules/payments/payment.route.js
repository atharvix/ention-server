const express = require('express');
const paymentService = require('./payment.service');
const { authenticate, requireRole } = require('../../common/middleware/auth.middleware');
const { validate } = require('../../common/middleware/validate.middleware');
const { successResponse } = require('../../common/responses');
const { body } = require('express-validator');

const router = express.Router();

router.use(authenticate);

router.post('/initiate',
  [body('orderId').isUUID().withMessage('Valid order ID is required')],
  validate,
  async (req, res, next) => {
    try {
      const payment = await paymentService.initiatePayment(req.user.id, req.body.orderId);
      return successResponse(res, { payment }, 'Payment initiated');
    } catch (err) { next(err); }
  });

router.post('/verify',
  [
    body('orderId').isUUID().withMessage('Valid order ID is required'),
    body('razorpayPaymentId').isString().notEmpty(),
    body('razorpayOrderId').isString().notEmpty(),
    body('razorpaySignature').isString().notEmpty(),
  ], validate,
  async (req, res, next) => {
    try {
      const payment = await paymentService.verifyPayment(req.user.id, req.body);
      return successResponse(res, { payment }, 'Payment verified successfully');
    } catch (err) { next(err); }
  });

// Admin Refund
router.post('/admin/refund', requireRole('admin', 'super_admin'),
  [
    body('transactionId').isUUID(),
    body('amount').optional().isFloat({ min: 0 }),
    body('reason').optional().isString()
  ], validate,
  async (req, res, next) => {
    try {
      const refund = await paymentService.initiateRefund(req.body.transactionId, req.body.amount, req.body.reason, req.user.id);
      return successResponse(res, { refund }, 'Refund initialized');
    } catch (err) { next(err); }
  });

module.exports = router;
