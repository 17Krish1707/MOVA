import React, { useState, useMemo } from 'react';
import type {
  Incident,
  IncidentCategory,
  IncidentSeverity,
  IncidentStatus,
} from '../../types/dashboard';
import {
  AlertTriangle,
  Clock,
  CheckCircle2,
  Plus,
  Search,
  Edit3,
  Loader2,
  AlertCircle,
  RefreshCw,
} from 'lucide-react';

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

const CATEGORIES: Array<IncidentCategory | 'all'> = [
  'all',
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
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [severityFilter, setSeverityFilter] = useState<IncidentSeverity | 'all'>('all');
  const [categoryFilter, setCategoryFilter] = useState<IncidentCategory | 'all'>('all');
  const [statusFilter, setStatusFilter] = useState<IncidentStatus | 'all'>('all');

  const filteredIncidents = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();

    return incidents.filter((incident) => {
      const matchesSeverity =
        severityFilter === 'all' || incident.severity === severityFilter;
      const matchesCategory =
        categoryFilter === 'all' || incident.type === categoryFilter;
      const matchesStatus =
        statusFilter === 'all' ||
        (statusFilter === 'resolved' ? incident.resolved : !incident.resolved);
      const matchesSearch =
        query === '' ||
        incident.type.toLowerCase().includes(query) ||
        incident.description.toLowerCase().includes(query) ||
        (incident.trackingCode && incident.trackingCode.toLowerCase().includes(query));

      return matchesSeverity && matchesCategory && matchesStatus && matchesSearch;
    });
  }, [incidents, searchQuery, severityFilter, categoryFilter, statusFilter]);

  const openCount = useMemo(
    () => incidents.filter((i) => !i.resolved).length,
    [incidents]
  );

  return (
    <div className="glass-panel rounded-2xl border border-slate-800 p-6 shadow-xl">
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 mb-6">
        <div>
          <div className="flex items-center gap-2">
            <AlertTriangle className="w-5 h-5 text-rose-400" />
            <h2 className="text-lg font-extrabold text-white tracking-tight">
              Delivery Incidents
            </h2>
          </div>
          <p className="text-xs text-slate-400 mt-1">
            Traffic delays, customer availability exceptions, and vehicle alerts
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <span className="px-3 py-1.5 rounded-full bg-rose-500/10 text-rose-400 border border-rose-500/20 text-xs font-bold">
            {openCount} Open / {incidents.length} Total
          </span>

          {onCreateIncident && (
            <button
              onClick={onCreateIncident}
              className="px-3.5 py-2 rounded-xl bg-rose-500 hover:bg-rose-400 text-white font-bold text-xs transition-colors flex items-center gap-2 shadow-lg shadow-rose-500/20 shrink-0"
            >
              <Plus className="w-4 h-4 stroke-[2.5]" />
              <span>Report Incident</span>
            </button>
          )}
        </div>
      </div>

      {/* Search & Filters */}
      <div className="flex flex-col xl:flex-row gap-3 mb-6">
        <div className="relative flex-1">
          <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none">
            <Search className="w-4 h-4 text-slate-400" />
          </div>
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search by tracking code, category, or description..."
            className="w-full pl-10 pr-16 py-2.5 bg-slate-950/60 border border-slate-800 rounded-xl text-sm text-slate-100 placeholder-slate-500 focus:outline-none focus:border-rose-500 transition-all"
          />
          {searchQuery && (
            <button
              onClick={() => setSearchQuery('')}
              className="absolute inset-y-0 right-0 pr-3.5 text-xs text-slate-400 hover:text-slate-200"
            >
              Clear
            </button>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <select
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value as IncidentCategory | 'all')}
            aria-label="Filter by category"
            className="px-3 py-2 bg-slate-950/80 border border-slate-800 rounded-xl text-xs font-semibold text-slate-200 focus:outline-none focus:border-rose-500"
          >
            {CATEGORIES.map((cat) => (
              <option key={cat} value={cat}>
                {cat === 'all' ? 'All Categories' : cat}
              </option>
            ))}
          </select>

          <select
            value={severityFilter}
            onChange={(e) => setSeverityFilter(e.target.value as IncidentSeverity | 'all')}
            aria-label="Filter by severity"
            className="px-3 py-2 bg-slate-950/80 border border-slate-800 rounded-xl text-xs font-semibold text-slate-200 focus:outline-none focus:border-rose-500"
          >
            <option value="all">All Severities</option>
            <option value="high">High</option>
            <option value="medium">Medium</option>
            <option value="low">Low</option>
          </select>

          <div className="flex items-center gap-1 p-1 bg-slate-950/80 rounded-xl border border-slate-800">
            {(['all', 'open', 'resolved'] as const).map((st) => {
              const isSelected = statusFilter === st;
              const labels = { all: 'All', open: 'Open', resolved: 'Resolved' };
              return (
                <button
                  key={st}
                  onClick={() => setStatusFilter(st)}
                  className={`px-2.5 py-1 rounded-lg text-xs font-semibold transition-all ${
                    isSelected
                      ? 'bg-rose-500 text-white font-bold shadow'
                      : 'text-slate-400 hover:text-slate-200'
                  }`}
                >
                  {labels[st]}
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Loading State */}
      {isLoading ? (
        <div className="flex flex-col items-center justify-center p-10 bg-slate-950/40 border border-slate-800/80 rounded-xl space-y-3">
          <Loader2 className="w-8 h-8 text-rose-400 animate-spin" />
          <p className="text-slate-400 text-sm">Loading incidents...</p>
        </div>
      ) : error ? (
        /* Error State */
        <div className="p-6 bg-red-950/40 border border-red-900/50 rounded-xl text-center space-y-3">
          <div className="flex items-center justify-center gap-2 text-red-400 text-sm font-semibold">
            <AlertCircle className="w-4 h-4" />
            <span>Failed to load incidents</span>
          </div>
          <p className="text-red-300/80 text-xs">{error}</p>
          {onRetry && (
            <button
              onClick={onRetry}
              className="px-3.5 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-semibold inline-flex items-center gap-1.5 transition-colors"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              Retry
            </button>
          )}
        </div>
      ) : filteredIncidents.length === 0 ? (
        /* Empty State */
        <div className="p-10 bg-slate-950/40 border border-slate-800/80 rounded-xl text-center space-y-2">
          <CheckCircle2 className="w-8 h-8 text-emerald-400 mx-auto" />
          <p className="text-slate-400 text-sm font-medium">
            {incidents.length === 0
              ? 'No incidents reported yet. All deliveries are running smoothly!'
              : 'No incidents match your current search or filters.'}
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {filteredIncidents.map((incident) => {
            const isResolving = resolvingIncidentId === incident.id;
            const severityBadge = {
              high: 'bg-rose-500/20 text-rose-300',
              medium: 'bg-amber-500/20 text-amber-300',
              low: 'bg-slate-700/50 text-slate-300',
            }[incident.severity];

            return (
              <div
                key={incident.id}
                onClick={() => onSelectIncident?.(incident)}
                className={`p-5 rounded-xl border transition-all flex flex-col md:flex-row md:items-center justify-between gap-4 ${
                  onSelectIncident ? 'cursor-pointer' : ''
                } ${
                  incident.resolved
                    ? 'bg-slate-950/40 border-slate-800/60 opacity-70'
                    : 'bg-rose-500/5 border-rose-500/20 hover:border-rose-500/35'
                }`}
              >
                <div className="space-y-1.5 flex-1">
                  <div className="flex flex-wrap items-center gap-3">
                    <span className="font-mono font-bold text-cyan-400 text-sm">
                      {incident.trackingCode || 'General Incident'}
                    </span>
                    <span
                      className={`px-2 py-0.5 text-[11px] font-extrabold uppercase tracking-wider rounded ${severityBadge}`}
                    >
                      {incident.severity} Severity
                    </span>
                    <span
                      className={`px-2 py-0.5 text-[10px] font-bold uppercase rounded ${
                        incident.resolved
                          ? 'bg-emerald-500/15 text-emerald-400'
                          : 'bg-rose-500/15 text-rose-300'
                      }`}
                    >
                      {incident.resolved ? 'Resolved' : 'Open'}
                    </span>
                    <span className="text-xs text-slate-500 flex items-center gap-1">
                      <Clock className="w-3.5 h-3.5" />
                      {incident.timestamp}
                    </span>
                  </div>
                  <h4 className="font-bold text-slate-200 text-sm">{incident.type}</h4>
                  <p className="text-xs text-slate-400 line-clamp-2">{incident.description}</p>
                </div>

                {!incident.resolved && (
                  <div className="flex items-center gap-2 shrink-0">
                    {onEditIncident && (
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          onEditIncident(incident);
                        }}
                        className="p-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-cyan-300 transition-colors"
                        title="Edit incident"
                        aria-label={`Edit ${incident.type}`}
                      >
                        <Edit3 className="w-4 h-4" />
                      </button>
                    )}

                    {onResolveIncident && (
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          onResolveIncident(incident.id);
                        }}
                        disabled={isResolving}
                        className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-emerald-500 text-slate-200 hover:text-slate-950 font-bold text-xs transition-colors flex items-center gap-1.5 disabled:opacity-60"
                      >
                        {isResolving ? (
                          <Loader2 className="w-4 h-4 animate-spin" />
                        ) : (
                          <CheckCircle2 className="w-4 h-4" />
                        )}
                        <span>Mark Resolved</span>
                      </button>
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
