import mongoose, { Schema, Document } from 'mongoose';

export interface IDelivery extends Document {
  trackingCode: string;
  customerName: string;
  customerPhone: string;
  destinationAddress: string;
  destinationCity: string;
  driverId?: mongoose.Types.ObjectId | string | null;
  driverName?: string | null;
  vehicleId?: mongoose.Types.ObjectId | string | null;
  vehiclePlate?: string | null;
  deliveredAt?: Date | null;
  completedByDriver?: mongoose.Types.ObjectId | string | null;
  status: 'pending' | 'in_transit' | 'delayed' | 'delivered' | 'cancelled';
  priority: 'low' | 'normal' | 'high' | 'urgent';
  eta: Date;
  originalEta?: Date | null;
  incidentDelayMinutes: number;
  activeIncidentIds: mongoose.Types.ObjectId[];
  manualDelayActive: boolean;
  packagesCount: number;
  weightKg: number;
  notes?: string;
  createdAt: Date;
  updatedAt: Date;
}

const deliverySchema = new Schema<IDelivery>(
  {
    trackingCode: {
      type: String,
      required: true,
      uppercase: true,
      trim: true,
    },
    customerName: {
      type: String,
      required: true,
      trim: true,
    },
    customerPhone: {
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
    driverId: {
      type: Schema.Types.ObjectId,
      ref: 'Driver',
      default: null,
    },
    driverName: {
      type: String,
      default: null,
    },
    vehicleId: {
      type: Schema.Types.ObjectId,
      ref: 'Vehicle',
      default: null,
    },
    vehiclePlate: {
      type: String,
      default: null,
    },
    deliveredAt: {
      type: Date,
      default: null,
    },
    completedByDriver: {
      type: Schema.Types.ObjectId,
      ref: 'Driver',
      default: null,
    },
    status: {
      type: String,
      required: true,
      enum: ['pending', 'in_transit', 'delayed', 'delivered', 'cancelled'],
      default: 'pending',
    },
    priority: {
      type: String,
      enum: ['low', 'normal', 'high', 'urgent'],
      default: 'normal',
    },
    eta: {
      type: Date,
      required: true,
    },
    originalEta: {
      type: Date,
      default: null,
    },
    incidentDelayMinutes: {
      type: Number,
      default: 0,
      min: 0,
    },
    activeIncidentIds: {
      type: [Schema.Types.ObjectId],
      ref: 'Incident',
      default: [],
    },
    manualDelayActive: {
      type: Boolean,
      default: false,
    },
    packagesCount: {
      type: Number,
      required: true,
      min: 1,
    },
    weightKg: {
      type: Number,
      required: true,
      min: 0,
    },
    notes: {
      type: String,
      trim: true,
    },
  },
  {
    timestamps: true,
    autoIndex: false, // Controlled index creation after safety validation check
  }
);

deliverySchema.index(
  { trackingCode: 1 },
  {
    unique: true,
    name: 'trackingCode_unique',
  }
);

export const Delivery = mongoose.model<IDelivery>('Delivery', deliverySchema);
