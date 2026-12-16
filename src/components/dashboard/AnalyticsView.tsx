import React from 'react';
import {
  BarChart3,
  Package,
  CheckCircle2,
  Route as RouteIcon,
  AlertTriangle,
  Users,
  Truck,
  RefreshCw,
  Clock,
  Weight,
} from 'lucide-react';
import { AnalyticsRange, OperationalAnalytics } from '../../api/analyticsApi';
import { Panel } from '../common/Panel';
import { LoadingState, ErrorState, EmptyState } from '../common/StateFeedback';

interface AnalyticsViewProps {
  analytics: OperationalAnalytics | null;
  range: AnalyticsRange;
  onRangeChange: (range: AnalyticsRange) => void;
  isLoading: boolean;
  error: string | null;
  onRetry: () => void;
}

const RANGE_OPTIONS: { value: AnalyticsRange; label: string }[] = [
  { value: '7d', label: 'Last 7 Days' },
  { value: '30d', label: 'Last 30 Days' },
  { value: '90d', label: 'Last 90 Days' },
  { value: 'all', label: 'All Time' },
];

const formatMinutes = (minutes: number | null): string => {
  if (minutes === null) return 'N/A';
  if (minutes < 60) return `${Math.round(minutes)}m`;
  const hrs = Math.floor(minutes / 60);
  const mins = Math.round(minutes % 60);
  return mins > 0 ? `${hrs}h ${mins}m` : `${hrs}h`;
};

const formatWeight = (kg: number): string => {
  if (kg >= 1000) return `${(kg / 1000).toFixed(2)} t`;
  return `${kg.toFixed(1)} kg`;
};

