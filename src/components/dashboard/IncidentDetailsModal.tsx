import React, { useEffect, useId, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Clock,
  Lock,
  Package,
  Pencil,
  Loader2,
} from 'lucide-react';
import { Incident, IncidentSeverity } from '../../types/dashboard';
import { DrawerShell } from '../common/DrawerShell';

interface IncidentDetailsModalProps {
  incident: Incident | null;
  onClose: () => void;
  onEdit: (incident: Incident) => void;
  onResolve: (id: string, resolutionNotes?: string) => Promise<void>;
  isResolving: boolean;
  readOnly?: boolean;
}

const SEVERITY_BADGE: Record<
  IncidentSeverity,
  { label: string; classes: string }
> = {
  high: {
    label: 'High Severity',
    classes: 'bg-rose-500/10 text-rose-400 border-rose-500/20',
  },
  medium: {
    label: 'Medium Severity',
    classes: 'bg-amber-500/10 text-amber-400 border-amber-500/20',
  },
  low: {
    label: 'Low Severity',
    classes: 'bg-sky-500/10 text-sky-400 border-sky-500/20',
  },
};

export const IncidentDetailsModal: React.FC<IncidentDetailsModalProps> = ({
  incident,
  onClose,
  onEdit,
  onResolve,
  isResolving,
  readOnly = false,
}) => {
  const notesId = useId();
  const [resolutionNotes, setResolutionNotes] = useState('');

  useEffect(() => {
    setResolutionNotes(incident?.resolutionNotes ?? '');
  }, [incident]);

  const severityMeta = incident
    ? SEVERITY_BADGE[incident.severity]
    : SEVERITY_BADGE.medium;

  const handleResolve = async () => {
    if (!incident || incident.resolved || isResolving) return;
    await onResolve(incident.id, resolutionNotes.trim() || undefined);
  };

  return (
    <DrawerShell
      isOpen={Boolean(incident)}
      onClose={onClose}
      title={incident ? incident.type : 'Incident Details'}
      subtitle={incident ? `Reported ${incident.timestamp}` : undefined}
      headerLeft={
        <div className="w-9 h-9 rounded-lg bg-sky-500/10 border border-sky-500/30 flex items-center justify-center shrink-0">
          <AlertTriangle className="w-4 h-4 text-sky-400" />
        </div>
      }
      headerActions={
        incident ? (
          <div className="flex items-center gap-1.5">
            <span
              className={`inline-flex items-center rounded-md border px-2 py-0.5 text-[11px] font-semibold ${severityMeta.classes}`}
            >
              {severityMeta.label}
            </span>
            <span
              className={`inline-flex items-center rounded-md border px-2 py-0.5 text-[11px] font-semibold ${
                incident.resolved
                  ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20'
                  : 'bg-amber-500/10 text-amber-400 border-amber-500/20'
              }`}
            >
              {incident.resolved ? 'Resolved' : 'Open'}
            </span>
          </div>
        ) : undefined
      }
      disableClose={isResolving}
      footer={
        incident && (
          <div className="flex flex-wrap items-center justify-between gap-3 w-full">
            <button
              type="button"
              onClick={onClose}
              disabled={isResolving}
              className="px-4 py-2 rounded-lg text-xs font-semibold text-slate-300 bg-slate-800 hover:bg-slate-700 transition-colors disabled:opacity-50"
            >
              Close
            </button>

            {!readOnly && !incident.resolved && (
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => onEdit(incident)}
                  disabled={isResolving}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-semibold border border-slate-700 bg-slate-800 hover:bg-slate-700 text-slate-100 transition-colors disabled:opacity-50"
                >
                  <Pencil className="w-3.5 h-3.5" />
                  Edit
                </button>
                <button
                  type="button"
                  onClick={handleResolve}
                  disabled={isResolving}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs font-semibold bg-emerald-500 hover:bg-emerald-400 text-slate-950 transition-colors disabled:opacity-50"
                >
                  {isResolving ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    <CheckCircle2 className="w-3.5 h-3.5" />
                  )}
                  Mark Resolved
                </button>
              </div>
            )}
          </div>
        )
      }
    >
      {incident && (
        <div className="space-y-5">
          {incident.resolved && (
            <div className="rounded-xl border border-emerald-500/25 bg-emerald-500/10 p-3.5 flex items-start gap-2.5 text-xs text-emerald-300">
              <Lock className="w-4 h-4 shrink-0 mt-0.5 text-emerald-400" />
              <div>
                <div className="font-semibold">Resolved Record Locked</div>
                <div className="text-emerald-300/80 mt-0.5">
                  Resolved incidents are preserved as immutable operational records and cannot be edited or reopened.
                </div>
              </div>
            </div>
          )}

          <div className="rounded-xl border border-slate-800 bg-slate-950/60 p-4 space-y-3">
            <div className="text-[11px] uppercase tracking-wider font-semibold text-slate-500">
              Description
            </div>
            <p className="text-sm text-slate-200 leading-relaxed whitespace-pre-wrap">
              {incident.description}
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="rounded-xl border border-slate-800 bg-slate-950/60 p-3.5">
              <div className="text-[11px] uppercase tracking-wider font-semibold text-slate-500 flex items-center gap-1.5">
                <Package className="w-3.5 h-3.5" />
                Linked Delivery
              </div>
              <div className="mt-1.5 font-mono text-sm font-semibold text-slate-100">
                {incident.trackingCode ? incident.trackingCode : 'None'}
              </div>
            </div>

            <div className="rounded-xl border border-slate-800 bg-slate-950/60 p-3.5">
              <div className="text-[11px] uppercase tracking-wider font-semibold text-slate-500 flex items-center gap-1.5">
                <Clock className="w-3.5 h-3.5" />
                {incident.resolved ? 'Resolved At' : 'Reported At'}
              </div>
              <div className="mt-1.5 text-sm font-medium text-slate-200">
                {incident.resolved && incident.resolvedAt
                  ? new Date(incident.resolvedAt).toLocaleString()
                  : incident.timestamp}
              </div>
            </div>
          </div>

          {!readOnly && !incident.resolved ? (
            <div>
              <label
                htmlFor={notesId}
                className="block text-xs font-medium text-slate-300 mb-1.5"
              >
                Resolution Notes (Optional)
              </label>
              <textarea
                id={notesId}
                rows={3}
                value={resolutionNotes}
                onChange={(e) => setResolutionNotes(e.target.value)}
                disabled={isResolving}
                placeholder="Document corrective actions taken before resolving..."
                className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-slate-100 placeholder:text-slate-500 focus:border-sky-500 focus:outline-none focus:ring-1 focus:ring-sky-500 resize-none"
              />
            </div>
          ) : (
            incident.resolutionNotes && (
              <div className="rounded-xl border border-slate-800 bg-slate-950/60 p-4 space-y-2">
                <div className="text-[11px] uppercase tracking-wider font-semibold text-slate-500">
                  Resolution Notes
                </div>
                <p className="text-sm text-slate-300 leading-relaxed whitespace-pre-wrap">
                  {incident.resolutionNotes}
                </p>
              </div>
            )
          )}
        </div>
      )}
    </DrawerShell>
  );
};
