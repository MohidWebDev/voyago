import jwt from 'jsonwebtoken';
import User from '../models/User.js';
import { VEHICLE_TYPES } from '../utils/fare.js';
import { normalizePhone, PHONE_RE } from '../utils/phone.js';

const signToken = (id, expiresIn = '7d') =>
  jwt.sign({ id }, process.env.JWT_SECRET, { expiresIn });

export const publicUser = (u) => {
  const o = u.toObject ? u.toObject() : u;
  return {
    id: o._id,
    name: o.name,
    phone: o.phone,
    role: o.role,
    rating: o.rating,
    ratingCount: o.ratingCount,
    vehicle: o.vehicle,
    savedPlaces: o.savedPlaces || {},
    emergencyContact: o.emergencyContact?.phone ? o.emergencyContact : null,
    createdAt: o.createdAt,
  };
};

const send = (res, status, user, expiresIn) =>
  res.status(status).json({ token: signToken(user._id, expiresIn), user: publicUser(user) });

const isStr = (v) => typeof v === 'string';

export const register = async (req, res) => {
  const { name, password, role, vehicle, femaleConfirmed } = req.body;
  const phoneRaw = req.body.phone;
  // Reject non-string values (guards against NoSQL operator injection)
  if (![name, phoneRaw, password, role].every(isStr))
    return res.status(400).json({ message: 'Invalid input' });
  if (!name.trim() || !phoneRaw.trim() || !password || !role)
    return res.status(400).json({ message: 'All fields are required' });
  if (!['passenger', 'driver'].includes(role))
    return res.status(400).json({ message: 'Invalid role' });
  const phone = normalizePhone(phoneRaw);
  if (!PHONE_RE.test(phone))
    return res.status(400).json({ message: 'Enter a valid Pakistani mobile number' });
  if (name.trim().length < 2)
    return res.status(400).json({ message: 'Please enter your full name' });
  if (password.length < 8)
    return res.status(400).json({ message: 'Password must be at least 8 characters' });
  if (femaleConfirmed !== true)
    return res.status(400).json({ message: 'Voyago is for women only. Please confirm to continue.' });
  if (role === 'driver') {
    if (!/[A-Za-z]/.test(password) || !/\d/.test(password))
      return res.status(400).json({ message: 'Password must include letters and numbers' });
    if (!VEHICLE_TYPES.includes(vehicle?.type) || !isStr(vehicle?.number) || !vehicle.number.trim())
      return res.status(400).json({ message: 'Drivers must provide a valid vehicle type and number' });
  }

  if (await User.findOne({ phone }))
    return res.status(409).json({ message: 'Phone number already registered' });

  const user = await User.create({
    name: name.trim(),
    phone,
    password,
    femaleConfirmed: true,
    role,
    vehicle:
      role === 'driver'
        ? {
            type: vehicle.type,
            number: vehicle.number.trim().toUpperCase().slice(0, 20),
            model: isStr(vehicle.model) && vehicle.model.trim() ? vehicle.model.trim().slice(0, 40) : undefined,
          }
        : undefined,
  });
  send(res, 201, user);
};

export const login = async (req, res) => {
  const { phone, password, role, remember } = req.body;
  if (!isStr(phone) || !isStr(password) || !phone || !password)
    return res.status(400).json({ message: 'Phone and password are required' });
  const normalized = normalizePhone(phone);
  if (!PHONE_RE.test(normalized))
    return res.status(400).json({ message: 'Enter a valid Pakistani mobile number' });

  // Also match accounts saved with the +92 form before numbers were normalised
  const user = await User.findOne({
    phone: { $in: [normalized, `+92${normalized.slice(1)}`] },
  }).select('+password');
  if (!user || !(await user.matchPassword(password)))
    return res.status(401).json({ message: 'Invalid phone or password' });

  // The Passenger / Captain tab on the login screen must match the account
  if (role && user.role !== role)
    return res.status(403).json({
      message: `This number is registered as a ${user.role === 'driver' ? 'captain' : 'passenger'}. Switch to the ${user.role === 'driver' ? 'Captain' : 'Passenger'} tab.`,
    });

  send(res, 200, user, remember ? '30d' : '1d');
};

export const me = (req, res) => res.json({ user: publicUser(req.user) });
