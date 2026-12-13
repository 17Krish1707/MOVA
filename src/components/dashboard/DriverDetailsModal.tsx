import React from 'react';
import {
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
import { DrawerShell } from '../common/DrawerShell';

interface DriverDetailsModalProps {
  driver: Driver | null;
  onClose: () => void;
  onEdit: (driver: Driver) => void;
  onToggleActive: (driver: Driver) => Promise<void>;
  isTogglingActive: boolean;
  readOnly?: boolean;
}

export const DriverDetailsModal: React.FC<DriverDetailsModalProps> = ({
  driver,
  onClose,
  onEdit,
  onToggleActive,
  isTogglingActive,
  readOnly = false,
}) => {
  if (!driver) return null;

  const initials = driver.name
    .split(' ')
    .map((part) => part.charAt(0))
    .join('')
    .slice(0, 2)
    .toUpperCase();

  return (
    <DrawerShell
      isOpen={driver !== null}
      onClose={onClose}
      title={driver.name}
      subtitle={driver.isActive ? 'Active Driver' : 'Inactive Driver'}
      headerLeft={
        driver.avatar ? (
          <img
            src={driver.avatar}
            alt={driver.name}
            className="w-10 h-10 rounded-lg object-cover border border-slate-700 shrink-0"
          />
        ) : (
          <div className="w-10 h-10 rounded-lg bg-sky-500/10 border border-sky-500/25 flex items-center justify-center font-bold text-sky-400 text-xs shrink-0">
            {initials}
          </div>
        )
      }
      headerActions={<Badge type="driver" value={driver.status} size="sm" />}
      footer={
        <>
          {!readOnly && (
            <>
              <button
                type="button"
                onClick={() => onEdit(driver)}
                className="flex-1 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-100 font-semibold text-xs transition-colors flex items-center justify-center gap-1.5"
              >
                <Edit3 className="w-3.5 h-3.5 text-sky-400" />
                <span>Edit Driver</span>
              </button>

              <button
                type="button"
                onClick={() => onToggleActive(driver)}
                disabled={isTogglingActive}
                className={`py-2 px-3.5 rounded-lg font-semibold text-xs transition-colors flex items-center justify-center gap-1.5 border disabled:opacity-60 ${
                  driver.isActive
                    ? 'bg-rose-500/10 hover:bg-rose-500/20 text-rose-400 border-rose-500/25'
                    : 'bg-emerald-500/10 hover:bg-emerald-500/20 text-emerald-400 border-emerald-500/25'
                }`}
              >
                {isTogglingActive ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                ) : (
                  <Power className="w-3.5 h-3.5" />
                )}
                <span>{driver.isActive ? 'Deactivate' : 'Activate'}</span>
              </button>
            </>
          )}

          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-lg bg-sky-500 hover:bg-sky-400 text-slate-950 font-bold text-xs transition-colors"
          >
            Close
          </button>
        </>
      }
    >
      {/* Contact & Vehicle */}
      <div className="space-y-2.5">
        <h4 className="text-xs font-semibold uppercase tracking-wider text-slate-400 flex items-center gap-1.5">
          <User className="w-3.5 h-3.5 text-sky-400" />
          <span>Driver & Vehicle Details</span>
        </h4>
        <div className="p-4 rounded-lg bg-slate-950/50 border border-slate-800 space-y-2.5 text-xs">
          <div className="flex justify-between items-center">
            <span className="text-slate-400 flex items-center gap-1.5">
              <Phone className="w-3.5 h-3.5" /> Phone
            </span>
            <a href={`tel:${driver.phone}`} className="font-mono text-sky-400 hover:underline">
              {driver.phone}
            </a>
          </div>
          <div className="flex justify-between items-center">
            <span className="text-slate-400 flex items-center gap-1.5">
              <Truck className="w-3.5 h-3.5" /> Vehicle Plate
            </span>
            <span className="font-mono font-semibold text-slate-100">{driver.vehiclePlate}</span>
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

      {/* Telemetry & Shift Metrics */}
      <div className="space-y-2.5">
        <h4 className="text-xs font-semibold uppercase tracking-wider text-slate-400">
          Telemetry & Shift Metrics
        </h4>
        <div className="grid grid-cols-3 gap-3">
          <div className="p-3.5 rounded-lg bg-slate-950/50 border border-slate-800">
            <span className="text-[11px] text-slate-400 block">Completed</span>
            <span className="text-lg font-bold font-mono tabular-nums text-emerald-400 flex items-center gap-1 mt-1">
              <CheckCircle className="w-3.5 h-3.5" />
              {driver.completedDeliveriesToday}
            </span>
          </div>
          <div className="p-3.5 rounded-lg bg-slate-950/50 border border-slate-800">
            <span className="text-[11px] text-slate-400 block">Rating</span>
            <span className="text-lg font-bold font-mono tabular-nums text-amber-400 flex items-center gap-1 mt-1">
              <Star className="w-3.5 h-3.5 fill-amber-400" />
              {driver.rating}
            </span>
          </div>
          <div className="p-3.5 rounded-lg bg-slate-950/50 border border-slate-800">
            <span className="text-[11px] text-slate-400 block">Battery</span>
            <span
              className={`text-lg font-bold font-mono tabular-nums flex items-center gap-1 mt-1 ${
                driver.batteryPercent < 30 ? 'text-rose-400' : 'text-sky-400'
              }`}
            >
              <Battery className="w-3.5 h-3.5" />
              {driver.batteryPercent}%
            </span>
          </div>
        </div>
      </div>
    </DrawerShell>
  );
};
