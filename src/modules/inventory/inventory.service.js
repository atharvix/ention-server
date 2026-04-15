const prisma = require('../../config/database');
const { NotFoundError, BadRequestError } = require('../../common/errors');
const { getPaginationParams } = require('../../common/utils/helpers.util');
const logger = require('../../config/logger');

class InventoryService {
  async getInventory(productId, variantId = null) {
    const where = variantId ? { variantId } : { productId };
    const inventory = await prisma.inventory.findFirst({ where });
    if (!inventory) throw new NotFoundError('Inventory record not found');
    return inventory;
  }

  async updateStock(productId, quantity, variantId = null, adminId = null) {
    const where = variantId ? { variantId } : { productId };
    const inventory = await prisma.inventory.findFirst({ where });

    if (!inventory) {
      // Create if not exists
      return prisma.inventory.create({
        data: {
          ...(variantId ? { variantId } : { productId }),
          quantity,
          updatedBy: adminId,
        },
      });
    }

    return prisma.inventory.update({
      where: { id: inventory.id },
      data: { quantity, updatedBy: adminId },
    });
  }

  async adjustStock(productId, adjustment, variantId = null) {
    const where = variantId ? { variantId } : { productId };
    const inventory = await prisma.inventory.findFirst({ where });
    if (!inventory) throw new NotFoundError('Inventory not found');

    const newQty = inventory.quantity + adjustment;
    if (newQty < 0) throw new BadRequestError('Insufficient stock');

    return prisma.inventory.update({
      where: { id: inventory.id },
      data: { quantity: newQty },
    });
  }

  async getLowStockProducts() {
    return prisma.inventory.findMany({
      where: {
        quantity: { lte: prisma.inventory.fields.lowStockThreshold },
      },
      include: { product: true, variant: true },
    });
  }

  async getLowStockAlerts() {
    // Raw query approach since Prisma doesn't support column comparison in where
    return prisma.$queryRaw`
      SELECT i.*, p.name as product_name, p.sku as product_sku
      FROM inventory i
      LEFT JOIN products p ON i."productId" = p.id
      WHERE i.quantity <= i."lowStockThreshold"
      ORDER BY i.quantity ASC
    `;
  }

  /**
   * Reserve stock for order (atomic operation)
   */
  async reserveStock(items) {
    return prisma.$transaction(async (tx) => {
      for (const item of items) {
        const where = item.variantId
          ? { variantId: item.variantId }
          : { productId: item.productId };

        const inventory = await tx.inventory.findFirst({ where });
        if (!inventory) throw new BadRequestError(`Inventory not found for product: ${item.productId}`);

        const available = inventory.quantity - inventory.reservedQuantity;
        if (available < item.quantity) {
          throw new BadRequestError(`Insufficient stock for product: ${item.productId}`);
        }

        await tx.inventory.update({
          where: { id: inventory.id },
          data: { reservedQuantity: { increment: item.quantity } },
        });
      }
    });
  }

  /**
   * Deduct reserved stock after order confirmation
   */
  async deductStock(items) {
    return prisma.$transaction(async (tx) => {
      for (const item of items) {
        const where = item.variantId
          ? { variantId: item.variantId }
          : { productId: item.productId };

        const inventory = await tx.inventory.findFirst({ where });
        if (!inventory) continue;

        await tx.inventory.update({
          where: { id: inventory.id },
          data: {
            quantity: { decrement: item.quantity },
            reservedQuantity: { decrement: item.quantity },
          },
        });
      }
    });
  }

  /**
   * Release reserved stock (e.g., on order cancellation)
   */
  async releaseStock(items) {
    return prisma.$transaction(async (tx) => {
      for (const item of items) {
        const where = item.variantId
          ? { variantId: item.variantId }
          : { productId: item.productId };

        const inventory = await tx.inventory.findFirst({ where });
        if (!inventory) continue;

        await tx.inventory.update({
          where: { id: inventory.id },
          data: { reservedQuantity: { decrement: Math.min(item.quantity, inventory.reservedQuantity) } },
        });
      }
    });
  }
}

module.exports = new InventoryService();
