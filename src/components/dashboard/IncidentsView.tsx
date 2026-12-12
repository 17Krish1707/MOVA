import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  Plus,
  CheckCircle2,
  Clock,
  Pencil,
  Package,
  Loader2,
  ShieldAlert,
} from 'lucide-react';
import {
  Incident,
  IncidentCategory,
  IncidentSeverity,
  IncidentStatus,
} from '../../types/dashboard';
import { Panel } from '../common/Panel';
import { FilterToolbar, FilterTabOption } from '../common/FilterToolbar';
import { LoadingState, ErrorState, EmptyState } from '../common/StateFeedback';

interface IncidentsViewProps {
  incidents: Incident[];
  isLoading?: boolean;
  error?: string | null;
  onRetry?: () => void;
  onCreateIncident?: () => void;
  onEditIncident?: (incident: Incident) => void;
  onSelectIncident?: (incident: Incident) => void;
  onResolveIncident?: (id: string) => void;
  resolvingIncidentId?: string | null;
}

type StatusFilter = 'all' | IncidentStatus;
type SeverityFilter = 'all' | IncidentSeverity;
type CategoryFilter = 'all' | IncidentCategory;

const SEVERITY_BADGE: Record<
  IncidentSeverity,
  { label: string; classes: string }
> = {
  high: {
    label: 'High',
    classes: 'bg-rose-500/10 text-rose-400 border-rose-500/20',
  },
  medium: {
    label: 'Medium',
    classes: 'bg-amber-500/10 text-amber-400 border-amber-500/20',
  },
  low: {
    label: 'Low',
    classes: 'bg-sky-500/10 text-sky-400 border-sky-500/20',
  },
};

const CATEGORIES: IncidentCategory[] = [
  'Traffic Delay',
  'Customer Unavailable',
  'Vehicle Malfunction',
  'Address Error',
];

