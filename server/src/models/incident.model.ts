import mongoose, { Schema, Document } from 'mongoose';

export type IncidentCategory =
  | 'Traffic Delay'
  | 'Customer Unavailable'
  | 'Vehicle Malfunction'
  | 'Address Error';

export type IncidentSeverity = 'low' | 'medium' | 'high';

export type IncidentStatus = 'open' | 'resolved';

export interface IIncident extends Document {
  deliveryId: mongoose.Types.ObjectId | null;
  trackingCode: string | null;
  routeId: mongoose.Types.ObjectId | null;
  routeCode: string | null;
  affectedDeliveryIds: mongoose.Types.ObjectId[];
  estimatedDelayMinutes: number;
  type: IncidentCategory;
  severity: IncidentSeverity;
  description: string;
  status: IncidentStatus;
  resolved: boolean;
  resolutionNotes?: string;
  resolvedAt: Date | null;
  reportedBy?: string | null;
  createdAt: Date;
  updatedAt: Date;
}

const incidentSchema = new Schema<IIncident>(
  {
    deliveryId: {
      type: Schema.Types.ObjectId,
      ref: 'Delivery',
      default: null,
    },
    trackingCode: {
      type: String,
      trim: true,
      uppercase: true,
      default: null,
    },
    routeId: {
      type: Schema.Types.ObjectId,
      ref: 'Route',
      default: null,
    },
    routeCode: {
      type: String,
      trim: true,
      uppercase: true,
      default: null,
    },
    affectedDeliveryIds: {
      type: [Schema.Types.ObjectId],
      ref: 'Delivery',
      default: [],
    },
    estimatedDelayMinutes: {
      type: Number,
      default: 0,
      min: 0,
    },
    type: {
      type: String,
      required: true,
      enum: [
        'Traffic Delay',
        'Customer Unavailable',
        'Vehicle Malfunction',
        'Address Error',
      ],
    },
    severity: {
      type: String,
      required: true,
      enum: ['low', 'medium', 'high'],
      default: 'medium',
    },
    description: {
      type: String,
      required: true,
      trim: true,
    },
    status: {
      type: String,
      required: true,
      enum: ['open', 'resolved'],
      default: 'open',
    },
    resolved: {
      type: Boolean,
      default: false,
    },
    resolutionNotes: {
      type: String,
      trim: true,
      default: '',
    },
    resolvedAt: {
      type: Date,
      default: null,
    },
    reportedBy: {
      type: String,
      trim: true,
      default: null,
    },
  },
  {
    timestamps: true,
  }
);

export const Incident = mongoose.model<IIncident>('Incident', incidentSchema);
