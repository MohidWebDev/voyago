import jwt from 'jsonwebtoken';
import User from '../models/User.js';

const signToken = (id) =>
  jwt.sign({ id }, process.env.JWT_SECRET, { expiresIn: '7d' });

const send = (res, status, user) =>
  res.status(status).json({
    token: signToken(user._id),
    user: {
      id: user._id,
      name: user.name,
      phone: user.phone,
      role: user.role,
      rating: user.rating,
      vehicle: user.vehicle,
    },
  });

const PHONE_RE = /^(\+92|0)?3\d{9}$/; // Pakistani mobile numbers

const isStr = (v) => typeof v === 'string';

export const register = async (req, res) => {
  const { name, phone, password, role, vehicle } = req.body;
  // Reject non-string values (guards against NoSQL operator injection)
  if (![name, phone, password, role].every(isStr))
    return res.status(400).json({ message: 'Invalid input' });
  if (!name.trim() || !phone.trim() || !password || !role)
    return res.status(400).json({ message: 'All fields are required' });
  if (!['passenger', 'driver'].includes(role))
    return res.status(400).json({ message: 'Invalid role' });
  if (!PHONE_RE.test(phone))
    return res.status(400).json({ message: 'Enter a valid Pakistani mobile number' });
  if (password.length < 6)
    return res.status(400).json({ message: 'Password must be at least 6 characters' });
  if (role === 'driver') {
    if (!['bike', 'rickshaw', 'car'].includes(vehicle?.type) || !isStr(vehicle?.number) || !vehicle.number.trim())
      return res.status(400).json({ message: 'Drivers must provide a valid vehicle type and number' });
  }

  if (await User.findOne({ phone: phone.trim() }))
    return res.status(409).json({ message: 'Phone number already registered' });

  const user = await User.create({
    name: name.trim(),
    phone: phone.trim(),
    password,
    role,
    vehicle:
      role === 'driver'
        ? { type: vehicle.type, number: vehicle.number.trim(), model: isStr(vehicle.model) ? vehicle.model.trim() : undefined }
        : undefined,
  });
  send(res, 201, user);
};

export const login = async (req, res) => {
  const { phone, password } = req.body;
  if (!isStr(phone) || !isStr(password) || !phone || !password)
    return res.status(400).json({ message: 'Phone and password are required' });
  const user = await User.findOne({ phone: phone.trim() }).select('+password');
  if (!user || !(await user.matchPassword(password)))
    return res.status(401).json({ message: 'Invalid phone or password' });
  send(res, 200, user);
};

export const me = (req, res) => {
  const u = req.user;
  res.json({
    user: { id: u._id, name: u.name, phone: u.phone, role: u.role, rating: u.rating, vehicle: u.vehicle },
  });
};
