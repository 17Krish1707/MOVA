import React, { useState, useEffect, useMemo } from 'react';
import { X, Send, Users, Truck, Package, Loader2, AlertCircle } from 'lucide-react';
import type { Delivery, Driver, Vehicle } from '../../types/dashboard';
import type { AssignDeliveryInput } from '../../api/deliveryApi';

interface DispatchModalProps {
  isOpen: boolean;
  initialDelivery?: Delivery | null;
  deliveries: Delivery[];
  drivers: Driver[];
  vehicles: Vehicle[];
  onClose: () => void;
  onAssign: (deliveryId: string, data: AssignDeliveryInput) => Promise<void>;
  isSubmitting: boolean;
  serverError: string | null;
}

export const DispatchModal: React.FC<DispatchModalProps> = ({
  isOpen,
  initialDelivery = null,
  deliveries,
  drivers,
  vehicles,
  onClose,
  onAssign,
  isSubmitting,
  serverError,
}) => {
  const [selectedDeliveryId, setSelectedDeliveryId] = useState<string>('');
  const [selectedDriverId, setSelectedDriverId] = useState<string>('');
  const [selectedVehicleId, setSelectedVehicleId] = useState<string>('');
  const [validationError, setValidationError] = useState<string | null>(null);

  const eligibleDeliveries = useMemo(
    () =>
      deliveries.filter(
        (d) =>
          (d.status === 'pending' || d.status === 'delayed') &&
          !d.driverId &&
          !d.vehicleId
      ),
    [deliveries]
  );

  const availableDrivers = useMemo(
    () => drivers.filter((d) => d.isActive && d.status === 'available'),
    [drivers]
  );

  const availableVehicles = useMemo(
    () => vehicles.filter((v) => v.isActive && v.status === 'idle'),
    [vehicles]
  );

  useEffect(() => {
    if (!isOpen) return;

    if (initialDelivery) {
      setSelectedDeliveryId(initialDelivery.id);
    } else if (eligibleDeliveries.length > 0) {
      setSelectedDeliveryId(eligibleDeliveries[0].id);
    } else {
      setSelectedDeliveryId('');
    }

    setSelectedDriverId(availableDrivers[0]?.id ?? '');
    setSelectedVehicleId(availableVehicles[0]?.id ?? '');
    setValidationError(null);
  }, [isOpen, initialDelivery, eligibleDeliveries, availableDrivers, availableVehicles]);

  if (!isOpen) return null;

  const selectedDelivery =
    eligibleDeliveries.find((d) => d.id === selectedDeliveryId) ?? initialDelivery ?? null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setValidationError(null);

    if (!selectedDeliveryId) {
      setValidationError('Please select an eligible delivery to dispatch.');
      return;
    }
    if (!selectedDriverId) {
      setValidationError('Please select an available driver.');
      return;
    }
    if (!selectedVehicleId) {
      setValidationError('Please select an available (idle) vehicle.');
      return;
    }

    await onAssign(selectedDeliveryId, {
      driverId: selectedDriverId,
      vehicleId: selectedVehicleId,
    });
  };

  const displayError = validationError || serverError;
  const canSubmit =
    Boolean(selectedDeliveryId && selectedDriverId && selectedVehicleId) && !isSubmitting;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="dispatch-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-sm animate-in fade-in duration-200"
      onClick={onClose}
    >
      <div
        className="w-full max-w-lg bg-slate-900 border border-slate-800 rounded-2xl shadow-2xl overflow-hidden flex flex-col max-h-[90vh]"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="p-6 border-b border-slate-800 flex items-center justify-between bg-slate-950/50">
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-xl bg-cyan-500/10 border border-cyan-500/20 text-cyan-400">
              <Send className="w-5 h-5" />
            </div>
            <div>
              <h3 id="dispatch-modal-title" className="text-lg font-extrabold text-white tracking-tight">
                Dispatch Assignment
              </h3>
              <p className="text-xs text-slate-400 mt-0.5">
                Pair an eligible delivery with an available driver and idle vehicle
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            disabled={isSubmitting}
            className="p-2 rounded-xl text-slate-400 hover:text-white hover:bg-slate-800 transition-colors disabled:opacity-50"
            aria-label="Close dispatch modal"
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

          {/* 1. Delivery Selection */}
          <div>
            <label className="block text-xs font-bold text-slate-300 mb-1.5 flex items-center gap-1.5">
              <Package className="w-3.5 h-3.5 text-cyan-400" />
              Eligible Delivery *
            </label>
            {initialDelivery ? (
              <div className="p-3 rounded-xl bg-slate-950/70 border border-slate-800 text-xs space-y-1">
                <div className="flex items-center justify-between">
                  <span className="font-mono font-bold text-cyan-400">
                    {initialDelivery.trackingCode}
                  </span>
                  <span className="uppercase font-bold text-[10px] px-2 py-0.5 rounded bg-amber-500/10 text-amber-300 border border-amber-500/20">
                    {initialDelivery.status.replace('_', ' ')}
                  </span>
                </div>
                <p className="text-slate-300 font-medium">
                  {initialDelivery.customerName} • {initialDelivery.destinationCity}
                </p>
              </div>
            ) : eligibleDeliveries.length === 0 ? (
              <div className="p-3 rounded-xl bg-slate-950/60 border border-slate-800 text-xs text-slate-400">
                No unassigned pending or delayed deliveries are currently awaiting dispatch.
              </div>
            ) : (
              <select
                value={selectedDeliveryId}
                onChange={(e) => setSelectedDeliveryId(e.target.value)}
                disabled={isSubmitting}
                className="w-full px-3.5 py-2.5 bg-slate-950/80 border border-slate-800 rounded-xl text-sm text-slate-100 focus:outline-none focus:border-cyan-500"
              >
                {eligibleDeliveries.map((d) => (
                  <option key={d.id} value={d.id}>
                    {d.trackingCode} — {d.customerName} ({d.destinationCity}) [{d.status}]
                  </option>
                ))}
              </select>
            )}
            {selectedDelivery && !initialDelivery && (
              <p className="text-[11px] text-slate-400 mt-1.5">
                Destination: {selectedDelivery.destinationAddress}, {selectedDelivery.destinationCity}
              </p>
            )}
          </div>

          {/* 2. Available Driver Selection */}
          <div>
            <label className="block text-xs font-bold text-slate-300 mb-1.5 flex items-center gap-1.5">
              <Users className="w-3.5 h-3.5 text-emerald-400" />
              Available Driver *
            </label>
            {availableDrivers.length === 0 ? (
              <div className="p-3 rounded-xl bg-amber-500/10 border border-amber-500/20 text-xs text-amber-300">
                No active drivers are currently marked &ldquo;Available&rdquo;. Set a driver to Available in Drivers Management first.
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
                    {d.name} • {d.currentLocationName} ({d.phone})
                  </option>
                ))}
              </select>
            )}
          </div>

          {/* 3. Available / Idle Vehicle Selection */}
          <div>
            <label className="block text-xs font-bold text-slate-300 mb-1.5 flex items-center gap-1.5">
              <Truck className="w-3.5 h-3.5 text-cyan-400" />
              Available Vehicle (Idle) *
            </label>
            {availableVehicles.length === 0 ? (
              <div className="p-3 rounded-xl bg-amber-500/10 border border-amber-500/20 text-xs text-amber-300">
                No active vehicles are currently &ldquo;Idle&rdquo;. Set an in-service vehicle&apos;s status to Idle in Vehicles Management first.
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
                    {v.plateNumber} — {v.type} ({v.capacityKg} kg, {v.fuelOrBatteryPercent}%)
                  </option>
                ))}
              </select>
            )}
          </div>

          {/* Footer */}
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
              className="px-5 py-2.5 rounded-xl bg-cyan-500 hover:bg-cyan-400 text-slate-950 text-xs font-bold transition-colors flex items-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {isSubmitting && <Loader2 className="w-4 h-4 animate-spin" />}
              <span>Confirm Dispatch</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
