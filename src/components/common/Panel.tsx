import React from 'react';

interface PanelProps {
  title?: string;
  subtitle?: string;
  icon?: React.ReactNode;
  headerRight?: React.ReactNode;
  padding?: 'default' | 'compact' | 'none';
  className?: string;
  children: React.ReactNode;
}

export const Panel: React.FC<PanelProps> = ({
  title,
  subtitle,
  icon,
  headerRight,
  padding = 'default',
  className = '',
  children,
}) => {
  const paddingClass =
    padding === 'compact' ? 'p-4' : padding === 'none' ? '' : 'p-5 sm:p-6';

  return (
    <section
      className={`bg-slate-900 border border-slate-800 rounded-xl ${paddingClass} ${className}`}
    >
      {(title || headerRight) && (
        <div
          className={`flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
            padding === 'none' ? 'px-5 py-4 border-b border-slate-800' : 'mb-5'
          }`}
        >
          <div className="min-w-0">
            {title && (
              <div className="flex items-center gap-2">
                {icon && <span className="shrink-0 text-sky-400">{icon}</span>}
                <h2 className="text-base font-bold text-slate-100 tracking-tight truncate">
                  {title}
                </h2>
              </div>
            )}
            {subtitle && (
              <p className="text-xs text-slate-400 mt-0.5 truncate">{subtitle}</p>
            )}
          </div>

          {headerRight && (
            <div className="flex flex-wrap items-center gap-2 shrink-0">{headerRight}</div>
          )}
        </div>
      )}

      {children}
    </section>
  );
};
