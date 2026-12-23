import express from 'express';
import Voucher from '../models/Voucher.js';
import Lead from '../models/Lead.js';
import { protect } from '../middleware/auth.js';

const router = express.Router();
router.use(protect);

const FIELDS = ['passengers', 'departureDate', 'returnDate', 'flight', 'makkahHotel', 'madinahHotel', 'transport', 'note', 'trip'];

// Confirmed clients only. An agent gets only his own
function clientFilter(req) {
  const filter = { convertedAt: { $exists: true } };
  if (req.user.role !== 'admin') filter.assignedTo = req.user._id;
  return filter;
}

async function findVoucher(req) {
  const voucher = await Voucher.findById(req.params.id);
  if (!voucher) return null;
  const allowed = await Lead.exists({ ...clientFilter(req), _id: voucher.client });
  return allowed ? voucher : null;
}

async function nextNumber() {
  const last = await Voucher.findOne().sort({ createdAt: -1 });
  const n = last ? Number(last.number.split('-')[1]) + 1 : 1;
  return 'UV-' + String(n).padStart(4, '0');
}

router.get('/', async (req, res) => {
  const clients = await Lead.find(clientFilter(req)).select('_id');
  const vouchers = await Voucher.find({ client: { $in: clients.map((c) => c._id) } })
    .populate('client', 'name phone')
    .sort({ createdAt: -1 });
  res.json({ vouchers });
});

router.post('/', async (req, res) => {
  const client = await Lead.findOne({ ...clientFilter(req), _id: req.body.client });
  if (!client) return res.status(404).json({ message: 'Client not found' });

  const data = { client: client._id, number: await nextNumber() };
  for (const field of FIELDS) data[field] = req.body[field] || undefined;

  const voucher = await Voucher.create(data);
  res.status(201).json({ voucher });
});

router.patch('/:id', async (req, res) => {
  const voucher = await findVoucher(req);
  if (!voucher) return res.status(404).json({ message: 'Voucher not found' });

  for (const field of FIELDS) {
    if (req.body[field] !== undefined) voucher[field] = req.body[field];
  }
  await voucher.save();
  res.json({ voucher });
});

router.delete('/:id', async (req, res) => {
  const voucher = await findVoucher(req);
  if (!voucher) return res.status(404).json({ message: 'Voucher not found' });

  await voucher.deleteOne();
  res.json({ message: 'Voucher deleted' });
});

router.use((err, req, res, next) => {
  if (err.code === 11000) return res.status(409).json({ message: 'Please save again' });
  if (err.name === 'ValidationError' || err.name === 'CastError') {
    return res.status(400).json({ message: err.message });
  }
  next(err);
});

export default router;