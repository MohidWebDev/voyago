# Voyago 🚗

A simple ride-sharing app in the style of inDrive and Yango: the passenger offers a fare, nearby drivers accept it or counter, and the passenger picks the offer they like. Built with the MERN stack, with real-time updates over Socket.IO. Payment is cash only.

## Features
- Passenger and driver accounts (phone and password, JWT)
- Passenger: pick pickup and destination on the map or by search, choose a vehicle (bike, rickshaw or car), see a suggested fare, and set their own offer
- Driver: go online, see nearby requests for their vehicle type (within 5 km), accept the fare or send a counter-offer
- Passenger sees offers live (driver, rating, vehicle, price) and accepts one
- Live ride: Arrived → Start → Complete, live driver location on the passenger's map, cancel for both sides
- Ride history, 1–5 star ratings with comments, driver earnings (today, 7 days, all time)

## Tech
React (Vite), Tailwind, React Router, Leaflet and OpenStreetMap (no API key) · Node, Express, Socket.IO · MongoDB with Mongoose · JWT and bcrypt

## Setup
Requires Node 18+ and MongoDB (local, or a free MongoDB Atlas cluster).

```bash
npm run install:all          # installs root, server and client dependencies
cp server/.env.example server/.env   # then edit server/.env
npm run seed                 # optional: demo users, rides, offers and ratings (npm run seed:reset to redo it)
npm run dev                  # API on :5000, web app on http://localhost:5173
```

### Environment variables (`server/.env`)
| Variable | Required | Description |
|---|---|---|
| `MONGO_URI` | yes | MongoDB connection string, e.g. `mongodb://127.0.0.1:27017/voyago` or your Atlas URI |
| `JWT_SECRET` | yes | Long random string used to sign login tokens |
| `PORT` | no | API port (default `5000`) |
| `CLIENT_URL` | no | Web app origin allowed by CORS and sockets (default `http://localhost:5173`) |

The client needs no variables in development. If you host the API separately, set `VITE_API_URL` in `client/.env` (see `client/.env.example`).

Generate a secret with:
```bash
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
```

## Demo data (after `npm run seed`)
50 users (30 passengers, 20 captains, 10 of them online around Gulberg and DHA), 69 rides (56 completed, 10 cancelled, 3 open requests), 86 offers and 89 ratings. Run `npm run seed:reset` to wipe the demo data and add it again.

Password for all accounts: `password123`

| Role | Phone | Vehicle |
|---|---|---|
| Passenger | 03001111111 | |
| Passenger | 03001111112 | |
| Driver | 03002222222 | Car |
| Driver | 03003333333 | Bike |
| Driver | 03004444444 | Rickshaw |

## Trying a full ride
1. Open the app in two browser windows (one normal, one incognito). Log in as a passenger in one and a driver in the other.
2. **Driver:** click **Go online** and allow location access. In Chrome DevTools → Sensors you can set a fake location (for example Lahore: 31.5204, 74.3587).
3. **Passenger:** set a pickup within 5 km of the driver and a destination, choose the driver's vehicle type, adjust the fare and click **Find a driver**.
4. **Driver:** the request appears. Accept the fare or send a counter.
5. **Passenger:** accept an offer. Then the driver uses *I've arrived* → *Start ride* → *Complete ride*.
6. Both sides can rate each other and see the ride in **History**.

Browsers only share location on `localhost` or HTTPS.

## Production
```bash
npm run build     # builds the client
npm start         # serves API and built client from one server (NODE_ENV=production)
```

## API
All routes except register/login need `Authorization: Bearer <token>`.

| Method | Route | Role | Description |
|---|---|---|---|
| POST | `/api/auth/register` | | `name, phone, password, role, vehicle{type,number,model}` (driver) |
| POST | `/api/auth/login` | | `phone, password` |
| GET | `/api/auth/me` | any | Current user |
| GET | `/api/stats` | public | Completed rides and average captain rating |
| POST | `/api/rides/estimate` | passenger | Distance, duration and suggested fare per vehicle |
| POST | `/api/rides/nearby` | passenger | `{lat, lng}`: free captains within 5 km, ETA per vehicle, closest captain |
| PUT / DELETE | `/api/places/:key` | passenger | Save or remove a Home / Office / University shortcut (`home`, `office`, `uni`) |
| POST | `/api/rides` | passenger | Request a ride |
| GET | `/api/rides/active` | passenger | Current active ride |
| GET | `/api/rides/history` | any | Past rides (latest 200) with your rating on each, plus totals (trips, km, amount, average rating given) |
| GET | `/api/rides/:id` | any | Ride details |
| PATCH | `/api/rides/:id/fare` | passenger | `{offeredFare}`: raise the offer on an open request (restarts the 5-minute window) |
| PATCH | `/api/rides/:id/cancel` | passenger | Cancel before the trip starts |
| POST | `/api/rides/:id/offers` | driver | `{price}`: accept or counter |
| GET | `/api/rides/:id/offers` | passenger | Pending offers |
| POST | `/api/rides/:id/offers/:offerId/accept` | passenger | Assign the driver |
| POST | `/api/rides/:id/offers/:offerId/reject` | passenger | Decline an offer |
| PATCH | `/api/rides/:id/status` | driver | `{status}`: `arrived`, `in_progress`, `completed` |
| PATCH | `/api/rides/:id/driver-cancel` | driver | Cancel before the trip starts |
| POST | `/api/rides/:id/rate` | any | `{stars, comment, tags, tip}`: tags and the cash tip are used by passengers rating a captain |
| POST | `/api/rides/:id/paid` | passenger | Confirm the cash was handed to the captain |
| POST | `/api/rides/:id/collected` | driver | Confirm the cash was received |
| GET / PATCH / DELETE | `/api/profile` | any | Profile with ride count; update name, mobile number (needs current password), saved places and emergency guardian; close the account (needs password) |
| GET | `/api/drivers/me` | driver | Online status |
| PATCH | `/api/drivers/status` | driver | `{online, lat, lng}` |
| GET | `/api/drivers/requests` | driver | Nearby open requests |
| GET | `/api/drivers/active-ride` | driver | Current ride |
| GET | `/api/drivers/earnings` | driver | Earnings summary |

Socket.IO events (authenticated with the JWT): `ride:new`, `ride:removed`, `offer:new`, `offer:rejected`, `ride:accepted`, `ride:updated`, `ride:cancelled`, `driver:location`; drivers emit `driver:location`.

## Notes and limitations
- A ride request stays open for 5 minutes (raising the offer restarts the clock); after that it is cancelled automatically.
- Fares are suggestions based on straight-line distance × 1.3; there is no turn-by-turn routing.
- Phone numbers are not verified by OTP, and there are no push notifications or admin panel.
- Place search uses the public OpenStreetMap Nominatim service, which has usage limits. It's fine for demos, not for heavy traffic.
