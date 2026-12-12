import { z } from 'zod';

/**
 * Zod enum for allowed vehicle types.
 */
export const vehicleTypeEnum = z.enum(
  ['Electric Van', 'Cargo Bike', 'EV Truck', 'Standard Van'],
  {
    message: "Type must be one of: 'Electric Van', 'Cargo Bike', 'EV Truck', 'Standard Van'",
  }
);

/**
 * Zod enum for allowed vehicle statuses.
 */
export const vehicleStatusEnum = z.enum(
  ['active', 'maintenance', 'idle'],
  {
    message: "Status must be one of: 'active', 'maintenance', 'idle'",
  }
);

/**
 * Base plain Zod object schema for vehicle fields (no refinements or defaults).
 */
const vehicleObjectSchema = z
  .object({
    plateNumber: z
      .string({ message: 'Plate number is required' })
      .trim()
      .min(1, 'Plate number cannot be empty')
      .transform((val) => val.trim().toUpperCase()),

    type: vehicleTypeEnum,

    capacityKg: z
      .number({ message: 'Payload capacity (kg) is required' })
      .min(1, 'Payload capacity must be at least 1 kg'),

    fuelOrBatteryPercent: z
      .number({ message: 'Charge/fuel percentage must be a number' })
      .min(0, 'Charge/fuel percentage cannot be less than 0')
      .max(100, 'Charge/fuel percentage cannot exceed 100')
      .optional(),

    status: vehicleStatusEnum.optional(),

    assignedDriverName: z.string().trim().nullable().optional(),

    isActive: z.boolean().optional(),
  })
  .strict();

/**
 * Schema for validating POST /api/vehicles request body.
 */
export const createVehicleSchema = vehicleObjectSchema.refine(
  (data) => !(data.isActive === false && data.status === 'active'),
  {
    message: "Inactive vehicles cannot have status 'active'.",
    path: ['status'],
  }
);

/**
 * Schema for validating PATCH /api/vehicles/:id request body.
 * All fields are optional, but at least one valid field must be provided.
 */
export const updateVehicleSchema = vehicleObjectSchema
  .partial()
  .strict()
  .refine(
    (data) => Object.keys(data).length > 0,
    {
      message: 'Update payload cannot be empty. Please provide at least one field to update.',
    }
  );

/**
 * Schema for validating route parameters like /api/vehicles/:id
 */
export const vehicleParamsSchema = z.object({
  id: z
    .string({ message: 'Vehicle ID is required' })
    .regex(/^[0-9a-fA-F]{24}$/, 'Invalid vehicle ID format. Must be a 24-character hexadecimal ObjectId.'),
});

export type CreateVehicleDTO = z.infer<typeof createVehicleSchema>;
export type UpdateVehicleDTO = z.infer<typeof updateVehicleSchema>;
export type VehicleParamsDTO = z.infer<typeof vehicleParamsSchema>;
