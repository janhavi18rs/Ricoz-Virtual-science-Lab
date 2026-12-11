import { z } from 'zod';

export const objectIdSchema = z
  .string()
  .trim()
  .regex(/^[a-fA-F0-9]{24}$/, 'Invalid MongoDB ObjectId format');

export const idParamSchema = z.object({
  id: objectIdSchema,
});

export const schoolIdParamSchema = z.object({
  schoolId: objectIdSchema,
});

export const isoDateQuerySchema = z
  .string()
  .trim()
  .refine((val) => !Number.isNaN(new Date(val).getTime()), 'Invalid date format')
  .optional();

export const baseReportFilterQuerySchema = z.object({
  classId: objectIdSchema.optional(),
  subject: z.enum(['physics', 'chemistry', 'biology']).optional(),
  startDate: isoDateQuerySchema,
  endDate: isoDateQuerySchema,
});

export type BaseReportFilterQueryInput = z.infer<typeof baseReportFilterQuerySchema>;
