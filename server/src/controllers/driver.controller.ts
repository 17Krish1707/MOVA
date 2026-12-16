import { Request, Response, NextFunction } from 'express';
import mongoose from 'mongoose';
import { Delivery } from '../models/delivery.model';
import { Driver } from '../models/driver.model';
import { AppError, catchAsync, hasActiveAssignmentsForDriver } from '../utils';

const IST_OFFSET_MS = (5 * 60 + 30) * 60 * 1000;

/**
 * Returns the UTC [start, end) boundaries for the current operational day in Asia/Kolkata (UTC+05:30).
 */
export const getOperationalDayBoundariesIST = (now: Date = new Date()): { startOfDayUtc: Date; endOfDayUtc: Date } => {
  const istNow = new Date(now.getTime() + IST_OFFSET_MS);
  const year = istNow.getUTCFullYear();
  const month = istNow.getUTCMonth();
  const date = istNow.getUTCDate();
  const startOfDayUtc = new Date(Date.UTC(year, month, date, 0, 0, 0, 0) - IST_OFFSET_MS);
  const endOfDayUtc = new Date(startOfDayUtc.getTime() + 24 * 60 * 60 * 1000);
  return { startOfDayUtc, endOfDayUtc };
};

/**
 * Aggregates today's completed delivery counts from Delivery records, keyed by driver ID string.
 */
const getCompletedDropsTodayMap = async (
  driverIds?: mongoose.Types.ObjectId[]
): Promise<Map<string, number>> => {
  const { startOfDayUtc, endOfDayUtc } = getOperationalDayBoundariesIST();

  const matchStage: Record<string, unknown> = {
    status: 'delivered',
    deliveredAt: { $gte: startOfDayUtc, $lt: endOfDayUtc },
    completedByDriver:
      driverIds && driverIds.length > 0 ? { $in: driverIds } : { $ne: null },
  };

  const rows = await Delivery.aggregate<{ _id: mongoose.Types.ObjectId; count: number }>([
    { $match: matchStage },
    { $group: { _id: '$completedByDriver', count: { $sum: 1 } } },
  ]);

  const map = new Map<string, number>();
  for (const row of rows) {
    if (row._id) {
      map.set(String(row._id), row.count);
    }
  }
  return map;
};

/**
 * @desc    Get all drivers (newest first)
 * @route   GET /api/drivers
 * @access  Public
 */
export const getDrivers = catchAsync(
  async (_req: Request, res: Response, _next: NextFunction): Promise<void> => {
    const drivers = await Driver.find().sort({ createdAt: -1 }).lean();
    const driverIds = drivers.map((d) => d._id as mongoose.Types.ObjectId);
    const countsMap =
      driverIds.length > 0 ? await getCompletedDropsTodayMap(driverIds) : new Map<string, number>();

    const enrichedDrivers = drivers.map((driver) => ({
      ...driver,
      completedDeliveriesToday: countsMap.get(String(driver._id)) ?? 0,
    }));

    res.status(200).json(enrichedDrivers);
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

    const driver = await Driver.findById(id).lean();
    if (!driver) {
      return next(new AppError(404, `Driver with ID '${id}' not found`));
    }

    const countsMap = await getCompletedDropsTodayMap([driver._id as mongoose.Types.ObjectId]);
    res.status(200).json({
      ...driver,
      completedDeliveriesToday: countsMap.get(String(driver._id)) ?? 0,
    });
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
    res.status(201).json({
      ...savedDriver.toObject(),
      completedDeliveriesToday: 0,
    });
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

    const isAssigned = await hasActiveAssignmentsForDriver(String(id));
    if (isAssigned) {
      if (nextIsActive === false) {
        return next(
          new AppError(
            409,
            `Cannot deactivate driver '${existingDriver.name}' while assigned to active deliveries or routes.`
          )
        );
      }
      if (nextStatus !== 'on_delivery') {
        return next(
          new AppError(
            409,
            `Driver '${existingDriver.name}' cannot change status to '${nextStatus}' while assigned to active deliveries or routes.`
          )
        );
      }
    } else if (updatePayload.status === 'on_delivery') {
      return next(
        new AppError(
          409,
          "Driver status 'on_delivery' is managed by dispatch and route assignment."
        )
      );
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

    const countsMap = await getCompletedDropsTodayMap([updatedDriver._id as mongoose.Types.ObjectId]);
    res.status(200).json({
      ...updatedDriver.toObject(),
      completedDeliveriesToday: countsMap.get(String(updatedDriver._id)) ?? 0,
    });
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

    const isAssigned = await hasActiveAssignmentsForDriver(String(id));
    if (isAssigned) {
      return next(
        new AppError(
          409,
          'Cannot deactivate driver while assigned to active deliveries or routes. Complete or unassign active work first.'
        )
      );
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

    const countsMap = await getCompletedDropsTodayMap([deactivatedDriver._id as mongoose.Types.ObjectId]);
    res.status(200).json({
      ...deactivatedDriver.toObject(),
      completedDeliveriesToday: countsMap.get(String(deactivatedDriver._id)) ?? 0,
    });
  }
);
