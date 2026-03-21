const express = require('express');
const router = express.Router();
const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const { prisma } = require('../config/db'); // Use Prisma instead of Mongoose
const emailService = require('../lib/emailService');

// Signup
router.post('/signup', async (req, res) => {
  console.log('Signup payload:', req.body); // Debug log
  const { name, email, phone, password } = req.body;
  if (!email || !password || !name || !phone) return res.status(400).json({ message: 'All fields required' });

  try {
    // Use email as username for uniqueness
    const username = email;
    const existing = await prisma.user.findFirst({
      where: {
        OR: [{ username }, { email }]
      }
    });
    if (existing) return res.status(409).json({ message: 'User already exists' });

    const hashed = await bcrypt.hash(password, 10);
    const user = await prisma.user.create({
      data: { username, password: hashed, name, email, phone }
    });

    // Send both confirmation and welcome emails
    try {
      await emailService.sendSignupEmails(user);
      console.log('Signup emails sent to:', user.email);
    } catch (emailError) {
      console.error('Failed to send signup emails:', emailError);
      // Don't fail the signup if email fails
    }

    // Optionally, auto-login after signup:
    const token = jwt.sign({ id: user.id, username: user.username, name: user.name, email: user.email }, process.env.JWT_SECRET, { expiresIn: '1d' });
    res.status(200).json({ message: 'User created', token });
  } catch (error) {
    console.error('Signup error:', error);
    res.status(500).json({ message: 'Internal server error' });
  }
});

// Login (by email or username)
router.post('/login', async (req, res) => {
  const { email, password } = req.body;
  if (!email || !password) return res.status(400).json({ message: 'Email and password required' });
  // Try to find by email or username
  const user = await prisma.user.findFirst({
    where: {
      OR: [{ email }, { username: email }]
    }
  });
  if (!user) return res.status(401).json({ message: 'Invalid credentials' });
  const valid = await bcrypt.compare(password, user.password);
  if (!valid) return res.status(401).json({ message: 'Invalid credentials' });
  const token = jwt.sign({ id: user.id, username: user.username, name: user.name, email: user.email }, process.env.JWT_SECRET, { expiresIn: '1d' });
  res.json({ token });
});

// Get current user info from JWT
router.get('/me', async (req, res) => {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return res.status(401).json({ error: 'No token provided' });
  }
  const token = authHeader.split(' ')[1];
  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    // Fetch fresh info from DB
    const user = await prisma.user.findUnique({
      where: { id: decoded.id },
      select: {
        id: true,
        username: true,
        name: true,
        email: true,
        phone: true,
        createdAt: true,
        updatedAt: true
      }
    });
    res.json({ user });
  } catch (e) {
    res.status(401).json({ error: 'Invalid token' });
  }
});

// Update Profile
router.put('/profile', async (req, res) => {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) return res.status(401).json({ error: 'Unauthorized' });
  const token = authHeader.split(' ')[1];
  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    const { name, phone } = req.body;
    const user = await prisma.user.update({
      where: { id: decoded.id },
      data: { name, phone },
      select: {
        id: true,
        username: true,
        name: true,
        email: true,
        phone: true,
        createdAt: true,
        updatedAt: true
      }
    });
    res.json({ success: true, user });
  } catch (e) {
    res.status(500).json({ error: 'Failed to update profile' });
  }
});

// Change Password
router.put('/password', async (req, res) => {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) return res.status(401).json({ error: 'Unauthorized' });
  const token = authHeader.split(' ')[1];
  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    const { currentPassword, newPassword } = req.body;
    const user = await prisma.user.findUnique({ where: { id: decoded.id } });
    if (!user) return res.status(404).json({ error: 'User not found' });
    
    const valid = await bcrypt.compare(currentPassword, user.password);
    if (!valid) return res.status(400).json({ error: 'Incorrect current password' });

    const newHashedPassword = await bcrypt.hash(newPassword, 10);
    await prisma.user.update({
      where: { id: decoded.id },
      data: { password: newHashedPassword }
    });
    res.json({ success: true, message: 'Password updated successfully' });
  } catch (e) {
    res.status(500).json({ error: 'Failed to update password' });
  }
});

// Test email service endpoint
router.get('/test-email', async (req, res) => {
  try {
    const isReady = await emailService.testConnection();
    if (isReady) {
      res.json({ message: 'Email service is ready' });
    } else {
      res.status(500).json({ message: 'Email service is not ready' });
    }
  } catch (error) {
    res.status(500).json({ message: 'Email service error', error: error.message });
  }
});

module.exports = router; 