import mongoose, { Schema, Document } from 'mongoose';

export type DriverStatusType = 'available' | 'on_delivery' | 'resting' | 'offline';

export interface IDriver extends Document {
  name: string;
  avatar: string;
  phone: string;
  status: DriverStatusType;
  vehicleId: string;
  vehiclePlate: string;
  completedDeliveriesToday: number;
  rating: number;
  batteryPercent: number;
  currentLocationName: string;
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
}

const driverSchema = new Schema<IDriver>(
  {
    name: {
      type: String,
      required: true,
      trim: true,
    },
    avatar: {
      type: String,
      trim: true,
      default: '',
    },
    phone: {
      type: String,
      required: true,
      trim: true,
      unique: true,
    },
    status: {
      type: String,
      required: true,
      enum: ['available', 'on_delivery', 'resting', 'offline'],
      default: 'available',
    },
    vehicleId: {
      type: String,
      trim: true,
      default: '',
    },
    vehiclePlate: {
      type: String,
      required: true,
      trim: true,
      uppercase: true,
    },
    completedDeliveriesToday: {
      type: Number,
      default: 0,
      min: 0,
    },
    rating: {
      type: Number,
      default: 5.0,
      min: 0,
      max: 5,
    },
    batteryPercent: {
      type: Number,
      default: 100,
      min: 0,
      max: 100,
    },
    currentLocationName: {
      type: String,
      required: true,
      trim: true,
    },
    isActive: {
      type: Boolean,
      default: true,
    },
  },
  {
    timestamps: true,
  }
);

export const Driver = mongoose.model<IDriver>('Driver', driverSchema);
