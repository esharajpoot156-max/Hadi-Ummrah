import express from 'express';
import Lead from '../models/Lead.js';
import Quotation from '../models/Quotation.js';
import Receipt from '../models/Receipt.js';
import Voucher from '../models/Voucher.js';
import { protect, allow } from '../middleware/auth.js';

const router = express.Router();
router.use(protect);

// Admin can see all leads, an agent only his own
function myLeads(req) {
  if (req.user.role === 'admin') return {};
  return { assignedTo: req.user._id };
}

function findLead(req) {
  return Lead.findOne({ _id: req.params.id, ...myLeads(req) });
}

// All leads, or all clients with ?clients=true
router.get('/', async (req, res) => {
  const filter = myLeads(req);
  filter.convertedAt = { $exists: req.query.clients === 'true' };
  const leads = await Lead.find(filter).sort({ createdAt: -1 });
  res.json({ leads });
});

// One lead
router.get('/:id', async (req, res) => {
  const lead = await findLead(req);
  if (!lead) return res.status(404).json({ message: 'Lead not found' });
  res.json({ lead });
});

// Add lead
router.post('/', async (req, res) => {
  const { name, phone, travelInterest, isClient } = req.body;
  const assignedTo = req.user.role === 'admin' ? [] : [req.user._id];
  const lead = await Lead.create({
    name, phone, travelInterest, assignedTo,
    status: isClient ? 'Converted' : 'New',
  });
  res.status(201).json({ lead });
});

// Edit lead
router.patch('/:id', async (req, res) => {
  const lead = await findLead(req);
  if (!lead) return res.status(404).json({ message: 'Lead not found' });

  // Change only the fields that were sent
  const fields = ['name', 'phone', 'travelInterest', 'status', 'followUpAt'];
  for (const field of fields) {
    if (req.body[field] !== undefined) lead[field] = req.body[field];
  }

  // Only admin can assign a lead: send a list of agent ids
  if (req.user.role === 'admin' && req.body.assignedTo !== undefined) {
    lead.assignedTo = req.body.assignedTo;
  }
  await lead.save();
  res.json({ lead });
});

// Add call or follow-up note
router.post('/:id/notes', async (req, res) => {
  const lead = await findLead(req);
  if (!lead) return res.status(404).json({ message: 'Lead not found' });

  lead.notes.push({ text: req.body.text, by: req.user._id });
  await lead.save();
  res.json({ lead });
});

// Delete lead or client (admin only)
router.delete('/:id', allow('admin'), async (req, res) => {
  const lead = await findLead(req);
  if (!lead) return res.status(404).json({ message: 'Lead not found' });
  // Money and voucher records must not be left without a client
  if ((await Receipt.exists({ client: lead._id })) || (await Voucher.exists({ client: lead._id }))) {
    return res.status(400).json({ message: 'This client has receipts or vouchers, so cannot be deleted' });
  }

  await Quotation.deleteMany({ lead: lead._id });
  await lead.deleteOne();
  res.json({ message: 'Lead deleted' });
});

// Friendly error messages
router.use((err, req, res, next) => {
  if (err.code === 11000) return res.status(409).json({ message: 'This phone number already exists' });
  if (err.name === 'ValidationError' || err.name === 'CastError') {
    return res.status(400).json({ message: err.message });
  }
  next(err);
});

export default router;