import { apiClient } from './client';
import type { Delivery, DeliveryStatus, Driver, PriorityLevel, Vehicle } from '../types/dashboard';
import { mapDriverResponse, type RawDriverResponse } from './driverApi';
import { mapVehicleResponse, type RawVehicleResponse } from './vehicleApi';

/**
 * Raw MongoDB delivery document structure returned by Express / Mongoose backend.
 */
export interface RawDeliveryResponse {
  _id: string;
  trackingCode: string;
  customerName: string;
  customerPhone: string;
  destinationAddress: string;
  destinationCity: string;
  driverId?: string | null;
  driverName?: string | null;
  vehicleId?: string | null;
  vehiclePlate?: string | null;
  status: DeliveryStatus;
  priority: PriorityLevel;
  eta: string;
  originalEta?: string | null;
  incidentDelayMinutes?: number;
  activeIncidentIds?: string[];
  manualDelayActive?: boolean;
  packagesCount: number;
  weightKg: number;
  notes?: string;
  createdAt: string;
  updatedAt?: string;
  __v?: number;
}

/**
 * Payload interface for creating a new delivery order.
 */
export interface CreateDeliveryInput {
  trackingCode: string;
  customerName: string;
  customerPhone: string;
  destinationAddress: string;
  destinationCity: string;
  status?: DeliveryStatus;
  priority?: PriorityLevel;
  eta: string;
  packagesCount: number;
  weightKg: number;
  notes?: string;
}

/**
 * Payload interface for partially updating an existing delivery order.
 */
export type UpdateDeliveryInput = Partial<CreateDeliveryInput>;

/**
 * Response payload returned when a delivery is deleted.
 */
export interface DeleteDeliveryResponse {
  message: string;
  id: string;
}

/**
 * Maps raw backend MongoDB document (`_id`, nullable fields) to the frontend `Delivery` interface.
 */
export const mapDeliveryResponse = (raw: RawDeliveryResponse): Delivery => ({
  id: raw._id,
  trackingCode: raw.trackingCode,
  customerName: raw.customerName,
  customerPhone: raw.customerPhone,
  destinationAddress: raw.destinationAddress,
  destinationCity: raw.destinationCity,
  driverId: raw.driverId ?? null,
  driverName: raw.driverName ?? null,
  vehicleId: raw.vehicleId ?? null,
  vehiclePlate: raw.vehiclePlate ?? null,
  status: raw.status,
  priority: raw.priority,
  eta: raw.eta,
  originalEta: raw.originalEta ?? null,
  incidentDelayMinutes: raw.incidentDelayMinutes ?? 0,
  activeIncidentIds: (raw.activeIncidentIds ?? []).map(String),
  manualDelayActive: raw.manualDelayActive ?? false,
  packagesCount: raw.packagesCount,
  weightKg: raw.weightKg,
  createdAt: raw.createdAt,
  notes: raw.notes,
});

/**
 * Fetch all deliveries from the backend.
 */
export async function getDeliveries(): Promise<Delivery[]> {
  const rawDeliveries = await apiClient.get<RawDeliveryResponse[]>('/api/deliveries');
  return rawDeliveries.map(mapDeliveryResponse);
}

/**
 * Fetch a single delivery by its unique identifier.
 */
export async function getDeliveryById(id: string): Promise<Delivery> {
  const rawDelivery = await apiClient.get<RawDeliveryResponse>(`/api/deliveries/${id}`);
  return mapDeliveryResponse(rawDelivery);
}

/**
 * Create a new delivery order on the backend.
 */
export async function createDelivery(data: CreateDeliveryInput): Promise<Delivery> {
  const createdRaw = await apiClient.post<RawDeliveryResponse>('/api/deliveries', data);
  return mapDeliveryResponse(createdRaw);
}

/**
 * Update an existing delivery order (partial update via PATCH).
 */
export async function updateDelivery(id: string, data: UpdateDeliveryInput): Promise<Delivery> {
  const updatedRaw = await apiClient.patch<RawDeliveryResponse>(`/api/deliveries/${id}`, data);
  return mapDeliveryResponse(updatedRaw);
}

/**
 * Delete a delivery order by ID.
 */
export async function deleteDelivery(id: string): Promise<DeleteDeliveryResponse> {
  return apiClient.delete<DeleteDeliveryResponse>(`/api/deliveries/${id}`);
}

export interface AssignDeliveryInput {
  driverId: string;
  vehicleId: string;
}

export interface AssignDeliveryResponse {
  delivery: Delivery;
  driver: Driver;
  vehicle: Vehicle;
}

export interface UnassignDeliveryResponse {
  delivery: Delivery;
}

/**
 * Assign an available driver and idle vehicle to an eligible delivery.
 */
export async function assignDelivery(
  id: string,
  data: AssignDeliveryInput
): Promise<AssignDeliveryResponse> {
  const res = await apiClient.post<{
    delivery: RawDeliveryResponse;
    driver: RawDriverResponse;
    vehicle: RawVehicleResponse;
  }>(`/api/deliveries/${id}/assign`, data);

  return {
    delivery: mapDeliveryResponse(res.delivery),
    driver: mapDriverResponse(res.driver),
    vehicle: mapVehicleResponse(res.vehicle),
  };
}

/**
 * Unassign driver and vehicle from a non-terminal delivery.
 */
export async function unassignDelivery(id: string): Promise<UnassignDeliveryResponse> {
  const res = await apiClient.post<{ delivery: RawDeliveryResponse }>(
    `/api/deliveries/${id}/unassign`
  );
  return {
    delivery: mapDeliveryResponse(res.delivery),
  };
}
