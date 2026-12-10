import React, { useState } from 'react';
import {
  X,
  AlertTriangle,
  Clock,
  Package,
  CheckCircle2,
  Edit3,
  Loader2,
} from 'lucide-react';
import type { Incident } from '../../types/dashboard';

interface IncidentDetailsModalProps {
  incident: Incident | null;
  onClose: () => void;
  onEdit: (incident: Incident) => void;
  onResolve: (id: string, resolutionNotes?: string) => Promise<void>;
  isResolving: boolean;
}

export const IncidentDetailsModal: React.FC<IncidentDetailsModalProps> = ({
  incident,
  onClose,
  onEdit,
  onResolve,
  isResolving,
}) => {
  const [resolutionNotes, setResolutionNotes] = useState<string>('');

  if (!incident) return null;

  const severityBadge = {
    high: 'bg-rose-500/20 text-rose-300 border-rose-500/30',
    medium: 'bg-amber-500/20 text-amber-300 border-amber-500/30',
    low: 'bg-slate-700/40 text-slate-300 border-slate-700',
  }[incident.severity];

  const handleResolveSubmit = async () => {
    await onResolve(incident.id, resolutionNotes.trim() || undefined);
    setResolutionNotes('');
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="incident-details-title"
      className="fixed inset-0 z-50 flex justify-end bg-slate-950/80 backdrop-blur-sm animate-in fade-in duration-200"
      onClick={onClose}
    >
      <div
        className="w-full max-w-lg bg-slate-900 border-l border-slate-800 h-full flex flex-col justify-between shadow-2xl overflow-y-auto animate-in slide-in-from-right duration-300"
        onClick={(e) => e.stopPropagation()}
      >
        <div>
          <div className="p-6 border-b border-slate-800 flex items-center justify-between bg-slate-950/40">
            <div className="flex items-center gap-3">
              <div className="p-2.5 rounded-xl bg-rose-500/10 border border-rose-500/20 text-rose-400">
                <AlertTriangle className="w-5 h-5" />
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <span className={`px-2 py-0.5 text-[10px] font-bold uppercase rounded border ${severityBadge}`}>
                    {incident.severity} Severity
                  </span>
                  <span
                    className={`px-2 py-0.5 text-[10px] font-bold uppercase rounded border ${
                      incident.resolved
                        ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20'
                        : 'bg-rose-500/10 text-rose-400 border-rose-500/20'
                    }`}
                  >
                    {incident.resolved ? 'Resolved' : 'Open'}
                  </span>
                </div>
                <h3 id="incident-details-title" className="text-lg font-extrabold text-white mt-1">
                  {incident.type}
                </h3>
              </div>
            </div>

            <button
              onClick={onClose}
              className="p-2 rounded-xl text-slate-400 hover:text-white hover:bg-slate-800 transition-colors"
              aria-label="Close incident details"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          <div className="p-6 space-y-6">
            <div className="p-4 rounded-xl bg-slate-950/50 border border-slate-800 space-y-3 text-sm">
              <div className="flex justify-between items-center">
                <span className="text-slate-400 flex items-center gap-1.5">
                  <Package className="w-3.5 h-3.5" /> Linked Delivery
                </span>
                <span className="font-mono font-bold text-cyan-400">
                  {incident.trackingCode || 'General (Unlinked)'}
                </span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-slate-400 flex items-center gap-1.5">
                  <Clock className="w-3.5 h-3.5" /> Reported
                </span>
                <span className="text-slate-200 font-medium">{incident.timestamp}</span>
              </div>
            </div>

            <div className="space-y-2">
              <h4 className="text-xs font-bold uppercase tracking-wider text-slate-400">
                Incident Description
              </h4>
              <p className="p-4 rounded-xl bg-slate-950/50 border border-slate-800 text-sm text-slate-200 leading-relaxed">
                {incident.description}
              </p>
            </div>

            {incident.resolved ? (
              <div className="p-4 rounded-xl bg-emerald-500/5 border border-emerald-500/20 space-y-1.5">
                <div className="flex items-center gap-2 text-emerald-400 text-xs font-bold uppercase">
                  <CheckCircle2 className="w-4 h-4" />
                  <span>Resolved Incident</span>
                </div>
                {incident.resolutionNotes && (
                  <p className="text-xs text-slate-300 mt-1">{incident.resolutionNotes}</p>
                )}
              </div>
            ) : (
              <div className="space-y-2">
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-400">
                  Resolution Notes (Optional)
                </label>
                <textarea
                  rows={3}
                  value={resolutionNotes}
                  onChange={(e) => setResolutionNotes(e.target.value)}
                  placeholder="Add resolution summary before marking resolved..."
                  disabled={isResolving}
                  className="w-full px-3.5 py-2.5 bg-slate-950/80 border border-slate-800 rounded-xl text-xs text-slate-100 placeholder-slate-500 focus:outline-none focus:border-emerald-500"
                />
              </div>
            )}
          </div>
        </div>

        <div className="p-6 border-t border-slate-800 bg-slate-950/60 flex items-center gap-2.5">
          {!incident.resolved && (
            <>
              <button
                onClick={() => onEdit(incident)}
                className="py-2.5 px-4 rounded-xl bg-slate-800 hover:bg-slate-700 text-white font-bold text-xs transition-colors flex items-center gap-1.5"
              >
                <Edit3 className="w-3.5 h-3.5 text-cyan-400" />
                <span>Edit</span>
              </button>

              <button
                onClick={handleResolveSubmit}
                disabled={isResolving}
                className="flex-1 py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold text-xs transition-colors flex items-center justify-center gap-1.5 disabled:opacity-60"
              >
                {isResolving ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                ) : (
                  <CheckCircle2 className="w-3.5 h-3.5" />
                )}
                <span>Mark Resolved</span>
              </button>
            </>
          )}

          <button
            onClick={onClose}
            className="px-5 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 font-bold text-xs transition-colors ml-auto"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
};
