import React, { useEffect, useId, useState } from 'react';
import { AlertTriangle, Loader2 } from 'lucide-react';
import {
  Delivery,
  Incident,
  IncidentCategory,
  IncidentSeverity,
  Route,
} from '../../types/dashboard';
import {
  CreateIncidentInput,
  UpdateIncidentInput,
} from '../../api/incidentApi';
import { ModalShell } from '../common/ModalShell';

interface IncidentFormModalProps {
  isOpen: boolean;
  incident?: Incident | null;
  deliveries: Delivery[];
  routes?: Route[];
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

const SEVERITIES: { value: IncidentSeverity; label: string }[] = [
  { value: 'low', label: 'Low — Minor operational note' },
  { value: 'medium', label: 'Medium — Requires attention' },
  { value: 'high', label: 'High — Urgent delivery impact' },
];

export const IncidentFormModal: React.FC<IncidentFormModalProps> = ({
  isOpen,
  incident,
  deliveries,
  routes = [],
  onClose,
  onSubmit,
  isSubmitting,
  serverError,
}) => {
  const formId = useId();
  const scopeSelectId = useId();
  const deliverySelectId = useId();
  const routeSelectId = useId();
  const delayInputId = useId();
  const categorySelectId = useId();
  const severitySelectId = useId();
  const descriptionId = useId();

  const isEdit = Boolean(incident);

  const [scope, setScope] = useState<'none' | 'delivery' | 'route'>('none');
  const [deliveryId, setDeliveryId] = useState<string>('');
  const [routeId, setRouteId] = useState<string>('');
  const [estimatedDelayMinutes, setEstimatedDelayMinutes] = useState<string>('0');
  const [type, setType] = useState<IncidentCategory>('Traffic Delay');
  const [severity, setSeverity] = useState<IncidentSeverity>('medium');
  const [description, setDescription] = useState('');
  const [validationError, setValidationError] = useState<string | null>(null);

  useEffect(() => {
    if (isOpen) {
      if (incident?.routeId) {
        setScope('route');
        setRouteId(incident.routeId);
        setDeliveryId('');
      } else if (incident?.deliveryId) {
        setScope('delivery');
        setDeliveryId(incident.deliveryId);
        setRouteId('');
      } else {
        setScope('none');
        setDeliveryId('');
        setRouteId('');
      }
      setEstimatedDelayMinutes(String(incident?.estimatedDelayMinutes ?? 0));
      setType(incident?.type ?? 'Traffic Delay');
      setSeverity(incident?.severity ?? 'medium');
      setDescription(incident?.description ?? '');
      setValidationError(null);
    }
  }, [isOpen, incident]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setValidationError(null);

    const trimmedDescription = description.trim();
    if (trimmedDescription.length < 3) {
      setValidationError('Description must be at least 3 characters long.');
      return;
    }

    const parsedDelay = Number(estimatedDelayMinutes);
    if (!Number.isInteger(parsedDelay) || parsedDelay < 0 || parsedDelay > 1440) {
      setValidationError('Estimated delay must be a whole number between 0 and 1440 minutes.');
      return;
    }

    if (scope === 'delivery' && !deliveryId) {
      setValidationError('Please select a delivery or switch scope to General.');
      return;
    }
    if (scope === 'route' && !routeId) {
      setValidationError('Please select a route or switch scope to General.');
      return;
    }

    await onSubmit({
      deliveryId: scope === 'delivery' ? deliveryId : null,
      routeId: scope === 'route' ? routeId : null,
      estimatedDelayMinutes: parsedDelay,
      type,
      severity,
      description: trimmedDescription,
    });
  };

  const combinedError = validationError || serverError;

  return (
    <ModalShell
      isOpen={isOpen}
      onClose={onClose}
      title={isEdit ? 'Edit Incident' : 'Report Operational Incident'}
      subtitle={
        isEdit
          ? 'Update incident details while the case remains open'
          : 'Log a delivery exception, delay, or fleet issue'
      }
      icon={<AlertTriangle className="w-4 h-4 text-sky-400" />}
      maxWidthClass="max-w-lg"
      disableClose={isSubmitting}
      error={combinedError}
      footer={
        <>
          <button
            type="button"
            onClick={onClose}
            disabled={isSubmitting}
            className="px-4 py-2 rounded-lg text-xs font-semibold text-slate-300 bg-slate-800 hover:bg-slate-700 transition-colors disabled:opacity-50"
          >
            Cancel
          </button>
          <button
            type="submit"
            form={formId}
            disabled={isSubmitting}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-semibold bg-sky-500 hover:bg-sky-400 text-slate-950 transition-colors disabled:opacity-50"
          >
            {isSubmitting ? (
              <>
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
                Saving...
              </>
            ) : isEdit ? (
              'Save Changes'
            ) : (
              'Submit Incident'
            )}
          </button>
        </>
      }
    >
      <form id={formId} onSubmit={handleSubmit} className="space-y-4">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label
              htmlFor={scopeSelectId}
              className="block text-xs font-medium text-slate-300 mb-1.5"
            >
              Affected Scope
            </label>
            <select
              id={scopeSelectId}
              value={scope}
              onChange={(e) => {
                const next = e.target.value as 'none' | 'delivery' | 'route';
                setScope(next);
                if (next !== 'delivery') setDeliveryId('');
                if (next !== 'route') setRouteId('');
                setValidationError(null);
              }}
              disabled={isSubmitting}
              className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-slate-100 focus:border-sky-500 focus:outline-none focus:ring-1 focus:ring-sky-500"
            >
              <option value="none">General (no linked delivery/route)</option>
              <option value="delivery">Specific Delivery</option>
              <option value="route">Active Route (all pending stops)</option>
            </select>
          </div>

          <div>
            <label
              htmlFor={delayInputId}
              className="block text-xs font-medium text-slate-300 mb-1.5"
            >
              Dispatcher Delay Estimate (min)
            </label>
            <input
              id={delayInputId}
              type="number"
              min={0}
              max={1440}
              step={1}
              value={estimatedDelayMinutes}
              onChange={(e) => {
                setEstimatedDelayMinutes(e.target.value);
                setValidationError(null);
              }}
              disabled={isSubmitting}
              className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm font-mono text-slate-100 focus:border-sky-500 focus:outline-none focus:ring-1 focus:ring-sky-500"
            />
          </div>
        </div>

        {scope === 'delivery' && (
          <div>
            <label
              htmlFor={deliverySelectId}
              className="block text-xs font-medium text-slate-300 mb-1.5"
            >
              Select Delivery
            </label>
            <select
              id={deliverySelectId}
              value={deliveryId}
              onChange={(e) => setDeliveryId(e.target.value)}
              disabled={isSubmitting}
              className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-slate-100 focus:border-sky-500 focus:outline-none focus:ring-1 focus:ring-sky-500"
            >
              <option value="">Choose a delivery...</option>
              {deliveries.map((d) => (
                <option key={d.id} value={d.id}>
                  {d.trackingCode} — {d.customerName} ({d.status})
                </option>
              ))}
            </select>
          </div>
        )}

        {scope === 'route' && (
          <div>
            <label
              htmlFor={routeSelectId}
              className="block text-xs font-medium text-slate-300 mb-1.5"
            >
              Select Route
            </label>
            <select
              id={routeSelectId}
              value={routeId}
              onChange={(e) => setRouteId(e.target.value)}
              disabled={isSubmitting}
              className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-slate-100 focus:border-sky-500 focus:outline-none focus:ring-1 focus:ring-sky-500"
            >
              <option value="">Choose a route...</option>
              {routes
                .filter((r) => r.status === 'planned' || r.status === 'in_progress')
                .map((r) => (
                  <option key={r.id} value={r.id}>
                    {r.routeCode} — {r.driverName} ({r.status}, {r.totalStops} stops)
                  </option>
                ))}
            </select>
          </div>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label
              htmlFor={categorySelectId}
              className="block text-xs font-medium text-slate-300 mb-1.5"
            >
              Category
            </label>
            <select
              id={categorySelectId}
              value={type}
              onChange={(e) => setType(e.target.value as IncidentCategory)}
              disabled={isSubmitting}
              className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-slate-100 focus:border-sky-500 focus:outline-none focus:ring-1 focus:ring-sky-500"
            >
              {CATEGORIES.map((category) => (
                <option key={category} value={category}>
                  {category}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label
              htmlFor={severitySelectId}
              className="block text-xs font-medium text-slate-300 mb-1.5"
            >
              Severity
            </label>
            <select
              id={severitySelectId}
              value={severity}
              onChange={(e) => setSeverity(e.target.value as IncidentSeverity)}
              disabled={isSubmitting}
              className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-slate-100 focus:border-sky-500 focus:outline-none focus:ring-1 focus:ring-sky-500"
            >
              {SEVERITIES.map((item) => (
                <option key={item.value} value={item.value}>
                  {item.label}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div>
          <label
            htmlFor={descriptionId}
            className="block text-xs font-medium text-slate-300 mb-1.5"
          >
            Incident Description
          </label>
          <textarea
            id={descriptionId}
            rows={4}
            value={description}
            onChange={(e) => {
              setDescription(e.target.value);
              setValidationError(null);
            }}
            placeholder="Describe what happened, operational impact, and immediate context..."
            disabled={isSubmitting}
            className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-slate-100 placeholder:text-slate-500 focus:border-sky-500 focus:outline-none focus:ring-1 focus:ring-sky-500 resize-none"
          />
        </div>
      </form>
    </ModalShell>
  );
};
