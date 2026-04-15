const productService = require('./product.service');
const { successResponse, createdResponse, noContentResponse, paginatedResponse, buildPagination } = require('../../common/responses');

class ProductController {
  async getProducts(req, res, next) {
    try {
      const { products, total } = await productService.getProducts(req.query);
      const { page, limit } = require('../../common/utils/helpers.util').getPaginationParams(req.query);
      return paginatedResponse(res, products, buildPagination(page, limit, total));
    } catch (err) { next(err); }
  }

  async getProductById(req, res, next) {
    try {
      const product = await productService.getProductById(req.params.id);
      return successResponse(res, { product });
    } catch (err) { next(err); }
  }

  async getProductBySlug(req, res, next) {
    try {
      const product = await productService.getProductBySlug(req.params.slug);
      return successResponse(res, { product });
    } catch (err) { next(err); }
  }

  async createProduct(req, res, next) {
    try {
      const product = await productService.createProduct(req.body, req.user.id);
      return createdResponse(res, { product }, 'Product created');
    } catch (err) { next(err); }
  }

  async updateProduct(req, res, next) {
    try {
      const product = await productService.updateProduct(req.params.id, req.body, req.user.id);
      return successResponse(res, { product }, 'Product updated');
    } catch (err) { next(err); }
  }

  async deleteProduct(req, res, next) {
    try {
      await productService.deleteProduct(req.params.id);
      return noContentResponse(res);
    } catch (err) { next(err); }
  }

  async addVariant(req, res, next) {
    try {
      const variant = await productService.addVariant(req.params.id, req.body);
      return createdResponse(res, { variant }, 'Variant added');
    } catch (err) { next(err); }
  }

  async updateVariant(req, res, next) {
    try {
      const variant = await productService.updateVariant(req.params.id, req.params.variantId, req.body);
      return successResponse(res, { variant }, 'Variant updated');
    } catch (err) { next(err); }
  }

  async deleteVariant(req, res, next) {
    try {
      await productService.deleteVariant(req.params.id, req.params.variantId);
      return noContentResponse(res);
    } catch (err) { next(err); }
  }

  async getAllProducts(req, res, next) {
    try {
      const { products, total } = await productService.getAllProducts(req.query);
      const { page, limit } = require('../../common/utils/helpers.util').getPaginationParams(req.query);
      return paginatedResponse(res, products, buildPagination(page, limit, total));
    } catch (err) { next(err); }
  }
}

module.exports = new ProductController();
