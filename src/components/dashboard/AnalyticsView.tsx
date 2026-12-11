import React from 'react';
import {
  BarChart3,
  Package,
  CheckCircle2,
  MapPin,
  AlertTriangle,
  Users,
  Truck,
  RefreshCw,
  Loader2,
  AlertCircle,
  Clock,
} from 'lucide-react';
import type { AnalyticsRange, OperationalAnalytics } from '../../api/analyticsApi';

interface AnalyticsViewProps {
  analytics: OperationalAnalytics | null;
  range: AnalyticsRange;
  onRangeChange: (range: AnalyticsRange) => void;
  isLoading: boolean;
  error: string | null;
  onRetry: () => void;
}

const RANGE_OPTIONS: Array<{ id: AnalyticsRange; label: string }> = [
  { id: '7d', label: 'Last 7 Days' },
  { id: '30d', label: 'Last 30 Days' },
  { id: '90d', label: 'Last 90 Days' },
  { id: 'all', label: 'All Time' },
];

const formatMinutes = (minutes: number | null): string => {
  if (minutes === null) return 'N/A';
  if (minutes < 60) return `${minutes} min`;
  const hrs = Math.floor(minutes / 60);
  const mins = minutes % 60;
  return mins > 0 ? `${hrs}h ${mins}m` : `${hrs}h`;
};

