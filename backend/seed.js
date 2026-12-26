import bcrypt from 'bcryptjs';
import mongoose from 'mongoose';
import { connectDB } from './config/db.js';
import { User } from './models/index.js';
const { ADMIN_EMAIL: email, ADMIN_PASSWORD } = process.env;
await connectDB();
await User.updateOne({ email }, { name: 'Admin', role: 'admin', password: await bcrypt.hash(ADMIN_PASSWORD, 12) }, { upsert: true });
console.log('Admin ready');
await mongoose.disconnect();
