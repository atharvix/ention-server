const express = require('express');
const categoryController = require('./category.controller');
const { authenticate, requireRole } = require('../../common/middleware/auth.middleware');
const { validate } = require('../../common/middleware/validate.middleware');
const { body } = require('express-validator');

const router = express.Router();

const categoryValidator = [
  body('name').notEmpty().withMessage('Category name is required').trim(),
  body('parentId').optional().isUUID(),
  body('slug').optional().trim(),
  body('description').optional().trim(),
  body('sortOrder').optional().isInt({ min: 0 }),
  body('isActive').optional().isBoolean(),
  body('metaTitle').optional().trim(),
  body('metaDesc').optional().trim(),
];

/**
 * @swagger
 * /categories:
 *   get:
 *     tags: [Categories]
 *     summary: Get all categories
 *     security: []
 */
router.get('/', categoryController.getAll);
router.get('/:id', categoryController.getById);

// Admin routes
router.post('/', authenticate, requireRole('admin', 'super_admin'), categoryValidator, validate, categoryController.create);
router.patch('/:id', authenticate, requireRole('admin', 'super_admin'), categoryValidator, validate, categoryController.update);
router.delete('/:id', authenticate, requireRole('admin', 'super_admin'), categoryController.delete);

module.exports = router;
