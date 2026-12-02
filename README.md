# Voyago 🚗

A ride-sharing app for women in Pakistan, built with the MERN stack, with real-time updates over Socket.IO. Fares are fixed by distance and vehicle type (no bidding), and payment is cash only.

## Features
- Passenger and driver accounts (phone and password, JWT)
- Passenger: pick pickup and destination on the map or by search, choose a category (Economy, Comfort, Rickshaw or Bike/Scooty), see the fixed fare, and request the ride
- Rider: go online, see nearby requests for her vehicle category (within 5 km), and accept a ride at its fixed fare
- The first rider to accept is assigned to the passenger automatically
- Live ride: Arrived → Start → Complete, live driver location on the passenger's map, cancel for both sides
- Ride history, 1–5 star ratings with comments, driver earnings (today, 7 days, all time)

## Tech
React (Vite), Tailwind, React Router, Leaflet and OpenStreetMap (no API key) · Node, Express, Socket.IO · MongoDB with Mongoose · JWT and bcrypt

## Setup
Requires Node 18+ and MongoDB (local, or a free MongoDB Atlas cluster).

```bash
npm run install:all          # installs root, server and client dependencies
cp server/.env.example server/.env   # then edit server/.env
npm run seed                 # optional: demo users, rides and ratings (npm run seed:reset to redo it)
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
50 users (30 passengers, 20 riders, 10 of them online around Gulberg and DHA), 90 rides (77 completed, 10 cancelled, 3 open requests), 8 finished shared trips (2 to 4 passengers each, 21 rides, fares split equally) and 65 ratings (passengers rating their riders). Run `npm run seed:reset` to wipe the demo data and add it again, or `npm run seed:clear` to remove it and add nothing.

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
3. **Passenger:** set a pickup within 5 km of the rider and a destination, choose the rider's category (Economy, Comfort, Rickshaw or Bike/Scooty) and click **Find a Rider**.
4. **Rider:** the request appears with its fixed fare. Click **Accept Ride**; the passenger is assigned immediately.
5. **Rider:** use *I've arrived* → *Start ride* (needs the passenger's PIN) → *Complete ride*.
6. The passenger can rate the rider, and both see the ride in **History**.

Browsers only share location on `localhost` or HTTPS.

## Deploying (Vercel + Render + Atlas)
The web app is static, so it goes on Vercel. The API keeps live Socket.IO connections open (live tracking), which Vercel's serverless functions cannot do, so the API goes on a host that runs a normal server, such as Render.
1. **MongoDB Atlas:** Network Access must allow the API host (add `0.0.0.0/0`), and the database user needs read/write access.
2. **API on Render** (New + > Web Service, root directory `server`, build `npm install`, start `npm start`; or use `render.yaml`). Environment variables: `MONGO_URI`, `JWT_SECRET`, and `CLIENT_URL` = your Vercel address (several can be listed, comma separated; no trailing slash).
3. **Web app on Vercel** (New Project, root directory `client`, framework Vite). Environment variable: `VITE_API_URL` = your Render address (for example `https://voyago-api.onrender.com`, no trailing slash). `client/vercel.json` makes page links like `/profile` work after a refresh.
4. After changing `VITE_API_URL` or `CLIENT_URL`, redeploy that service. Open `<api address>/api/health` to check the API is up.
Render's free plan puts the API to sleep when idle, so the first request after a break can take about a minute; use a paid instance for a live demo.

## Production (one server)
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
| GET | `/api/stats` | public | Completed rides and average rider rating |
| POST | `/api/rides/estimate` | passenger | Distance, duration and the fixed fare for each category (`car` = Economy, `comfort`, `rickshaw`, `bike`) |
| POST | `/api/rides/nearby` | passenger | `{lat, lng}`: free riders within 5 km, ETA per vehicle, closest rider |
| PUT / DELETE | `/api/places/:key` | passenger | Save or remove a Home / Office / University shortcut (`home`, `office`, `uni`) |
| POST | `/api/rides` | passenger | `{pickup, dropoff, vehicleType, allowSharing}`: request a ride. The server sets the fare; any fare sent is ignored. `allowSharing` defaults to true (never for bikes) |
| POST | `/api/rides/:id/accept` | driver | Accept an open request at its fixed fare; the passenger is assigned immediately. A rider already on a shareable trip adds the passenger to that trip instead (if she fits) |
| GET | `/api/rides/active` | passenger | Current active ride |
| GET | `/api/rides/history` | any | Past rides (latest 200) with your rating on each, plus totals (trips, km, amount, average rating given) |
| GET | `/api/rides/:id` | any | Ride details |
| PATCH | `/api/rides/:id/cancel` | passenger | Cancel before the trip starts |
| PATCH | `/api/rides/:id/status` | driver | `{status}`: `arrived`, `in_progress`, `completed` |
| PATCH | `/api/rides/:id/driver-cancel` | driver | Cancel before the trip starts |
| POST | `/api/rides/:id/rate` | passenger | `{stars, comment, tags}`: rate the rider on a completed ride (riders do not rate passengers) |
| GET / PATCH / DELETE | `/api/profile` | any | Profile with ride count; update name, mobile number (needs current password), saved places; close the account (needs password) |
| GET | `/api/drivers/me` | driver | Online status |
| PATCH | `/api/drivers/status` | driver | `{online, lat, lng}` |
| GET | `/api/drivers/requests` | driver | Nearby open requests |
| GET | `/api/drivers/active-ride` | driver | Current ride (first passenger) |
| GET | `/api/drivers/trip` | driver | Current trip with every passenger on it (stays until every passenger is dropped off and the rider taps Finish Trip) |
| POST | `/api/drivers/trip/:id/finish` | driver | Finish the trip so it leaves the rider's screen |
| GET | `/api/drivers/earnings` | driver | Earnings summary |

