import { Request, Response, NextFunction } from 'express';
import mongoose from 'mongoose';
import { Route, type IRoute, type IRouteStop } from '../models/route.model';
import { Delivery } from '../models/delivery.model';
import { Driver } from '../models/driver.model';
import { Vehicle } from '../models/vehicle.model';
import {
  AppError,
  catchAsync,
  claimDispatchResources,
  releaseAssignedResourcesIfUnused,
} from '../utils';

const sortRouteStops = (route: IRoute): IRoute => {
  route.stops.sort((a, b) => a.sequence - b.sequence);
  return route;
};

/**
 * @desc    Get all routes (newest first, stops ordered by sequence)
 * @route   GET /api/routes
 * @access  Public
 */
export const getRoutes = catchAsync(
  async (_req: Request, res: Response, _next: NextFunction): Promise<void> => {
    const routes = await Route.find().sort({ createdAt: -1 });
    routes.forEach(sortRouteStops);
    res.status(200).json(routes);
  }
);

/**
 * @desc    Get route by ID
 * @route   GET /api/routes/:id
 * @access  Public
 */
export const getRouteById = catchAsync(
  async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    const { id } = req.params;

    if (!mongoose.isValidObjectId(id)) {
      return next(new AppError(400, `Invalid route ID format: '${id}'`));
    }

    const route = await Route.findById(id);
    if (!route) {
      return next(new AppError(404, `Route with ID '${id}' not found`));
    }

    res.status(200).json(sortRouteStops(route));
  }
);

/**
 * @desc    Create a new route and transactionally dispatch unassigned deliveries to a driver & vehicle
 * @route   POST /api/routes
 * @access  Public
 */
export const createRoute = catchAsync(
  async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    const normalizedCode = (req.body.routeCode || '').toString().trim().toUpperCase();
    const { driverId, vehicleId, deliveryIds } = req.body as {
      driverId: string;
      vehicleId: string;
      deliveryIds: string[];
    };

    if (!mongoose.isValidObjectId(driverId)) {
      return next(new AppError(400, `Invalid driver ID format: '${driverId}'`));
    }
    if (!mongoose.isValidObjectId(vehicleId)) {
      return next(new AppError(400, `Invalid vehicle ID format: '${vehicleId}'`));
    }
    if (!Array.isArray(deliveryIds) || deliveryIds.length === 0) {
      return next(new AppError(400, 'At least one delivery must be selected.'));
    }

    const deliveryObjectIds = deliveryIds.map((id) => new mongoose.Types.ObjectId(id));
    const session = await mongoose.startSession();
    let createdRouteResult: IRoute | null = null;

    try {
      await session.withTransaction(async () => {
        const existingCode = await Route.findOne({ routeCode: normalizedCode }).session(session);
        if (existingCode) {
          throw new AppError(409, `Route code '${normalizedCode}' already exists.`);
        }

        const foundDeliveries = await Delivery.find({
          _id: { $in: deliveryObjectIds },
        }).session(session);

        if (foundDeliveries.length !== deliveryIds.length) {
          const foundSet = new Set(foundDeliveries.map((d) => String(d._id)));
          const missingId = deliveryIds.find((id) => !foundSet.has(id));
          throw new AppError(404, `Delivery with ID '${missingId}' not found`);
        }

        const deliveryById = new Map(foundDeliveries.map((d) => [String(d._id), d]));
        const orderedDeliveries = deliveryIds.map((id) => deliveryById.get(id)!);

        for (const delivery of orderedDeliveries) {
          if (delivery.status !== 'pending' && delivery.status !== 'delayed') {
            throw new AppError(
              400,
              `Delivery '${delivery.trackingCode}' must be 'pending' or 'delayed' to create a route (current status: '${delivery.status}').`
            );
          }
          if (delivery.driverId || delivery.vehicleId) {
            throw new AppError(
              409,
              `Delivery '${delivery.trackingCode}' is already assigned to a driver or vehicle.`
            );
          }
        }

        const conflictingRoute = await Route.findOne({
          status: { $in: ['planned', 'in_progress'] },
          'stops.deliveryId': { $in: deliveryObjectIds },
        }).session(session);

        if (conflictingRoute) {
          throw new AppError(
            409,
            `One or more selected deliveries already belong to active route '${conflictingRoute.routeCode}'.`
          );
        }

        const { driver: claimedDriver, vehicle: claimedVehicle } =
          await claimDispatchResources(driverId, vehicleId, session);

        const updateResult = await Delivery.updateMany(
          {
            _id: { $in: deliveryObjectIds },
            status: { $in: ['pending', 'delayed'] },
            driverId: null,
            vehicleId: null,
          },
          {
            $set: {
              driverId: claimedDriver._id,
              driverName: claimedDriver.name,
              vehicleId: claimedVehicle._id,
              vehiclePlate: claimedVehicle.plateNumber,
              status: 'in_transit',
            },
          },
          { session }
        );

        if (updateResult.modifiedCount !== deliveryIds.length) {
          throw new AppError(
            409,
            'One or more selected deliveries were claimed or modified concurrently.'
          );
        }

        const stops: IRouteStop[] = orderedDeliveries.map((d, index) => ({
          deliveryId: d._id as mongoose.Types.ObjectId,
          sequence: index + 1,
          status: 'pending',
          trackingCode: d.trackingCode,
          customerName: d.customerName,
          destinationAddress: d.destinationAddress,
          destinationCity: d.destinationCity,
          completedAt: null,
        }));

        const route = new Route({
          routeCode: normalizedCode,
          driverId: claimedDriver._id,
          driverName: claimedDriver.name,
          vehicleId: claimedVehicle._id,
          vehiclePlate: claimedVehicle.plateNumber,
          stops,
          status: 'planned',
          startedAt: null,
          completedAt: null,
        });

        const savedRoute = await route.save({ session });
        createdRouteResult = sortRouteStops(savedRoute);
      });
    } finally {
      await session.endSession();
    }

    res.status(201).json(createdRouteResult);
  }
);

