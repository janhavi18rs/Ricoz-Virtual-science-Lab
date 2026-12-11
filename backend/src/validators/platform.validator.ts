import { z } from 'zod';
import { isoDateQuerySchema, objectIdSchema } from './common.validator';
import { experimentSubjectEnum } from './experiment.validator';

export const analyticsUsageQuerySchema = z.object({
  days: z.coerce.number().int().min(7).max(365).default(30),
  subject: experimentSubjectEnum.optional(),
  schoolId: objectIdSchema.optional(),
  startDate: isoDateQuerySchema,
  endDate: isoDateQuerySchema,
});

export const listAuditLogsQuerySchema = z.object({
  search: z.string().trim().max(80).optional(),
  action: z.string().trim().max(80).optional(),
  targetType: z.enum(['school', 'user', 'experiment', 'settings']).optional(),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(15),
});

export const updatePlatformSettingsSchema = z
  .object({
    platformName: z.string().trim().min(2).max(120).optional(),
    supportEmail: z.string().trim().toLowerCase().email().optional(),
    maintenanceMode: z.boolean().optional(),
    allowSelfExploration: z.boolean().optional(),
    requireContentReviewBeforePublish: z.boolean().optional(),
    enabledSubjects: z.array(experimentSubjectEnum).min(1).optional(),
    defaultSchoolQuotas: z
      .object({
        maxStudents: z.coerce.number().int().min(1).max(100000),
        maxTeachers: z.coerce.number().int().min(1).max(10000),
      })
      .optional(),
    adminPermissions: z
      .object({
        allowSchoolAdminUserCreation: z.boolean(),
        allowSchoolAdminInvites: z.boolean(),
        allowTeacherCustomInstructions: z.boolean(),
        allowStudentExportReports: z.boolean(),
      })
      .optional(),
  })
  .refine((data) => Object.keys(data).length > 0, {
    message: 'At least one settings field must be provided',
  });

export type AnalyticsUsageQueryInput = z.infer<typeof analyticsUsageQuerySchema>;
export type ListAuditLogsQueryInput = z.infer<typeof listAuditLogsQuerySchema>;
export type UpdatePlatformSettingsInput = z.infer<typeof updatePlatformSettingsSchema>;
