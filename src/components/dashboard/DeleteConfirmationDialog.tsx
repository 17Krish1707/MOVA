import React from 'react';
import type { Delivery } from '../../types/dashboard';
import { Trash2, AlertTriangle, Loader2 } from 'lucide-react';
import { ModalShell } from '../common/ModalShell';

interface DeleteConfirmationDialogProps {
  isOpen: boolean;
  delivery: Delivery | null;
  onConfirm: () => void;
  onCancel: () => void;
  isDeleting: boolean;
  error?: string | null;
}

export const DeleteConfirmationDialog: React.FC<DeleteConfirmationDialogProps> = ({
  isOpen,
  delivery,
  onConfirm,
  onCancel,
  isDeleting,
  error,
}) => {
  if (!delivery) return null;

  return (
    <ModalShell
      isOpen={isOpen}
      onClose={onCancel}
      title="Delete Delivery Order"
      subtitle="Confirm permanent removal from dispatch records"
      icon={<Trash2 className="w-4 h-4 text-rose-400" />}
      maxWidthClass="max-w-md"
      disableClose={isDeleting}
      error={error}
      footer={
        <>
          <button
            type="button"
            onClick={onCancel}
            disabled={isDeleting}
            className="px-4 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 font-semibold text-xs transition-colors disabled:opacity-50"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={onConfirm}
            disabled={isDeleting}
            className="px-4 py-2 rounded-lg bg-rose-600 hover:bg-rose-500 text-white font-bold text-xs transition-colors flex items-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {isDeleting ? (
              <>
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
                <span>Deleting...</span>
              </>
            ) : (
              <>
                <Trash2 className="w-3.5 h-3.5" />
                <span>Delete Order</span>
              </>
            )}
          </button>
        </>
      }
    >
      <div className="p-4 rounded-lg bg-rose-500/5 border border-rose-500/25 space-y-2 text-xs">
        <div className="flex items-center gap-2 text-rose-400 font-semibold">
          <AlertTriangle className="w-4 h-4 shrink-0" />
          <span>Destructive Action</span>
        </div>
        <p className="text-slate-300 leading-relaxed">
          Are you sure you want to delete manifest{' '}
          <strong className="text-slate-100 font-mono font-bold">{delivery.trackingCode}</strong> for{' '}
          <strong className="text-slate-100">{delivery.customerName}</strong> ({delivery.destinationCity})?
        </p>
        <p className="text-rose-400/90 font-medium pt-0.5">
          This will permanently remove the record from MongoDB and cannot be reversed.
        </p>
      </div>
    </ModalShell>
  );
};
