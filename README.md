# Voyago

A simple ride-sharing app (inDrive-style fare bidding) built with the MERN stack.

## Status
- [x] Phase 1: Setup and auth (register/login, JWT, role-based dashboards)
- [x] Phase 2: Ride requests (map, fare estimate, passenger offer, cancel)
- [x] Phase 3: Driver bidding (online toggle, nearby requests, offers, accept)
- [x] Phase 4: Live ride (driver status steps, live tracking, driver cancel)
- [x] Phase 5: History, ratings and driver earnings
- [ ] Phase 6: Polish

## Setup
Requires Node 18+ and a running MongoDB (local or Atlas).

```bash
# API
cd server
cp .env.example .env   # edit MONGO_URI / JWT_SECRET
npm install
npm run dev            # http://localhost:5000

# Client (new terminal)
cd client
npm install
npm run dev            # http://localhost:5173
```

## API (Phase 1)
| Method | Route | Description |
|---|---|---|
| POST | `/api/auth/register` | `name, phone, password, role, vehicle{type,number,model}` (driver) |
| POST | `/api/auth/login` | `phone, password` |
| GET | `/api/auth/me` | Current user (Bearer token) |

## API (Phase 2, passenger only, Bearer token)
| Method | Route | Description |
|---|---|---|
| POST | `/api/rides/estimate` | `pickup{lat,lng,address}, dropoff` → distance and suggested fare per vehicle |
| POST | `/api/rides` | `pickup, dropoff, vehicleType, offeredFare` → creates a ride request |
| GET | `/api/rides/active` | Current active ride (or `null`) |
| GET | `/api/rides/:id` | Ride details (passenger or driver of that ride) |
| PATCH | `/api/rides/:id/cancel` | Cancel before the trip starts |

## API (Phase 3)
Drivers (`/api/drivers`, driver role):
| Method | Route | Description |
|---|---|---|
| GET | `/me` | Online status |
| PATCH | `/status` | `{online, lat, lng}` go online/offline |
| GET | `/requests` | Open ride requests within 5 km for your vehicle type |
| GET | `/active-ride` | Your current accepted ride |

Bidding (`/api/rides/:id/offers`):
| Method | Route | Role | Description |
|---|---|---|---|
| POST | `/offers` | driver | `{price}`: accept the fare or counter (one offer per ride, re-sending updates it) |
| GET | `/offers` | passenger | Pending offers |
| POST | `/offers/:offerId/accept` | passenger | Assigns the driver |
| POST | `/offers/:offerId/reject` | passenger | Declines an offer |

Socket.IO events (authenticated with the JWT): `ride:new`, `ride:removed`, `offer:new`, `offer:rejected`, `ride:accepted`, `ride:cancelled`; drivers emit `driver:location`.

## API (Phase 4)
| Method | Route | Role | Description |
|---|---|---|---|
| PATCH | `/api/rides/:id/status` | driver | `{status}`: `arrived` → `in_progress` → `completed` (in that order) |
| PATCH | `/api/rides/:id/driver-cancel` | driver | Cancel before the trip starts |

New socket events: `ride:updated` (to the passenger on status changes) and `driver:location` (driver position forwarded to the passenger during a ride).

## API (Phase 5)
| Method | Route | Role | Description |
|---|---|---|---|
| GET | `/api/rides/history` | both | Completed and cancelled rides, with your own rating on each |
| POST | `/api/rides/:id/rate` | both | `{stars 1-5, comment}`: rate the other party once per completed ride |
| GET | `/api/drivers/earnings` | driver | Today, last 7 days and all-time cash totals |
