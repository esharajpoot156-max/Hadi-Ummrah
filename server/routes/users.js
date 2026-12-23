import express from 'express';
import User from '../models/User.js';
import { protect, allow } from '../middleware/auth.js';

const router = express.Router();
router.use(protect, allow('admin'));

router.get('/', async (req, res) => {
  const users = await User.find().sort({ createdAt: -1 });
  res.json({ users });
});

router.post('/', async (req, res) => {
  const { fullName, username, email, password, role } = req.body;
  const user = await User.create({ fullName, username, email: email || undefined, password, role });
  res.status(201).json({ user });
});

// Edit, block (isActive: false) or reset password
router.patch('/:id', async (req, res) => {
  const user = await User.findById(req.params.id);
  if (!user) return res.status(404).json({ message: 'User not found' });

  const { fullName, password, role, isActive } = req.body;
  if (user.id === req.user.id && (isActive === false || role === 'agent')) {
    return res.status(400).json({ message: 'You cannot block or demote yourself' });
  }

  if (fullName !== undefined) user.fullName = fullName;
  if (role !== undefined) user.role = role;
  if (isActive !== undefined) user.isActive = isActive;
  if (password) user.password = password;
  await user.save(); // password is hashed by the model
  res.json({ user });
});

router.use((err, req, res, next) => {
  if (err.code === 11000) return res.status(409).json({ message: 'Username or email already exists' });
  if (err.name === 'ValidationError' || err.name === 'CastError') {
    return res.status(400).json({ message: err.message });
  }
  next(err);
});

export default router;