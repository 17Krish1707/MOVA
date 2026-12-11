import mongoose, { Schema, Document } from 'mongoose';

export type RouteStatus = 'planned' | 'in_progress' | 'completed';
export type RouteStopStatus = 'pending' | 'completed';

export interface IRouteStop {
  deliveryId: mongoose.Types.ObjectId;
  sequence: number;
  status: RouteStopStatus;
  trackingCode: string;
  customerName: string;
  destinationAddress: string;
  destinationCity: string;
  completedAt: Date | null;
}

export interface IRoute extends Document {
  routeCode: string;
  driverId: mongoose.Types.ObjectId;
  driverName: string;
  vehicleId: mongoose.Types.ObjectId;
  vehiclePlate: string;
  stops: IRouteStop[];
  status: RouteStatus;
  startedAt: Date | null;
  completedAt: Date | null;
  createdAt: Date;
  updatedAt: Date;
}

const routeStopSchema = new Schema<IRouteStop>(
  {
    deliveryId: {
      type: Schema.Types.ObjectId,
      ref: 'Delivery',
      required: true,
    },
    sequence: {
      type: Number,
      required: true,
      min: 1,
    },
    status: {
      type: String,
      required: true,
      enum: ['pending', 'completed'],
      default: 'pending',
    },
    trackingCode: {
      type: String,
      required: true,
      trim: true,
      uppercase: true,
    },
    customerName: {
      type: String,
      required: true,
      trim: true,
    },
    destinationAddress: {
      type: String,
      required: true,
      trim: true,
    },
    destinationCity: {
      type: String,
      required: true,
      trim: true,
    },
    completedAt: {
      type: Date,
      default: null,
    },
  },
  { _id: false }
);

const routeSchema = new Schema<IRoute>(
  {
    routeCode: {
      type: String,
      required: true,
      trim: true,
      uppercase: true,
      unique: true,
    },
    driverId: {
      type: Schema.Types.ObjectId,
      ref: 'Driver',
      required: true,
    },
    driverName: {
      type: String,
      required: true,
      trim: true,
    },
    vehicleId: {
      type: Schema.Types.ObjectId,
      ref: 'Vehicle',
      required: true,
    },
    vehiclePlate: {
      type: String,
      required: true,
      trim: true,
      uppercase: true,
    },
    stops: {
      type: [routeStopSchema],
      required: true,
      validate: {
        validator: (val: IRouteStop[]) => Array.isArray(val) && val.length > 0,
        message: 'A route must contain at least one stop.',
      },
    },
    status: {
      type: String,
      required: true,
      enum: ['planned', 'in_progress', 'completed'],
      default: 'planned',
    },
    startedAt: {
      type: Date,
      default: null,
    },
    completedAt: {
      type: Date,
      default: null,
    },
  },
  {
    timestamps: true,
  }
);

export const Route = mongoose.model<IRoute>('Route', routeSchema);
