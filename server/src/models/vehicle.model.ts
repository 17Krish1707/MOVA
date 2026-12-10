import mongoose, { Schema, Document } from 'mongoose';

export type VehicleType = 'Electric Van' | 'Cargo Bike' | 'EV Truck' | 'Standard Van';
export type VehicleStatusType = 'active' | 'maintenance' | 'idle';

export interface IVehicle extends Document {
  plateNumber: string;
  type: VehicleType;
  capacityKg: number;
  fuelOrBatteryPercent: number;
  status: VehicleStatusType;
  assignedDriverName: string | null;
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
}

const vehicleSchema = new Schema<IVehicle>(
  {
    plateNumber: {
      type: String,
      required: true,
      trim: true,
      uppercase: true,
      unique: true,
    },
    type: {
      type: String,
      required: true,
      enum: ['Electric Van', 'Cargo Bike', 'EV Truck', 'Standard Van'],
      default: 'Electric Van',
    },
    capacityKg: {
      type: Number,
      required: true,
      min: 1,
    },
    fuelOrBatteryPercent: {
      type: Number,
      default: 100,
      min: 0,
      max: 100,
    },
    status: {
      type: String,
      required: true,
      enum: ['active', 'maintenance', 'idle'],
      default: 'active',
    },
    assignedDriverName: {
      type: String,
      trim: true,
      default: null,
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

export const Vehicle = mongoose.model<IVehicle>('Vehicle', vehicleSchema);
