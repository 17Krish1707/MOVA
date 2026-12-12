import React, { useState, useEffect, useId } from 'react';
import { Users, Loader2 } from 'lucide-react';
import type { Driver, DriverStatusType } from '../../types/dashboard';
import type { CreateDriverInput, UpdateDriverInput } from '../../api/driverApi';
import { ModalShell } from '../common/ModalShell';

interface DriverFormModalProps {
  isOpen: boolean;
  driver?: Driver | null;
  onClose: () => void;
  onSubmit: (data: CreateDriverInput | UpdateDriverInput) => Promise<void>;
  isSubmitting: boolean;
  serverError: string | null;
}

export const DriverFormModal: React.FC<DriverFormModalProps> = ({
  isOpen,
  driver = null,
  onClose,
  onSubmit,
  isSubmitting,
  serverError,
}) => {
  const isEditMode = driver !== null;
  const baseId = useId();

  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [vehiclePlate, setVehiclePlate] = useState('');
  const [vehicleId, setVehicleId] = useState('');
  const [currentLocationName, setCurrentLocationName] = useState('');
  const [status, setStatus] = useState<DriverStatusType>('available');
  const [batteryPercent, setBatteryPercent] = useState<string>('100');
  const [rating, setRating] = useState<string>('5.0');
  const [completedDeliveriesToday, setCompletedDeliveriesToday] = useState<string>('0');
  const [avatar, setAvatar] = useState('');
  const [validationError, setValidationError] = useState<string | null>(null);

  useEffect(() => {
    if (!isOpen) return;

    if (driver) {
      setName(driver.name);
      setPhone(driver.phone);
      setVehiclePlate(driver.vehiclePlate);
      setVehicleId(driver.vehicleId || '');
      setCurrentLocationName(driver.currentLocationName);
      setStatus(driver.status);
      setBatteryPercent(String(driver.batteryPercent));
      setRating(String(driver.rating));
      setCompletedDeliveriesToday(String(driver.completedDeliveriesToday));
      setAvatar(driver.avatar || '');
    } else {
      setName('');
      setPhone('');
      setVehiclePlate('');
      setVehicleId('');
      setCurrentLocationName('');
      setStatus('available');
      setBatteryPercent('100');
      setRating('5.0');
      setCompletedDeliveriesToday('0');
      setAvatar('');
    }
    setValidationError(null);
  }, [isOpen, driver]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setValidationError(null);

    if (!name.trim()) {
      setValidationError('Driver name is required.');
      return;
    }
    if (phone.trim().length < 5) {
      setValidationError('Please enter a valid phone number (at least 5 characters).');
      return;
    }
    if (!vehiclePlate.trim()) {
      setValidationError('Vehicle plate is required.');
      return;
    }
    if (!currentLocationName.trim()) {
      setValidationError('Current zone / location is required.');
      return;
    }

    const parsedBattery = Number(batteryPercent);
    if (Number.isNaN(parsedBattery) || parsedBattery < 0 || parsedBattery > 100) {
      setValidationError('Battery percentage must be between 0 and 100.');
      return;
    }

    const parsedRating = Number(rating);
    if (Number.isNaN(parsedRating) || parsedRating < 0 || parsedRating > 5) {
      setValidationError('Rating must be between 0 and 5.');
      return;
    }

    const parsedCompleted = Number(completedDeliveriesToday);
    if (!Number.isInteger(parsedCompleted) || parsedCompleted < 0) {
      setValidationError('Completed deliveries today must be a non-negative whole number.');
      return;
    }

    const payload: CreateDriverInput = {
      name: name.trim(),
      phone: phone.trim(),
      vehiclePlate: vehiclePlate.trim().toUpperCase(),
      vehicleId: vehicleId.trim(),
      currentLocationName: currentLocationName.trim(),
      status,
      batteryPercent: parsedBattery,
      rating: parsedRating,
      completedDeliveriesToday: parsedCompleted,
      avatar: avatar.trim(),
    };

    await onSubmit(payload);
  };

  const inputClass =
    'w-full px-3 py-2 bg-slate-950/70 border border-slate-800 rounded-lg text-sm text-slate-100 placeholder-slate-500 focus:outline-none focus:border-sky-500 focus:ring-1 focus:ring-sky-500 disabled:opacity-60';

  return (
    <ModalShell
      isOpen={isOpen}
      onClose={onClose}
      title={isEditMode ? 'Edit Driver Profile' : 'Register New Driver'}
      subtitle={
        isEditMode
          ? `Updating ${driver.name} in MongoDB`
          : 'Add a fleet driver and vehicle assignment to MongoDB'
      }
      icon={<Users className="w-4 h-4" />}
      maxWidthClass="max-w-xl"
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
            form="driver-form"
            disabled={isSubmitting}
            className="px-4 py-2 rounded-lg bg-sky-500 hover:bg-sky-400 text-slate-950 text-xs font-bold transition-colors flex items-center gap-2 disabled:opacity-60"
          >
            {isSubmitting && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
            <span>{isEditMode ? 'Save Changes' : 'Create Driver'}</span>
          </button>
        </>
      }
    >
      <form id="driver-form" onSubmit={handleSubmit} className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div>
          <label htmlFor={`${baseId}-name`} className="block text-xs font-semibold text-slate-300 mb-1.5">
            Full Name *
          </label>
          <input
            id={`${baseId}-name`}
            type="text"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="e.g. Marcus Vance"
            disabled={isSubmitting}
            className={inputClass}
          />
        </div>

        <div>
          <label htmlFor={`${baseId}-phone`} className="block text-xs font-semibold text-slate-300 mb-1.5">
            Phone Number *
          </label>
          <input
            id={`${baseId}-phone`}
            type="text"
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            placeholder="e.g. +1 (555) 111-2233"
            disabled={isSubmitting}
            className={inputClass}
          />
        </div>

        <div>
          <label htmlFor={`${baseId}-plate`} className="block text-xs font-semibold text-slate-300 mb-1.5">
            Vehicle Plate *
          </label>
          <input
            id={`${baseId}-plate`}
            type="text"
            value={vehiclePlate}
            onChange={(e) => setVehiclePlate(e.target.value)}
            placeholder="e.g. EV-492-MV"
            disabled={isSubmitting}
            className={`${inputClass} font-mono`}
          />
        </div>

        <div>
          <label htmlFor={`${baseId}-vid`} className="block text-xs font-semibold text-slate-300 mb-1.5">
            Vehicle ID (Optional)
          </label>
          <input
            id={`${baseId}-vid`}
            type="text"
            value={vehicleId}
            onChange={(e) => setVehicleId(e.target.value)}
            placeholder="e.g. VEH-01"
            disabled={isSubmitting}
            className={`${inputClass} font-mono`}
          />
        </div>

        <div>
          <label htmlFor={`${baseId}-zone`} className="block text-xs font-semibold text-slate-300 mb-1.5">
            Current Zone / Location *
          </label>
          <input
            id={`${baseId}-zone`}
            type="text"
            value={currentLocationName}
            onChange={(e) => setCurrentLocationName(e.target.value)}
            placeholder="e.g. Hub 4 Staging Depot"
            disabled={isSubmitting}
            className={inputClass}
          />
        </div>

        <div>
          <label htmlFor={`${baseId}-status`} className="block text-xs font-semibold text-slate-300 mb-1.5">
            Duty Status
          </label>
          <select
            id={`${baseId}-status`}
            value={status}
            onChange={(e) => setStatus(e.target.value as DriverStatusType)}
            disabled={isSubmitting}
            className={inputClass}
          >
            <option value="available">Available</option>
            <option value="on_delivery">On Delivery</option>
            <option value="resting">On Break</option>
            <option value="offline">Offline</option>
          </select>
        </div>

        <div>
          <label htmlFor={`${baseId}-battery`} className="block text-xs font-semibold text-slate-300 mb-1.5">
            Battery (%)
          </label>
          <input
            id={`${baseId}-battery`}
            type="number"
            min={0}
            max={100}
            value={batteryPercent}
            onChange={(e) => setBatteryPercent(e.target.value)}
            disabled={isSubmitting}
            className={`${inputClass} font-mono`}
          />
        </div>

        <div>
          <label htmlFor={`${baseId}-rating`} className="block text-xs font-semibold text-slate-300 mb-1.5">
            Rating (0 - 5)
          </label>
          <input
            id={`${baseId}-rating`}
            type="number"
            min={0}
            max={5}
            step={0.1}
            value={rating}
            onChange={(e) => setRating(e.target.value)}
            disabled={isSubmitting}
            className={`${inputClass} font-mono`}
          />
        </div>

        <div>
          <label htmlFor={`${baseId}-drops`} className="block text-xs font-semibold text-slate-300 mb-1.5">
            Completed Drops Today
          </label>
          <input
            id={`${baseId}-drops`}
            type="number"
            min={0}
            value={completedDeliveriesToday}
            onChange={(e) => setCompletedDeliveriesToday(e.target.value)}
            disabled={isSubmitting}
            className={`${inputClass} font-mono`}
          />
        </div>

        <div>
          <label htmlFor={`${baseId}-avatar`} className="block text-xs font-semibold text-slate-300 mb-1.5">
            Avatar URL (Optional)
          </label>
          <input
            id={`${baseId}-avatar`}
            type="text"
            value={avatar}
            onChange={(e) => setAvatar(e.target.value)}
            placeholder="https://..."
            disabled={isSubmitting}
            className={inputClass}
          />
        </div>
      </form>
    </ModalShell>
  );
};
