import React, { useId, useRef } from 'react';
import { X } from 'lucide-react';
import { useDialogBehavior } from './useDialogBehavior';

interface DrawerShellProps {
  isOpen: boolean;
  onClose: () => void;
  title: string;
  subtitle?: string;
  headerLeft?: React.ReactNode;
  headerActions?: React.ReactNode;
  maxWidthClass?: string;
  disableClose?: boolean;
  footer?: React.ReactNode;
  children: React.ReactNode;
}

export const DrawerShell: React.FC<DrawerShellProps> = ({
  isOpen,
  onClose,
  title,
  subtitle,
  headerLeft,
  headerActions,
  maxWidthClass = 'max-w-lg',
  disableClose = false,
  footer,
  children,
}) => {
  const titleId = useId();
  const drawerRef = useRef<HTMLDivElement>(null);

  useDialogBehavior(drawerRef, isOpen, onClose, disableClose);

  if (!isOpen) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby={titleId}
      className="fixed inset-0 z-50 flex justify-end bg-slate-950/80 backdrop-blur-sm"
      onClick={(e) => {
        if (e.target === e.currentTarget && !disableClose) onClose();
      }}
    >
      <div
        ref={drawerRef}
        tabIndex={-1}
        className={`w-full ${maxWidthClass} bg-slate-900 border-l border-slate-800 h-full flex flex-col justify-between shadow-2xl overflow-hidden focus:outline-none`}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="px-6 py-4 border-b border-slate-800 bg-slate-950/50 flex items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            {headerLeft}
            <div className="min-w-0">
              <h3
                id={titleId}
                className="text-base font-bold text-slate-100 tracking-tight truncate"
              >
                {title}
              </h3>
              {subtitle && (
                <p className="text-xs text-slate-400 mt-0.5 truncate">{subtitle}</p>
              )}
            </div>
          </div>

          <div className="flex items-center gap-1 shrink-0">
            {headerActions}
            <button
              type="button"
              onClick={onClose}
              disabled={disableClose}
              className="p-1.5 rounded-lg text-slate-400 hover:text-slate-100 hover:bg-slate-800 transition-colors disabled:opacity-50"
              aria-label="Close drawer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Scrollable Content */}
        <div className="flex-1 overflow-y-auto p-6 space-y-5">{children}</div>

        {/* Optional Footer */}
        {footer && (
          <div className="px-6 py-4 border-t border-slate-800 bg-slate-950/50 flex items-center gap-2.5 shrink-0">
            {footer}
          </div>
        )}
      </div>
    </div>
  );
};
