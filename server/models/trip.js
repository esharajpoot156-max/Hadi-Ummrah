// Hotel, transport and visa details, used by vouchers and receipts
export default {
  makkahHotel: String, makkahDistance: String, makkahSar: Number,
  madinahHotel: String, madinahDistance: String, madinahSar: Number,
  transport: [{ _id: false, route: String, vehicle: String, sar: Number }],
  visaRate: Number, persons: Number, sarRate: Number,
};