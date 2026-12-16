import { Request, Response, NextFunction } from 'express';
import mongoose from 'mongoose';
import { Vehicle } from '../models/vehicle.model';
import { AppError, catchAsync, hasActiveAssignmentsForVehicle } from '../utils';

/**
 * @desc    Get all vehicles (newest first)
 * @route   GET /api/vehicles
 * @access  Public
 */
export const getVehicles = catchAsync(
  async (_req: Request, res: Response, _next: NextFunction): Promise<void> => {
    const vehicles = await Vehicle.find().sort({ createdAt: -1 });
    res.status(200).json(vehicles);
  }
);

/**
 * @desc    Get vehicle by ID
 * @route   GET /api/vehicles/:id
 * @access  Public
 */
export const getVehicleById = catchAsync(
  async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    const { id } = req.params;

    if (!mongoose.isValidObjectId(id)) {
      return next(new AppError(400, `Invalid vehicle ID format: '${id}'`));
    }

    const vehicle = await Vehicle.findById(id);
    if (!vehicle) {
      return next(new AppError(404, `Vehicle with ID '${id}' not found`));
    }

    res.status(200).json(vehicle);
  }
);

/**
 * @desc    Create a new vehicle
 * @route   POST /api/vehicles
 * @access  Public
 */
export const createVehicle = catchAsync(
  async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    const normalizedPlate = (req.body.plateNumber || '').toString().trim().toUpperCase();

    const existing = await Vehicle.findOne({ plateNumber: normalizedPlate });
    if (existing) {
      return next(
        new AppError(
          409,
          `A vehicle with plate number '${normalizedPlate}' already exists.`
        )
      );
    }

    const vehicle = new Vehicle({
      ...req.body,
      plateNumber: normalizedPlate,
      ...(req.body.isActive === false && req.body.status === undefined ? { status: 'idle' } : {}),
    });

    const savedVehicle = await vehicle.save();
    res.status(201).json(savedVehicle);
  }
);

/**
 * @desc    Update vehicle by ID (partial update)
 * @route   PATCH /api/vehicles/:id
 * @access  Public
 */
export const updateVehicle = catchAsync(
  async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    const { id } = req.params;

    if (!mongoose.isValidObjectId(id)) {
      return next(new AppError(400, `Invalid vehicle ID format: '${id}'`));
    }

    const existingVehicle = await Vehicle.findById(id);
    if (!existingVehicle) {
      return next(new AppError(404, `Vehicle with ID '${id}' not found`));
    }

    const updatePayload = { ...req.body };

    if (updatePayload.isActive === false && updatePayload.status === undefined) {
      updatePayload.status = 'idle';
    }

    const nextIsActive = updatePayload.isActive ?? existingVehicle.isActive;
    const nextStatus = updatePayload.status ?? existingVehicle.status;

    if (!nextIsActive && nextStatus === 'active') {
      return next(new AppError(400, "Inactive vehicles cannot have status 'active'."));
    }

    const isAssigned = await hasActiveAssignmentsForVehicle(String(id));
    if (isAssigned) {
      if (nextIsActive === false) {
        return next(
          new AppError(
            409,
            `Cannot deactivate vehicle '${existingVehicle.plateNumber}' while assigned to active deliveries or routes.`
          )
        );
      }
      if (nextStatus !== 'active') {
        return next(
          new AppError(
            409,
            `Vehicle '${existingVehicle.plateNumber}' cannot change status to '${nextStatus}' while assigned to active deliveries or routes.`
          )
        );
      }
    } else if (updatePayload.status === 'active') {
      return next(
        new AppError(
          409,
          "Vehicle status 'active' is managed by dispatch and route assignment."
        )
      );
    }

    if (updatePayload.plateNumber !== undefined) {
      const normalizedPlate = updatePayload.plateNumber.toString().trim().toUpperCase();
      const existingWithPlate = await Vehicle.findOne({
        _id: { $ne: id },
        plateNumber: normalizedPlate,
      });

      if (existingWithPlate) {
        return next(
          new AppError(
            409,
            `A vehicle with plate number '${normalizedPlate}' already exists.`
          )
        );
      }

      updatePayload.plateNumber = normalizedPlate;
    }

    const updatedVehicle = await Vehicle.findByIdAndUpdate(id, updatePayload, {
      returnDocument: 'after',
      runValidators: true,
    });

    if (!updatedVehicle) {
      return next(new AppError(404, `Vehicle with ID '${id}' not found`));
    }

    res.status(200).json(updatedVehicle);
  }
);

/**
 * @desc    Deactivate vehicle by ID (soft deactivation)
 * @route   PATCH /api/vehicles/:id/deactivate
 * @access  Public
 */
export const deactivateVehicle = catchAsync(
  async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    const { id } = req.params;

    if (!mongoose.isValidObjectId(id)) {
      return next(new AppError(400, `Invalid vehicle ID format: '${id}'`));
    }

    const isAssigned = await hasActiveAssignmentsForVehicle(String(id));
    if (isAssigned) {
      return next(
        new AppError(
          409,
          'Cannot deactivate vehicle while assigned to active deliveries or routes. Complete or unassign active work first.'
        )
      );
    }

    const deactivatedVehicle = await Vehicle.findByIdAndUpdate(
      id,
      { isActive: false, status: 'idle' },
      {
        returnDocument: 'after',
        runValidators: true,
      }
    );

    if (!deactivatedVehicle) {
      return next(new AppError(404, `Vehicle with ID '${id}' not found`));
    }

    res.status(200).json(deactivatedVehicle);
  }
);
