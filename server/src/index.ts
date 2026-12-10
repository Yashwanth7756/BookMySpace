import express from 'express';
import cors from 'cors';
import { env } from './config/env';
import { connectDB } from './config/db';

import authRoutes from './routes/auth.routes';
import venueRoutes from './routes/venue.routes';
import bookingRoutes from './routes/booking.routes';
import approvalRoutes from './routes/approval.routes';
import notificationRoutes from './routes/notification.routes';
import adminRoutes from './routes/admin.routes';

const app = express();

// Middleware
app.use(cors({ origin: env.CLIENT_ORIGIN, credentials: true }));
app.use(express.json());

// Health check
app.get('/health', (_req, res) => res.json({ status: 'ok', time: new Date().toISOString() }));
app.get('/api/health', (_req, res) => res.json({ status: 'ok', time: new Date().toISOString() }));

// Routes
app.use('/api/auth', authRoutes);
app.use('/api/venues', venueRoutes);
app.use('/api/bookings', bookingRoutes);
app.use('/api/approvals', approvalRoutes);
app.use('/api/notifications', notificationRoutes);
app.use('/api/admin', adminRoutes);

// 404 fallback
app.use((_req, res) => res.status(404).json({ message: 'Route not found' }));

// Start
async function start() {
  await connectDB();
  app.listen(Number(env.PORT), () => {
    console.log(`🚀 Server running on http://localhost:${env.PORT}`);
  });
}

if (env.NODE_ENV !== 'test') {
  start();
}

export { app }; // exported for tests
