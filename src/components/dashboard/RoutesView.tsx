import React, { useMemo, useState } from 'react';
import {
  MapPin,
  Plus,
  User,
  Truck,
  ArrowRight,
  CheckCircle2,
  Clock,
  Navigation,
} from 'lucide-react';
import { Route, RouteStatus } from '../../types/dashboard';
import { Panel } from '../common/Panel';
import { FilterToolbar, FilterTabOption } from '../common/FilterToolbar';
import { LoadingState, ErrorState, EmptyState } from '../common/StateFeedback';

interface RoutesViewProps {
  routes: Route[];
  isLoading?: boolean;
  error?: string | null;
  onRetry?: () => void;
  onCreateRoute?: () => void;
  onSelectRoute?: (route: Route) => void;
}

type StatusFilter = 'all' | RouteStatus;

const STATUS_BADGE: Record<
  RouteStatus,
  { label: string; classes: string }
> = {
  planned: {
    label: 'Planned',
    classes: 'bg-slate-800 text-slate-300 border-slate-700',
  },
  in_progress: {
    label: 'In Progress',
    classes: 'bg-sky-500/10 text-sky-400 border-sky-500/20',
  },
  completed: {
    label: 'Completed',
    classes: 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20',
  },
  cancelled: {
    label: 'Cancelled',
    classes: 'bg-rose-500/10 text-rose-400 border-rose-500/20',
  },
};

