import React, { useState, useMemo } from 'react';
import type { Vehicle, VehicleType, VehicleStatusType } from '../../types/dashboard';
import { Panel } from '../common/Panel';
import { FilterToolbar, type FilterTabOption } from '../common/FilterToolbar';
import { LoadingState, ErrorState, EmptyState } from '../common/StateFeedback';
import {
  Truck,
  Battery,
  CheckCircle2,
  Wrench,
  Clock,
  Plus,
  Edit3,
  Power,
  Loader2,
} from 'lucide-react';

interface VehiclesViewProps {
  vehicles: Vehicle[];
  isLoading?: boolean;
  error?: string | null;
  onRetry?: () => void;
  onAddVehicle?: () => void;
  onEditVehicle?: (vehicle: Vehicle) => void;
  onSelectVehicle?: (vehicle: Vehicle) => void;
  onToggleActive?: (vehicle: Vehicle) => void;
  togglingVehicleId?: string | null;
}

const VEHICLE_TYPES: Array<VehicleType | 'all'> = [
  'all',
  'Electric Van',
  'Cargo Bike',
  'EV Truck',
  'Standard Van',
];

export const VehiclesView: React.FC<VehiclesViewProps> = ({
  vehicles,
  isLoading = false,
  error = null,
  onRetry,
  onAddVehicle,
  onEditVehicle,
  onSelectVehicle,
  onToggleActive,
  togglingVehicleId = null,
}) => {
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [typeFilter, setTypeFilter] = useState<VehicleType | 'all'>('all');
  const [statusFilter, setStatusFilter] = useState<VehicleStatusType | 'all'>('all');
  const [activeFilter, setActiveFilter] = useState<'all' | 'active' | 'inactive'>('all');

  const filteredVehicles = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();

    return vehicles.filter((v) => {
      const matchesType = typeFilter === 'all' || v.type === typeFilter;
      const matchesStatus = statusFilter === 'all' || v.status === statusFilter;
      const matchesActive =
        activeFilter === 'all' ||
        (activeFilter === 'active' ? v.isActive : !v.isActive);
      const matchesSearch =
        query === '' ||
        v.plateNumber.toLowerCase().includes(query) ||
        v.type.toLowerCase().includes(query) ||
        (v.assignedDriverName && v.assignedDriverName.toLowerCase().includes(query));

      return matchesType && matchesStatus && matchesActive && matchesSearch;
    });
  }, [vehicles, searchQuery, typeFilter, statusFilter, activeFilter]);

  const statusTabs: FilterTabOption[] = useMemo(
    () => [
      { id: 'all', label: 'All', count: vehicles.length },
      {
        id: 'idle',
        label: 'Idle',
        count: vehicles.filter((v) => v.status === 'idle').length,
      },
      {
        id: 'active',
        label: 'In Use',
        count: vehicles.filter((v) => v.status === 'active').length,
      },
      {
        id: 'maintenance',
        label: 'Maintenance',
        count: vehicles.filter((v) => v.status === 'maintenance').length,
      },
    ],
    [vehicles]
  );

  const activeCount = useMemo(
    () => vehicles.filter((v) => v.isActive).length,
    [vehicles]
  );

  const renderStatusBadge = (status: VehicleStatusType) => {
    switch (status) {
      case 'active':
        return (
          <span className="px-2 py-0.5 rounded-md bg-emerald-500/10 text-emerald-400 text-[11px] font-semibold border border-emerald-500/20 inline-flex items-center gap-1">
            <CheckCircle2 className="w-3 h-3" />
            In Use
          </span>
        );
      case 'maintenance':
        return (
          <span className="px-2 py-0.5 rounded-md bg-amber-500/10 text-amber-400 text-[11px] font-semibold border border-amber-500/20 inline-flex items-center gap-1">
            <Wrench className="w-3 h-3" />
            Maintenance
          </span>
        );
      case 'idle':
        return (
          <span className="px-2 py-0.5 rounded-md bg-sky-500/10 text-sky-400 text-[11px] font-semibold border border-sky-500/20 inline-flex items-center gap-1">
            <Clock className="w-3 h-3" />
            Idle
          </span>
        );
    }
  };

  return (
    <Panel
      title="Fleet Vehicles"
      subtitle={`${activeCount} in service of ${vehicles.length} registered vehicles`}
      icon={<Truck className="w-4 h-4" />}
      headerRight={
        onAddVehicle && (
          <button
            type="button"
            onClick={onAddVehicle}
            className="px-3.5 py-2 rounded-lg bg-sky-500 hover:bg-sky-400 text-slate-950 font-bold text-xs transition-colors flex items-center gap-1.5"
          >
            <Plus className="w-4 h-4 stroke-[2.5]" />
            <span>Add Vehicle</span>
          </button>
        )
      }
    >
      <FilterToolbar
        searchValue={searchQuery}
        onSearchChange={setSearchQuery}
        searchPlaceholder="Search by plate number, vehicle type, or assigned driver..."
        tabs={statusTabs}
        activeTab={statusFilter}
        onTabChange={(id) => setStatusFilter(id as VehicleStatusType | 'all')}
        rightControls={
          <>
            <select
              value={typeFilter}
              onChange={(e) => setTypeFilter(e.target.value as VehicleType | 'all')}
              aria-label="Filter by vehicle type"
              className="px-3 py-1.5 bg-slate-950/70 border border-slate-800 rounded-lg text-xs font-semibold text-slate-200 focus:outline-none focus:border-sky-500"
            >
              {VEHICLE_TYPES.map((vt) => (
                <option key={vt} value={vt}>
                  {vt === 'all' ? 'All Types' : vt}
                </option>
              ))}
            </select>

            <div className="flex items-center gap-1 p-1 bg-slate-950/70 rounded-lg border border-slate-800">
              {(['all', 'active', 'inactive'] as const).map((mode) => {
                const isSelected = activeFilter === mode;
                const labels = { all: 'All', active: 'In Service', inactive: 'Deactivated' };
                return (
                  <button
                    key={mode}
                    type="button"
                    onClick={() => setActiveFilter(mode)}
                    className={`px-2.5 py-1 rounded-md text-xs font-semibold transition-colors ${
                      isSelected
                        ? 'bg-slate-800 text-slate-100'
                        : 'text-slate-400 hover:text-slate-200'
                    }`}
                  >
                    {labels[mode]}
                  </button>
                );
              })}
            </div>
          </>
        }
      />

      {isLoading ? (
        <LoadingState message="Loading fleet vehicles..." />
      ) : error ? (
        <ErrorState title="Failed to load vehicles" message={error} onRetry={onRetry} />
      ) : filteredVehicles.length === 0 ? (
        <EmptyState
          icon={<Truck className="w-7 h-7" />}
          title={vehicles.length === 0 ? 'No vehicles registered yet' : 'No matching vehicles'}
          message={
            vehicles.length === 0
              ? 'Add your first fleet vehicle to get started.'
              : 'Try adjusting your type, status, or search filters.'
          }
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {filteredVehicles.map((v) => {
            const isToggling = togglingVehicleId === v.id;
            return (
              <div
                key={v.id}
                onClick={() => onSelectVehicle?.(v)}
                className={`p-4 rounded-xl bg-slate-950/60 border transition-colors flex flex-col justify-between ${
                  onSelectVehicle ? 'cursor-pointer hover:border-slate-700' : ''
                } ${v.isActive ? 'border-slate-800' : 'border-slate-800/60 opacity-75'}`}
              >
                <div>
                  <div className="flex items-start justify-between gap-2 mb-3">
                    <div>
                      <div className="flex items-center gap-1.5">
                        <span className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider">
                          {v.type}
                        </span>
                        {!v.isActive && (
                          <span className="px-1.5 py-0.5 text-[10px] font-semibold uppercase rounded bg-slate-800 text-slate-400 border border-slate-700">
                            Deactivated
                          </span>
                        )}
                      </div>
                      <h4 className="text-base font-bold font-mono text-sky-400 mt-0.5">
                        {v.plateNumber}
                      </h4>
                    </div>
                    {renderStatusBadge(v.status)}
                  </div>

                  <div className="space-y-1.5 py-2.5 border-y border-slate-800 text-xs">
                    <div className="flex justify-between text-slate-400">
                      <span>Payload Capacity</span>
                      <span className="font-mono font-semibold text-slate-200 tabular-nums">
                        {v.capacityKg} kg
                      </span>
                    </div>
                    <div className="flex justify-between text-slate-400">
                      <span>Assigned Driver</span>
                      <span className="font-medium text-slate-200 truncate max-w-[160px]">
                        {v.assignedDriverName || 'Unassigned'}
                      </span>
                    </div>
                  </div>
                </div>

                <div className="mt-3 flex items-center justify-between text-xs gap-2">
                  <div className="flex items-center gap-1.5">
                    <Battery
                      className={`w-3.5 h-3.5 ${
                        v.fuelOrBatteryPercent < 30 ? 'text-rose-400' : 'text-emerald-400'
                      }`}
                    />
                    <span
                      className={`font-mono font-semibold tabular-nums ${
                        v.fuelOrBatteryPercent < 30 ? 'text-rose-400' : 'text-emerald-400'
                      }`}
                    >
                      {v.fuelOrBatteryPercent}%
                    </span>
                  </div>

                  <div className="flex items-center gap-1">
                    {onEditVehicle && (
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          onEditVehicle(v);
                        }}
                        className="p-1.5 rounded-md bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-slate-100 transition-colors"
                        title="Edit vehicle"
                        aria-label={`Edit ${v.plateNumber}`}
                      >
                        <Edit3 className="w-3.5 h-3.5" />
                      </button>
                    )}

                    {onToggleActive && (
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          onToggleActive(v);
                        }}
                        disabled={isToggling}
                        className={`p-1.5 rounded-md transition-colors disabled:opacity-50 ${
                          v.isActive
                            ? 'bg-slate-800 hover:bg-rose-500/20 text-slate-300 hover:text-rose-400'
                            : 'bg-slate-800 hover:bg-emerald-500/20 text-slate-300 hover:text-emerald-400'
                        }`}
                        title={v.isActive ? 'Deactivate vehicle' : 'Activate vehicle'}
                        aria-label={
                          v.isActive
                            ? `Deactivate ${v.plateNumber}`
                            : `Activate ${v.plateNumber}`
                        }
                      >
                        {isToggling ? (
                          <Loader2 className="w-3.5 h-3.5 animate-spin" />
                        ) : (
                          <Power className="w-3.5 h-3.5" />
                        )}
                      </button>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </Panel>
  );
};
