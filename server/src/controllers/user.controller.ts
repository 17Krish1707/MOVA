import { Request, Response, NextFunction } from 'express';
import bcrypt from 'bcryptjs';
import mongoose from 'mongoose';
import { User } from '../models/user.model';
import { AppError, catchAsync } from '../utils';

const BCRYPT_ROUNDS = 12;

/**
 * @desc    List all users (admin only, passwordHash excluded)
 * @route   GET /api/users
 * @access  Admin
 */
export const getUsers = catchAsync(
  async (_req: Request, res: Response, _next: NextFunction): Promise<void> => {
    const users = await User.find().sort({ createdAt: -1 });
    res.status(200).json(users);
  }
);

/**
 * @desc    Create a new user account (admin only)
 * @route   POST /api/users
 * @access  Admin
 */
export const createUser = catchAsync(
  async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    const email = String(req.body.email).trim();
    const normalizedEmail = email.toLowerCase();

    const existing = await User.findOne({ normalizedEmail });
    if (existing) {
      return next(new AppError(409, `A user with email '${normalizedEmail}' already exists.`));
    }

    const passwordHash = await bcrypt.hash(String(req.body.password), BCRYPT_ROUNDS);

    const created = await User.create({
      email,
      normalizedEmail,
      passwordHash,
      role: req.body.role ?? 'dispatcher',
      isActive: req.body.isActive ?? true,
    });

    res.status(201).json(created);
  }
);

/**
 * @desc    Update user role, active status, or password (admin only)
 * @route   PATCH /api/users/:id
 * @access  Admin
 */
export const updateUser = catchAsync(
  async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    const { id } = req.params;

    if (!mongoose.isValidObjectId(id)) {
      return next(new AppError(400, `Invalid user ID format: '${id}'`));
    }

    if (req.user && String(req.user._id) === id && req.body.isActive === false) {
      return next(new AppError(400, 'Administrators cannot deactivate their own active account.'));
    }

    const targetUser = await User.findById(id);
    if (!targetUser) {
      return next(new AppError(404, `User with ID '${id}' not found`));
    }

    const demoEmail = (process.env.DEMO_USER_EMAIL || 'demo-viewer@mova.demo').trim().toLowerCase();
    if (
      targetUser.normalizedEmail === demoEmail &&
      req.body.role !== undefined &&
      req.body.role !== 'viewer'
    ) {
      return next(new AppError(400, 'The demo viewer account role cannot be elevated.'));
    }

    const updatePayload: Record<string, unknown> = {};
    if (req.body.role !== undefined) {
      updatePayload.role = req.body.role;
    }
    if (req.body.isActive !== undefined) {
      updatePayload.isActive = req.body.isActive;
    }
    if (req.body.password !== undefined) {
      updatePayload.passwordHash = await bcrypt.hash(String(req.body.password), BCRYPT_ROUNDS);
    }

    const updated = await User.findByIdAndUpdate(
      id,
      { $set: updatePayload },
      { returnDocument: 'after', runValidators: true }
    );

    if (!updated) {
      return next(new AppError(404, `User with ID '${id}' not found`));
    }

    res.status(200).json(updated);
  }
);
