import 'dotenv/config';
import mongoose from 'mongoose';
import User from './models/User.js';

const [username, password] = process.argv.slice(2);

try {
  await mongoose.connect(process.env.MONGO_URI);
  await User.create({ fullName: 'Admin', username, password, role: 'admin', mustChangePassword: false });
  console.log('Admin created');
} catch (err) {
  console.error(err.message);
  process.exitCode = 1;
} finally {
  await mongoose.disconnect();
}