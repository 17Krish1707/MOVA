import { z } from 'zod';

export const incidentCategoryEnum = z.enum(
  [
    'Traffic Delay',
    'Customer Unavailable',
    'Vehicle Malfunction',
    'Address Error',
  ],
  {
    message:
      "Type must be one of: 'Traffic Delay', 'Customer Unavailable', 'Vehicle Malfunction', 'Address Error'",
  }
);

export const incidentSeverityEnum = z.enum(['low', 'medium', 'high'], {
  message: "Severity must be one of: 'low', 'medium', 'high'",
});

/**
 * Base plain Zod object schema for incident fields (strict: rejects unknown/status fields).
 */
const incidentObjectSchema = z
  .object({
    deliveryId: z
      .string()
      .regex(/^[0-9a-fA-F]{24}$/, 'Invalid delivery ID format. Must be a 24-character hexadecimal ObjectId.')
      .nullable()
      .optional(),

    routeId: z
      .string()
      .regex(/^[0-9a-fA-F]{24}$/, 'Invalid route ID format. Must be a 24-character hexadecimal ObjectId.')
      .nullable()
      .optional(),

    estimatedDelayMinutes: z
      .number({ message: 'Estimated delay must be a number of minutes' })
      .int('Estimated delay must be a whole number of minutes')
      .min(0, 'Estimated delay cannot be negative')
      .max(1440, 'Estimated delay cannot exceed 1440 minutes (24 hours)')
      .optional(),

    type: incidentCategoryEnum,

    severity: incidentSeverityEnum,

    description: z
      .string({ message: 'Incident description is required' })
      .trim()
      .min(3, 'Description must be at least 3 characters'),
  })
  .strict();

/**
 * Schema for validating POST /api/incidents request body.
 */
export const createIncidentSchema = incidentObjectSchema.refine(
  (data) => !(data.deliveryId && data.routeId),
  {
    message: 'Specify either a delivery or a route, not both.',
    path: ['routeId'],
  }
);

/**
 * Schema for validating PATCH /api/incidents/:id request body.
 * Only allows updating open incident metadata.
 */
export const updateIncidentSchema = incidentObjectSchema
  .partial()
  .strict()
  .refine((data) => Object.keys(data).length > 0, {
    message: 'Update payload cannot be empty. Please provide at least one field to update.',
  })
  .refine((data) => !(data.deliveryId && data.routeId), {
    message: 'Specify either a delivery or a route, not both.',
    path: ['routeId'],
  });

/**
 * Schema for validating PATCH /api/incidents/:id/resolve request body.
 */
export const resolveIncidentSchema = z
  .object({
    resolutionNotes: z.string().trim().optional(),
  })
  .strict()
  .optional();

/**
 * Schema for validating route parameters like /api/incidents/:id
 */
export const incidentParamsSchema = z.object({
  id: z
    .string({ message: 'Incident ID is required' })
    .regex(/^[0-9a-fA-F]{24}$/, 'Invalid incident ID format. Must be a 24-character hexadecimal ObjectId.'),
});

export type CreateIncidentDTO = z.infer<typeof createIncidentSchema>;
export type UpdateIncidentDTO = z.infer<typeof updateIncidentSchema>;
export type ResolveIncidentDTO = z.infer<typeof resolveIncidentSchema>;
export type IncidentParamsDTO = z.infer<typeof incidentParamsSchema>;
