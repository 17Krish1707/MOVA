import crypto from 'node:crypto';
import type { Request, Response, NextFunction, RequestHandler } from 'express';
import session from 'express-session';
import MongoStore from 'connect-mongo';
import { User, type UserRole } from '../models/user.model';
import { AppError } from '../utils/appError';

export const SESSION_COOKIE_NAME = 'mova.sid';
export const SESSION_TTL_SECONDS = 8 * 60 * 60; // 8 hours
export const SESSION_TTL_MS = SESSION_TTL_SECONDS * 1000;
export const DEMO_SESSION_TTL_SECONDS = 30 * 60; // 30 minutes
export const DEMO_SESSION_TTL_MS = DEMO_SESSION_TTL_SECONDS * 1000;

const SAFE_METHODS = new Set(['GET', 'HEAD', 'OPTIONS']);

export const getSessionSecret = (): string => {
  const secret = process.env.SESSION_SECRET?.trim();
  const isProduction = process.env.NODE_ENV === 'production';

  if (!secret) {
    if (isProduction) {
      console.error('[MOVA Server] ❌ FATAL: SESSION_SECRET is required in production.');
      process.exit(1);
    }
    console.warn(
      '[MOVA Server] Notice: SESSION_SECRET is not set. Using ephemeral dev fallback secret.'
    );
    return 'mova-dev-ephemeral-session-secret-change-in-prod';
  }

  if (isProduction && secret.length < 32) {
    console.error(
      '[MOVA Server] ❌ FATAL: SESSION_SECRET must be at least 32 characters in production.'
    );
    process.exit(1);
  }

  return secret;
};

export const getCookieOptions = (): session.CookieOptions => {
  const isProduction = process.env.NODE_ENV === 'production';
  const crossSite = process.env.CROSS_SITE_COOKIES === 'true';

  return {
    httpOnly: true,
    secure: isProduction || crossSite,
    sameSite: crossSite ? 'none' : 'lax',
    maxAge: SESSION_TTL_MS,
    path: '/',
  };
};

export const getClearCookieOptions = () => {
  const isProduction = process.env.NODE_ENV === 'production';
  const crossSite = process.env.CROSS_SITE_COOKIES === 'true';

  return {
    httpOnly: true,
    secure: isProduction || crossSite,
    sameSite: (crossSite ? 'none' : 'lax') as 'none' | 'lax',
    path: '/',
  };
};

export const createSessionMiddleware = (): RequestHandler => {
  const mongodbUri = process.env.MONGODB_URI?.trim();
  const isProduction = process.env.NODE_ENV === 'production';

  if (!mongodbUri && isProduction) {
    console.error('[MOVA Server] ❌ FATAL: MONGODB_URI is required for production session store.');
    process.exit(1);
  }

  const store = mongodbUri
    ? MongoStore.create({
        mongoUrl: mongodbUri,
        collectionName: 'sessions',
        ttl: SESSION_TTL_SECONDS,
        autoRemove: 'native',
        touchAfter: 5 * 60, // reduce unnecessary session writes on read-only requests
      })
    : undefined;

  return session({
    name: SESSION_COOKIE_NAME,
    secret: getSessionSecret(),
    resave: false,
    saveUninitialized: false,
    rolling: false,
    store,
    cookie: getCookieOptions(),
  });
};

export const ensureCsrfToken = (req: Request): string => {
  if (!req.session.csrfToken) {
    req.session.csrfToken = crypto.randomBytes(32).toString('hex');
  }
  return req.session.csrfToken;
};

export const requireCsrf = (req: Request, _res: Response, next: NextFunction): void => {
  if (SAFE_METHODS.has(req.method.toUpperCase())) {
    return next();
  }

  const expected = req.session?.csrfToken;
  const providedHeader = req.headers['x-csrf-token'];
  const provided = Array.isArray(providedHeader) ? providedHeader[0] : providedHeader;

  if (!expected || !provided || typeof provided !== 'string') {
    return next(new AppError(403, 'Invalid or missing CSRF token.'));
  }

  const expectedBuf = Buffer.from(expected, 'utf8');
  const providedBuf = Buffer.from(provided, 'utf8');

  if (
    expectedBuf.length !== providedBuf.length ||
    !crypto.timingSafeEqual(expectedBuf, providedBuf)
  ) {
    return next(new AppError(403, 'Invalid or missing CSRF token.'));
  }

  next();
};

export const requireAuth = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const userId = req.session?.userId;
    if (!userId) {
      return next(new AppError(401, 'Authentication required. Please log in.'));
    }

    const user = await User.findById(userId);
    if (!user || !user.isActive) {
      req.session.destroy(() => {
        res.clearCookie(SESSION_COOKIE_NAME, getClearCookieOptions());
        next(new AppError(401, 'Authentication required. Session is invalid or inactive.'));
      });
      return;
    }

    req.user = user;
    next();
  } catch (error) {
    next(error);
  }
};

export const requireRole = (...allowedRoles: UserRole[]) => {
  return (req: Request, _res: Response, next: NextFunction): void => {
    if (!req.user) {
      return next(new AppError(401, 'Authentication required.'));
    }

    if (!allowedRoles.includes(req.user.role)) {
      return next(
        new AppError(403, 'Forbidden. You do not have permission to perform this action.')
      );
    }

    next();
  };
};

/**
 * Centralized defense-in-depth safeguard blocking any non-safe HTTP method for viewer accounts.
 */
export const denyViewerMutations = (
  req: Request,
  _res: Response,
  next: NextFunction
): void => {
  if (req.user?.role === 'viewer' && !SAFE_METHODS.has(req.method.toUpperCase())) {
    return next(
      new AppError(403, 'Forbidden. Demo viewer accounts have read-only access.')
    );
  }
  next();
};