/**
 * @desc    Reorder stops on a planned route
 * @route   PATCH /api/routes/:id/stops/reorder
 * @access  Public
 */
export const reorderRouteStops = catchAsync(
  async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    const { id } = req.params;
    const orderedDeliveryIds: string[] = req.body.deliveryIds;

    if (!mongoose.isValidObjectId(id)) {
      return next(new AppError(400, `Invalid route ID format: '${id}'`));
    }

    const session = await mongoose.startSession();
    let updatedRouteResult: IRoute | null = null;

    try {
      await session.withTransaction(async () => {
        const route = await Route.findById(id).session(session);
        if (!route) {
          throw new AppError(404, `Route with ID '${id}' not found`);
        }

        if (route.status !== 'planned') {
          throw new AppError(
            400,
            `Stops can only be reordered while the route is 'planned' (current status: '${route.status}').`
          );
        }

        if (orderedDeliveryIds.length !== route.stops.length) {
          throw new AppError(
            400,
            `Expected ${route.stops.length} delivery IDs for reorder, but received ${orderedDeliveryIds.length}.`
          );
        }

        const stopByDeliveryId = new Map(
          route.stops.map((stop) => [String(stop.deliveryId), stop])
        );

        const reorderedStops: IRouteStop[] = orderedDeliveryIds.map((delId, index) => {
          const existingStop = stopByDeliveryId.get(delId);
          if (!existingStop) {
            throw new AppError(
              400,
              `Delivery ID '${delId}' does not belong to route '${route.routeCode}'.`
            );
          }
          return {
            deliveryId: existingStop.deliveryId,
            sequence: index + 1,
            status: existingStop.status,
            trackingCode: existingStop.trackingCode,
            customerName: existingStop.customerName,
            destinationAddress: existingStop.destinationAddress,
            destinationCity: existingStop.destinationCity,
            completedAt: existingStop.completedAt,
          };
        });

        const updatedRoute = await Route.findOneAndUpdate(
          { _id: route._id, status: 'planned' },
          { $set: { stops: reorderedStops } },
          { returnDocument: 'after', session }
        );

        if (!updatedRoute) {
          throw new AppError(
            409,
            `Route '${route.routeCode}' was modified concurrently and could not be reordered.`
          );
        }

        updatedRouteResult = sortRouteStops(updatedRoute);
      });
    } finally {
      await session.endSession();
    }

    res.status(200).json(updatedRouteResult);
  }
);

