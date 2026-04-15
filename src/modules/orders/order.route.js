const express = require('express');
const orderService = require('./order.service');
const { authenticate, requireRole, requireOwnerOrAdmin } = require('../../common/middleware/auth.middleware');
const { validate } = require('../../common/middleware/validate.middleware');
const { successResponse, createdResponse } = require('../../common/responses');
const { body } = require('express-validator');

const router = express.Router();

router.use(authenticate);

const createOrderValidator = [
  body('addressId').isUUID().withMessage('Valid address ID is required'),
  body('couponCode').optional().isString().trim(),
  body('notes').optional().isString().trim(),
];

const cancelOrderValidator = [
  body('reason').optional().isString().trim(),
];

/**
 * @swagger
 * /orders:
 *   post:
 *     tags: [Orders]
 *     summary: Place a new order
 */
router.post('/', createOrderValidator, validate, async (req, res, next) => {
  try {
    const order = await orderService.createOrder(req.user.id, req.body);
    return createdResponse(res, { order }, 'Order placed successfully');
  } catch (err) { next(err); }
});

router.get('/', async (req, res, next) => {
  try {
    const data = await orderService.getOrders(req.user.id, req.query);
    return successResponse(res, data);
  } catch (err) { next(err); }
});

router.get('/:id', async (req, res, next) => {
  try {
    const order = await orderService.getOrderById(req.params.id, req.user.id);
    return successResponse(res, { order });
  } catch (err) { next(err); }
});

router.post('/:id/cancel', cancelOrderValidator, validate, async (req, res, next) => {
  try {
    const order = await orderService.cancelOrder(req.params.id, req.user.id, req.body.reason);
    return successResponse(res, { order }, 'Order cancelled');
  } catch (err) { next(err); }
});

router.post('/:id/reorder', async (req, res, next) => {
  try {
    const cart = await orderService.reorder(req.user.id, req.params.id);
    return successResponse(res, { cart }, 'Items added to cart');
  } catch (err) { next(err); }
});

// Admin Routes
router.get('/admin/all', requireRole('admin', 'super_admin'), async (req, res, next) => {
  try {
    const data = await orderService.getAllOrders(req.query);
    return successResponse(res, data);
  } catch (err) { next(err); }
});

router.get('/admin/:id', requireRole('admin', 'super_admin'), async (req, res, next) => {
  try {
    const order = await orderService.getOrderById(req.params.id);
    return successResponse(res, { order });
  } catch (err) { next(err); }
});

router.patch('/admin/:id/status', requireRole('admin', 'super_admin'),
  [body('status').isString().notEmpty()], validate,
  async (req, res, next) => {
    try {
      const order = await orderService.updateOrderStatus(req.params.id, req.body.status, req.user.id);
      return successResponse(res, { order }, 'Order status updated');
    } catch (err) { next(err); }
  });

module.exports = router;
