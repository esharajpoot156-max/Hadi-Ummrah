import mongoose from 'mongoose';

export const LEAD_STATUSES = ['New', 'Assigned', 'Contacted', 'Interested', 'Follow-up', 'Booked', 'Converted', 'Lost'];

// Digits with country code, as wa.me needs: 0313-4164082 -> 923134164082
export function normalizePhone(raw) {
  let d = String(raw || '').replace(/\D/g, '');
  if (d.startsWith('00')) d = d.slice(2);
  else if (d.startsWith('0')) d = '92' + d.slice(1);
  else if (d.length === 10 && d.startsWith('3')) d = '92' + d;
  return d;
}

const noteSchema = new mongoose.Schema(
  {
    type: { type: String, enum: ['call', 'follow-up', 'note'], default: 'note' },
    text: { type: String, required: true, trim: true },
    by: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  },
  { timestamps: true }
);

const leadSchema = new mongoose.Schema(
  {
    name: { type: String, trim: true, default: '' },
    phone: {
      type: String,
      required: true,
      unique: true,
      set: normalizePhone,
      match: [/^\d{10,15}$/, 'Invalid phone number'],
    },
    packagePrice: { type: Number, default: 0, min: 0 },
    travelInterest: { type: String, trim: true, default: '' },
    source: { type: String, trim: true, default: 'Manual' },
    status: { type: String, enum: LEAD_STATUSES, default: 'New' },
    assignedTo: [{ type: mongoose.Schema.Types.ObjectId, ref: 'User' }],
    notes: [noteSchema],
    followUpAt: Date,
    // Set when the lead is confirmed; the Clients section lists leads that have it
    convertedAt: Date,
  },
  { timestamps: true }
);

leadSchema.index({ status: 1, createdAt: -1 });
leadSchema.index({ assignedTo: 1 });
leadSchema.index({ followUpAt: 1 });

leadSchema.pre('save', function () {
  if (this.isModified('status')) {
    if (this.status === 'Converted') this.convertedAt ??= new Date();
    else this.convertedAt = undefined;
  }
});

export default mongoose.model('Lead', leadSchema);