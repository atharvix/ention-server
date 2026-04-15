const prisma = require('../../config/database');
const cartService = require('../cart/cart.service');
const inventoryService = require('../inventory/inventory.service');
const { sendTemplatedEmail } = require('../../common/utils/email.util');
const {
  generateOrderNumber,
  generateInvoiceNumber,
  calculateDiscount,
  getPaginationParams,
} = require('../../common/utils/helpers.util');
const { NotFoundError, BadRequestError, ForbiddenError } = require('../../common/errors');
const { ORDER_STATUS } = require('../../common/constants');
const logger = require('../../config/logger');

// Valid status transitions for the order lifecycle
const STATUS_TRANSITIONS = {
  PLACED:    ['CONFIRMED', 'CANCELLED'],
  CONFIRMED: ['PACKED', 'CANCELLED'],
  PACKED:    ['SHIPPED'],
  SHIPPED:   ['DELIVERED', 'RETURNED'],
  DELIVERED: ['RETURNED'],
  CANCELLED: [],
  RETURNED:  [],
};

class OrderService {
  /**
   * Create order from cart (checkout flow)
   */
  async createOrder(userId, data) {
    const { addressId, couponCode, notes } = data;

    // Validate address
    const address = await prisma.address.findFirst({
      where: { id: addressId, userId, deletedAt: null },
    });
    if (!address) throw new NotFoundError('Shipping address not found');

    // Get cart with items
    const cart = await cartService.getCart(userId);
    if (!cart.items || cart.items.length === 0) {
      throw new BadRequestError('Cart is empty');
    }

    // Validate & apply coupon
    let coupon = null;
    let discount = 0;
    if (couponCode) {
      coupon = await prisma.coupon.findUnique({
        where: { code: couponCode.toUpperCase() },
      });
      if (!coupon || !coupon.isActive || new Date() > coupon.expiresAt) {
        throw new BadRequestError('Invalid or expired coupon');
      }
      if (coupon.usageLimit && coupon.usageCount >= coupon.usageLimit) {
        throw new BadRequestError('Coupon usage limit reached');
      }
      // Check per-user limit
      const userUsage = await prisma.couponUsage.count({
        where: { couponId: coupon.id, userId },
      });
      if (userUsage >= coupon.perUserLimit) {
        throw new BadRequestError('Coupon usage limit reached for your account');
      }
      discount = calculateDiscount(coupon, cart.subtotal);
    }

    // Calculate totals
    const subtotal = cart.subtotal;
    const shippingCharge = subtotal > 500 ? 0 : 50; // Free shipping over ₹500
    const taxAmount = cart.items.reduce((sum, item) => {
      const productTax = item.product?.taxPercent || 0;
      return sum + (Number(item.price) * item.quantity * Number(productTax)) / 100;
    }, 0);
    const total = subtotal - discount + shippingCharge + taxAmount;

    // Reserve stock atomically
    const stockItems = cart.items.map((item) => ({
      productId: item.productId,
      variantId: item.variantId,
      quantity: item.quantity,
    }));
    await inventoryService.reserveStock(stockItems);

    // Create order in a transaction
    const order = await prisma.$transaction(async (tx) => {
      const orderNumber = generateOrderNumber();

      const newOrder = await tx.order.create({
        data: {
          orderNumber,
          userId,
          addressId,
          subtotal,
          discount,
          shippingCharge,
          tax: taxAmount,
          total,
          couponId: coupon?.id,
          couponCode: coupon?.code,
          notes,
          createdBy: userId,
          items: {
            create: cart.items.map((item) => ({
              productId: item.productId,
              variantId: item.variantId,
              productName: item.product.name,
              sku: item.product.sku,
              quantity: item.quantity,
              unitPrice: item.price,
              totalPrice: Number(item.price) * item.quantity,
            })),
          },
        },
        include: { items: true, address: true },
      });

      // Increment coupon usage
      if (coupon) {
        await tx.coupon.update({
          where: { id: coupon.id },
          data: { usageCount: { increment: 1 } },
        });
        await tx.couponUsage.create({
          data: { couponId: coupon.id, userId, orderId: newOrder.id },
        });
      }

      // Create invoice placeholder
      await tx.invoice.create({
        data: {
          orderId: newOrder.id,
          invoiceNumber: generateInvoiceNumber(),
        },
      });

      return newOrder;
    });

    // Clear cart
    await cartService.clearCart(userId);

    // Send confirmation email (non-blocking)
    const user = await prisma.user.findUnique({ where: { id: userId } });
    sendTemplatedEmail(user.email, 'orderConfirmation', {
      firstName: user.firstName,
      orderNumber: order.orderNumber,
      total: total.toFixed(2),
      orderId: order.id,
    }).catch(() => {});

    return order;
  }

