import React, { useState } from 'react';
import type { Delivery, DeliveryStatus, Incident } from '../../types/dashboard';
import { Badge } from '../common/Badge';
import { DrawerShell } from '../common/DrawerShell';
import {
  Package,
  User,
  MapPin,
  Clock,
  Truck,
  Edit3,
  Trash2,
  Activity,
  Loader2,
  Send,
  Unlink,
} from 'lucide-react';

interface DeliveryDetailsModalProps {
  delivery: Delivery | null;
  incidents?: Incident[];
  onClose: () => void;
  onEdit: (delivery: Delivery) => void;
  onDelete: (delivery: Delivery) => void;
  onStatusChange: (id: string, status: DeliveryStatus) => Promise<void>;
  onDispatch?: (delivery: Delivery) => void;
  onUnassign?: (id: string) => Promise<void>;
  readOnly?: boolean;
}

export const DeliveryDetailsModal: React.FC<DeliveryDetailsModalProps> = ({
  delivery,
  incidents = [],
  onClose,
  onEdit,
  onDelete,
  onStatusChange,
  onDispatch,
  onUnassign,
  readOnly = false,
}) => {
  const [isUpdatingStatus, setIsUpdatingStatus] = useState<boolean>(false);
  const [isUnassigning, setIsUnassigning] = useState<boolean>(false);
  const [statusError, setStatusError] = useState<string | null>(null);

  if (!delivery) return null;

  const isTerminal = delivery.status === 'delivered' || delivery.status === 'cancelled';
  const canAssign =
    (delivery.status === 'pending' || delivery.status === 'delayed') &&
    !delivery.driverId &&
    !delivery.vehicleId;
  const canUnassign = !isTerminal && Boolean(delivery.driverId || delivery.vehicleId);

  const handleStatusSelect = async (e: React.ChangeEvent<HTMLSelectElement>) => {
    const newStatus = e.target.value as DeliveryStatus;
    if (newStatus === delivery.status) return;

    try {
      setIsUpdatingStatus(true);
      setStatusError(null);
      await onStatusChange(delivery.id, newStatus);
    } catch (err: unknown) {
      console.error('Failed to update status:', err);
      const msg = err instanceof Error ? err.message : 'Failed to update delivery status.';
      setStatusError(msg);
    } finally {
      setIsUpdatingStatus(false);
    }
  };

  const handleUnassignClick = async () => {
    if (!onUnassign || !canUnassign) return;
    try {
      setIsUnassigning(true);
      setStatusError(null);
      await onUnassign(delivery.id);
    } catch (err: unknown) {
      console.error('Failed to unassign delivery:', err);
      const msg = err instanceof Error ? err.message : 'Failed to unassign delivery.';
      setStatusError(msg);
    } finally {
      setIsUnassigning(false);
    }
  };

  const formatDate = (dateStr: string) => {
    const d = new Date(dateStr);
    if (Number.isNaN(d.getTime())) return dateStr;
    return d.toLocaleString([], { dateStyle: 'short', timeStyle: 'short' });
  };

  return (
    <DrawerShell
      isOpen={delivery !== null}
      onClose={onClose}
      title={delivery.trackingCode}
      subtitle="Order Manifest"
      headerLeft={<Badge type="status" value={delivery.status} size="sm" />}
      headerActions={
        !readOnly ? (
          <>
            <button
              type="button"
              onClick={() => onEdit(delivery)}
              className="p-1.5 rounded-lg text-slate-400 hover:text-sky-400 hover:bg-slate-800 transition-colors"
              title="Edit delivery details"
              aria-label="Edit delivery"
            >
              <Edit3 className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => onDelete(delivery)}
              className="p-1.5 rounded-lg text-slate-400 hover:text-rose-400 hover:bg-slate-800 transition-colors"
              title="Delete delivery"
              aria-label="Delete delivery"
            >
              <Trash2 className="w-4 h-4" />
            </button>
          </>
        ) : undefined
      }
      footer={
        <>
          {!readOnly && (
            <>
              <button
                type="button"
                onClick={() => onEdit(delivery)}
                className="flex-1 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-100 font-semibold text-xs transition-colors flex items-center justify-center gap-1.5"
              >
                <Edit3 className="w-3.5 h-3.5 text-sky-400" />
                <span>Edit Order</span>
              </button>

              <button
                type="button"
                onClick={() => onDelete(delivery)}
                className="py-2 px-3 rounded-lg bg-rose-500/10 hover:bg-rose-500/20 text-rose-400 border border-rose-500/25 font-semibold text-xs transition-colors flex items-center justify-center gap-1.5"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>Delete</span>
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
      {/* Quick Status Control */}
      <div className="p-4 rounded-lg bg-slate-950/70 border border-slate-800 space-y-2">
        <div className="flex items-center justify-between">
          <label
            htmlFor="manifest-quick-status"
            className="text-[11px] uppercase tracking-wider font-semibold text-slate-400 flex items-center gap-1.5"
          >
            <Activity className="w-3.5 h-3.5 text-sky-400" />
            <span>{readOnly ? 'Delivery Status' : 'Quick Status Control'}</span>
          </label>
          {isUpdatingStatus && (
            <span className="text-[11px] text-sky-400 flex items-center gap-1 font-medium">
              <Loader2 className="w-3 h-3 animate-spin" />
              <span>Updating...</span>
            </span>
          )}
        </div>

        <select
          id="manifest-quick-status"
          value={delivery.status}
          onChange={handleStatusSelect}
          disabled={readOnly || isUpdatingStatus || isTerminal}
          className="w-full px-3 py-2 bg-slate-900 border border-slate-700 rounded-lg text-xs font-semibold text-slate-100 focus:outline-none focus:border-sky-500 disabled:opacity-60 transition-colors"
        >
          <option value="pending">Pending Dispatch</option>
          <option value="in_transit">In Transit</option>
          <option value="delayed">Delayed</option>
          <option value="delivered">Delivered</option>
          <option value="cancelled">Cancelled</option>
        </select>

        {isTerminal && (
          <p className="text-[11px] text-slate-400">
            Terminal status — historical record locked.
          </p>
        )}

        {statusError && (
          <p className="text-[11px] text-rose-400 font-medium">{statusError}</p>
        )}
      </div>

      {/* Priority & ETA */}
      <div className="grid grid-cols-2 gap-3 p-4 rounded-lg bg-slate-950/70 border border-slate-800">
        <div>
          <span className="text-[11px] uppercase tracking-wider font-semibold text-slate-400 block mb-1">
            Priority
          </span>
          <Badge type="priority" value={delivery.priority} size="sm" />
        </div>
        <div>
          <span className="text-[11px] uppercase tracking-wider font-semibold text-slate-400 block mb-1">
            {(delivery.incidentDelayMinutes ?? 0) > 0 && !isTerminal
              ? 'Adjusted ETA (Dispatcher Estimate)'
              : 'Estimated Arrival'}
          </span>
          <div className="flex items-center gap-1.5 text-xs font-mono font-semibold text-slate-200 tabular-nums">
            <Clock className="w-3.5 h-3.5 text-sky-400" />
            <span>{formatDate(delivery.eta)}</span>
          </div>
          {(delivery.incidentDelayMinutes ?? 0) > 0 && !isTerminal && (
            <div className="mt-1.5 space-y-1 text-[11px]">
              {delivery.originalEta && (
                <div className="text-slate-400 font-mono">
                  Baseline: {formatDate(delivery.originalEta)}
                </div>
              )}
              <div className="inline-flex items-center rounded bg-amber-500/15 border border-amber-500/25 px-1.5 py-0.5 font-mono font-semibold text-amber-300">
                +{delivery.incidentDelayMinutes} min incident delay
              </div>
              {incidents
                .filter(
                  (inc) =>
                    !inc.resolved &&
                    (delivery.activeIncidentIds ?? []).includes(inc.id)
                )
                .map((inc) => (
                  <div key={inc.id} className="text-amber-200/80 truncate">
                    • {inc.type} (+{inc.estimatedDelayMinutes ?? 0}m)
                  </div>
                ))}
            </div>
          )}
        </div>
      </div>

      {/* Customer & Destination */}
      <div className="space-y-2.5">
        <h4 className="text-xs font-semibold uppercase tracking-wider text-slate-400 flex items-center gap-1.5">
          <User className="w-3.5 h-3.5 text-sky-400" />
          <span>Customer Contact</span>
        </h4>
        <div className="p-4 rounded-lg bg-slate-950/50 border border-slate-800 space-y-2.5 text-xs">
          <div className="flex justify-between gap-2">
            <span className="text-slate-400">Customer Name</span>
            <span className="font-semibold text-slate-100">{delivery.customerName}</span>
          </div>
          <div className="flex justify-between gap-2">
            <span className="text-slate-400">Phone Number</span>
            <a href={`tel:${delivery.customerPhone}`} className="font-mono text-sky-400 hover:underline">
              {delivery.customerPhone}
            </a>
          </div>
          <div className="pt-2 border-t border-slate-800">
            <span className="text-slate-400 block mb-1">Destination</span>
            <div className="flex items-start gap-1.5 text-slate-200">
              <MapPin className="w-3.5 h-3.5 text-slate-400 shrink-0 mt-0.5" />
              <span>
                {delivery.destinationAddress}, {delivery.destinationCity}
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Assigned Logistics Unit */}
      <div className="space-y-2.5">
        <h4 className="text-xs font-semibold uppercase tracking-wider text-slate-400 flex items-center gap-1.5">
          <Truck className="w-3.5 h-3.5 text-emerald-400" />
          <span>Assigned Logistics Unit</span>
        </h4>
        <div className="p-4 rounded-lg bg-slate-950/50 border border-slate-800 text-xs">
          {delivery.driverName || delivery.vehiclePlate ? (
            <div className="flex items-center justify-between gap-3">
              <div className="space-y-1">
                <p className="font-semibold text-slate-100 text-sm">
                  {delivery.driverName || 'No Driver'}
                </p>
                {delivery.vehiclePlate && (
                  <p className="font-mono text-sky-400">Vehicle: {delivery.vehiclePlate}</p>
                )}
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <span className="px-2 py-0.5 rounded-md bg-emerald-500/10 text-emerald-400 font-semibold border border-emerald-500/20">
                  {isTerminal ? 'Historical' : 'Dispatched'}
                </span>
                {!readOnly && canUnassign && onUnassign && (
                  <button
                    type="button"
                    onClick={handleUnassignClick}
                    disabled={isUnassigning}
                    className="px-2.5 py-1 rounded-md bg-rose-500/10 hover:bg-rose-500/20 text-rose-400 border border-rose-500/25 font-semibold flex items-center gap-1 transition-colors disabled:opacity-50"
                  >
                    {isUnassigning ? (
                      <Loader2 className="w-3 h-3 animate-spin" />
                    ) : (
                      <Unlink className="w-3 h-3" />
                    )}
                    <span>Unassign</span>
                  </button>
                )}
              </div>
            </div>
          ) : (
            <div className="flex items-center justify-between gap-2">
              <span className="text-amber-400 font-medium">
                No driver or vehicle assigned
              </span>
              {!readOnly && canAssign && onDispatch ? (
                <button
                  type="button"
                  onClick={() => onDispatch(delivery)}
                  className="px-3 py-1.5 rounded-lg bg-sky-500 hover:bg-sky-400 text-slate-950 font-bold transition-colors flex items-center gap-1.5"
                >
                  <Send className="w-3 h-3" />
                  <span>Assign Dispatch</span>
                </button>
              ) : !readOnly ? (
                <button
                  type="button"
                  onClick={() => onEdit(delivery)}
                  className="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 font-semibold transition-colors"
                >
                  Edit Order
                </button>
              ) : null}
            </div>
          )}
        </div>
      </div>

      {/* Parcel Manifest */}
      <div className="space-y-2.5">
        <h4 className="text-xs font-semibold uppercase tracking-wider text-slate-400 flex items-center gap-1.5">
          <Package className="w-3.5 h-3.5 text-sky-400" />
          <span>Parcel Manifest</span>
        </h4>
        <div className="p-4 rounded-lg bg-slate-950/50 border border-slate-800 space-y-2 text-xs">
          <div className="flex justify-between text-slate-300">
            <span className="text-slate-400">Packages</span>
            <span className="font-mono font-semibold text-slate-100 tabular-nums">
              {delivery.packagesCount} items
            </span>
          </div>
          <div className="flex justify-between text-slate-300">
            <span className="text-slate-400">Gross Weight</span>
            <span className="font-mono font-semibold text-slate-100 tabular-nums">
              {delivery.weightKg} kg
            </span>
          </div>
          <div className="flex justify-between text-slate-300">
            <span className="text-slate-400">Created</span>
            <span className="font-mono text-slate-400 tabular-nums">
              {formatDate(delivery.createdAt)}
            </span>
          </div>
          {delivery.notes && (
            <div className="pt-2 border-t border-slate-800">
              <span className="text-slate-400 block mb-1">Dispatcher Notes</span>
              <p className="p-2.5 rounded-md bg-slate-900 text-slate-300 border border-slate-800">
                {delivery.notes}
              </p>
            </div>
          )}
        </div>
      </div>
    </DrawerShell>
  );
};
