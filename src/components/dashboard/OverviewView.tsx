import React, { useMemo } from 'react';
import {
  Package,
  Users,
  Truck,
  AlertTriangle,
  ArrowRight,
  Plus,
  Send,
  CheckCircle2,
} from 'lucide-react';
import type {
  DashboardStats,
  Delivery,
  Driver,
  Incident,
  NavigationTab,
  Vehicle,
} from '../../types/dashboard';
import { StatCards } from './StatCards';
import { Panel } from '../common/Panel';
import { Badge } from '../common/Badge';
import { LoadingState, ErrorState, EmptyState } from '../common/StateFeedback';

interface OverviewViewProps {
  stats: DashboardStats;
  deliveries: Delivery[];
  isDeliveriesLoading: boolean;
  deliveriesError: string | null;
  onRetryDeliveries: () => void;
  drivers: Driver[];
  isDriversLoading: boolean;
  driversError: string | null;
  onRetryDrivers: () => void;
  vehicles: Vehicle[];
  isVehiclesLoading: boolean;
  vehiclesError: string | null;
  onRetryVehicles: () => void;
  incidents: Incident[];
  isIncidentsLoading: boolean;
  incidentsError: string | null;
  onRetryIncidents: () => void;
  onSelectDelivery: (delivery: Delivery) => void;
  onCreateDelivery?: () => void;
  onDispatchDelivery?: (delivery?: Delivery) => void;
  onNavigate: (tab: NavigationTab) => void;
  readOnly?: boolean;
}

