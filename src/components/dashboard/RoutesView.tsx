import React, { useState, useMemo } from 'react';
import type { Route, RouteStatus } from '../../types/dashboard';
import {
  MapPin,
  Plus,
  Search,
  Loader2,
  AlertCircle,
  RefreshCw,
  CheckCircle2,
  Clock,
  Navigation,
} from 'lucide-react';

interface RoutesViewProps {
  routes: Route[];
  isLoading?: boolean;
  error?: string | null;
  onRetry?: () => void;
  onCreateRoute?: () => void;
  onSelectRoute?: (route: Route) => void;
}

export const RoutesView: React.FC<RoutesViewProps> = ({
  routes,
  isLoading = false,
  error = null,
  onRetry,
  onCreateRoute,
  onSelectRoute,
}) => {
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [statusFilter, setStatusFilter] = useState<RouteStatus | 'all'>('all');

  const filteredRoutes = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();

    return routes.filter((r) => {
      const matchesStatus = statusFilter === 'all' || r.status === statusFilter;
      const matchesSearch =
        query === '' ||
        r.routeCode.toLowerCase().includes(query) ||
        r.driverName.toLowerCase().includes(query) ||
        r.vehiclePlate.toLowerCase().includes(query) ||
        r.stops.some((s) => s.trackingCode.toLowerCase().includes(query));

      return matchesStatus && matchesSearch;
    });
  }, [routes, searchQuery, statusFilter]);

  const activeCount = useMemo(
    () => routes.filter((r) => r.status === 'in_progress').length,
    [routes]
  );

  const renderStatusBadge = (status: RouteStatus) => {
    switch (status) {
      case 'planned':
        return (
          <span className="px-2.5 py-1 rounded-full bg-amber-500/10 text-amber-300 text-xs font-bold border border-amber-500/20 inline-flex items-center gap-1">
            <Clock className="w-3.5 h-3.5" />
            Planned
          </span>
        );
      case 'in_progress':
        return (
          <span className="px-2.5 py-1 rounded-full bg-cyan-500/10 text-cyan-400 text-xs font-bold border border-cyan-500/20 inline-flex items-center gap-1">
            <Navigation className="w-3.5 h-3.5" />
            In Progress
          </span>
        );
      case 'completed':
        return (
          <span className="px-2.5 py-1 rounded-full bg-emerald-500/10 text-emerald-400 text-xs font-bold border border-emerald-500/20 inline-flex items-center gap-1">
            <CheckCircle2 className="w-3.5 h-3.5" />
            Completed
          </span>
        );
    }
  };

  return (
    <div className="glass-panel rounded-2xl border border-slate-800 p-6 shadow-xl">
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 mb-6">
        <div>
          <div className="flex items-center gap-2">
            <MapPin className="w-5 h-5 text-indigo-400" />
            <h2 className="text-lg font-extrabold text-white tracking-tight">Delivery Routes</h2>
          </div>
          <p className="text-xs text-slate-400 mt-1">
            Ordered delivery stop sequencing, route execution, and completion tracking
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <span className="px-3 py-1.5 rounded-full bg-indigo-500/10 text-indigo-400 border border-indigo-500/20 text-xs font-bold">
            {activeCount} In Progress / {routes.length} Total
          </span>

          {onCreateRoute && (
            <button
              onClick={onCreateRoute}
              className="px-3.5 py-2 rounded-xl bg-indigo-500 hover:bg-indigo-400 text-white font-bold text-xs transition-colors flex items-center gap-2 shadow-lg shadow-indigo-500/20 shrink-0"
            >
              <Plus className="w-4 h-4 stroke-[2.5]" />
              <span>Create Route</span>
            </button>
          )}
        </div>
      </div>

      {/* Search & Status Filters */}
      <div className="flex flex-col md:flex-row gap-3 mb-6">
        <div className="relative flex-1">
          <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none">
            <Search className="w-4 h-4 text-slate-400" />
          </div>
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search by route code, driver, vehicle plate, or stop tracking code..."
            className="w-full pl-10 pr-16 py-2.5 bg-slate-950/60 border border-slate-800 rounded-xl text-sm text-slate-100 placeholder-slate-500 focus:outline-none focus:border-indigo-500 transition-all"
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

        <div className="flex items-center gap-1 p-1 bg-slate-950/80 rounded-xl border border-slate-800 self-start">
          {(['all', 'planned', 'in_progress', 'completed'] as const).map((status) => {
            const isSelected = statusFilter === status;
            const labels = {
              all: 'All',
              planned: 'Planned',
              in_progress: 'In Progress',
              completed: 'Completed',
            };
            return (
              <button
                key={status}
                onClick={() => setStatusFilter(status)}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${
                  isSelected
                    ? 'bg-indigo-500 text-white font-bold shadow'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                {labels[status]}
              </button>
            );
          })}
        </div>
      </div>

      {/* Loading / Error / Empty / List */}
      {isLoading ? (
        <div className="flex flex-col items-center justify-center p-10 bg-slate-950/40 border border-slate-800/80 rounded-xl space-y-3">
          <Loader2 className="w-8 h-8 text-indigo-400 animate-spin" />
          <p className="text-slate-400 text-sm">Loading routes...</p>
        </div>
      ) : error ? (
        <div className="p-6 bg-red-950/40 border border-red-900/50 rounded-xl text-center space-y-3">
          <div className="flex items-center justify-center gap-2 text-red-400 text-sm font-semibold">
            <AlertCircle className="w-4 h-4" />
            <span>Failed to load routes</span>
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
      ) : filteredRoutes.length === 0 ? (
        <div className="p-10 bg-slate-950/40 border border-slate-800/80 rounded-xl text-center">
          <p className="text-slate-400 text-sm font-medium">
            {routes.length === 0
              ? 'No routes created yet. Dispatch deliveries and group them into an ordered route.'
              : 'No routes match your current search or status filter.'}
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {filteredRoutes.map((r) => {
            const progressPercent =
              r.totalStops > 0
                ? Math.round((r.completedStops / r.totalStops) * 100)
                : 0;
            return (
              <div
                key={r.id}
                onClick={() => onSelectRoute?.(r)}
                className={`p-5 rounded-xl bg-slate-950/60 border border-slate-800 transition-all ${
                  onSelectRoute ? 'cursor-pointer hover:border-slate-700' : ''
                }`}
              >
                <div className="flex items-center justify-between mb-3">
                  <span className="font-mono font-extrabold text-cyan-400 text-base">
                    {r.routeCode}
                  </span>
                  {renderStatusBadge(r.status)}
                </div>

                <div className="space-y-2 py-3 border-y border-slate-800/80 text-xs">
                  <div className="flex justify-between text-slate-400">
                    <span>Driver & Vehicle:</span>
                    <span className="font-semibold text-slate-200">
                      {r.driverName} ({r.vehiclePlate})
                    </span>
                  </div>
                  <div className="flex justify-between text-slate-400">
                    <span>Stops:</span>
                    <span className="font-mono font-semibold text-slate-200">
                      {r.totalStops} stop{r.totalStops === 1 ? '' : 's'}
                    </span>
                  </div>
                </div>

                {/* Progress bar */}
                <div className="mt-4">
                  <div className="flex items-center justify-between text-xs mb-1.5">
                    <span className="text-slate-400 font-medium">
                      Progress ({r.completedStops} / {r.totalStops} stops)
                    </span>
                    <span className="font-mono font-bold text-cyan-400">{progressPercent}%</span>
                  </div>
                  <div className="w-full bg-slate-800 h-2.5 rounded-full overflow-hidden">
                    <div
                      className="bg-gradient-to-r from-cyan-500 to-blue-500 h-full rounded-full transition-all duration-500"
                      style={{ width: `${progressPercent}%` }}
                    />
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
