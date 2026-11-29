# Voyago

A simple ride-sharing app (inDrive-style fare bidding) built with the MERN stack.

## Status
- [x] Phase 1: Setup and auth (register/login, JWT, role-based dashboards)
- [ ] Phase 2: Ride requests
- [ ] Phase 3: Driver bidding
- [ ] Phase 4: Live ride tracking
- [ ] Phase 5: History and ratings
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
