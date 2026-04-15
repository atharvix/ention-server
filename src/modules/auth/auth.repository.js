const prisma = require('../../config/database');

class AuthRepository {
  async findUserByEmail(email) {
    return prisma.user.findUnique({
      where: { email },
      include: { role: true },
    });
  }

  async findUserById(id) {
    return prisma.user.findUnique({
      where: { id },
      include: { role: true },
    });
  }

  async createUser(data) {
    return prisma.user.create({
      data,
      include: { role: true },
    });
  }

  async updateUser(id, data) {
    return prisma.user.update({
      where: { id },
      data,
      include: { role: true },
    });
  }

  async createRefreshToken(data) {
    return prisma.refreshToken.create({ data });
  }

  async findRefreshToken(token) {
    return prisma.refreshToken.findUnique({
      where: { token },
      include: { user: { include: { role: true } } },
    });
  }

  async revokeRefreshToken(token) {
    return prisma.refreshToken.update({
      where: { token },
      data: { isRevoked: true },
    });
  }

  async revokeAllUserRefreshTokens(userId) {
    return prisma.refreshToken.updateMany({
      where: { userId, isRevoked: false },
      data: { isRevoked: true },
    });
  }

  async deleteExpiredTokens() {
    return prisma.refreshToken.deleteMany({
      where: { expiresAt: { lt: new Date() } },
    });
  }

  async findRoleByName(name) {
    return prisma.role.findUnique({ where: { name } });
  }
}

module.exports = new AuthRepository();
