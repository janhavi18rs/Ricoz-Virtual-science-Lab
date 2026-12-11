import { z } from 'zod';

export const healthQuerySchema = z.object({
  probe: z.enum(['ping', 'write']).optional().default('ping'),
});

export const healthValidationSampleSchema = z.object({
  clientName: z.string().trim().min(2, 'clientName must be at least 2 characters').max(80),
  subject: z.enum(['physics', 'chemistry', 'biology']).optional(),
});

export type HealthQueryInput = z.infer<typeof healthQuerySchema>;
export type HealthValidationSampleInput = z.infer<typeof healthValidationSampleSchema>;
