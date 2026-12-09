import React, { useState, useEffect } from 'react';
import { X, Users, Loader2, AlertCircle } from 'lucide-react';
import type { Driver, DriverStatusType } from '../../types/dashboard';
import type { CreateDriverInput, UpdateDriverInput } from '../../api/driverApi';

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

  if (!isOpen) return null;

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

  const displayError = validationError || serverError;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="driver-form-title"
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-sm animate-in fade-in duration-200"
      onClick={onClose}
    >
      <div
        className="w-full max-w-xl bg-slate-900 border border-slate-800 rounded-2xl shadow-2xl overflow-hidden flex flex-col max-h-[90vh]"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="p-6 border-b border-slate-800 flex items-center justify-between bg-slate-950/50">
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-xl bg-emerald-500/10 border border-emerald-500/20 text-emerald-400">
              <Users className="w-5 h-5" />
            </div>
            <div>
              <h3 id="driver-form-title" className="text-lg font-extrabold text-white tracking-tight">
                {isEditMode ? 'Edit Driver Profile' : 'Register New Driver'}
              </h3>
              <p className="text-xs text-slate-400 mt-0.5">
                {isEditMode
                  ? `Updating ${driver.name} in MongoDB`
                  : 'Add a fleet driver and vehicle assignment to MongoDB'}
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
                Full Name *
              </label>
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g. Marcus Vance"
                disabled={isSubmitting}
                className="w-full px-3.5 py-2.5 bg-slate-950/80 border border-slate-800 rounded-xl text-sm text-slate-100 placeholder-slate-500 focus:outline-none focus:border-emerald-500"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-300 mb-1.5">
                Phone Number *
              </label>
              <input
                type="text"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="e.g. +1 (555) 111-2233"
                disabled={isSubmitting}
                className="w-full px-3.5 py-2.5 bg-slate-950/80 border border-slate-800 rounded-xl text-sm text-slate-100 placeholder-slate-500 focus:outline-none focus:border-emerald-500"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-300 mb-1.5">
                Vehicle Plate *
              </label>
              <input
                type="text"
                value={vehiclePlate}
                onChange={(e) => setVehiclePlate(e.target.value)}
                placeholder="e.g. EV-492-MV"
                disabled={isSubmitting}
                className="w-full px-3.5 py-2.5 bg-slate-950/80 border border-slate-800 rounded-xl text-sm font-mono text-slate-100 placeholder-slate-500 focus:outline-none focus:border-emerald-500"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-300 mb-1.5">
                Vehicle ID (Optional)
              </label>
              <input
                type="text"
                value={vehicleId}
                onChange={(e) => setVehicleId(e.target.value)}
                placeholder="e.g. VEH-01"
                disabled={isSubmitting}
                className="w-full px-3.5 py-2.5 bg-slate-950/80 border border-slate-800 rounded-xl text-sm font-mono text-slate-100 placeholder-slate-500 focus:outline-none focus:border-emerald-500"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-300 mb-1.5">
                Current Zone / Location *
              </label>
              <input
                type="text"
                value={currentLocationName}
                onChange={(e) => setCurrentLocationName(e.target.value)}
                placeholder="e.g. Hub 4 Staging Depot"
                disabled={isSubmitting}
                className="w-full px-3.5 py-2.5 bg-slate-950/80 border border-slate-800 rounded-xl text-sm text-slate-100 placeholder-slate-500 focus:outline-none focus:border-emerald-500"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-300 mb-1.5">
                Duty Status
              </label>
              <select
                value={status}
                onChange={(e) => setStatus(e.target.value as DriverStatusType)}
                disabled={isSubmitting}
                className="w-full px-3.5 py-2.5 bg-slate-950/80 border border-slate-800 rounded-xl text-sm text-slate-100 focus:outline-none focus:border-emerald-500"
              >
                <option value="available">Available</option>
                <option value="on_delivery">On Delivery</option>
                <option value="resting">On Break</option>
                <option value="offline">Offline</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-300 mb-1.5">
                Battery (%)
              </label>
              <input
                type="number"
                min={0}
                max={100}
                value={batteryPercent}
                onChange={(e) => setBatteryPercent(e.target.value)}
                disabled={isSubmitting}
                className="w-full px-3.5 py-2.5 bg-slate-950/80 border border-slate-800 rounded-xl text-sm text-slate-100 focus:outline-none focus:border-emerald-500"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-300 mb-1.5">
                Rating (0 - 5)
              </label>
              <input
                type="number"
                min={0}
                max={5}
                step={0.1}
                value={rating}
                onChange={(e) => setRating(e.target.value)}
                disabled={isSubmitting}
                className="w-full px-3.5 py-2.5 bg-slate-950/80 border border-slate-800 rounded-xl text-sm text-slate-100 focus:outline-none focus:border-emerald-500"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-300 mb-1.5">
                Completed Drops Today
              </label>
              <input
                type="number"
                min={0}
                value={completedDeliveriesToday}
                onChange={(e) => setCompletedDeliveriesToday(e.target.value)}
                disabled={isSubmitting}
                className="w-full px-3.5 py-2.5 bg-slate-950/80 border border-slate-800 rounded-xl text-sm text-slate-100 focus:outline-none focus:border-emerald-500"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-300 mb-1.5">
                Avatar URL (Optional)
              </label>
              <input
                type="text"
                value={avatar}
                onChange={(e) => setAvatar(e.target.value)}
                placeholder="https://..."
                disabled={isSubmitting}
                className="w-full px-3.5 py-2.5 bg-slate-950/80 border border-slate-800 rounded-xl text-sm text-slate-100 placeholder-slate-500 focus:outline-none focus:border-emerald-500"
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
              className="px-5 py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-xs font-bold transition-colors flex items-center gap-2 disabled:opacity-60"
            >
              {isSubmitting && <Loader2 className="w-4 h-4 animate-spin" />}
              <span>{isEditMode ? 'Save Changes' : 'Create Driver'}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
