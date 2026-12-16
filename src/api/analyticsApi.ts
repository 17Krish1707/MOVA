import { apiClient } from './client';
import type {
  DeliveryStatus,
  DriverStatusType,
  IncidentCategory,
  IncidentSeverity,
  PriorityLevel,
  RouteStatus,
  VehicleStatusType,
  VehicleType,
} from '../types/dashboard';

export type AnalyticsRange = '7d' | '30d' | '90d' | 'all';

export interface DailyCreatedVolumePoint {
  date: string;
  count: number;
}

export interface DriverPerformanceItem {
  driverId: string;
  driverName: string;
  deliveredCount: number;
}

export interface VehicleUtilizationItem {
  vehicleId: string;
  vehiclePlate: string;
  deliveredCount: number;
  activeCount: number;
}

export interface OperationalAnalytics {
  range: AnalyticsRange;
  dateRangeStartUTC: string | null;
  timezone: 'UTC';
  generatedAt: string;
  deliveries: {
    total: number;
    totalNonCancelled: number;
    byStatus: Record<DeliveryStatus, number>;
    byPriority: Record<PriorityLevel, number>;
    completionRate: number;
    totalPackages: number;
    totalWeightKg: number;
    incidentDelayedCount?: number;
    dailyVolume: DailyCreatedVolumePoint[];
  };
  fleet: {
    drivers: {
      total: number;
      active: number;
      deactivated: number;
      byStatus: Record<DriverStatusType, number>;
      topPerformers: DriverPerformanceItem[];
    };
    vehicles: {
      total: number;
      active: number;
      deactivated: number;
      byStatus: Record<VehicleStatusType, number>;
      byType: Record<VehicleType, number>;
      utilization: VehicleUtilizationItem[];
    };
  };
  routes: {
    total: number;
    byStatus: Record<RouteStatus, number>;
    totalStops: number;
    completedStops: number;
    skippedStops?: number;
    eligibleStops?: number;
    stopCompletionRate: number;
    avgDurationMinutes: number | null;
  };
  incidents: {
    total: number;
    open: number;
    resolved: number;
    openDelayMinutes?: number;
    resolutionRate: number;
    bySeverity: Record<IncidentSeverity, number>;
    byCategory: Record<IncidentCategory, number>;
    avgResolutionMinutes: number | null;
  };
}

export async function getOperationalAnalytics(
  range: AnalyticsRange = '30d'
): Promise<OperationalAnalytics> {
  return apiClient.get<OperationalAnalytics>(`/api/analytics?range=${range}`);
}
