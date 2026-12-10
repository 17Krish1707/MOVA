import React from 'react';
import {
  X,
  Truck,
  Battery,
  User,
  Weight,
  Edit3,
  Power,
  Loader2,
  CheckCircle2,
  Wrench,
  Clock,
} from 'lucide-react';
import type { Vehicle } from '../../types/dashboard';

interface VehicleDetailsModalProps {
  vehicle: Vehicle | null;
  onClose: () => void;
  onEdit: (vehicle: Vehicle) => void;
  onToggleActive: (vehicle: Vehicle) => Promise<void>;
  isTogglingActive: boolean;
}

export const VehicleDetailsModal: React.FC<VehicleDetailsModalProps> = ({
  vehicle,
  onClose,
  onEdit,
  onToggleActive,
  isTogglingActive,
}) => {
  if (!vehicle) return null;

  const statusConfig = {
    active: {
      label: 'Active',
      classes: 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20',
      Icon: CheckCircle2,
    },
    maintenance: {
      label: 'Maintenance',
      classes: 'bg-amber-500/10 text-amber-400 border-amber-500/20',
      Icon: Wrench,
    },
    idle: {
      label: 'Idle',
      classes: 'bg-slate-700/30 text-slate-300 border-slate-700/50',
      Icon: Clock,
    },
  }[vehicle.status];

  const StatusIcon = statusConfig.Icon;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="vehicle-details-title"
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
              <div className="p-3 rounded-xl bg-cyan-500/10 border border-cyan-500/20 text-cyan-400">
                <Truck className="w-6 h-6" />
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <span className={`px-2 py-0.5 text-[11px] font-bold rounded-full border inline-flex items-center gap-1 ${statusConfig.classes}`}>
                    <StatusIcon className="w-3 h-3" />
                    {statusConfig.label}
                  </span>
                  <span
                    className={`px-2 py-0.5 text-[10px] font-bold uppercase rounded-full border ${
                      vehicle.isActive
                        ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20'
                        : 'bg-slate-800 text-slate-400 border-slate-700'
                    }`}
                  >
                    {vehicle.isActive ? 'In Service' : 'Deactivated'}
                  </span>
                </div>
                <h3 id="vehicle-details-title" className="text-xl font-extrabold font-mono text-white mt-1">
                  {vehicle.plateNumber}
                </h3>
              </div>
            </div>

            <button
              onClick={onClose}
              className="p-2 rounded-xl text-slate-400 hover:text-white hover:bg-slate-800 transition-colors"
              aria-label="Close vehicle details"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          <div className="p-6 space-y-6">
            {/* Specifications */}
            <div className="space-y-3">
              <h4 className="text-xs font-bold uppercase tracking-wider text-slate-400">
                Vehicle Specifications
              </h4>
              <div className="p-4 rounded-xl bg-slate-950/50 border border-slate-800 space-y-3 text-sm">
                <div className="flex justify-between items-center">
                  <span className="text-slate-400">Vehicle Type</span>
                  <span className="font-semibold text-slate-100">{vehicle.type}</span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-slate-400 flex items-center gap-1.5">
                    <Weight className="w-3.5 h-3.5" /> Payload Capacity
                  </span>
                  <span className="font-mono font-bold text-slate-100">{vehicle.capacityKg} kg</span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-slate-400 flex items-center gap-1.5">
                    <User className="w-3.5 h-3.5" /> Assigned Driver
                  </span>
                  <span className="font-medium text-slate-200">
                    {vehicle.assignedDriverName || 'Unassigned'}
                  </span>
                </div>
              </div>
            </div>

            {/* Energy / Battery Telemetry */}
            <div className="space-y-3">
              <h4 className="text-xs font-bold uppercase tracking-wider text-slate-400">
                Charge / Fuel Telemetry
              </h4>
              <div className="p-4 rounded-xl bg-slate-950/50 border border-slate-800 space-y-2.5">
                <div className="flex items-center justify-between text-sm">
                  <span className="text-slate-400 flex items-center gap-1.5">
                    <Battery className={`w-4 h-4 ${vehicle.fuelOrBatteryPercent < 30 ? 'text-rose-400' : 'text-emerald-400'}`} />
                    Current Level
                  </span>
                  <span className={`font-mono font-extrabold ${vehicle.fuelOrBatteryPercent < 30 ? 'text-rose-400' : 'text-emerald-400'}`}>
                    {vehicle.fuelOrBatteryPercent}%
                  </span>
                </div>
                <div className="w-full bg-slate-800 h-2.5 rounded-full overflow-hidden">
                  <div
                    className={`h-full rounded-full transition-all ${
                      vehicle.fuelOrBatteryPercent < 30 ? 'bg-rose-500' : 'bg-emerald-400'
                    }`}
                    style={{ width: `${vehicle.fuelOrBatteryPercent}%` }}
                  />
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Footer Actions */}
        <div className="p-6 border-t border-slate-800 bg-slate-950/60 flex items-center gap-2.5">
          <button
            onClick={() => onEdit(vehicle)}
            className="flex-1 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-white font-bold text-xs transition-colors flex items-center justify-center gap-2"
          >
            <Edit3 className="w-3.5 h-3.5 text-cyan-400" />
            Edit Vehicle
          </button>

          <button
            onClick={() => onToggleActive(vehicle)}
            disabled={isTogglingActive}
            className={`py-2.5 px-4 rounded-xl font-bold text-xs transition-colors flex items-center justify-center gap-1.5 border disabled:opacity-60 ${
              vehicle.isActive
                ? 'bg-rose-500/10 hover:bg-rose-500/20 text-rose-400 border-rose-500/30'
                : 'bg-emerald-500/10 hover:bg-emerald-500/20 text-emerald-400 border-emerald-500/30'
            }`}
          >
            {isTogglingActive ? (
              <Loader2 className="w-3.5 h-3.5 animate-spin" />
            ) : (
              <Power className="w-3.5 h-3.5" />
            )}
            <span>{vehicle.isActive ? 'Deactivate' : 'Activate'}</span>
          </button>

          <button
            onClick={onClose}
            className="px-5 py-2.5 rounded-xl bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-bold text-xs transition-colors"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
};
