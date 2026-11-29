import User from '../models/User.js';

const KEYS = ['home', 'office', 'uni'];

const valid = (key) => KEYS.includes(key);

// Save the given place as a passenger shortcut
export const savePlace = async (req, res) => {
  const { key } = req.params;
  const { address, lat, lng, label } = req.body;
  if (!valid(key)) return res.status(400).json({ message: 'Unknown shortcut' });
  if (typeof address !== 'string' || !address.trim() || !Number.isFinite(lat) || !Number.isFinite(lng))
    return res.status(400).json({ message: 'A valid place is required' });
  await User.updateOne(
    { _id: req.user._id },
    { $set: { [`savedPlaces.${key}`]: { address: address.trim().slice(0, 200), lat, lng, label: typeof label === 'string' ? label.trim().slice(0, 40) : undefined } } }
  );
  const u = await User.findById(req.user._id);
  res.json({ savedPlaces: u.toObject().savedPlaces || {} });
};

export const removePlace = async (req, res) => {
  const { key } = req.params;
  if (!valid(key)) return res.status(400).json({ message: 'Unknown shortcut' });
  await User.updateOne({ _id: req.user._id }, { $unset: { [`savedPlaces.${key}`]: '' } });
  const u = await User.findById(req.user._id);
  res.json({ savedPlaces: u.toObject().savedPlaces || {} });
};
