const express = require('express');
const router = express.Router();

const authRoutes = require('../modules/auth/auth.route');
const userRoutes = require('../modules/users/user.route');
const categoryRoutes = require('../modules/categories/category.route');
const productRoutes = require('../modules/products/product.route');
const inventoryRoutes = require('../modules/inventory/inventory.route');
const cartRoutes = require('../modules/cart/cart.route');
const orderRoutes = require('../modules/orders/order.route');
const paymentRoutes = require('../modules/payments/payment.route');
const shippingRoutes = require('../modules/shipping/shipping.route');
const couponRoutes = require('../modules/coupons/coupon.route');
const reviewRoutes = require('../modules/reviews/review.route');
const crmRoutes = require('../modules/crm/crm.route');
const analyticsRoutes = require('../modules/analytics/analytics.route');

router.use('/auth', authRoutes);
router.use('/users', userRoutes);
router.use('/categories', categoryRoutes);
router.use('/products', productRoutes);
router.use('/inventory', inventoryRoutes);
router.use('/cart', cartRoutes);
router.use('/orders', orderRoutes);
router.use('/payments', paymentRoutes);
router.use('/shipping', shippingRoutes);
router.use('/coupons', couponRoutes);
router.use('/reviews', reviewRoutes);
router.use('/support', crmRoutes);
router.use('/analytics', analyticsRoutes);

module.exports = router;
