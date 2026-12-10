import { apiClient } from './client';
import type { Vehicle, VehicleType, VehicleStatusType } from '../types/dashboard';

/**
 * Raw MongoDB vehicle document structure returned by Express / Mongoose backend.
 */
export interface RawVehicleResponse {
  _id: string;
  plateNumber: string;
  type: VehicleType;
  capacityKg: number;
  fuelOrBatteryPercent: number;
  status: VehicleStatusType;
  assignedDriverName?: string | null;
  isActive: boolean;
  createdAt?: string;
  updatedAt?: string;
  __v?: number;
}

/**
 * Payload interface for creating a new vehicle.
 */
export interface CreateVehicleInput {
  plateNumber: string;
  type: VehicleType;
  capacityKg: number;
  fuelOrBatteryPercent?: number;
  status?: VehicleStatusType;
  assignedDriverName?: string | null;
  isActive?: boolean;
}

/**
 * Payload interface for partially updating an existing vehicle.
 */
export type UpdateVehicleInput = Partial<CreateVehicleInput>;

/**
 * Maps raw backend MongoDB document (`_id`) to the frontend `Vehicle` interface.
 */
export const mapVehicleResponse = (raw: RawVehicleResponse): Vehicle => ({
  id: raw._id,
  plateNumber: raw.plateNumber,
  type: raw.type,
  capacityKg: raw.capacityKg,
  fuelOrBatteryPercent: raw.fuelOrBatteryPercent ?? 100,
  status: raw.status,
  assignedDriverName: raw.assignedDriverName ?? null,
  isActive: raw.isActive ?? true,
  createdAt: raw.createdAt,
  updatedAt: raw.updatedAt,
});

/**
 * Fetch all vehicles from the backend.
 */
export async function getVehicles(): Promise<Vehicle[]> {
  const rawVehicles = await apiClient.get<RawVehicleResponse[]>('/api/vehicles');
  return rawVehicles.map(mapVehicleResponse);
}

/**
 * Fetch a single vehicle by ID.
 */
export async function getVehicleById(id: string): Promise<Vehicle> {
  const rawVehicle = await apiClient.get<RawVehicleResponse>(`/api/vehicles/${id}`);
  return mapVehicleResponse(rawVehicle);
}

/**
 * Create a new vehicle on the backend.
 */
export async function createVehicle(data: CreateVehicleInput): Promise<Vehicle> {
  const createdRaw = await apiClient.post<RawVehicleResponse>('/api/vehicles', data);
  return mapVehicleResponse(createdRaw);
}

/**
 * Update an existing vehicle (partial update via PATCH).
 */
export async function updateVehicle(id: string, data: UpdateVehicleInput): Promise<Vehicle> {
  const updatedRaw = await apiClient.patch<RawVehicleResponse>(`/api/vehicles/${id}`, data);
  return mapVehicleResponse(updatedRaw);
}

/**
 * Soft-deactivate a vehicle (sets isActive=false and status='idle').
 */
export async function deactivateVehicle(id: string): Promise<Vehicle> {
  const deactivatedRaw = await apiClient.patch<RawVehicleResponse>(`/api/vehicles/${id}/deactivate`);
  return mapVehicleResponse(deactivatedRaw);
}
