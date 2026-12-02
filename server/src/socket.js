import { Server } from 'socket.io';
import jwt from 'jsonwebtoken';
import User from './models/User.js';
import Ride from './models/Ride.js';

let io;

export function initSocket(httpServer, origin) {
  io = new Server(httpServer, { cors: { origin } });

  io.use(async (socket, next) => {
    try {
      const { id } = jwt.verify(socket.handshake.auth?.token, process.env.JWT_SECRET);
      const user = await User.findById(id);
      if (!user || user.deletedAt) throw new Error('no user');
      socket.user = user;
      next();
    } catch {
      next(new Error('Authentication failed'));
    }
  });

  io.on('connection', (socket) => {
    const { _id, role } = socket.user;
    socket.join(`user:${_id}`);
    if (role === 'driver') {
      socket.join('drivers');
      // Drivers stream their position; we keep the latest in the DB
      socket.on('driver:location', async ({ lat, lng } = {}) => {
        if (!Number.isFinite(lat) || !Number.isFinite(lng)) return;
        await User.updateOne(
          { _id },
          { location: { type: 'Point', coordinates: [lng, lat] }, locationAt: new Date() }
        ).catch(() => {});
        // Forward live position to the passenger of the driver's current ride
        const ride = await Ride.findOne({
          driver: _id,
          status: { $in: ['accepted', 'arrived', 'in_progress'] },
        }).select('passenger').catch(() => null);
        if (ride) emitToUser(ride.passenger, 'driver:location', { rideId: ride._id, lat, lng });
      });
    }
  });
}

export const emitToUser = (userId, event, data = {}) =>
  io?.to(`user:${userId}`).emit(event, data);
export const emitToDrivers = (event, data = {}) => io?.to('drivers').emit(event, data);
