import { Request, Response, NextFunction } from 'express';
import mongoose from 'mongoose';
import { Incident } from '../models/incident.model';
import { Delivery } from '../models/delivery.model';
import { AppError, catchAsync } from '../utils';

/**
 * @desc    Get all incidents (newest first)
 * @route   GET /api/incidents
 * @access  Public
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
 * @access  Public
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
 * @desc    Create a new incident (always starts open)
 * @route   POST /api/incidents
 * @access  Public
 */
export const createIncident = catchAsync(
  async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    const { deliveryId, type, severity, description } = req.body;

    let resolvedDeliveryId: mongoose.Types.ObjectId | null = null;
    let resolvedTrackingCode: string | null = null;

    if (deliveryId) {
      const delivery = await Delivery.findById(deliveryId);
      if (!delivery) {
        return next(new AppError(404, `Referenced delivery '${deliveryId}' not found`));
      }
      resolvedDeliveryId = delivery._id as mongoose.Types.ObjectId;
      resolvedTrackingCode = delivery.trackingCode;
    }

    const incident = new Incident({
      deliveryId: resolvedDeliveryId,
      trackingCode: resolvedTrackingCode,
      type,
      severity,
      description,
      status: 'open',
      resolved: false,
      resolvedAt: null,
    });

    const savedIncident = await incident.save();
    res.status(201).json(savedIncident);
  }
);

/**
 * @desc    Update an open incident
 * @route   PATCH /api/incidents/:id
 * @access  Public
 */
export const updateIncident = catchAsync(
  async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    const { id } = req.params;

    if (!mongoose.isValidObjectId(id)) {
      return next(new AppError(400, `Invalid incident ID format: '${id}'`));
    }

    const existing = await Incident.findById(id);
    if (!existing) {
      return next(new AppError(404, `Incident with ID '${id}' not found`));
    }

    if (existing.status === 'resolved' || existing.resolved) {
      return next(
        new AppError(400, 'Resolved incidents cannot be modified or reopened.')
      );
    }

    const updatePayload: Record<string, unknown> = { ...req.body };

    if (req.body.deliveryId !== undefined) {
      if (req.body.deliveryId === null) {
        updatePayload.deliveryId = null;
        updatePayload.trackingCode = null;
      } else {
        const delivery = await Delivery.findById(req.body.deliveryId);
        if (!delivery) {
          return next(
            new AppError(404, `Referenced delivery '${req.body.deliveryId}' not found`)
          );
        }
        updatePayload.deliveryId = delivery._id;
        updatePayload.trackingCode = delivery.trackingCode;
      }
    }

    const updatedIncident = await Incident.findOneAndUpdate(
      { _id: id, status: 'open', resolved: false },
      { $set: updatePayload },
      { returnDocument: 'after', runValidators: true }
    );

    if (!updatedIncident) {
      return next(
        new AppError(409, 'Incident was resolved concurrently and cannot be modified.')
      );
    }

    res.status(200).json(updatedIncident);
  }
);

/**
 * @desc    Resolve an open incident
 * @route   PATCH /api/incidents/:id/resolve
 * @access  Public
 */
export const resolveIncident = catchAsync(
  async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    const { id } = req.params;

    if (!mongoose.isValidObjectId(id)) {
      return next(new AppError(400, `Invalid incident ID format: '${id}'`));
    }

    const existing = await Incident.findById(id);
    if (!existing) {
      return next(new AppError(404, `Incident with ID '${id}' not found`));
    }

    if (existing.status === 'resolved' || existing.resolved) {
      return next(new AppError(400, 'Incident is already resolved.'));
    }

    const resolutionNotes =
      req.body && typeof req.body.resolutionNotes === 'string'
        ? req.body.resolutionNotes.trim()
        : undefined;

    const resolvedIncident = await Incident.findOneAndUpdate(
      { _id: id, status: 'open', resolved: false },
      {
        $set: {
          status: 'resolved',
          resolved: true,
          resolvedAt: new Date(),
          ...(resolutionNotes !== undefined ? { resolutionNotes } : {}),
        },
      },
      { returnDocument: 'after', runValidators: true }
    );

    if (!resolvedIncident) {
      return next(new AppError(409, 'Incident was already resolved concurrently.'));
    }

    res.status(200).json(resolvedIncident);
  }
);
