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
  LogOut,
  ShieldCheck,
} from 'lucide-react';
import type { NavigationTab } from '../../types/dashboard';
import type { AuthUser } from '../../api/authApi';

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
  user: AuthUser;
  onLogout: () => void;
}

export const Sidebar: React.FC<SidebarProps> = ({
  activeTab,
  setActiveTab,
  pendingOrdersCount,
  incidentsCount,
  isOpen,
  onCloseMobile,
  user,
  onLogout,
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

        {/* Authenticated User & Sign Out Footer */}
        <div className="p-3 border-t border-slate-800 space-y-2.5 shrink-0">
          <div className="px-2.5 py-2 rounded-lg bg-slate-950/70 border border-slate-800">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-medium text-slate-200 truncate" title={user.email}>
                {user.email}
              </span>
              <span
                className={`inline-flex items-center gap-1 rounded-md px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wider shrink-0 ${
                  user.role === 'admin'
                    ? 'bg-sky-500/15 text-sky-300 border border-sky-500/30'
                    : 'bg-slate-800 text-slate-300 border border-slate-700'
                }`}
              >
                <ShieldCheck className="w-2.5 h-2.5" />
                {user.role}
              </span>
            </div>
          </div>

          <button
            type="button"
            onClick={onLogout}
            className="w-full flex items-center justify-center gap-2 px-3 py-2 rounded-lg text-xs font-semibold text-slate-300 border border-slate-800 bg-slate-950/50 hover:bg-slate-800 hover:text-slate-100 transition-colors"
          >
            <LogOut className="w-3.5 h-3.5" />
            Sign Out
          </button>
        </div>
      </aside>
    </>
  );
};
