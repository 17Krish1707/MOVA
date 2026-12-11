import React, { useState, useEffect, useMemo } from 'react';
import {
  X,
  MapPin,
  Loader2,
  AlertCircle,
  ArrowUp,
  ArrowDown,
  RefreshCw,
  Users,
  Truck,
} from 'lucide-react';
import type { Delivery, Driver, Route, Vehicle } from '../../types/dashboard';
import type { CreateRouteInput } from '../../api/routeApi';

interface RouteCreateModalProps {
  isOpen: boolean;
  deliveries: Delivery[];
  drivers: Driver[];
  vehicles: Vehicle[];
  routes: Route[];
  onClose: () => void;
  onSubmit: (data: CreateRouteInput) => Promise<void>;
  isSubmitting: boolean;
  serverError: string | null;
}

function generateRouteCode(): string {
  const timePart = Date.now().toString(36).slice(-4).toUpperCase();
  const rand = Math.floor(100 + Math.random() * 900);
  return `RTE-${timePart}-${rand}`;
}

export const RouteCreateModal: React.FC<RouteCreateModalProps> = ({
  isOpen,
  deliveries,
  drivers,
  vehicles,
  routes,
  onClose,
  onSubmit,
  isSubmitting,
  serverError,
}) => {
  const [routeCode, setRouteCode] = useState<string>('');
  const [selectedDriverId, setSelectedDriverId] = useState<string>('');
  const [selectedVehicleId, setSelectedVehicleId] = useState<string>('');
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [validationError, setValidationError] = useState<string | null>(null);

  const availableDrivers = useMemo(
    () => drivers.filter((d) => d.isActive && d.status === 'available'),
    [drivers]
  );

  const availableVehicles = useMemo(
    () => vehicles.filter((v) => v.isActive && v.status === 'idle'),
    [vehicles]
  );

  // Deliveries already assigned to a planned or in_progress route cannot be reused
  const activeRouteDeliveryIds = useMemo(() => {
    const ids = new Set<string>();
    for (const r of routes) {
      if (r.status === 'planned' || r.status === 'in_progress') {
        for (const s of r.stops) {
          ids.add(s.deliveryId);
        }
      }
    }
    return ids;
  }, [routes]);

  const eligibleDeliveries = useMemo(
    () =>
      deliveries.filter(
        (d) =>
          (d.status === 'pending' || d.status === 'delayed') &&
          !d.driverId &&
          !d.vehicleId &&
          !activeRouteDeliveryIds.has(d.id)
      ),
    [deliveries, activeRouteDeliveryIds]
  );

  useEffect(() => {
    if (!isOpen) return;
    setRouteCode(generateRouteCode());
    setSelectedDriverId(availableDrivers[0]?.id ?? '');
    setSelectedVehicleId(availableVehicles[0]?.id ?? '');
    setSelectedIds([]);
    setValidationError(null);
  }, [isOpen, availableDrivers, availableVehicles]);

  if (!isOpen) return null;

  const toggleDelivery = (deliveryId: string) => {
    setValidationError(null);
    if (selectedIds.includes(deliveryId)) {
      setSelectedIds((prev) => prev.filter((id) => id !== deliveryId));
    } else {
      setSelectedIds((prev) => [...prev, deliveryId]);
    }
  };

  const moveSelected = (index: number, direction: -1 | 1) => {
    const nextIndex = index + direction;
    if (nextIndex < 0 || nextIndex >= selectedIds.length) return;
    setSelectedIds((prev) => {
      const copy = [...prev];
      const [item] = copy.splice(index, 1);
      copy.splice(nextIndex, 0, item);
      return copy;
    });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setValidationError(null);

    if (!routeCode.trim()) {
      setValidationError('Route code is required.');
      return;
    }
    if (!selectedDriverId) {
      setValidationError('Please select an active available driver.');
      return;
    }
    if (!selectedVehicleId) {
      setValidationError('Please select an active idle vehicle.');
      return;
    }
    if (selectedIds.length === 0) {
      setValidationError('Select at least one unassigned pending or delayed delivery.');
      return;
    }

    await onSubmit({
      routeCode: routeCode.trim().toUpperCase(),
      driverId: selectedDriverId,
      vehicleId: selectedVehicleId,
      deliveryIds: selectedIds,
    });
  };

  const displayError = validationError || serverError;
  const canSubmit =
    Boolean(routeCode.trim() && selectedDriverId && selectedVehicleId && selectedIds.length > 0) &&
    !isSubmitting;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="create-route-title"
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-sm animate-in fade-in duration-200"
      onClick={onClose}
    >
      <div
        className="w-full max-w-2xl bg-slate-900 border border-slate-800 rounded-2xl shadow-2xl overflow-hidden flex flex-col max-h-[90vh]"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="p-6 border-b border-slate-800 flex items-center justify-between bg-slate-950/50">
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-xl bg-indigo-500/10 border border-indigo-500/20 text-indigo-400">
              <MapPin className="w-5 h-5" />
            </div>
            <div>
              <h3 id="create-route-title" className="text-lg font-extrabold text-white tracking-tight">
                Create Multi-Stop Route
              </h3>
              <p className="text-xs text-slate-400 mt-0.5">
                Assign an available driver & idle vehicle to one or more unassigned deliveries
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            disabled={isSubmitting}
            className="p-2 rounded-xl text-slate-400 hover:text-white hover:bg-slate-800 transition-colors disabled:opacity-50"
            aria-label="Close modal"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-5 overflow-y-auto">
          {displayError && (
            <div className="p-3 rounded-xl bg-rose-500/10 border border-rose-500/30 flex items-start gap-2.5 text-xs text-rose-300">
              <AlertCircle className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" />
              <span>{displayError}</span>
            </div>
          )}

          {/* Route Code */}
          <div>
            <label className="block text-xs font-bold text-slate-300 mb-1.5">
              Route Code *
            </label>
            <div className="flex items-center gap-2">
              <input
                type="text"
                value={routeCode}
                onChange={(e) => setRouteCode(e.target.value)}
                placeholder="e.g. RTE-METRO-01"
                disabled={isSubmitting}
                className="flex-1 px-3.5 py-2.5 bg-slate-950/80 border border-slate-800 rounded-xl text-sm font-mono text-slate-100 placeholder-slate-500 focus:outline-none focus:border-indigo-500"
              />
              <button
                type="button"
                onClick={() => setRouteCode(generateRouteCode())}
                disabled={isSubmitting}
                className="px-3 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-semibold flex items-center gap-1.5"
              >
                <RefreshCw className="w-3.5 h-3.5" />
                <span>Generate</span>
              </button>
            </div>
          </div>

          {/* Driver & Vehicle Selection */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold text-slate-300 mb-1.5 flex items-center gap-1.5">
                <Users className="w-3.5 h-3.5 text-emerald-400" />
                Available Driver *
              </label>
              {availableDrivers.length === 0 ? (
                <div className="p-3 rounded-xl bg-amber-500/10 border border-amber-500/20 text-xs text-amber-300">
                  No active available drivers.
                </div>
              ) : (
                <select
                  value={selectedDriverId}
                  onChange={(e) => setSelectedDriverId(e.target.value)}
                  disabled={isSubmitting}
                  className="w-full px-3.5 py-2.5 bg-slate-950/80 border border-slate-800 rounded-xl text-sm text-slate-100 focus:outline-none focus:border-emerald-500"
                >
                  {availableDrivers.map((d) => (
                    <option key={d.id} value={d.id}>
                      {d.name} • {d.currentLocationName}
                    </option>
                  ))}
                </select>
              )}
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-300 mb-1.5 flex items-center gap-1.5">
                <Truck className="w-3.5 h-3.5 text-cyan-400" />
                Available Vehicle (Idle) *
              </label>
              {availableVehicles.length === 0 ? (
                <div className="p-3 rounded-xl bg-amber-500/10 border border-amber-500/20 text-xs text-amber-300">
                  No active idle vehicles.
                </div>
              ) : (
                <select
                  value={selectedVehicleId}
                  onChange={(e) => setSelectedVehicleId(e.target.value)}
                  disabled={isSubmitting}
                  className="w-full px-3.5 py-2.5 bg-slate-950/80 border border-slate-800 rounded-xl text-sm text-slate-100 focus:outline-none focus:border-cyan-500"
                >
                  {availableVehicles.map((v) => (
                    <option key={v.id} value={v.id}>
                      {v.plateNumber} — {v.type} ({v.capacityKg} kg)
                    </option>
                  ))}
                </select>
              )}
            </div>
          </div>

          {/* Eligible Deliveries Selection */}
          <div>
            <label className="block text-xs font-bold text-slate-300 mb-2">
              Select Unassigned Deliveries ({selectedIds.length} selected)
            </label>

            {eligibleDeliveries.length === 0 ? (
              <div className="p-4 rounded-xl bg-slate-950/60 border border-slate-800 text-xs text-slate-400">
                No unassigned pending or delayed deliveries are available.
              </div>
            ) : (
              <div className="space-y-2 max-h-48 overflow-y-auto pr-1">
                {eligibleDeliveries.map((d) => {
                  const isSelected = selectedIds.includes(d.id);
                  return (
                    <label
                      key={d.id}
                      className={`flex items-center justify-between p-3 rounded-xl border text-xs transition-all cursor-pointer ${
                        isSelected
                          ? 'bg-indigo-500/10 border-indigo-500/40'
                          : 'bg-slate-950/60 border-slate-800 hover:border-slate-700'
                      }`}
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <input
                          type="checkbox"
                          checked={isSelected}
                          disabled={isSubmitting}
                          onChange={() => toggleDelivery(d.id)}
                          className="rounded border-slate-700 bg-slate-900 text-indigo-500 focus:ring-indigo-500"
                        />
                        <div className="min-w-0">
                          <div className="flex items-center gap-2">
                            <span className="font-mono font-bold text-cyan-400">
                              {d.trackingCode}
                            </span>
                            <span className="text-slate-200 font-semibold truncate">
                              {d.customerName}
                            </span>
                          </div>
                          <p className="text-slate-400 truncate mt-0.5">
                            {d.destinationAddress}, {d.destinationCity}
                          </p>
                        </div>
                      </div>
                      <span className="uppercase font-bold text-[10px] px-2 py-0.5 rounded bg-amber-500/10 text-amber-300 border border-amber-500/20 shrink-0 ml-3">
                        {d.status}
                      </span>
                    </label>
                  );
                })}
              </div>
            )}
          </div>

          {/* Selected Stop Order */}
          {selectedIds.length > 0 && (
            <div>
              <label className="block text-xs font-bold text-slate-300 mb-2">
                Stop Sequence Preview
              </label>
              <div className="space-y-1.5">
                {selectedIds.map((id, idx) => {
                  const d = eligibleDeliveries.find((item) => item.id === id);
                  if (!d) return null;
                  return (
                    <div
                      key={id}
                      className="flex items-center justify-between px-3 py-2 rounded-lg bg-slate-950/80 border border-slate-800 text-xs"
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <span className="w-5 h-5 rounded-full bg-indigo-500/20 text-indigo-300 font-mono font-bold flex items-center justify-center text-[11px] shrink-0">
                          {idx + 1}
                        </span>
                        <span className="font-mono font-bold text-cyan-400">{d.trackingCode}</span>
                        <span className="text-slate-300 truncate">{d.destinationCity}</span>
                      </div>
                      <div className="flex items-center gap-1 shrink-0">
                        <button
                          type="button"
                          onClick={() => moveSelected(idx, -1)}
                          disabled={idx === 0 || isSubmitting}
                          className="p-1 rounded bg-slate-800 hover:bg-slate-700 text-slate-300 disabled:opacity-30"
                          aria-label="Move stop up"
                        >
                          <ArrowUp className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => moveSelected(idx, 1)}
                          disabled={idx === selectedIds.length - 1 || isSubmitting}
                          className="p-1 rounded bg-slate-800 hover:bg-slate-700 text-slate-300 disabled:opacity-30"
                          aria-label="Move stop down"
                        >
                          <ArrowDown className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          <div className="pt-4 border-t border-slate-800 flex items-center justify-end gap-3">
            <button
              type="button"
              onClick={onClose}
              disabled={isSubmitting}
              className="px-4 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-bold transition-colors disabled:opacity-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={!canSubmit}
              className="px-5 py-2.5 rounded-xl bg-indigo-500 hover:bg-indigo-400 text-white text-xs font-bold transition-colors flex items-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {isSubmitting && <Loader2 className="w-4 h-4 animate-spin" />}
              <span>Create & Dispatch Route</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
