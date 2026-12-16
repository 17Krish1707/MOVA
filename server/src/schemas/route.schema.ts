import { z } from 'zod';

const objectIdSchema = z
  .string({ message: 'ID is required' })
  .regex(/^[0-9a-fA-F]{24}$/, 'Invalid ID format. Must be a 24-character hexadecimal ObjectId.');

export const createRouteSchema = z
  .object({
    routeCode: z
      .string({ message: 'Route code is required' })
      .trim()
      .min(1, 'Route code cannot be empty')
      .transform((val) => val.trim().toUpperCase()),

    driverId: objectIdSchema,

    vehicleId: objectIdSchema,

    deliveryIds: z
      .array(objectIdSchema, { message: 'Delivery IDs are required' })
      .min(1, 'At least one delivery must be selected')
      .refine((ids) => new Set(ids).size === ids.length, {
        message: 'Duplicate delivery IDs are not allowed in a route.',
      }),
  })
  .strict();

export const reorderRouteStopsSchema = z
  .object({
    deliveryIds: z
      .array(objectIdSchema, { message: 'Ordered delivery IDs are required' })
      .min(1, 'At least one delivery ID must be provided')
      .refine((ids) => new Set(ids).size === ids.length, {
        message: 'Duplicate delivery IDs are not allowed.',
      }),
  })
  .strict();

export const routeParamsSchema = z.object({
  id: objectIdSchema,
});

export const completeRouteStopParamsSchema = z.object({
  id: objectIdSchema,
  deliveryId: objectIdSchema,
});

export const skipRouteStopSchema = z
  .object({
    reason: z.string().trim().max(300, 'Skip reason must be 300 characters or fewer').optional(),
  })
  .strict()
  .optional();

export const cancelRouteSchema = z
  .object({
    reason: z.string().trim().max(300, 'Cancellation reason must be 300 characters or fewer').optional(),
  })
  .strict()
  .optional();

export type CreateRouteDTO = z.infer<typeof createRouteSchema>;
export type ReorderRouteStopsDTO = z.infer<typeof reorderRouteStopsSchema>;
export type RouteParamsDTO = z.infer<typeof routeParamsSchema>;
export type CompleteRouteStopParamsDTO = z.infer<typeof completeRouteStopParamsSchema>;
export type SkipRouteStopDTO = z.infer<typeof skipRouteStopSchema>;
export type CancelRouteDTO = z.infer<typeof cancelRouteSchema>;