Socket.IO events (authenticated with the JWT): `ride:new`, `ride:removed`, `ride:updated`, `ride:cancelled`, `driver:location`; drivers emit `driver:location`.

## Shared rides
Passengers heading to the same place can share one rider and split the fare.
- **Trip:** the first passenger's accepted ride creates a trip. Her fare is the trip's base fare, and her pickup and drop-off are its anchors.
- **Opting in:** when booking, a passenger can switch "Share this ride and split the fare" on or off (on by default, never available for bikes). Only passengers who opted in can join a trip.
- **Who can join:** a passenger whose pickup is within 3 km of the first pickup and whose drop-off is within 3 km of the first drop-off, if a seat is free (car and Comfort 4, rickshaw 3) and the rider is within 3 km of her pickup.
- **How a rider adds her:** a rider already on a trip sees only the passengers who fit it, in a "Passengers who can share this trip" panel, each with her estimated share. **Add to My Trip** reserves a seat (atomically, so the last seat can never be taken twice) and attaches the passenger to the same trip.
- **Fare split:** when the rider starts a joiner's ride, the base fare is divided equally between everyone started so far. Shares always add up to the exact base fare, with the earliest passengers paying the spare rupee (Rs. 550 between 3 passengers is 184 + 183 + 183). Until then a joiner sees an estimate.
- The rules live in `server/src/utils/sharing.js` and are covered by `npm test` in `server/` (no database needed).
- **Rider's trip screen:** with two or more passengers the rider sees every passenger's card with the controls for her stage (I have arrived, PIN and Start Ride, Drop Off, then Finish Trip), her next stop on the map, and the trip fare. One passenger keeps the original ride screen. A trip stays on screen after the last drop-off until the cash is confirmed or she taps Finish Trip.
- **Live fare split:** when the rider starts a joiner's ride (after her PIN), every passenger on board is recalculated and notified at once: the earlier passenger's fare drops from Rs. 550 to Rs. 275 and a banner tells her why. Passengers still waiting see an estimate marked "final once your ride starts". Passengers already dropped off have paid and are never changed. Passengers see who they are sharing with (first names), and the completed-ride breakdown, receipt and history show the trip fare and their share.
- **When people leave:**
  - A passenger who cancels (or is cancelled by the rider) frees her seat, and passengers still waiting get a fresh estimate. Passengers already on board keep the fare they were told, and a passenger dropped off has paid and is never changed.
  - If the first passenger cancels before anyone has started, the trip is rebuilt on the earliest passenger still waiting: her fare becomes the base fare and her route the new anchors, so she is never charged the cancelled passenger's fare. Once any passenger has started, the fare and route are locked.
  - When nobody is left the trip closes; if everyone cancelled it is cancelled.
- **Stale locations:** a rider's position is only used to match passengers if it was updated in the last 2 minutes.
- **Demo data:** `npm run seed` adds 8 finished shared trips so History shows split fares (the 2 to 4 passengers' shares always add up to the base fare). `npm test` checks that this data follows the same 3 km, seat and equal-split rules.

### Walk-through: 2 passengers + 1 rider
Use three browser windows (one normal, two incognito or separate profiles, since the login is stored per browser) and the demo accounts above (password `password123`). The rider must be a **car** (03002222222); bikes never share.
1. **Rider:** log in as 03002222222, click **Go online**, allow location. Use DevTools → Sensors to set a location near where the passengers will book (the rider must be within 3 km of the second pickup, and her position must be under 2 minutes old, so keep the page open).
2. **Passenger 1** (03001111111): choose pickup and drop-off on the map, pick **Economy**, leave "Share this ride" on, **Find a Rider**.
3. **Rider:** the request appears. **Accept Ride**. Passenger 1 sees her fare (for example Rs. 550) and the rider.
4. **Passenger 2** (03001111112): book **Economy** with pickup within 3 km of passenger 1's pickup and drop-off within 3 km of her drop-off.
5. **Rider:** the trip screen shows a "Passengers who can share this trip" card with passenger 2's estimated share. **Add to My Trip**.
6. **Rider:** *I've arrived* for passenger 1, enter her PIN, **Start Ride**. Passenger 1 pays the full fare for now.
7. **Rider:** *I've arrived* for passenger 2, enter her PIN, **Start Ride**. Both passengers' screens update at once to the equal share (Rs. 550 becomes Rs. 275 each) and passenger 1 sees a banner explaining why.
8. **Rider:** **Drop Off** each passenger, then **Finish Trip**. Both passengers can rate the rider, and see the trip fare and their share in their ride history.
9. To see the edge cases, try cancelling passenger 2 before step 7 (passenger 1 keeps her full fare) or cancelling passenger 1 before anyone has started (passenger 2 becomes the base of the trip).

## Notes and limitations
- A ride request stays open for 5 minutes; after that it is cancelled automatically.
- Fares are suggestions based on straight-line distance × 1.3; there is no turn-by-turn routing.
- There are no push notifications or admin panel.
- Place search uses the public OpenStreetMap Nominatim service, which has usage limits. It's fine for demos, not for heavy traffic.
