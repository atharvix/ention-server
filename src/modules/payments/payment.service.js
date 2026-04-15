const prisma = require('../../config/database');
const { NotFoundError, BadRequestError } = require('../../common/errors');
const { generateOrderNumber } = require('../../common/utils/helpers.util');

class PaymentService {
  async initiatePayment(userId, orderId) {
    const order = await prisma.order.findFirst({
      where: { id: orderId, userId, deletedAt: null },
    });
    
    if (!order) throw new NotFoundError('Order not found');
    if (order.status === 'CANCELLED') throw new BadRequestError('Order is cancelled');
    
    const existingTx = await prisma.paymentTransaction.findUnique({
      where: { orderId },
    });
    
    if (existingTx && existingTx.status === 'PAID') {
      throw new BadRequestError('Order is already paid');
    }
    
    // Razorpay Integration Placeholder
    // const razorpayOrder = await razorpay.orders.create({ amount: order.total * 100, currency: 'INR', receipt: order.id });
    const razorpayOrderId = `order_${generateOrderNumber()}`; // mock
    
    const payment = await prisma.paymentTransaction.upsert({
      where: { orderId },
      update: { amount: order.total, method: 'RAZORPAY', razorpayOrderId },
      create: {
        orderId,
        userId,
        amount: order.total,
        method: 'RAZORPAY',
        razorpayOrderId
      }
    });
    
    return payment;
  }

  async verifyPayment(userId, data) {
    const { orderId, razorpayPaymentId, razorpayOrderId, razorpaySignature } = data;
    
    const tx = await prisma.paymentTransaction.findUnique({ where: { orderId } });
    if (!tx || tx.userId !== userId) throw new NotFoundError('Payment transaction not found');
    if (tx.status === 'PAID') return tx;
    
    // Verify signature placeholder
    // const isValid = verifySignature(razorpayOrderId, razorpayPaymentId, razorpaySignature);
    const isValid = true;
    
    if (!isValid) {
      await prisma.paymentTransaction.update({
        where: { id: tx.id },
        data: { status: 'FAILED' }
      });
      throw new BadRequestError('Invalid payment signature');
    }
    
    const payment = await prisma.paymentTransaction.update({
      where: { id: tx.id },
      data: {
        status: 'PAID',
        razorpayPaymentId,
        razorpaySignature,
        paidAt: new Date()
      }
    });

    // We verified payment, we might want to update Order to 'CONFIRMED' or mark payment info
    // But usually order creation flow triggers email, here we mark payment only.
    
    return payment;
  }

  async initiateRefund(transactionId, amount, reason, adminId) {
    const tx = await prisma.paymentTransaction.findUnique({ where: { id: transactionId } });
    if (!tx || tx.status !== 'PAID') throw new BadRequestError('Valid paid transaction required for refund');
    
    const refundAmount = amount || tx.amount;
    
    // Razorpay refund API placeholder
    // await razorpay.payments.refund(tx.razorpayPaymentId, { amount: refundAmount * 100 });
    const razorpayRefundId = `rfnd_${generateOrderNumber()}`; // mock

    const refund = await prisma.refund.create({
      data: {
        transactionId,
        amount: refundAmount,
        reason,
        status: 'PAID', // Simplified
        razorpayRefundId,
        processedAt: new Date()
      }
    });
    
    const newStatus = Number(refundAmount) < Number(tx.amount) ? 'PARTIALLY_REFUNDED' : 'REFUNDED';
    await prisma.paymentTransaction.update({
      where: { id: transactionId },
      data: { status: newStatus, updatedAt: new Date() }
    });
    
    return refund;
  }
}

module.exports = new PaymentService();
