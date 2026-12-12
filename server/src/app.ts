import express, { Application } from 'express';
import cors from 'cors';
import healthRouter from './routes/health.router';
import authRouter from './routes/auth.router';
import userRouter from './routes/user.router';
import deliveryRouter from './routes/delivery.router';
import driverRouter from './routes/driver.router';
import vehicleRouter from './routes/vehicle.router';
import incidentRouter from './routes/incident.router';
import routeRouter from './routes/route.router';
import analyticsRouter from './routes/analytics.router';
import { notFoundHandler, errorHandler } from './middleware';
import { createSessionMiddleware } from './middleware/auth';

const app: Application = express();

if (process.env.NODE_ENV === 'production' || process.env.CROSS_SITE_COOKIES === 'true') {
  app.set('trust proxy', 1);
}

// 1. Global Pre-Routing Middleware
const allowedOrigins = process.env.CORS_ORIGIN
  ? process.env.CORS_ORIGIN.split(',').map((origin) => origin.trim()).filter(Boolean)
  : null;

app.use(
  cors({
    origin: allowedOrigins && allowedOrigins.length > 0 ? allowedOrigins : true,
    credentials: true,
  })
);
app.use(express.json());
app.use(createSessionMiddleware());

// 2. Primary API Routes
app.use('/api', healthRouter);
app.use('/api/auth', authRouter);
app.use('/api/users', userRouter);
app.use('/api/deliveries', deliveryRouter);
app.use('/api/drivers', driverRouter);
app.use('/api/vehicles', vehicleRouter);
app.use('/api/incidents', incidentRouter);
app.use('/api/routes', routeRouter);
app.use('/api/analytics', analyticsRouter);

// 3. 404 Catch-All Middleware for Unmatched Routes
app.use(notFoundHandler);

// 4. Centralized Error Handling Middleware (must be registered last!)
app.use(errorHandler);

export default app;
