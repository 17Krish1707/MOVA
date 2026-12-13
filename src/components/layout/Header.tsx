import React, { useState, useEffect } from 'react';
import { Bell, Menu, Clock, AlertCircle, Eye } from 'lucide-react';
import type { Incident, NavigationTab } from '../../types/dashboard';

interface HeaderProps {
  activeTab: NavigationTab;
  onToggleSidebar: () => void;
  incidents: Incident[];
  isDemoMode?: boolean;
  demoLabel?: string;
}

const TAB_META: Record<NavigationTab, { title: string; subtitle: string }> = {
  overview: {
    title: 'Operations Overview',
    subtitle: 'Real-time dispatch metrics, active orders, and fleet readiness',
  },
  orders: {
    title: 'Orders & Dispatch',
    subtitle: 'Manage delivery manifests, assignments, and live status transitions',
  },
  drivers: {
    title: 'Driver Fleet',
    subtitle: 'Manage driver roster, duty status, and vehicle pairings',
  },
  vehicles: {
    title: 'Fleet Vehicles',
    subtitle: 'Vehicle registry, payload capacity, and operational status',
  },
  routes: {
    title: 'Routes & Stops',
    subtitle: 'Multi-stop route sequencing, execution, and stop completion',
  },
  incidents: {
    title: 'Delivery Incidents',
    subtitle: 'Track and resolve operational delays, vehicle issues, and exceptions',
  },
  analytics: {
    title: 'Operational Analytics',
    subtitle: 'Database-aggregated delivery, fleet, route, and incident insights',
  },
};

export const Header: React.FC<HeaderProps> = ({
  activeTab,
  onToggleSidebar,
  incidents,
  isDemoMode = false,
  demoLabel = 'Interactive Demo',
}) => {
  const [time, setTime] = useState<string>('');
  const [showNotifications, setShowNotifications] = useState<boolean>(false);

  useEffect(() => {
    const updateClock = () => {
      setTime(
        new Date().toLocaleTimeString([], {
          hour: '2-digit',
          minute: '2-digit',
          second: '2-digit',
        })
      );
    };
    updateClock();
    const interval = setInterval(updateClock, 1000);
    return () => clearInterval(interval);
  }, []);

  useEffect(() => {
    if (!showNotifications) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setShowNotifications(false);
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [showNotifications]);

  const activeIncidents = incidents.filter((i) => !i.resolved);
  const { title, subtitle } = TAB_META[activeTab];

  return (
    <header className="sticky top-0 z-30 h-16 bg-slate-900/95 backdrop-blur-sm border-b border-slate-800 px-4 lg:px-8 flex items-center justify-between gap-4">
      {/* Left: Mobile menu button + Active Page Title */}
      <div className="flex items-center gap-3 min-w-0">
        <button
          type="button"
          onClick={onToggleSidebar}
          className="p-2 text-slate-400 hover:text-slate-100 hover:bg-slate-800 rounded-lg lg:hidden transition-colors shrink-0"
          aria-label="Open navigation menu"
        >
          <Menu className="w-5 h-5" />
        </button>

        <div className="min-w-0">
          <h1 className="text-base sm:text-lg font-bold tracking-tight text-slate-100 truncate">
            {title}
          </h1>
          <p className="hidden sm:block text-xs text-slate-400 truncate">{subtitle}</p>
        </div>
      </div>

      {/* Right: Read-Only Demo Badge + Local Clock + Open Incident Alerts */}
      <div className="flex items-center gap-3 shrink-0">
        {isDemoMode && (
          <div
            role="status"
            className="hidden md:inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md border border-slate-700 bg-slate-950/80 text-slate-300 text-[11px] font-medium"
          >
            <Eye className="w-3.5 h-3.5 text-sky-400 shrink-0" />
            <span>{demoLabel}</span>
          </div>
        )}

        <div className="hidden sm:flex items-center gap-2 px-3 py-1.5 rounded-lg bg-slate-950/70 border border-slate-800 text-slate-300 text-xs font-mono tabular-nums">
          <Clock className="w-3.5 h-3.5 text-sky-400" />
          <span>{time || '--:--:--'}</span>
        </div>

        {/* Open Incidents Popover */}
        <div className="relative">
          <button
            type="button"
            onClick={() => setShowNotifications((prev) => !prev)}
            className="relative p-2 text-slate-400 hover:text-slate-100 hover:bg-slate-800 rounded-lg border border-slate-800 transition-colors"
            aria-label="Toggle open incident alerts"
            aria-expanded={showNotifications}
          >
            <Bell className="w-4 h-4" />
            {activeIncidents.length > 0 && (
              <span className="absolute -top-1.5 -right-1.5 flex h-4 min-w-[16px] px-1 items-center justify-center rounded-full bg-rose-500 text-[10px] font-mono font-bold text-white">
                {activeIncidents.length}
              </span>
            )}
          </button>

          {showNotifications && (
            <div className="absolute right-0 mt-2 w-80 sm:w-96 rounded-xl bg-slate-900 border border-slate-800 shadow-2xl p-4 z-50">
              <div className="flex items-center justify-between pb-3 border-b border-slate-800">
                <div className="flex items-center gap-2">
                  <AlertCircle className="w-4 h-4 text-rose-400" />
                  <h4 className="font-semibold text-sm text-slate-100">Open Incidents</h4>
                </div>
                <span className="text-[11px] font-mono font-semibold px-2 py-0.5 rounded-md bg-rose-500/15 text-rose-400 border border-rose-500/25">
                  {activeIncidents.length} Open
                </span>
              </div>

              <div className="py-2 space-y-2 max-h-72 overflow-y-auto">
                {activeIncidents.length === 0 ? (
                  <p className="text-xs text-slate-400 text-center py-4">
                    No open incidents reported.
                  </p>
                ) : (
                  activeIncidents.map((incident) => (
                    <div
                      key={incident.id}
                      className="p-3 rounded-lg bg-slate-950/70 border border-slate-800 space-y-1"
                    >
                      <div className="flex items-center justify-between text-xs">
                        <span className="font-mono font-semibold text-sky-400">
                          {incident.trackingCode || 'General'}
                        </span>
                        <span className="text-slate-500">{incident.timestamp}</span>
                      </div>
                      <p className="text-xs font-semibold text-slate-200">{incident.type}</p>
                      <p className="text-[11px] text-slate-400 line-clamp-2">
                        {incident.description}
                      </p>
                    </div>
                  ))
                )}
              </div>
            </div>
          )}
        </div>
      </div>
    </header>
  );
};
