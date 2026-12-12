import React, { useEffect, useId, useMemo, useState } from 'react';
import {
  Route as RouteIcon,
  ArrowUp,
  ArrowDown,
  Check,
  Package,
  User,
  Truck,
  AlertCircle,
  Loader2,
} from 'lucide-react';
import { Delivery, Driver, Vehicle, Route } from '../../types/dashboard';
import { CreateRouteInput } from '../../api/routeApi';
import { ModalShell } from '../common/ModalShell';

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

const generateRouteCode = () => {
  const num = Math.floor(100 + Math.random() * 900);
  return `RT-${num}`;
};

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
  const formId = useId();
  const routeCodeId = useId();
  const driverSelectId = useId();
  const vehicleSelectId = useId();

  const [routeCode, setRouteCode] = useState(generateRouteCode);
  const [driverId, setDriverId] = useState('');
  const [vehicleId, setVehicleId] = useState('');
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [validationError, setValidationError] = useState<string | null>(null);

  const activeRouteDeliveryIds = useMemo(() => {
    const ids = new Set<string>();
    routes.forEach((route) => {
      if (route.status === 'planned' || route.status === 'in_progress') {
        route.stops.forEach((stop) => ids.add(stop.deliveryId));
      }
    });
    return ids;
  }, [routes]);

  const availableDrivers = useMemo(
    () => drivers.filter((d) => d.isActive && d.status === 'available'),
    [drivers]
  );

  const availableVehicles = useMemo(
    () => vehicles.filter((v) => v.isActive && v.status === 'idle'),
    [vehicles]
  );

  const eligibleDeliveries = useMemo(() => {
    return deliveries.filter(
      (d) =>
        (d.status === 'pending' || d.status === 'delayed') &&
        !d.driverId &&
        !d.vehicleId &&
        !activeRouteDeliveryIds.has(d.id)
    );
  }, [deliveries, activeRouteDeliveryIds]);

  useEffect(() => {
    if (isOpen) {
      setRouteCode(generateRouteCode());
      setDriverId('');
      setVehicleId('');
      setSelectedIds([]);
      setValidationError(null);
    }
  }, [isOpen]);

  const toggleDelivery = (id: string) => {
    setValidationError(null);
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const moveSelected = (index: number, direction: -1 | 1) => {
    const target = index + direction;
    if (target < 0 || target >= selectedIds.length) return;
    setSelectedIds((prev) => {
      const next = [...prev];
      const temp = next[index];
      next[index] = next[target];
      next[target] = temp;
      return next;
    });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setValidationError(null);

    const trimmedCode = routeCode.trim().toUpperCase();
    if (trimmedCode.length < 3) {
      setValidationError('Route code must be at least 3 characters.');
      return;
    }
    if (!driverId) {
      setValidationError('Please select an available driver.');
      return;
    }
    if (!vehicleId) {
      setValidationError('Please select an idle vehicle.');
      return;
    }
    if (selectedIds.length === 0) {
      setValidationError('Select at least one unassigned delivery for the route.');
      return;
    }

    await onSubmit({
      routeCode: trimmedCode,
      driverId,
      vehicleId,
      deliveryIds: selectedIds,
    });
  };

  const selectedDeliveriesOrdered = useMemo(() => {
    const map = new Map(eligibleDeliveries.map((d) => [d.id, d]));
    return selectedIds
      .map((id) => map.get(id))
      .filter((d): d is Delivery => Boolean(d));
  }, [eligibleDeliveries, selectedIds]);

  const combinedError = validationError || serverError;

  return (
    <ModalShell
      isOpen={isOpen}
      onClose={onClose}
      title="Create Multi-Stop Route"
      subtitle="Assign one available driver & idle vehicle across one or more unassigned deliveries"
      icon={<RouteIcon className="w-4 h-4 text-sky-400" />}
      maxWidthClass="max-w-2xl"
      disableClose={isSubmitting}
      error={combinedError}
      footer={
        <>
          <button
            type="button"
            onClick={onClose}
            disabled={isSubmitting}
            className="px-4 py-2 rounded-lg text-xs font-semibold text-slate-300 bg-slate-800 hover:bg-slate-700 transition-colors disabled:opacity-50"
          >
            Cancel
          </button>
          <button
            type="submit"
            form={formId}
            disabled={
              isSubmitting ||
              availableDrivers.length === 0 ||
              availableVehicles.length === 0 ||
              eligibleDeliveries.length === 0
            }
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-semibold bg-sky-500 hover:bg-sky-400 text-slate-950 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {isSubmitting ? (
              <>
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
                Dispatching Route...
              </>
            ) : (
              `Create Route (${selectedIds.length} Stop${selectedIds.length === 1 ? '' : 's'})`
            )}
          </button>
        </>
      }
    >
      <form id={formId} onSubmit={handleSubmit} className="space-y-5">
        <div>
          <label
            htmlFor={routeCodeId}
            className="block text-xs font-medium text-slate-300 mb-1.5"
          >
            Route Code
          </label>
          <input
            id={routeCodeId}
            type="text"
            value={routeCode}
            onChange={(e) => setRouteCode(e.target.value)}
            placeholder="e.g. RT-402"
            disabled={isSubmitting}
            className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm font-mono text-slate-100 placeholder:text-slate-500 focus:border-sky-500 focus:outline-none focus:ring-1 focus:ring-sky-500"
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label
              htmlFor={driverSelectId}
              className="flex items-center gap-1.5 text-xs font-medium text-slate-300 mb-1.5"
            >
              <User className="w-3.5 h-3.5 text-slate-400" />
              Available Driver
            </label>
            <select
              id={driverSelectId}
              value={driverId}
              onChange={(e) => {
                setDriverId(e.target.value);
                setValidationError(null);
              }}
              disabled={isSubmitting}
              className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-slate-100 focus:border-sky-500 focus:outline-none focus:ring-1 focus:ring-sky-500"
            >
              <option value="">
                {availableDrivers.length === 0
                  ? 'No available drivers'
                  : 'Select driver...'}
              </option>
              {availableDrivers.map((driver) => (
                <option key={driver.id} value={driver.id}>
                  {driver.name} ({driver.vehiclePlate})
                </option>
              ))}
            </select>
            {availableDrivers.length === 0 && (
              <p className="mt-1 text-[11px] text-amber-400">
                All active drivers are currently occupied or offline.
              </p>
            )}
          </div>

          <div>
            <label
              htmlFor={vehicleSelectId}
              className="flex items-center gap-1.5 text-xs font-medium text-slate-300 mb-1.5"
            >
              <Truck className="w-3.5 h-3.5 text-slate-400" />
              Idle Vehicle
            </label>
            <select
              id={vehicleSelectId}
              value={vehicleId}
              onChange={(e) => {
                setVehicleId(e.target.value);
                setValidationError(null);
              }}
              disabled={isSubmitting}
              className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-slate-100 focus:border-sky-500 focus:outline-none focus:ring-1 focus:ring-sky-500"
            >
              <option value="">
                {availableVehicles.length === 0
                  ? 'No idle vehicles'
                  : 'Select vehicle...'}
              </option>
              {availableVehicles.map((vehicle) => (
                <option key={vehicle.id} value={vehicle.id}>
                  {vehicle.plateNumber} — {vehicle.type}
                </option>
              ))}
            </select>
            {availableVehicles.length === 0 && (
              <p className="mt-1 text-[11px] text-amber-400">
                No active idle vehicles available.
              </p>
            )}
          </div>
        </div>

        <div>
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs font-medium text-slate-300">
              Select Unassigned Deliveries ({eligibleDeliveries.length} eligible)
            </span>
            <span className="text-[11px] text-slate-400 font-mono tabular-nums">
              {selectedIds.length} selected
            </span>
          </div>

          {eligibleDeliveries.length === 0 ? (
            <div className="rounded-lg border border-slate-800 bg-slate-950/60 p-4 text-xs text-slate-400 flex items-center gap-2.5">
              <AlertCircle className="w-4 h-4 text-amber-400 shrink-0" />
              <span>
                No unassigned pending or delayed deliveries are available to add to a route.
              </span>
            </div>
          ) : (
            <div className="max-h-48 overflow-y-auto rounded-lg border border-slate-800 bg-slate-950/60 divide-y divide-slate-800/80">
              {eligibleDeliveries.map((delivery) => {
                const isSelected = selectedIds.includes(delivery.id);
                const orderIdx = selectedIds.indexOf(delivery.id);

                return (
                  <button
                    key={delivery.id}
                    type="button"
                    onClick={() => toggleDelivery(delivery.id)}
                    disabled={isSubmitting}
                    className={`w-full text-left px-3 py-2.5 flex items-center justify-between gap-3 transition-colors ${
                      isSelected
                        ? 'bg-sky-500/10 hover:bg-sky-500/15'
                        : 'hover:bg-slate-900/70'
                    }`}
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <span
                        className={`w-5 h-5 rounded-md flex items-center justify-center border text-[11px] font-mono font-semibold shrink-0 ${
                          isSelected
                            ? 'bg-sky-500 border-sky-400 text-slate-950'
                            : 'border-slate-700 bg-slate-900 text-slate-500'
                        }`}
                      >
                        {isSelected ? orderIdx + 1 : <Check className="w-3 h-3 opacity-0" />}
                      </span>
                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <span className="font-mono text-xs font-semibold text-slate-100">
                            {delivery.trackingCode}
                          </span>
                          <span className="text-xs text-slate-300 truncate">
                            {delivery.customerName}
                          </span>
                          {delivery.status === 'delayed' && (
                            <span className="text-[10px] font-semibold text-rose-400 uppercase">
                              Delayed
                            </span>
                          )}
                        </div>
                        <div className="text-[11px] text-slate-400 truncate">
                          {delivery.destinationAddress}, {delivery.destinationCity}
                        </div>
                      </div>
                    </div>

                    <div className="text-[11px] text-slate-400 font-mono shrink-0 flex items-center gap-1">
                      <Package className="w-3 h-3 text-slate-500" />
                      {delivery.packagesCount} pkg
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </div>

        {selectedDeliveriesOrdered.length > 0 && (
          <div>
            <div className="text-xs font-medium text-slate-300 mb-2">
              Planned Stop Sequence
            </div>
            <div className="rounded-lg border border-slate-800 bg-slate-950/60 divide-y divide-slate-800/80">
              {selectedDeliveriesOrdered.map((delivery, idx) => (
                <div
                  key={delivery.id}
                  className="px-3 py-2 flex items-center justify-between gap-2 text-xs"
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <span className="w-5 h-5 rounded-md bg-slate-800 border border-slate-700 text-slate-200 font-mono text-[11px] font-semibold flex items-center justify-center shrink-0">
                      {idx + 1}
                    </span>
                    <span className="font-mono text-slate-200 shrink-0">
                      {delivery.trackingCode}
                    </span>
                    <span className="text-slate-400 truncate">
                      {delivery.destinationAddress}, {delivery.destinationCity}
                    </span>
                  </div>
                  <div className="flex items-center gap-1 shrink-0">
                    <button
                      type="button"
                      onClick={() => moveSelected(idx, -1)}
                      disabled={idx === 0 || isSubmitting}
                      aria-label={`Move ${delivery.trackingCode} up`}
                      className="p-1 rounded border border-slate-700 text-slate-300 hover:bg-slate-800 disabled:opacity-30 disabled:cursor-not-allowed"
                    >
                      <ArrowUp className="w-3 h-3" />
                    </button>
                    <button
                      type="button"
                      onClick={() => moveSelected(idx, 1)}
                      disabled={idx === selectedDeliveriesOrdered.length - 1 || isSubmitting}
                      aria-label={`Move ${delivery.trackingCode} down`}
                      className="p-1 rounded border border-slate-700 text-slate-300 hover:bg-slate-800 disabled:opacity-30 disabled:cursor-not-allowed"
                    >
                      <ArrowDown className="w-3 h-3" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </form>
    </ModalShell>
  );
};
