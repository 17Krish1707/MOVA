import React from 'react';
import {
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
import { DrawerShell } from '../common/DrawerShell';

interface VehicleDetailsModalProps {
  vehicle: Vehicle | null;
  onClose: () => void;
  onEdit: (vehicle: Vehicle) => void;
  onToggleActive: (vehicle: Vehicle) => Promise<void>;
  isTogglingActive: boolean;
  readOnly?: boolean;
}

export const VehicleDetailsModal: React.FC<VehicleDetailsModalProps> = ({
  vehicle,
  onClose,
  onEdit,
  onToggleActive,
  isTogglingActive,
  readOnly = false,
}) => {
  if (!vehicle) return null;

  const statusConfig = {
    active: {
      label: 'In Use',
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
      classes: 'bg-sky-500/10 text-sky-400 border-sky-500/20',
      Icon: Clock,
    },
  }[vehicle.status];

  const StatusIcon = statusConfig.Icon;

  return (
    <DrawerShell
      isOpen={vehicle !== null}
      onClose={onClose}
      title={vehicle.plateNumber}
      subtitle={`${vehicle.type} • ${vehicle.isActive ? 'In Service' : 'Deactivated'}`}
      headerLeft={
        <div className="p-2 rounded-lg bg-sky-500/10 border border-sky-500/20 text-sky-400 shrink-0">
          <Truck className="w-5 h-5" />
        </div>
      }
      headerActions={
        <span
          className={`px-2 py-0.5 text-[11px] font-semibold rounded-md border inline-flex items-center gap-1 ${statusConfig.classes}`}
        >
          <StatusIcon className="w-3 h-3" />
          {statusConfig.label}
        </span>
      }
      footer={
        <>
          {!readOnly && (
            <>
              <button
                type="button"
                onClick={() => onEdit(vehicle)}
                className="flex-1 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-100 font-semibold text-xs transition-colors flex items-center justify-center gap-1.5"
              >
                <Edit3 className="w-3.5 h-3.5 text-sky-400" />
                <span>Edit Vehicle</span>
              </button>

              <button
                type="button"
                onClick={() => onToggleActive(vehicle)}
                disabled={isTogglingActive}
                className={`py-2 px-3.5 rounded-lg font-semibold text-xs transition-colors flex items-center justify-center gap-1.5 border disabled:opacity-60 ${
                  vehicle.isActive
                    ? 'bg-rose-500/10 hover:bg-rose-500/20 text-rose-400 border-rose-500/25'
                    : 'bg-emerald-500/10 hover:bg-emerald-500/20 text-emerald-400 border-emerald-500/25'
                }`}
              >
                {isTogglingActive ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                ) : (
                  <Power className="w-3.5 h-3.5" />
                )}
                <span>{vehicle.isActive ? 'Deactivate' : 'Activate'}</span>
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
      {/* Specifications */}
      <div className="space-y-2.5">
        <h4 className="text-xs font-semibold uppercase tracking-wider text-slate-400">
          Vehicle Specifications
        </h4>
        <div className="p-4 rounded-lg bg-slate-950/50 border border-slate-800 space-y-2.5 text-xs">
          <div className="flex justify-between items-center">
            <span className="text-slate-400">Vehicle Type</span>
            <span className="font-semibold text-slate-100">{vehicle.type}</span>
          </div>
          <div className="flex justify-between items-center">
            <span className="text-slate-400 flex items-center gap-1.5">
              <Weight className="w-3.5 h-3.5" /> Payload Capacity
            </span>
            <span className="font-mono font-semibold text-slate-100 tabular-nums">
              {vehicle.capacityKg} kg
            </span>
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
      <div className="space-y-2.5">
        <h4 className="text-xs font-semibold uppercase tracking-wider text-slate-400">
          Charge / Fuel Telemetry
        </h4>
        <div className="p-4 rounded-lg bg-slate-950/50 border border-slate-800 space-y-2.5">
          <div className="flex items-center justify-between text-xs">
            <span className="text-slate-400 flex items-center gap-1.5">
              <Battery
                className={`w-4 h-4 ${
                  vehicle.fuelOrBatteryPercent < 30 ? 'text-rose-400' : 'text-emerald-400'
                }`}
              />
              Current Level
            </span>
            <span
              className={`font-mono font-bold tabular-nums ${
                vehicle.fuelOrBatteryPercent < 30 ? 'text-rose-400' : 'text-emerald-400'
              }`}
            >
              {vehicle.fuelOrBatteryPercent}%
            </span>
          </div>
          <div className="w-full bg-slate-800 h-2 rounded-full overflow-hidden">
            <div
              className={`h-full rounded-full transition-all ${
                vehicle.fuelOrBatteryPercent < 30 ? 'bg-rose-500' : 'bg-emerald-400'
              }`}
              style={{ width: `${vehicle.fuelOrBatteryPercent}%` }}
            />
          </div>
        </div>
      </div>
    </DrawerShell>
  );
};
