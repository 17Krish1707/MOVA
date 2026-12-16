import mongoose from 'mongoose';
import { Delivery } from '../models/delivery.model';
import { Driver, type IDriver } from '../models/driver.model';
import { Vehicle, type IVehicle } from '../models/vehicle.model';
import { Route } from '../models/route.model';
import { AppError } from './appError';

export const ACTIVE_DELIVERY_STATUSES = ['pending', 'in_transit', 'delayed'] as const;
export const ACTIVE_ROUTE_STATUSES = ['planned', 'in_progress'] as const;
export const TERMINAL_DELIVERY_STATUSES = ['delivered', 'cancelled'] as const;

export const isTerminalDeliveryStatus = (status: string): boolean =>
  (TERMINAL_DELIVERY_STATUSES as readonly string[]).includes(status);

export const hasActiveAssignmentsForDriver = async (
  driverId: mongoose.Types.ObjectId | string,
  session?: mongoose.ClientSession | null,
  options?: { excludeDeliveryId?: mongoose.Types.ObjectId | string; excludeRouteId?: mongoose.Types.ObjectId | string }
): Promise<boolean> => {
  const driverObjId = new mongoose.Types.ObjectId(String(driverId));
  const deliveryFilter: Record<string, unknown> = {
    driverId: driverObjId,
    status: { $in: ACTIVE_DELIVERY_STATUSES },
  };
  if (options?.excludeDeliveryId) {
    deliveryFilter._id = { $ne: new mongoose.Types.ObjectId(String(options.excludeDeliveryId)) };
  }

  const routeFilter: Record<string, unknown> = {
    driverId: driverObjId,
    status: { $in: ACTIVE_ROUTE_STATUSES },
  };
  if (options?.excludeRouteId) {
    routeFilter._id = { $ne: new mongoose.Types.ObjectId(String(options.excludeRouteId)) };
  }

  const [hasDelivery, hasRoute] = await Promise.all([
    Delivery.exists(deliveryFilter).session(session ?? null),
    Route.exists(routeFilter).session(session ?? null),
  ]);
  return Boolean(hasDelivery || hasRoute);
};

export const hasActiveAssignmentsForVehicle = async (
  vehicleId: mongoose.Types.ObjectId | string,
  session?: mongoose.ClientSession | null,
  options?: { excludeDeliveryId?: mongoose.Types.ObjectId | string; excludeRouteId?: mongoose.Types.ObjectId | string }
): Promise<boolean> => {
  const vehicleObjId = new mongoose.Types.ObjectId(String(vehicleId));
  const deliveryFilter: Record<string, unknown> = {
    vehicleId: vehicleObjId,
    status: { $in: ACTIVE_DELIVERY_STATUSES },
  };
  if (options?.excludeDeliveryId) {
    deliveryFilter._id = { $ne: new mongoose.Types.ObjectId(String(options.excludeDeliveryId)) };
  }

  const routeFilter: Record<string, unknown> = {
    vehicleId: vehicleObjId,
    status: { $in: ACTIVE_ROUTE_STATUSES },
  };
  if (options?.excludeRouteId) {
    routeFilter._id = { $ne: new mongoose.Types.ObjectId(String(options.excludeRouteId)) };
  }

  const [hasDelivery, hasRoute] = await Promise.all([
    Delivery.exists(deliveryFilter).session(session ?? null),
    Route.exists(routeFilter).session(session ?? null),
  ]);
  return Boolean(hasDelivery || hasRoute);
};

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

  const [driverActiveConflict, vehicleActiveConflict, driverRouteConflict, vehicleRouteConflict] =
    await Promise.all([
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
      Route.exists({
        driverId: driver._id,
        status: { $in: ACTIVE_ROUTE_STATUSES },
      }).session(session),
      Route.exists({
        vehicleId: vehicle._id,
        status: { $in: ACTIVE_ROUTE_STATUSES },
      }).session(session),
    ]);

  if (driverActiveConflict || driverRouteConflict) {
    throw new AppError(
      409,
      `Driver '${driver.name}' is already assigned to another active delivery or route.`
    );
  }
  if (vehicleActiveConflict || vehicleRouteConflict) {
    throw new AppError(
      409,
      `Vehicle '${vehicle.plateNumber}' is already assigned to another active delivery or route.`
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
  excludeDeliveryId?: mongoose.Types.ObjectId | string | null,
  session?: mongoose.ClientSession,
  excludeRouteId?: mongoose.Types.ObjectId | string | null
): Promise<void> => {
  const opts = {
    excludeDeliveryId: excludeDeliveryId ?? undefined,
    excludeRouteId: excludeRouteId ?? undefined,
  };

  if (driverId && mongoose.isValidObjectId(String(driverId))) {
    const driverObjId = new mongoose.Types.ObjectId(String(driverId));
    const stillUsedByDriver = await hasActiveAssignmentsForDriver(driverObjId, session ?? null, opts);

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
    const stillUsedByVehicle = await hasActiveAssignmentsForVehicle(vehicleObjId, session ?? null, opts);

    if (!stillUsedByVehicle) {
      await Vehicle.findOneAndUpdate(
        { _id: vehicleObjId, isActive: true, status: 'active' },
        { $set: { status: 'idle' } },
        { session }
      );
    }
  }
};
