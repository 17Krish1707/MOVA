import express, { Application } from 'express';
import cors from 'cors';
import helmet from 'helmet';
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
import { apiRateLimiter, demoRateLimiter, loginRateLimiter, writeRateLimiter } from './middleware/rateLimit';
import { AppError } from './utils/appError';

const DEFAULT_DEV_ORIGINS = [
  'http://localhost:5173',
  'http://127.0.0.1:5173',
  'http://localhost:4173',
];

const resolveAllowedOrigins = (): string[] => {
  const isProduction = process.env.NODE_ENV === 'production';
  const raw = process.env.CORS_ORIGIN?.trim();

  if (!raw) {
    if (isProduction) {
      console.error('[MOVA Server] ❌ FATAL: CORS_ORIGIN is required in production.');
      process.exit(1);
    }
    return DEFAULT_DEV_ORIGINS;
  }

  const parsedOrigins: string[] = [];
  for (const entry of raw.split(',')) {
    const trimmed = entry.trim();
    if (!trimmed) continue;

    if (trimmed === '*') {
      console.error('[MOVA Server] ❌ FATAL: Wildcard CORS_ORIGIN (*) is not allowed with credentials.');
      process.exit(1);
    }

    try {
      const url = new URL(trimmed);
      if (!['http:', 'https:'].includes(url.protocol) || url.origin !== trimmed) {
        throw new Error('Invalid origin format');
      }
      parsedOrigins.push(url.origin);
    } catch {
      console.error(`[MOVA Server] ❌ FATAL: Invalid CORS_ORIGIN entry: '${trimmed}'.`);
      process.exit(1);
    }
  }

  if (parsedOrigins.length === 0) {
    console.error('[MOVA Server] ❌ FATAL: CORS_ORIGIN must contain at least one valid origin.');
    process.exit(1);
  }

  return parsedOrigins;
};

const configureTrustProxy = (app: Application): void => {
  const rawTrustProxy = process.env.TRUST_PROXY?.trim();
  if (rawTrustProxy !== undefined && rawTrustProxy !== '') {
    if (rawTrustProxy === 'false') {
      app.set('trust proxy', false);
      return;
    }
    if (rawTrustProxy === 'true') {
      app.set('trust proxy', true);
      return;
    }
    const hops = Number.parseInt(rawTrustProxy, 10);
    if (Number.isFinite(hops) && hops >= 0) {
      app.set('trust proxy', hops);
      return;
    }
  }

  if (process.env.NODE_ENV === 'production' || process.env.CROSS_SITE_COOKIES === 'true') {
    app.set('trust proxy', 1);
  }
};

const app: Application = express();

configureTrustProxy(app);
app.disable('x-powered-by');

// 1. Security Headers (before routes)
app.use(helmet());

// 2. Strict CORS Policy
const allowedOrigins = resolveAllowedOrigins();
app.use(
  cors({
    origin: (origin, callback) => {
      // Allow non-browser / server-to-server / CLI requests without an Origin header
      if (!origin) {
        return callback(null, true);
      }
      if (allowedOrigins.includes(origin)) {
        return callback(null, true);
      }
      return callback(new AppError(403, 'Origin not allowed by CORS policy.'));
    },
    credentials: true,
    methods: ['GET', 'POST', 'PATCH', 'PUT', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization', 'X-CSRF-Token'],
  })
);

// 3. Explicit Body Limit, API Cache Protection & Session Middleware
app.use(express.json({ limit: '100kb' }));
app.use('/api', (_req, res, next) => {
  res.setHeader('Cache-Control', 'no-store');
  next();
});
app.use('/api', apiRateLimiter);
app.use(createSessionMiddleware());

// 4. Primary API Routes
app.use('/api', healthRouter);
app.use('/api/auth/login', loginRateLimiter);
app.use('/api/auth/demo', demoRateLimiter);
app.use('/api/auth', authRouter);
app.use('/api/users', writeRateLimiter, userRouter);
app.use('/api/deliveries', writeRateLimiter, deliveryRouter);
app.use('/api/drivers', writeRateLimiter, driverRouter);
app.use('/api/vehicles', writeRateLimiter, vehicleRouter);
app.use('/api/incidents', writeRateLimiter, incidentRouter);
app.use('/api/routes', writeRateLimiter, routeRouter);
app.use('/api/analytics', analyticsRouter);

// 5. 404 Catch-All Middleware for Unmatched Routes
app.use(notFoundHandler);

// 6. Centralized Error Handling Middleware (must be registered last!)
app.use(errorHandler);

export default app;
