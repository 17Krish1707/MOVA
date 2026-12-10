import React, { useState, useEffect } from 'react';
import { X, Truck, Loader2, AlertCircle } from 'lucide-react';
import type { Vehicle, VehicleType, VehicleStatusType } from '../../types/dashboard';
import type { CreateVehicleInput, UpdateVehicleInput } from '../../api/vehicleApi';

interface VehicleFormModalProps {
  isOpen: boolean;
  vehicle?: Vehicle | null;
  onClose: () => void;
  onSubmit: (data: CreateVehicleInput | UpdateVehicleInput) => Promise<void>;
  isSubmitting: boolean;
  serverError: string | null;
}

const VEHICLE_TYPES: VehicleType[] = [
  'Electric Van',
  'Cargo Bike',
  'EV Truck',
  'Standard Van',
];

export const VehicleFormModal: React.FC<VehicleFormModalProps> = ({
  isOpen,
  vehicle = null,
  onClose,
  onSubmit,
  isSubmitting,
  serverError,
}) => {
  const isEditMode = vehicle !== null;

  const [plateNumber, setPlateNumber] = useState('');
  const [type, setType] = useState<VehicleType>('Electric Van');
  const [capacityKg, setCapacityKg] = useState<string>('850');
  const [fuelOrBatteryPercent, setFuelOrBatteryPercent] = useState<string>('100');
  const [status, setStatus] = useState<VehicleStatusType>('active');
  const [assignedDriverName, setAssignedDriverName] = useState('');
  const [validationError, setValidationError] = useState<string | null>(null);

  useEffect(() => {
    if (!isOpen) return;

    if (vehicle) {
      setPlateNumber(vehicle.plateNumber);
      setType(vehicle.type);
      setCapacityKg(String(vehicle.capacityKg));
      setFuelOrBatteryPercent(String(vehicle.fuelOrBatteryPercent));
      setStatus(vehicle.status);
      setAssignedDriverName(vehicle.assignedDriverName || '');
    } else {
      setPlateNumber('');
      setType('Electric Van');
      setCapacityKg('850');
      setFuelOrBatteryPercent('100');
      setStatus('active');
      setAssignedDriverName('');
    }
    setValidationError(null);
  }, [isOpen, vehicle]);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setValidationError(null);

    if (!plateNumber.trim()) {
      setValidationError('Plate / registration number is required.');
      return;
    }

    const parsedCapacity = Number(capacityKg);
    if (Number.isNaN(parsedCapacity) || parsedCapacity < 1) {
      setValidationError('Payload capacity must be at least 1 kg.');
      return;
    }

    const parsedCharge = Number(fuelOrBatteryPercent);
    if (Number.isNaN(parsedCharge) || parsedCharge < 0 || parsedCharge > 100) {
      setValidationError('Fuel / battery percentage must be between 0 and 100.');
      return;
    }

    const payload: CreateVehicleInput = {
      plateNumber: plateNumber.trim().toUpperCase(),
      type,
      capacityKg: parsedCapacity,
      fuelOrBatteryPercent: parsedCharge,
      status,
      assignedDriverName: assignedDriverName.trim() || null,
    };

    await onSubmit(payload);
  };

  const displayError = validationError || serverError;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="vehicle-form-title"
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
              <Truck className="w-5 h-5" />
            </div>
            <div>
              <h3 id="vehicle-form-title" className="text-lg font-extrabold text-white tracking-tight">
                {isEditMode ? 'Edit Fleet Vehicle' : 'Register New Vehicle'}
              </h3>
              <p className="text-xs text-slate-400 mt-0.5">
                {isEditMode
                  ? `Updating ${vehicle.plateNumber} in MongoDB`
                  : 'Add a delivery vehicle to the MongoDB fleet registry'}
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

        {/* Form */}
        <form onSubmit={handleSubmit} className="p-6 space-y-4 overflow-y-auto">
          {displayError && (
            <div className="p-3 rounded-xl bg-rose-500/10 border border-rose-500/30 flex items-start gap-2.5 text-xs text-rose-300">
              <AlertCircle className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" />
              <span>{displayError}</span>
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold text-slate-300 mb-1.5">
                Plate Number *
              </label>
              <input
                type="text"
                value={plateNumber}
                onChange={(e) => setPlateNumber(e.target.value)}
                placeholder="e.g. EV-492-MV"
                disabled={isSubmitting}
                className="w-full px-3.5 py-2.5 bg-slate-950/80 border border-slate-800 rounded-xl text-sm font-mono text-slate-100 placeholder-slate-500 focus:outline-none focus:border-cyan-500"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-300 mb-1.5">
                Vehicle Type *
              </label>
              <select
                value={type}
                onChange={(e) => setType(e.target.value as VehicleType)}
                disabled={isSubmitting}
                className="w-full px-3.5 py-2.5 bg-slate-950/80 border border-slate-800 rounded-xl text-sm text-slate-100 focus:outline-none focus:border-cyan-500"
              >
                {VEHICLE_TYPES.map((vt) => (
                  <option key={vt} value={vt}>
                    {vt}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-300 mb-1.5">
                Payload Capacity (kg) *
              </label>
              <input
                type="number"
                min={1}
                value={capacityKg}
                onChange={(e) => setCapacityKg(e.target.value)}
                disabled={isSubmitting}
                className="w-full px-3.5 py-2.5 bg-slate-950/80 border border-slate-800 rounded-xl text-sm text-slate-100 focus:outline-none focus:border-cyan-500"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-300 mb-1.5">
                Charge / Fuel (%)
              </label>
              <input
                type="number"
                min={0}
                max={100}
                value={fuelOrBatteryPercent}
                onChange={(e) => setFuelOrBatteryPercent(e.target.value)}
                disabled={isSubmitting}
                className="w-full px-3.5 py-2.5 bg-slate-950/80 border border-slate-800 rounded-xl text-sm text-slate-100 focus:outline-none focus:border-cyan-500"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-300 mb-1.5">
                Operational Status
              </label>
              <select
                value={status}
                onChange={(e) => setStatus(e.target.value as VehicleStatusType)}
                disabled={isSubmitting}
                className="w-full px-3.5 py-2.5 bg-slate-950/80 border border-slate-800 rounded-xl text-sm text-slate-100 focus:outline-none focus:border-cyan-500"
              >
                <option value="active">Active</option>
                <option value="maintenance">Maintenance</option>
                <option value="idle">Idle</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-300 mb-1.5">
                Assigned Driver (Optional)
              </label>
              <input
                type="text"
                value={assignedDriverName}
                onChange={(e) => setAssignedDriverName(e.target.value)}
                placeholder="e.g. Marcus Vance"
                disabled={isSubmitting}
                className="w-full px-3.5 py-2.5 bg-slate-950/80 border border-slate-800 rounded-xl text-sm text-slate-100 placeholder-slate-500 focus:outline-none focus:border-cyan-500"
              />
            </div>
          </div>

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
              disabled={isSubmitting}
              className="px-5 py-2.5 rounded-xl bg-cyan-500 hover:bg-cyan-400 text-slate-950 text-xs font-bold transition-colors flex items-center gap-2 disabled:opacity-60"
            >
              {isSubmitting && <Loader2 className="w-4 h-4 animate-spin" />}
              <span>{isEditMode ? 'Save Changes' : 'Register Vehicle'}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
