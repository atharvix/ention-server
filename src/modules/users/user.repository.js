const prisma = require('../../config/database');

class UserRepository {
  async findById(id) {
    return prisma.user.findUnique({
      where: { id, deletedAt: null },
      include: { role: true },
    });
  }

  async findAll({ skip, take, where, orderBy }) {
    const [users, total] = await prisma.$transaction([
      prisma.user.findMany({ where: { ...where, deletedAt: null }, skip, take, orderBy, include: { role: true } }),
      prisma.user.count({ where: { ...where, deletedAt: null } }),
    ]);
    return { users, total };
  }

  async update(id, data) {
    return prisma.user.update({ where: { id }, data, include: { role: true } });
  }

  async softDelete(id) {
    return prisma.user.update({
      where: { id },
      data: { deletedAt: new Date(), status: 'INACTIVE' },
    });
  }

  // Addresses
  async findAddresses(userId) {
    return prisma.address.findMany({
      where: { userId, deletedAt: null },
      orderBy: [{ isDefault: 'desc' }, { createdAt: 'desc' }],
    });
  }

  async findAddressById(id, userId) {
    return prisma.address.findFirst({ where: { id, userId, deletedAt: null } });
  }

  async createAddress(data) {
    return prisma.address.create({ data });
  }

  async updateAddress(id, data) {
    return prisma.address.update({ where: { id }, data });
  }

  async setDefaultAddress(userId, addressId) {
    return prisma.$transaction([
      prisma.address.updateMany({ where: { userId }, data: { isDefault: false } }),
      prisma.address.update({ where: { id: addressId }, data: { isDefault: true } }),
    ]);
  }

  async deleteAddress(id) {
    return prisma.address.update({ where: { id }, data: { deletedAt: new Date() } });
  }
}

module.exports = new UserRepository();
