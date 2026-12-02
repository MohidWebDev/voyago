// Builds the demo dataset in memory (no database needed): users, rides, shared trips and ratings.
// The generator is deterministic, so everyone who seeds gets the same data.
import mongoose from 'mongoose';
import { distanceKm, suggestFare } from './utils/fare.js';
import { splitFare, seatsFor } from './utils/sharing.js';

const { ObjectId } = mongoose.Types;

// small seeded random generator
let seedState = 20260101;
const rnd = () => {
  seedState = (seedState * 1664525 + 1013904223) % 4294967296;
  return seedState / 4294967296;
};
const pick = (arr) => arr[Math.floor(rnd() * arr.length)];
const between = (a, b) => a + Math.floor(rnd() * (b - a + 1));

export const PASSWORD = 'password123';

// [address, lng, lat], real Lahore neighbourhoods
const PLACES = [
  ['Gulberg III, Main Boulevard, Lahore', 74.3436, 31.5204],
  ['Liberty Market, Gulberg, Lahore', 74.3489, 31.5106],
  ['MM Alam Road, Gulberg III, Lahore', 74.3512, 31.5131],
  ['DHA Phase 5, Sector C, Lahore', 74.4072, 31.4721],
  ['DHA Phase 6, Sufi Park, Lahore', 74.4301, 31.4752],
  ['Model Town, Block C, Lahore', 74.3267, 31.4832],
  ['Johar Town, Phase 1, Lahore', 74.2736, 31.4697],
  ['Packages Mall, Walton Road, Lahore', 74.3578, 31.4745],
  ['Emporium Mall, Johar Town, Lahore', 74.2616, 31.4686],
  ['LUMS, DHA Phase 5, Lahore', 74.4086, 31.4703],
  ['Fortress Stadium, Lahore Cantt', 74.3589, 31.5311],
  ['Allama Iqbal Town, Karim Block, Lahore', 74.2934, 31.5189],
  ['Shadman Market, Lahore', 74.3325, 31.5398],
  ['Mall Road, near Regal Chowk, Lahore', 74.3267, 31.5617],
  ['Lahore Fort, Walled City, Lahore', 74.3142, 31.5889],
  ['Wapda Town, Lahore', 74.2645, 31.4426],
  ['Bahria Town, Sector C, Lahore', 74.1844, 31.3636],
  ['Township, Sector A2, Lahore', 74.3047, 31.4552],
  ['Garden Town, Lahore', 74.3237, 31.5025],
  ['Lahore Airport, Allama Iqbal Terminal', 74.4036, 31.5216],
];

const PASSENGER_NAMES = [
  'Fatima Zahra', 'Ayesha Khan', 'Zainab Raza', 'Maryam Siddiqui', 'Hira Noor', 'Sana Mirza', 'Amna Tariq', 'Rabia Anwar',
  'Hafsa Malik', 'Iqra Butt', 'Mahnoor Ali', 'Sidra Hussain', 'Noor Fatima', 'Laiba Shah', 'Eman Qureshi', 'Dua Iqbal',
  'Areeba Javed', 'Komal Aslam', 'Saima Rauf', 'Bushra Kamran', 'Anam Farooq', 'Mehwish Haider', 'Tooba Saeed', 'Uzma Nadeem',
  'Alishba Rehman', 'Kiran Zafar', 'Minahil Chaudhry', 'Rimsha Arif', 'Javeria Latif', 'Sehrish Bashir',
];
const DRIVER_NAMES = [
  'Usman Car Driver', 'Hamza Bike Rider', 'Kamran Rickshaw', 'Sadia Malik', 'Amina Javed', 'Zainab Bibi', 'Rabia Noor', 'Samina Akhtar',
  'Nazia Parveen', 'Farah Naz', 'Shazia Kausar', 'Tahira Yasmin', 'Robina Aslam', 'Naila Sadiq', 'Shamim Akhtar', 'Humaira Bashir',
  'Asma Gul', 'Rukhsana Bibi', 'Parveen Akhtar', 'Sumera Khalid',
];
const MODELS = {
  car: ['Suzuki Cultus', 'Suzuki Alto', 'Suzuki Wagon R', 'Toyota Vitz', 'KIA Picanto'],
  comfort: ['Toyota Corolla', 'Honda City', 'Honda Civic', 'Toyota Yaris'],
  rickshaw: ['Qingqi Rickshaw', 'Auto Rickshaw (CNG)', 'Siwa Rickshaw'],
  bike: ['Honda CD70', 'Honda CG125', 'Yamaha YBR', 'Pink Scooty'],
};
const PLATE = { car: 'LEA', comfort: 'LEC', rickshaw: 'LRC', bike: 'LEB' };

