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

        const delayedIds = orderedDeliveries
          .filter(
            (d) => Boolean(d.manualDelayActive) || (d.incidentDelayMinutes ?? 0) > 0
          )
          .map((d) => d._id);
        const nonDelayedIds = orderedDeliveries
          .filter(
            (d) => !d.manualDelayActive && (d.incidentDelayMinutes ?? 0) === 0
          )
          .map((d) => d._id);

        let modifiedTotal = 0;
        if (nonDelayedIds.length > 0) {
          const r1 = await Delivery.updateMany(
            {
              _id: { $in: nonDelayedIds },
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
          modifiedTotal += r1.modifiedCount;
        }
        if (delayedIds.length > 0) {
          const r2 = await Delivery.updateMany(
            {
              _id: { $in: delayedIds },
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
                status: 'delayed',
              },
            },
            { session }
          );
          modifiedTotal += r2.modifiedCount;
        }

        if (modifiedTotal !== deliveryIds.length) {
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
          skipReason: null,
          skippedAt: null,
          skippedBy: null,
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

        const pendingStops = route.stops.filter((s) => s.status === 'pending');
        const skippedStops = route.stops.filter((s) => s.status === 'skipped');

        if (pendingStops.length === 0) {
          throw new AppError(400, 'Cannot reorder a route with no pending stops.');
        }

        const isPendingOnlyReorder = orderedDeliveryIds.length === pendingStops.length;
        const isFullReorder = orderedDeliveryIds.length === route.stops.length;

        if (!isPendingOnlyReorder && !isFullReorder) {
          throw new AppError(
            400,
            `Expected ${pendingStops.length} pending delivery ID(s) (or all ${route.stops.length} stop IDs) for reorder, but received ${orderedDeliveryIds.length}.`
          );
        }

        const stopByDeliveryId = new Map(
          route.stops.map((stop) => [String(stop.deliveryId), stop])
        );

        let reorderedStops: IRouteStop[];
        if (isPendingOnlyReorder) {
          const pendingById = new Map(pendingStops.map((s) => [String(s.deliveryId), s]));
          const reorderedPending = orderedDeliveryIds.map((delId, index) => {
            const existingStop = pendingById.get(delId);
            if (!existingStop) {
              throw new AppError(
                400,
                `Delivery ID '${delId}' is not a pending stop on route '${route.routeCode}'.`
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
              skipReason: existingStop.skipReason ?? null,
              skippedAt: existingStop.skippedAt ?? null,
              skippedBy: existingStop.skippedBy ?? null,
            };
          });
          const renumberedSkipped = skippedStops.map((existingStop, idx) => ({
            deliveryId: existingStop.deliveryId,
            sequence: reorderedPending.length + idx + 1,
            status: existingStop.status,
            trackingCode: existingStop.trackingCode,
            customerName: existingStop.customerName,
            destinationAddress: existingStop.destinationAddress,
            destinationCity: existingStop.destinationCity,
            completedAt: existingStop.completedAt,
            skipReason: existingStop.skipReason ?? null,
            skippedAt: existingStop.skippedAt ?? null,
            skippedBy: existingStop.skippedBy ?? null,
          }));
          reorderedStops = [...reorderedPending, ...renumberedSkipped];
        } else {
          reorderedStops = orderedDeliveryIds.map((delId, index) => {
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
              skipReason: existingStop.skipReason ?? null,
              skippedAt: existingStop.skippedAt ?? null,
              skippedBy: existingStop.skippedBy ?? null,
            };
          });
        }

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

        const pendingStops = (route.stops || []).filter((s) => s.status === 'pending');
        if (pendingStops.length === 0) {
          throw new AppError(400, 'Cannot start a route with no pending stops.');
        }

        const deliveryIds = pendingStops.map((s) => s.deliveryId);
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
          throw new AppError(409, 'One or more pending deliveries on this route no longer exist.');
        }

        for (const delivery of deliveries) {
          if (delivery.status !== 'in_transit' && delivery.status !== 'delayed') {
            throw new AppError(
              409,
              `Delivery '${delivery.trackingCode}' is '${delivery.status}' instead of 'in_transit' or 'delayed'.`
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

        if (targetStop.status !== 'pending') {
          throw new AppError(
            400,
            `Stop for '${targetStop.trackingCode}' is '${targetStop.status}' and cannot be completed.`
          );
        }

        const earlierPendingStop = route.stops.find(
          (s) => s.sequence < targetStop.sequence && s.status === 'pending'
        );
        if (earlierPendingStop) {
          throw new AppError(
            409,
            `Stop #${targetStop.sequence} ('${targetStop.trackingCode}') cannot be completed before earlier pending stop #${earlierPendingStop.sequence} ('${earlierPendingStop.trackingCode}'). Skip the earlier stop first if needed.`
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
              incidentDelayMinutes: 0,
              activeIncidentIds: [],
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

        const now = new Date();
        const allOtherStopsResolved = route.stops.every(
          (s) =>
            String(s.deliveryId) === deliveryId ||
            s.status === 'completed' ||
            s.status === 'skipped'
        );

        await releaseAssignedResourcesIfUnused(
          updatedDelivery.driverId,
          updatedDelivery.vehicleId,
          updatedDelivery._id,
          session,
          allOtherStopsResolved ? (route._id as mongoose.Types.ObjectId) : null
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
              ...(allOtherStopsResolved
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

/**
 * @desc    Skip a pending stop on a planned or in-progress route (unassigns the delivery unless terminal, closes route if no pending stops remain)
 * @route   PATCH /api/routes/:id/stops/:deliveryId/skip
 * @access  Admin, Dispatcher, Demo
 */
export const skipRouteStop = catchAsync(
  async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    const { id, deliveryId } = req.params;
    const reason = (req.body?.reason as string | undefined)?.trim() || 'Skipped by dispatcher';
    const actor = req.user?.email ?? 'dispatcher';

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

        if (route.status !== 'planned' && route.status !== 'in_progress') {
          throw new AppError(
            400,
            `Stops can only be skipped on 'planned' or 'in_progress' routes (current status: '${route.status}').`
          );
        }

        const targetStop = route.stops.find((s) => String(s.deliveryId) === deliveryId);
        if (!targetStop) {
          throw new AppError(404, `Delivery '${deliveryId}' does not belong to route '${route.routeCode}'.`);
        }

        if (targetStop.status !== 'pending') {
          throw new AppError(
            400,
            `Stop for '${targetStop.trackingCode}' is already '${targetStop.status}' and cannot be skipped.`
          );
        }

        const delivery = await Delivery.findById(deliveryId).session(session);
        if (delivery && delivery.status !== 'delivered' && delivery.status !== 'cancelled') {
          const nextStatus = (delivery.incidentDelayMinutes ?? 0) > 0 ? 'delayed' : 'pending';
          updatedDeliveryResult = await Delivery.findByIdAndUpdate(
            delivery._id,
            {
              $set: {
                driverId: null,
                driverName: null,
                vehicleId: null,
                vehiclePlate: null,
                status: nextStatus,
              },
            },
            { returnDocument: 'after', session }
          );
        } else {
          updatedDeliveryResult = delivery;
        }

        const now = new Date();
        const allOtherResolved = route.stops.every(
          (s) =>
            String(s.deliveryId) === deliveryId ||
            s.status === 'completed' ||
            s.status === 'skipped'
        );
        const anyCompleted = route.stops.some((s) => s.status === 'completed');

        const routeSet: Record<string, unknown> = {
          'stops.$.status': 'skipped',
          'stops.$.skipReason': reason,
          'stops.$.skippedAt': now,
          'stops.$.skippedBy': actor,
        };

        if (allOtherResolved) {
          if (anyCompleted) {
            routeSet.status = 'completed';
            routeSet.completedAt = now;
          } else {
            routeSet.status = 'cancelled';
            routeSet.cancelledAt = now;
            routeSet.cancellationReason = reason;
          }
        }

        const deliveryObjId = new mongoose.Types.ObjectId(String(deliveryId));
        const updatedRoute = await Route.findOneAndUpdate(
          {
            _id: route._id,
            status: { $in: ['planned', 'in_progress'] },
            stops: { $elemMatch: { deliveryId: deliveryObjId, status: 'pending' } },
          },
          { $set: routeSet },
          { returnDocument: 'after', session }
        );

        if (!updatedRoute) {
          throw new AppError(409, `Stop for '${targetStop.trackingCode}' was modified concurrently.`);
        }

        await releaseAssignedResourcesIfUnused(
          route.driverId,
          route.vehicleId,
          String(deliveryId),
          session,
          allOtherResolved ? (route._id as mongoose.Types.ObjectId) : null
        );

        updatedRouteResult = sortRouteStops(updatedRoute);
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

/**
 * @desc    Cancel a planned or in-progress route, mark pending stops skipped, unassign non-terminal deliveries, and release resources
 * @route   PATCH /api/routes/:id/cancel
 * @access  Admin, Dispatcher, Demo
 */
export const cancelRoute = catchAsync(
  async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    const { id } = req.params;
    const reason = (req.body?.reason as string | undefined)?.trim() || 'Cancelled by dispatcher';
    const actor = req.user?.email ?? 'dispatcher';

    if (!mongoose.isValidObjectId(id)) {
      return next(new AppError(400, `Invalid route ID format: '${id}'`));
    }

    const session = await mongoose.startSession();
    let cancelledRouteResult: IRoute | null = null;

    try {
      await session.withTransaction(async () => {
        const route = await Route.findById(id).session(session);
        if (!route) {
          throw new AppError(404, `Route with ID '${id}' not found`);
        }

        if (route.status !== 'planned' && route.status !== 'in_progress') {
          throw new AppError(
            400,
            `Only 'planned' or 'in_progress' routes can be cancelled (current status: '${route.status}').`
          );
        }

        const now = new Date();
        const pendingDeliveryIds = route.stops
          .filter((s) => s.status === 'pending')
          .map((s) => s.deliveryId);

        if (pendingDeliveryIds.length > 0) {
          const pendingDeliveries = await Delivery.find({
            _id: { $in: pendingDeliveryIds },
            status: { $nin: ['delivered', 'cancelled'] },
          }).session(session);

          for (const d of pendingDeliveries) {
            const nextStatus = (d.incidentDelayMinutes ?? 0) > 0 ? 'delayed' : 'pending';
            await Delivery.findByIdAndUpdate(
              d._id,
              {
                $set: {
                  driverId: null,
                  driverName: null,
                  vehicleId: null,
                  vehiclePlate: null,
                  status: nextStatus,
                },
              },
              { session }
            );
          }
        }

        const updatedStops: IRouteStop[] = route.stops.map((s) =>
          s.status === 'pending'
            ? {
                deliveryId: s.deliveryId,
                sequence: s.sequence,
                status: 'skipped',
                trackingCode: s.trackingCode,
                customerName: s.customerName,
                destinationAddress: s.destinationAddress,
                destinationCity: s.destinationCity,
                completedAt: s.completedAt,
                skipReason: reason,
                skippedAt: now,
                skippedBy: actor,
              }
            : s
        );

        const cancelledRoute = await Route.findOneAndUpdate(
          { _id: route._id, status: { $in: ['planned', 'in_progress'] } },
          {
            $set: {
              stops: updatedStops,
              status: 'cancelled',
              cancelledAt: now,
              cancellationReason: reason,
            },
          },
          { returnDocument: 'after', session }
        );

        if (!cancelledRoute) {
          throw new AppError(409, `Route '${route.routeCode}' was modified concurrently.`);
        }

        await releaseAssignedResourcesIfUnused(
          route.driverId,
          route.vehicleId,
          null,
          session,
          route._id as mongoose.Types.ObjectId
        );

        cancelledRouteResult = sortRouteStops(cancelledRoute);
      });
    } finally {
      await session.endSession();
    }

    res.status(200).json(cancelledRouteResult);
  }
);
