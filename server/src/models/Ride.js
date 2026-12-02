import mongoose from 'mongoose';
import { VEHICLE_TYPES } from '../utils/fare.js';

const pointSchema = new mongoose.Schema(
  {
    address: { type: String, required: true, trim: true },
    // GeoJSON order: [lng, lat]
    location: {
      type: { type: String, enum: ['Point'], default: 'Point' },
      coordinates: { type: [Number], required: true },
    },
  },
  { _id: false }
);

const rideSchema = new mongoose.Schema(
  {
    passenger: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    driver: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    pickup: { type: pointSchema, required: true },
    dropoff: { type: pointSchema, required: true },
    vehicleType: { type: String, enum: VEHICLE_TYPES, required: true },
    distanceKm: { type: Number, required: true },
    // Both hold the fixed fare for the trip (kept as two fields for older data). The fare is
    // calculated by the server from the distance; passengers cannot change it.
    suggestedFare: { type: Number, required: true },
    offeredFare: { type: Number, required: true },
    finalFare: { type: Number },
    status: {
      type: String,
      enum: ['requested', 'accepted', 'arrived', 'in_progress', 'completed', 'cancelled'],
      default: 'requested',
    },
    startedAt: Date,
    completedAt: Date,
    cancelledBy: { type: String, enum: ['passenger', 'driver', 'system'] },
    expiresAt: Date, // end of the window in which captains can respond
    tip: Number, // optional cash tip the passenger promised the captain
    paidAt: Date, // passenger confirmed she handed over the cash
    collectedAt: Date, // captain confirmed she received the cash
    startPin: { type: String, select: false }, // 4-digit code the passenger gives the captain to start the ride
    pinAttempts: { type: Number, default: 0 },
    shareToken: { type: String, index: true }, // public live-tracking link for family
  },
  { timestamps: true }
);

rideSchema.index({ 'pickup.location': '2dsphere' });
rideSchema.index({ passenger: 1, status: 1 });
rideSchema.index({ driver: 1, status: 1 });

export default mongoose.model('Ride', rideSchema);
