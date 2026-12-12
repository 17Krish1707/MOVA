import React from 'react';
import { Loader2, AlertCircle, RefreshCw } from 'lucide-react';

interface LoadingStateProps {
  message?: string;
}

export const LoadingState: React.FC<LoadingStateProps> = ({
  message = 'Loading...',
}) => (
  <div className="flex flex-col items-center justify-center p-10 bg-slate-950/50 border border-slate-800 rounded-xl space-y-2.5">
    <Loader2 className="w-6 h-6 text-sky-400 animate-spin" />
    <p className="text-slate-400 text-xs font-medium">{message}</p>
  </div>
);

interface ErrorStateProps {
  title?: string;
  message: string;
  onRetry?: () => void;
}

export const ErrorState: React.FC<ErrorStateProps> = ({
  title = 'Failed to load data',
  message,
  onRetry,
}) => (
  <div className="p-6 bg-rose-500/5 border border-rose-500/25 rounded-xl text-center space-y-2.5">
    <div className="flex items-center justify-center gap-2 text-rose-400 text-sm font-semibold">
      <AlertCircle className="w-4 h-4 shrink-0" />
      <span>{title}</span>
    </div>
    <p className="text-rose-300/80 text-xs max-w-md mx-auto">{message}</p>
    {onRetry && (
      <button
        type="button"
        onClick={onRetry}
        className="mt-1 px-3.5 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-semibold inline-flex items-center gap-1.5 transition-colors"
      >
        <RefreshCw className="w-3.5 h-3.5" />
        <span>Retry</span>
      </button>
    )}
  </div>
);

interface EmptyStateProps {
  icon?: React.ReactNode;
  title?: string;
  message: string;
  action?: React.ReactNode;
}

export const EmptyState: React.FC<EmptyStateProps> = ({
  icon,
  title,
  message,
  action,
}) => (
  <div className="p-10 bg-slate-950/50 border border-slate-800 rounded-xl text-center space-y-2">
    {icon && <div className="flex justify-center text-slate-500">{icon}</div>}
    {title && <p className="text-sm font-semibold text-slate-200">{title}</p>}
    <p className="text-xs text-slate-400 max-w-md mx-auto">{message}</p>
    {action && <div className="pt-2">{action}</div>}
  </div>
);
