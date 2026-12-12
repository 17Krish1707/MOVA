import { z } from 'zod';

/**
 * Zod enum for allowed driver statuses.
 */
export const driverStatusEnum = z.enum(
  ['available', 'on_delivery', 'resting', 'offline'],
  {
    message: "Status must be one of: 'available', 'on_delivery', 'resting', 'offline'",
  }
);

const isValidHttpUrl = (val: string): boolean => {
  try {
    const parsed = new URL(val);
    return parsed.protocol === 'http:' || parsed.protocol === 'https:';
  } catch {
    return false;
  }
};

/**
 * Base plain Zod object schema for driver fields (no refinements or defaults).
 */
const driverObjectSchema = z
  .object({
    name: z
      .string({ message: 'Driver name is required' })
      .trim()
      .min(1, 'Driver name cannot be empty'),

    phone: z
      .string({ message: 'Phone number is required' })
      .trim()
      .min(5, 'Phone number must be at least 5 characters'),

    avatar: z
      .string()
      .trim()
      .refine((val) => val === '' || isValidHttpUrl(val), {
        message: 'Avatar must be a valid http:// or https:// URL',
      })
      .optional(),

    status: driverStatusEnum.optional(),

    vehicleId: z.string().trim().optional(),

    vehiclePlate: z
      .string({ message: 'Vehicle plate is required' })
      .trim()
      .min(1, 'Vehicle plate cannot be empty')
      .transform((val) => val.trim().toUpperCase()),

    rating: z
      .number({ message: 'Rating must be a number' })
      .min(0, 'Rating cannot be less than 0')
      .max(5, 'Rating cannot exceed 5')
      .optional(),

    batteryPercent: z
      .number({ message: 'Battery percent must be a number' })
      .min(0, 'Battery percent cannot be less than 0')
      .max(100, 'Battery percent cannot exceed 100')
      .optional(),

    currentLocationName: z
      .string({ message: 'Current location is required' })
      .trim()
      .min(1, 'Current location cannot be empty'),

    isActive: z.boolean().optional(),
  })
  .strict();

/**
 * Schema for validating POST /api/drivers request body.
 */
export const createDriverSchema = driverObjectSchema.refine(
  (data) => !(data.isActive === false && data.status !== undefined && data.status !== 'offline'),
  {
    message: "Inactive drivers must have status 'offline'.",
    path: ['status'],
  }
);

/**
 * Schema for validating PATCH /api/drivers/:id request body.
 * All fields are optional, but at least one valid field must be provided.
 */
export const updateDriverSchema = driverObjectSchema
  .partial()
  .strict()
  .refine(
    (data) => Object.keys(data).length > 0,
    {
      message: 'Update payload cannot be empty. Please provide at least one field to update.',
    }
  );

/**
 * Schema for validating route parameters like /api/drivers/:id
 */
export const driverParamsSchema = z.object({
  id: z
    .string({ message: 'Driver ID is required' })
    .regex(/^[0-9a-fA-F]{24}$/, 'Invalid driver ID format. Must be a 24-character hexadecimal ObjectId.'),
});

export type CreateDriverDTO = z.infer<typeof createDriverSchema>;
export type UpdateDriverDTO = z.infer<typeof updateDriverSchema>;
export type DriverParamsDTO = z.infer<typeof driverParamsSchema>;
