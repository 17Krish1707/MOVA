import React, { useEffect, useState } from 'react';
import {
  Route as RouteIcon,
  User,
  Truck,
  ArrowUp,
  ArrowDown,
  CheckCircle2,
  Clock,
  Play,
  Save,
  AlertCircle,
  Loader2,
  MapPin,
} from 'lucide-react';
import { Route, RouteStop } from '../../types/dashboard';
import { DrawerShell } from '../common/DrawerShell';

interface RouteDetailsModalProps {
  route: Route | null;
  onClose: () => void;
  onReorderStops: (routeId: string, deliveryIds: string[]) => Promise<void>;
  onStartRoute: (routeId: string) => Promise<void>;
  onCompleteStop: (routeId: string, deliveryId: string) => Promise<void>;
  onSkipStop?: (routeId: string, deliveryId: string, reason?: string) => Promise<void>;
  onCancelRoute?: (routeId: string, reason?: string) => Promise<void>;
  isMutating: boolean;
  mutationError: string | null;
  readOnly?: boolean;
}

const STATUS_BADGE: Record<
  Route['status'],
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

export const RouteDetailsModal: React.FC<RouteDetailsModalProps> = ({
  route,
  onClose,
  onReorderStops,
  onStartRoute,
  onCompleteStop,
  onSkipStop,
  onCancelRoute,
  isMutating,
  mutationError,
  readOnly = false,
}) => {
  const [draftStops, setDraftStops] = useState<RouteStop[]>([]);

  useEffect(() => {
    if (route) {
      setDraftStops([...route.stops].sort((a, b) => a.sequence - b.sequence));
    } else {
      setDraftStops([]);
    }
  }, [route]);

  const hasOrderChanges = Boolean(
    route &&
      draftStops.some((s, idx) => s.deliveryId !== route.stops[idx]?.deliveryId)
  );

  const moveStop = (index: number, direction: -1 | 1) => {
    if (!route || route.status !== 'planned' || isMutating) return;
    const target = index + direction;
    if (target < 0 || target >= draftStops.length) return;
    setDraftStops((prev) => {
      const next = [...prev];
      const temp = next[index];
      next[index] = next[target];
      next[target] = temp;
      return next;
    });
  };

  const handleSaveOrder = async () => {
    if (!route || !hasOrderChanges) return;
    await onReorderStops(
      route.id,
      draftStops.map((s) => s.deliveryId)
    );
  };

  const statusMeta = route ? STATUS_BADGE[route.status] : STATUS_BADGE.planned;
  const progressPct =
    route && route.totalStops > 0
      ? Math.round((route.completedStops / route.totalStops) * 100)
      : 0;

  const nextPendingIndex = draftStops.findIndex((s) => s.status === 'pending');

  return (
    <DrawerShell
      isOpen={Boolean(route)}
      onClose={onClose}
      title={route ? route.routeCode : 'Route Details'}
      subtitle={route ? 'Multi-stop route execution & stop sequence' : undefined}
      headerLeft={
        <div className="w-9 h-9 rounded-lg bg-sky-500/10 border border-sky-500/30 flex items-center justify-center shrink-0">
          <RouteIcon className="w-4 h-4 text-sky-400" />
        </div>
      }
      headerActions={
        route ? (
          <span
            className={`inline-flex items-center rounded-md border px-2.5 py-0.5 text-xs font-semibold ${statusMeta.classes}`}
          >
            {statusMeta.label}
          </span>
        ) : undefined
      }
      disableClose={isMutating}
      footer={
        route && (
          <div className="flex flex-wrap items-center justify-between gap-3 w-full">
            <button
              type="button"
              onClick={onClose}
              disabled={isMutating}
              className="px-4 py-2 rounded-lg text-xs font-semibold text-slate-300 bg-slate-800 hover:bg-slate-700 transition-colors disabled:opacity-50"
            >
              Close
            </button>

            {!readOnly && (
              <div className="flex items-center gap-2">
                {route.status === 'planned' && hasOrderChanges && (
                  <button
                    type="button"
                    onClick={handleSaveOrder}
                    disabled={isMutating}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-semibold bg-slate-800 hover:bg-slate-700 text-slate-100 border border-slate-700 transition-colors disabled:opacity-50"
                  >
                    {isMutating ? (
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    ) : (
                      <Save className="w-3.5 h-3.5" />
                    )}
                    Save Stop Order
                  </button>
                )}

                {route.status === 'planned' && (
                  <button
                    type="button"
                    onClick={() => onStartRoute(route.id)}
                    disabled={isMutating || hasOrderChanges}
                    title={
                      hasOrderChanges
                        ? 'Save stop order before starting route'
                        : 'Start route execution'
                    }
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs font-semibold bg-sky-500 hover:bg-sky-400 text-slate-950 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    {isMutating ? (
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    ) : (
                      <Play className="w-3.5 h-3.5" />
                    )}
                    Start Route
                  </button>
                )}

                {onCancelRoute && (route.status === 'planned' || route.status === 'in_progress') && (
                  <button
                    type="button"
                    onClick={() => onCancelRoute(route.id)}
                    disabled={isMutating}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-semibold bg-rose-500/10 hover:bg-rose-500/20 text-rose-400 border border-rose-500/25 transition-colors disabled:opacity-50"
                  >
                    Cancel Route
                  </button>
                )}
              </div>
            )}
          </div>
        )
      }
    >
      {route && (
        <div className="space-y-5">
          {mutationError && (
            <div className="rounded-lg border border-rose-500/30 bg-rose-500/10 px-3.5 py-2.5 text-xs text-rose-300 flex items-start gap-2">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-rose-400" />
              <span>{mutationError}</span>
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="rounded-xl border border-slate-800 bg-slate-950/60 p-3.5">
              <div className="text-[11px] uppercase tracking-wider text-slate-500 font-semibold flex items-center gap-1.5">
                <User className="w-3.5 h-3.5" />
                Assigned Driver
              </div>
              <div className="mt-1 text-sm font-semibold text-slate-100">
                {route.driverName}
              </div>
            </div>

            <div className="rounded-xl border border-slate-800 bg-slate-950/60 p-3.5">
              <div className="text-[11px] uppercase tracking-wider text-slate-500 font-semibold flex items-center gap-1.5">
                <Truck className="w-3.5 h-3.5" />
                Assigned Vehicle
              </div>
              <div className="mt-1 font-mono text-sm font-semibold text-slate-100">
                {route.vehiclePlate}
              </div>
            </div>
          </div>

          <div className="rounded-xl border border-slate-800 bg-slate-950/60 p-3.5">
            <div className="flex items-center justify-between text-xs mb-2">
              <span className="text-slate-400">Route Progress</span>
              <span className="font-mono font-semibold text-slate-100 tabular-nums">
                {route.completedStops}/{route.totalStops} stops ({progressPct}%)
              </span>
            </div>
            <div className="h-2 w-full rounded-full bg-slate-800 overflow-hidden">
              <div
                className={`h-full transition-all duration-300 ${
                  route.status === 'completed' ? 'bg-emerald-500' : 'bg-sky-500'
                }`}
                style={{ width: `${progressPct}%` }}
              />
            </div>
          </div>

          <div>
            <div className="flex items-center justify-between mb-2.5">
              <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                Ordered Stops
              </h3>
              {route.status === 'planned' && (
                <span className="text-[11px] text-slate-500">
                  Reorder stops before starting
                </span>
              )}
            </div>

            <div className="space-y-2.5">
              {draftStops.map((stop, idx) => {
                const isCompleted = stop.status === 'completed';
                const isSkipped = stop.status === 'skipped';
                const isNextActive =
                  route.status === 'in_progress' && idx === nextPendingIndex;

                return (
                  <div
                    key={stop.deliveryId}
                    className={`rounded-xl border p-3.5 transition-colors ${
                      isCompleted
                        ? 'border-emerald-500/25 bg-emerald-500/5'
                        : isSkipped
                        ? 'border-amber-500/25 bg-amber-500/5 opacity-80'
                        : isNextActive
                        ? 'border-sky-500/40 bg-sky-500/5'
                        : 'border-slate-800 bg-slate-950/60'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex items-start gap-3 min-w-0">
                        <span
                          className={`w-6 h-6 rounded-md flex items-center justify-center font-mono text-xs font-semibold shrink-0 mt-0.5 ${
                            isCompleted
                              ? 'bg-emerald-500/15 text-emerald-400 border border-emerald-500/30'
                              : isSkipped
                              ? 'bg-amber-500/15 text-amber-400 border border-amber-500/30'
                              : isNextActive
                              ? 'bg-sky-500/15 text-sky-400 border border-sky-500/30'
                              : 'bg-slate-800 text-slate-300 border border-slate-700'
                          }`}
                        >
                          {idx + 1}
                        </span>
                        <div className="min-w-0">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="font-mono text-xs font-semibold text-slate-100">
                              {stop.trackingCode}
                            </span>
                            <span className="text-xs font-medium text-slate-300">
                              {stop.customerName}
                            </span>
                            {isCompleted ? (
                              <span className="inline-flex items-center rounded-md border border-emerald-500/20 bg-emerald-500/10 px-2 py-0.5 text-[11px] font-semibold text-emerald-400">
                                Completed
                              </span>
                            ) : isSkipped ? (
                              <span className="inline-flex items-center rounded-md border border-amber-500/25 bg-amber-500/10 px-2 py-0.5 text-[11px] font-semibold text-amber-400">
                                Skipped
                              </span>
                            ) : isNextActive ? (
                              <span className="inline-flex items-center rounded-md border border-sky-500/20 bg-sky-500/10 px-2 py-0.5 text-[11px] font-semibold text-sky-400">
                                Active Stop
                              </span>
                            ) : (
                              <span className="inline-flex items-center rounded-md border border-slate-700 bg-slate-800 px-2 py-0.5 text-[11px] font-semibold text-slate-300">
                                Pending
                              </span>
                            )}
                          </div>
                          <div className="mt-1 flex items-center gap-1.5 text-xs text-slate-400">
                            <MapPin className="w-3.5 h-3.5 text-slate-500 shrink-0" />
                            <span className="truncate">
                              {stop.destinationAddress}, {stop.destinationCity}
                            </span>
                          </div>
                          {stop.completedAt && (
                            <div className="mt-1 text-[11px] text-slate-500 font-mono">
                              Done{' '}
                              {new Date(stop.completedAt).toLocaleTimeString([], {
                                hour: '2-digit',
                                minute: '2-digit',
                              })}
                            </div>
                          )}
                          {isSkipped && stop.skipReason && (
                            <div className="mt-1 text-[11px] text-amber-300/80">
                              Reason: {stop.skipReason}
                            </div>
                          )}
                        </div>
                      </div>

                      <div className="flex items-center gap-1.5 shrink-0">
                        {!readOnly && route.status === 'planned' && (
                          <>
                            <button
                              type="button"
                              onClick={() => moveStop(idx, -1)}
                              disabled={idx === 0 || isMutating}
                              aria-label={`Move stop ${idx + 1} up`}
                              className="p-1.5 rounded-lg border border-slate-700 text-slate-300 hover:bg-slate-800 disabled:opacity-30 disabled:cursor-not-allowed"
                            >
                              <ArrowUp className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => moveStop(idx, 1)}
                              disabled={idx === draftStops.length - 1 || isMutating}
                              aria-label={`Move stop ${idx + 1} down`}
                              className="p-1.5 rounded-lg border border-slate-700 text-slate-300 hover:bg-slate-800 disabled:opacity-30 disabled:cursor-not-allowed"
                            >
                              <ArrowDown className="w-3.5 h-3.5" />
                            </button>
                          </>
                        )}

                        {!readOnly &&
                          onSkipStop &&
                          (route.status === 'planned' || route.status === 'in_progress') &&
                          stop.status === 'pending' && (
                            <button
                              type="button"
                              onClick={() => onSkipStop(route.id, stop.deliveryId)}
                              disabled={isMutating}
                              className="px-2.5 py-1.5 rounded-lg text-xs font-semibold bg-amber-500/10 hover:bg-amber-500/20 text-amber-300 border border-amber-500/25 transition-colors disabled:opacity-50"
                            >
                              Skip
                            </button>
                          )}

                        {!readOnly && route.status === 'in_progress' && stop.status === 'pending' && (
                          <button
                            type="button"
                            onClick={() => onCompleteStop(route.id, stop.deliveryId)}
                            disabled={isMutating || !isNextActive}
                            title={!isNextActive ? 'Complete earlier pending stop first' : 'Mark stop delivered'}
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-emerald-500 hover:bg-emerald-400 text-slate-950 transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
                          >
                            {isMutating ? (
                              <Loader2 className="w-3.5 h-3.5 animate-spin" />
                            ) : (
                              <CheckCircle2 className="w-3.5 h-3.5" />
                            )}
                            Complete Stop
                          </button>
                        )}

                        {isCompleted && (
                          <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                        )}
                        {route.status === 'completed' && !isCompleted && (
                          <Clock className="w-4 h-4 text-slate-600" />
                        )}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}
    </DrawerShell>
  );
};
