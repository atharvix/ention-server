const prisma = require('../../config/database');

class ProductRepository {
  async findAll({ skip, take, where, orderBy }) {
    const [products, total] = await prisma.$transaction([
      prisma.product.findMany({
        where: { ...where, deletedAt: null },
        skip,
        take,
        orderBy: orderBy || { createdAt: 'desc' },
        include: {
          category: true,
          inventory: true,
          variants: { where: { deletedAt: null } },
          _count: { select: { reviews: true } },
        },
      }),
      prisma.product.count({ where: { ...where, deletedAt: null } }),
    ]);
    return { products, total };
  }

  async findById(id) {
    return prisma.product.findUnique({
      where: { id },
      include: {
        category: true,
        inventory: true,
        variants: { where: { deletedAt: null }, include: { inventory: true } },
        reviews: {
          where: { status: 'APPROVED' },
          take: 5,
          orderBy: { createdAt: 'desc' },
        },
        _count: { select: { reviews: true } },
      },
    });
  }

  async findBySlug(slug) {
    return prisma.product.findUnique({
      where: { slug },
      include: {
        category: true,
        inventory: true,
        variants: { where: { deletedAt: null }, include: { inventory: true } },
      },
    });
  }

  async findBySku(sku) {
    return prisma.product.findUnique({ where: { sku } });
  }

  async create(data) {
    return prisma.product.create({
      data,
      include: { category: true, inventory: true, variants: true },
    });
  }

  async update(id, data) {
    return prisma.product.update({
      where: { id },
      data,
      include: { category: true, inventory: true, variants: true },
    });
  }

  async softDelete(id) {
    return prisma.product.update({
      where: { id },
      data: { deletedAt: new Date(), isActive: false },
    });
  }

  // Variants
  async createVariant(data) {
    return prisma.productVariant.create({ data });
  }

  async updateVariant(id, data) {
    return prisma.productVariant.update({ where: { id }, data });
  }

  async deleteVariant(id) {
    return prisma.productVariant.update({ where: { id }, data: { deletedAt: new Date() } });
  }

  async findVariantById(id) {
    return prisma.productVariant.findUnique({ where: { id }, include: { inventory: true } });
  }
}

module.exports = new ProductRepository();
