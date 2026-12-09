import React from 'react';
import {
  X,
  User,
  Phone,
  Truck,
  MapPin,
  Battery,
  Star,
  CheckCircle,
  Edit3,
  Power,
  Loader2,
} from 'lucide-react';
import type { Driver } from '../../types/dashboard';
import { Badge } from '../common/Badge';

interface DriverDetailsModalProps {
  driver: Driver | null;
  onClose: () => void;
  onEdit: (driver: Driver) => void;
  onToggleActive: (driver: Driver) => Promise<void>;
  isTogglingActive: boolean;
}

export const DriverDetailsModal: React.FC<DriverDetailsModalProps> = ({
  driver,
  onClose,
  onEdit,
  onToggleActive,
  isTogglingActive,
}) => {
  if (!driver) return null;

  const initials = driver.name
    .split(' ')
    .map((part) => part.charAt(0))
    .join('')
    .slice(0, 2)
    .toUpperCase();

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="driver-details-title"
      className="fixed inset-0 z-50 flex justify-end bg-slate-950/80 backdrop-blur-sm animate-in fade-in duration-200"
      onClick={onClose}
    >
      <div
        className="w-full max-w-lg bg-slate-900 border-l border-slate-800 h-full flex flex-col justify-between shadow-2xl overflow-y-auto animate-in slide-in-from-right duration-300"
        onClick={(e) => e.stopPropagation()}
      >
        <div>
          {/* Header */}
          <div className="p-6 border-b border-slate-800 flex items-center justify-between bg-slate-950/40">
            <div className="flex items-center gap-3">
              {driver.avatar ? (
                <img
                  src={driver.avatar}
                  alt={driver.name}
                  className="w-12 h-12 rounded-full object-cover border-2 border-slate-700"
                />
              ) : (
                <div className="w-12 h-12 rounded-full bg-emerald-500/20 border border-emerald-500/30 flex items-center justify-center font-bold text-emerald-300">
                  {initials}
                </div>
              )}
              <div>
                <div className="flex items-center gap-2">
                  <Badge type="driver" value={driver.status} size="sm" />
                  <span
                    className={`px-2 py-0.5 text-[10px] font-bold uppercase rounded-full border ${
                      driver.isActive
                        ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20'
                        : 'bg-slate-800 text-slate-400 border-slate-700'
                    }`}
                  >
                    {driver.isActive ? 'Active' : 'Inactive'}
                  </span>
                </div>
                <h3 id="driver-details-title" className="text-xl font-extrabold text-white mt-1">
                  {driver.name}
                </h3>
              </div>
            </div>

            <button
              onClick={onClose}
              className="p-2 rounded-xl text-slate-400 hover:text-white hover:bg-slate-800 transition-colors"
              aria-label="Close driver details"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          <div className="p-6 space-y-6">
            {/* Contact & Vehicle */}
            <div className="space-y-3">
              <h4 className="text-xs font-bold uppercase tracking-wider text-slate-400 flex items-center gap-2">
                <User className="w-4 h-4 text-emerald-400" />
                Driver & Vehicle Details
              </h4>
              <div className="p-4 rounded-xl bg-slate-950/50 border border-slate-800 space-y-3 text-sm">
                <div className="flex justify-between items-center">
                  <span className="text-slate-400 flex items-center gap-1.5">
                    <Phone className="w-3.5 h-3.5" /> Phone
                  </span>
                  <a href={`tel:${driver.phone}`} className="font-mono text-cyan-400 hover:underline">
                    {driver.phone}
                  </a>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-slate-400 flex items-center gap-1.5">
                    <Truck className="w-3.5 h-3.5" /> Vehicle Plate
                  </span>
                  <span className="font-mono font-bold text-slate-100">{driver.vehiclePlate}</span>
                </div>
                {driver.vehicleId && (
                  <div className="flex justify-between items-center">
                    <span className="text-slate-400">Vehicle ID</span>
                    <span className="font-mono text-slate-300">{driver.vehicleId}</span>
                  </div>
                )}
                <div className="flex justify-between items-center">
                  <span className="text-slate-400 flex items-center gap-1.5">
                    <MapPin className="w-3.5 h-3.5" /> Current Zone
                  </span>
                  <span className="font-medium text-slate-200">{driver.currentLocationName}</span>
                </div>
              </div>
            </div>

            {/* Performance & Telemetry */}
            <div className="space-y-3">
              <h4 className="text-xs font-bold uppercase tracking-wider text-slate-400">
                Telemetry & Shift Metrics
              </h4>
              <div className="grid grid-cols-3 gap-3">
                <div className="p-3.5 rounded-xl bg-slate-950/50 border border-slate-800">
                  <span className="text-[11px] text-slate-400 block">Completed</span>
                  <span className="text-lg font-extrabold text-emerald-400 flex items-center gap-1 mt-1">
                    <CheckCircle className="w-4 h-4" />
                    {driver.completedDeliveriesToday}
                  </span>
                </div>
                <div className="p-3.5 rounded-xl bg-slate-950/50 border border-slate-800">
                  <span className="text-[11px] text-slate-400 block">Rating</span>
                  <span className="text-lg font-extrabold text-amber-400 flex items-center gap-1 mt-1">
                    <Star className="w-4 h-4 fill-amber-400" />
                    {driver.rating}
                  </span>
                </div>
                <div className="p-3.5 rounded-xl bg-slate-950/50 border border-slate-800">
                  <span className="text-[11px] text-slate-400 block">Battery</span>
                  <span
                    className={`text-lg font-extrabold flex items-center gap-1 mt-1 ${
                      driver.batteryPercent < 30 ? 'text-rose-400' : 'text-cyan-400'
                    }`}
                  >
                    <Battery className="w-4 h-4" />
                    {driver.batteryPercent}%
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Footer Actions */}
        <div className="p-6 border-t border-slate-800 bg-slate-950/60 flex items-center gap-2.5">
          <button
            onClick={() => onEdit(driver)}
            className="flex-1 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-white font-bold text-xs transition-colors flex items-center justify-center gap-2"
          >
            <Edit3 className="w-3.5 h-3.5 text-cyan-400" />
            Edit Driver
          </button>

          <button
            onClick={() => onToggleActive(driver)}
            disabled={isTogglingActive}
            className={`py-2.5 px-4 rounded-xl font-bold text-xs transition-colors flex items-center justify-center gap-1.5 border disabled:opacity-60 ${
              driver.isActive
                ? 'bg-rose-500/10 hover:bg-rose-500/20 text-rose-400 border-rose-500/30'
                : 'bg-emerald-500/10 hover:bg-emerald-500/20 text-emerald-400 border-emerald-500/30'
            }`}
          >
            {isTogglingActive ? (
              <Loader2 className="w-3.5 h-3.5 animate-spin" />
            ) : (
              <Power className="w-3.5 h-3.5" />
            )}
            <span>{driver.isActive ? 'Deactivate' : 'Activate'}</span>
          </button>

          <button
            onClick={onClose}
            className="px-5 py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold text-xs transition-colors"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
};
