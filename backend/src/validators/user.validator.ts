import { z } from 'zod';
import { passwordPolicySchema } from './auth.validator';
import { objectIdSchema } from './common.validator';

export const userRoleEnum = z.enum(['student', 'teacher', 'school_admin', 'platform_admin']);
export const userStatusEnum = z.enum(['invited', 'active', 'deactivated']);

export const createUserSchema = z.object({
  email: z.string().trim().toLowerCase().email('Valid email address is required'),
  firstName: z.string().trim().min(1, 'First name is required').max(60),
  lastName: z.string().trim().min(1, 'Last name is required').max(60),
  role: userRoleEnum,
  schoolId: objectIdSchema.nullable().optional(),
  password: passwordPolicySchema.optional(),
  gradeOrSubject: z.string().trim().max(80).optional(),
});

export const updateUserByAdminSchema = z
  .object({
    firstName: z.string().trim().min(1).max(60).optional(),
    lastName: z.string().trim().min(1).max(60).optional(),
    role: userRoleEnum.optional(),
    schoolId: objectIdSchema.nullable().optional(),
    gradeOrSubject: z.string().trim().max(80).optional(),
    bio: z.string().trim().max(300).optional(),
  })
  .refine((data) => Object.keys(data).length > 0, {
    message: 'At least one field must be provided for update',
  });

export const updateUserStatusSchema = z.object({
  status: z.enum(['active', 'deactivated']),
});

export const updateOwnProfileSchema = z
  .object({
    firstName: z.string().trim().min(1).max(60).optional(),
    lastName: z.string().trim().min(1).max(60).optional(),
    bio: z.string().trim().max(300).optional(),
    gradeOrSubject: z.string().trim().max(80).optional(),
  })
  .strict()
  .refine((data) => Object.keys(data).length > 0, {
    message: 'At least one permitted profile field must be provided',
  });

export const listUsersQuerySchema = z.object({
  role: userRoleEnum.optional(),
  status: userStatusEnum.optional(),
  schoolId: objectIdSchema.optional(),
  search: z.string().trim().max(80).optional(),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
});

export type CreateUserInput = z.infer<typeof createUserSchema>;
export type UpdateUserByAdminInput = z.infer<typeof updateUserByAdminSchema>;
export type UpdateUserStatusInput = z.infer<typeof updateUserStatusSchema>;
export type UpdateOwnProfileInput = z.infer<typeof updateOwnProfileSchema>;
export type ListUsersQueryInput = z.infer<typeof listUsersQuerySchema>;