  async getOrders(userId, query) {
    const { page, limit, skip } = getPaginationParams(query);
    const [orders, total] = await prisma.$transaction([
      prisma.order.findMany({
        where: { userId, deletedAt: null },
        skip,
        take: limit,
        orderBy: { createdAt: 'desc' },
        include: { items: true, shipment: true, payment: true },
      }),
      prisma.order.count({ where: { userId, deletedAt: null } }),
    ]);
    return { orders, total, page, limit };
  }

  async getOrderById(orderId, userId = null) {
    const where = { id: orderId, deletedAt: null };
    if (userId) where.userId = userId;

    const order = await prisma.order.findFirst({
      where,
      include: {
        items: { include: { product: true } },
        address: true,
        payment: true,
        shipment: { include: { trackingEvents: true } },
        invoice: true,
      },
    });

    if (!order) throw new NotFoundError('Order not found');
    return order;
  }

  async updateOrderStatus(orderId, newStatus, adminId) {
    const order = await prisma.order.findUnique({ where: { id: orderId } });
    if (!order) throw new NotFoundError('Order not found');

    const allowedTransitions = STATUS_TRANSITIONS[order.status] || [];
    if (!allowedTransitions.includes(newStatus)) {
      throw new BadRequestError(`Cannot transition from ${order.status} to ${newStatus}`);
    }

    // Handle stock on cancellation
    if (newStatus === 'CANCELLED' || newStatus === 'RETURNED') {
      const items = await prisma.orderItem.findMany({ where: { orderId } });
      await inventoryService.releaseStock(
        items.map((i) => ({ productId: i.productId, variantId: i.variantId, quantity: i.quantity })),
      );
    }

    if (newStatus === 'DELIVERED') {
      const items = await prisma.orderItem.findMany({ where: { orderId } });
      await inventoryService.deductStock(
        items.map((i) => ({ productId: i.productId, variantId: i.variantId, quantity: i.quantity })),
      );
    }

    const updated = await prisma.order.update({
      where: { id: orderId },
      data: { status: newStatus, updatedBy: adminId },
    });

    // Notify user
    const user = await prisma.user.findUnique({ where: { id: order.userId } });
    sendTemplatedEmail(user.email, 'orderStatusUpdate', {
      firstName: user.firstName,
      orderNumber: order.orderNumber,
      status: newStatus,
      orderId,
    }).catch(() => {});

    return updated;
  }

  async cancelOrder(orderId, userId, reason) {
    const order = await prisma.order.findFirst({ where: { id: orderId, userId } });
    if (!order) throw new NotFoundError('Order not found');

    if (!['PLACED', 'CONFIRMED'].includes(order.status)) {
      throw new BadRequestError('Order cannot be cancelled at this stage');
    }

    return this.updateOrderStatus(orderId, 'CANCELLED', userId);
  }

  async reorder(userId, orderId) {
    const order = await this.getOrderById(orderId, userId);

    // Add all items back to cart
    for (const item of order.items) {
      try {
        await cartService.addItem(userId, item.productId, item.quantity, item.variantId);
      } catch (err) {
        logger.warn({ err, productId: item.productId }, 'Reorder: could not add item to cart');
      }
    }

    return cartService.getCart(userId);
  }

  async getAllOrders(query) {
    const { page, limit, skip } = getPaginationParams(query);
    const where = {};
    if (query.status) where.status = query.status;
    if (query.userId) where.userId = query.userId;

    const [orders, total] = await prisma.$transaction([
      prisma.order.findMany({
        where: { ...where, deletedAt: null },
        skip,
        take: limit,
        orderBy: { createdAt: 'desc' },
        include: { user: { select: { firstName: true, lastName: true, email: true } }, items: true },
      }),
      prisma.order.count({ where: { ...where, deletedAt: null } }),
    ]);

    return { orders, total, page, limit };
  }
}

module.exports = new OrderService();
