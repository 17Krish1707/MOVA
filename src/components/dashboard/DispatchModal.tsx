import React, { useState, useEffect, useMemo, useId } from 'react';
import { Send, Users, Truck, Package, Loader2 } from 'lucide-react';
import type { Delivery, Driver, Vehicle } from '../../types/dashboard';
import type { AssignDeliveryInput } from '../../api/deliveryApi';
import { ModalShell } from '../common/ModalShell';
import { Badge } from '../common/Badge';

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
  const deliverySelectId = useId();
  const driverSelectId = useId();
  const vehicleSelectId = useId();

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
    <ModalShell
      isOpen={isOpen}
      onClose={onClose}
      title="Dispatch Assignment"
      subtitle="Pair an eligible delivery with an available driver and idle vehicle"
      icon={<Send className="w-4 h-4" />}
      disableClose={isSubmitting}
      error={displayError}
      footer={
        <>
          <button
            type="button"
            onClick={onClose}
            disabled={isSubmitting}
            className="px-4 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-semibold transition-colors disabled:opacity-50"
          >
            Cancel
          </button>
          <button
            type="submit"
            form="dispatch-assignment-form"
            disabled={!canSubmit}
            className="px-4 py-2 rounded-lg bg-sky-500 hover:bg-sky-400 text-slate-950 text-xs font-bold transition-colors flex items-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {isSubmitting && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
            <span>Confirm Dispatch</span>
          </button>
        </>
      }
    >
      <form id="dispatch-assignment-form" onSubmit={handleSubmit} className="space-y-4">
        {/* 1. Delivery Selection */}
        <div>
          <label
            htmlFor={deliverySelectId}
            className="block text-xs font-semibold text-slate-300 mb-1.5 flex items-center gap-1.5"
          >
            <Package className="w-3.5 h-3.5 text-sky-400" />
            <span>Eligible Delivery *</span>
          </label>
          {initialDelivery ? (
            <div className="p-3 rounded-lg bg-slate-950/70 border border-slate-800 text-xs space-y-1.5">
              <div className="flex items-center justify-between gap-2">
                <span className="font-mono font-semibold text-sky-400">
                  {initialDelivery.trackingCode}
                </span>
                <Badge type="status" value={initialDelivery.status} size="sm" />
              </div>
              <p className="text-slate-200 font-medium">
                {initialDelivery.customerName} • {initialDelivery.destinationCity}
              </p>
              <p className="text-slate-400 text-[11px] truncate">
                {initialDelivery.destinationAddress}
              </p>
            </div>
          ) : eligibleDeliveries.length === 0 ? (
            <div className="p-3 rounded-lg bg-slate-950/70 border border-slate-800 text-xs text-slate-400">
              No unassigned pending or delayed deliveries are currently awaiting dispatch.
            </div>
          ) : (
            <select
              id={deliverySelectId}
              value={selectedDeliveryId}
              onChange={(e) => setSelectedDeliveryId(e.target.value)}
              disabled={isSubmitting}
              className="w-full px-3 py-2 bg-slate-950/70 border border-slate-800 rounded-lg text-sm text-slate-100 focus:outline-none focus:border-sky-500 focus:ring-1 focus:ring-sky-500"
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
          <label
            htmlFor={driverSelectId}
            className="block text-xs font-semibold text-slate-300 mb-1.5 flex items-center gap-1.5"
          >
            <Users className="w-3.5 h-3.5 text-emerald-400" />
            <span>Available Driver ({availableDrivers.length} ready) *</span>
          </label>
          {availableDrivers.length === 0 ? (
            <div className="p-3 rounded-lg bg-amber-500/10 border border-amber-500/20 text-xs text-amber-300">
              No active drivers are currently marked &ldquo;Available&rdquo;. Update a driver&apos;s status in Drivers Management first.
            </div>
          ) : (
            <select
              id={driverSelectId}
              value={selectedDriverId}
              onChange={(e) => setSelectedDriverId(e.target.value)}
              disabled={isSubmitting}
              className="w-full px-3 py-2 bg-slate-950/70 border border-slate-800 rounded-lg text-sm text-slate-100 focus:outline-none focus:border-sky-500 focus:ring-1 focus:ring-sky-500"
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
          <label
            htmlFor={vehicleSelectId}
            className="block text-xs font-semibold text-slate-300 mb-1.5 flex items-center gap-1.5"
          >
            <Truck className="w-3.5 h-3.5 text-sky-400" />
            <span>Available Vehicle ({availableVehicles.length} idle) *</span>
          </label>
          {availableVehicles.length === 0 ? (
            <div className="p-3 rounded-lg bg-amber-500/10 border border-amber-500/20 text-xs text-amber-300">
              No active vehicles are currently &ldquo;Idle&rdquo;. Set an in-service vehicle&apos;s status to Idle in Vehicles Management first.
            </div>
          ) : (
            <select
              id={vehicleSelectId}
              value={selectedVehicleId}
              onChange={(e) => setSelectedVehicleId(e.target.value)}
              disabled={isSubmitting}
              className="w-full px-3 py-2 bg-slate-950/70 border border-slate-800 rounded-lg text-sm text-slate-100 focus:outline-none focus:border-sky-500 focus:ring-1 focus:ring-sky-500"
            >
              {availableVehicles.map((v) => (
                <option key={v.id} value={v.id}>
                  {v.plateNumber} — {v.type} ({v.capacityKg} kg, {v.fuelOrBatteryPercent}%)
                </option>
              ))}
            </select>
          )}
        </div>
      </form>
    </ModalShell>
  );
};
