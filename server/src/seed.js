// Creates demo accounts so you can try the app quickly. Safe to re-run.
import 'dotenv/config';
import mongoose from 'mongoose';
import User from './models/User.js';

const PASSWORD = 'password123';
const demo = [
  { name: 'Ali Passenger', phone: '03001111111', role: 'passenger' },
  { name: 'Bilal Passenger', phone: '03001111112', role: 'passenger' },
  { name: 'Usman Car Driver', phone: '03002222222', role: 'driver', vehicle: { type: 'car', number: 'LEA-1234', model: 'Suzuki Cultus' } },
  { name: 'Hamza Bike Rider', phone: '03003333333', role: 'driver', vehicle: { type: 'bike', number: 'LEB-5678', model: 'Honda CD70' } },
  { name: 'Kamran Rickshaw', phone: '03004444444', role: 'driver', vehicle: { type: 'rickshaw', number: 'LRC-9012' } },
];

await mongoose.connect(process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/voyago');
for (const u of demo) {
  if (await User.findOne({ phone: u.phone })) {
    console.log(`exists  ${u.phone} (${u.role})`);
    continue;
  }
  await User.create({ ...u, password: PASSWORD, femaleConfirmed: true });
  console.log(`created ${u.phone} (${u.role}) ${u.name}`);
}
console.log(`\nAll demo accounts use the password: ${PASSWORD}`);
await mongoose.disconnect();
