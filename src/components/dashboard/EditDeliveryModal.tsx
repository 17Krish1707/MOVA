import React from 'react';
import { DeliveryForm } from './DeliveryForm';
import type { Delivery } from '../../types/dashboard';
import type { CreateDeliveryInput, UpdateDeliveryInput } from '../../api/deliveryApi';
import { ModalShell } from '../common/ModalShell';
import { Edit3 } from 'lucide-react';

interface EditDeliveryModalProps {
  delivery: Delivery | null;
  isOpen: boolean;
  onClose: () => void;
  onSubmit: (data: CreateDeliveryInput | UpdateDeliveryInput) => Promise<void>;
  isSubmitting: boolean;
  serverError?: string | null;
}

export const EditDeliveryModal: React.FC<EditDeliveryModalProps> = ({
  delivery,
  isOpen,
  onClose,
  onSubmit,
  isSubmitting,
  serverError,
}) => {
  if (!delivery) return null;

  return (
    <ModalShell
      isOpen={isOpen}
      onClose={onClose}
      title="Edit Delivery Order"
      subtitle="Modify manifest details, destination, or status"
      icon={<Edit3 className="w-4 h-4" />}
      badge={
        <span className="font-mono text-xs font-semibold px-2 py-0.5 rounded-md bg-sky-500/15 text-sky-400 border border-sky-500/25">
          {delivery.trackingCode}
        </span>
      }
      maxWidthClass="max-w-2xl"
      disableClose={isSubmitting}
      error={serverError}
    >
      <DeliveryForm
        mode="edit"
        initialData={{
          trackingCode: delivery.trackingCode,
          customerName: delivery.customerName,
          customerPhone: delivery.customerPhone,
          destinationAddress: delivery.destinationAddress,
          destinationCity: delivery.destinationCity,
          status: delivery.status,
          priority: delivery.priority,
          eta: delivery.eta,
          packagesCount: delivery.packagesCount,
          weightKg: delivery.weightKg,
          notes: delivery.notes,
        }}
        onSubmit={onSubmit}
        onCancel={onClose}
        isSubmitting={isSubmitting}
      />
    </ModalShell>
  );
};
