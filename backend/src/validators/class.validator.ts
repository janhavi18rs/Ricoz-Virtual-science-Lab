import { z } from 'zod';
import { objectIdSchema } from './common.validator';

export const classSubjectEnum = z.enum([
  'physics',
  'chemistry',
  'biology',
  'general_science',
]);

export const createClassSchema = z.object({
  name: z.string().trim().min(2, 'Class name must be at least 2 characters').max(120),
  code: z.string().trim().toUpperCase().max(30).optional(),
  subject: classSubjectEnum,
  gradeLevel: z.string().trim().min(1, 'Grade level is required').max(40),
  academicYear: z.string().trim().min(4).max(30).default('2026-2027'),
  description: z.string().trim().max(400).optional(),
  teacherIds: z.array(objectIdSchema).optional().default([]),
  studentIds: z.array(objectIdSchema).optional().default([]),
});

export const updateClassSchema = z
  .object({
    name: z.string().trim().min(2).max(120).optional(),
    code: z.string().trim().toUpperCase().max(30).optional(),
    subject: classSubjectEnum.optional(),
    gradeLevel: z.string().trim().min(1).max(40).optional(),
    academicYear: z.string().trim().min(4).max(30).optional(),
    description: z.string().trim().max(400).optional(),
    isArchived: z.boolean().optional(),
  })
  .refine((data) => Object.keys(data).length > 0, {
    message: 'At least one field must be provided for update',
  });

export const listClassesQuerySchema = z.object({
  search: z.string().trim().max(80).optional(),
  subject: classSubjectEnum.optional(),
  gradeLevel: z.string().trim().max(40).optional(),
  isArchived: z
    .enum(['true', 'false'])
    .transform((v) => v === 'true')
    .optional(),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(10),
});

export const assignTeachersSchema = z.object({
  teacherIds: z.array(objectIdSchema),
});

export const addStudentsSchema = z.object({
  studentIds: z.array(objectIdSchema).min(1, 'Select at least one student'),
});

export const classStudentParamsSchema = z.object({
  id: objectIdSchema,
  studentId: objectIdSchema,
});

export type CreateClassInput = z.infer<typeof createClassSchema>;
export type UpdateClassInput = z.infer<typeof updateClassSchema>;
export type ListClassesQueryInput = z.infer<typeof listClassesQuerySchema>;
