import React, { useState, useEffect, useId } from 'react';
import { Truck, Loader2 } from 'lucide-react';
import type { Vehicle, VehicleType, VehicleStatusType } from '../../types/dashboard';
import type { CreateVehicleInput, UpdateVehicleInput } from '../../api/vehicleApi';
import { ModalShell } from '../common/ModalShell';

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
  const baseId = useId();

  const [plateNumber, setPlateNumber] = useState('');
  const [type, setType] = useState<VehicleType>('Electric Van');
  const [capacityKg, setCapacityKg] = useState<string>('850');
  const [fuelOrBatteryPercent, setFuelOrBatteryPercent] = useState<string>('100');
  const [status, setStatus] = useState<VehicleStatusType>('idle');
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
      setStatus('idle');
      setAssignedDriverName('');
    }
    setValidationError(null);
  }, [isOpen, vehicle]);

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

  const inputClass =
    'w-full px-3 py-2 bg-slate-950/70 border border-slate-800 rounded-lg text-sm text-slate-100 placeholder-slate-500 focus:outline-none focus:border-sky-500 focus:ring-1 focus:ring-sky-500 disabled:opacity-60';

  return (
    <ModalShell
      isOpen={isOpen}
      onClose={onClose}
      title={isEditMode ? 'Edit Fleet Vehicle' : 'Register New Vehicle'}
      subtitle={
        isEditMode
          ? `Updating ${vehicle.plateNumber} in MongoDB`
          : 'Add a delivery vehicle to the MongoDB fleet registry'
      }
      icon={<Truck className="w-4 h-4" />}
      disableClose={isSubmitting}
      error={validationError || serverError}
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
            form="vehicle-form"
            disabled={isSubmitting}
            className="px-4 py-2 rounded-lg bg-sky-500 hover:bg-sky-400 text-slate-950 text-xs font-bold transition-colors flex items-center gap-2 disabled:opacity-60"
          >
            {isSubmitting && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
            <span>{isEditMode ? 'Save Changes' : 'Register Vehicle'}</span>
          </button>
        </>
      }
    >
      <form id="vehicle-form" onSubmit={handleSubmit} className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div>
          <label htmlFor={`${baseId}-plate`} className="block text-xs font-semibold text-slate-300 mb-1.5">
            Plate Number *
          </label>
          <input
            id={`${baseId}-plate`}
            type="text"
            value={plateNumber}
            onChange={(e) => setPlateNumber(e.target.value)}
            placeholder="e.g. EV-492-MV"
            disabled={isSubmitting}
            className={`${inputClass} font-mono`}
          />
        </div>

        <div>
          <label htmlFor={`${baseId}-type`} className="block text-xs font-semibold text-slate-300 mb-1.5">
            Vehicle Type *
          </label>
          <select
            id={`${baseId}-type`}
            value={type}
            onChange={(e) => setType(e.target.value as VehicleType)}
            disabled={isSubmitting}
            className={inputClass}
          >
            {VEHICLE_TYPES.map((vt) => (
              <option key={vt} value={vt}>
                {vt}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label htmlFor={`${baseId}-capacity`} className="block text-xs font-semibold text-slate-300 mb-1.5">
            Payload Capacity (kg) *
          </label>
          <input
            id={`${baseId}-capacity`}
            type="number"
            min={1}
            value={capacityKg}
            onChange={(e) => setCapacityKg(e.target.value)}
            disabled={isSubmitting}
            className={`${inputClass} font-mono`}
          />
        </div>

        <div>
          <label htmlFor={`${baseId}-charge`} className="block text-xs font-semibold text-slate-300 mb-1.5">
            Charge / Fuel (%)
          </label>
          <input
            id={`${baseId}-charge`}
            type="number"
            min={0}
            max={100}
            value={fuelOrBatteryPercent}
            onChange={(e) => setFuelOrBatteryPercent(e.target.value)}
            disabled={isSubmitting}
            className={`${inputClass} font-mono`}
          />
        </div>

        <div>
          <label htmlFor={`${baseId}-status`} className="block text-xs font-semibold text-slate-300 mb-1.5">
            Operational Status
          </label>
          <select
            id={`${baseId}-status`}
            value={status}
            onChange={(e) => setStatus(e.target.value as VehicleStatusType)}
            disabled={isSubmitting}
            className={inputClass}
          >
            <option value="idle">Idle (Available)</option>
            <option value="active">Active (In Use)</option>
            <option value="maintenance">Maintenance</option>
          </select>
        </div>

        <div>
          <label htmlFor={`${baseId}-driver`} className="block text-xs font-semibold text-slate-300 mb-1.5">
            Assigned Driver (Optional)
          </label>
          <input
            id={`${baseId}-driver`}
            type="text"
            value={assignedDriverName}
            onChange={(e) => setAssignedDriverName(e.target.value)}
            placeholder="e.g. Marcus Vance"
            disabled={isSubmitting}
            className={inputClass}
          />
        </div>
      </form>
    </ModalShell>
  );
};
