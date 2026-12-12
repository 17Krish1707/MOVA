import React from 'react';
import { DeliveryForm } from './DeliveryForm';
import type { CreateDeliveryInput, UpdateDeliveryInput } from '../../api/deliveryApi';
import { ModalShell } from '../common/ModalShell';
import { PackagePlus } from 'lucide-react';

interface CreateDeliveryModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSubmit: (data: CreateDeliveryInput | UpdateDeliveryInput) => Promise<void>;
  isSubmitting: boolean;
  serverError?: string | null;
}

export const CreateDeliveryModal: React.FC<CreateDeliveryModalProps> = ({
  isOpen,
  onClose,
  onSubmit,
  isSubmitting,
  serverError,
}) => {
  return (
    <ModalShell
      isOpen={isOpen}
      onClose={onClose}
      title="Create Delivery Order"
      subtitle="Register a new parcel manifest in MongoDB"
      icon={<PackagePlus className="w-4 h-4" />}
      maxWidthClass="max-w-2xl"
      disableClose={isSubmitting}
      error={serverError}
    >
      <DeliveryForm
        mode="create"
        onSubmit={onSubmit}
        onCancel={onClose}
        isSubmitting={isSubmitting}
      />
    </ModalShell>
  );
};
