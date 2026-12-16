import { Request, Response, NextFunction } from 'express';
import { Delivery } from '../models/delivery.model';
import { Driver } from '../models/driver.model';
import { Vehicle } from '../models/vehicle.model';
import { Route } from '../models/route.model';
import { Incident } from '../models/incident.model';
import { catchAsync } from '../utils';
import type { AnalyticsRange } from '../schemas/analytics.schema';

const computeRangeStartDateUTC = (range: AnalyticsRange): Date | null => {
  if (range === 'all') return null;

  const daysMap: Record<Exclude<AnalyticsRange, 'all'>, number> = {
    '7d': 7,
    '30d': 30,
    '90d': 90,
  };
  const days = daysMap[range];
  const now = new Date();
  return new Date(
    Date.UTC(
      now.getUTCFullYear(),
      now.getUTCMonth(),
      now.getUTCDate() - (days - 1),
      0,
      0,
      0,
      0
    )
  );
};

interface CountGroupRow {
  _id: string;
  count: number;
}

/**
 * @desc    Get aggregated operational analytics across deliveries, fleet, routes, and incidents
 * @route   GET /api/analytics?range=7d|30d|90d|all
 * @access  Public
 */
export const getOperationalAnalytics = catchAsync(
  async (req: Request, res: Response, _next: NextFunction): Promise<void> => {
    const range = ((req.query.range as string) || '30d') as AnalyticsRange;
    const startDate = computeRangeStartDateUTC(range);
    const createdAtMatch = startDate ? { createdAt: { $gte: startDate } } : {};

    const [deliveryFacets, driverFacets, vehicleFacets, routeFacets, incidentFacets] =
      await Promise.all([
        Delivery.aggregate([
          ...(startDate ? [{ $match: createdAtMatch }] : []),
          {
            $facet: {
              summary: [
                {
                  $group: {
                    _id: null,
                    total: { $sum: 1 },
                    totalPackages: { $sum: { $ifNull: ['$packagesCount', 0] } },
                    totalWeightKg: { $sum: { $ifNull: ['$weightKg', 0] } },
                    incidentDelayedDeliveries: {
                      $sum: {
                        $cond: [
                          {
                            $and: [
                              { $gt: [{ $ifNull: ['$incidentDelayMinutes', 0] }, 0] },
                              { $not: [{ $in: ['$status', ['delivered', 'cancelled']] }] },
                            ],
                          },
                          1,
                          0,
                        ],
                      },
                    },
                  },
                },
              ],
              byStatus: [{ $group: { _id: '$status', count: { $sum: 1 } } }],
              byPriority: [{ $group: { _id: '$priority', count: { $sum: 1 } } }],
              dailyVolume: [
                {
                  $group: {
                    _id: {
                      $dateToString: {
                        format: '%Y-%m-%d',
                        date: '$createdAt',
                        timezone: 'UTC',
                      },
                    },
                    count: { $sum: 1 },
                  },
                },
                { $sort: { _id: 1 } },
              ],
              topDrivers: [
                {
                  $match: {
                    status: 'delivered',
                    $or: [{ completedByDriver: { $ne: null } }, { driverId: { $ne: null } }],
                  },
                },
                {
                  $group: {
                    _id: { $ifNull: ['$completedByDriver', '$driverId'] },
                    driverName: { $last: '$driverName' },
                    deliveredCount: { $sum: 1 },
                  },
                },
                { $sort: { deliveredCount: -1 } },
                { $limit: 10 },
              ],
              vehicleUtilization: [
                {
                  $match: {
                    vehicleId: { $ne: null },
                    status: { $in: ['delivered', 'in_transit', 'delayed'] },
                  },
                },
                {
                  $group: {
                    _id: '$vehicleId',
                    vehiclePlate: { $last: '$vehiclePlate' },
                    deliveredCount: {
                      $sum: { $cond: [{ $eq: ['$status', 'delivered'] }, 1, 0] },
                    },
                    activeCount: {
                      $sum: {
                        $cond: [{ $in: ['$status', ['in_transit', 'delayed']] }, 1, 0],
                      },
                    },
                  },
                },
                { $sort: { deliveredCount: -1, activeCount: -1 } },
                { $limit: 10 },
              ],
            },
          },
        ]),

        Driver.aggregate([
          {
            $facet: {
              activation: [
                {
                  $group: {
                    _id: null,
                    total: { $sum: 1 },
                    active: { $sum: { $cond: [{ $eq: ['$isActive', true] }, 1, 0] } },
                    deactivated: { $sum: { $cond: [{ $eq: ['$isActive', false] }, 1, 0] } },
                  },
                },
              ],
              byStatus: [{ $group: { _id: '$status', count: { $sum: 1 } } }],
            },
          },
        ]),

        Vehicle.aggregate([
          {
            $facet: {
              activation: [
                {
                  $group: {
                    _id: null,
                    total: { $sum: 1 },
                    active: { $sum: { $cond: [{ $eq: ['$isActive', true] }, 1, 0] } },
                    deactivated: { $sum: { $cond: [{ $eq: ['$isActive', false] }, 1, 0] } },
                  },
                },
              ],
              byStatus: [{ $group: { _id: '$status', count: { $sum: 1 } } }],
              byType: [{ $group: { _id: '$type', count: { $sum: 1 } } }],
            },
          },
        ]),

        Route.aggregate([
          ...(startDate ? [{ $match: createdAtMatch }] : []),
          {
            $facet: {
              byStatus: [{ $group: { _id: '$status', count: { $sum: 1 } } }],
              stopsSummary: [
                {
                  $group: {
                    _id: null,
                    totalRoutes: { $sum: 1 },
                    totalStops: { $sum: { $size: { $ifNull: ['$stops', []] } } },
                    completedStops: {
                      $sum: {
                        $size: {
                          $filter: {
                            input: { $ifNull: ['$stops', []] },
                            as: 'stop',
                            cond: { $eq: ['$$stop.status', 'completed'] },
                          },
                        },
                      },
                    },
                    skippedStops: {
                      $sum: {
                        $size: {
                          $filter: {
                            input: { $ifNull: ['$stops', []] },
                            as: 'stop',
                            cond: { $eq: ['$$stop.status', 'skipped'] },
                          },
                        },
                      },
                    },
                  },
                },
              ],
              durationSummary: [
                {
                  $match: {
                    status: 'completed',
                    startedAt: { $ne: null },
                    completedAt: { $ne: null },
                  },
                },
                {
                  $project: {
                    durationMs: { $subtract: ['$completedAt', '$startedAt'] },
                  },
                },
                { $match: { durationMs: { $gte: 0 } } },
                { $group: { _id: null, avgMs: { $avg: '$durationMs' } } },
              ],
            },
          },
        ]),

        Incident.aggregate([
          ...(startDate ? [{ $match: createdAtMatch }] : []),
          {
            $facet: {
              summary: [
                {
                  $group: {
                    _id: null,
                    total: { $sum: 1 },
                    open: {
                      $sum: { $cond: [{ $eq: ['$status', 'open'] }, 1, 0] },
                    },
                    resolved: {
                      $sum: { $cond: [{ $eq: ['$status', 'resolved'] }, 1, 0] },
                    },
                    openDelayMinutes: {
                      $sum: {
                        $cond: [
                          { $eq: ['$status', 'open'] },
                          { $ifNull: ['$estimatedDelayMinutes', 0] },
                          0,
                        ],
                      },
                    },
                  },
                },
              ],
              bySeverity: [{ $group: { _id: '$severity', count: { $sum: 1 } } }],
              byCategory: [{ $group: { _id: '$type', count: { $sum: 1 } } }],
              resolutionSummary: [
                {
                  $match: {
                    status: 'resolved',
                    resolvedAt: { $ne: null },
                  },
                },
                {
                  $project: {
                    durationMs: { $subtract: ['$resolvedAt', '$createdAt'] },
                  },
                },
                { $match: { durationMs: { $gte: 0 } } },
                { $group: { _id: null, avgMs: { $avg: '$durationMs' } } },
              ],
            },
          },
        ]),
      ]);

    // 1. Delivery Analytics
    const deliv = deliveryFacets[0] || {};
    const delivSummary = deliv.summary?.[0] || {
      total: 0,
      totalPackages: 0,
      totalWeightKg: 0,
    };

    const byStatus = {
      pending: 0,
      in_transit: 0,
      delayed: 0,
      delivered: 0,
      cancelled: 0,
    };
    for (const row of (deliv.byStatus || []) as CountGroupRow[]) {
      if (row._id in byStatus) {
        byStatus[row._id as keyof typeof byStatus] = row.count;
      }
    }

    const byPriority = {
      low: 0,
      normal: 0,
      high: 0,
      urgent: 0,
    };
    for (const row of (deliv.byPriority || []) as CountGroupRow[]) {
      if (row._id in byPriority) {
        byPriority[row._id as keyof typeof byPriority] = row.count;
      }
    }

    const totalDeliveries = delivSummary.total || 0;
    const totalNonCancelled = totalDeliveries - byStatus.cancelled;
    const completionRate =
      totalNonCancelled > 0
        ? Math.round((byStatus.delivered / totalNonCancelled) * 100)
        : 0;

    const dailyVolume = ((deliv.dailyVolume || []) as CountGroupRow[]).map((row) => ({
      date: row._id,
      count: row.count,
    }));

    const topPerformers = (deliv.topDrivers || []).map(
      (row: { _id: unknown; driverName?: string | null; deliveredCount: number }) => ({
        driverId: String(row._id),
        driverName: row.driverName || 'Unknown Driver',
        deliveredCount: row.deliveredCount,
      })
    );

    const vehicleUtilization = (deliv.vehicleUtilization || []).map(
      (row: {
        _id: unknown;
        vehiclePlate?: string | null;
        deliveredCount: number;
        activeCount: number;
      }) => ({
        vehicleId: String(row._id),
        vehiclePlate: row.vehiclePlate || 'Unknown Vehicle',
        deliveredCount: row.deliveredCount,
        activeCount: row.activeCount,
      })
    );

    // 2. Fleet Analytics (live snapshot)
    const drv = driverFacets[0] || {};
    const drvActivation = drv.activation?.[0] || { total: 0, active: 0, deactivated: 0 };
    const driversByStatus = {
      available: 0,
      on_delivery: 0,
      resting: 0,
      offline: 0,
    };
    for (const row of (drv.byStatus || []) as CountGroupRow[]) {
      if (row._id in driversByStatus) {
        driversByStatus[row._id as keyof typeof driversByStatus] = row.count;
      }
    }

    const veh = vehicleFacets[0] || {};
    const vehActivation = veh.activation?.[0] || { total: 0, active: 0, deactivated: 0 };
    const vehiclesByStatus = {
      active: 0,
      idle: 0,
      maintenance: 0,
    };
    for (const row of (veh.byStatus || []) as CountGroupRow[]) {
      if (row._id in vehiclesByStatus) {
        vehiclesByStatus[row._id as keyof typeof vehiclesByStatus] = row.count;
      }
    }
    const vehiclesByType = {
      'Electric Van': 0,
      'Cargo Bike': 0,
      'EV Truck': 0,
      'Standard Van': 0,
    };
    for (const row of (veh.byType || []) as CountGroupRow[]) {
      if (row._id in vehiclesByType) {
        vehiclesByType[row._id as keyof typeof vehiclesByType] = row.count;
      }
    }

    // 3. Route Analytics
    const rt = routeFacets[0] || {};
    const routesByStatus = {
      planned: 0,
      in_progress: 0,
      completed: 0,
      cancelled: 0,
    };
    for (const row of (rt.byStatus || []) as CountGroupRow[]) {
      if (row._id in routesByStatus) {
        routesByStatus[row._id as keyof typeof routesByStatus] = row.count;
      }
    }
    const stopsSummary = rt.stopsSummary?.[0] || {
      totalRoutes: 0,
      totalStops: 0,
      completedStops: 0,
      skippedStops: 0,
    };
    const skippedStops = stopsSummary.skippedStops || 0;
    const eligibleStops = Math.max(0, (stopsSummary.totalStops || 0) - skippedStops);
    const stopCompletionRate =
      eligibleStops > 0
        ? Math.round((stopsSummary.completedStops / eligibleStops) * 100)
        : 0;
    const avgRouteMs = rt.durationSummary?.[0]?.avgMs ?? null;
    const avgDurationMinutes =
      avgRouteMs !== null ? Math.round(avgRouteMs / 60000) : null;

    // 4. Incident Analytics
    const inc = incidentFacets[0] || {};
    const incSummary = inc.summary?.[0] || { total: 0, open: 0, resolved: 0 };
    const resolutionRate =
      incSummary.total > 0
        ? Math.round((incSummary.resolved / incSummary.total) * 100)
        : 0;

    const bySeverity = {
      low: 0,
      medium: 0,
      high: 0,
    };
    for (const row of (inc.bySeverity || []) as CountGroupRow[]) {
      if (row._id in bySeverity) {
        bySeverity[row._id as keyof typeof bySeverity] = row.count;
      }
    }

    const byCategory = {
      'Traffic Delay': 0,
      'Customer Unavailable': 0,
      'Vehicle Malfunction': 0,
      'Address Error': 0,
    };
    for (const row of (inc.byCategory || []) as CountGroupRow[]) {
      if (row._id in byCategory) {
        byCategory[row._id as keyof typeof byCategory] = row.count;
      }
    }

    const avgIncMs = inc.resolutionSummary?.[0]?.avgMs ?? null;
    const avgResolutionMinutes =
      avgIncMs !== null ? Math.round(avgIncMs / 60000) : null;

    res.status(200).json({
      range,
      dateRangeStartUTC: startDate ? startDate.toISOString() : null,
      timezone: 'UTC',
      generatedAt: new Date().toISOString(),
      deliveries: {
        total: totalDeliveries,
        totalNonCancelled,
        byStatus,
        byPriority,
        completionRate,
        totalPackages: delivSummary.totalPackages || 0,
        totalWeightKg: Math.round((delivSummary.totalWeightKg || 0) * 100) / 100,
        incidentDelayedCount: delivSummary.incidentDelayedDeliveries || 0,
        dailyVolume,
      },
      fleet: {
        drivers: {
          total: drvActivation.total,
          active: drvActivation.active,
          deactivated: drvActivation.deactivated,
          byStatus: driversByStatus,
          topPerformers,
        },
        vehicles: {
          total: vehActivation.total,
          active: vehActivation.active,
          deactivated: vehActivation.deactivated,
          byStatus: vehiclesByStatus,
          byType: vehiclesByType,
          utilization: vehicleUtilization,
        },
      },
      routes: {
        total: stopsSummary.totalRoutes,
        byStatus: routesByStatus,
        totalStops: stopsSummary.totalStops,
        completedStops: stopsSummary.completedStops,
        skippedStops,
        eligibleStops,
        stopCompletionRate,
        avgDurationMinutes,
      },
      incidents: {
        total: incSummary.total,
        open: incSummary.open,
        resolved: incSummary.resolved,
        openDelayMinutes: incSummary.openDelayMinutes || 0,
        resolutionRate,
        bySeverity,
        byCategory,
        avgResolutionMinutes,
      },
    });
  }
);
