const prisma = require('../../config/database');

class CategoryRepository {
  async findAll(where = {}) {
    return prisma.category.findMany({
      where: { ...where, deletedAt: null },
      orderBy: [{ sortOrder: 'asc' }, { name: 'asc' }],
      include: { children: { where: { deletedAt: null } } },
    });
  }

  async findById(id) {
    return prisma.category.findUnique({
      where: { id },
      include: { parent: true, children: { where: { deletedAt: null } } },
    });
  }

  async findBySlug(slug) {
    return prisma.category.findUnique({ where: { slug } });
  }

  async create(data) {
    return prisma.category.create({ data });
  }

  async update(id, data) {
    return prisma.category.update({ where: { id }, data });
  }

  async softDelete(id) {
    return prisma.category.update({ where: { id }, data: { deletedAt: new Date() } });
  }

  async existsBySlug(slug, excludeId = null) {
    const cat = await prisma.category.findUnique({ where: { slug } });
    if (!cat) return false;
    if (excludeId && cat.id === excludeId) return false;
    return true;
  }
}

module.exports = new CategoryRepository();
