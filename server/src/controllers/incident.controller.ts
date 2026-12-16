import { Request, Response, NextFunction } from 'express';
import mongoose from 'mongoose';
import { Incident, type IIncident } from '../models/incident.model';
import { Delivery } from '../models/delivery.model';
import { Route } from '../models/route.model';
import {
  AppError,
  catchAsync,
  isTerminalDeliveryStatus,
  recalculateDeliveriesEta,
} from '../utils';

interface ResolvedTargets {
  deliveryId: mongoose.Types.ObjectId | null;
  trackingCode: string | null;
  routeId: mongoose.Types.ObjectId | null;
  routeCode: string | null;
  affectedDeliveryIds: mongoose.Types.ObjectId[];
}

const resolveIncidentTargets = async (
  scope: { deliveryId?: string | null; routeId?: string | null },
  session: mongoose.ClientSession
): Promise<ResolvedTargets> => {
  if (scope.deliveryId && scope.routeId) {
    throw new AppError(400, 'Specify either a delivery or a route, not both.');
  }

  if (scope.deliveryId) {
    const delivery = await Delivery.findById(scope.deliveryId).session(session);
    if (!delivery) {
      throw new AppError(404, `Referenced delivery '${scope.deliveryId}' not found`);
    }
    const eligible = !isTerminalDeliveryStatus(delivery.status);
    return {
      deliveryId: delivery._id as mongoose.Types.ObjectId,
      trackingCode: delivery.trackingCode,
      routeId: null,
      routeCode: null,
      affectedDeliveryIds: eligible ? [delivery._id as mongoose.Types.ObjectId] : [],
    };
  }

  if (scope.routeId) {
    const route = await Route.findById(scope.routeId).session(session);
    if (!route) {
      throw new AppError(404, `Referenced route '${scope.routeId}' not found`);
    }
    if (route.status === 'cancelled' || route.status === 'completed') {
      throw new AppError(
        400,
        `Cannot link an incident to ${route.status} route '${route.routeCode}'.`
      );
    }

    const pendingStopDeliveryIds = route.stops
      .filter((s) => s.status === 'pending')
      .map((s) => s.deliveryId);

    const eligibleDeliveries =
      pendingStopDeliveryIds.length > 0
        ? await Delivery.find({
            _id: { $in: pendingStopDeliveryIds },
            status: { $nin: ['delivered', 'cancelled'] },
          })
            .select('_id')
            .session(session)
        : [];

    return {
      deliveryId: null,
      trackingCode: null,
      routeId: route._id as mongoose.Types.ObjectId,
      routeCode: route.routeCode,
      affectedDeliveryIds: eligibleDeliveries.map((d) => d._id as mongoose.Types.ObjectId),
    };
  }

  return {
    deliveryId: null,
    trackingCode: null,
    routeId: null,
    routeCode: null,
    affectedDeliveryIds: [],
  };
};

/**
 * @desc    Get all incidents (newest first)
 * @route   GET /api/incidents
 * @access  Admin, Dispatcher, Demo, Viewer
 */
export const getIncidents = catchAsync(
  async (_req: Request, res: Response, _next: NextFunction): Promise<void> => {
    const incidents = await Incident.find().sort({ createdAt: -1 });
    res.status(200).json(incidents);
  }
);

/**
 * @desc    Get incident by ID
 * @route   GET /api/incidents/:id
 * @access  Admin, Dispatcher, Demo, Viewer
 */
export const getIncidentById = catchAsync(
  async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    const { id } = req.params;

    if (!mongoose.isValidObjectId(id)) {
      return next(new AppError(400, `Invalid incident ID format: '${id}'`));
    }

    const incident = await Incident.findById(id);
    if (!incident) {
      return next(new AppError(404, `Incident with ID '${id}' not found`));
    }

    res.status(200).json(incident);
  }
);

/**
 * @desc    Create a new incident and transactionally recalculate affected delivery ETAs
 * @route   POST /api/incidents
 * @access  Admin, Dispatcher, Demo
 */
export const createIncident = catchAsync(
  async (req: Request, res: Response, _next: NextFunction): Promise<void> => {
    const { deliveryId, routeId, estimatedDelayMinutes = 0, type, severity, description } = req.body;
    const reportedBy = req.user?.email ?? 'dispatcher';

    const session = await mongoose.startSession();
    let savedIncidentResult: IIncident | null = null;

    try {
      await session.withTransaction(async () => {
        const targets = await resolveIncidentTargets({ deliveryId, routeId }, session);

        const incident = new Incident({
          deliveryId: targets.deliveryId,
          trackingCode: targets.trackingCode,
          routeId: targets.routeId,
          routeCode: targets.routeCode,
          affectedDeliveryIds: targets.affectedDeliveryIds,
          estimatedDelayMinutes,
          type,
          severity,
          description,
          status: 'open',
          resolved: false,
          resolvedAt: null,
          reportedBy,
        });

        const savedIncident = await incident.save({ session });
        if (targets.affectedDeliveryIds.length > 0) {
          await recalculateDeliveriesEta(targets.affectedDeliveryIds, session);
        }

        savedIncidentResult = savedIncident;
      });
    } finally {
      await session.endSession();
    }

    res.status(201).json(savedIncidentResult);
  }
);

