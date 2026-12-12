import React from 'react';
import {
  LayoutDashboard,
  Package,
  Users,
  Truck,
  MapPin,
  AlertTriangle,
  BarChart3,
  Zap,
  ChevronRight,
  X,
} from 'lucide-react';
import type { NavigationTab } from '../../types/dashboard';

interface NavItem {
  id: NavigationTab;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  badge?: number | null;
  badgeColor?: string;
}

interface SidebarProps {
  activeTab: NavigationTab;
  setActiveTab: (tab: NavigationTab) => void;
  pendingOrdersCount: number;
  incidentsCount: number;
  isOpen: boolean;
  onCloseMobile: () => void;
}

export const Sidebar: React.FC<SidebarProps> = ({
  activeTab,
  setActiveTab,
  pendingOrdersCount,
  incidentsCount,
  isOpen,
  onCloseMobile,
}) => {
  const navItems: NavItem[] = [
    { id: 'overview', label: 'Overview', icon: LayoutDashboard },
    {
      id: 'orders',
      label: 'Orders',
      icon: Package,
      badge: pendingOrdersCount > 0 ? pendingOrdersCount : null,
      badgeColor: 'bg-amber-500/15 text-amber-400 border border-amber-500/25',
    },
    { id: 'drivers', label: 'Drivers', icon: Users },
    { id: 'vehicles', label: 'Vehicles', icon: Truck },
    { id: 'routes', label: 'Routes', icon: MapPin },
    {
      id: 'incidents',
      label: 'Incidents',
      icon: AlertTriangle,
      badge: incidentsCount > 0 ? incidentsCount : null,
      badgeColor: 'bg-rose-500/15 text-rose-400 border border-rose-500/25',
    },
    { id: 'analytics', label: 'Analytics', icon: BarChart3 },
  ];

  return (
    <>
      {/* Mobile backdrop overlay */}
      {isOpen && (
        <div
          className="fixed inset-0 z-40 bg-slate-950/80 backdrop-blur-sm lg:hidden"
          onClick={onCloseMobile}
          aria-hidden="true"
        />
      )}

      <aside
        aria-label="Primary navigation"
        className={`
          fixed top-0 bottom-0 left-0 z-50 w-64 bg-slate-900 border-r border-slate-800 flex flex-col transition-transform duration-200 ease-out
          lg:translate-x-0 ${isOpen ? 'translate-x-0' : '-translate-x-full'}
        `}
      >
        {/* Brand Header */}
        <div className="h-16 px-5 flex items-center justify-between border-b border-slate-800 shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-lg bg-sky-500 flex items-center justify-center text-slate-950 shrink-0">
              <Zap className="w-4 h-4 stroke-[2.5]" />
            </div>
            <div>
              <span className="font-bold text-base tracking-tight text-slate-100 block leading-none">
                MOVA
              </span>
              <span className="text-[11px] font-medium text-slate-400 block mt-1 leading-none">
                Dispatch Console
              </span>
            </div>
          </div>

          <button
            type="button"
            onClick={onCloseMobile}
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-100 hover:bg-slate-800 lg:hidden transition-colors"
            aria-label="Close navigation menu"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Navigation Items */}
        <nav className="flex-1 px-3 py-4 space-y-1 overflow-y-auto">
          <div className="px-3 pb-2 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
            Operations
          </div>
          {navItems.map((item) => {
            const Icon = item.icon;
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  setActiveTab(item.id);
                  onCloseMobile();
                }}
                aria-current={isActive ? 'page' : undefined}
                className={`
                  w-full flex items-center justify-between px-3 py-2.5 rounded-lg text-sm font-medium transition-colors group
                  focus:outline-none focus-visible:ring-2 focus-visible:ring-sky-400 focus-visible:ring-offset-2 focus-visible:ring-offset-slate-900
                  ${
                    isActive
                      ? 'bg-sky-500/10 text-sky-300 border border-sky-500/20'
                      : 'text-slate-400 border border-transparent hover:text-slate-100 hover:bg-slate-800/70'
                  }
                `}
              >
                <div className="flex items-center gap-3 min-w-0">
                  <Icon
                    className={`w-4 h-4 shrink-0 transition-colors ${
                      isActive ? 'text-sky-400' : 'text-slate-500 group-hover:text-slate-300'
                    }`}
                  />
                  <span className="truncate">{item.label}</span>
                </div>

                <div className="flex items-center gap-1.5 shrink-0">
                  {item.badge !== undefined && item.badge !== null && (
                    <span
                      className={`px-1.5 py-0.5 text-[11px] font-mono font-semibold tabular-nums rounded-md ${item.badgeColor}`}
                    >
                      {item.badge}
                    </span>
                  )}
                  {isActive && <ChevronRight className="w-3.5 h-3.5 text-sky-400" />}
                </div>
              </button>
            );
          })}
        </nav>

        {/* Minimal Console Footer */}
        <div className="px-5 py-3.5 border-t border-slate-800 text-[11px] text-slate-500">
          Last-Mile Operations Platform
        </div>
      </aside>
    </>
  );
};
