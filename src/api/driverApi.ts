import { apiClient } from './client';
import type { Driver, DriverStatusType } from '../types/dashboard';

/**
 * Raw MongoDB driver document structure returned by Express / Mongoose backend.
 */
export interface RawDriverResponse {
  _id: string;
  name: string;
  avatar?: string;
  phone: string;
  status: DriverStatusType;
  vehicleId?: string;
  vehiclePlate: string;
  completedDeliveriesToday: number;
  rating: number;
  batteryPercent: number;
  currentLocationName: string;
  isActive: boolean;
  createdAt?: string;
  updatedAt?: string;
  __v?: number;
}

/**
 * Payload interface for creating a new driver.
 */
export interface CreateDriverInput {
  name: string;
  phone: string;
  avatar?: string;
  status?: DriverStatusType;
  vehicleId?: string;
  vehiclePlate: string;
  completedDeliveriesToday?: number;
  rating?: number;
  batteryPercent?: number;
  currentLocationName: string;
  isActive?: boolean;
}

/**
 * Payload interface for partially updating an existing driver.
 */
export type UpdateDriverInput = Partial<CreateDriverInput>;

/**
 * Maps raw backend MongoDB document (`_id`) to the frontend `Driver` interface.
 */
export const mapDriverResponse = (raw: RawDriverResponse): Driver => ({
  id: raw._id,
  name: raw.name,
  avatar: raw.avatar ?? '',
  phone: raw.phone,
  status: raw.status,
  vehicleId: raw.vehicleId ?? '',
  vehiclePlate: raw.vehiclePlate,
  completedDeliveriesToday: raw.completedDeliveriesToday ?? 0,
  rating: raw.rating ?? 5.0,
  batteryPercent: raw.batteryPercent ?? 100,
  currentLocationName: raw.currentLocationName,
  isActive: raw.isActive ?? true,
  createdAt: raw.createdAt,
  updatedAt: raw.updatedAt,
});

/**
 * Fetch all drivers from the backend.
 */
export async function getDrivers(): Promise<Driver[]> {
  const rawDrivers = await apiClient.get<RawDriverResponse[]>('/api/drivers');
  return rawDrivers.map(mapDriverResponse);
}

/**
 * Fetch a single driver by ID.
 */
export async function getDriverById(id: string): Promise<Driver> {
  const rawDriver = await apiClient.get<RawDriverResponse>(`/api/drivers/${id}`);
  return mapDriverResponse(rawDriver);
}

/**
 * Create a new driver on the backend.
 */
export async function createDriver(data: CreateDriverInput): Promise<Driver> {
  const createdRaw = await apiClient.post<RawDriverResponse>('/api/drivers', data);
  return mapDriverResponse(createdRaw);
}

/**
 * Update an existing driver (partial update via PATCH).
 */
export async function updateDriver(id: string, data: UpdateDriverInput): Promise<Driver> {
  const updatedRaw = await apiClient.patch<RawDriverResponse>(`/api/drivers/${id}`, data);
  return mapDriverResponse(updatedRaw);
}

/**
 * Soft-deactivate a driver (sets isActive=false and status='offline').
 */
export async function deactivateDriver(id: string): Promise<Driver> {
  const deactivatedRaw = await apiClient.patch<RawDriverResponse>(`/api/drivers/${id}/deactivate`);
  return mapDriverResponse(deactivatedRaw);
}
