import { z } from 'zod';
import { objectIdSchema } from './common.validator';

export const createAssignmentSchema = z.object({
  classId: objectIdSchema,
  experimentId: objectIdSchema,
  title: z.string().trim().min(2, 'Assignment title is required').max(140),
  instructions: z.string().trim().max(2000).optional(),
  dueDate: z.string().datetime({ offset: true }).or(z.string().regex(/^\d{4}-\d{2}-\d{2}/)).nullable().optional(),
  maxScore: z.coerce.number().int().min(1).max(1000).optional().default(100),
});

export const updateAssignmentSchema = z
  .object({
    title: z.string().trim().min(2).max(140).optional(),
    instructions: z.string().trim().max(2000).optional(),
    dueDate: z
      .string()
      .datetime({ offset: true })
      .or(z.string().regex(/^\d{4}-\d{2}-\d{2}/))
      .nullable()
      .optional(),
    maxScore: z.coerce.number().int().min(1).max(1000).optional(),
    status: z.enum(['active', 'closed']).optional(),
  })
  .refine((data) => Object.keys(data).length > 0, {
    message: 'At least one field must be provided for update',
  });

export const listAssignmentsQuerySchema = z.object({
  classId: objectIdSchema.optional(),
  status: z.enum(['active', 'closed']).optional(),
  search: z.string().trim().max(80).optional(),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(10),
});

export const teacherProgressQuerySchema = z.object({
  classId: objectIdSchema.optional(),
  assignmentId: objectIdSchema.optional(),
  progressState: z
    .enum(['not_started', 'in_progress', 'submitted', 'reviewed', 'overdue'])
    .optional(),
  search: z.string().trim().max(80).optional(),
});

export const listSubmissionsQuerySchema = z.object({
  classId: objectIdSchema.optional(),
  assignmentId: objectIdSchema.optional(),
  status: z
    .enum(['in_progress', 'submitted', 'completed', 'reviewed', 'graded'])
    .optional(),
  search: z.string().trim().max(80).optional(),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(10),
});

export const reviewSubmissionSchema = z.object({
  teacherFeedback: z
    .string()
    .trim()
    .min(2, 'Please provide constructive feedback before marking as reviewed')
    .max(2000),
  score: z.coerce.number().min(0).max(100).nullable().optional(),
  markAs: z.enum(['reviewed', 'graded']).optional().default('reviewed'),
});

export const teacherReportsQuerySchema = z.object({
  classId: objectIdSchema.optional(),
  subject: z.enum(['physics', 'chemistry', 'biology']).optional(),
  startDate: z
    .string()
    .trim()
    .refine((val) => !Number.isNaN(new Date(val).getTime()), 'Invalid startDate')
    .optional(),
  endDate: z
    .string()
    .trim()
    .refine((val) => !Number.isNaN(new Date(val).getTime()), 'Invalid endDate')
    .optional(),
});

export type CreateAssignmentInput = z.infer<typeof createAssignmentSchema>;
export type UpdateAssignmentInput = z.infer<typeof updateAssignmentSchema>;
export type ListAssignmentsQueryInput = z.infer<typeof listAssignmentsQuerySchema>;
export type TeacherProgressQueryInput = z.infer<typeof teacherProgressQuerySchema>;
export type ListSubmissionsQueryInput = z.infer<typeof listSubmissionsQuerySchema>;
export type ReviewSubmissionInput = z.infer<typeof reviewSubmissionSchema>;
export type TeacherReportsQueryInput = z.infer<typeof teacherReportsQuerySchema>;
