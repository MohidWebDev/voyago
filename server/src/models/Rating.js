import mongoose from 'mongoose';

const ratingSchema = new mongoose.Schema(
  {
    ride: { type: mongoose.Schema.Types.ObjectId, ref: 'Ride', required: true },
    from: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    to: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    stars: { type: Number, required: true, min: 1, max: 5 },
    comment: { type: String, trim: true, maxlength: 300 },
    tags: [{ type: String, enum: ['punctual', 'respectful', 'clean', 'navigation', 'location', 'payment'] }],
  },
  { timestamps: true }
);

// Each person can rate the other party once per ride
ratingSchema.index({ ride: 1, from: 1 }, { unique: true });

export default mongoose.model('Rating', ratingSchema);
