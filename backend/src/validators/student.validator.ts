import { z } from 'zod';
import { baseReportFilterQuerySchema, objectIdSchema } from './common.validator';

const observationItemSchema = z.object({
  timestamp: z.string().trim().min(1).max(40),
  note: z.string().trim().min(1, 'Observation note cannot be empty').max(1000),
  metric: z.string().trim().max(200).optional(),
});

const measurementItemSchema = z.object({
  trialIndex: z.coerce.number().int().min(1).max(1000),
  inputs: z.record(z.unknown()).default({}),
  outputs: z.record(z.unknown()).default({}),
});

const answerItemSchema = z.object({
  question: z.string().trim().min(1).max(500),
  answer: z.string().trim().max(2000),
});

export const startSubmissionSchema = z.object({
  experimentId: objectIdSchema,
  assignmentId: objectIdSchema.nullable().optional(),
});

export const updateSubmissionDraftSchema = z
  .object({
    observations: z.array(observationItemSchema).max(200).optional(),
    measurements: z.array(measurementItemSchema).max(200).optional(),
    answers: z.array(answerItemSchema).max(50).optional(),
    conclusion: z.string().trim().max(3000).optional(),
    durationMinutes: z.coerce.number().int().min(0).max(600).optional(),
  })
  .refine((data) => Object.keys(data).length > 0, {
    message: 'At least one submission field must be provided',
  });

export const submitExperimentSchema = z.object({
  observations: z.array(observationItemSchema).min(1, 'Record at least one observation before submitting'),
  measurements: z.array(measurementItemSchema).max(200).optional().default([]),
  answers: z.array(answerItemSchema).max(50).optional().default([]),
  conclusion: z
    .string()
    .trim()
    .min(10, 'Please write a brief conclusion (at least 10 characters)')
    .max(3000),
  durationMinutes: z.coerce.number().int().min(1).max(600).optional().default(15),
});

export const listStudentSubmissionsQuerySchema = z.object({
  status: z
    .enum(['in_progress', 'submitted', 'completed', 'reviewed', 'graded'])
    .optional(),
  subject: z.enum(['physics', 'chemistry', 'biology']).optional(),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(10),
});

export const studentReportsQuerySchema = baseReportFilterQuerySchema;

export type StartSubmissionInput = z.infer<typeof startSubmissionSchema>;
export type UpdateSubmissionDraftInput = z.infer<typeof updateSubmissionDraftSchema>;
export type SubmitExperimentInput = z.infer<typeof submitExperimentSchema>;
export type ListStudentSubmissionsQueryInput = z.infer<typeof listStudentSubmissionsQuerySchema>;
export type StudentReportsQueryInput = z.infer<typeof studentReportsQuerySchema>;
