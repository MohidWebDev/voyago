import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';
import { VEHICLE_TYPES } from '../utils/fare.js';

const userSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    phone: { type: String, required: true, unique: true, trim: true },
    password: { type: String, required: true, minlength: 8, select: false },
    // Signup declaration: Voyago is for women only
    femaleConfirmed: { type: Boolean, default: false },
    role: { type: String, enum: ['passenger', 'driver'], required: true },
    rating: { type: Number, default: 0 },
    ratingCount: { type: Number, default: 0 },
    // Passenger shortcuts (Home / Office / University)
    savedPlaces: {
      home: { label: String, address: String, lat: Number, lng: Number },
      office: { label: String, address: String, lat: Number, lng: Number },
      uni: { label: String, address: String, lat: Number, lng: Number },
    },
    // Trusted person who can follow a trip live (passenger)
    emergencyContact: {
      name: String,
      relation: String,
      phone: String, // 03XXXXXXXXX
      autoShare: { type: Boolean, default: true },
    },
    // Driver-only live state
    isOnline: { type: Boolean, default: false },
    deletedAt: Date, // set when the account is closed; the login stops working
    location: {
      type: { type: String, enum: ['Point'] },
      coordinates: { type: [Number], default: undefined }, // [lng, lat]
    },
    locationAt: Date, // when the captain's position was last updated (a stale position is never used to match riders)
    // Driver-only details (empty for passengers)
    vehicle: {
      type: { type: String, enum: VEHICLE_TYPES },
      number: { type: String, trim: true },
      model: { type: String, trim: true },
    },
  },
  { timestamps: true }
);

userSchema.index({ location: '2dsphere' });

userSchema.pre('save', async function (next) {
  if (!this.isModified('password')) return next();
  this.password = await bcrypt.hash(this.password, 10);
  next();
});

userSchema.methods.matchPassword = function (plain) {
  return bcrypt.compare(plain, this.password);
};

export default mongoose.model('User', userSchema);
