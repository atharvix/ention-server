const userRepository = require('./user.repository');
const { hashPassword, comparePassword } = require('../../common/utils/bcrypt.util');
const { deleteCache } = require('../../common/utils/cache.util');
const { REDIS_KEYS } = require('../../common/constants');
const { NotFoundError, BadRequestError, ConflictError, ForbiddenError } = require('../../common/errors');
const { getPaginationParams } = require('../../common/utils/helpers.util');
const prisma = require('../../config/database');

class UserService {
  async getProfile(userId) {
    const user = await userRepository.findById(userId);
    if (!user) throw new NotFoundError('User not found');
    const { passwordHash, ...safe } = user;
    return safe;
  }

  async updateProfile(userId, data) {
    const { firstName, lastName, phone, avatar } = data;
    const user = await userRepository.update(userId, {
      ...(firstName && { firstName }),
      ...(lastName && { lastName }),
      ...(phone !== undefined && { phone }),
      ...(avatar !== undefined && { avatar }),
      updatedBy: userId,
    });
    await deleteCache(`${REDIS_KEYS.CACHE_USER}${userId}`);
    const { passwordHash, ...safe } = user;
    return safe;
  }

  async changePassword(userId, currentPassword, newPassword) {
    const user = await prisma.user.findUnique({ where: { id: userId } });
    if (!user) throw new NotFoundError('User not found');

    const match = await comparePassword(currentPassword, user.passwordHash);
    if (!match) throw new BadRequestError('Current password is incorrect');

    const passwordHash = await hashPassword(newPassword);
    await userRepository.update(userId, { passwordHash });
  }

  // ========================
  // Admin methods
  // ========================

  async getAllUsers(query) {
    const { page, limit, skip } = getPaginationParams(query);
    const where = {};

    if (query.status) where.status = query.status;
    if (query.roleId) where.roleId = query.roleId;
    if (query.search) {
      where.OR = [
        { email: { contains: query.search, mode: 'insensitive' } },
        { firstName: { contains: query.search, mode: 'insensitive' } },
        { lastName: { contains: query.search, mode: 'insensitive' } },
      ];
    }

    const { users, total } = await userRepository.findAll({
      skip,
      take: limit,
      where,
      orderBy: { createdAt: 'desc' },
    });

    return {
      users: users.map(({ passwordHash, ...u }) => u),
      total,
      page,
      limit,
    };
  }

  async getUserById(id) {
    const user = await userRepository.findById(id);
    if (!user) throw new NotFoundError('User not found');
    const { passwordHash, ...safe } = user;
    return safe;
  }

  async updateUserStatus(id, status, adminId) {
    const user = await userRepository.findById(id);
    if (!user) throw new NotFoundError('User not found');
    return userRepository.update(id, { status, updatedBy: adminId });
  }

  async deactivateUser(id, adminId) {
    return this.updateUserStatus(id, 'INACTIVE', adminId);
  }

  async deleteUser(id) {
    const user = await userRepository.findById(id);
    if (!user) throw new NotFoundError('User not found');
    await userRepository.softDelete(id);
    await deleteCache(`${REDIS_KEYS.CACHE_USER}${id}`);
  }

  // ========================
  // Addresses
  // ========================

  async getAddresses(userId) {
    return userRepository.findAddresses(userId);
  }

  async addAddress(userId, data) {
    // If first address, set as default
    const existing = await userRepository.findAddresses(userId);
    const isDefault = existing.length === 0 ? true : data.isDefault || false;

    if (isDefault) {
      await prisma.address.updateMany({ where: { userId }, data: { isDefault: false } });
    }

    return userRepository.createAddress({ ...data, userId, isDefault });
  }

  async updateAddress(userId, addressId, data) {
    const address = await userRepository.findAddressById(addressId, userId);
    if (!address) throw new NotFoundError('Address not found');

    if (data.isDefault) {
      await prisma.address.updateMany({ where: { userId }, data: { isDefault: false } });
    }

    return userRepository.updateAddress(addressId, data);
  }

  async deleteAddress(userId, addressId) {
    const address = await userRepository.findAddressById(addressId, userId);
    if (!address) throw new NotFoundError('Address not found');
    return userRepository.deleteAddress(addressId);
  }

  async setDefaultAddress(userId, addressId) {
    const address = await userRepository.findAddressById(addressId, userId);
    if (!address) throw new NotFoundError('Address not found');
    await userRepository.setDefaultAddress(userId, addressId);
  }
}

module.exports = new UserService();
