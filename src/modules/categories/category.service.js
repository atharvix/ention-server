const categoryRepository = require('./category.repository');
const { slugify } = require('../../common/utils/helpers.util');
const { NotFoundError, ConflictError } = require('../../common/errors');
const { deleteCache, withCache } = require('../../common/utils/cache.util');
const { REDIS_KEYS, CACHE_TTL } = require('../../common/constants');

class CategoryService {
  async getAll(activeOnly = true) {
    const where = activeOnly ? { isActive: true, parentId: null } : { parentId: null };
    return categoryRepository.findAll(where);
  }

  async getById(id) {
    const category = await categoryRepository.findById(id);
    if (!category || category.deletedAt) throw new NotFoundError('Category not found');
    return category;
  }

  async create(data, adminId) {
    const slug = data.slug || slugify(data.name);
    const exists = await categoryRepository.existsBySlug(slug);
    if (exists) throw new ConflictError('Category with this slug already exists');

    return categoryRepository.create({
      ...data,
      slug,
      createdBy: adminId,
    });
  }

  async update(id, data, adminId) {
    await this.getById(id);
    if (data.slug || data.name) {
      const slug = data.slug || (data.name ? slugify(data.name) : undefined);
      if (slug) {
        const exists = await categoryRepository.existsBySlug(slug, id);
        if (exists) throw new ConflictError('Category with this slug already exists');
        data.slug = slug;
      }
    }
    await deleteCache(`${REDIS_KEYS.CACHE_CATEGORY}${id}`);
    return categoryRepository.update(id, { ...data, updatedBy: adminId });
  }

  async delete(id) {
    await this.getById(id);
    await categoryRepository.softDelete(id);
    await deleteCache(`${REDIS_KEYS.CACHE_CATEGORY}${id}`);
  }
}

module.exports = new CategoryService();
