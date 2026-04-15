const express = require('express');
const { authenticate, optionalAuthenticate, requireRole } = require('../../common/middleware/auth.middleware');
const { validate } = require('../../common/middleware/validate.middleware');
const { successResponse, createdResponse } = require('../../common/responses');
const { body } = require('express-validator');
const prisma = require('../../config/database');

const router = express.Router();

class ReviewService {
  async addReview(userId, productId, data) {
    const hasOrdered = await prisma.orderItem.findFirst({
      where: {
        productId,
        order: { userId, status: 'DELIVERED' }
      }
    });

    return prisma.review.create({
      data: {
        userId,
        productId,
        rating: data.rating,
        title: data.title,
        body: data.body,
        isVerified: !!hasOrdered,
        status: 'PENDING'
      }
    });
  }

  async moderateReview(reviewId, status) {
    return prisma.review.update({
      where: { id: reviewId },
      data: { status }
    });
  }
}

const reviewService = new ReviewService();

router.post('/', authenticate,
  [
    body('productId').isUUID(),
    body('rating').isInt({ min: 1, max: 5 }),
    body('title').optional().isString(),
    body('body').optional().isString()
  ], validate,
  async (req, res, next) => {
    try {
      const review = await reviewService.addReview(req.user.id, req.body.productId, req.body);
      return createdResponse(res, { review }, 'Review submitted for moderation');
    } catch (err) { next(err); }
  });

router.patch('/admin/:id/status', authenticate, requireRole('admin', 'super_admin'),
  [body('status').isIn(['PENDING', 'APPROVED', 'REJECTED'])], validate,
  async (req, res, next) => {
    try {
      const review = await reviewService.moderateReview(req.params.id, req.body.status);
      return successResponse(res, { review }, 'Review moderated');
    } catch (err) { next(err); }
  });

module.exports = router;
