const express = require('express');
const { authenticate, requireRole } = require('../../common/middleware/auth.middleware');
const { validate } = require('../../common/middleware/validate.middleware');
const { successResponse, createdResponse } = require('../../common/responses');
const { body } = require('express-validator');
const prisma = require('../../config/database');
const { generateTicketNumber } = require('../../common/utils/helpers.util');
const { NotFoundError } = require('../../common/errors');
const { sendTemplatedEmail } = require('../../common/utils/email.util');

const router = express.Router();
router.use(authenticate);

class CRMService {
  async createTicket(userId, data) {
    return prisma.supportTicket.create({
      data: {
        ticketNumber: generateTicketNumber(),
        userId,
        subject: data.subject,
        description: data.description,
        priority: data.priority || 'MEDIUM',
        category: data.category,
        orderId: data.orderId,
        createdBy: userId
      }
    });
  }

  async getTickets(userId) {
    return prisma.supportTicket.findMany({
      where: { userId },
      orderBy: { createdAt: 'desc' }
    });
  }

  async addComment(ticketId, authorId, bodyText, isInternal = false) {
    const ticket = await prisma.supportTicket.findUnique({ where: { id: ticketId }, include: { user: true } });
    if (!ticket) throw new NotFoundError('Ticket not found');

    const comment = await prisma.ticketComment.create({
      data: { ticketId, authorId, body: bodyText, isInternal }
    });

    if (!isInternal) {
      sendTemplatedEmail(ticket.user.email, 'ticketUpdate', {
        firstName: ticket.user.firstName,
        ticketNumber: ticket.ticketNumber,
        status: ticket.status,
        ticketId: ticket.id,
        comment: bodyText
      }).catch(() => {});
    }

    return comment;
  }

  async updateTicketStatus(ticketId, status, updatedBy) {
    return prisma.supportTicket.update({
      where: { id: ticketId },
      data: { status, updatedBy }
    });
  }
  
  async getAdminTickets() {
    return prisma.supportTicket.findMany({
      include: { user: true },
      orderBy: { createdAt: 'desc' }
    });
  }
}

const crmService = new CRMService();

router.post('/',
  [
    body('subject').isString().notEmpty(),
    body('description').isString().notEmpty(),
    body('priority').optional().isIn(['LOW', 'MEDIUM', 'HIGH', 'CRITICAL']),
    body('orderId').optional().isUUID()
  ], validate,
  async (req, res, next) => {
    try {
      const ticket = await crmService.createTicket(req.user.id, req.body);
      return createdResponse(res, { ticket }, 'Support ticket created');
    } catch (err) { next(err); }
  });

router.get('/', async (req, res, next) => {
  try {
    const tickets = await crmService.getTickets(req.user.id);
    return successResponse(res, { tickets });
  } catch (err) { next(err); }
});

router.post('/:id/comments',
  [body('body').isString().notEmpty()], validate,
  async (req, res, next) => {
    try {
      // Basic check, in reality verify ticket ownership or role
      const comment = await crmService.addComment(req.params.id, req.user.id, req.body.body, false);
      return createdResponse(res, { comment }, 'Comment added');
    } catch (err) { next(err); }
  });

// Admin Routes
router.get('/admin/all', requireRole('admin', 'super_admin', 'support'), async (req, res, next) => {
  try {
    const tickets = await crmService.getAdminTickets();
    return successResponse(res, { tickets });
  } catch (err) { next(err); }
});

router.patch('/admin/:id/status', requireRole('admin', 'super_admin', 'support'),
  [body('status').isString().notEmpty()], validate,
  async (req, res, next) => {
    try {
      const ticket = await crmService.updateTicketStatus(req.params.id, req.body.status, req.user.id);
      return successResponse(res, { ticket }, 'Ticket status updated');
    } catch (err) { next(err); }
  });

router.post('/admin/:id/comments', requireRole('admin', 'super_admin', 'support'),
  [body('body').isString().notEmpty(), body('isInternal').optional().isBoolean()], validate,
  async (req, res, next) => {
    try {
      const isInternal = req.body.isInternal || false;
      const comment = await crmService.addComment(req.params.id, req.user.id, req.body.body, isInternal);
      return createdResponse(res, { comment }, 'Comment added to ticket');
    } catch (err) { next(err); }
  });

module.exports = router;
