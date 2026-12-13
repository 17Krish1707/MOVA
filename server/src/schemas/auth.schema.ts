import { z } from 'zod';

export const userRoleEnum = z.enum(['admin', 'dispatcher', 'demo', 'viewer'], {
  message: "Role must be 'admin', 'dispatcher', 'demo', or 'viewer'",
});

export const passwordStrengthSchema = z
  .string({ message: 'Password is required' })
  .min(8, 'Password must be at least 8 characters long')
  .max(128, 'Password cannot exceed 128 characters')
  .regex(/[a-z]/, 'Password must contain at least one lowercase letter')
  .regex(/[A-Z]/, 'Password must contain at least one uppercase letter')
  .regex(/[0-9]/, 'Password must contain at least one digit');

export const loginSchema = z
  .object({
    email: z
      .string({ message: 'Email is required' })
      .trim()
      .email('Please provide a valid email address'),
    password: z
      .string({ message: 'Password is required' })
      .min(1, 'Password is required')
      .max(128, 'Invalid credentials'),
  })
  .strict();

export const createUserSchema = z
  .object({
    email: z
      .string({ message: 'Email is required' })
      .trim()
      .email('Please provide a valid email address'),
    password: passwordStrengthSchema,
    role: userRoleEnum.default('dispatcher'),
    isActive: z.boolean().optional(),
  })
  .strict();

export const updateUserSchema = z
  .object({
    role: userRoleEnum.optional(),
    isActive: z.boolean().optional(),
    password: passwordStrengthSchema.optional(),
  })
  .strict()
  .refine((data) => Object.keys(data).length > 0, {
    message: 'Update payload cannot be empty. Provide at least one field to update.',
  });

export const userParamsSchema = z.object({
  id: z
    .string({ message: 'User ID is required' })
    .regex(
      /^[0-9a-fA-F]{24}$/,
      'Invalid user ID format. Must be a 24-character hexadecimal ObjectId.'
    ),
});
