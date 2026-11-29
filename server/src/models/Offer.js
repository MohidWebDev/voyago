import mongoose from 'mongoose';

const offerSchema = new mongoose.Schema(
  {
    ride: { type: mongoose.Schema.Types.ObjectId, ref: 'Ride', required: true },
    driver: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    price: { type: Number, required: true },
    status: { type: String, enum: ['pending', 'accepted', 'rejected'], default: 'pending' },
  },
  { timestamps: true }
);

// One offer per driver per ride (a driver can change their price)
offerSchema.index({ ride: 1, driver: 1 }, { unique: true });

export default mongoose.model('Offer', offerSchema);
