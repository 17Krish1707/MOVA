import mongoose from 'mongoose';
import { Delivery } from '../models/delivery.model';
import { Driver, type IDriver } from '../models/driver.model';
import { Vehicle, type IVehicle } from '../models/vehicle.model';
import { AppError } from './appError';

export const ACTIVE_DELIVERY_STATUSES = ['pending', 'in_transit', 'delayed'] as const;
export const TERMINAL_DELIVERY_STATUSES = ['delivered', 'cancelled'] as const;

export const isTerminalDeliveryStatus = (status: string): boolean =>
  (TERMINAL_DELIVERY_STATUSES as readonly string[]).includes(status);

/**
 * Verifies availability and atomically claims an active available driver and idle vehicle
 * inside an active MongoDB ClientSession.
 */
export const claimDispatchResources = async (
  driverId: string | mongoose.Types.ObjectId,
  vehicleId: string | mongoose.Types.ObjectId,
  session: mongoose.ClientSession,
  excludeDeliveryIds: Array<string | mongoose.Types.ObjectId> = []
): Promise<{ driver: IDriver; vehicle: IVehicle }> => {
  const driverObjId = new mongoose.Types.ObjectId(String(driverId));
  const vehicleObjId = new mongoose.Types.ObjectId(String(vehicleId));
  const excludeObjIds = excludeDeliveryIds.map(
    (id) => new mongoose.Types.ObjectId(String(id))
  );

  const [driver, vehicle] = await Promise.all([
    Driver.findById(driverObjId).session(session),
    Vehicle.findById(vehicleObjId).session(session),
  ]);

  if (!driver) {
    throw new AppError(404, `Driver with ID '${driverObjId}' not found`);
  }
  if (!vehicle) {
    throw new AppError(404, `Vehicle with ID '${vehicleObjId}' not found`);
  }

  if (!driver.isActive) {
    throw new AppError(400, `Driver '${driver.name}' is inactive and cannot be assigned.`);
  }
  if (driver.status !== 'available') {
    throw new AppError(
      409,
      `Driver '${driver.name}' is currently '${driver.status}' and not available.`
    );
  }

  if (!vehicle.isActive) {
    throw new AppError(
      400,
      `Vehicle '${vehicle.plateNumber}' is deactivated and cannot be assigned.`
    );
  }
  if (vehicle.status !== 'idle') {
    throw new AppError(
      409,
      `Vehicle '${vehicle.plateNumber}' is currently '${vehicle.status}' and not idle/available.`
    );
  }

  const excludeFilter = excludeObjIds.length > 0 ? { _id: { $nin: excludeObjIds } } : {};

  const [driverActiveConflict, vehicleActiveConflict] = await Promise.all([
    Delivery.exists({
      ...excludeFilter,
      driverId: driver._id,
      status: { $in: ACTIVE_DELIVERY_STATUSES },
    }).session(session),
    Delivery.exists({
      ...excludeFilter,
      vehicleId: vehicle._id,
      status: { $in: ACTIVE_DELIVERY_STATUSES },
    }).session(session),
  ]);

  if (driverActiveConflict) {
    throw new AppError(
      409,
      `Driver '${driver.name}' is already assigned to another active delivery.`
    );
  }
  if (vehicleActiveConflict) {
    throw new AppError(
      409,
      `Vehicle '${vehicle.plateNumber}' is already assigned to another active delivery.`
    );
  }

  const claimedDriver = await Driver.findOneAndUpdate(
    { _id: driver._id, isActive: true, status: 'available' },
    { $set: { status: 'on_delivery' } },
    { returnDocument: 'after', session }
  );
  if (!claimedDriver) {
    throw new AppError(
      409,
      `Driver '${driver.name}' was claimed by another dispatch request.`
    );
  }

  const claimedVehicle = await Vehicle.findOneAndUpdate(
    { _id: vehicle._id, isActive: true, status: 'idle' },
    { $set: { status: 'active' } },
    { returnDocument: 'after', session }
  );
  if (!claimedVehicle) {
    throw new AppError(
      409,
      `Vehicle '${vehicle.plateNumber}' was claimed by another dispatch request.`
    );
  }

  return { driver: claimedDriver, vehicle: claimedVehicle };
};

/**
 * Releases assigned driver and vehicle back to available/idle if no other active delivery references them.
 * Accepts an optional Mongoose ClientSession so callers can execute this inside a transaction.
 */
export const releaseAssignedResourcesIfUnused = async (
  driverId: unknown,
  vehicleId: unknown,
  excludeDeliveryId: mongoose.Types.ObjectId | string,
  session?: mongoose.ClientSession
): Promise<void> => {
  const excludeObjId = new mongoose.Types.ObjectId(String(excludeDeliveryId));

  if (driverId && mongoose.isValidObjectId(String(driverId))) {
    const driverObjId = new mongoose.Types.ObjectId(String(driverId));
    const stillUsedByDriver = await Delivery.exists({
      _id: { $ne: excludeObjId },
      driverId: driverObjId,
      status: { $in: ACTIVE_DELIVERY_STATUSES },
    }).session(session ?? null);

    if (!stillUsedByDriver) {
      await Driver.findOneAndUpdate(
        { _id: driverObjId, isActive: true, status: 'on_delivery' },
        { $set: { status: 'available' } },
        { session }
      );
    }
  }

  if (vehicleId && mongoose.isValidObjectId(String(vehicleId))) {
    const vehicleObjId = new mongoose.Types.ObjectId(String(vehicleId));
    const stillUsedByVehicle = await Delivery.exists({
      _id: { $ne: excludeObjId },
      vehicleId: vehicleObjId,
      status: { $in: ACTIVE_DELIVERY_STATUSES },
    }).session(session ?? null);

    if (!stillUsedByVehicle) {
      await Vehicle.findOneAndUpdate(
        { _id: vehicleObjId, isActive: true, status: 'active' },
        { $set: { status: 'idle' } },
        { session }
      );
    }
  }
};
