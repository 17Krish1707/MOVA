import React, { useState, useEffect } from 'react';
import { X, AlertTriangle, Loader2, AlertCircle } from 'lucide-react';
import type {
  Delivery,
  Incident,
  IncidentCategory,
  IncidentSeverity,
} from '../../types/dashboard';
import type { CreateIncidentInput, UpdateIncidentInput } from '../../api/incidentApi';

interface IncidentFormModalProps {
  isOpen: boolean;
  incident?: Incident | null;
  deliveries: Delivery[];
  onClose: () => void;
  onSubmit: (data: CreateIncidentInput | UpdateIncidentInput) => Promise<void>;
  isSubmitting: boolean;
  serverError: string | null;
}

const CATEGORIES: IncidentCategory[] = [
  'Traffic Delay',
  'Customer Unavailable',
  'Vehicle Malfunction',
  'Address Error',
];

const SEVERITIES: IncidentSeverity[] = ['low', 'medium', 'high'];

export const IncidentFormModal: React.FC<IncidentFormModalProps> = ({
  isOpen,
  incident = null,
  deliveries,
  onClose,
  onSubmit,
  isSubmitting,
  serverError,
}) => {
  const isEditMode = incident !== null;

  const [deliveryId, setDeliveryId] = useState<string>('');
  const [type, setType] = useState<IncidentCategory>('Traffic Delay');
  const [severity, setSeverity] = useState<IncidentSeverity>('medium');
  const [description, setDescription] = useState<string>('');
  const [validationError, setValidationError] = useState<string | null>(null);

  useEffect(() => {
    if (!isOpen) return;

    if (incident) {
      setDeliveryId(incident.deliveryId ?? '');
      setType(incident.type);
      setSeverity(incident.severity);
      setDescription(incident.description);
    } else {
      setDeliveryId('');
      setType('Traffic Delay');
      setSeverity('medium');
      setDescription('');
    }
    setValidationError(null);
  }, [isOpen, incident]);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setValidationError(null);

    if (description.trim().length < 3) {
      setValidationError('Description must be at least 3 characters.');
      return;
    }

    const payload: CreateIncidentInput = {
      deliveryId: deliveryId ? deliveryId : null,
      type,
      severity,
      description: description.trim(),
    };

    await onSubmit(payload);
  };

  const displayError = validationError || serverError;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="incident-form-title"
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-sm animate-in fade-in duration-200"
      onClick={onClose}
    >
      <div
        className="w-full max-w-lg bg-slate-900 border border-slate-800 rounded-2xl shadow-2xl overflow-hidden flex flex-col max-h-[90vh]"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="p-6 border-b border-slate-800 flex items-center justify-between bg-slate-950/50">
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-xl bg-rose-500/10 border border-rose-500/20 text-rose-400">
              <AlertTriangle className="w-5 h-5" />
            </div>
            <div>
              <h3 id="incident-form-title" className="text-lg font-extrabold text-white tracking-tight">
                {isEditMode ? 'Edit Incident Report' : 'Report Delivery Incident'}
              </h3>
              <p className="text-xs text-slate-400 mt-0.5">
                {isEditMode
                  ? 'Update incident details in MongoDB'
                  : 'Log an operational delay, vehicle issue, or customer exception'}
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

        <form onSubmit={handleSubmit} className="p-6 space-y-4 overflow-y-auto">
          {displayError && (
            <div className="p-3 rounded-xl bg-rose-500/10 border border-rose-500/30 flex items-start gap-2.5 text-xs text-rose-300">
              <AlertCircle className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" />
              <span>{displayError}</span>
            </div>
          )}

          <div>
            <label className="block text-xs font-bold text-slate-300 mb-1.5">
              Linked Delivery (Optional)
            </label>
            <select
              value={deliveryId}
              onChange={(e) => setDeliveryId(e.target.value)}
              disabled={isSubmitting}
              className="w-full px-3.5 py-2.5 bg-slate-950/80 border border-slate-800 rounded-xl text-sm text-slate-100 focus:outline-none focus:border-rose-500"
            >
              <option value="">General / No specific delivery</option>
              {deliveries.map((d) => (
                <option key={d.id} value={d.id}>
                  {d.trackingCode} — {d.customerName} ({d.status})
                </option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold text-slate-300 mb-1.5">
                Category *
              </label>
              <select
                value={type}
                onChange={(e) => setType(e.target.value as IncidentCategory)}
                disabled={isSubmitting}
                className="w-full px-3.5 py-2.5 bg-slate-950/80 border border-slate-800 rounded-xl text-sm text-slate-100 focus:outline-none focus:border-rose-500"
              >
                {CATEGORIES.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-300 mb-1.5">
                Severity *
              </label>
              <select
                value={severity}
                onChange={(e) => setSeverity(e.target.value as IncidentSeverity)}
                disabled={isSubmitting}
                className="w-full px-3.5 py-2.5 bg-slate-950/80 border border-slate-800 rounded-xl text-sm text-slate-100 focus:outline-none focus:border-rose-500 capitalize"
              >
                {SEVERITIES.map((sev) => (
                  <option key={sev} value={sev}>
                    {sev.charAt(0).toUpperCase() + sev.slice(1)}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-300 mb-1.5">
              Description *
            </label>
            <textarea
              rows={4}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Describe what happened, location, and impact..."
              disabled={isSubmitting}
              className="w-full px-3.5 py-2.5 bg-slate-950/80 border border-slate-800 rounded-xl text-sm text-slate-100 placeholder-slate-500 focus:outline-none focus:border-rose-500"
            />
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
              className="px-5 py-2.5 rounded-xl bg-rose-500 hover:bg-rose-400 text-white text-xs font-bold transition-colors flex items-center gap-2 disabled:opacity-60"
            >
              {isSubmitting && <Loader2 className="w-4 h-4 animate-spin" />}
              <span>{isEditMode ? 'Save Changes' : 'Report Incident'}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
