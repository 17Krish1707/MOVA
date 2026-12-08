import React from 'react';
import type { DashboardStats } from '../../types/dashboard';
import { Truck, Clock, AlertTriangle, CheckCircle2, Percent } from 'lucide-react';

interface StatCardsProps {
  stats: DashboardStats;
  isLoading: boolean;
  error: string | null;
}

export const StatCards: React.FC<StatCardsProps> = ({ stats, isLoading, error }) => {
  if (isLoading) {
    return (
      <div
        aria-label="Loading dashboard statistics"
        className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5 gap-4 lg:gap-6 mb-8"
      >
        {Array.from({ length: 5 }).map((_, index) => (
          <div
            key={index}
            className="glass-panel p-5 rounded-2xl border border-slate-800 flex flex-col justify-between shadow-xl animate-pulse"
          >
            <div className="flex items-center justify-between mb-3">
              <div className="w-12 h-12 rounded-xl bg-slate-800" />
              <div className="w-20 h-5 rounded-full bg-slate-800" />
            </div>
            <div>
              <div className="w-28 h-3 rounded bg-slate-800 mb-2" />
              <div className="w-16 h-8 rounded bg-slate-800" />
            </div>
            <div className="mt-4 pt-3 border-t border-slate-800/80">
              <div className="w-36 h-3 rounded bg-slate-800" />
            </div>
          </div>
        ))}
      </div>
    );
  }

  const isUnavailable = error !== null;

  const cards = [
    {
      title: 'Active Deliveries',
      value: isUnavailable ? '--' : stats.activeDeliveries,
      subtitle: isUnavailable ? 'Data unavailable' : 'Pending, in-transit & delayed',
      icon: Truck,
      iconBg: 'bg-cyan-500/10 text-cyan-400 border-cyan-500/20',
      glow: 'shadow-cyan-500/5',
      badge: 'In Progress',
      badgeColor: 'bg-cyan-500/20 text-cyan-300',
    },
    {
      title: 'Pending Deliveries',
      value: isUnavailable ? '--' : stats.pendingDeliveries,
      subtitle: isUnavailable ? 'Data unavailable' : 'Awaiting driver dispatch',
      icon: Clock,
      iconBg: 'bg-amber-500/10 text-amber-400 border-amber-500/20',
      glow: 'shadow-amber-500/5',
      badge: 'Needs Dispatch',
      badgeColor: 'bg-amber-500/20 text-amber-300',
    },
    {
      title: 'Delayed Deliveries',
      value: isUnavailable ? '--' : stats.delayedDeliveries,
      subtitle: isUnavailable ? 'Data unavailable' : 'Delayed en route',
      icon: AlertTriangle,
      iconBg: 'bg-rose-500/10 text-rose-400 border-rose-500/20',
      glow: 'shadow-rose-500/5',
      badge: 'Needs Attention',
      badgeColor: 'bg-rose-500/20 text-rose-300',
    },
    {
      title: 'Delivered Deliveries',
      value: isUnavailable ? '--' : stats.deliveredDeliveries,
      subtitle: isUnavailable ? 'Data unavailable' : 'Successfully completed',
      icon: CheckCircle2,
      iconBg: 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20',
      glow: 'shadow-emerald-500/5',
      badge: 'Completed',
      badgeColor: 'bg-emerald-500/20 text-emerald-300',
    },
    {
      title: 'Completion Rate',
      value: isUnavailable ? '--' : `${stats.completionRate}%`,
      subtitle: isUnavailable
        ? 'Data unavailable'
        : stats.totalNonCancelled > 0
          ? `${stats.deliveredDeliveries} of ${stats.totalNonCancelled} non-cancelled orders`
          : 'No non-cancelled orders yet',
      icon: Percent,
      iconBg: 'bg-blue-500/10 text-blue-400 border-blue-500/20',
      glow: 'shadow-blue-500/5',
      badge: 'Fulfillment',
      badgeColor: 'bg-blue-500/20 text-blue-300',
    },
  ];

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5 gap-4 lg:gap-6 mb-8">
      {cards.map((card) => {
        const Icon = card.icon;
        return (
          <div
            key={card.title}
            className={`
              glass-panel glass-panel-hover p-5 rounded-2xl border border-slate-800 flex flex-col justify-between shadow-xl ${card.glow}
            `}
          >
            {/* Top row: Icon & Status Badge */}
            <div className="flex items-center justify-between mb-3">
              <div className={`p-3 rounded-xl border ${card.iconBg}`}>
                <Icon className="w-6 h-6" />
              </div>
              <span className={`px-2.5 py-1 text-[11px] font-bold rounded-full border border-slate-700/50 ${card.badgeColor}`}>
                {card.badge}
              </span>
            </div>

            {/* Middle row: Large Metric Value */}
            <div>
              <p className="text-xs font-semibold text-slate-400 uppercase tracking-wider mb-1">
                {card.title}
              </p>
              <h3 className="text-3xl font-extrabold text-white tracking-tight">
                {card.value}
              </h3>
            </div>

            {/* Bottom row: Factual descriptive subtitle */}
            <div className="mt-4 pt-3 border-t border-slate-800/80 flex items-center text-xs text-slate-400">
              <span className="truncate">{card.subtitle}</span>
            </div>
          </div>
        );
      })}
    </div>
  );
};
