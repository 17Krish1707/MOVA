import React, { useState, useEffect } from 'react';
import {
  X,
  MapPin,
  Truck,
  User,
  Play,
  CheckCircle2,
  ArrowUp,
  ArrowDown,
  Save,
  Loader2,
  AlertCircle,
  Clock,
} from 'lucide-react';
import type { Route, RouteStop } from '../../types/dashboard';

interface RouteDetailsModalProps {
  route: Route | null;
  onClose: () => void;
  onReorderStops: (routeId: string, deliveryIds: string[]) => Promise<void>;
  onStartRoute: (routeId: string) => Promise<void>;
  onCompleteStop: (routeId: string, deliveryId: string) => Promise<void>;
  isMutating: boolean;
  mutationError: string | null;
}

export const RouteDetailsModal: React.FC<RouteDetailsModalProps> = ({
  route,
  onClose,
  onReorderStops,
  onStartRoute,
  onCompleteStop,
  isMutating,
  mutationError,
}) => {
  const [draftStops, setDraftStops] = useState<RouteStop[]>([]);
  const [hasOrderChanges, setHasOrderChanges] = useState<boolean>(false);

  useEffect(() => {
    if (!route) return;
    setDraftStops(route.stops);
    setHasOrderChanges(false);
  }, [route]);

  if (!route) return null;

  const progressPercent =
    route.totalStops > 0
      ? Math.round((route.completedStops / route.totalStops) * 100)
      : 0;

  const statusMeta = {
    planned: {
      label: 'Planned',
      classes: 'bg-amber-500/10 text-amber-300 border-amber-500/20',
    },
    in_progress: {
      label: 'In Progress',
      classes: 'bg-cyan-500/10 text-cyan-400 border-cyan-500/20',
    },
    completed: {
      label: 'Completed',
      classes: 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20',
    },
  }[route.status];

  const moveStop = (index: number, direction: -1 | 1) => {
    const nextIndex = index + direction;
    if (nextIndex < 0 || nextIndex >= draftStops.length) return;
    setDraftStops((prev) => {
      const copy = [...prev];
      const [item] = copy.splice(index, 1);
      copy.splice(nextIndex, 0, item);
      return copy;
    });
    setHasOrderChanges(true);
  };

  const handleSaveOrder = async () => {
    await onReorderStops(
      route.id,
      draftStops.map((s) => s.deliveryId)
    );
    setHasOrderChanges(false);
  };

  const displayedStops = route.status === 'planned' ? draftStops : route.stops;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="route-details-title"
      className="fixed inset-0 z-50 flex justify-end bg-slate-950/80 backdrop-blur-sm animate-in fade-in duration-200"
      onClick={onClose}
    >
      <div
        className="w-full max-w-xl bg-slate-900 border-l border-slate-800 h-full flex flex-col justify-between shadow-2xl overflow-y-auto animate-in slide-in-from-right duration-300"
        onClick={(e) => e.stopPropagation()}
      >
        <div>
          {/* Header */}
          <div className="p-6 border-b border-slate-800 flex items-center justify-between bg-slate-950/40">
            <div className="flex items-center gap-3">
              <div className="p-2.5 rounded-xl bg-indigo-500/10 border border-indigo-500/20 text-indigo-400">
                <MapPin className="w-5 h-5" />
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <span className={`px-2 py-0.5 text-[10px] font-bold uppercase rounded-full border ${statusMeta.classes}`}>
                    {statusMeta.label}
                  </span>
                </div>
                <h3 id="route-details-title" className="text-xl font-extrabold font-mono text-white mt-1">
                  {route.routeCode}
                </h3>
              </div>
            </div>

            <button
              onClick={onClose}
              className="p-2 rounded-xl text-slate-400 hover:text-white hover:bg-slate-800 transition-colors"
              aria-label="Close route details"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          <div className="p-6 space-y-6">
            {mutationError && (
              <div className="p-3 rounded-xl bg-rose-500/10 border border-rose-500/30 flex items-start gap-2.5 text-xs text-rose-300">
                <AlertCircle className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" />
                <span>{mutationError}</span>
              </div>
            )}

            {/* Driver, Vehicle & Progress */}
            <div className="p-4 rounded-xl bg-slate-950/50 border border-slate-800 space-y-3 text-sm">
              <div className="flex justify-between items-center">
                <span className="text-slate-400 flex items-center gap-1.5">
                  <User className="w-3.5 h-3.5" /> Assigned Driver
                </span>
                <span className="font-semibold text-slate-100">{route.driverName}</span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-slate-400 flex items-center gap-1.5">
                  <Truck className="w-3.5 h-3.5" /> Assigned Vehicle
                </span>
                <span className="font-mono font-bold text-cyan-400">{route.vehiclePlate}</span>
              </div>

              <div className="pt-2 border-t border-slate-800/80">
                <div className="flex items-center justify-between text-xs mb-1.5">
                  <span className="text-slate-400">
                    Progress ({route.completedStops} / {route.totalStops} stops)
                  </span>
                  <span className="font-mono font-bold text-cyan-400">{progressPercent}%</span>
                </div>
                <div className="w-full bg-slate-800 h-2.5 rounded-full overflow-hidden">
                  <div
                    className="bg-gradient-to-r from-cyan-500 to-blue-500 h-full rounded-full transition-all duration-300"
                    style={{ width: `${progressPercent}%` }}
                  />
                </div>
              </div>
            </div>

            {/* Ordered Stops */}
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <h4 className="text-xs font-bold uppercase tracking-wider text-slate-400">
                  Ordered Delivery Stops
                </h4>
                {route.status === 'planned' && hasOrderChanges && (
                  <button
                    onClick={handleSaveOrder}
                    disabled={isMutating}
                    className="px-3 py-1 rounded-lg bg-indigo-500 hover:bg-indigo-400 text-white text-xs font-bold flex items-center gap-1.5 disabled:opacity-50"
                  >
                    {isMutating ? (
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    ) : (
                      <Save className="w-3.5 h-3.5" />
                    )}
                    <span>Save Stop Order</span>
                  </button>
                )}
              </div>

              <div className="space-y-2.5">
                {displayedStops.map((stop, idx) => {
                  const isDone = stop.status === 'completed';
                  return (
                    <div
                      key={stop.deliveryId}
                      className={`p-3.5 rounded-xl border flex items-center justify-between gap-3 ${
                        isDone
                          ? 'bg-emerald-500/5 border-emerald-500/20'
                          : 'bg-slate-950/60 border-slate-800'
                      }`}
                    >
                      <div className="flex items-start gap-3 min-w-0">
                        <span
                          className={`w-6 h-6 rounded-full font-mono font-bold text-xs flex items-center justify-center shrink-0 mt-0.5 ${
                            isDone
                              ? 'bg-emerald-500/20 text-emerald-300'
                              : 'bg-indigo-500/20 text-indigo-300'
                          }`}
                        >
                          {idx + 1}
                        </span>
                        <div className="min-w-0">
                          <div className="flex items-center gap-2">
                            <span className="font-mono font-bold text-cyan-400 text-xs">
                              {stop.trackingCode}
                            </span>
                            <span className="text-slate-200 font-semibold text-xs truncate">
                              {stop.customerName}
                            </span>
                          </div>
                          <p className="text-[11px] text-slate-400 mt-0.5 truncate">
                            {stop.destinationAddress}, {stop.destinationCity}
                          </p>
                        </div>
                      </div>

                      <div className="flex items-center gap-1.5 shrink-0">
                        {route.status === 'planned' && (
                          <>
                            <button
                              onClick={() => moveStop(idx, -1)}
                              disabled={idx === 0 || isMutating}
                              className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 disabled:opacity-30"
                              title="Move stop up"
                              aria-label={`Move ${stop.trackingCode} up`}
                            >
                              <ArrowUp className="w-3.5 h-3.5" />
                            </button>
                            <button
                              onClick={() => moveStop(idx, 1)}
                              disabled={idx === displayedStops.length - 1 || isMutating}
                              className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 disabled:opacity-30"
                              title="Move stop down"
                              aria-label={`Move ${stop.trackingCode} down`}
                            >
                              <ArrowDown className="w-3.5 h-3.5" />
                            </button>
                          </>
                        )}

                        {route.status === 'in_progress' && !isDone && (
                          <button
                            onClick={() => onCompleteStop(route.id, stop.deliveryId)}
                            disabled={isMutating}
                            className="px-3 py-1.5 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold text-xs flex items-center gap-1 transition-colors disabled:opacity-50"
                          >
                            {isMutating ? (
                              <Loader2 className="w-3.5 h-3.5 animate-spin" />
                            ) : (
                              <CheckCircle2 className="w-3.5 h-3.5" />
                            )}
                            <span>Complete Stop</span>
                          </button>
                        )}

                        {isDone && (
                          <span className="px-2.5 py-1 rounded-lg bg-emerald-500/15 text-emerald-400 text-[11px] font-bold flex items-center gap-1">
                            <CheckCircle2 className="w-3.5 h-3.5" />
                            Done
                          </span>
                        )}

                        {route.status === 'planned' && !isDone && (
                          <span className="text-[11px] text-slate-500 flex items-center gap-1 ml-1">
                            <Clock className="w-3 h-3" /> Pending
                          </span>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="p-6 border-t border-slate-800 bg-slate-950/60 flex items-center gap-2.5">
          {route.status === 'planned' && (
            <button
              onClick={() => onStartRoute(route.id)}
              disabled={isMutating || hasOrderChanges}
              title={hasOrderChanges ? 'Save stop order before starting route' : 'Start route'}
              className="flex-1 py-2.5 rounded-xl bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-bold text-xs transition-colors flex items-center justify-center gap-2 disabled:opacity-50"
            >
              {isMutating ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <Play className="w-4 h-4" />
              )}
              <span>{hasOrderChanges ? 'Save Order First' : 'Start Route'}</span>
            </button>
          )}

          <button
            onClick={onClose}
            className="px-5 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 font-bold text-xs transition-colors ml-auto"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
};
