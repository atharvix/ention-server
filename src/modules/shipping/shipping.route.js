const express = require('express');
const { authenticate, requireRole } = require('../../common/middleware/auth.middleware');
const { validate } = require('../../common/middleware/validate.middleware');
const { successResponse } = require('../../common/responses');
const { body } = require('express-validator');
const prisma = require('../../config/database');
const { NotFoundError } = require('../../common/errors');

const router = express.Router();
router.use(authenticate);

class ShippingService {
  async createShipment(orderId, carrier = 'Delhivery') {
    const order = await prisma.order.findUnique({ where: { id: orderId } });
    if (!order) throw new NotFoundError('Order not found');

    const trackingNumber = `TRK_${Math.random().toString(36).substring(2, 9).toUpperCase()}`;
    
    return prisma.shipment.create({
      data: {
        orderId,
        trackingNumber,
        carrier,
        status: 'CREATED'
      }
    });
  }

  async updateTracking(shipmentId, status, description, location) {
    const shipment = await prisma.shipment.findUnique({ where: { id: shipmentId } });
    if (!shipment) throw new NotFoundError('Shipment not found');

    const ev = await prisma.trackingEvent.create({
      data: { shipmentId, status, description, location }
    });

    await prisma.shipment.update({
      where: { id: shipmentId },
      data: { status }
    });
    
    return ev;
  }
}

const shippingService = new ShippingService();

router.post('/admin/shipments', requireRole('admin', 'super_admin'),
  [body('orderId').isUUID(), body('carrier').optional().isString()], validate,
  async (req, res, next) => {
    try {
      const shipment = await shippingService.createShipment(req.body.orderId, req.body.carrier);
      return successResponse(res, { shipment }, 'Shipment created');
    } catch (err) { next(err); }
  });

router.post('/admin/shipments/:id/tracking', requireRole('admin', 'super_admin'),
  [body('status').isString().notEmpty(), body('description').optional().isString(), body('location').optional().isString()], validate,
  async (req, res, next) => {
    try {
      const { status, description, location } = req.body;
      const event = await shippingService.updateTracking(req.params.id, status, description, location);
      return successResponse(res, { event }, 'Tracking updated');
    } catch (err) { next(err); }
  });

module.exports = router;
