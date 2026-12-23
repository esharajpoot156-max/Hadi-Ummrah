import express from 'express';
import Receipt from '../models/Receipt.js';
import Lead from '../models/Lead.js';
import { protect, allow } from '../middleware/auth.js';

const router = express.Router();
router.use(protect, allow('admin'));

async function nextNumber() {
  const last = await Receipt.findOne().sort({ createdAt: -1 });
  const n = last ? Number(last.number.split('-')[1]) + 1 : 1;
  return 'RC-' + String(n).padStart(4, '0');
}

router.get('/', async (req, res) => {
  const receipts = await Receipt.find({ deleted: { $ne: true } }).populate('client', 'name phone').sort({ createdAt: -1 });
  res.json({ receipts });
});

router.post('/', async (req, res) => {
  const { client, amount, method, date, note, trip } = req.body;

  // Receipts are only for confirmed clients
  const found = await Lead.findOne({ _id: client, convertedAt: { $exists: true } });
  if (!found) return res.status(404).json({ message: 'Client not found' });

  const receipt = await Receipt.create({
    number: await nextNumber(),
    client: found._id,
    amount,
    method,
    date: date || undefined, // empty date means today
    note,
    trip,
  });
  res.status(201).json({ receipt });
});

router.patch('/:id/cancel', async (req, res) => {
  const receipt = await Receipt.findById(req.params.id);
  if (!receipt) return res.status(404).json({ message: 'Receipt not found' });

  receipt.cancelled = true;
  await receipt.save();
  res.json({ receipt });
});

router.patch('/:id', async (req, res) => {
  const receipt = await Receipt.findById(req.params.id);
  if (!receipt) return res.status(404).json({ message: 'Receipt not found' });

  for (const field of ['amount', 'method', 'date', 'note', 'trip']) {
    if (req.body[field] !== undefined && !(field === 'date' && !req.body.date)) receipt[field] = req.body[field];
  }
  await receipt.save();
  res.json({ receipt });
});

router.delete('/:id', async (req, res) => {
  const receipt = await Receipt.findByIdAndUpdate(req.params.id, { deleted: true, cancelled: true });
  if (!receipt) return res.status(404).json({ message: 'Receipt not found' });
  res.json({ message: 'Receipt deleted' });
});

router.use((err, req, res, next) => {
  if (err.code === 11000) return res.status(409).json({ message: 'Please save again' });
  if (err.name === 'ValidationError' || err.name === 'CastError') {
    return res.status(400).json({ message: err.message });
  }
  next(err);
});

export default router;