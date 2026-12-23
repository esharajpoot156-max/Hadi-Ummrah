import express from 'express';
import jwt from 'jsonwebtoken';
import { rateLimit, ipKeyGenerator } from 'express-rate-limit';
import User from '../models/User.js';
import { protect } from '../middleware/auth.js';

const router = express.Router();

// 3 wrong passwords: that username is blocked for 5 minutes (per IP)
const loginLimit = rateLimit({
  windowMs: 5 * 60 * 1000,
  limit: 3,
  keyGenerator: (req) => `${ipKeyGenerator(req.ip)}|${String(req.body?.login || '').trim().toLowerCase()}`,
  skipSuccessfulRequests: true,
  message: { message: 'Too many attempts, try again in 5 minutes' },
});

// Also stops one computer from guessing many different usernames
const ipLimit = rateLimit({ windowMs: 5 * 60 * 1000, limit: 20, skipSuccessfulRequests: true });

router.post('/login', ipLimit, loginLimit, async (req, res) => {
  const { login, password } = req.body || {};
  // Type check also blocks query injection such as { "$ne": null }
  if (typeof login !== 'string' || typeof password !== 'string') {
    return res.status(400).json({ message: 'Username/email and password are required' });
  }

  const id = login.trim().toLowerCase();
  const user = await User.findOne({ $or: [{ username: id }, { email: id }] }).select('+password');
  if (!user || !user.isActive || !(await user.comparePassword(password))) {
    return res.status(401).json({ message: 'Incorrect username or password' });
  }

  const token = jwt.sign({ id: user.id }, process.env.JWT_SECRET, { expiresIn: '12h' });
  res.json({ token, user });
});

router.get('/me', protect, (req, res) => res.json({ user: req.user }));

router.post('/change-password', protect, async (req, res) => {
  const { currentPassword, newPassword } = req.body || {};
  if (typeof currentPassword !== 'string' || typeof newPassword !== 'string' || newPassword.length < 8) {
    return res.status(400).json({ message: 'New password must be at least 8 characters' });
  }

  const user = await User.findById(req.user.id).select('+password');
  if (!(await user.comparePassword(currentPassword))) {
    return res.status(400).json({ message: 'Current password is incorrect' });
  }

  user.password = newPassword;
  user.mustChangePassword = false;
  await user.save();
  res.json({ ok: true });
});

export default router;