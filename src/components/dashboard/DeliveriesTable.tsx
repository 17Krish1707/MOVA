import React, { useState, useMemo } from 'react';
import type { Delivery, DeliveryStatus } from '../../types/dashboard';
import { Badge } from '../common/Badge';
import { Panel } from '../common/Panel';
import { FilterToolbar, type FilterTabOption } from '../common/FilterToolbar';
import { LoadingState, ErrorState, EmptyState } from '../common/StateFeedback';
import {
  Package,
  MapPin,
  Eye,
  Clock,
  Plus,
  Edit3,
  Trash2,
  Send,
} from 'lucide-react';

interface DeliveriesTableProps {
  deliveries: Delivery[];
  isLoading?: boolean;
  error?: string | null;
  onRetry?: () => void;
  onSelectDelivery: (delivery: Delivery) => void;
  onCreateDelivery?: () => void;
  onDispatchDelivery?: (delivery?: Delivery) => void;
  onEditDelivery?: (delivery: Delivery) => void;
  onDeleteDelivery?: (delivery: Delivery) => void;
  searchQuery: string;
  onSearchChange?: (query: string) => void;
}

export const DeliveriesTable: React.FC<DeliveriesTableProps> = ({
  deliveries,
  isLoading = false,
  error = null,
  onRetry,
  onSelectDelivery,
  onCreateDelivery,
  onDispatchDelivery,
  onEditDelivery,
  onDeleteDelivery,
  searchQuery,
  onSearchChange,
}) => {
  const [selectedFilter, setSelectedFilter] = useState<DeliveryStatus | 'all'>('all');

  // Filter and sort deliveries (newest first) without mutating the source array
  const filteredDeliveries = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();

    return deliveries
      .filter((item) => {
        const matchesFilter = selectedFilter === 'all' || item.status === selectedFilter;
        const matchesSearch =
          query === '' ||
          item.trackingCode.toLowerCase().includes(query) ||
          item.customerName.toLowerCase().includes(query) ||
          item.destinationAddress.toLowerCase().includes(query) ||
          item.destinationCity.toLowerCase().includes(query) ||
          (item.driverName && item.driverName.toLowerCase().includes(query));

        return matchesFilter && matchesSearch;
      })
      .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
  }, [deliveries, selectedFilter, searchQuery]);

  const filterTabs: FilterTabOption[] = useMemo(
    () => [
      { id: 'all', label: 'All', count: deliveries.length },
      {
        id: 'in_transit',
        label: 'In Transit',
        count: deliveries.filter((d) => d.status === 'in_transit').length,
      },
      {
        id: 'pending',
        label: 'Pending',
        count: deliveries.filter((d) => d.status === 'pending').length,
      },
      {
        id: 'delayed',
        label: 'Delayed',
        count: deliveries.filter((d) => d.status === 'delayed').length,
      },
      {
        id: 'delivered',
        label: 'Delivered',
        count: deliveries.filter((d) => d.status === 'delivered').length,
      },
      {
        id: 'cancelled',
        label: 'Cancelled',
        count: deliveries.filter((d) => d.status === 'cancelled').length,
      },
    ],
    [deliveries]
  );

  const formatEta = (etaStr: string) => {
    const d = new Date(etaStr);
    if (Number.isNaN(d.getTime())) return etaStr;
    return d.toLocaleString([], {
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  return (
    <Panel
      title="Delivery Manifests"
      subtitle={`${deliveries.length} total order${deliveries.length === 1 ? '' : 's'} • Sorted newest first`}
      icon={<Package className="w-4 h-4" />}
      headerRight={
        <>
          {onDispatchDelivery && (
            <button
              type="button"
              onClick={() => onDispatchDelivery()}
              className="px-3.5 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 font-semibold text-xs transition-colors flex items-center gap-1.5"
              title="Assign driver and vehicle to a delivery"
            >
              <Send className="w-3.5 h-3.5 text-sky-400" />
              <span>Dispatch</span>
            </button>
          )}
          {onCreateDelivery && (
            <button
              type="button"
              onClick={onCreateDelivery}
              className="px-3.5 py-2 rounded-lg bg-sky-500 hover:bg-sky-400 text-slate-950 font-bold text-xs transition-colors flex items-center gap-1.5"
              title="Create new delivery order"
            >
              <Plus className="w-4 h-4 stroke-[2.5]" />
              <span>Create Delivery</span>
            </button>
          )}
        </>
      }
    >
      <FilterToolbar
        searchValue={onSearchChange ? searchQuery : undefined}
        onSearchChange={onSearchChange}
        searchPlaceholder="Search tracking #, customer, address, city, or driver..."
        tabs={filterTabs}
        activeTab={selectedFilter}
        onTabChange={(id) => setSelectedFilter(id as DeliveryStatus | 'all')}
      />

      {isLoading ? (
        <LoadingState message="Loading delivery manifests..." />
      ) : error ? (
        <ErrorState
          title="Failed to connect to dispatch server"
          message={error}
          onRetry={onRetry}
        />
      ) : filteredDeliveries.length === 0 ? (
        <EmptyState
          icon={<Package className="w-7 h-7" />}
          title={deliveries.length === 0 ? 'No deliveries exist yet' : 'No matching deliveries'}
          message={
            deliveries.length === 0
              ? 'Create your first delivery order to start dispatching.'
              : 'Try adjusting your status filter or search query.'
          }
        />
      ) : (
        <div className="overflow-x-auto rounded-lg border border-slate-800">
          <table className="w-full text-left border-collapse text-sm">
            <thead>
              <tr className="bg-slate-950/70 text-slate-400 text-[11px] font-semibold uppercase tracking-wider border-b border-slate-800">
                <th className="py-3 px-4">Tracking Code</th>
                <th className="py-3 px-4">Customer & Destination</th>
                <th className="py-3 px-4">Assigned Unit</th>
                <th className="py-3 px-4">Priority</th>
                <th className="py-3 px-4">Status</th>
                <th className="py-3 px-4">ETA</th>
                <th className="py-3 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/70">
              {filteredDeliveries.map((delivery) => {
                const canDispatch =
                  onDispatchDelivery &&
                  (delivery.status === 'pending' || delivery.status === 'delayed') &&
                  !delivery.driverId &&
                  !delivery.vehicleId;

                return (
                  <tr
                    key={delivery.id}
                    className="hover:bg-slate-800/40 transition-colors group cursor-pointer"
                    onClick={() => onSelectDelivery(delivery)}
                  >
                    <td className="py-3 px-4 font-mono whitespace-nowrap">
                      <div className="font-semibold text-sky-400 group-hover:text-sky-300 text-xs">
                        {delivery.trackingCode}
                      </div>
                      <div className="text-[11px] text-slate-500 font-sans tabular-nums mt-0.5">
                        {delivery.packagesCount} pkg • {delivery.weightKg} kg
                      </div>
                    </td>

                    <td className="py-3 px-4">
                      <div className="font-semibold text-slate-100 text-xs">
                        {delivery.customerName}
                      </div>
                      <div className="flex items-center gap-1 text-[11px] text-slate-400 mt-0.5 truncate max-w-xs">
                        <MapPin className="w-3 h-3 text-slate-500 shrink-0" />
                        <span className="truncate">
                          {delivery.destinationAddress}, {delivery.destinationCity}
                        </span>
                      </div>
                    </td>

                    <td className="py-3 px-4 whitespace-nowrap">
                      {delivery.driverName ? (
                        <div className="flex items-center gap-2">
                          <div className="w-6 h-6 rounded-md bg-slate-800 border border-slate-700 flex items-center justify-center text-[11px] font-bold text-sky-400 shrink-0">
                            {delivery.driverName.charAt(0)}
                          </div>
                          <div>
                            <span className="font-medium text-slate-200 text-xs block">
                              {delivery.driverName}
                            </span>
                            {delivery.vehiclePlate && (
                              <span className="text-[11px] font-mono text-slate-400">
                                {delivery.vehiclePlate}
                              </span>
                            )}
                          </div>
                        </div>
                      ) : (
                        <span className="inline-flex items-center px-2 py-0.5 rounded-md bg-amber-500/10 text-amber-400 text-[11px] font-semibold border border-amber-500/20">
                          Unassigned
                        </span>
                      )}
                    </td>

                    <td className="py-3 px-4 whitespace-nowrap">
                      <Badge type="priority" value={delivery.priority} size="sm" />
                    </td>

                    <td className="py-3 px-4 whitespace-nowrap">
                      <Badge type="status" value={delivery.status} size="sm" />
                    </td>

                    <td className="py-3 px-4 whitespace-nowrap">
                      <div className="flex items-center gap-1.5 text-xs text-slate-300 font-mono tabular-nums">
                        <Clock className="w-3.5 h-3.5 text-slate-500" />
                        <span>{formatEta(delivery.eta)}</span>
                      </div>
                    </td>

                    <td className="py-3 px-4 text-right whitespace-nowrap">
                      <div className="inline-flex items-center gap-1">
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            onSelectDelivery(delivery);
                          }}
                          className="px-2 py-1 rounded-md bg-slate-800 hover:bg-sky-500 text-slate-300 hover:text-slate-950 transition-colors inline-flex items-center gap-1 text-xs font-semibold"
                          title="View Manifest Details"
                          aria-label={`View details for ${delivery.trackingCode}`}
                        >
                          <Eye className="w-3.5 h-3.5" />
                          <span className="hidden sm:inline">Details</span>
                        </button>

                        {canDispatch && (
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              onDispatchDelivery(delivery);
                            }}
                            className="p-1.5 rounded-md bg-sky-500/15 hover:bg-sky-500/30 text-sky-400 transition-colors"
                            title="Dispatch (Assign Driver & Vehicle)"
                            aria-label={`Dispatch ${delivery.trackingCode}`}
                          >
                            <Send className="w-3.5 h-3.5" />
                          </button>
                        )}

                        {onEditDelivery && (
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              onEditDelivery(delivery);
                            }}
                            className="p-1.5 rounded-md bg-slate-800 hover:bg-slate-700 text-slate-400 hover:text-slate-100 transition-colors"
                            title="Edit Delivery"
                            aria-label={`Edit ${delivery.trackingCode}`}
                          >
                            <Edit3 className="w-3.5 h-3.5" />
                          </button>
                        )}

                        {onDeleteDelivery && (
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              onDeleteDelivery(delivery);
                            }}
                            className="p-1.5 rounded-md bg-slate-800 hover:bg-rose-500/20 text-slate-400 hover:text-rose-400 transition-colors"
                            title="Delete Delivery"
                            aria-label={`Delete ${delivery.trackingCode}`}
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </Panel>
  );
};
