import { z } from 'zod';

export const experimentSubjectEnum = z.enum(['physics', 'chemistry', 'biology']);
export const experimentStatusEnum = z.enum(['draft', 'in_review', 'published', 'archived']);
export const experimentReviewStatusEnum = z.enum([
  'pending_review',
  'approved',
  'changes_requested',
]);
export const experimentDifficultyEnum = z.enum(['beginner', 'intermediate', 'advanced']);

export const simulationControlConfigSchema = z.object({
  key: z.string().trim().min(1).max(60),
  label: z.string().trim().min(1).max(120),
  type: z.enum(['slider', 'toggle', 'select', 'button']),
  unit: z.string().trim().max(30).optional(),
  min: z.number().optional(),
  max: z.number().optional(),
  step: z.number().optional(),
  defaultValue: z.union([z.string(), z.number(), z.boolean()]).optional(),
  options: z
    .array(
      z.object({
        label: z.string().trim().min(1).max(120),
        value: z.union([z.string(), z.number()]),
      })
    )
    .optional(),
  actionKey: z.string().trim().max(60).optional(),
  actionPayload: z.record(z.unknown()).optional(),
});

export const simulationConfigSchema = z.object({
  visualType: z.string().trim().min(1).max(60),
  timeMode: z.enum(['continuous', 'step']).default('continuous'),
  controls: z.array(simulationControlConfigSchema).default([]),
  outputs: z
    .array(
      z.object({
        key: z.string().trim().min(1).max(60),
        label: z.string().trim().min(1).max(120),
        unit: z.string().trim().max(30).optional(),
        precision: z.number().int().min(0).max(6).optional(),
      })
    )
    .default([]),
  chart: z
    .object({
      title: z.string().trim().min(1).max(120),
      xKey: z.string().trim().min(1).max(60),
      xLabel: z.string().trim().min(1).max(80),
      yKey: z.string().trim().min(1).max(60),
      yLabel: z.string().trim().min(1).max(80),
    })
    .optional(),
  defaultParameters: z.record(z.union([z.string(), z.number(), z.boolean()])).default({}),
});

export const createExperimentSchema = z.object({
  title: z.string().trim().min(3, 'Title must be at least 3 characters').max(140),
  slug: z
    .string()
    .trim()
    .toLowerCase()
    .min(3)
    .max(120)
    .regex(/^[a-z0-9-]+$/, 'Slug may only contain lowercase letters, numbers, and hyphens')
    .optional(),
  subject: experimentSubjectEnum,
  topic: z.string().trim().max(80).optional().default('General'),
  gradeLevels: z.array(z.string().trim().min(1).max(40)).min(1).default(['Grade 9', 'Grade 10']),
  difficulty: experimentDifficultyEnum.optional().default('intermediate'),
  estimatedDurationMinutes: z.coerce.number().int().min(5).max(180).optional().default(30),
  simulationKey: z.string().trim().min(2).max(80),
  simulationConfig: simulationConfigSchema.optional(),
  summary: z.string().trim().min(10, 'Summary must be at least 10 characters').max(400),
  description: z.string().trim().min(20, 'Description must be at least 20 characters').max(5000),
  theory: z.string().trim().max(5000).optional().default(''),
  prerequisites: z.array(z.string().trim().min(1).max(300)).optional().default([]),
  learningObjectives: z.array(z.string().trim().min(2).max(300)).default([]),
  safetyInstructions: z.array(z.string().trim().min(2).max(300)).default([]),
  procedureSteps: z.array(z.string().trim().min(2).max(500)).default([]),
  questions: z
    .array(
      z.object({
        id: z.string().trim().min(1).max(60),
        prompt: z.string().trim().min(2).max(500),
        hint: z.string().trim().max(300).optional(),
      })
    )
    .optional()
    .default([]),
});

export const updateExperimentSchema = z
  .object({
    title: z.string().trim().min(3).max(140).optional(),
    subject: experimentSubjectEnum.optional(),
    topic: z.string().trim().max(80).optional(),
    gradeLevels: z.array(z.string().trim().min(1).max(40)).min(1).optional(),
    difficulty: experimentDifficultyEnum.optional(),
    estimatedDurationMinutes: z.coerce.number().int().min(5).max(180).optional(),
    simulationKey: z.string().trim().min(2).max(80).optional(),
    simulationConfig: simulationConfigSchema.optional(),
    summary: z.string().trim().min(10).max(400).optional(),
    description: z.string().trim().min(20).max(5000).optional(),
    theory: z.string().trim().max(5000).optional(),
    prerequisites: z.array(z.string().trim().min(1).max(300)).optional(),
    learningObjectives: z.array(z.string().trim().min(2).max(300)).optional(),
    safetyInstructions: z.array(z.string().trim().min(2).max(300)).optional(),
    procedureSteps: z.array(z.string().trim().min(2).max(500)).optional(),
    questions: z
      .array(
        z.object({
          id: z.string().trim().min(1).max(60),
          prompt: z.string().trim().min(2).max(500),
          hint: z.string().trim().max(300).optional(),
        })
      )
      .optional(),
  })
  .refine((data) => Object.keys(data).length > 0, {
    message: 'At least one field must be provided for update',
  });

export const reviewExperimentSchema = z.object({
  reviewStatus: experimentReviewStatusEnum,
  reviewNotes: z.string().trim().max(1000).optional(),
  reviewChecklist: z
    .object({
      formulasVerified: z.boolean(),
      safetyVerified: z.boolean(),
      objectivesAligned: z.boolean(),
    })
    .optional(),
});

export const updateExperimentStatusSchema = z.object({
  status: experimentStatusEnum,
});

export const listExperimentsQuerySchema = z.object({
  search: z.string().trim().max(80).optional(),
  subject: experimentSubjectEnum.optional(),
  topic: z.string().trim().max(80).optional(),
  gradeLevel: z.string().trim().max(40).optional(),
  status: experimentStatusEnum.optional(),
  reviewStatus: experimentReviewStatusEnum.optional(),
  difficulty: experimentDifficultyEnum.optional(),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(10),
});

export type CreateExperimentInput = z.infer<typeof createExperimentSchema>;
export type UpdateExperimentInput = z.infer<typeof updateExperimentSchema>;
export type ReviewExperimentInput = z.infer<typeof reviewExperimentSchema>;
export type UpdateExperimentStatusInput = z.infer<typeof updateExperimentStatusSchema>;
export type ListExperimentsQueryInput = z.infer<typeof listExperimentsQuerySchema>;
