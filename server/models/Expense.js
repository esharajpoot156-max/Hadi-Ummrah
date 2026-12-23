import mongoose from 'mongoose';

const expenseSchema = new mongoose.Schema(
  {
    type: { type: String, enum: ['debit', 'credit'], default: 'debit' },
    title: { type: String, required: true, trim: true },
    amount: { type: Number, required: true, min: 1 }, // PKR
    method: { type: String, enum: ['Cash', 'Bank'], default: 'Cash' },
    date: { type: Date, default: Date.now },
    note: String,
    cancelled: { type: Boolean, default: false },
  },
  { timestamps: true }
);

export default mongoose.model('Expense', expenseSchema);