/**
 * @desc    Start a planned route (planned -> in_progress)
 * @route   PATCH /api/routes/:id/start
 * @access  Public
 */
export const startRoute = catchAsync(
  async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    const { id } = req.params;

    if (!mongoose.isValidObjectId(id)) {
      return next(new AppError(400, `Invalid route ID format: '${id}'`));
    }

    const session = await mongoose.startSession();
    let startedRouteResult: IRoute | null = null;

    try {
      await session.withTransaction(async () => {
        const route = await Route.findById(id).session(session);
        if (!route) {
          throw new AppError(404, `Route with ID '${id}' not found`);
        }

        if (route.status !== 'planned') {
          throw new AppError(
            400,
            `Only 'planned' routes can be started (current status: '${route.status}').`
          );
        }

        if (!route.stops || route.stops.length === 0) {
          throw new AppError(400, 'Cannot start a route with no stops.');
        }

        const deliveryIds = route.stops.map((s) => s.deliveryId);
        const [driver, vehicle, deliveries] = await Promise.all([
          Driver.findById(route.driverId).session(session),
          Vehicle.findById(route.vehicleId).session(session),
          Delivery.find({ _id: { $in: deliveryIds } }).session(session),
        ]);

        if (!driver || !driver.isActive || driver.status !== 'on_delivery') {
          throw new AppError(
            409,
            'Route driver is inactive or no longer assigned on delivery.'
          );
        }
        if (!vehicle || !vehicle.isActive || vehicle.status !== 'active') {
          throw new AppError(
            409,
            'Route vehicle is deactivated or no longer active on delivery.'
          );
        }

        if (deliveries.length !== deliveryIds.length) {
          throw new AppError(409, 'One or more deliveries on this route no longer exist.');
        }

        for (const delivery of deliveries) {
          if (delivery.status !== 'in_transit') {
            throw new AppError(
              409,
              `Delivery '${delivery.trackingCode}' is '${delivery.status}' instead of 'in_transit'.`
            );
          }
          if (
            String(delivery.driverId) !== String(route.driverId) ||
            String(delivery.vehicleId) !== String(route.vehicleId)
          ) {
            throw new AppError(
              409,
              `Delivery '${delivery.trackingCode}' assignment no longer matches this route's driver and vehicle.`
            );
          }
        }

        const startedRoute = await Route.findOneAndUpdate(
          { _id: route._id, status: 'planned' },
          { $set: { status: 'in_progress', startedAt: new Date() } },
          { returnDocument: 'after', session }
        );

        if (!startedRoute) {
          throw new AppError(
            409,
            `Route '${route.routeCode}' was started or modified concurrently.`
          );
        }

        startedRouteResult = sortRouteStops(startedRoute);
      });
    } finally {
      await session.endSession();
    }

    res.status(200).json(startedRouteResult);
  }
);

/**
 * @desc    Complete a stop on an in-progress route (marks delivery delivered, releases unused resources, completes route if all stops done)
 * @route   PATCH /api/routes/:id/stops/:deliveryId/complete
 * @access  Public
 */
