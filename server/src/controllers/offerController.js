import Ride from '../models/Ride.js';
import Offer from '../models/Offer.js';
import crypto from 'crypto';
import { distanceKm } from '../utils/fare.js';
import { present } from './rideController.js';
import { emitToUser, emitToDrivers } from '../socket.js';
import { DRIVER_ACTIVE } from './driverController.js';

const DRIVER_FIELDS = 'name phone rating ratingCount vehicle';
const OFFER_DRIVER_FIELDS = 'name rating ratingCount vehicle'; // no phone before a ride is accepted

// Driver: send (or update) an offer on a requested ride
export const createOffer = async (req, res) => {
  const driver = req.user;
  const price = Math.round(Number(req.body.price));
  if (!Number.isFinite(price) || price < 50 || price > 100000)
    return res.status(400).json({ message: 'Enter a price between Rs 50 and Rs 100,000' });
  if (!driver.isOnline) return res.status(400).json({ message: 'Go online to send offers' });

  const ride = await Ride.findById(req.params.id);
  if (!ride || ride.status !== 'requested' || (ride.expiresAt && ride.expiresAt < new Date()))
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
  emitToUser(ride.passenger, 'offer:new', { rideId: ride._id });
  res.status(201).json({ offer });
};

// Passenger: pending offers, best match first (price within the offer, then closest captain)
export const listOffers = async (req, res) => {
  const ride = await Ride.findOne({ _id: req.params.id, passenger: req.user._id });
  if (!ride) return res.status(404).json({ message: 'Ride not found' });

  const offers = await Offer.find({ ride: ride._id, status: 'pending' }).populate(
    'driver',
    `${OFFER_DRIVER_FIELDS} location`
  );
  const trips = await Ride.aggregate([
    { $match: { driver: { $in: offers.map((o) => o.driver._id) }, status: 'completed' } },
    { $group: { _id: '$driver', n: { $sum: 1 } } },
  ]);
  const tripsBy = Object.fromEntries(trips.map((t) => [String(t._id), t.n]));

  const out = offers.map((o) => {
    const d = o.driver;
    const c = d.location?.coordinates;
    const km = c ? distanceKm(c, ride.pickup.location.coordinates) : null;
    return {
      _id: o._id,
      price: o.price,
      driver: { _id: d._id, name: d.name, rating: d.rating, ratingCount: d.ratingCount, vehicle: d.vehicle },
      distanceKm: km,
      etaMin: km == null ? null : Math.max(1, Math.round((km / 25) * 60)),
      trips: tripsBy[String(d._id)] || 0,
      location: c ? { lat: c[1], lng: c[0] } : null,
    };
  });
  out.sort((a, b) => {
    const aOk = a.price <= ride.offeredFare ? 0 : 1;
    const bOk = b.price <= ride.offeredFare ? 0 : 1;
    return aOk - bOk || (a.etaMin ?? 99) - (b.etaMin ?? 99) || a.price - b.price;
  });
  res.json({ offers: out });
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
    { _id: req.params.id, passenger: req.user._id, status: 'requested', expiresAt: { $gt: new Date() } },
    {
      status: 'accepted',
      driver: offer.driver,
      finalFare: offer.price,
      startPin: String(crypto.randomInt(1000, 10000)),
      shareToken: crypto.randomBytes(12).toString('hex'),
    },
    { new: true }
  ).select('+startPin');
  if (!ride) return res.status(409).json({ message: 'This ride can no longer accept offers' });

  offer.status = 'accepted';
  await offer.save();
  const others = await Offer.find({ ride: ride._id, status: 'pending' });
  await Offer.updateMany({ ride: ride._id, status: 'pending' }, { status: 'rejected' });
  others.forEach((o) => emitToUser(o.driver, 'offer:rejected', { rideId: ride._id }));

  emitToDrivers('ride:removed', { rideId: ride._id });
  emitToUser(offer.driver, 'ride:accepted', { rideId: ride._id });
  res.json({ ride: await present(ride) });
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