export const AnalyticsView: React.FC<AnalyticsViewProps> = ({
  analytics,
  range,
  onRangeChange,
  isLoading,
  error,
  onRetry,
}) => {
  return (
    <div className="space-y-6">
      {/* Header & Date Range Controls */}
      <div className="glass-panel rounded-2xl border border-slate-800 p-6 shadow-xl flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <BarChart3 className="w-5 h-5 text-cyan-400" />
            <h2 className="text-lg font-extrabold text-white tracking-tight">
              Operational Analytics
            </h2>
          </div>
          <p className="text-xs text-slate-400 mt-1">
            Database-aggregated delivery, fleet, route, and incident metrics • Daily buckets grouped in UTC
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div className="flex items-center gap-1 p-1 bg-slate-950/80 rounded-xl border border-slate-800">
            {RANGE_OPTIONS.map((opt) => {
              const isSelected = range === opt.id;
              return (
                <button
                  key={opt.id}
                  onClick={() => onRangeChange(opt.id)}
                  disabled={isLoading}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all disabled:opacity-60 ${
                    isSelected
                      ? 'bg-cyan-500 text-slate-950 font-bold shadow'
                      : 'text-slate-400 hover:text-slate-200'
                  }`}
                >
                  {opt.label}
                </button>
              );
            })}
          </div>

          <button
            onClick={onRetry}
            disabled={isLoading}
            className="px-3.5 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-bold flex items-center gap-1.5 transition-colors disabled:opacity-60"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${isLoading ? 'animate-spin' : ''}`} />
            <span>Refresh</span>
          </button>
        </div>
      </div>

      {/* Loading State */}
      {isLoading ? (
        <div className="glass-panel rounded-2xl border border-slate-800 p-12 flex flex-col items-center justify-center space-y-3">
          <Loader2 className="w-8 h-8 text-cyan-400 animate-spin" />
          <p className="text-slate-400 text-sm">Aggregating operational analytics...</p>
        </div>
      ) : error ? (
        /* Error State */
        <div className="p-8 bg-red-950/40 border border-red-900/50 rounded-2xl text-center space-y-3">
          <div className="flex items-center justify-center gap-2 text-red-400 text-sm font-semibold">
            <AlertCircle className="w-5 h-5" />
            <span>Failed to load operational analytics</span>
          </div>
          <p className="text-red-300/80 text-xs">{error}</p>
          <button
            onClick={onRetry}
            className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-bold inline-flex items-center gap-1.5"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            Retry
          </button>
        </div>
      ) : !analytics ? (
        /* Empty Fallback */
        <div className="glass-panel rounded-2xl border border-slate-800 p-10 text-center text-slate-400 text-sm">
          No analytics data available.
        </div>
      ) : (
        <>
          {/* KPI Summary Row */}
          <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
            <div className="glass-panel p-5 rounded-2xl border border-slate-800">
              <div className="flex items-center justify-between mb-2">
                <span className="text-xs font-bold text-slate-400 uppercase tracking-wider">
                  Deliveries Created
                </span>
                <Package className="w-4 h-4 text-cyan-400" />
              </div>
              <p className="text-3xl font-extrabold text-white">{analytics.deliveries.total}</p>
              <p className="text-xs text-slate-400 mt-2">
                {analytics.deliveries.totalPackages} packages • {analytics.deliveries.totalWeightKg} kg
              </p>
            </div>

            <div className="glass-panel p-5 rounded-2xl border border-slate-800">
              <div className="flex items-center justify-between mb-2">
                <span className="text-xs font-bold text-slate-400 uppercase tracking-wider">
                  Completion Rate
                </span>
                <CheckCircle2 className="w-4 h-4 text-emerald-400" />
              </div>
              <p className="text-3xl font-extrabold text-emerald-400">
                {analytics.deliveries.completionRate}%
              </p>
              <p className="text-[11px] text-slate-400 mt-2">
                Deliveries created in period, excluding cancellations ({analytics.deliveries.byStatus.delivered}/{analytics.deliveries.totalNonCancelled})
              </p>
            </div>

            <div className="glass-panel p-5 rounded-2xl border border-slate-800">
              <div className="flex items-center justify-between mb-2">
                <span className="text-xs font-bold text-slate-400 uppercase tracking-wider">
                  Route Stop Completion
                </span>
                <MapPin className="w-4 h-4 text-indigo-400" />
              </div>
              <p className="text-3xl font-extrabold text-indigo-400">
                {analytics.routes.stopCompletionRate}%
              </p>
              <p className="text-xs text-slate-400 mt-2">
                {analytics.routes.completedStops} / {analytics.routes.totalStops} stops • Avg duration:{' '}
                <span className="text-slate-200 font-semibold">
                  {formatMinutes(analytics.routes.avgDurationMinutes)}
                </span>
              </p>
            </div>

            <div className="glass-panel p-5 rounded-2xl border border-slate-800">
              <div className="flex items-center justify-between mb-2">
                <span className="text-xs font-bold text-slate-400 uppercase tracking-wider">
                  Incident Resolution
                </span>
                <AlertTriangle className="w-4 h-4 text-rose-400" />
              </div>
              <p className="text-3xl font-extrabold text-white">
                {analytics.incidents.resolutionRate}%
              </p>
              <p className="text-xs text-slate-400 mt-2">
                {analytics.incidents.resolved} / {analytics.incidents.total} resolved • Avg time:{' '}
                <span className="text-slate-200 font-semibold">
                  {formatMinutes(analytics.incidents.avgResolutionMinutes)}
                </span>
              </p>
            </div>
          </div>

          {/* Delivery Status Distribution + Daily Created Volume */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Status & Priority Breakdown */}
            <div className="glass-panel rounded-2xl border border-slate-800 p-6 space-y-5">
              <h3 className="text-sm font-extrabold text-white uppercase tracking-wider">
                Delivery Status & Priority Breakdown
              </h3>

              <div className="space-y-3">
                {(
                  [
                    { key: 'delivered', label: 'Delivered', color: 'bg-emerald-500' },
                    { key: 'in_transit', label: 'In Transit', color: 'bg-cyan-500' },
                    { key: 'pending', label: 'Pending', color: 'bg-amber-500' },
                    { key: 'delayed', label: 'Delayed', color: 'bg-rose-500' },
                    { key: 'cancelled', label: 'Cancelled', color: 'bg-slate-600' },
                  ] as const
                ).map(({ key, label, color }) => {
                  const count = analytics.deliveries.byStatus[key];
                  const pct =
                    analytics.deliveries.total > 0
                      ? Math.round((count / analytics.deliveries.total) * 100)
                      : 0;
                  return (
                    <div key={key} className="space-y-1">
                      <div className="flex justify-between text-xs">
                        <span className="text-slate-300 font-medium">{label}</span>
                        <span className="font-mono text-slate-200 font-bold">
                          {count} ({pct}%)
                        </span>
                      </div>
                      <div className="w-full h-2 rounded-full bg-slate-800 overflow-hidden">
                        <div className={`h-full rounded-full ${color}`} style={{ width: `${pct}%` }} />
                      </div>
                    </div>
                  );
                })}
              </div>

              <div className="pt-4 border-t border-slate-800 grid grid-cols-4 gap-2 text-center">
                {(['low', 'normal', 'high', 'urgent'] as const).map((prio) => (
                  <div key={prio} className="p-2.5 rounded-xl bg-slate-950/60 border border-slate-800">
                    <span className="block text-[10px] uppercase font-bold text-slate-400">
                      {prio}
                    </span>
                    <span className="text-base font-extrabold text-white font-mono">
                      {analytics.deliveries.byPriority[prio]}
                    </span>
                  </div>
                ))}
              </div>
            </div>

            {/* Daily Deliveries Created (UTC) */}
            <div className="glass-panel rounded-2xl border border-slate-800 p-6 flex flex-col justify-between">
              <div>
                <h3 className="text-sm font-extrabold text-white uppercase tracking-wider">
                  Daily Deliveries Created (UTC)
                </h3>
                <p className="text-xs text-slate-400 mt-1">
                  Volume of new delivery orders created per UTC day in selected period
                </p>
              </div>

              {analytics.deliveries.dailyVolume.length === 0 ? (
                <div className="py-12 text-center text-xs text-slate-500">
                  No deliveries created in this date range.
                </div>
              ) : (
                <div className="mt-6">
                  {(() => {
                    const points = analytics.deliveries.dailyVolume;
                    const maxCount = Math.max(...points.map((p) => p.count), 1);
                    const chartWidth = Math.max(points.length * 44, 320);
                    const chartHeight = 160;
                    const barAreaHeight = 124;

                    return (
                      <div className="overflow-x-auto">
                        <svg
                          viewBox={`0 0 ${chartWidth} ${chartHeight}`}
                          className="w-full h-44 min-w-[300px]"
                          role="img"
                          aria-label="Daily deliveries created bar chart"
                        >
                          {points.map((point, idx) => {
                            const barHeight = Math.max(
                              (point.count / maxCount) * barAreaHeight,
                              4
                            );
                            const x = idx * 44 + 12;
                            const y = barAreaHeight - barHeight + 14;
                            const shortDate = point.date.slice(5); // MM-DD
                            return (
                              <g key={point.date}>
                                <rect
                                  x={x}
                                  y={y}
                                  width={24}
                                  height={barHeight}
                                  rx={4}
                                  className="fill-cyan-500/80 hover:fill-cyan-400 transition-colors"
                                />
                                <text
                                  x={x + 12}
                                  y={y - 4}
                                  textAnchor="middle"
                                  className="fill-slate-200 text-[10px] font-mono font-bold"
                                >
                                  {point.count}
                                </text>
                                <text
                                  x={x + 12}
                                  y={chartHeight - 4}
                                  textAnchor="middle"
                                  className="fill-slate-400 text-[9px] font-mono"
                                >
                                  {shortDate}
                                </text>
                              </g>
                            );
                          })}
                        </svg>
                      </div>
                    );
                  })()}
                </div>
              )}
            </div>
          </div>

          {/* Fleet Activation vs Operational Status */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Drivers Snapshot */}
            <div className="glass-panel rounded-2xl border border-slate-800 p-6 space-y-5">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-extrabold text-white uppercase tracking-wider flex items-center gap-2">
                  <Users className="w-4 h-4 text-emerald-400" />
                  Driver Fleet Snapshot
                </h3>
                <div className="flex items-center gap-2 text-xs">
                  <span className="px-2 py-0.5 rounded bg-emerald-500/10 text-emerald-400 font-bold">
                    {analytics.fleet.drivers.active} Active
                  </span>
                  <span className="px-2 py-0.5 rounded bg-slate-800 text-slate-400 font-bold">
                    {analytics.fleet.drivers.deactivated} Deactivated
                  </span>
                </div>
              </div>

              <div className="grid grid-cols-4 gap-2 text-center">
                {(
                  [
                    { key: 'available', label: 'Available', color: 'text-emerald-400' },
                    { key: 'on_delivery', label: 'On Delivery', color: 'text-cyan-400' },
                    { key: 'resting', label: 'Resting', color: 'text-indigo-400' },
                    { key: 'offline', label: 'Offline', color: 'text-slate-400' },
                  ] as const
                ).map(({ key, label, color }) => (
                  <div key={key} className="p-2.5 rounded-xl bg-slate-950/60 border border-slate-800">
                    <span className="block text-[10px] font-bold text-slate-400">{label}</span>
                    <span className={`text-lg font-extrabold font-mono ${color}`}>
                      {analytics.fleet.drivers.byStatus[key]}
                    </span>
                  </div>
                ))}
              </div>

              <div>
                <h4 className="text-xs font-bold text-slate-400 uppercase mb-2">
                  Top Drivers (Delivered in Period)
                </h4>
                {analytics.fleet.drivers.topPerformers.length === 0 ? (
                  <p className="text-xs text-slate-500 py-3">
                    No delivered orders with assigned drivers in this period.
                  </p>
                ) : (
                  <div className="space-y-1.5">
                    {analytics.fleet.drivers.topPerformers.map((d) => (
                      <div
                        key={d.driverId}
                        className="flex items-center justify-between px-3 py-2 rounded-lg bg-slate-950/60 border border-slate-800 text-xs"
                      >
                        <span className="font-semibold text-slate-200">{d.driverName}</span>
                        <span className="font-mono font-bold text-emerald-400">
                          {d.deliveredCount} delivered
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>

            {/* Vehicles Snapshot */}
            <div className="glass-panel rounded-2xl border border-slate-800 p-6 space-y-5">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-extrabold text-white uppercase tracking-wider flex items-center gap-2">
                  <Truck className="w-4 h-4 text-cyan-400" />
                  Vehicle Fleet Snapshot
                </h3>
                <div className="flex items-center gap-2 text-xs">
                  <span className="px-2 py-0.5 rounded bg-cyan-500/10 text-cyan-400 font-bold">
                    {analytics.fleet.vehicles.active} Active
                  </span>
                  <span className="px-2 py-0.5 rounded bg-slate-800 text-slate-400 font-bold">
                    {analytics.fleet.vehicles.deactivated} Deactivated
                  </span>
                </div>
              </div>

              <div className="grid grid-cols-3 gap-2 text-center">
                {(
                  [
                    { key: 'active', label: 'In Use (Active)', color: 'text-emerald-400' },
                    { key: 'idle', label: 'Idle (Ready)', color: 'text-cyan-400' },
                    { key: 'maintenance', label: 'Maintenance', color: 'text-amber-400' },
                  ] as const
                ).map(({ key, label, color }) => (
                  <div key={key} className="p-2.5 rounded-xl bg-slate-950/60 border border-slate-800">
                    <span className="block text-[10px] font-bold text-slate-400">{label}</span>
                    <span className={`text-lg font-extrabold font-mono ${color}`}>
                      {analytics.fleet.vehicles.byStatus[key]}
                    </span>
                  </div>
                ))}
              </div>

              <div>
                <h4 className="text-xs font-bold text-slate-400 uppercase mb-2">
                  Vehicle Utilization (Delivered & Active in Period)
                </h4>
                {analytics.fleet.vehicles.utilization.length === 0 ? (
                  <p className="text-xs text-slate-500 py-3">
                    No vehicle-assigned deliveries in this period.
                  </p>
                ) : (
                  <div className="space-y-1.5">
                    {analytics.fleet.vehicles.utilization.map((v) => (
                      <div
                        key={v.vehicleId}
                        className="flex items-center justify-between px-3 py-2 rounded-lg bg-slate-950/60 border border-slate-800 text-xs"
                      >
                        <span className="font-mono font-bold text-cyan-400">{v.vehiclePlate}</span>
                        <span className="font-mono text-slate-300">
                          <span className="text-emerald-400 font-bold">{v.deliveredCount}</span> delivered •{' '}
                          <span className="text-amber-300 font-bold">{v.activeCount}</span> active
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Routes & Incidents Breakdown */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="glass-panel rounded-2xl border border-slate-800 p-6 space-y-4">
              <h3 className="text-sm font-extrabold text-white uppercase tracking-wider flex items-center gap-2">
                <Clock className="w-4 h-4 text-indigo-400" />
                Route Execution Summary
              </h3>
              <div className="grid grid-cols-3 gap-3 text-center">
                <div className="p-3 rounded-xl bg-slate-950/60 border border-slate-800">
                  <span className="block text-[10px] font-bold text-slate-400 uppercase">Planned</span>
                  <span className="text-xl font-extrabold font-mono text-amber-300">
                    {analytics.routes.byStatus.planned}
                  </span>
                </div>
                <div className="p-3 rounded-xl bg-slate-950/60 border border-slate-800">
                  <span className="block text-[10px] font-bold text-slate-400 uppercase">In Progress</span>
                  <span className="text-xl font-extrabold font-mono text-cyan-400">
                    {analytics.routes.byStatus.in_progress}
                  </span>
                </div>
                <div className="p-3 rounded-xl bg-slate-950/60 border border-slate-800">
                  <span className="block text-[10px] font-bold text-slate-400 uppercase">Completed</span>
                  <span className="text-xl font-extrabold font-mono text-emerald-400">
                    {analytics.routes.byStatus.completed}
                  </span>
                </div>
              </div>
            </div>

            <div className="glass-panel rounded-2xl border border-slate-800 p-6 space-y-4">
              <h3 className="text-sm font-extrabold text-white uppercase tracking-wider flex items-center gap-2">
                <AlertTriangle className="w-4 h-4 text-rose-400" />
                Incident Severity & Categories
              </h3>
              <div className="grid grid-cols-3 gap-3 text-center">
                {(['high', 'medium', 'low'] as const).map((sev) => (
                  <div key={sev} className="p-3 rounded-xl bg-slate-950/60 border border-slate-800">
                    <span className="block text-[10px] font-bold text-slate-400 uppercase">
                      {sev}
                    </span>
                    <span className="text-xl font-extrabold font-mono text-white">
                      {analytics.incidents.bySeverity[sev]}
                    </span>
                  </div>
                ))}
              </div>
              <div className="grid grid-cols-2 gap-2 text-xs">
                {(
                  [
                    'Traffic Delay',
                    'Customer Unavailable',
                    'Vehicle Malfunction',
                    'Address Error',
                  ] as const
                ).map((cat) => (
                  <div
                    key={cat}
                    className="flex justify-between px-3 py-2 rounded-lg bg-slate-950/60 border border-slate-800"
                  >
                    <span className="text-slate-300 truncate">{cat}</span>
                    <span className="font-mono font-bold text-white ml-2">
                      {analytics.incidents.byCategory[cat]}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </>
      )}
    </div>
  );
};