export const AnalyticsView: React.FC<AnalyticsViewProps> = ({
  analytics,
  range,
  onRangeChange,
  isLoading,
  error,
  onRetry,
}) => {
  const rangeLabel =
    RANGE_OPTIONS.find((opt) => opt.value === range)?.label ?? range;

  const dailyVolume = analytics?.deliveries.dailyVolume ?? [];
  const maxDailyCount = Math.max(1, ...dailyVolume.map((d) => d.count));

  return (
    <div className="space-y-5">
      {/* Header & Range Controls */}
      <Panel
        title="Operational Analytics"
        subtitle={`Database-derived performance metrics • ${rangeLabel} • Daily buckets grouped in UTC`}
        icon={<BarChart3 className="w-4 h-4 text-sky-400" />}
        headerRight={
          <div className="flex flex-wrap items-center gap-2">
            <div
              role="group"
              aria-label="Analytics date range"
              className="inline-flex items-center rounded-lg border border-slate-800 bg-slate-950 p-1"
            >
              {RANGE_OPTIONS.map((option) => {
                const isActive = range === option.value;
                return (
                  <button
                    key={option.value}
                    type="button"
                    onClick={() => onRangeChange(option.value)}
                    disabled={isLoading}
                    className={`px-3 py-1.5 rounded-md text-xs font-semibold transition-colors ${
                      isActive
                        ? 'bg-sky-500 text-slate-950'
                        : 'text-slate-400 hover:text-slate-100 hover:bg-slate-900'
                    }`}
                  >
                    {option.label}
                  </button>
                );
              })}
            </div>

            <button
              type="button"
              onClick={onRetry}
              disabled={isLoading}
              aria-label="Refresh analytics"
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-semibold border border-slate-700 bg-slate-900 text-slate-200 hover:bg-slate-800 transition-colors disabled:opacity-50"
            >
              <RefreshCw
                className={`w-3.5 h-3.5 ${isLoading ? 'animate-spin' : ''}`}
              />
              Refresh
            </button>
          </div>
        }
      >
        {isLoading && !analytics ? (
          <LoadingState message="Aggregating operational metrics..." />
        ) : error ? (
          <ErrorState message={error} onRetry={onRetry} />
        ) : !analytics ? (
          <EmptyState
            icon={<BarChart3 className="w-5 h-5" />}
            title="No analytics available"
            message="Analytics data could not be loaded for the selected range."
          />
        ) : (
          <div className="space-y-5">
            {/* Primary KPI Strip */}
            <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
              <div className="rounded-xl border border-slate-800 bg-slate-950/60 p-4">
                <div className="flex items-center justify-between text-xs text-slate-400">
                  <span>Deliveries Created</span>
                  <Package className="w-4 h-4 text-sky-400" />
                </div>
                <div className="mt-2 font-mono text-2xl font-bold text-slate-100 tabular-nums">
                  {analytics.deliveries.total}
                </div>
                <div className="mt-1.5 flex items-center gap-3 text-[11px] text-slate-500 font-mono tabular-nums">
                  <span>{analytics.deliveries.totalPackages} packages</span>
                  <span className="inline-flex items-center gap-1">
                    <Weight className="w-3 h-3" />
                    {formatWeight(analytics.deliveries.totalWeightKg)}
                  </span>
                </div>
              </div>

              <div className="rounded-xl border border-slate-800 bg-slate-950/60 p-4">
                <div className="flex items-center justify-between text-xs text-slate-400">
                  <span>Completion Rate</span>
                  <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                </div>
                <div className="mt-2 font-mono text-2xl font-bold text-slate-100 tabular-nums">
                  {analytics.deliveries.completionRate}%
                </div>
                <div className="mt-1.5 text-[11px] text-slate-500">
                  Deliveries created in period, excluding cancellations (
                  <span className="font-mono tabular-nums">
                    {analytics.deliveries.byStatus.delivered}/
                    {analytics.deliveries.totalNonCancelled}
                  </span>
                  )
                </div>
              </div>

              <div className="rounded-xl border border-slate-800 bg-slate-950/60 p-4">
                <div className="flex items-center justify-between text-xs text-slate-400">
                  <span>Route Stop Completion</span>
                  <RouteIcon className="w-4 h-4 text-sky-400" />
                </div>
                <div className="mt-2 font-mono text-2xl font-bold text-slate-100 tabular-nums">
                  {analytics.routes.stopCompletionRate}%
                </div>
                <div className="mt-1.5 flex items-center justify-between text-[11px] text-slate-500 font-mono tabular-nums">
                  <span>
                    {analytics.routes.completedStops}/
                    {analytics.routes.totalStops} stops
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <Clock className="w-3 h-3" />
                    Avg {formatMinutes(analytics.routes.avgDurationMinutes)}
                  </span>
                </div>
              </div>

              <div className="rounded-xl border border-slate-800 bg-slate-950/60 p-4">
                <div className="flex items-center justify-between text-xs text-slate-400">
                  <span>Incidents & Resolution</span>
                  <AlertTriangle className="w-4 h-4 text-amber-400" />
                </div>
                <div className="mt-2 font-mono text-2xl font-bold text-slate-100 tabular-nums">
                  {analytics.incidents.total}
                </div>
                <div className="mt-1.5 flex items-center justify-between text-[11px] text-slate-500 font-mono tabular-nums">
                  <span>
                    {analytics.incidents.open} open •{' '}
                    {analytics.incidents.resolved} resolved
                  </span>
                  <span>
                    Avg {formatMinutes(analytics.incidents.avgResolutionMinutes)}
                  </span>
                </div>
              </div>
            </div>

            {/* Daily Created Volume + Status & Priority Breakdown */}
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
              <div className="lg:col-span-2 rounded-xl border border-slate-800 bg-slate-950/60 p-4">
                <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
                  <div>
                    <h3 className="text-sm font-semibold text-slate-100">
                      Daily Deliveries Created
                    </h3>
                    <p className="text-xs text-slate-500">
                      Order creation volume grouped by UTC calendar date
                    </p>
                  </div>
                  <span className="inline-flex items-center rounded-md border border-sky-500/20 bg-sky-500/10 px-2.5 py-0.5 text-xs font-semibold text-sky-400">
                    UTC Daily Buckets
                  </span>
                </div>

                {dailyVolume.length === 0 ? (
                  <EmptyState
                    title="No deliveries created in this range"
                    message="Select a wider date range to inspect historical creation volume."
                  />
                ) : (
                  <div className="space-y-3">
                    <div className="h-48 flex items-end gap-1.5 pt-4 pb-1 px-1 overflow-x-auto">
                      {dailyVolume.map((point) => {
                        const heightPct = Math.max(
                          6,
                          Math.round((point.count / maxDailyCount) * 100)
                        );
                        return (
                          <div
                            key={point.date}
                            className="flex-1 min-w-[26px] flex flex-col items-center gap-1.5 group"
                          >
                            <span className="font-mono text-[10px] text-slate-400 group-hover:text-sky-300 tabular-nums">
                              {point.count}
                            </span>
                            <div className="w-full h-32 flex items-end justify-center">
                              <div
                                className="w-full max-w-[28px] rounded-t-md bg-sky-500/80 group-hover:bg-sky-400 transition-colors"
                                style={{ height: `${heightPct}%` }}
                                title={`${point.date} (UTC): ${point.count} created`}
                              />
                            </div>
                            <span className="font-mono text-[10px] text-slate-500 truncate max-w-full">
                              {point.date.slice(5)}
                            </span>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}
              </div>

              <div className="rounded-xl border border-slate-800 bg-slate-950/60 p-4 space-y-5">
                <div>
                  <h3 className="text-sm font-semibold text-slate-100 mb-3">
                    Delivery Status Breakdown
                  </h3>
                  <div className="space-y-2.5">
                    {(
                      [
                        {
                          key: 'pending',
                          label: 'Pending',
                          bar: 'bg-amber-500',
                        },
                        {
                          key: 'in_transit',
                          label: 'In Transit',
                          bar: 'bg-sky-500',
                        },
                        {
                          key: 'delayed',
                          label: 'Delayed',
                          bar: 'bg-rose-500',
                        },
                        {
                          key: 'delivered',
                          label: 'Delivered',
                          bar: 'bg-emerald-500',
                        },
                        {
                          key: 'cancelled',
                          label: 'Cancelled',
                          bar: 'bg-slate-600',
                        },
                      ] as const
                    ).map((item) => {
                      const count = analytics.deliveries.byStatus[item.key];
                      const pct =
                        analytics.deliveries.total > 0
                          ? Math.round(
                              (count / analytics.deliveries.total) * 100
                            )
                          : 0;
                      return (
                        <div key={item.key} className="space-y-1">
                          <div className="flex items-center justify-between text-xs">
                            <span className="text-slate-300">{item.label}</span>
                            <span className="font-mono text-slate-200 tabular-nums">
                              {count}{' '}
                              <span className="text-slate-500">({pct}%)</span>
                            </span>
                          </div>
                          <div className="h-1.5 rounded-full bg-slate-800 overflow-hidden">
                            <div
                              className={`h-full ${item.bar}`}
                              style={{ width: `${pct}%` }}
                            />
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>

                <div className="pt-4 border-t border-slate-800">
                  <h4 className="text-xs font-semibold uppercase tracking-wider text-slate-400 mb-2.5">
                    Priority Mix
                  </h4>
                  <div className="grid grid-cols-3 gap-2 text-center">
                    {(
                      [
                        { key: 'normal', label: 'Normal', tone: 'text-slate-200' },
                        { key: 'high', label: 'High', tone: 'text-amber-400' },
                        { key: 'urgent', label: 'Urgent', tone: 'text-rose-400' },
                      ] as const
                    ).map((p) => (
                      <div
                        key={p.key}
                        className="rounded-lg border border-slate-800 bg-slate-900/70 p-2"
                      >
                        <div
                          className={`font-mono text-base font-bold tabular-nums ${p.tone}`}
                        >
                          {analytics.deliveries.byPriority[p.key]}
                        </div>
                        <div className="text-[11px] text-slate-500">
                          {p.label}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>

            {/* Fleet Snapshot & Performance */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
              <div className="rounded-xl border border-slate-800 bg-slate-950/60 p-4 space-y-4">
                <div className="flex items-center justify-between">
                  <div>
                    <h3 className="text-sm font-semibold text-slate-100 flex items-center gap-2">
                      <Users className="w-4 h-4 text-sky-400" />
                      Driver Fleet Snapshot
                    </h3>
                    <p className="text-xs text-slate-500">
                      Current live activation & operational availability
                    </p>
                  </div>
                  <span className="inline-flex items-center rounded-md border border-slate-700 bg-slate-800 px-2.5 py-0.5 text-xs font-semibold text-slate-300">
                    Live Snapshot
                  </span>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5 text-xs">
                  <div className="rounded-lg border border-slate-800 bg-slate-900/60 p-2.5">
                    <div className="text-slate-500">Active Records</div>
                    <div className="font-mono text-base font-bold text-emerald-400 tabular-nums mt-0.5">
                      {analytics.fleet.drivers.active}
                    </div>
                  </div>
                  <div className="rounded-lg border border-slate-800 bg-slate-900/60 p-2.5">
                    <div className="text-slate-500">Deactivated</div>
                    <div className="font-mono text-base font-bold text-slate-400 tabular-nums mt-0.5">
                      {analytics.fleet.drivers.deactivated}
                    </div>
                  </div>
                  <div className="rounded-lg border border-slate-800 bg-slate-900/60 p-2.5 col-span-2 sm:col-span-1">
                    <div className="text-slate-500">Available / On Del.</div>
                    <div className="font-mono text-base font-bold text-slate-100 tabular-nums mt-0.5">
                      {analytics.fleet.drivers.byStatus.available} /{' '}
                      {analytics.fleet.drivers.byStatus.on_delivery}
                    </div>
                  </div>
                </div>

                <div>
                  <h4 className="text-xs font-semibold uppercase tracking-wider text-slate-400 mb-2">
                    Top Performing Drivers (Period)
                  </h4>
                  {analytics.fleet.drivers.topPerformers.length === 0 ? (
                    <div className="rounded-lg border border-slate-800 bg-slate-900/40 p-3 text-xs text-slate-500">
                      No delivered orders attributed to drivers in this period.
                    </div>
                  ) : (
                    <div className="divide-y divide-slate-800/80 rounded-lg border border-slate-800 bg-slate-900/40">
                      {analytics.fleet.drivers.topPerformers.map((driver) => (
                        <div
                          key={driver.driverId}
                          className="px-3 py-2 flex items-center justify-between text-xs"
                        >
                          <span className="font-medium text-slate-200">
                            {driver.driverName}
                          </span>
                          <span className="font-mono font-semibold text-emerald-400 tabular-nums">
                            {driver.deliveredCount} delivered
                          </span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>

              <div className="rounded-xl border border-slate-800 bg-slate-950/60 p-4 space-y-4">
                <div className="flex items-center justify-between">
                  <div>
                    <h3 className="text-sm font-semibold text-slate-100 flex items-center gap-2">
                      <Truck className="w-4 h-4 text-sky-400" />
                      Vehicle Fleet Snapshot
                    </h3>
                    <p className="text-xs text-slate-500">
                      Current vehicle status & period utilization
                    </p>
                  </div>
                  <span className="inline-flex items-center rounded-md border border-slate-700 bg-slate-800 px-2.5 py-0.5 text-xs font-semibold text-slate-300">
                    Live Snapshot
                  </span>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5 text-xs">
                  <div className="rounded-lg border border-slate-800 bg-slate-900/60 p-2.5">
                    <div className="text-slate-500">Active Records</div>
                    <div className="font-mono text-base font-bold text-emerald-400 tabular-nums mt-0.5">
                      {analytics.fleet.vehicles.active}
                    </div>
                  </div>
                  <div className="rounded-lg border border-slate-800 bg-slate-900/60 p-2.5">
                    <div className="text-slate-500">Deactivated</div>
                    <div className="font-mono text-base font-bold text-slate-400 tabular-nums mt-0.5">
                      {analytics.fleet.vehicles.deactivated}
                    </div>
                  </div>
                  <div className="rounded-lg border border-slate-800 bg-slate-900/60 p-2.5 col-span-2 sm:col-span-1">
                    <div className="text-slate-500">Idle / Active / Maint.</div>
                    <div className="font-mono text-sm font-bold text-slate-100 tabular-nums mt-0.5">
                      {analytics.fleet.vehicles.byStatus.idle} /{' '}
                      {analytics.fleet.vehicles.byStatus.active} /{' '}
                      {analytics.fleet.vehicles.byStatus.maintenance}
                    </div>
                  </div>
                </div>

                <div>
                  <h4 className="text-xs font-semibold uppercase tracking-wider text-slate-400 mb-2">
                    Vehicle Utilization (Period)
                  </h4>
                  {analytics.fleet.vehicles.utilization.length === 0 ? (
                    <div className="rounded-lg border border-slate-800 bg-slate-900/40 p-3 text-xs text-slate-500">
                      No vehicle delivery activity recorded in this period.
                    </div>
                  ) : (
                    <div className="divide-y divide-slate-800/80 rounded-lg border border-slate-800 bg-slate-900/40">
                      {analytics.fleet.vehicles.utilization.map((v) => (
                        <div
                          key={v.vehicleId}
                          className="px-3 py-2 flex items-center justify-between text-xs"
                        >
                          <span className="font-mono font-semibold text-slate-200">
                            {v.vehiclePlate}
                          </span>
                          <div className="flex items-center gap-3 font-mono tabular-nums">
                            <span className="text-sky-400">
                              {v.activeCount} active
                            </span>
                            <span className="text-emerald-400">
                              {v.deliveredCount} delivered
                            </span>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            </div>

            {/* Routes & Incidents Breakdown */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
              <div className="rounded-xl border border-slate-800 bg-slate-950/60 p-4 space-y-3">
                <div className="flex items-center justify-between">
                  <h3 className="text-sm font-semibold text-slate-100">
                    Route Execution Summary
                  </h3>
                  <span className="font-mono text-xs text-slate-400 tabular-nums">
                    {analytics.routes.total} routes
                  </span>
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 text-center">
                  <div className="rounded-lg border border-slate-800 bg-slate-900/60 p-3">
                    <div className="font-mono text-lg font-bold text-slate-200 tabular-nums">
                      {analytics.routes.byStatus.planned}
                    </div>
                    <div className="text-[11px] text-slate-500">Planned</div>
                  </div>
                  <div className="rounded-lg border border-slate-800 bg-slate-900/60 p-3">
                    <div className="font-mono text-lg font-bold text-sky-400 tabular-nums">
                      {analytics.routes.byStatus.in_progress}
                    </div>
                    <div className="text-[11px] text-slate-500">In Progress</div>
                  </div>
                  <div className="rounded-lg border border-slate-800 bg-slate-900/60 p-3">
                    <div className="font-mono text-lg font-bold text-emerald-400 tabular-nums">
                      {analytics.routes.byStatus.completed}
                    </div>
                    <div className="text-[11px] text-slate-500">Completed</div>
                  </div>
                  <div className="rounded-lg border border-slate-800 bg-slate-900/60 p-3">
                    <div className="font-mono text-lg font-bold text-rose-400 tabular-nums">
                      {analytics.routes.byStatus.cancelled ?? 0}
                    </div>
                    <div className="text-[11px] text-slate-500">Cancelled</div>
                  </div>
                </div>
                <div className="flex flex-wrap items-center justify-between text-[11px] text-slate-400 pt-1">
                  <span>
                    {analytics.routes.completedStops} / {analytics.routes.eligibleStops ?? analytics.routes.totalStops} eligible stops completed
                  </span>
                  <span className="font-mono text-amber-400 tabular-nums">
                    {analytics.routes.skippedStops ?? 0} skipped
                  </span>
                </div>
              </div>

              <div className="rounded-xl border border-slate-800 bg-slate-950/60 p-4 space-y-3">
                <div className="flex items-center justify-between">
                  <h3 className="text-sm font-semibold text-slate-100">
                    Incident Severity & Categories
                  </h3>
                  <span className="font-mono text-xs text-slate-400 tabular-nums">
                    {analytics.incidents.resolutionRate}% resolved · {analytics.incidents.openDelayMinutes ?? 0}m open delay
                  </span>
                </div>
                <div className="grid grid-cols-3 gap-2.5 text-center">
                  <div className="rounded-lg border border-slate-800 bg-slate-900/60 p-2.5">
                    <div className="font-mono text-base font-bold text-rose-400 tabular-nums">
                      {analytics.incidents.bySeverity.high}
                    </div>
                    <div className="text-[11px] text-slate-500">High</div>
                  </div>
                  <div className="rounded-lg border border-slate-800 bg-slate-900/60 p-2.5">
                    <div className="font-mono text-base font-bold text-amber-400 tabular-nums">
                      {analytics.incidents.bySeverity.medium}
                    </div>
                    <div className="text-[11px] text-slate-500">Medium</div>
                  </div>
                  <div className="rounded-lg border border-slate-800 bg-slate-900/60 p-2.5">
                    <div className="font-mono text-base font-bold text-sky-400 tabular-nums">
                      {analytics.incidents.bySeverity.low}
                    </div>
                    <div className="text-[11px] text-slate-500">Low</div>
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-2 text-xs pt-1">
                  {(
                    Object.entries(analytics.incidents.byCategory) as [
                      string,
                      number,
                    ][]
                  ).map(([category, count]) => (
                    <div
                      key={category}
                      className="flex items-center justify-between rounded-lg border border-slate-800 bg-slate-900/40 px-2.5 py-1.5"
                    >
                      <span className="text-slate-300 truncate">{category}</span>
                      <span className="font-mono font-semibold text-slate-100 tabular-nums">
                        {count}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        )}
      </Panel>
    </div>
  );
};
