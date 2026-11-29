import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';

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
      home: { address: String, lat: Number, lng: Number },
      office: { address: String, lat: Number, lng: Number },
      uni: { address: String, lat: Number, lng: Number },
    },
    // Driver-only live state
    isOnline: { type: Boolean, default: false },
    location: {
      type: { type: String, enum: ['Point'] },
      coordinates: { type: [Number], default: undefined }, // [lng, lat]
    },
    // Driver-only details (empty for passengers)
    vehicle: {
      type: { type: String, enum: ['bike', 'rickshaw', 'car'] },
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