export const IncidentsView: React.FC<IncidentsViewProps> = ({
  incidents,
  isLoading = false,
  error = null,
  onRetry,
  onCreateIncident,
  onEditIncident,
  onSelectIncident,
  onResolveIncident,
  resolvingIncidentId = null,
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('all');
  const [severityFilter, setSeverityFilter] = useState<SeverityFilter>('all');
  const [categoryFilter, setCategoryFilter] = useState<CategoryFilter>('all');

  const counts = useMemo(
    () => ({
      all: incidents.length,
      open: incidents.filter((i) => !i.resolved).length,
      resolved: incidents.filter((i) => i.resolved).length,
    }),
    [incidents]
  );

  const filterTabs: FilterTabOption[] = useMemo(
    () => [
      { id: 'all', label: 'All', count: counts.all },
      { id: 'open', label: 'Open', count: counts.open },
      { id: 'resolved', label: 'Resolved', count: counts.resolved },
    ],
    [counts]
  );

  const filteredIncidents = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    return incidents.filter((incident) => {
      if (statusFilter === 'open' && incident.resolved) return false;
      if (statusFilter === 'resolved' && !incident.resolved) return false;
      if (severityFilter !== 'all' && incident.severity !== severityFilter) {
        return false;
      }
      if (categoryFilter !== 'all' && incident.type !== categoryFilter) {
        return false;
      }
      if (!query) return true;
      return (
        incident.description.toLowerCase().includes(query) ||
        incident.type.toLowerCase().includes(query) ||
        (incident.trackingCode?.toLowerCase().includes(query) ?? false) ||
        (incident.resolutionNotes?.toLowerCase().includes(query) ?? false)
      );
    });
  }, [incidents, searchQuery, statusFilter, severityFilter, categoryFilter]);

  return (
    <div className="space-y-4">
      <Panel
        title="Operational Incidents"
        subtitle="Track delivery exceptions, vehicle issues, and resolution history"
        icon={<ShieldAlert className="w-4 h-4 text-sky-400" />}
        headerRight={
          onCreateIncident && (
            <button
              type="button"
              onClick={onCreateIncident}
              className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg text-xs font-semibold bg-sky-500 hover:bg-sky-400 text-slate-950 transition-colors"
            >
              <Plus className="w-3.5 h-3.5" />
              Report Incident
            </button>
          )
        }
      >
        <FilterToolbar
          searchValue={searchQuery}
          onSearchChange={setSearchQuery}
          searchPlaceholder="Search description, category, tracking code..."
          tabs={filterTabs}
          activeTab={statusFilter}
          onTabChange={(id) => setStatusFilter(id as StatusFilter)}
          rightControls={
            <div className="flex flex-wrap items-center gap-2">
              <select
                aria-label="Filter by severity"
                value={severityFilter}
                onChange={(e) =>
                  setSeverityFilter(e.target.value as SeverityFilter)
                }
                className="rounded-lg border border-slate-700 bg-slate-950 px-2.5 py-1.5 text-xs text-slate-200 focus:border-sky-500 focus:outline-none"
              >
                <option value="all">All Severities</option>
                <option value="high">High Severity</option>
                <option value="medium">Medium Severity</option>
                <option value="low">Low Severity</option>
              </select>

              <select
                aria-label="Filter by category"
                value={categoryFilter}
                onChange={(e) =>
                  setCategoryFilter(e.target.value as CategoryFilter)
                }
                className="rounded-lg border border-slate-700 bg-slate-950 px-2.5 py-1.5 text-xs text-slate-200 focus:border-sky-500 focus:outline-none"
              >
                <option value="all">All Categories</option>
                {CATEGORIES.map((category) => (
                  <option key={category} value={category}>
                    {category}
                  </option>
                ))}
              </select>
            </div>
          }
        />

        <div className="mt-4">
          {isLoading ? (
            <LoadingState message="Loading incidents..." />
          ) : error ? (
            <ErrorState message={error} onRetry={onRetry} />
          ) : filteredIncidents.length === 0 ? (
            <EmptyState
              icon={<AlertTriangle className="w-5 h-5" />}
              title={
                incidents.length === 0
                  ? 'No incidents reported'
                  : 'No incidents match your filters'
              }
              message={
                incidents.length === 0
                  ? 'Operational exceptions and delivery issues will appear here once reported.'
                  : 'Try adjusting your search query, status tab, severity, or category filter.'
              }
              action={
                incidents.length === 0 && onCreateIncident ? (
                  <button
                    type="button"
                    onClick={onCreateIncident}
                    className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg text-xs font-semibold bg-sky-500 hover:bg-sky-400 text-slate-950 transition-colors"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    Report First Incident
                  </button>
                ) : undefined
              }
            />
          ) : (
            <div className="space-y-3">
              {filteredIncidents.map((incident) => {
                const severityMeta = SEVERITY_BADGE[incident.severity];
                const isResolvingThis = resolvingIncidentId === incident.id;

                return (
                  <div
                    key={incident.id}
                    onClick={() => onSelectIncident?.(incident)}
                    role="button"
                    tabIndex={0}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        onSelectIncident?.(incident);
                      }
                    }}
                    className={`rounded-xl border p-4 transition-colors cursor-pointer focus:outline-none focus:ring-2 focus:ring-sky-500/40 ${
                      incident.resolved
                        ? 'border-slate-800/80 bg-slate-950/40 hover:border-slate-700'
                        : incident.severity === 'high'
                        ? 'border-rose-500/30 bg-slate-950/70 hover:border-rose-500/50'
                        : 'border-slate-800 bg-slate-950/60 hover:border-slate-700'
                    }`}
                  >
                    <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                      <div className="space-y-2 min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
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
                          <span className="text-xs font-semibold text-slate-200">
                            {incident.type}
                          </span>
                          {incident.trackingCode && (
                            <span className="inline-flex items-center gap-1 rounded-md border border-slate-700 bg-slate-900 px-2 py-0.5 font-mono text-[11px] text-sky-300">
                              <Package className="w-3 h-3 text-sky-400" />
                              {incident.trackingCode}
                            </span>
                          )}
                        </div>

                        <p className="text-sm text-slate-300 leading-relaxed">
                          {incident.description}
                        </p>

                        <div className="flex flex-wrap items-center gap-4 text-[11px] text-slate-500">
                          <span className="inline-flex items-center gap-1">
                            <Clock className="w-3 h-3" />
                            Reported {incident.timestamp}
                          </span>
                          {incident.resolved && incident.resolvedAt && (
                            <span className="inline-flex items-center gap-1 text-emerald-400/90">
                              <CheckCircle2 className="w-3 h-3" />
                              Resolved{' '}
                              {new Date(incident.resolvedAt).toLocaleString([], {
                                month: 'short',
                                day: 'numeric',
                                hour: '2-digit',
                                minute: '2-digit',
                              })}
                            </span>
                          )}
                        </div>
                      </div>

                      <div
                        className="flex items-center gap-2 shrink-0"
                        onClick={(e) => e.stopPropagation()}
                      >
                        {!incident.resolved && onEditIncident && (
                          <button
                            type="button"
                            onClick={() => onEditIncident(incident)}
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium border border-slate-700 bg-slate-900 text-slate-200 hover:bg-slate-800 transition-colors"
                          >
                            <Pencil className="w-3 h-3" />
                            Edit
                          </button>
                        )}
                        {!incident.resolved && onResolveIncident && (
                          <button
                            type="button"
                            onClick={() => onResolveIncident(incident.id)}
                            disabled={isResolvingThis}
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-emerald-500 hover:bg-emerald-400 text-slate-950 transition-colors disabled:opacity-50"
                          >
                            {isResolvingThis ? (
                              <Loader2 className="w-3.5 h-3.5 animate-spin" />
                            ) : (
                              <CheckCircle2 className="w-3.5 h-3.5" />
                            )}
                            Resolve
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </Panel>
    </div>
  );
};
