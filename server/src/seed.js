// Fills the database with demo data (50 users, rides, shared trips and ratings).
//   npm run seed            add the demo data (skips anything that already exists)
//   npm run seed -- --reset remove the previous demo data first, then add it again
//   npm run seed -- --clear remove the demo data and stop (nothing is added)
import 'dotenv/config';
import bcrypt from 'bcryptjs';
import mongoose from 'mongoose';
import User from './models/User.js';
import Ride from './models/Ride.js';
import Trip from './models/Trip.js';
import Rating from './models/Rating.js';
import { buildData, PASSWORD } from './seedData.js';

const clear = process.argv.includes('--clear');
const reset = process.argv.includes('--reset') || clear;

await mongoose.connect(process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/voyago');
const hashed = await bcrypt.hash(PASSWORD, 10); // hashed once, shared by every demo account
const data = buildData(hashed);
const phones = data.users.map((u) => u.phone);

const existing = await User.find({ phone: { $in: phones } }).select('_id');
if (existing.length && reset) {
  const ids = existing.map((u) => u._id);
  const rideIds = (await Ride.find({ $or: [{ passenger: { $in: ids } }, { driver: { $in: ids } }] }).select('_id')).map((r) => r._id);
  await Trip.deleteMany({ driver: { $in: ids } });
  await Rating.deleteMany({ $or: [{ ride: { $in: rideIds } }, { from: { $in: ids } }, { to: { $in: ids } }] });
  await Ride.deleteMany({ _id: { $in: rideIds } });
  await User.deleteMany({ _id: { $in: ids } });
  console.log(`Removed the previous demo data (${ids.length} users, ${rideIds.length} rides).`);
} else if (existing.length && !clear) {
  console.log(`Demo data is already in the database (${existing.length} of ${phones.length} demo users found).`);
  console.log('Run  npm run seed -- --reset  to wipe it and add it again.');
  await mongoose.disconnect();
  process.exit(0);
}

if (clear) {
  if (!existing.length) console.log('There is no demo data in the database.');
  await mongoose.disconnect();
  process.exit(0);
}

await User.collection.insertMany(data.users);
await Ride.collection.insertMany(data.rides);
await Trip.collection.insertMany(data.trips);
if (data.ratings.length) await Rating.collection.insertMany(data.ratings);
await User.syncIndexes().catch(() => {});

const count = (arr, f) => arr.filter(f).length;
console.log('\nDemo data added:');
console.log(`  Users    ${data.users.length}  (${count(data.users, (u) => u.role === 'passenger')} passengers, ${count(data.users, (u) => u.role === 'driver')} riders, ${count(data.users, (u) => u.isOnline)} online)`);
console.log(`  Rides    ${data.rides.length}  (${count(data.rides, (r) => r.status === 'completed')} completed, ${count(data.rides, (r) => r.status === 'cancelled')} cancelled, ${count(data.rides, (r) => r.status === 'requested')} open requests)`);
console.log(`  Trips    ${data.trips.length}  (shared, ${count(data.rides, (r) => r.trip)} passengers in total)`);
console.log(`  Ratings  ${data.ratings.length}`);
console.log(`  Total    ${data.users.length + data.rides.length + data.trips.length + data.ratings.length} documents`);
console.log(`\nEvery demo account uses the password: ${PASSWORD}`);
console.log('  Passenger  03001111111  (Fatima Zahra)   |  03001111112 (Ayesha Khan)');
console.log('  Rider    03002222222  (car)            |  03003333333 (bike)  |  03004444444 (rickshaw)');
await mongoose.disconnect();
