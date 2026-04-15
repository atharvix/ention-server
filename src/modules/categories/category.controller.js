const categoryService = require('./category.service');
const { successResponse, createdResponse, noContentResponse } = require('../../common/responses');

class CategoryController {
  async getAll(req, res, next) {
    try {
      const activeOnly = req.query.activeOnly !== 'false';
      const categories = await categoryService.getAll(activeOnly);
      return successResponse(res, { categories });
    } catch (err) { next(err); }
  }

  async getById(req, res, next) {
    try {
      const category = await categoryService.getById(req.params.id);
      return successResponse(res, { category });
    } catch (err) { next(err); }
  }

  async create(req, res, next) {
    try {
      const category = await categoryService.create(req.body, req.user.id);
      return createdResponse(res, { category }, 'Category created');
    } catch (err) { next(err); }
  }

  async update(req, res, next) {
    try {
      const category = await categoryService.update(req.params.id, req.body, req.user.id);
      return successResponse(res, { category }, 'Category updated');
    } catch (err) { next(err); }
  }

  async delete(req, res, next) {
    try {
      await categoryService.delete(req.params.id);
      return noContentResponse(res);
    } catch (err) { next(err); }
  }
}

module.exports = new CategoryController();
