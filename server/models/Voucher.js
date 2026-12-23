import mongoose from 'mongoose';
import trip from './trip.js';

const hotelSchema = new mongoose.Schema(
  { name: String, checkIn: Date, checkOut: Date, roomType: String },
  { _id: false }
);

const voucherSchema = new mongoose.Schema(
  {
    number: { type: String, required: true, unique: true }, // UV-0001
    client: { type: mongoose.Schema.Types.ObjectId, ref: 'Lead', required: true },
    passengers: [{ name: { type: String, required: true }, passportNo: String }],
    departureDate: { type: Date, required: true },
    returnDate: Date,
    flight: String,
    makkahHotel: hotelSchema,
    madinahHotel: hotelSchema,
    transport: String,
    trip,
    note: String,
  },
  { timestamps: true }
);

export default mongoose.model('Voucher', voucherSchema);