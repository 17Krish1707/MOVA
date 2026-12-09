import React, { useState, useMemo } from 'react';
import type { Driver, DriverStatusType } from '../../types/dashboard';
import { Badge } from '../common/Badge';
import {
  Users,
  Battery,
  Phone,
  Star,
  CheckCircle,
  Truck,
  Plus,
  Search,
  Edit3,
  Power,
  Loader2,
  AlertCircle,
  RefreshCw,
} from 'lucide-react';

interface DriverStatusProps {
  drivers: Driver[];
  isLoading?: boolean;
  error?: string | null;
  onRetry?: () => void;
  onAddDriver?: () => void;
  onEditDriver?: (driver: Driver) => void;
  onSelectDriver?: (driver: Driver) => void;
  onToggleActive?: (driver: Driver) => void;
  togglingDriverId?: string | null;
}

export const DriverStatus: React.FC<DriverStatusProps> = ({
  drivers,
  isLoading = false,
  error = null,
  onRetry,
  onAddDriver,
  onEditDriver,
  onSelectDriver,
  onToggleActive,
  togglingDriverId = null,
}) => {
  const [statusFilter, setStatusFilter] = useState<DriverStatusType | 'all'>('all');
  const [activeFilter, setActiveFilter] = useState<'all' | 'active' | 'inactive'>('all');
  const [searchQuery, setSearchQuery] = useState<string>('');

  const filteredDrivers = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();

    return drivers.filter((driver) => {
      const matchesStatus = statusFilter === 'all' || driver.status === statusFilter;
      const matchesActive =
        activeFilter === 'all' ||
        (activeFilter === 'active' ? driver.isActive : !driver.isActive);
      const matchesSearch =
        query === '' ||
        driver.name.toLowerCase().includes(query) ||
        driver.phone.toLowerCase().includes(query) ||
        driver.vehiclePlate.toLowerCase().includes(query) ||
        driver.currentLocationName.toLowerCase().includes(query);

      return matchesStatus && matchesActive && matchesSearch;
    });
  }, [drivers, statusFilter, activeFilter, searchQuery]);

  const getInitials = (name: string) =>
    name
      .split(' ')
      .map((part) => part.charAt(0))
      .join('')
      .slice(0, 2)
      .toUpperCase();

  return (
    <div className="glass-panel rounded-2xl border border-slate-800 p-6 shadow-xl">
      {/* Title & Action Header */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 mb-6">
        <div>
          <div className="flex items-center gap-2">
            <Users className="w-5 h-5 text-emerald-400" />
            <h2 className="text-lg font-extrabold text-white tracking-tight">Active Driver Fleet</h2>
          </div>
          <p className="text-xs text-slate-400 mt-1">
            Live driver roster, vehicle assignments, and availability status
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          {/* Active / Inactive Filter */}
          <div className="flex items-center gap-1 p-1 bg-slate-950/80 rounded-xl border border-slate-800">
            {(['all', 'active', 'inactive'] as const).map((mode) => {
              const isSelected = activeFilter === mode;
              const labels = { all: 'All', active: 'Active', inactive: 'Inactive' };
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

          {/* Status Filter Tabs */}
          <div className="flex flex-wrap items-center gap-1 p-1 bg-slate-950/80 rounded-xl border border-slate-800">
            {(['all', 'on_delivery', 'available', 'resting', 'offline'] as const).map((status) => {
              const isActive = statusFilter === status;
              const labelMap = {
                all: 'All Fleet',
                on_delivery: 'On Delivery',
                available: 'Available',
                resting: 'On Break',
                offline: 'Offline',
              };
              return (
                <button
                  key={status}
                  onClick={() => setStatusFilter(status)}
                  className={`
                    px-3 py-1.5 rounded-lg text-xs font-semibold transition-all
                    ${isActive
                      ? 'bg-emerald-500 text-slate-950 font-bold shadow-md shadow-emerald-500/20'
                      : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/50'}
                  `}
                >
                  {labelMap[status]}
                </button>
              );
            })}
          </div>

          {/* Add Driver Button */}
          {onAddDriver && (
            <button
              onClick={onAddDriver}
              className="px-3.5 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold text-xs transition-colors flex items-center gap-2 shadow-lg shadow-emerald-500/20 shrink-0"
            >
              <Plus className="w-4 h-4 stroke-[2.5]" />
              <span>Add Driver</span>
            </button>
          )}
        </div>
      </div>

      {/* Driver Search Input */}
      <div className="relative mb-6">
        <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none">
          <Search className="w-4 h-4 text-slate-400" />
        </div>
        <input
          type="text"
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          placeholder="Search drivers by name, phone, vehicle plate, or zone..."
          className="w-full pl-10 pr-16 py-2.5 bg-slate-950/60 border border-slate-800 rounded-xl text-sm text-slate-100 placeholder-slate-500 focus:outline-none focus:border-emerald-500 transition-all"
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

      {/* Loading State */}
      {isLoading ? (
        <div className="flex flex-col items-center justify-center p-10 bg-slate-950/40 border border-slate-800/80 rounded-xl space-y-3">
          <Loader2 className="w-8 h-8 text-emerald-400 animate-spin" />
          <p className="text-slate-400 text-sm">Loading driver fleet...</p>
        </div>
      ) : error ? (
        /* Error State */
        <div className="p-6 bg-red-950/40 border border-red-900/50 rounded-xl text-center space-y-3">
          <div className="flex items-center justify-center gap-2 text-red-400 text-sm font-semibold">
            <AlertCircle className="w-4 h-4" />
            <span>Failed to load drivers</span>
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
      ) : filteredDrivers.length === 0 ? (
        /* Empty State */
        <div className="p-10 bg-slate-950/40 border border-slate-800/80 rounded-xl text-center space-y-2">
          <p className="text-slate-400 text-sm font-medium">
            {drivers.length === 0
              ? 'No drivers registered yet. Add your first driver to build your fleet.'
              : 'No drivers match your current search or filters.'}
          </p>
        </div>
      ) : (
        /* Driver Fleet Cards Grid */
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {filteredDrivers.map((driver) => {
            const isToggling = togglingDriverId === driver.id;
            return (
              <div
                key={driver.id}
                onClick={() => onSelectDriver?.(driver)}
                className={`p-4 rounded-xl bg-slate-950/60 border transition-all flex flex-col justify-between ${
                  onSelectDriver ? 'cursor-pointer hover:border-slate-700' : ''
                } ${driver.isActive ? 'border-slate-800/80' : 'border-slate-800/50 opacity-75'}`}
              >
                <div>
                  {/* Driver Avatar, Name & Status Badge */}
                  <div className="flex items-start justify-between gap-3 mb-3">
                    <div className="flex items-center gap-3 min-w-0">
                      {driver.avatar ? (
                        <img
                          src={driver.avatar}
                          alt={driver.name}
                          className="w-11 h-11 rounded-full object-cover border-2 border-slate-700 shadow-md shrink-0"
                        />
                      ) : (
                        <div className="w-11 h-11 rounded-full bg-emerald-500/15 border-2 border-emerald-500/30 flex items-center justify-center font-bold text-emerald-300 text-sm shrink-0">
                          {getInitials(driver.name)}
                        </div>
                      )}
                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <h4 className="font-bold text-slate-100 text-sm truncate">{driver.name}</h4>
                          {!driver.isActive && (
                            <span className="px-1.5 py-0.5 text-[10px] font-bold uppercase rounded bg-slate-800 text-slate-400 border border-slate-700">
                              Inactive
                            </span>
                          )}
                        </div>
                        <div className="flex items-center gap-1.5 text-xs text-slate-400 mt-0.5">
                          <Truck className="w-3.5 h-3.5 text-slate-500 shrink-0" />
                          <span className="font-mono truncate">{driver.vehiclePlate}</span>
                        </div>
                      </div>
                    </div>
                    <Badge type="driver" value={driver.status} size="sm" />
                  </div>

                  {/* Location & Metrics */}
                  <div className="space-y-2 py-3 my-2 border-y border-slate-800/60 text-xs">
                    <div className="flex justify-between text-slate-400 gap-2">
                      <span>Current Zone:</span>
                      <span className="font-medium text-slate-200 truncate">{driver.currentLocationName}</span>
                    </div>
                    <div className="flex justify-between text-slate-400">
                      <span>Completed Today:</span>
                      <span className="font-bold text-emerald-400 flex items-center gap-1">
                        <CheckCircle className="w-3 h-3" />
                        {driver.completedDeliveriesToday} drops
                      </span>
                    </div>
                  </div>
                </div>

                {/* Bottom Row: Battery level meter & Actions */}
                <div className="flex items-center justify-between pt-2 gap-2">
                  <div className="flex items-center gap-2 text-xs">
                    <Battery className={`w-4 h-4 ${driver.batteryPercent < 30 ? 'text-rose-400' : 'text-emerald-400'}`} />
                    <div className="w-16 bg-slate-800 h-2 rounded-full overflow-hidden">
                      <div
                        className={`h-full rounded-full ${driver.batteryPercent < 30 ? 'bg-rose-500' : 'bg-emerald-400'}`}
                        style={{ width: `${driver.batteryPercent}%` }}
                      />
                    </div>
                    <span className="font-mono text-[11px] text-slate-400">{driver.batteryPercent}%</span>
                  </div>

                  <div className="flex items-center gap-1.5">
                    <div className="flex items-center gap-1 text-amber-400 text-xs font-bold mr-1">
                      <Star className="w-3.5 h-3.5 fill-amber-400" />
                      <span>{driver.rating}</span>
                    </div>

                    <a
                      href={`tel:${driver.phone}`}
                      onClick={(e) => e.stopPropagation()}
                      className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 transition-colors"
                      title={`Call ${driver.name}`}
                      aria-label={`Call ${driver.name}`}
                    >
                      <Phone className="w-3.5 h-3.5" />
                    </a>

                    {onEditDriver && (
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          onEditDriver(driver);
                        }}
                        className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-cyan-300 transition-colors"
                        title="Edit driver"
                        aria-label={`Edit ${driver.name}`}
                      >
                        <Edit3 className="w-3.5 h-3.5" />
                      </button>
                    )}

                    {onToggleActive && (
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          onToggleActive(driver);
                        }}
                        disabled={isToggling}
                        className={`p-1.5 rounded-lg transition-colors disabled:opacity-50 ${
                          driver.isActive
                            ? 'bg-slate-800 hover:bg-rose-500/20 text-slate-300 hover:text-rose-400'
                            : 'bg-slate-800 hover:bg-emerald-500/20 text-slate-300 hover:text-emerald-400'
                        }`}
                        title={driver.isActive ? 'Deactivate driver' : 'Activate driver'}
                        aria-label={driver.isActive ? `Deactivate ${driver.name}` : `Activate ${driver.name}`}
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
