import React, { useState, useMemo } from 'react';
import type { Vehicle, VehicleType, VehicleStatusType } from '../../types/dashboard';
import {
  Truck,
  Battery,
  CheckCircle2,
  Wrench,
  Clock,
  Plus,
  Search,
  Edit3,
  Power,
  Loader2,
  AlertCircle,
  RefreshCw,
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

  const activeCount = useMemo(
    () => vehicles.filter((v) => v.isActive).length,
    [vehicles]
  );

  const renderStatusBadge = (status: VehicleStatusType) => {
    switch (status) {
      case 'active':
        return (
          <span className="px-2.5 py-1 rounded-full bg-emerald-500/10 text-emerald-400 text-xs font-bold border border-emerald-500/20 flex items-center gap-1">
            <CheckCircle2 className="w-3.5 h-3.5" />
            Active
          </span>
        );
      case 'maintenance':
        return (
          <span className="px-2.5 py-1 rounded-full bg-amber-500/10 text-amber-400 text-xs font-bold border border-amber-500/20 flex items-center gap-1">
            <Wrench className="w-3.5 h-3.5" />
            Maintenance
          </span>
        );
      case 'idle':
        return (
          <span className="px-2.5 py-1 rounded-full bg-slate-700/30 text-slate-300 text-xs font-bold border border-slate-700/50 flex items-center gap-1">
            <Clock className="w-3.5 h-3.5" />
            Idle
          </span>
        );
    }
  };

  return (
    <div className="glass-panel rounded-2xl border border-slate-800 p-6 shadow-xl">
      {/* Header */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 mb-6">
        <div>
          <div className="flex items-center gap-2">
            <Truck className="w-5 h-5 text-cyan-400" />
            <h2 className="text-lg font-extrabold text-white tracking-tight">Fleet Vehicles</h2>
          </div>
          <p className="text-xs text-slate-400 mt-1">
            Fleet registration, payload capacity, charge telemetry, and maintenance status
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <span className="px-3 py-1.5 rounded-full bg-cyan-500/10 text-cyan-400 border border-cyan-500/20 text-xs font-bold">
            {activeCount} Active / {vehicles.length} Total
          </span>

          {onAddVehicle && (
            <button
              onClick={onAddVehicle}
              className="px-3.5 py-2 rounded-xl bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-bold text-xs transition-colors flex items-center gap-2 shadow-lg shadow-cyan-500/20 shrink-0"
            >
              <Plus className="w-4 h-4 stroke-[2.5]" />
              <span>Add Vehicle</span>
            </button>
          )}
        </div>
      </div>

      {/* Search & Filters */}
      <div className="flex flex-col xl:flex-row gap-3 mb-6">
        <div className="relative flex-1">
          <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none">
            <Search className="w-4 h-4 text-slate-400" />
          </div>
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search by plate number, vehicle type, or assigned driver..."
            className="w-full pl-10 pr-16 py-2.5 bg-slate-950/60 border border-slate-800 rounded-xl text-sm text-slate-100 placeholder-slate-500 focus:outline-none focus:border-cyan-500 transition-all"
          />
          {searchQuery && (
            <button
              onClick={() => setSearchQuery('')}
              className="absolute inset-y-0 right-0 pr-3.5 text-xs text-slate-400 hover:text-slate-200"
            >
              Clear
            </button>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {/* Type Filter */}
          <select
            value={typeFilter}
            onChange={(e) => setTypeFilter(e.target.value as VehicleType | 'all')}
            aria-label="Filter by vehicle type"
            className="px-3 py-2 bg-slate-950/80 border border-slate-800 rounded-xl text-xs font-semibold text-slate-200 focus:outline-none focus:border-cyan-500"
          >
            {VEHICLE_TYPES.map((vt) => (
              <option key={vt} value={vt}>
                {vt === 'all' ? 'All Types' : vt}
              </option>
            ))}
          </select>

          {/* Status Filter */}
          <div className="flex items-center gap-1 p-1 bg-slate-950/80 rounded-xl border border-slate-800">
            {(['all', 'active', 'maintenance', 'idle'] as const).map((status) => {
              const isSelected = statusFilter === status;
              const labels = {
                all: 'All Status',
                active: 'Active',
                maintenance: 'Maintenance',
                idle: 'Idle',
              };
              return (
                <button
                  key={status}
                  onClick={() => setStatusFilter(status)}
                  className={`px-2.5 py-1 rounded-lg text-xs font-semibold transition-all ${
                    isSelected
                      ? 'bg-cyan-500 text-slate-950 font-bold shadow'
                      : 'text-slate-400 hover:text-slate-200'
                  }`}
                >
                  {labels[status]}
                </button>
              );
            })}
          </div>

          {/* Active / Inactive Filter */}
          <div className="flex items-center gap-1 p-1 bg-slate-950/80 rounded-xl border border-slate-800">
            {(['all', 'active', 'inactive'] as const).map((mode) => {
              const isSelected = activeFilter === mode;
              const labels = { all: 'All', active: 'In Service', inactive: 'Deactivated' };
              return (
                <button
                  key={mode}
                  onClick={() => setActiveFilter(mode)}
                  className={`px-2.5 py-1 rounded-lg text-xs font-semibold transition-all ${
                    isSelected
                      ? 'bg-slate-800 text-white shadow'
                      : 'text-slate-400 hover:text-slate-200'
                  }`}
                >
                  {labels[mode]}
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Loading State */}
      {isLoading ? (
        <div className="flex flex-col items-center justify-center p-10 bg-slate-950/40 border border-slate-800/80 rounded-xl space-y-3">
          <Loader2 className="w-8 h-8 text-cyan-400 animate-spin" />
          <p className="text-slate-400 text-sm">Loading fleet vehicles...</p>
        </div>
      ) : error ? (
        /* Error State */
        <div className="p-6 bg-red-950/40 border border-red-900/50 rounded-xl text-center space-y-3">
          <div className="flex items-center justify-center gap-2 text-red-400 text-sm font-semibold">
            <AlertCircle className="w-4 h-4" />
            <span>Failed to load vehicles</span>
          </div>
          <p className="text-red-300/80 text-xs">{error}</p>
          {onRetry && (
            <button
              onClick={onRetry}
              className="px-3.5 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-semibold inline-flex items-center gap-1.5 transition-colors"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              Retry
            </button>
          )}
        </div>
      ) : filteredVehicles.length === 0 ? (
        /* Empty State */
        <div className="p-10 bg-slate-950/40 border border-slate-800/80 rounded-xl text-center">
          <p className="text-slate-400 text-sm font-medium">
            {vehicles.length === 0
              ? 'No vehicles registered yet. Add your first fleet vehicle to get started.'
              : 'No vehicles match your current search or filters.'}
          </p>
        </div>
      ) : (
        /* Vehicle Cards Grid */
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {filteredVehicles.map((v) => {
            const isToggling = togglingVehicleId === v.id;
            return (
              <div
                key={v.id}
                onClick={() => onSelectVehicle?.(v)}
                className={`p-4 rounded-xl bg-slate-950/60 border transition-all flex flex-col justify-between ${
                  onSelectVehicle ? 'cursor-pointer hover:border-slate-700' : ''
                } ${v.isActive ? 'border-slate-800' : 'border-slate-800/50 opacity-75'}`}
              >
                <div>
                  <div className="flex items-start justify-between gap-2 mb-3">
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="text-xs font-bold text-slate-400 uppercase tracking-wider">
                          {v.type}
                        </span>
                        {!v.isActive && (
                          <span className="px-1.5 py-0.5 text-[10px] font-bold uppercase rounded bg-slate-800 text-slate-400 border border-slate-700">
                            Deactivated
                          </span>
                        )}
                      </div>
                      <h4 className="text-base font-extrabold font-mono text-cyan-400 mt-0.5">
                        {v.plateNumber}
                      </h4>
                    </div>
                    {renderStatusBadge(v.status)}
                  </div>

                  <div className="space-y-2 py-3 border-y border-slate-800/80 text-xs">
                    <div className="flex justify-between text-slate-400">
                      <span>Payload Capacity:</span>
                      <span className="font-semibold text-slate-200">{v.capacityKg} kg max</span>
                    </div>
                    <div className="flex justify-between text-slate-400">
                      <span>Assigned Driver:</span>
                      <span className="font-semibold text-slate-200">
                        {v.assignedDriverName || 'Unassigned'}
                      </span>
                    </div>
                  </div>
                </div>

                <div className="mt-3 flex items-center justify-between text-xs gap-2">
                  <div className="flex items-center gap-2">
                    <Battery
                      className={`w-4 h-4 ${
                        v.fuelOrBatteryPercent < 30 ? 'text-rose-400' : 'text-emerald-400'
                      }`}
                    />
                    <span
                      className={`font-mono font-bold ${
                        v.fuelOrBatteryPercent < 30 ? 'text-rose-400' : 'text-emerald-400'
                      }`}
                    >
                      {v.fuelOrBatteryPercent}%
                    </span>
                  </div>

                  <div className="flex items-center gap-1.5">
                    {onEditVehicle && (
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          onEditVehicle(v);
                        }}
                        className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-cyan-300 transition-colors"
                        title="Edit vehicle"
                        aria-label={`Edit ${v.plateNumber}`}
                      >
                        <Edit3 className="w-3.5 h-3.5" />
                      </button>
                    )}

                    {onToggleActive && (
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          onToggleActive(v);
                        }}
                        disabled={isToggling}
                        className={`p-1.5 rounded-lg transition-colors disabled:opacity-50 ${
                          v.isActive
                            ? 'bg-slate-800 hover:bg-rose-500/20 text-slate-300 hover:text-rose-400'
                            : 'bg-slate-800 hover:bg-emerald-500/20 text-slate-300 hover:text-emerald-400'
                        }`}
                        title={v.isActive ? 'Deactivate vehicle' : 'Activate vehicle'}
                        aria-label={v.isActive ? `Deactivate ${v.plateNumber}` : `Activate ${v.plateNumber}`}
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
    </div>
  );
};
