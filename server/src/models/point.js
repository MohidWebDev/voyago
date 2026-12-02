import mongoose from 'mongoose';

// A named place: address text plus a GeoJSON point ([lng, lat])
export const pointSchema = new mongoose.Schema(
  {
    address: { type: String, required: true, trim: true },
    location: {
      type: { type: String, enum: ['Point'], default: 'Point' },
      coordinates: { type: [Number], required: true },
    },
  },
  { _id: false }
);
