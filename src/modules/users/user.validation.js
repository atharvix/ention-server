const { body, param, query } = require('express-validator');

const updateProfileValidator = [
  body('firstName').optional().trim().isLength({ min: 1, max: 50 }),
  body('lastName').optional().trim().isLength({ min: 1, max: 50 }),
  body('phone').optional().isMobilePhone(),
];

const changePasswordValidator = [
  body('currentPassword').notEmpty().withMessage('Current password is required'),
  body('newPassword')
    .isLength({ min: 8 })
    .withMessage('New password must be at least 8 characters')
    .matches(/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)/)
    .withMessage('Password must contain uppercase, lowercase and a number'),
];

const updateStatusValidator = [
  body('status').isIn(['ACTIVE', 'INACTIVE', 'SUSPENDED']).withMessage('Invalid status'),
];

const addressValidator = [
  body('fullName').notEmpty().withMessage('Full name is required').trim(),
  body('phone').notEmpty().withMessage('Phone is required').isMobilePhone(),
  body('line1').notEmpty().withMessage('Address line 1 is required').trim(),
  body('city').notEmpty().withMessage('City is required').trim(),
  body('state').notEmpty().withMessage('State is required').trim(),
  body('pincode').notEmpty().withMessage('Pincode is required').isLength({ min: 6, max: 6 }).isNumeric(),
  body('label').optional().trim(),
  body('line2').optional().trim(),
  body('isDefault').optional().isBoolean(),
];

module.exports = {
  updateProfileValidator,
  changePasswordValidator,
  updateStatusValidator,
  addressValidator,
};
