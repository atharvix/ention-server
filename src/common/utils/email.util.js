const nodemailer = require('nodemailer');
const config = require('../../config');
const logger = require('../../config/logger');

let transporter = null;

const getTransporter = () => {
  if (!transporter) {
    transporter = nodemailer.createTransport({
      host: config.email.host,
      port: config.email.port,
      secure: config.email.secure,
      auth: {
        user: config.email.user,
        pass: config.email.pass,
      },
    });
  }
  return transporter;
};

/**
 * Send an email
 */
const sendEmail = async ({ to, subject, html, text }) => {
  try {
    const mailer = getTransporter();
    const info = await mailer.sendMail({
      from: `"${config.email.fromName}" <${config.email.from}>`,
      to,
      subject,
      html,
      text,
    });
    logger.info({ messageId: info.messageId, to, subject }, 'Email sent');
    return info;
  } catch (err) {
    logger.error({ err, to, subject }, 'Failed to send email');
    throw err;
  }
};

// ========================
// Email Templates
// ========================

const emailTemplates = {
  welcome: (data) => ({
    subject: `Welcome to ${config.app.name}, ${data.firstName}!`,
    html: `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
        <h2>Welcome, ${data.firstName}!</h2>
        <p>Thank you for registering at <strong>${config.app.name}</strong>.</p>
        <p>Your account has been successfully created.</p>
        <p>Start shopping now at <a href="${config.app.frontendUrl}">${config.app.frontendUrl}</a></p>
      </div>
    `,
  }),

  passwordReset: (data) => ({
    subject: 'Password Reset Request',
    html: `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
        <h2>Password Reset</h2>
        <p>You requested a password reset. Click the button below to reset your password:</p>
        <a href="${config.app.frontendUrl}/reset-password?token=${data.token}&email=${data.email}"
           style="display: inline-block; padding: 12px 24px; background: #4F46E5; color: white; text-decoration: none; border-radius: 6px;">
          Reset Password
        </a>
        <p>This link expires in ${config.security.passwordResetExpiryMinutes} minutes.</p>
        <p>If you didn't request this, ignore this email.</p>
      </div>
    `,
  }),

  otp: (data) => ({
    subject: 'Your OTP Code',
    html: `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
        <h2>Your OTP Code</h2>
        <p>Your one-time password is:</p>
        <div style="font-size: 36px; font-weight: bold; letter-spacing: 8px; color: #4F46E5; padding: 20px; background: #F3F4F6; border-radius: 8px; text-align: center;">
          ${data.otp}
        </div>
        <p>This OTP expires in ${config.security.otpExpiryMinutes} minutes.</p>
      </div>
    `,
  }),

  orderConfirmation: (data) => ({
    subject: `Order Confirmed - #${data.orderNumber}`,
    html: `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
        <h2>Order Confirmed!</h2>
        <p>Hi ${data.firstName}, your order <strong>#${data.orderNumber}</strong> has been placed successfully.</p>
        <p>Total: <strong>₹${data.total}</strong></p>
        <p>We'll send you updates as your order progresses.</p>
        <a href="${config.app.frontendUrl}/orders/${data.orderId}"
           style="display: inline-block; padding: 12px 24px; background: #4F46E5; color: white; text-decoration: none; border-radius: 6px;">
          Track Order
        </a>
      </div>
    `,
  }),

  orderStatusUpdate: (data) => ({
    subject: `Order Update - #${data.orderNumber} is now ${data.status}`,
    html: `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
        <h2>Order Status Update</h2>
        <p>Hi ${data.firstName}, your order <strong>#${data.orderNumber}</strong> status has been updated to <strong>${data.status}</strong>.</p>
        <a href="${config.app.frontendUrl}/orders/${data.orderId}"
           style="display: inline-block; padding: 12px 24px; background: #4F46E5; color: white; text-decoration: none; border-radius: 6px;">
          View Order
        </a>
      </div>
    `,
  }),

  ticketUpdate: (data) => ({
    subject: `Support Ticket Update - #${data.ticketNumber}`,
    html: `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
        <h2>Support Ticket Update</h2>
        <p>Hi ${data.firstName}, your ticket <strong>#${data.ticketNumber}</strong> has been updated.</p>
        <p><strong>Status:</strong> ${data.status}</p>
        ${data.comment ? `<p><strong>Response:</strong> ${data.comment}</p>` : ''}
        <a href="${config.app.frontendUrl}/support/${data.ticketId}"
           style="display: inline-block; padding: 12px 24px; background: #4F46E5; color: white; text-decoration: none; border-radius: 6px;">
          View Ticket
        </a>
      </div>
    `,
  }),
};

/**
 * Send a templated email
 */
const sendTemplatedEmail = async (to, templateName, data) => {
  const template = emailTemplates[templateName];
  if (!template) throw new Error(`Unknown email template: ${templateName}`);
  const { subject, html } = template(data);
  return sendEmail({ to, subject, html });
};

module.exports = { sendEmail, sendTemplatedEmail, emailTemplates };
