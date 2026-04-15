const express = require('express');
const productController = require('./product.controller');
const { authenticate, requireRole } = require('../../common/middleware/auth.middleware');
const { validate } = require('../../common/middleware/validate.middleware');
const { createProductValidator, variantValidator } = require('./product.validation');

const router = express.Router();

/**
 * @swagger
 * /products:
 *   get:
 *     tags: [Products]
 *     summary: Get products with search and filter
 *     security: []
 *     parameters:
 *       - in: query
 *         name: search
 *         schema: { type: string }
 *       - in: query
 *         name: categoryId
 *         schema: { type: string, format: uuid }
 *       - in: query
 *         name: minPrice
 *         schema: { type: number }
 *       - in: query
 *         name: maxPrice
 *         schema: { type: number }
 *       - in: query
 *         name: sort
 *         schema: { type: string, enum: [price_asc, price_desc, name] }
 *       - in: query
 *         name: page
 *         schema: { type: integer }
 *       - in: query
 *         name: limit
 *         schema: { type: integer }
 */
router.get('/', productController.getProducts);
router.get('/slug/:slug', productController.getProductBySlug);
router.get('/:id', productController.getProductById);

// Admin routes
router.post('/', authenticate, requireRole('admin', 'super_admin'), createProductValidator, validate, productController.createProduct);
router.patch('/:id', authenticate, requireRole('admin', 'super_admin'), productController.updateProduct);
router.delete('/:id', authenticate, requireRole('admin', 'super_admin'), productController.deleteProduct);

// Variant routes
router.post('/:id/variants', authenticate, requireRole('admin', 'super_admin'), variantValidator, validate, productController.addVariant);
router.patch('/:id/variants/:variantId', authenticate, requireRole('admin', 'super_admin'), productController.updateVariant);
router.delete('/:id/variants/:variantId', authenticate, requireRole('admin', 'super_admin'), productController.deleteVariant);

module.exports = router;
