const productRepository = require('./product.repository');
const { slugify, getPaginationParams } = require('../../common/utils/helpers.util');
const { NotFoundError, ConflictError } = require('../../common/errors');
const { deleteCache, deleteCachePattern } = require('../../common/utils/cache.util');
const { REDIS_KEYS } = require('../../common/constants');
const prisma = require('../../config/database');

class ProductService {
  async getProducts(query) {
    const { page, limit, skip } = getPaginationParams(query);

    const where = { isActive: true };

    if (query.categoryId) where.categoryId = query.categoryId;
    if (query.brand) where.brand = { contains: query.brand, mode: 'insensitive' };
    if (query.isFeatured === 'true') where.isFeatured = true;
    if (query.search) {
      where.OR = [
        { name: { contains: query.search, mode: 'insensitive' } },
        { sku: { contains: query.search, mode: 'insensitive' } },
        { tags: { has: query.search } },
      ];
    }
    if (query.minPrice || query.maxPrice) {
      where.basePrice = {};
      if (query.minPrice) where.basePrice.gte = parseFloat(query.minPrice);
      if (query.maxPrice) where.basePrice.lte = parseFloat(query.maxPrice);
    }

    let orderBy = { createdAt: 'desc' };
    if (query.sort === 'price_asc') orderBy = { basePrice: 'asc' };
    if (query.sort === 'price_desc') orderBy = { basePrice: 'desc' };
    if (query.sort === 'name') orderBy = { name: 'asc' };

    return productRepository.findAll({ skip, take: limit, where, orderBy });
  }

  async getProductById(id) {
    const product = await productRepository.findById(id);
    if (!product || product.deletedAt) throw new NotFoundError('Product not found');
    return product;
  }

  async getProductBySlug(slug) {
    const product = await productRepository.findBySlug(slug);
    if (!product || product.deletedAt) throw new NotFoundError('Product not found');
    return product;
  }

  async createProduct(data, adminId) {
    const slug = data.slug || slugify(data.name);

    const [slugConflict, skuConflict] = await Promise.all([
      prisma.product.findUnique({ where: { slug } }),
      prisma.product.findUnique({ where: { sku: data.sku } }),
    ]);

    if (slugConflict) throw new ConflictError('Product slug already exists');
    if (skuConflict) throw new ConflictError('Product SKU already exists');

    const product = await productRepository.create({
      ...data,
      slug,
      createdBy: adminId,
      ...(data.initialStock !== undefined && {
        inventory: {
          create: {
            quantity: data.initialStock,
            lowStockThreshold: data.lowStockThreshold || 10,
          },
        },
      }),
    });

    return product;
  }

  async updateProduct(id, data, adminId) {
    const existing = await this.getProductById(id);

    if (data.slug && data.slug !== existing.slug) {
      const conflict = await prisma.product.findUnique({ where: { slug: data.slug } });
      if (conflict) throw new ConflictError('Product slug already exists');
    }

    await deleteCachePattern(`${REDIS_KEYS.CACHE_PRODUCT}*`);
    return productRepository.update(id, { ...data, updatedBy: adminId });
  }

  async deleteProduct(id) {
    await this.getProductById(id);
    await productRepository.softDelete(id);
    await deleteCachePattern(`${REDIS_KEYS.CACHE_PRODUCT}*`);
  }

  // Variants
  async addVariant(productId, data) {
    await this.getProductById(productId);
    const existing = await prisma.productVariant.findUnique({ where: { sku: data.sku } });
    if (existing) throw new ConflictError('Variant SKU already exists');

    return productRepository.createVariant({
      ...data,
      productId,
      ...(data.initialStock !== undefined && {
        inventory: {
          create: { quantity: data.initialStock },
        },
      }),
    });
  }

  async updateVariant(productId, variantId, data) {
    const variant = await productRepository.findVariantById(variantId);
    if (!variant || variant.productId !== productId) throw new NotFoundError('Variant not found');
    return productRepository.updateVariant(variantId, data);
  }

  async deleteVariant(productId, variantId) {
    const variant = await productRepository.findVariantById(variantId);
    if (!variant || variant.productId !== productId) throw new NotFoundError('Variant not found');
    return productRepository.deleteVariant(variantId);
  }

  // Admin: get all products including inactive
  async getAllProducts(query) {
    const { page, limit, skip } = getPaginationParams(query);
    const where = {};
    if (query.isActive !== undefined) where.isActive = query.isActive === 'true';
    if (query.search) {
      where.OR = [
        { name: { contains: query.search, mode: 'insensitive' } },
        { sku: { contains: query.search, mode: 'insensitive' } },
      ];
    }
    return productRepository.findAll({ skip, take: limit, where });
  }
}

module.exports = new ProductService();
