import mongoose from 'mongoose';
import { Delivery, type IDelivery } from '../models/delivery.model';
import { Incident, type IIncident } from '../models/incident.model';
import { isTerminalDeliveryStatus } from './dispatchResources';

/**
 * Recomputes ETA, originalEta, incidentDelayMinutes, activeIncidentIds, and delayed/in_transit
 * status from scratch for the given delivery IDs based on all currently open incidents.
 * Safe to call repeatedly — never drifts or double-counts an incident.
 */
export const recalculateDeliveriesEta = async (
  deliveryIds: Array<mongoose.Types.ObjectId | string>,
  session?: mongoose.ClientSession
): Promise<IDelivery[]> => {
  const uniqueIds = Array.from(
    new Set(
      deliveryIds
        .map((id) => String(id))
        .filter((id) => mongoose.isValidObjectId(id))
    )
  ).map((id) => new mongoose.Types.ObjectId(id));

  if (uniqueIds.length === 0) return [];

  const deliveries = await Delivery.find({ _id: { $in: uniqueIds } }).session(session ?? null);
  if (deliveries.length === 0) return [];

  const openIncidents = await Incident.find({
    status: 'open',
    resolved: false,
    $or: [
      { deliveryId: { $in: uniqueIds } },
      { affectedDeliveryIds: { $in: uniqueIds } },
    ],
  }).session(session ?? null);

  const updatedDeliveries: IDelivery[] = [];

  for (const delivery of deliveries) {
    const deliveryIdStr = String(delivery._id);
    const baseline = delivery.originalEta ?? delivery.eta;

    if (isTerminalDeliveryStatus(delivery.status)) {
      const nextEta = delivery.status === 'cancelled' ? baseline : delivery.eta;
      const changed =
        !delivery.originalEta ||
        (delivery.incidentDelayMinutes ?? 0) !== 0 ||
        (delivery.activeIncidentIds?.length ?? 0) !== 0 ||
        delivery.eta.getTime() !== nextEta.getTime();

      if (changed) {
        const saved = await Delivery.findByIdAndUpdate(
          delivery._id,
          {
            $set: {
              originalEta: baseline,
              eta: nextEta,
              incidentDelayMinutes: 0,
              activeIncidentIds: [],
            },
          },
          { returnDocument: 'after', session }
        );
        if (saved) updatedDeliveries.push(saved);
      } else {
        updatedDeliveries.push(delivery);
      }
      continue;
    }

    // Collect unique open incidents affecting this delivery
    const matchingIncidents = new Map<string, IIncident>();
    for (const inc of openIncidents) {
      const directMatch = inc.deliveryId && String(inc.deliveryId) === deliveryIdStr;
      const scopeMatch = (inc.affectedDeliveryIds || []).some(
        (id) => String(id) === deliveryIdStr
      );
      if (directMatch || scopeMatch) {
        matchingIncidents.set(String(inc._id), inc);
      }
    }

    let totalDelayMinutes = 0;
    const activeIncidentIds: mongoose.Types.ObjectId[] = [];
    for (const inc of matchingIncidents.values()) {
      const delay = Math.max(0, Number(inc.estimatedDelayMinutes ?? 0));
      activeIncidentIds.push(inc._id as mongoose.Types.ObjectId);
      totalDelayMinutes += delay;
    }

    const adjustedEta = new Date(baseline.getTime() + totalDelayMinutes * 60_000);
    let nextStatus = delivery.status;
    if (totalDelayMinutes > 0 && (delivery.status === 'in_transit' || delivery.status === 'pending')) {
      nextStatus = 'delayed';
    } else if (totalDelayMinutes === 0 && delivery.status === 'delayed') {
      nextStatus = delivery.driverId ? 'in_transit' : 'pending';
    }

    const saved = await Delivery.findByIdAndUpdate(
      delivery._id,
      {
        $set: {
          originalEta: baseline,
          eta: adjustedEta,
          incidentDelayMinutes: totalDelayMinutes,
          activeIncidentIds,
          status: nextStatus,
        },
      },
      { returnDocument: 'after', session }
    );
    if (saved) updatedDeliveries.push(saved);
  }

  return updatedDeliveries;
};
