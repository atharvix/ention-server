const express = require('express');
const inventoryService = require('./inventory.service');
const { authenticate, requireRole } = require('../../common/middleware/auth.middleware');
const { successResponse } = require('../../common/responses');
const { body } = require('express-validator');
const { validate } = require('../../common/middleware/validate.middleware');

const router = express.Router();

router.use(authenticate);

/**
 * @swagger
 * /inventory/low-stock:
 *   get:
 *     tags: [Inventory]
 *     summary: Get low stock alerts
 */
router.get('/low-stock', requireRole('admin', 'super_admin'), async (req, res, next) => {
  try {
    const items = await inventoryService.getLowStockAlerts();
    return successResponse(res, { items });
  } catch (err) { next(err); }
});

router.get('/:productId', requireRole('admin', 'super_admin'), async (req, res, next) => {
  try {
    const inventory = await inventoryService.getInventory(req.params.productId, req.query.variantId);
    return successResponse(res, { inventory });
  } catch (err) { next(err); }
});

router.patch('/:productId', requireRole('admin', 'super_admin'),
  [body('quantity').isInt({ min: 0 }).withMessage('Quantity must be a non-negative integer')],
  validate,
  async (req, res, next) => {
    try {
      const inventory = await inventoryService.updateStock(
        req.params.productId,
        req.body.quantity,
        req.body.variantId,
        req.user.id,
      );
      return successResponse(res, { inventory }, 'Stock updated');
    } catch (err) { next(err); }
  });

module.exports = router;
