const { body } = require('express-validator');

const createProductValidator = [
  body('name').notEmpty().withMessage('Product name is required').trim(),
  body('sku').notEmpty().withMessage('SKU is required').trim(),
  body('categoryId').isUUID().withMessage('Valid category ID is required'),
  body('basePrice').isFloat({ min: 0 }).withMessage('Base price must be a positive number'),
  body('salePrice').optional().isFloat({ min: 0 }),
  body('description').optional().trim(),
  body('shortDescription').optional().trim(),
  body('brand').optional().trim(),
  body('taxPercent').optional().isFloat({ min: 0, max: 100 }),
  body('images').optional().isArray(),
  body('tags').optional().isArray(),
  body('isFeatured').optional().isBoolean(),
  body('isActive').optional().isBoolean(),
  body('initialStock').optional().isInt({ min: 0 }),
  body('metaTitle').optional().trim(),
  body('metaDesc').optional().trim(),
  body('metaKeywords').optional().trim(),
];

const variantValidator = [
  body('name').notEmpty().withMessage('Variant name is required'),
  body('sku').notEmpty().withMessage('Variant SKU is required'),
  body('price').isFloat({ min: 0 }).withMessage('Price is required'),
  body('attributes').isObject().withMessage('Attributes must be an object'),
  body('salePrice').optional().isFloat({ min: 0 }),
  body('initialStock').optional().isInt({ min: 0 }),
];

module.exports = { createProductValidator, variantValidator };
