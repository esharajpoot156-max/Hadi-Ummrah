import mongoose from 'mongoose';

const itemSchema = new mongoose.Schema({
  description: { type: String, required: true },
  qty: { type: Number, default: 1, min: 1 },
  rate: { type: Number, required: true, min: 0 }, // PKR
});

const quotationSchema = new mongoose.Schema(
  {
    number: { type: String, required: true, unique: true }, // QT-0001
    lead: { type: mongoose.Schema.Types.ObjectId, ref: 'Lead', required: true },
    packageTitle: { type: String, required: true },
    validUntil: Date,
    items: [itemSchema],
    discount: { type: Number, default: 0, min: 0 },
    note: String,
  },
  { timestamps: true, toJSON: { virtuals: true } }
);

// Total is calculated from the items, so it is never saved wrong
quotationSchema.virtual('total').get(function () {
  let sum = 0;
  for (const item of this.items) sum += item.qty * item.rate;
  return sum - this.discount;
});

export default mongoose.model('Quotation', quotationSchema);