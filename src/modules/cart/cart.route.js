const express = require('express');
const cartService = require('./cart.service');
const { authenticate } = require('../../common/middleware/auth.middleware');
const { validate } = require('../../common/middleware/validate.middleware');
const { successResponse, noContentResponse } = require('../../common/responses');
const { body } = require('express-validator');

const router = express.Router();

router.use(authenticate);

/**
 * @swagger
 * /cart:
 *   get:
 *     tags: [Cart]
 *     summary: Get my cart
 */
router.get('/', async (req, res, next) => {
  try {
    const cart = await cartService.getCart(req.user.id);
    return successResponse(res, { cart });
  } catch (err) { next(err); }
});

router.post('/items',
  [
    body('productId').isUUID().withMessage('Valid product ID is required'),
    body('quantity').isInt({ min: 1 }).withMessage('Quantity must be at least 1'),
    body('variantId').optional().isUUID(),
  ],
  validate,
  async (req, res, next) => {
    try {
      const { productId, quantity, variantId } = req.body;
      const item = await cartService.addItem(req.user.id, productId, quantity, variantId);
      return successResponse(res, { item }, 'Item added to cart');
    } catch (err) { next(err); }
  });

router.patch('/items/:itemId',
  [body('quantity').isInt({ min: 0 }).withMessage('Quantity must be >= 0')],
  validate,
  async (req, res, next) => {
    try {
      const item = await cartService.updateItem(req.user.id, req.params.itemId, req.body.quantity);
      return successResponse(res, { item }, 'Cart updated');
    } catch (err) { next(err); }
  });

router.delete('/items/:itemId', async (req, res, next) => {
  try {
    await cartService.removeItem(req.user.id, req.params.itemId);
    return noContentResponse(res);
  } catch (err) { next(err); }
});

router.delete('/', async (req, res, next) => {
  try {
    await cartService.clearCart(req.user.id);
    return successResponse(res, null, 'Cart cleared');
  } catch (err) { next(err); }
});

module.exports = router;
