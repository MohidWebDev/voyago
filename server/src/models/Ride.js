import mongoose from 'mongoose';
import { VEHICLE_TYPES } from '../utils/fare.js';
import { pointSchema } from './point.js';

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
    // finalFare is what this passenger pays. For a solo ride it equals the fixed fare; in a shared
    // ride it is her share of the trip's base fare and changes as more riders start.
    finalFare: { type: Number },
    // Sharing
    shareable: { type: Boolean, default: false }, // the passenger allows others to join and split the fare
    trip: { type: mongoose.Schema.Types.ObjectId, ref: 'Trip' }, // set when a captain accepts
    shareIndex: Number, // her position among the riders the captain has started (0 = first); decides who pays the spare rupee
    shareCount: Number, // how many riders she is currently splitting the fare with (including herself)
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
rideSchema.index({ trip: 1 });

export default mongoose.model('Ride', rideSchema);
