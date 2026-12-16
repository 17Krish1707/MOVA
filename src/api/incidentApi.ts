import { apiClient } from './client';
import type {
  Incident,
  IncidentCategory,
  IncidentSeverity,
  IncidentStatus,
} from '../types/dashboard';

export interface RawIncidentResponse {
  _id: string;
  deliveryId?: string | null;
  trackingCode?: string | null;
  routeId?: string | null;
  routeCode?: string | null;
  affectedDeliveryIds?: string[];
  estimatedDelayMinutes?: number;
  type: IncidentCategory;
  severity: IncidentSeverity;
  description: string;
  status: IncidentStatus;
  resolved: boolean;
  resolutionNotes?: string;
  resolvedAt?: string | null;
  reportedBy?: string | null;
  createdAt?: string;
  updatedAt?: string;
  __v?: number;
}

export interface CreateIncidentInput {
  deliveryId?: string | null;
  routeId?: string | null;
  estimatedDelayMinutes?: number;
  type: IncidentCategory;
  severity: IncidentSeverity;
  description: string;
}

export type UpdateIncidentInput = Partial<CreateIncidentInput>;

export interface ResolveIncidentInput {
  resolutionNotes?: string;
}

const formatIncidentTimestamp = (isoDate?: string): string => {
  if (!isoDate) return 'Just now';
  const d = new Date(isoDate);
  if (Number.isNaN(d.getTime())) return isoDate;
  return d.toLocaleString([], {
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
};

export const mapIncidentResponse = (raw: RawIncidentResponse): Incident => ({
  id: raw._id,
  deliveryId: raw.deliveryId ?? null,
  trackingCode: raw.trackingCode ?? null,
  routeId: raw.routeId ?? null,
  routeCode: raw.routeCode ?? null,
  affectedDeliveryIds: (raw.affectedDeliveryIds ?? []).map(String),
  estimatedDelayMinutes: raw.estimatedDelayMinutes ?? 0,
  type: raw.type,
  severity: raw.severity,
  description: raw.description,
  status: raw.status ?? (raw.resolved ? 'resolved' : 'open'),
  resolved: raw.resolved ?? raw.status === 'resolved',
  timestamp: formatIncidentTimestamp(raw.createdAt),
  resolutionNotes: raw.resolutionNotes,
  resolvedAt: raw.resolvedAt ?? null,
  reportedBy: raw.reportedBy ?? null,
  createdAt: raw.createdAt,
  updatedAt: raw.updatedAt,
});

export async function getIncidents(): Promise<Incident[]> {
  const rawIncidents = await apiClient.get<RawIncidentResponse[]>('/api/incidents');
  return rawIncidents.map(mapIncidentResponse);
}

export async function getIncidentById(id: string): Promise<Incident> {
  const rawIncident = await apiClient.get<RawIncidentResponse>(`/api/incidents/${id}`);
  return mapIncidentResponse(rawIncident);
}

export async function createIncident(data: CreateIncidentInput): Promise<Incident> {
  const createdRaw = await apiClient.post<RawIncidentResponse>('/api/incidents', data);
  return mapIncidentResponse(createdRaw);
}

export async function updateIncident(
  id: string,
  data: UpdateIncidentInput
): Promise<Incident> {
  const updatedRaw = await apiClient.patch<RawIncidentResponse>(`/api/incidents/${id}`, data);
  return mapIncidentResponse(updatedRaw);
}

export async function resolveIncident(
  id: string,
  data?: ResolveIncidentInput
): Promise<Incident> {
  const resolvedRaw = await apiClient.patch<RawIncidentResponse>(
    `/api/incidents/${id}/resolve`,
    data ?? {}
  );
  return mapIncidentResponse(resolvedRaw);
}
