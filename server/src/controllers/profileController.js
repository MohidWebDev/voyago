import crypto from 'crypto';
import User from '../models/User.js';
import Ride from '../models/Ride.js';
import { publicUser } from './authController.js';
import { normalizePhone, PHONE_RE } from '../utils/phone.js';
import { DRIVER_ACTIVE } from './driverController.js';

const isStr = (v) => typeof v === 'string';
const PLACE_KEYS = ['home', 'office', 'uni'];
const ACTIVE = ['requested', ...DRIVER_ACTIVE];

export const getProfile = async (req, res) => {
  const ridesCompleted = await Ride.countDocuments({
    [req.user.role === 'driver' ? 'driver' : 'passenger']: req.user._id,
    status: 'completed',
  });
  res.json({ user: publicUser(req.user), ridesCompleted });
};

export const updateProfile = async (req, res) => {
  const { name, phone, currentPassword, savedPlaces, emergencyContact } = req.body;
  const user = await User.findById(req.user._id).select('+password');

  if (name !== undefined) {
    if (!isStr(name) || name.trim().length < 2 || name.trim().length > 60)
      return res.status(400).json({ message: 'Please enter your full name' });
    user.name = name.trim();
  }

  if (phone !== undefined) {
    const p = normalizePhone(phone);
    if (!PHONE_RE.test(p)) return res.status(400).json({ message: 'Enter a valid Pakistani mobile number' });
    if (p !== user.phone) {
      // The number is the login, so changing it needs the current password
      if (!isStr(currentPassword) || !(await user.matchPassword(currentPassword)))
        return res.status(403).json({ message: 'Enter your current password to change your mobile number' });
      if (await User.findOne({ phone: p, _id: { $ne: user._id } }))
        return res.status(409).json({ message: 'That mobile number is already registered' });
      user.phone = p;
    }
  }

  if (savedPlaces !== undefined) {
    if (user.role !== 'passenger' || typeof savedPlaces !== 'object' || !savedPlaces)
      return res.status(400).json({ message: 'Invalid saved places' });
    for (const key of PLACE_KEYS) {
      if (!(key in savedPlaces)) continue;
      const v = savedPlaces[key];
      if (v === null) { user.set(`savedPlaces.${key}`, undefined); continue; }
      if (!isStr(v?.address) || !v.address.trim() || !Number.isFinite(v.lat) || !Number.isFinite(v.lng))
        return res.status(400).json({ message: 'A valid place is required' });
      user.set(`savedPlaces.${key}`, {
        label: isStr(v.label) ? v.label.trim().slice(0, 40) : undefined,
        address: v.address.trim().slice(0, 200),
        lat: v.lat,
        lng: v.lng,
      });
    }
  }

  if (emergencyContact !== undefined) {
    if (user.role !== 'passenger') return res.status(400).json({ message: 'Not available for your account' });
    if (emergencyContact === null) {
      user.set('emergencyContact', undefined);
    } else {
      const c = emergencyContact;
      const cp = isStr(c?.phone) ? normalizePhone(c.phone) : '';
      if (!isStr(c?.name) || c.name.trim().length < 2 || !PHONE_RE.test(cp))
        return res.status(400).json({ message: 'Enter your guardian\'s name and a valid mobile number' });
      user.set('emergencyContact', {
        name: c.name.trim().slice(0, 40),
        relation: isStr(c.relation) ? c.relation.trim().slice(0, 20) : undefined,
        phone: cp,
        autoShare: c.autoShare !== false,
      });
    }
  }

  await user.save();
  res.json({ user: publicUser(user) });
};

// Closes the account: the login is disabled and personal data removed, ride records stay for the other party
export const deleteAccount = async (req, res) => {
  const user = await User.findById(req.user._id).select('+password');
  if (!isStr(req.body.password) || !(await user.matchPassword(req.body.password)))
    return res.status(403).json({ message: 'Incorrect password' });
  const busy = await Ride.findOne({
    $or: [{ passenger: user._id }, { driver: user._id }],
    status: { $in: ACTIVE },
  });
  if (busy) return res.status(409).json({ message: 'Finish or cancel your current ride first' });

  user.name = 'Deleted account';
  user.phone = `deleted-${user._id}`;
  user.password = crypto.randomBytes(24).toString('hex');
  user.isOnline = false;
  user.deletedAt = new Date();
  user.set('savedPlaces', undefined);
  user.set('emergencyContact', undefined);
  user.set('location', undefined);
  await user.save();
  res.json({ ok: true });
};
