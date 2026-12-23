import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import path from 'node:path';
import { existsSync } from 'node:fs';
import { rateLimit } from 'express-rate-limit';
import mongoose from 'mongoose';
import authRoutes from './routes/auth.js';
import leadRoutes from './routes/leads.js';
import quotationRoutes from './routes/quotations.js';
import receiptRoutes from './routes/receipts.js';
import accountRoutes from './routes/accounts.js';
import voucherRoutes from './routes/vouchers.js';
import userRoutes from './routes/users.js';
import whatsappRoutes from './routes/whatsapp.js';

const { PORT = 5000, MONGO_URI, JWT_SECRET, CLIENT_URL = 'http://localhost:5173' } = process.env;

if (!MONGO_URI || !JWT_SECRET) {
  console.error('MONGO_URI and JWT_SECRET must be set in .env');
  process.exit(1);
}

// Blocks MongoDB injection: drops keys like $ne or $gt sent by a user
function removeOperators(value) {
  if (!value || typeof value !== 'object') return;
  for (const key of Object.keys(value)) {
    if (key.startsWith('$')) delete value[key];
    else removeOperators(value[key]);
  }
}

const app = express();
// Needed behind a host like Render, so limits apply per visitor
app.set('trust proxy', 1);
app.use(helmet());
app.use('/api', rateLimit({ windowMs: 15 * 60 * 1000, limit: 1000 }));
app.use(cors({ origin: CLIENT_URL }));
app.use(express.json({ limit: '1mb' }));
app.use((req, res, next) => {
  req.body ??= {};
  removeOperators(req.body);
  next();
});

if (JWT_SECRET.length < 32) {
  console.error('JWT_SECRET must be at least 32 characters');
  process.exit(1);
}

app.get('/api/health', (req, res) => {
  res.json({ ok: true, db: mongoose.connection.readyState === 1 });
});

// Routes are added here as each module is built.
app.use('/api/auth', authRoutes);
app.use('/api/leads', leadRoutes);
app.use('/api/quotations', quotationRoutes);
app.use('/api/receipts', receiptRoutes);
app.use('/api/accounts', accountRoutes);
app.use('/api/vouchers', voucherRoutes);
app.use('/api/users', userRoutes);
app.use('/api/whatsapp', whatsappRoutes);

app.use('/api', (req, res) => res.status(404).json({ message: 'Route not found' }));

// The built React app is served from the same address
const clientDist = path.join(import.meta.dirname, '../client/dist');
// Only when the frontend is built on this server (it is on Vercel otherwise)
if (existsSync(path.join(clientDist, 'index.html'))) {
  app.use(express.static(clientDist));
  app.get('/{*splat}', (req, res) => res.sendFile(path.join(clientDist, 'index.html')));
} else {
  app.get('/', (req, res) => res.send('Hadi Umrah API is running'));
}

app.use((err, req, res, next) => {
  console.error(err);
  const status = err.status || 500;
  res.status(status).json({ message: status < 500 ? err.message : 'Server error' });
});

mongoose
  .connect(MONGO_URI)
  .then(() => app.listen(PORT, () => console.log(`API running on port ${PORT}`)))
  .catch((err) => {
    console.error('MongoDB connection failed:', err.message);
    process.exit(1);
  });