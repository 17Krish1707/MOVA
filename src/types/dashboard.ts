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

export interface Route {
  id: string;
  routeCode: string;
  driverName: string;
  vehiclePlate: string;
  totalStops: number;
  completedStops: number;
  estimatedDistanceKm: number;
  status: 'in_progress' | 'scheduled' | 'completed';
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
  type: IncidentCategory;
  severity: IncidentSeverity;
  description: string;
  status: IncidentStatus;
  resolved: boolean;
  timestamp: string;
  resolutionNotes?: string;
  resolvedAt?: string | null;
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

export type NavigationTab = 'overview' | 'orders' | 'drivers' | 'vehicles' | 'routes' | 'incidents';
