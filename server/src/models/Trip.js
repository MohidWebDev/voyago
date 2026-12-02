import mongoose from 'mongoose';
import { VEHICLE_TYPES } from '../utils/fare.js';
import { pointSchema } from './point.js';

// One rider's journey, which several passengers can share. The first passenger's ride creates the
// trip: her fare is the base fare and her pickup/drop-off are the anchors other passengers are matched
// against. Every passenger still has her own Ride (PIN, payment, rating) that points back here.
const tripSchema = new mongoose.Schema(
  {
    driver: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    vehicleType: { type: String, enum: VEHICLE_TYPES, required: true },
    anchorRide: { type: mongoose.Schema.Types.ObjectId, ref: 'Ride' }, // the ride whose fare and route the trip is built on
    baseFare: { type: Number, required: true, min: 0 }, // the first passenger's fixed fare, split between passengers
    capacity: { type: Number, required: true, min: 1 }, // passenger seats in the vehicle
    shareable: { type: Boolean, default: false }, // false if the first passenger declined sharing, or it is a bike
    anchorPickup: { type: pointSchema, required: true },
    anchorDropoff: { type: pointSchema, required: true },
    seatsTaken: { type: Number, default: 1, min: 0 }, // seats currently held (reserved atomically when someone joins, freed on drop-off or cancel)
    startedCount: { type: Number, default: 0, min: 0 }, // passengers the rider has started (the number the fare is split by)
    status: { type: String, enum: ['active', 'completed', 'cancelled'], default: 'active' },
  },
  { timestamps: true }
);

tripSchema.index({ driver: 1, status: 1 });
tripSchema.index({ 'anchorPickup.location': '2dsphere' });

export default mongoose.model('Trip', tripSchema);
