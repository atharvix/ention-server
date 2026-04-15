const userService = require('./user.service');
const { successResponse, createdResponse, noContentResponse, paginatedResponse, buildPagination } = require('../../common/responses');

class UserController {
  async getProfile(req, res, next) {
    try {
      const user = await userService.getProfile(req.user.id);
      return successResponse(res, { user });
    } catch (err) { next(err); }
  }

  async updateProfile(req, res, next) {
    try {
      const user = await userService.updateProfile(req.user.id, req.body);
      return successResponse(res, { user }, 'Profile updated');
    } catch (err) { next(err); }
  }

  async changePassword(req, res, next) {
    try {
      await userService.changePassword(req.user.id, req.body.currentPassword, req.body.newPassword);
      return successResponse(res, null, 'Password changed successfully');
    } catch (err) { next(err); }
  }

  // Admin
  async getAllUsers(req, res, next) {
    try {
      const { users, total, page, limit } = await userService.getAllUsers(req.query);
      return paginatedResponse(res, users, buildPagination(page, limit, total));
    } catch (err) { next(err); }
  }

  async getUserById(req, res, next) {
    try {
      const user = await userService.getUserById(req.params.id);
      return successResponse(res, { user });
    } catch (err) { next(err); }
  }

  async updateUserStatus(req, res, next) {
    try {
      await userService.updateUserStatus(req.params.id, req.body.status, req.user.id);
      return successResponse(res, null, 'User status updated');
    } catch (err) { next(err); }
  }

  async deactivateUser(req, res, next) {
    try {
      await userService.deactivateUser(req.params.id, req.user.id);
      return successResponse(res, null, 'User deactivated');
    } catch (err) { next(err); }
  }

  async deleteUser(req, res, next) {
    try {
      await userService.deleteUser(req.params.id);
      return noContentResponse(res);
    } catch (err) { next(err); }
  }

  // Addresses
  async getAddresses(req, res, next) {
    try {
      const addresses = await userService.getAddresses(req.user.id);
      return successResponse(res, { addresses });
    } catch (err) { next(err); }
  }

  async addAddress(req, res, next) {
    try {
      const address = await userService.addAddress(req.user.id, req.body);
      return createdResponse(res, { address }, 'Address added');
    } catch (err) { next(err); }
  }

  async updateAddress(req, res, next) {
    try {
      const address = await userService.updateAddress(req.user.id, req.params.addressId, req.body);
      return successResponse(res, { address }, 'Address updated');
    } catch (err) { next(err); }
  }

  async deleteAddress(req, res, next) {
    try {
      await userService.deleteAddress(req.user.id, req.params.addressId);
      return noContentResponse(res);
    } catch (err) { next(err); }
  }

  async setDefaultAddress(req, res, next) {
    try {
      await userService.setDefaultAddress(req.user.id, req.params.addressId);
      return successResponse(res, null, 'Default address set');
    } catch (err) { next(err); }
  }
}

module.exports = new UserController();
