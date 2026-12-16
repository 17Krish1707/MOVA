export type DeliveryStatus = 'pending' | 'in_transit' | 'delayed' | 'delivered' | 'cancelled';

export type PriorityLevel = 'low' | 'normal' | 'high' | 'urgent';

export interface Delivery {
  id: string;
  trackingCode: string;
  customerName: string;
  customerPhone: string;
  destinationAddress: string;
  destinationCity: string;
  driverId: string | null;
  driverName: string | null;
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
  createdAt: string;
  notes?: string;
}

export type DriverStatusType = 'available' | 'on_delivery' | 'resting' | 'offline';

export interface Driver {
  id: string;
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
  createdAt?: string;
  updatedAt?: string;
}

export type VehicleType = 'Electric Van' | 'Cargo Bike' | 'EV Truck' | 'Standard Van';

export type VehicleStatusType = 'active' | 'maintenance' | 'idle';

export interface Vehicle {
  id: string;
  plateNumber: string;
  type: VehicleType;
  capacityKg: number;
  fuelOrBatteryPercent: number;
  status: VehicleStatusType;
  assignedDriverName: string | null;
  isActive: boolean;
  createdAt?: string;
  updatedAt?: string;
}

export type RouteStatus = 'planned' | 'in_progress' | 'completed' | 'cancelled';

export type RouteStopStatus = 'pending' | 'completed' | 'skipped';

export interface RouteStop {
  deliveryId: string;
  sequence: number;
  status: RouteStopStatus;
  trackingCode: string;
  customerName: string;
  destinationAddress: string;
  destinationCity: string;
  completedAt?: string | null;
  skipReason?: string | null;
  skippedAt?: string | null;
  skippedBy?: string | null;
}

export interface Route {
  id: string;
  routeCode: string;
  driverId: string;
  driverName: string;
  vehicleId: string;
  vehiclePlate: string;
  stops: RouteStop[];
  totalStops: number;
  completedStops: number;
  skippedStops?: number;
  status: RouteStatus;
  startedAt?: string | null;
  completedAt?: string | null;
  cancelledAt?: string | null;
  cancellationReason?: string | null;
  createdAt?: string;
  updatedAt?: string;
}

export type IncidentCategory =
  | 'Traffic Delay'
  | 'Customer Unavailable'
  | 'Vehicle Malfunction'
  | 'Address Error';

export type IncidentSeverity = 'low' | 'medium' | 'high';

export type IncidentStatus = 'open' | 'resolved';

export interface Incident {
  id: string;
  deliveryId: string | null;
  trackingCode: string | null;
  routeId?: string | null;
  routeCode?: string | null;
  affectedDeliveryIds?: string[];
  estimatedDelayMinutes?: number;
  type: IncidentCategory;
  severity: IncidentSeverity;
  description: string;
  status: IncidentStatus;
  resolved: boolean;
  timestamp: string;
  resolutionNotes?: string;
  resolvedAt?: string | null;
  reportedBy?: string | null;
  createdAt?: string;
  updatedAt?: string;
}

export interface DashboardStats {
  activeDeliveries: number;
  pendingDeliveries: number;
  delayedDeliveries: number;
  deliveredDeliveries: number;
  totalNonCancelled: number;
  completionRate: number;
}

export type NavigationTab =
  | 'overview'
  | 'orders'
  | 'drivers'
  | 'vehicles'
  | 'routes'
  | 'incidents'
  | 'analytics';