export const RoutesView: React.FC<RoutesViewProps> = ({
  routes,
  isLoading = false,
  error = null,
  onRetry,
  onCreateRoute,
  onSelectRoute,
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('all');

  const counts = useMemo(
    () => ({
      all: routes.length,
      planned: routes.filter((r) => r.status === 'planned').length,
      in_progress: routes.filter((r) => r.status === 'in_progress').length,
      completed: routes.filter((r) => r.status === 'completed').length,
      cancelled: routes.filter((r) => r.status === 'cancelled').length,
    }),
    [routes]
  );

  const filterTabs: FilterTabOption[] = useMemo(
    () => [
      { id: 'all', label: 'All', count: counts.all },
      { id: 'planned', label: 'Planned', count: counts.planned },
      { id: 'in_progress', label: 'In Progress', count: counts.in_progress },
      { id: 'completed', label: 'Completed', count: counts.completed },
      { id: 'cancelled', label: 'Cancelled', count: counts.cancelled },
    ],
    [counts]
  );

  const filteredRoutes = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    return routes.filter((route) => {
      if (statusFilter !== 'all' && route.status !== statusFilter) {
        return false;
      }
      if (!query) return true;
      return (
        route.routeCode.toLowerCase().includes(query) ||
        route.driverName.toLowerCase().includes(query) ||
        route.vehiclePlate.toLowerCase().includes(query) ||
        route.stops.some(
          (s) =>
            s.trackingCode.toLowerCase().includes(query) ||
            s.destinationAddress.toLowerCase().includes(query) ||
            s.destinationCity.toLowerCase().includes(query) ||
            s.customerName.toLowerCase().includes(query)
        )
      );
    });
  }, [routes, searchQuery, statusFilter]);

  return (
    <div className="space-y-4">
      <Panel
        title="Routes & Stops"
        subtitle="Multi-stop route planning, stop sequencing, and live execution"
        icon={<Navigation className="w-4 h-4 text-sky-400" />}
        headerRight={
          onCreateRoute && (
            <button
              type="button"
              onClick={onCreateRoute}
              className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg text-xs font-semibold bg-sky-500 hover:bg-sky-400 text-slate-950 transition-colors"
            >
              <Plus className="w-3.5 h-3.5" />
              Create Route
            </button>
          )
        }
      >
        <FilterToolbar
          searchValue={searchQuery}
          onSearchChange={setSearchQuery}
          searchPlaceholder="Search route code, driver, plate, tracking code..."
          tabs={filterTabs}
          activeTab={statusFilter}
          onTabChange={(id) => setStatusFilter(id as StatusFilter)}
        />

        <div className="mt-4">
          {isLoading ? (
            <LoadingState message="Loading routes..." />
          ) : error ? (
            <ErrorState message={error} onRetry={onRetry} />
          ) : filteredRoutes.length === 0 ? (
            <EmptyState
              icon={<MapPin className="w-5 h-5" />}
              title={
                routes.length === 0
                  ? 'No routes created yet'
                  : 'No routes match your filters'
              }
              message={
                routes.length === 0
                  ? 'Create a multi-stop route from unassigned pending or delayed deliveries.'
                  : 'Try clearing your search query or switching status tabs.'
              }
              action={
                routes.length === 0 && onCreateRoute ? (
                  <button
                    type="button"
                    onClick={onCreateRoute}
                    className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg text-xs font-semibold bg-sky-500 hover:bg-sky-400 text-slate-950 transition-colors"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    Create First Route
                  </button>
                ) : undefined
              }
            />
          ) : (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
              {filteredRoutes.map((route) => {
                const statusMeta = STATUS_BADGE[route.status];
                const progressPct =
                  route.totalStops > 0
                    ? Math.round((route.completedStops / route.totalStops) * 100)
                    : 0;
                const nextPendingIndex = route.stops.findIndex(
                  (s) => s.status === 'pending'
                );

                return (
                  <div
                    key={route.id}
                    onClick={() => onSelectRoute?.(route)}
                    role="button"
                    tabIndex={0}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        onSelectRoute?.(route);
                      }
                    }}
                    className="text-left rounded-xl border border-slate-800 bg-slate-950/60 hover:border-slate-700 hover:bg-slate-900/70 transition-colors p-4 flex flex-col gap-3.5 cursor-pointer focus:outline-none focus:ring-2 focus:ring-sky-500/40"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="font-mono text-sm font-semibold text-slate-100 tabular-nums">
                            {route.routeCode}
                          </span>
                          <span
                            className={`inline-flex items-center rounded-md border px-2 py-0.5 text-[11px] font-semibold ${statusMeta.classes}`}
                          >
                            {statusMeta.label}
                          </span>
                        </div>
                        <div className="mt-1.5 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-400">
                          <span className="inline-flex items-center gap-1.5">
                            <User className="w-3.5 h-3.5 text-slate-500" />
                            <span className="text-slate-200 font-medium">
                              {route.driverName}
                            </span>
                          </span>
                          <span className="inline-flex items-center gap-1.5">
                            <Truck className="w-3.5 h-3.5 text-slate-500" />
                            <span className="font-mono text-slate-300">
                              {route.vehiclePlate}
                            </span>
                          </span>
                        </div>
                      </div>

                      <div className="text-right shrink-0">
                        <div className="font-mono text-sm font-semibold text-slate-100 tabular-nums">
                          {route.completedStops}/{route.totalStops}
                        </div>
                        <div className="text-[11px] text-slate-500">stops</div>
                      </div>
                    </div>

                    <div>
                      <div className="flex items-center justify-between text-[11px] text-slate-400 mb-1.5">
                        <span>Execution progress</span>
                        <span className="font-mono tabular-nums text-slate-300">
                          {progressPct}%
                        </span>
                      </div>
                      <div className="h-1.5 w-full rounded-full bg-slate-800 overflow-hidden">
                        <div
                          className={`h-full transition-all duration-300 ${
                            route.status === 'completed'
                              ? 'bg-emerald-500'
                              : 'bg-sky-500'
                          }`}
                          style={{ width: `${progressPct}%` }}
                        />
                      </div>
                    </div>

                    <div className="space-y-1.5 pt-1 border-t border-slate-800/80">
                      {route.stops.slice(0, 3).map((stop, idx) => {
                        const isCompleted = stop.status === 'completed';
                        const isNextActive =
                          route.status === 'in_progress' &&
                          idx === nextPendingIndex;

                        return (
                          <div
                            key={stop.deliveryId}
                            className="flex items-center justify-between gap-2 text-xs"
                          >
                            <div className="flex items-center gap-2 min-w-0">
                              <span
                                className={`w-5 h-5 rounded-md flex items-center justify-center font-mono text-[10px] font-semibold shrink-0 ${
                                  isCompleted
                                    ? 'bg-emerald-500/15 text-emerald-400 border border-emerald-500/30'
                                    : isNextActive
                                    ? 'bg-sky-500/15 text-sky-400 border border-sky-500/30'
                                    : 'bg-slate-800 text-slate-400 border border-slate-700'
                                }`}
                              >
                                {stop.sequence}
                              </span>
                              <span className="font-mono text-[11px] text-slate-300 shrink-0">
                                {stop.trackingCode}
                              </span>
                              <span className="text-slate-400 truncate">
                                {stop.destinationAddress}, {stop.destinationCity}
                              </span>
                            </div>
                            <span className="shrink-0">
                              {isCompleted ? (
                                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
                              ) : isNextActive ? (
                                <span className="text-[10px] font-semibold text-sky-400 uppercase tracking-wider">
                                  Next
                                </span>
                              ) : (
                                <Clock className="w-3.5 h-3.5 text-slate-600" />
                              )}
                            </span>
                          </div>
                        );
                      })}
                      {route.stops.length > 3 && (
                        <div className="text-[11px] text-slate-500 pl-7">
                          +{route.stops.length - 3} more stop
                          {route.stops.length - 3 === 1 ? '' : 's'}
                        </div>
                      )}
                    </div>

                    <div className="flex items-center justify-between pt-2 border-t border-slate-800/80 text-xs">
                      <span className="text-slate-500">
                        {route.status === 'planned'
                          ? 'Ready to reorder or start'
                          : route.status === 'in_progress'
                          ? 'Click to manage stops'
                          : 'Completed route record'}
                      </span>
                      <span className="inline-flex items-center gap-1 text-sky-400 font-medium">
                        Manage Route
                        <ArrowRight className="w-3.5 h-3.5" />
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </Panel>
    </div>
  );
};
