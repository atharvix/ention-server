const express = require('express');
const { authenticate, requireRole } = require('../../common/middleware/auth.middleware');
const { successResponse } = require('../../common/responses');
const prisma = require('../../config/database');

const router = express.Router();
router.use(authenticate);
router.use(requireRole('admin', 'super_admin'));

router.get('/dashboard', async (req, res, next) => {
  try {
    const [usersCount, productsCount, ordersCount, totalRevenueAgg] = await Promise.all([
      prisma.user.count(),
      prisma.product.count({ where: { deletedAt: null } }),
      prisma.order.count({ where: { deletedAt: null } }),
      prisma.order.aggregate({
        where: { status: 'DELIVERED', deletedAt: null },
        _sum: { total: true }
      })
    ]);

    const lowStock = await prisma.inventory.count({
      where: { quantity: { lte: 10 } }
    });
    
    // Quick sales summary mock for recent 7 days
    const recentOrders = await prisma.order.findMany({
      where: { deletedAt: null },
      take: 5,
      orderBy: { createdAt: 'desc' },
      include: { user: { select: { firstName: true, email: true } } }
    });

    const totalRevenue = totalRevenueAgg._sum.total || 0;

    return successResponse(res, {
      summary: {
        users: usersCount,
        products: productsCount,
        orders: ordersCount,
        revenue: totalRevenue,
        lowStockItems: lowStock
      },
      recentOrders
    });
  } catch (err) { next(err); }
});

module.exports = router;