const COMMENTS_TO_DRIVER = [
  'Very polite and the car was spotless.', 'Felt completely safe, thank you!', 'On time and a smooth ride.', 'Great driving, would book again.',
  'Knew the roads well.', 'Friendly and respectful.', 'Quick pickup, good conversation.', 'Clean vehicle and careful driving.',
];
const COMMENTS_TO_PASSENGER = ['Lovely passenger.', 'Ready on time, clear directions.', 'Polite and respectful.', 'Paid promptly, thank you!', 'Pleasant ride.'];

const daysAgo = (d, hour, minute = 0) => {
  const t = new Date();
  t.setDate(t.getDate() - d);
  t.setHours(hour, minute, 0, 0);
  return t;
};

export function buildData(hashedPassword) {
  seedState = 20260101; // same data on every run
  const users = [];
  const phoneFor = (prefix, i) => `${prefix}${String(i).padStart(7, '0')}`;

  // ---------- passengers (30) ----------
  const passengers = PASSENGER_NAMES.map((name, i) => {
    const phone = i === 0 ? '03001111111' : i === 1 ? '03001111112' : phoneFor('0310', 1000 + i);
    const home = PLACES[(i * 3) % PLACES.length];
    const office = PLACES[(i * 5 + 2) % PLACES.length];
    const u = {
      _id: new ObjectId(), name, phone, password: hashedPassword, role: 'passenger', femaleConfirmed: true,
      rating: 0, ratingCount: 0, isOnline: false,
      createdAt: daysAgo(between(40, 120), 10),
    };
    if (i % 2 === 0) u.savedPlaces = { home: { label: 'Home', address: home[0], lng: home[1], lat: home[2] }, office: { label: 'Office', address: office[0], lng: office[1], lat: office[2] } };
    if (i % 3 === 0) u.emergencyContact = { name: `${name.split(' ')[0]}'s sister`, relation: 'Sister', phone: phoneFor('0321', 2000 + i), autoShare: true };
    users.push(u);
    return u;
  });

  // ---------- drivers (20) ----------
  const types = ['car', 'comfort', 'car', 'rickshaw', 'bike', 'comfort'];
  const drivers = DRIVER_NAMES.map((name, i) => {
    const phone = i === 0 ? '03002222222' : i === 1 ? '03003333333' : i === 2 ? '03004444444' : phoneFor('0301', 3000 + i);
    const type = i === 0 ? 'car' : i === 1 ? 'bike' : i === 2 ? 'rickshaw' : types[i % types.length];
    const online = i < 10; // first ten captains are online around Gulberg / DHA
    const spot = PLACES[i % 6];
    const u = {
      _id: new ObjectId(), name, phone, password: hashedPassword, role: 'driver', femaleConfirmed: true,
      rating: 0, ratingCount: 0, isOnline: online,
      vehicle: { type, number: `${PLATE[type]}-${between(10, 99)}-${between(1000, 9999)}`, model: pick(MODELS[type]) },
      createdAt: daysAgo(between(60, 180), 9),
    };
    if (online) {
      u.location = { type: 'Point', coordinates: [spot[1] + (rnd() - 0.5) * 0.01, spot[2] + (rnd() - 0.5) * 0.01] };
      u.locationAt = new Date(); // fresh, so these captains can be matched to riders
    }
    users.push(u);
    return u;
  });

  // ---------- rides, offers, ratings ----------
  const rides = [];
  const ratings = [];
  const ratingSums = new Map(); // userId -> [sum, count]
  const addRating = (to, stars) => {
    const k = String(to);
    const cur = ratingSums.get(k) || [0, 0];
    ratingSums.set(k, [cur[0] + stars, cur[1] + 1]);
  };
  const starsDraw = () => pick([5, 5, 5, 5, 4, 4, 3]);

  const makeRide = (status, i) => {
    const passenger = pick(passengers.slice(0, 24)); // last 6 passengers keep a clean slate for open requests
    const type = pick(['car', 'car', 'comfort', 'comfort', 'rickshaw', 'bike']);
    const driver = pick(drivers.filter((d) => d.vehicle.type === type));
    let from = pick(PLACES);
    let to = pick(PLACES);
    while (to === from) to = pick(PLACES);
    const km = distanceKm([from[1], from[2]], [to[1], to[2]]);
    const suggested = suggestFare(type, km);
    const offered = suggested; // fixed fare by distance and vehicle type
    const agreed = offered;
    const day = between(0, 29);
    const created = daysAgo(day, between(7, 21), between(0, 59));
    const _id = new ObjectId();
    const ride = {
      _id, passenger: passenger._id, vehicleType: type, distanceKm: km, suggestedFare: suggested, offeredFare: offered,
      pickup: { address: from[0], location: { type: 'Point', coordinates: [from[1], from[2]] } },
      dropoff: { address: to[0], location: { type: 'Point', coordinates: [to[1], to[2]] } },
      status, createdAt: created, updatedAt: created,
    };
    if (status === 'completed') {
      const minutes = Math.max(8, Math.round((km / 28) * 60));
      const started = new Date(created.getTime() + 6 * 60000);
      const completed = new Date(started.getTime() + minutes * 60000);
      Object.assign(ride, {
        driver: driver._id, finalFare: agreed, startedAt: started, completedAt: completed, updatedAt: completed,
        paidAt: completed, collectedAt: completed,
      });
      if (rnd() < 0.3) ride.tip = pick([30, 50, 100]);
      // ratings both ways (most rides)
      if (rnd() < 0.85) {
        const stars = starsDraw();
        ratings.push({ _id: new ObjectId(), ride: _id, from: passenger._id, to: driver._id, stars, comment: stars >= 4 ? pick(COMMENTS_TO_DRIVER) : '', tags: stars >= 4 ? [pick(['punctual', 'respectful', 'clean', 'navigation'])] : [], createdAt: completed, updatedAt: completed });
        addRating(driver._id, stars);
      }
      if (rnd() < 0.7) {
        const stars = starsDraw();
        ratings.push({ _id: new ObjectId(), ride: _id, from: driver._id, to: passenger._id, stars, comment: stars >= 4 ? pick(COMMENTS_TO_PASSENGER) : '', tags: stars >= 4 ? [pick(['punctual', 'respectful', 'location', 'payment'])] : [], createdAt: completed, updatedAt: completed });
        addRating(passenger._id, stars);
      }
    } else if (status === 'cancelled') {
      const by = pick(['passenger', 'passenger', 'driver', 'system']);
      ride.cancelledBy = by;
      if (by !== 'system') ride.driver = driver._id;
      ride.updatedAt = new Date(created.getTime() + 2 * 60000);
      if (by === 'system') ride.expiresAt = new Date(created.getTime() + 5 * 60000);
    }
    return ride;
  };

  for (let i = 0; i < 56; i++) rides.push(makeRide('completed', i));
  for (let i = 0; i < 10; i++) rides.push(makeRide('cancelled', i));

  // Open requests (valid for 90 minutes after seeding) so Captain Home has something to show
  for (let i = 0; i < 3; i++) {
    const passenger = passengers[24 + i];
    const type = ['car', 'comfort', 'bike'][i];
    const from = PLACES[i * 2];
    const to = PLACES[i * 2 + 7];
    const km = distanceKm([from[1], from[2]], [to[1], to[2]]);
    const suggested = suggestFare(type, km);
    const now = new Date();
    rides.push({
      _id: new ObjectId(), passenger: passenger._id, vehicleType: type, distanceKm: km, suggestedFare: suggested, offeredFare: suggested,
      pickup: { address: from[0], location: { type: 'Point', coordinates: [from[1], from[2]] } },
      dropoff: { address: to[0], location: { type: 'Point', coordinates: [to[1], to[2]] } },
      status: 'requested', expiresAt: new Date(now.getTime() + 90 * 60000), createdAt: now, updatedAt: now,
    });
  }

  // Shared trips (finished): one captain, 2-4 women going the same way, fare split equally.
  // Pickups and drop-offs sit within about 400 m of the first rider's, well inside the 1 km rule.
  const trips = [];
  const jitter = (place) => [place[1] + (rnd() - 0.5) * 0.007, place[2] + (rnd() - 0.5) * 0.007];
  const sharedDrivers = drivers.filter((d) => d.vehicle.type === 'car' || d.vehicle.type === 'comfort');
  const RIDERS = [2, 3, 2, 4, 3, 2, 3, 2];
  RIDERS.forEach((count, t) => {
    const driver = sharedDrivers[t % sharedDrivers.length];
    const type = driver.vehicle.type;
    const from = PLACES[(t * 2) % PLACES.length];
    const to = PLACES[(t * 2 + 9) % PLACES.length];
    const day = 1 + t * 3;
    const tripId = new ObjectId();
    const riders = [];
    for (let j = 0; j < Math.min(count, seatsFor(type)); j++) {
      const passenger = passengers[(t * 3 + j) % 24];
      const pu = j === 0 ? [from[1], from[2]] : jitter(from);
      const dr = j === 0 ? [to[1], to[2]] : jitter(to);
      const km = distanceKm(pu, dr);
      const solo = suggestFare(type, km);
      riders.push({ passenger, pu, dr, km, solo });
    }
    const baseFare = riders[0].solo; // the first rider's fare is what gets split
    const shares = splitFare(baseFare, riders.length);
    const created = daysAgo(day, between(8, 20), between(0, 40));
    const anchorId = new ObjectId();
    const lastStart = new Date(created.getTime() + (6 + (riders.length - 1) * 3) * 60000);
    const minutes = Math.max(10, Math.round((riders[0].km / 28) * 60));
    const completed = new Date(lastStart.getTime() + minutes * 60000);
    trips.push({
      _id: tripId, driver: driver._id, vehicleType: type, anchorRide: anchorId, baseFare, capacity: seatsFor(type), shareable: true,
      anchorPickup: { address: from[0], location: { type: 'Point', coordinates: riders[0].pu } },
      anchorDropoff: { address: to[0], location: { type: 'Point', coordinates: riders[0].dr } },
      seatsTaken: 0, startedCount: riders.length, status: 'completed', createdAt: created, updatedAt: completed,
    });
    riders.forEach((r, j) => {
      const _id = j === 0 ? anchorId : new ObjectId();
      const started = new Date(created.getTime() + (6 + j * 3) * 60000);
      rides.push({
        _id, passenger: r.passenger._id, driver: driver._id, trip: tripId, vehicleType: type, distanceKm: r.km,
        suggestedFare: r.solo, offeredFare: r.solo, finalFare: shares[j], shareable: true, shareIndex: j, shareCount: riders.length,
        pickup: { address: j === 0 ? from[0] : `Near ${from[0]}`, location: { type: 'Point', coordinates: r.pu } },
        dropoff: { address: j === 0 ? to[0] : `Near ${to[0]}`, location: { type: 'Point', coordinates: r.dr } },
        status: 'completed', startedAt: started, completedAt: completed, paidAt: completed, collectedAt: completed,
        createdAt: new Date(created.getTime() + j * 2 * 60000), updatedAt: completed,
      });
      if (rnd() < 0.85) {
        const stars = starsDraw();
        ratings.push({ _id: new ObjectId(), ride: _id, from: r.passenger._id, to: driver._id, stars, comment: stars >= 4 ? pick(COMMENTS_TO_DRIVER) : '', tags: stars >= 4 ? [pick(['punctual', 'respectful', 'clean', 'navigation'])] : [], createdAt: completed, updatedAt: completed });
        addRating(driver._id, stars);
      }
    });
  });

  // Apply the running rating averages
  for (const u of users) {
    const [sum, count] = ratingSums.get(String(u._id)) || [0, 0];
    if (count) { u.rating = Math.round((sum / count) * 100) / 100; u.ratingCount = count; }
  }

  return { users, rides, ratings, trips };
}
