import { apiClient } from './client';
import type { Delivery, Route, RouteStatus, RouteStop } from '../types/dashboard';
import { mapDeliveryResponse, type RawDeliveryResponse } from './deliveryApi';

export interface RawRouteStopResponse {
  deliveryId: string;
  sequence: number;
  status: 'pending' | 'completed' | 'skipped';
  trackingCode: string;
  customerName: string;
  destinationAddress: string;
  destinationCity: string;
  completedAt?: string | null;
  skipReason?: string | null;
  skippedAt?: string | null;
  skippedBy?: string | null;
}

export interface RawRouteResponse {
  _id: string;
  routeCode: string;
  driverId: string;
  driverName: string;
  vehicleId: string;
  vehiclePlate: string;
  stops: RawRouteStopResponse[];
  status: RouteStatus;
  startedAt?: string | null;
  completedAt?: string | null;
  cancelledAt?: string | null;
  cancellationReason?: string | null;
  createdAt?: string;
  updatedAt?: string;
  __v?: number;
}

export interface CreateRouteInput {
  routeCode: string;
  driverId: string;
  vehicleId: string;
  deliveryIds: string[];
}

export interface CompleteRouteStopResponse {
  route: Route;
  delivery: Delivery;
}

export const mapRouteResponse = (raw: RawRouteResponse): Route => {
  const stops: RouteStop[] = [...(raw.stops || [])]
    .sort((a, b) => a.sequence - b.sequence)
    .map((s) => ({
      deliveryId: String(s.deliveryId),
      sequence: s.sequence,
      status: s.status,
      trackingCode: s.trackingCode,
      customerName: s.customerName,
      destinationAddress: s.destinationAddress,
      destinationCity: s.destinationCity,
      completedAt: s.completedAt ?? null,
      skipReason: s.skipReason ?? null,
      skippedAt: s.skippedAt ?? null,
      skippedBy: s.skippedBy ?? null,
    }));

  const completedStops = stops.filter((s) => s.status === 'completed').length;
  const skippedStops = stops.filter((s) => s.status === 'skipped').length;

  return {
    id: raw._id,
    routeCode: raw.routeCode,
    driverId: String(raw.driverId),
    driverName: raw.driverName,
    vehicleId: String(raw.vehicleId),
    vehiclePlate: raw.vehiclePlate,
    stops,
    totalStops: stops.length,
    completedStops,
    skippedStops,
    status: raw.status,
    startedAt: raw.startedAt ?? null,
    completedAt: raw.completedAt ?? null,
    cancelledAt: raw.cancelledAt ?? null,
    cancellationReason: raw.cancellationReason ?? null,
    createdAt: raw.createdAt,
    updatedAt: raw.updatedAt,
  };
};

export async function getRoutes(): Promise<Route[]> {
  const rawRoutes = await apiClient.get<RawRouteResponse[]>('/api/routes');
  return rawRoutes.map(mapRouteResponse);
}

export async function getRouteById(id: string): Promise<Route> {
  const rawRoute = await apiClient.get<RawRouteResponse>(`/api/routes/${id}`);
  return mapRouteResponse(rawRoute);
}

export async function createRoute(data: CreateRouteInput): Promise<Route> {
  const createdRaw = await apiClient.post<RawRouteResponse>('/api/routes', data);
  return mapRouteResponse(createdRaw);
}

export async function reorderRouteStops(
  id: string,
  deliveryIds: string[]
): Promise<Route> {
  const updatedRaw = await apiClient.patch<RawRouteResponse>(
    `/api/routes/${id}/stops/reorder`,
    { deliveryIds }
  );
  return mapRouteResponse(updatedRaw);
}

export async function startRoute(id: string): Promise<Route> {
  const startedRaw = await apiClient.patch<RawRouteResponse>(`/api/routes/${id}/start`);
  return mapRouteResponse(startedRaw);
}

export async function completeRouteStop(
  id: string,
  deliveryId: string
): Promise<CompleteRouteStopResponse> {
  const res = await apiClient.patch<{
    route: RawRouteResponse;
    delivery: RawDeliveryResponse;
  }>(`/api/routes/${id}/stops/${deliveryId}/complete`);

  return {
    route: mapRouteResponse(res.route),
    delivery: mapDeliveryResponse(res.delivery),
  };
}

export async function skipRouteStop(
  id: string,
  deliveryId: string,
  reason?: string
): Promise<CompleteRouteStopResponse> {
  const res = await apiClient.patch<{
    route: RawRouteResponse;
    delivery: RawDeliveryResponse;
  }>(`/api/routes/${id}/stops/${deliveryId}/skip`, reason ? { reason } : {});

  return {
    route: mapRouteResponse(res.route),
    delivery: mapDeliveryResponse(res.delivery),
  };
}

export async function cancelRoute(id: string, reason?: string): Promise<Route> {
  const cancelledRaw = await apiClient.patch<RawRouteResponse>(
    `/api/routes/${id}/cancel`,
    reason ? { reason } : {}
  );
  return mapRouteResponse(cancelledRaw);
}
