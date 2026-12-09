import { Request, Response, NextFunction } from 'express';
import mongoose from 'mongoose';
import { Driver } from '../models/driver.model';
import { AppError, catchAsync } from '../utils';

/**
 * @desc    Get all drivers (newest first)
 * @route   GET /api/drivers
 * @access  Public
 */
export const getDrivers = catchAsync(
  async (_req: Request, res: Response, _next: NextFunction): Promise<void> => {
    const drivers = await Driver.find().sort({ createdAt: -1 });
    res.status(200).json(drivers);
  }
);

/**
 * @desc    Get driver by ID
 * @route   GET /api/drivers/:id
 * @access  Public
 */
export const getDriverById = catchAsync(
  async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    const { id } = req.params;

    if (!mongoose.isValidObjectId(id)) {
      return next(new AppError(400, `Invalid driver ID format: '${id}'`));
    }

    const driver = await Driver.findById(id);
    if (!driver) {
      return next(new AppError(404, `Driver with ID '${id}' not found`));
    }

    res.status(200).json(driver);
  }
);

/**
 * @desc    Create a new driver
 * @route   POST /api/drivers
 * @access  Public
 */
export const createDriver = catchAsync(
  async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    const normalizedPhone = (req.body.phone || '').toString().trim();

    const existing = await Driver.findOne({ phone: normalizedPhone });
    if (existing) {
      return next(
        new AppError(
          409,
          `A driver with phone number '${normalizedPhone}' already exists.`
        )
      );
    }

    const driver = new Driver({
      ...req.body,
      phone: normalizedPhone,
      ...(req.body.isActive === false && req.body.status === undefined ? { status: 'offline' } : {}),
    });

    const savedDriver = await driver.save();
    res.status(201).json(savedDriver);
  }
);

/**
 * @desc    Update driver by ID (partial update)
 * @route   PATCH /api/drivers/:id
 * @access  Public
 */
export const updateDriver = catchAsync(
  async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    const { id } = req.params;

    if (!mongoose.isValidObjectId(id)) {
      return next(new AppError(400, `Invalid driver ID format: '${id}'`));
    }

    const existingDriver = await Driver.findById(id);
    if (!existingDriver) {
      return next(new AppError(404, `Driver with ID '${id}' not found`));
    }

    const updatePayload = { ...req.body };

    if (updatePayload.isActive === false && updatePayload.status === undefined) {
      updatePayload.status = 'offline';
    } else if (
      updatePayload.isActive === true &&
      updatePayload.status === undefined &&
      existingDriver.status === 'offline'
    ) {
      updatePayload.status = 'available';
    }

    const nextIsActive = updatePayload.isActive ?? existingDriver.isActive;
    const nextStatus = updatePayload.status ?? existingDriver.status;

    if (!nextIsActive && nextStatus !== 'offline') {
      return next(new AppError(400, "Inactive drivers must have status 'offline'."));
    }

    if (updatePayload.phone !== undefined) {
      const normalizedPhone = updatePayload.phone.toString().trim();
      const existingWithPhone = await Driver.findOne({
        _id: { $ne: id },
        phone: normalizedPhone,
      });

      if (existingWithPhone) {
        return next(
          new AppError(
            409,
            `A driver with phone number '${normalizedPhone}' already exists.`
          )
        );
      }

      updatePayload.phone = normalizedPhone;
    }

    const updatedDriver = await Driver.findByIdAndUpdate(id, updatePayload, {
      returnDocument: 'after',
      runValidators: true,
    });

    if (!updatedDriver) {
      return next(new AppError(404, `Driver with ID '${id}' not found`));
    }

    res.status(200).json(updatedDriver);
  }
);

/**
 * @desc    Deactivate driver by ID (soft deactivation to preserve historical delivery records)
 * @route   PATCH /api/drivers/:id/deactivate
 * @access  Public
 */
export const deactivateDriver = catchAsync(
  async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    const { id } = req.params;

    if (!mongoose.isValidObjectId(id)) {
      return next(new AppError(400, `Invalid driver ID format: '${id}'`));
    }

    const deactivatedDriver = await Driver.findByIdAndUpdate(
      id,
      { isActive: false, status: 'offline' },
      {
        returnDocument: 'after',
        runValidators: true,
      }
    );

    if (!deactivatedDriver) {
      return next(new AppError(404, `Driver with ID '${id}' not found`));
    }

    res.status(200).json(deactivatedDriver);
  }
);
