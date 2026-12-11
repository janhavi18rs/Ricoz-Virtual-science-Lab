import { z } from 'zod';

export const schoolStatusEnum = z.enum([
  'pending',
  'active',
  'deactivated',
  'suspended',
  'trial',
]);

export const subscriptionTierEnum = z.enum(['free', 'standard', 'enterprise']);

export const createSchoolSchema = z.object({
  name: z.string().trim().min(2, 'School name must be at least 2 characters').max(120),
  code: z
    .string()
    .trim()
    .toLowerCase()
    .min(2)
    .max(60)
    .regex(/^[a-z0-9-]+$/, 'School code may only contain lowercase letters, numbers, and hyphens'),
  contactEmail: z.string().trim().toLowerCase().email('Valid contact email is required'),
  country: z.string().trim().max(80).optional(),
  status: schoolStatusEnum.optional().default('active'),
  subscriptionTier: subscriptionTierEnum.optional().default('standard'),
  maxStudents: z.coerce.number().int().min(1).max(100000).optional().default(500),
  maxTeachers: z.coerce.number().int().min(1).max(10000).optional().default(50),
});

export const updateSchoolSchema = z
  .object({
    name: z.string().trim().min(2).max(120).optional(),
    contactEmail: z.string().trim().toLowerCase().email().optional(),
    country: z.string().trim().max(80).optional(),
    status: schoolStatusEnum.optional(),
    subscriptionTier: subscriptionTierEnum.optional(),
    maxStudents: z.coerce.number().int().min(1).max(100000).optional(),
    maxTeachers: z.coerce.number().int().min(1).max(10000).optional(),
  })
  .refine((data) => Object.keys(data).length > 0, {
    message: 'At least one field must be provided for update',
  });

export const updateSchoolStatusSchema = z.object({
  status: schoolStatusEnum,
});

export const listSchoolsQuerySchema = z.object({
  search: z.string().trim().max(80).optional(),
  status: schoolStatusEnum.optional(),
  subscriptionTier: subscriptionTierEnum.optional(),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(10),
});

export type CreateSchoolInput = z.infer<typeof createSchoolSchema>;
export type UpdateSchoolInput = z.infer<typeof updateSchoolSchema>;
export type UpdateSchoolStatusInput = z.infer<typeof updateSchoolStatusSchema>;
export type ListSchoolsQueryInput = z.infer<typeof listSchoolsQuerySchema>;
