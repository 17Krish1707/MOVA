import { Request, Response, NextFunction } from 'express';
import bcrypt from 'bcryptjs';
import { User } from '../models/user.model';
import { AppError, catchAsync } from '../utils';
import {
  SESSION_COOKIE_NAME,
  ensureCsrfToken,
  getClearCookieOptions,
} from '../middleware/auth';

const formatSafeUser = (user: {
  _id: unknown;
  email: string;
  role: string;
  isActive: boolean;
  createdAt?: Date;
  updatedAt?: Date;
}) => ({
  id: String(user._id),
  email: user.email,
  role: user.role,
  isActive: user.isActive,
  createdAt: user.createdAt,
  updatedAt: user.updatedAt,
});

/**
 * @desc    Retrieve or initialize a session-bound CSRF token
 * @route   GET /api/auth/csrf
 * @access  Public
 */
export const getCsrfToken = (req: Request, res: Response): void => {
  const csrfToken = ensureCsrfToken(req);
  res.status(200).json({ csrfToken });
};

/**
 * @desc    Authenticate user, regenerate session to prevent fixation, issue HTTP-only cookie
 * @route   POST /api/auth/login
 * @access  Public
 */
export const login = catchAsync(
  async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    const normalizedEmail = String(req.body.email).trim().toLowerCase();
    const password = String(req.body.password);

    const user = await User.findOne({ normalizedEmail }).select('+passwordHash');

    if (!user || !user.isActive) {
      return next(new AppError(401, 'Invalid email or password.'));
    }

    const isPasswordValid = await bcrypt.compare(password, user.passwordHash);
    if (!isPasswordValid) {
      return next(new AppError(401, 'Invalid email or password.'));
    }

    req.session.regenerate((regenErr) => {
      if (regenErr) {
        return next(new AppError(500, 'Could not establish a secure session.'));
      }

      req.session.userId = String(user._id);
      req.session.userRole = user.role;
      const csrfToken = ensureCsrfToken(req);

      req.session.save((saveErr) => {
        if (saveErr) {
          return next(new AppError(500, 'Could not persist user session.'));
        }

        res.status(200).json({
          user: formatSafeUser(user),
          csrfToken,
        });
      });
    });
  }
);

/**
 * @desc    Destroy server-side session and clear session cookie
 * @route   POST /api/auth/logout
 * @access  Authenticated (CSRF-protected)
 */
export const logout = (req: Request, res: Response, next: NextFunction): void => {
  if (!req.session) {
    res.clearCookie(SESSION_COOKIE_NAME, getClearCookieOptions());
    res.status(200).json({ message: 'Logged out successfully.' });
    return;
  }

  req.session.destroy((err) => {
    if (err) {
      return next(new AppError(500, 'Failed to destroy session during logout.'));
    }

    res.clearCookie(SESSION_COOKIE_NAME, getClearCookieOptions());
    res.status(200).json({ message: 'Logged out successfully.' });
  });
};

/**
 * @desc    Return currently authenticated user profile and active CSRF token
 * @route   GET /api/auth/me
 * @access  Authenticated
 */
export const getMe = (req: Request, res: Response): void => {
  if (!req.user) {
    res.status(401).json({ status: 'fail', message: 'Authentication required.' });
    return;
  }

  const csrfToken = ensureCsrfToken(req);
  res.status(200).json({
    user: formatSafeUser(req.user),
    csrfToken,
  });
};