/**
 * @desc    Update an open incident and transactionally recalculate old and new affected delivery ETAs
 * @route   PATCH /api/incidents/:id
 * @access  Admin, Dispatcher, Demo
 */
export const updateIncident = catchAsync(
  async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    const { id } = req.params;

    if (!mongoose.isValidObjectId(id)) {
      return next(new AppError(400, `Invalid incident ID format: '${id}'`));
    }

    const session = await mongoose.startSession();
    let updatedIncidentResult: IIncident | null = null;

    try {
      await session.withTransaction(async () => {
        const existing = await Incident.findById(id).session(session);
        if (!existing) {
          throw new AppError(404, `Incident with ID '${id}' not found`);
        }

        if (existing.status === 'resolved' || existing.resolved) {
          throw new AppError(400, 'Resolved incidents cannot be modified or reopened.');
        }

        const previousAffectedIds: mongoose.Types.ObjectId[] = [
          ...(existing.affectedDeliveryIds || []),
          ...(existing.deliveryId ? [existing.deliveryId] : []),
        ];

        const updatePayload: Record<string, unknown> = { ...req.body };

        const scopeChanged =
          req.body.deliveryId !== undefined || req.body.routeId !== undefined;

        let newAffectedIds: mongoose.Types.ObjectId[] = previousAffectedIds;

        if (scopeChanged) {
          const nextDeliveryId =
            req.body.deliveryId !== undefined
              ? req.body.deliveryId
              : req.body.routeId
              ? null
              : existing.deliveryId
              ? String(existing.deliveryId)
              : null;
          const nextRouteId =
            req.body.routeId !== undefined
              ? req.body.routeId
              : req.body.deliveryId
              ? null
              : existing.routeId
              ? String(existing.routeId)
              : null;

          const targets = await resolveIncidentTargets(
            { deliveryId: nextDeliveryId, routeId: nextRouteId },
            session
          );

          updatePayload.deliveryId = targets.deliveryId;
          updatePayload.trackingCode = targets.trackingCode;
          updatePayload.routeId = targets.routeId;
          updatePayload.routeCode = targets.routeCode;
          updatePayload.affectedDeliveryIds = targets.affectedDeliveryIds;
          newAffectedIds = targets.affectedDeliveryIds;
        }

        const updatedIncident = await Incident.findOneAndUpdate(
          { _id: id, status: 'open', resolved: false },
          { $set: updatePayload },
          { returnDocument: 'after', runValidators: true, session }
        );

        if (!updatedIncident) {
          throw new AppError(
            409,
            'Incident was resolved concurrently and cannot be modified.'
          );
        }

        const allIdsToRecalculate = [...previousAffectedIds, ...newAffectedIds];
        if (allIdsToRecalculate.length > 0) {
          await recalculateDeliveriesEta(allIdsToRecalculate, session);
        }

        updatedIncidentResult = updatedIncident;
      });
    } finally {
      await session.endSession();
    }

    res.status(200).json(updatedIncidentResult);
  }
);

/**
 * @desc    Resolve an open incident and transactionally remove its ETA delay contribution
 * @route   PATCH /api/incidents/:id/resolve
 * @access  Admin, Dispatcher, Demo
 */
export const resolveIncident = catchAsync(
  async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    const { id } = req.params;

    if (!mongoose.isValidObjectId(id)) {
      return next(new AppError(400, `Invalid incident ID format: '${id}'`));
    }

    const session = await mongoose.startSession();
    let resolvedIncidentResult: IIncident | null = null;

    try {
      await session.withTransaction(async () => {
        const existing = await Incident.findById(id).session(session);
        if (!existing) {
          throw new AppError(404, `Incident with ID '${id}' not found`);
        }

        if (existing.status === 'resolved' || existing.resolved) {
          throw new AppError(400, 'Incident is already resolved.');
        }

        const resolvedAt = new Date();
        const resolutionNotes =
          typeof req.body?.resolutionNotes === 'string'
            ? req.body.resolutionNotes.trim()
            : existing.resolutionNotes || '';

        const resolvedIncident = await Incident.findOneAndUpdate(
          { _id: id, status: 'open', resolved: false },
          {
            $set: {
              status: 'resolved',
              resolved: true,
              resolvedAt,
              resolutionNotes,
            },
          },
          { returnDocument: 'after', runValidators: true, session }
        );

        if (!resolvedIncident) {
          throw new AppError(409, 'Incident was already resolved concurrently.');
        }

        const affectedIds: mongoose.Types.ObjectId[] = [
          ...(existing.affectedDeliveryIds || []),
          ...(existing.deliveryId ? [existing.deliveryId] : []),
        ];
        if (affectedIds.length > 0) {
          await recalculateDeliveriesEta(affectedIds, session);
        }

        resolvedIncidentResult = resolvedIncident;
      });
    } finally {
      await session.endSession();
    }

    res.status(200).json(resolvedIncidentResult);
  }
);
