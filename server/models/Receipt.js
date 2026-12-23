import mongoose from 'mongoose';
import trip from './trip.js';

const receiptSchema = new mongoose.Schema(
  {
    number: { type: String, required: true, unique: true }, // RC-0001
    client: { type: mongoose.Schema.Types.ObjectId, ref: 'Lead', required: true },
    amount: { type: Number, required: true, min: 1 }, // PKR
    method: { type: String, enum: ['Cash', 'Bank'], default: 'Cash' },
    date: { type: Date, default: Date.now },
    trip,
    note: String,
    // A wrong receipt is cancelled, not deleted, so the record stays
    deleted: { type: Boolean, default: false }, // hidden, number is not reused
    cancelled: { type: Boolean, default: false },
  },
  { timestamps: true }
);

export default mongoose.model('Receipt', receiptSchema);