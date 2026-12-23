import express from 'express';
import Expense from '../models/Expense.js';
import Receipt from '../models/Receipt.js';
import { protect, allow } from '../middleware/auth.js';

const router = express.Router();
router.use(protect, allow('admin'));

// Credit (receipts), Debit (expenses) and balance
router.get('/', async (req, res) => {
  const receipts = await Receipt.find({ cancelled: false }).populate('client', 'name').lean();
  const entries = await Expense.find({ cancelled: false }).lean();

  // Credit = receipts + manual credit entries
  const byDate = (a, b) => b.date - a.date;
  const credits = [...receipts, ...entries.filter((e) => e.type === 'credit')].sort(byDate);
  const debits = entries.filter((e) => e.type !== 'credit').sort(byDate);

  let totalCredit = 0;
  for (const item of credits) totalCredit += item.amount;

  let totalDebit = 0;
  for (const item of debits) totalDebit += item.amount;

  res.json({ credits, debits, totalCredit, totalDebit, balance: totalCredit - totalDebit });
});

router.post('/expenses', async (req, res) => {
  const { type, title, amount, method, date, note } = req.body;
  const expense = await Expense.create({ type, title, amount, method, date: date || undefined, note });
  res.status(201).json({ expense });
});

router.patch('/expenses/:id', async (req, res) => {
  const expense = await Expense.findById(req.params.id);
  if (!expense) return res.status(404).json({ message: 'Entry not found' });

  for (const field of ['title', 'amount', 'method', 'date', 'note']) {
    if (req.body[field] !== undefined && !(field === 'date' && !req.body.date)) expense[field] = req.body[field];
  }
  await expense.save();
  res.json({ expense });
});

router.patch('/expenses/:id/cancel', async (req, res) => {
  const expense = await Expense.findById(req.params.id);
  if (!expense) return res.status(404).json({ message: 'Expense not found' });

  expense.cancelled = true;
  await expense.save();
  res.json({ expense });
});

router.use((err, req, res, next) => {
  if (err.name === 'ValidationError' || err.name === 'CastError') {
    return res.status(400).json({ message: err.message });
  }
  next(err);
});

export default router;