import express from 'express';
import Lead from '../models/Lead.js';
import Campaign from '../models/Campaign.js';
import { protect, allow } from '../middleware/auth.js';

const router = express.Router();
router.use(protect, allow('admin'));

// Sends one approved template to one number
async function sendTemplate(phone, template, language) {
  const { WHATSAPP_TOKEN, WHATSAPP_PHONE_ID, WHATSAPP_API_VERSION } = process.env;
  const url = `https://graph.facebook.com/${WHATSAPP_API_VERSION}/${WHATSAPP_PHONE_ID}/messages`;

  const res = await fetch(url, {
    method: 'POST',
    headers: { Authorization: `Bearer ${WHATSAPP_TOKEN}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({
      messaging_product: 'whatsapp',
      to: phone,
      type: 'template',
      template: { name: template, language: { code: language } },
    }),
  });

  const data = await res.json();
  if (!res.ok) throw new Error(data.error?.message || 'Send failed');
}

router.get('/campaigns', async (req, res) => {
  const campaigns = await Campaign.find().populate('sentBy', 'fullName').sort({ createdAt: -1 }).limit(50);
  res.json({ campaigns });
});

// Body: { leadIds: [...], template: "name", language: "en_US" }
router.post('/send', async (req, res) => {
  const { WHATSAPP_TOKEN, WHATSAPP_PHONE_ID, WHATSAPP_API_VERSION } = process.env;
  if (!WHATSAPP_TOKEN || !WHATSAPP_PHONE_ID || !WHATSAPP_API_VERSION) {
    return res.status(503).json({ message: 'WhatsApp is not set up yet' });
  }

  const { leadIds, template, language = 'en_US' } = req.body;
  if (!Array.isArray(leadIds) || leadIds.length === 0 || leadIds.length > 100 || !template) {
    return res.status(400).json({ message: 'Select 1 to 100 contacts and a template' });
  }

  // Spend cap: total messages allowed in 24 hours
  const dailyLimit = Number(process.env.WHATSAPP_DAILY_LIMIT || 200);
  const recent = await Campaign.find({ createdAt: { $gte: new Date(Date.now() - 24 * 60 * 60 * 1000) } });
  const used = recent.reduce((sum, c) => sum + c.results.filter((r) => r.ok).length, 0);
  if (used + leadIds.length > dailyLimit) {
    return res.status(429).json({ message: `Daily limit is ${dailyLimit}, already sent ${used}` });
  }

  const leads = await Lead.find({ _id: { $in: leadIds } });
  const results = [];
  for (const lead of leads) {
    try {
      await sendTemplate(lead.phone, template, language);
      results.push({ phone: lead.phone, ok: true });
    } catch (err) {
      results.push({ phone: lead.phone, ok: false, error: err.message });
    }
  }

  const campaign = await Campaign.create({ template, sentBy: req.user._id, results });
  res.json({ campaign });
});

router.use((err, req, res, next) => {
  if (err.name === 'CastError') return res.status(400).json({ message: 'Invalid contact id' });
  next(err);
});

export default router;