const express = require('express');
const router = express.Router();
const { prisma } = require('../../config/db');
const jwt = require('jsonwebtoken');

const ADMIN_EMAIL = process.env.ADMIN_EMAIL || 'business@ention.in';

// Admin guard — matches pattern used in routes/admin.js
const isAdmin = (req, res, next) => {
    try {
        const token = req.headers.authorization?.split(' ')[1];
        if (!token) {
            return res.status(401).json({ success: false, message: 'Access denied. No token provided.' });
        }
        const decoded = jwt.verify(token, process.env.JWT_SECRET);
        if (decoded.email !== ADMIN_EMAIL) {
            return res.status(403).json({ success: false, message: 'Access denied. Admin privileges required.' });
        }
        req.admin = decoded;
        next();
    } catch (error) {
        return res.status(401).json({ success: false, message: 'Invalid or expired token.' });
    }
};

// POST /api/crm/tickets — Create ticket (Public)
router.post('/', async (req, res) => {
    try {
        const { customerName, phone, email, serialNumber, issueDescription, preferredContactTime } = req.body;

        if (!customerName || !phone || !email || !serialNumber || !issueDescription) {
            return res.status(400).json({ success: false, message: 'customerName, phone, email, serialNumber, and issueDescription are required.' });
        }

        // Generate ticket ID and happy code (equivalent to Mongoose pre-save)
        const timestamp = Date.now().toString().slice(-6);
        const random = Math.floor(Math.random() * 1000).toString().padStart(3, '0');
        const generatedTicketId = `TKT-${timestamp}-${random}`;
        const generatedHappyCode = Math.floor(100000 + Math.random() * 900000).toString();

        const ticket = await prisma.ticket.create({
            data: {
                ticketId: generatedTicketId,
                customerName,
                phone,
                email,
                serialNumber,
                issueDescription,
                preferredContactTime,
                happyCode: generatedHappyCode
            }
        });

        res.status(201).json({
            success: true,
            data: { ticketId: ticket.ticketId, message: 'Ticket created successfully. You will be contacted shortly.' }
        });
    } catch (error) {
        res.status(500).json({ success: false, message: 'Failed to create ticket.' });
    }
});

// PUT /api/crm/tickets/:id/status — Update ticket (Admin only)
router.put('/:id/status', isAdmin, async (req, res) => {
    try {
        const { status, estimateAmount, warrantyStatus, assignedTo } = req.body;

        const updateObj = { updatedAt: new Date() };
        if (status) updateObj.status = status;
        if (estimateAmount !== undefined) updateObj.estimateAmount = estimateAmount;
        if (warrantyStatus) updateObj.warrantyStatus = warrantyStatus;
        if (assignedTo) updateObj.assignedTo = assignedTo;

        const ticket = await prisma.ticket.update({
            where: { id: req.params.id },
            data: updateObj
        });
        
        if (!ticket) {
            return res.status(404).json({ success: false, message: 'Ticket not found.' });
        }

        // Exclude happyCode from admin status update response
        const { happyCode, ...ticketObj } = ticket;
        delete ticketObj.happyCode;

        res.json({ success: true, data: ticketObj });
    } catch (error) {
        res.status(500).json({ success: false, message: 'Failed to update ticket.' });
    }
});

// POST /api/crm/tickets/:id/verify — Happy code verification (Admin only)
// On success: status → "Closed", happyVerified → true
// On failure: status unchanged
router.post('/:id/verify', isAdmin, async (req, res) => {
    try {
        const { happyCode } = req.body;

        if (!happyCode) {
            return res.status(400).json({ success: false, message: 'happyCode is required.' });
        }

        const ticket = await prisma.ticket.findUnique({ where: { id: req.params.id } });
        if (!ticket) {
            return res.status(404).json({ success: false, message: 'Ticket not found.' });
        }

        if (ticket.happyVerified) {
            return res.status(400).json({ success: false, message: 'Happy code has already been verified for this ticket.' });
        }

        if (ticket.happyCode !== happyCode) {
            // Do NOT change status on wrong code
            return res.status(400).json({ success: false, message: 'Invalid happy code.' });
        }

        const updatedTicket = await prisma.ticket.update({
            where: { id: ticket.id },
            data: {
                happyVerified: true,
                status: 'Closed'
            }
        });

        res.json({ success: true, data: { message: 'Happy code verified. Ticket closed successfully.', ticketId: updatedTicket.ticketId } });
    } catch (error) {
        res.status(500).json({ success: false, message: 'Failed to verify happy code.' });
    }
});

// GET /api/crm/tickets — List all tickets (Admin only, paginated)
// ?page=1&limit=20
router.get('/', isAdmin, async (req, res) => {
    try {
        const page = Math.max(1, parseInt(req.query.page) || 1);
        const limit = Math.min(100, Math.max(1, parseInt(req.query.limit) || 20));
        const skip = (page - 1) * limit;

        const [ticketsRaw, total] = await Promise.all([
            prisma.ticket.findMany({
                skip,
                take: limit,
                orderBy: { createdAt: 'desc' }
            }),
            prisma.ticket.count()
        ]);
        
        // Strip happyCode from all objects
        const tickets = ticketsRaw.map(({ happyCode, ...rest }) => rest);

        res.json({
            success: true,
            data: {
                tickets,
                pagination: {
                    total,
                    page,
                    limit,
                    totalPages: Math.ceil(total / limit)
                }
            }
        });
    } catch (error) {
        res.status(500).json({ success: false, message: 'Failed to fetch tickets.' });
    }
});

// GET /api/crm/tickets/:id — Get single ticket by _id OR ticketId (Public)
// happyCode is never returned to the public
router.get('/:id', async (req, res) => {
    try {
        const { id } = req.params;
        
        // Prisma allows finding by either if unique, but we have to use findFirst for generic $or
        const isCuid = id.length > 20; // Basic check, realistic CUID vs Custom TKT-
        
        const ticketRaw = await prisma.ticket.findFirst({
            where: {
                OR: [
                    { ticketId: id },
                    ...(isCuid ? [{ id: id }] : [])
                ]
            }
        });

        if (!ticketRaw) {
            return res.status(404).json({ success: false, message: 'Ticket not found.' });
        }
        
        const { happyCode, phone, email, ...ticket } = ticketRaw;

        res.json({ success: true, data: ticket });
    } catch (error) {
        res.status(500).json({ success: false, message: 'Failed to fetch ticket.' });
    }
});

module.exports = router;
