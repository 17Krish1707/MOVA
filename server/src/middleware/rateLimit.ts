import type { Request, Response, NextFunction } from 'express';
import { rateLimit } from 'express-rate-limit';

const parsePositiveInt = (raw: string | undefined, fallback: number): number => {
  if (!raw) return fallback;
  const parsed = Number.parseInt(raw, 10);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : fallback;
};

const WINDOW_MS = parsePositiveInt(process.env.RATE_LIMIT_WINDOW_MS, 15 * 60 * 1000);
const GENERAL_MAX = parsePositiveInt(process.env.RATE_LIMIT_MAX, 300);
const LOGIN_MAX = parsePositiveInt(process.env.LOGIN_RATE_LIMIT_MAX, 10);
const DEMO_MAX = parsePositiveInt(process.env.DEMO_RATE_LIMIT_MAX, 15);
const WRITE_MAX = parsePositiveInt(process.env.WRITE_RATE_LIMIT_MAX, 120);

const SAFE_METHODS = new Set(['GET', 'HEAD', 'OPTIONS']);

const buildLimitHandler = (message: string) => (_req: Request, res: Response) => {
  res.status(429).json({
    status: 'fail',
    message,
  });
};

/**
 * General API rate limiter (in-memory store: single-instance only; use Redis store for multi-instance).
 */
export const apiRateLimiter = rateLimit({
  windowMs: WINDOW_MS,
  limit: GENERAL_MAX,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  handler: buildLimitHandler('Too many requests from this IP. Please try again later.'),
});

/**
 * Strict login rate limiter to mitigate brute-force and credential-stuffing attacks.
 */
export const loginRateLimiter = rateLimit({
  windowMs: WINDOW_MS,
  limit: LOGIN_MAX,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  skipSuccessfulRequests: false,
  handler: buildLimitHandler('Too many login attempts. Please wait before trying again.'),
});

/**
 * Dedicated rate limiter for public demo session creation.
 */
export const demoRateLimiter = rateLimit({
  windowMs: WINDOW_MS,
  limit: DEMO_MAX,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  skipSuccessfulRequests: false,
  handler: buildLimitHandler('Too many demo session requests. Please wait before trying again.'),
});

/**
 * Rate limiter for state-changing operational API endpoints (POST, PATCH, PUT, DELETE).
 */
export const writeRateLimiter = rateLimit({
  windowMs: WINDOW_MS,
  limit: WRITE_MAX,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  skip: (req: Request) => SAFE_METHODS.has(req.method.toUpperCase()),
  handler: buildLimitHandler('Too many write requests. Please slow down and try again shortly.'),
});

/**
 * Convenience middleware wrapper if needed for future route-specific tuning.
 */
export const noopPassThrough = (_req: Request, _res: Response, next: NextFunction) => next();
