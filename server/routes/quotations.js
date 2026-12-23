import express from 'express';
import Quotation from '../models/Quotation.js';
import Lead from '../models/Lead.js';
import { protect } from '../middleware/auth.js';

const router = express.Router();
router.use(protect);

const FIELDS = ['packageTitle', 'validUntil', 'items', 'discount', 'note'];

// Admin can use any lead, an agent only his own
function findLead(req, leadId) {
  const filter = { _id: leadId };
  if (req.user.role !== 'admin') filter.assignedTo = req.user._id;
  return Lead.findOne(filter);
}

// Next number after the newest quotation: QT-0001, QT-0002 ...
async function nextNumber() {
  const last = await Quotation.findOne().sort({ createdAt: -1 });
  const n = last ? Number(last.number.split('-')[1]) + 1 : 1;
  return 'QT-' + String(n).padStart(4, '0');
}

async function findQuotation(req) {
  const quotation = await Quotation.findById(req.params.id);
  if (!quotation || !(await findLead(req, quotation.lead))) return null;
  return quotation;
}

router.get('/', async (req, res) => {
  const filter = {};
  if (req.user.role !== 'admin') {
    const leads = await Lead.find({ assignedTo: req.user._id }).select('_id');
    filter.lead = { $in: leads.map((l) => l._id) };
  }
  const quotations = await Quotation.find(filter).populate('lead', 'name phone').sort({ createdAt: -1 });
  res.json({ quotations });
});

router.post('/', async (req, res) => {
  const lead = await findLead(req, req.body.lead);
  if (!lead) return res.status(404).json({ message: 'Lead not found' });

  const data = { lead: lead._id, number: await nextNumber() };
  for (const field of FIELDS) data[field] = req.body[field];

  const quotation = await Quotation.create(data);
  res.status(201).json({ quotation });
});

router.patch('/:id', async (req, res) => {
  const quotation = await findQuotation(req);
  if (!quotation) return res.status(404).json({ message: 'Quotation not found' });

  for (const field of FIELDS) {
    if (req.body[field] !== undefined) quotation[field] = req.body[field];
  }
  await quotation.save();
  res.json({ quotation });
});

router.delete('/:id', async (req, res) => {
  const quotation = await findQuotation(req);
  if (!quotation) return res.status(404).json({ message: 'Quotation not found' });

  await quotation.deleteOne();
  res.json({ message: 'Quotation deleted' });
});

router.use((err, req, res, next) => {
  if (err.code === 11000) return res.status(409).json({ message: 'Please save again' });
  if (err.name === 'ValidationError' || err.name === 'CastError') {
    return res.status(400).json({ message: err.message });
  }
  next(err);
});

export default router;