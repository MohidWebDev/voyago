import Ride from '../models/Ride.js';
import Offer from '../models/Offer.js';
import { emitToUser, emitToDrivers } from '../socket.js';
import { DRIVER_ACTIVE } from './driverController.js';

const DRIVER_FIELDS = 'name phone rating ratingCount vehicle';

// Driver: send (or update) an offer on a requested ride
export const createOffer = async (req, res) => {
  const driver = req.user;
  const price = Math.round(Number(req.body.price));
  if (!Number.isFinite(price) || price < 50 || price > 100000)
    return res.status(400).json({ message: 'Enter a price between Rs 50 and Rs 100,000' });
  if (!driver.isOnline) return res.status(400).json({ message: 'Go online to send offers' });

  const ride = await Ride.findById(req.params.id);
  if (!ride || ride.status !== 'requested')
    return res.status(409).json({ message: 'This ride is no longer available' });
  if (ride.vehicleType !== driver.vehicle?.type)
    return res.status(400).json({ message: 'This ride needs a different vehicle type' });
  if (await Ride.findOne({ driver: driver._id, status: { $in: DRIVER_ACTIVE } }))
    return res.status(409).json({ message: 'You already have an active ride' });

  const offer = await Offer.findOneAndUpdate(
    { ride: ride._id, driver: driver._id },
    { price, status: 'pending' },
    { upsert: true, new: true, setDefaultsOnInsert: true }
  );
  await offer.populate('driver', DRIVER_FIELDS);
  emitToUser(ride.passenger, 'offer:new', { rideId: ride._id, offer });
  res.status(201).json({ offer });
};

// Passenger: list pending offers for their ride
export const listOffers = async (req, res) => {
  const ride = await Ride.findOne({ _id: req.params.id, passenger: req.user._id });
  if (!ride) return res.status(404).json({ message: 'Ride not found' });
  const offers = await Offer.find({ ride: ride._id, status: 'pending' })
    .populate('driver', DRIVER_FIELDS)
    .sort({ price: 1 });
  res.json({ offers });
};

// Passenger: accept an offer, which assigns the driver
export const acceptOffer = async (req, res) => {
  const offer = await Offer.findOne({ _id: req.params.offerId, ride: req.params.id, status: 'pending' });
  if (!offer) return res.status(404).json({ message: 'Offer not found or no longer available' });

  if (await Ride.findOne({ driver: offer.driver, status: { $in: DRIVER_ACTIVE } })) {
    offer.status = 'rejected';
    await offer.save();
    return res.status(409).json({ message: 'That driver just took another ride' });
  }

  // Atomic: only succeeds if the ride is still waiting for a driver
  const ride = await Ride.findOneAndUpdate(
    { _id: req.params.id, passenger: req.user._id, status: 'requested' },
    { status: 'accepted', driver: offer.driver, finalFare: offer.price },
    { new: true }
  );
  if (!ride) return res.status(409).json({ message: 'This ride can no longer accept offers' });

  offer.status = 'accepted';
  await offer.save();
  const others = await Offer.find({ ride: ride._id, status: 'pending' });
  await Offer.updateMany({ ride: ride._id, status: 'pending' }, { status: 'rejected' });
  others.forEach((o) => emitToUser(o.driver, 'offer:rejected', { rideId: ride._id }));

  emitToDrivers('ride:removed', { rideId: ride._id });
  emitToUser(offer.driver, 'ride:accepted', { rideId: ride._id });
  await ride.populate('driver', DRIVER_FIELDS);
  res.json({ ride });
};

// Passenger: decline one offer
export const rejectOffer = async (req, res) => {
  const ride = await Ride.findOne({ _id: req.params.id, passenger: req.user._id });
  if (!ride) return res.status(404).json({ message: 'Ride not found' });
  const offer = await Offer.findOneAndUpdate(
    { _id: req.params.offerId, ride: ride._id, status: 'pending' },
    { status: 'rejected' },
    { new: true }
  );
  if (!offer) return res.status(404).json({ message: 'Offer not found' });
  emitToUser(offer.driver, 'offer:rejected', { rideId: ride._id });
  res.json({ offer });
};
