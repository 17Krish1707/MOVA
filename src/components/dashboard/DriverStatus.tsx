import React, { useState, useMemo } from 'react';
import type { Driver, DriverStatusType } from '../../types/dashboard';
import { Badge } from '../common/Badge';
import { Panel } from '../common/Panel';
import { FilterToolbar, type FilterTabOption } from '../common/FilterToolbar';
import { LoadingState, ErrorState, EmptyState } from '../common/StateFeedback';
import {
  Users,
  Battery,
  Phone,
  Star,
  CheckCircle,
  Truck,
  Plus,
  Edit3,
  Power,
  Loader2,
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

  const statusTabs: FilterTabOption[] = useMemo(
    () => [
      { id: 'all', label: 'All', count: drivers.length },
      {
        id: 'available',
        label: 'Available',
        count: drivers.filter((d) => d.status === 'available').length,
      },
      {
        id: 'on_delivery',
        label: 'On Delivery',
        count: drivers.filter((d) => d.status === 'on_delivery').length,
      },
      {
        id: 'resting',
        label: 'Break',
        count: drivers.filter((d) => d.status === 'resting').length,
      },
      {
        id: 'offline',
        label: 'Offline',
        count: drivers.filter((d) => d.status === 'offline').length,
      },
    ],
    [drivers]
  );

  const activeCount = useMemo(
    () => drivers.filter((d) => d.isActive).length,
    [drivers]
  );

  const getInitials = (name: string) =>
    name
      .split(' ')
      .map((part) => part.charAt(0))
      .join('')
      .slice(0, 2)
      .toUpperCase();

  return (
    <Panel
      title="Driver Fleet"
      subtitle={`${activeCount} active of ${drivers.length} registered drivers`}
      icon={<Users className="w-4 h-4" />}
      headerRight={
        onAddDriver && (
          <button
            type="button"
            onClick={onAddDriver}
            className="px-3.5 py-2 rounded-lg bg-sky-500 hover:bg-sky-400 text-slate-950 font-bold text-xs transition-colors flex items-center gap-1.5"
          >
            <Plus className="w-4 h-4 stroke-[2.5]" />
            <span>Add Driver</span>
          </button>
        )
      }
    >
      <FilterToolbar
        searchValue={searchQuery}
        onSearchChange={setSearchQuery}
        searchPlaceholder="Search drivers by name, phone, vehicle plate, or zone..."
        tabs={statusTabs}
        activeTab={statusFilter}
        onTabChange={(id) => setStatusFilter(id as DriverStatusType | 'all')}
        rightControls={
          <div className="flex items-center gap-1 p-1 bg-slate-950/70 rounded-lg border border-slate-800">
            {(['all', 'active', 'inactive'] as const).map((mode) => {
              const isSelected = activeFilter === mode;
              const labels = { all: 'All', active: 'Active', inactive: 'Inactive' };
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
        }
      />

      {isLoading ? (
        <LoadingState message="Loading driver fleet..." />
      ) : error ? (
        <ErrorState title="Failed to load drivers" message={error} onRetry={onRetry} />
      ) : filteredDrivers.length === 0 ? (
        <EmptyState
          icon={<Users className="w-7 h-7" />}
          title={drivers.length === 0 ? 'No drivers registered yet' : 'No matching drivers'}
          message={
            drivers.length === 0
              ? 'Add your first driver to build your delivery fleet.'
              : 'Try adjusting your status filter or search query.'
          }
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {filteredDrivers.map((driver) => {
            const isToggling = togglingDriverId === driver.id;
            return (
              <div
                key={driver.id}
                onClick={() => onSelectDriver?.(driver)}
                className={`p-4 rounded-xl bg-slate-950/60 border transition-colors flex flex-col justify-between ${
                  onSelectDriver ? 'cursor-pointer hover:border-slate-700' : ''
                } ${driver.isActive ? 'border-slate-800' : 'border-slate-800/60 opacity-75'}`}
              >
                <div>
                  <div className="flex items-start justify-between gap-3 mb-3">
                    <div className="flex items-center gap-3 min-w-0">
                      {driver.avatar ? (
                        <img
                          src={driver.avatar}
                          alt={driver.name}
                          className="w-10 h-10 rounded-lg object-cover border border-slate-700 shrink-0"
                        />
                      ) : (
                        <div className="w-10 h-10 rounded-lg bg-sky-500/10 border border-sky-500/25 flex items-center justify-center font-bold text-sky-400 text-xs shrink-0">
                          {getInitials(driver.name)}
                        </div>
                      )}
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5">
                          <h4 className="font-semibold text-slate-100 text-sm truncate">
                            {driver.name}
                          </h4>
                          {!driver.isActive && (
                            <span className="px-1.5 py-0.5 text-[10px] font-semibold uppercase rounded bg-slate-800 text-slate-400 border border-slate-700">
                              Inactive
                            </span>
                          )}
                        </div>
                        <div className="flex items-center gap-1.5 text-xs text-slate-400 mt-0.5">
                          <Truck className="w-3 h-3 text-slate-500 shrink-0" />
                          <span className="font-mono truncate">{driver.vehiclePlate}</span>
                        </div>
                      </div>
                    </div>
                    <Badge type="driver" value={driver.status} size="sm" />
                  </div>

                  <div className="space-y-1.5 py-2.5 my-2 border-y border-slate-800 text-xs">
                    <div className="flex justify-between text-slate-400 gap-2">
                      <span>Zone</span>
                      <span className="font-medium text-slate-200 truncate">
                        {driver.currentLocationName}
                      </span>
                    </div>
                    <div className="flex justify-between text-slate-400">
                      <span>Completed Today</span>
                      <span className="font-mono font-semibold text-emerald-400 flex items-center gap-1 tabular-nums">
                        <CheckCircle className="w-3 h-3" />
                        {driver.completedDeliveriesToday} drops
                      </span>
                    </div>
                  </div>
                </div>

                <div className="flex items-center justify-between pt-2 gap-2">
                  <div className="flex items-center gap-2 text-xs">
                    <Battery
                      className={`w-3.5 h-3.5 ${
                        driver.batteryPercent < 30 ? 'text-rose-400' : 'text-emerald-400'
                      }`}
                    />
                    <div className="w-14 bg-slate-800 h-1.5 rounded-full overflow-hidden">
                      <div
                        className={`h-full rounded-full ${
                          driver.batteryPercent < 30 ? 'bg-rose-500' : 'bg-emerald-400'
                        }`}
                        style={{ width: `${driver.batteryPercent}%` }}
                      />
                    </div>
                    <span className="font-mono text-[11px] text-slate-400 tabular-nums">
                      {driver.batteryPercent}%
                    </span>
                  </div>

                  <div className="flex items-center gap-1">
                    <div className="flex items-center gap-1 text-amber-400 text-xs font-mono font-semibold mr-1 tabular-nums">
                      <Star className="w-3 h-3 fill-amber-400" />
                      <span>{driver.rating}</span>
                    </div>

                    <a
                      href={`tel:${driver.phone}`}
                      onClick={(e) => e.stopPropagation()}
                      className="p-1.5 rounded-md bg-slate-800 hover:bg-slate-700 text-slate-300 transition-colors"
                      title={`Call ${driver.name}`}
                      aria-label={`Call ${driver.name}`}
                    >
                      <Phone className="w-3.5 h-3.5" />
                    </a>

                    {onEditDriver && (
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          onEditDriver(driver);
                        }}
                        className="p-1.5 rounded-md bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-slate-100 transition-colors"
                        title="Edit driver"
                        aria-label={`Edit ${driver.name}`}
                      >
                        <Edit3 className="w-3.5 h-3.5" />
                      </button>
                    )}

                    {onToggleActive && (
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          onToggleActive(driver);
                        }}
                        disabled={isToggling}
                        className={`p-1.5 rounded-md transition-colors disabled:opacity-50 ${
                          driver.isActive
                            ? 'bg-slate-800 hover:bg-rose-500/20 text-slate-300 hover:text-rose-400'
                            : 'bg-slate-800 hover:bg-emerald-500/20 text-slate-300 hover:text-emerald-400'
                        }`}
                        title={driver.isActive ? 'Deactivate driver' : 'Activate driver'}
                        aria-label={
                          driver.isActive
                            ? `Deactivate ${driver.name}`
                            : `Activate ${driver.name}`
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
