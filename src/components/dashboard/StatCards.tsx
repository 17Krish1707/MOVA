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
        className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5 gap-4"
      >
        {Array.from({ length: 5 }).map((_, index) => (
          <div
            key={index}
            className="bg-slate-900 p-4 rounded-xl border border-slate-800 space-y-3 animate-pulse"
          >
            <div className="flex items-center justify-between">
              <div className="w-24 h-3 rounded bg-slate-800" />
              <div className="w-4 h-4 rounded bg-slate-800" />
            </div>
            <div className="w-14 h-7 rounded bg-slate-800" />
            <div className="w-32 h-3 rounded bg-slate-800" />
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
      subtitle: isUnavailable ? 'Data unavailable' : 'Currently in transit or delayed',
      icon: Truck,
      iconColor: 'text-sky-400',
      valueColor: 'text-slate-100',
    },
    {
      title: 'Pending Dispatch',
      value: isUnavailable ? '--' : stats.pendingDeliveries,
      subtitle: isUnavailable ? 'Data unavailable' : 'Awaiting driver assignment',
      icon: Clock,
      iconColor: 'text-amber-400',
      valueColor: !isUnavailable && stats.pendingDeliveries > 0 ? 'text-amber-400' : 'text-slate-100',
    },
    {
      title: 'Delayed',
      value: isUnavailable ? '--' : stats.delayedDeliveries,
      subtitle: isUnavailable ? 'Data unavailable' : 'Requires dispatcher attention',
      icon: AlertTriangle,
      iconColor: 'text-rose-400',
      valueColor: !isUnavailable && stats.delayedDeliveries > 0 ? 'text-rose-400' : 'text-slate-100',
    },
    {
      title: 'Delivered',
      value: isUnavailable ? '--' : stats.deliveredDeliveries,
      subtitle: isUnavailable ? 'Data unavailable' : 'Completed manifests',
      icon: CheckCircle2,
      iconColor: 'text-emerald-400',
      valueColor: 'text-emerald-400',
    },
    {
      title: 'Completion Rate',
      value: isUnavailable ? '--' : `${stats.completionRate}%`,
      subtitle: isUnavailable
        ? 'Data unavailable'
        : stats.totalNonCancelled > 0
          ? `${stats.deliveredDeliveries} of ${stats.totalNonCancelled} non-cancelled`
          : 'No non-cancelled orders',
      icon: Percent,
      iconColor: 'text-sky-400',
      valueColor: 'text-slate-100',
    },
  ];

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5 gap-4">
      {cards.map((card) => {
        const Icon = card.icon;
        return (
          <div
            key={card.title}
            className="bg-slate-900 p-4 rounded-xl border border-slate-800 hover:border-slate-700 transition-colors flex flex-col justify-between"
          >
            <div className="flex items-center justify-between gap-2">
              <span className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider truncate">
                {card.title}
              </span>
              <Icon className={`w-4 h-4 shrink-0 ${card.iconColor}`} />
            </div>

            <p className={`text-2xl font-bold font-mono tabular-nums mt-2 ${card.valueColor}`}>
              {card.value}
            </p>

            <p className="text-[11px] text-slate-500 mt-2 pt-2 border-t border-slate-800/80 truncate">
              {card.subtitle}
            </p>
          </div>
        );
      })}
    </div>
  );
};
