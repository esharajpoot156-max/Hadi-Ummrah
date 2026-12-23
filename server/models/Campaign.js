import mongoose from 'mongoose';

// History of each bulk send
const campaignSchema = new mongoose.Schema(
  {
    template: String,
    sentBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    results: [{ phone: String, ok: Boolean, error: String }],
  },
  { timestamps: true }
);

export default mongoose.model('Campaign', campaignSchema);