export const completeRouteStop = catchAsync(
  async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    const { id, deliveryId } = req.params;

    if (!mongoose.isValidObjectId(id)) {
      return next(new AppError(400, `Invalid route ID format: '${id}'`));
    }
    if (!mongoose.isValidObjectId(deliveryId)) {
      return next(new AppError(400, `Invalid delivery ID format: '${deliveryId}'`));
    }

    const session = await mongoose.startSession();
    let updatedRouteResult: IRoute | null = null;
    let updatedDeliveryResult: InstanceType<typeof Delivery> | null = null;

    try {
      await session.withTransaction(async () => {
        const route = await Route.findById(id).session(session);
        if (!route) {
          throw new AppError(404, `Route with ID '${id}' not found`);
        }

        if (route.status !== 'in_progress') {
          throw new AppError(
            400,
            `Stops can only be completed on an 'in_progress' route (current status: '${route.status}').`
          );
        }

        const targetStop = route.stops.find(
          (s) => String(s.deliveryId) === deliveryId
        );
        if (!targetStop) {
          throw new AppError(
            404,
            `Delivery '${deliveryId}' does not belong to route '${route.routeCode}'.`
          );
        }

        if (targetStop.status === 'completed') {
          throw new AppError(
            400,
            `Stop for '${targetStop.trackingCode}' is already completed.`
          );
        }

        const delivery = await Delivery.findById(deliveryId).session(session);
        if (!delivery) {
          throw new AppError(404, `Delivery with ID '${deliveryId}' not found`);
        }

        if (delivery.status === 'cancelled' || delivery.status === 'delivered') {
          throw new AppError(
            400,
            `Cannot complete stop because delivery '${delivery.trackingCode}' is already '${delivery.status}'.`
          );
        }

        if (
          String(delivery.driverId) !== String(route.driverId) ||
          String(delivery.vehicleId) !== String(route.vehicleId)
        ) {
          throw new AppError(
            409,
            `Delivery '${delivery.trackingCode}' assignment is inconsistent with this route.`
          );
        }

        const completedAtNow = new Date();
        const updatedDelivery = await Delivery.findOneAndUpdate(
          {
            _id: delivery._id,
            status: { $nin: ['delivered', 'cancelled'] },
          },
          {
            $set: {
              status: 'delivered',
              deliveredAt: delivery.deliveredAt ?? completedAtNow,
              completedByDriver: delivery.driverId ?? route.driverId,
            },
          },
          { returnDocument: 'after', session }
        );

        if (!updatedDelivery) {
          throw new AppError(
            409,
            `Delivery '${delivery.trackingCode}' was transitioned concurrently.`
          );
        }

        await releaseAssignedResourcesIfUnused(
          updatedDelivery.driverId,
          updatedDelivery.vehicleId,
          updatedDelivery._id,
          session
        );

        const now = new Date();
        const allOtherStopsCompleted = route.stops.every(
          (s) => String(s.deliveryId) === deliveryId || s.status === 'completed'
        );

        const deliveryObjId = new mongoose.Types.ObjectId(String(deliveryId));
        const updatedRoute = await Route.findOneAndUpdate(
          {
            _id: route._id,
            status: 'in_progress',
            stops: {
              $elemMatch: {
                deliveryId: deliveryObjId,
                status: 'pending',
              },
            },
          },
          {
            $set: {
              'stops.$.status': 'completed',
              'stops.$.completedAt': now,
              ...(allOtherStopsCompleted
                ? { status: 'completed', completedAt: now }
                : {}),
            },
          },
          { returnDocument: 'after', session }
        );

        if (!updatedRoute) {
          throw new AppError(
            409,
            `Stop for '${targetStop.trackingCode}' was completed concurrently.`
          );
        }

        updatedRouteResult = sortRouteStops(updatedRoute);
        updatedDeliveryResult = updatedDelivery;
      });
    } finally {
      await session.endSession();
    }

    res.status(200).json({
      route: updatedRouteResult,
      delivery: updatedDeliveryResult,
    });
  }
);