export const OverviewView: React.FC<OverviewViewProps> = ({
  stats,
  deliveries,
  isDeliveriesLoading,
  deliveriesError,
  onRetryDeliveries,
  drivers,
  isDriversLoading,
  driversError,
  onRetryDrivers,
  vehicles,
  isVehiclesLoading,
  vehiclesError,
  onRetryVehicles,
  incidents,
  isIncidentsLoading,
  incidentsError,
  onRetryIncidents,
  onSelectDelivery,
  onCreateDelivery,
  onDispatchDelivery,
  onNavigate,
  readOnly = false,
}) => {
  const recentDeliveries = useMemo(
    () =>
      [...deliveries]
        .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
        .slice(0, 6),
    [deliveries]
  );

  const fleetSummary = useMemo(() => {
    const activeDrivers = drivers.filter((d) => d.isActive);
    const availableDrivers = activeDrivers.filter((d) => d.status === 'available').length;
    const onDeliveryDrivers = activeDrivers.filter((d) => d.status === 'on_delivery').length;
    const otherDrivers = activeDrivers.length - availableDrivers - onDeliveryDrivers;

    const activeVehicles = vehicles.filter((v) => v.isActive);
    const idleVehicles = activeVehicles.filter((v) => v.status === 'idle').length;
    const inUseVehicles = activeVehicles.filter((v) => v.status === 'active').length;
    const maintenanceVehicles = activeVehicles.filter((v) => v.status === 'maintenance').length;

    return {
      totalDrivers: drivers.length,
      availableDrivers,
      onDeliveryDrivers,
      otherDrivers,
      totalVehicles: vehicles.length,
      idleVehicles,
      inUseVehicles,
      maintenanceVehicles,
    };
  }, [drivers, vehicles]);

  const openIncidents = useMemo(
    () => incidents.filter((i) => !i.resolved).slice(0, 3),
    [incidents]
  );
  const totalOpenIncidents = useMemo(
    () => incidents.filter((i) => !i.resolved).length,
    [incidents]
  );

  return (
    <div className="space-y-6">
      {/* 1. Compact KPI Strip */}
      <StatCards stats={stats} isLoading={isDeliveriesLoading} error={deliveriesError} />

      {/* 2. Control Room Main Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left (2 cols): Recent Orders */}
        <div className="lg:col-span-2">
          <Panel
            title="Recent Orders"
            subtitle={`Latest ${recentDeliveries.length} of ${deliveries.length} delivery manifests`}
            icon={<Package className="w-4 h-4" />}
            headerRight={
              <>
                {!readOnly && onDispatchDelivery && (
                  <button
                    type="button"
                    onClick={() => onDispatchDelivery()}
                    className="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 text-xs font-semibold transition-colors inline-flex items-center gap-1.5"
                  >
                    <Send className="w-3.5 h-3.5 text-sky-400" />
                    <span>Dispatch</span>
                  </button>
                )}
                {!readOnly && onCreateDelivery && (
                  <button
                    type="button"
                    onClick={onCreateDelivery}
                    className="px-3 py-1.5 rounded-lg bg-sky-500 hover:bg-sky-400 text-slate-950 text-xs font-bold transition-colors inline-flex items-center gap-1.5"
                  >
                    <Plus className="w-3.5 h-3.5 stroke-[2.5]" />
                    <span>Create Order</span>
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => onNavigate('orders')}
                  className="px-2.5 py-1.5 rounded-lg text-xs font-semibold text-sky-400 hover:text-sky-300 hover:bg-slate-800/70 transition-colors inline-flex items-center gap-1"
                >
                  <span>View all</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </>
            }
          >
            {isDeliveriesLoading ? (
              <LoadingState message="Loading recent orders..." />
            ) : deliveriesError ? (
              <ErrorState
                title="Failed to load orders"
                message={deliveriesError}
                onRetry={onRetryDeliveries}
              />
            ) : recentDeliveries.length === 0 ? (
              <EmptyState
                title="No delivery orders yet"
                message="Create your first delivery order to start dispatching."
              />
            ) : (
              <div className="overflow-x-auto rounded-lg border border-slate-800">
                <table className="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr className="bg-slate-950/70 text-slate-400 text-[11px] font-semibold uppercase tracking-wider border-b border-slate-800">
                      <th className="py-2.5 px-3.5">Tracking</th>
                      <th className="py-2.5 px-3.5">Customer & City</th>
                      <th className="py-2.5 px-3.5">Assignment</th>
                      <th className="py-2.5 px-3.5">Status</th>
                      <th className="py-2.5 px-3.5 text-right">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-800/70">
                    {recentDeliveries.map((delivery) => {
                      const canDispatch =
                        (delivery.status === 'pending' || delivery.status === 'delayed') &&
                        !delivery.driverId &&
                        !delivery.vehicleId;
                      return (
                        <tr
                          key={delivery.id}
                          onClick={() => onSelectDelivery(delivery)}
                          className="hover:bg-slate-800/50 transition-colors cursor-pointer"
                        >
                          <td className="py-3 px-3.5 font-mono font-semibold text-sky-400 whitespace-nowrap">
                            {delivery.trackingCode}
                          </td>
                          <td className="py-3 px-3.5">
                            <span className="font-semibold text-slate-100 block truncate max-w-[180px]">
                              {delivery.customerName}
                            </span>
                            <span className="text-[11px] text-slate-400">
                              {delivery.destinationCity}
                            </span>
                          </td>
                          <td className="py-3 px-3.5">
                            {delivery.driverName ? (
                              <div>
                                <span className="text-slate-200 font-medium block">
                                  {delivery.driverName}
                                </span>
                                {delivery.vehiclePlate && (
                                  <span className="font-mono text-[11px] text-slate-400">
                                    {delivery.vehiclePlate}
                                  </span>
                                )}
                              </div>
                            ) : (
                              <span className="text-amber-400 font-medium">Unassigned</span>
                            )}
                          </td>
                          <td className="py-3 px-3.5 whitespace-nowrap">
                            <Badge type="status" value={delivery.status} size="sm" />
                          </td>
                          <td className="py-3 px-3.5 text-right whitespace-nowrap">
                            {!readOnly && canDispatch && onDispatchDelivery ? (
                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  onDispatchDelivery(delivery);
                                }}
                                className="px-2.5 py-1 rounded-md bg-sky-500/15 hover:bg-sky-500/25 text-sky-400 font-semibold transition-colors"
                              >
                                Dispatch
                              </button>
                            ) : (
                              <span className="text-slate-500 font-medium">Inspect</span>
                            )}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </Panel>
        </div>

        {/* Right (1 col): Fleet Availability & Operational Incidents */}
        <div className="space-y-6">
          {/* Fleet Readiness Summary */}
          <Panel
            title="Fleet Availability"
            subtitle="Live driver & vehicle readiness"
            icon={<Users className="w-4 h-4" />}
            padding="compact"
            headerRight={
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={() => onNavigate('drivers')}
                  className="px-2 py-1 rounded-md text-xs font-semibold text-sky-400 hover:bg-slate-800 transition-colors"
                >
                  Drivers
                </button>
                <button
                  type="button"
                  onClick={() => onNavigate('vehicles')}
                  className="px-2 py-1 rounded-md text-xs font-semibold text-sky-400 hover:bg-slate-800 transition-colors"
                >
                  Vehicles
                </button>
              </div>
            }
          >
            {isDriversLoading || isVehiclesLoading ? (
              <LoadingState message="Loading fleet status..." />
            ) : driversError || vehiclesError ? (
              <ErrorState
                message={driversError || vehiclesError || 'Failed to load fleet.'}
                onRetry={() => {
                  if (driversError) onRetryDrivers();
                  if (vehiclesError) onRetryVehicles();
                }}
              />
            ) : (
              <div className="space-y-3">
                {/* Drivers Row */}
                <div className="p-3 rounded-lg bg-slate-950/70 border border-slate-800 space-y-2">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-semibold text-slate-200 flex items-center gap-1.5">
                      <Users className="w-3.5 h-3.5 text-emerald-400" />
                      Drivers ({fleetSummary.totalDrivers})
                    </span>
                    <span className="font-mono text-emerald-400 font-bold tabular-nums">
                      {fleetSummary.availableDrivers} available
                    </span>
                  </div>
                  <div className="grid grid-cols-3 gap-2 text-center text-[11px]">
                    <div className="p-1.5 rounded bg-slate-900 border border-slate-800">
                      <span className="block text-slate-400">Available</span>
                      <span className="font-mono font-bold text-emerald-400 tabular-nums">
                        {fleetSummary.availableDrivers}
                      </span>
                    </div>
                    <div className="p-1.5 rounded bg-slate-900 border border-slate-800">
                      <span className="block text-slate-400">On Delivery</span>
                      <span className="font-mono font-bold text-sky-400 tabular-nums">
                        {fleetSummary.onDeliveryDrivers}
                      </span>
                    </div>
                    <div className="p-1.5 rounded bg-slate-900 border border-slate-800">
                      <span className="block text-slate-400">Break / Off</span>
                      <span className="font-mono font-bold text-slate-300 tabular-nums">
                        {fleetSummary.otherDrivers}
                      </span>
                    </div>
                  </div>
                </div>

                {/* Vehicles Row */}
                <div className="p-3 rounded-lg bg-slate-950/70 border border-slate-800 space-y-2">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-semibold text-slate-200 flex items-center gap-1.5">
                      <Truck className="w-3.5 h-3.5 text-sky-400" />
                      Vehicles ({fleetSummary.totalVehicles})
                    </span>
                    <span className="font-mono text-sky-400 font-bold tabular-nums">
                      {fleetSummary.idleVehicles} idle
                    </span>
                  </div>
                  <div className="grid grid-cols-3 gap-2 text-center text-[11px]">
                    <div className="p-1.5 rounded bg-slate-900 border border-slate-800">
                      <span className="block text-slate-400">Idle</span>
                      <span className="font-mono font-bold text-sky-400 tabular-nums">
                        {fleetSummary.idleVehicles}
                      </span>
                    </div>
                    <div className="p-1.5 rounded bg-slate-900 border border-slate-800">
                      <span className="block text-slate-400">In Use</span>
                      <span className="font-mono font-bold text-emerald-400 tabular-nums">
                        {fleetSummary.inUseVehicles}
                      </span>
                    </div>
                    <div className="p-1.5 rounded bg-slate-900 border border-slate-800">
                      <span className="block text-slate-400">Maint.</span>
                      <span className="font-mono font-bold text-amber-400 tabular-nums">
                        {fleetSummary.maintenanceVehicles}
                      </span>
                    </div>
                  </div>
                </div>
              </div>
            )}
          </Panel>

          {/* Operational Incidents Summary */}
          <Panel
            title="Open Incidents"
            subtitle={`${totalOpenIncidents} unresolved alert${totalOpenIncidents === 1 ? '' : 's'}`}
            icon={<AlertTriangle className="w-4 h-4 text-rose-400" />}
            padding="compact"
            headerRight={
              <button
                type="button"
                onClick={() => onNavigate('incidents')}
                className="px-2 py-1 rounded-md text-xs font-semibold text-sky-400 hover:bg-slate-800 transition-colors inline-flex items-center gap-1"
              >
                <span>View all</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            }
          >
            {isIncidentsLoading ? (
              <LoadingState message="Loading incidents..." />
            ) : incidentsError ? (
              <ErrorState message={incidentsError} onRetry={onRetryIncidents} />
            ) : openIncidents.length === 0 ? (
              <div className="p-4 rounded-lg bg-slate-950/70 border border-slate-800 text-center space-y-1">
                <CheckCircle2 className="w-5 h-5 text-emerald-400 mx-auto" />
                <p className="text-xs text-slate-300 font-medium">No open incidents</p>
              </div>
            ) : (
              <div className="space-y-2">
                {openIncidents.map((incident) => (
                  <div
                    key={incident.id}
                    onClick={() => onNavigate('incidents')}
                    className="p-3 rounded-lg bg-slate-950/70 border border-slate-800 hover:border-slate-700 transition-colors cursor-pointer space-y-1"
                  >
                    <div className="flex items-center justify-between text-[11px]">
                      <span className="font-mono font-semibold text-sky-400">
                        {incident.trackingCode || 'General'}
                      </span>
                      <span
                        className={`px-1.5 py-0.5 rounded font-semibold uppercase ${
                          incident.severity === 'high'
                            ? 'bg-rose-500/15 text-rose-400'
                            : incident.severity === 'medium'
                              ? 'bg-amber-500/15 text-amber-400'
                              : 'bg-slate-800 text-slate-300'
                        }`}
                      >
                        {incident.severity}
                      </span>
                    </div>
                    <p className="text-xs font-semibold text-slate-200">{incident.type}</p>
                    <p className="text-[11px] text-slate-400 line-clamp-1">
                      {incident.description}
                    </p>
                  </div>
                ))}
              </div>
            )}
          </Panel>
        </div>
      </div>
    </div>
  );
};
