import { z } from 'zod';

export const analyticsRangeEnum = z.enum(['7d', '30d', '90d', 'all'], {
  message: "Range must be one of: '7d', '30d', '90d', 'all'",
});

export const analyticsQuerySchema = z.object({
  range: analyticsRangeEnum.optional().default('30d'),
});

export type AnalyticsRange = z.infer<typeof analyticsRangeEnum>;
export type AnalyticsQueryDTO = z.infer<typeof analyticsQuerySchema>;
