const express = require('express');
const userController = require('./user.controller');
const { authenticate } = require('../../common/middleware/auth.middleware');
const { requireRole } = require('../../common/middleware/auth.middleware');
const { validate } = require('../../common/middleware/validate.middleware');
const {
  updateProfileValidator,
  changePasswordValidator,
  updateStatusValidator,
  addressValidator,
} = require('./user.validation');

const router = express.Router();

// All routes require authentication
router.use(authenticate);

/**
 * @swagger
 * /users/profile:
 *   get:
 *     tags: [Users]
 *     summary: Get my profile
 *     responses:
 *       200: { description: User profile }
 */
router.get('/profile', userController.getProfile);
router.patch('/profile', updateProfileValidator, validate, userController.updateProfile);
router.post('/profile/change-password', changePasswordValidator, validate, userController.changePassword);

// Addresses
router.get('/addresses', userController.getAddresses);
router.post('/addresses', addressValidator, validate, userController.addAddress);
router.patch('/addresses/:addressId', addressValidator, validate, userController.updateAddress);
router.delete('/addresses/:addressId', userController.deleteAddress);
router.patch('/addresses/:addressId/default', userController.setDefaultAddress);

// Admin routes
router.get('/', requireRole('admin', 'super_admin'), userController.getAllUsers);
router.get('/:id', requireRole('admin', 'super_admin'), userController.getUserById);
router.patch('/:id/status', requireRole('admin', 'super_admin'), updateStatusValidator, validate, userController.updateUserStatus);
router.patch('/:id/deactivate', requireRole('admin', 'super_admin'), userController.deactivateUser);
router.delete('/:id', requireRole('super_admin'), userController.deleteUser);

module.exports = router;
