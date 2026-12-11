import { z } from 'zod';
import { baseReportFilterQuerySchema, objectIdSchema } from './common.validator';
import { experimentSubjectEnum } from './experiment.validator';

export const assignUserClassesSchema = z.object({
  classIds: z.array(objectIdSchema),
});

export const updateSchoolSettingsSchema = z
  .object({
    name: z.string().trim().min(2).max(120).optional(),
    contactEmail: z.string().trim().toLowerCase().email().optional(),
    country: z.string().trim().max(80).optional(),
    phone: z.string().trim().max(40).optional(),
    address: z.string().trim().max(250).optional(),
    description: z.string().trim().max(500).optional(),
    settings: z
      .object({
        allowStudentSelfExploration: z.boolean().optional(),
        requireTeacherApprovalForLateSubmissions: z.boolean().optional(),
        defaultAcademicYear: z.string().trim().min(4).max(30).optional(),
        enabledSubjects: z.array(experimentSubjectEnum).min(1).optional(),
      })
      .strict()
      .optional(),
  })
  .strict()
  .refine((data) => Object.keys(data).length > 0, {
    message: 'At least one permitted school field must be provided',
  });

export const schoolReportsQuerySchema = baseReportFilterQuerySchema;

export type UpdateSchoolSettingsInput = z.infer<typeof updateSchoolSettingsSchema>;
export type AssignUserClassesInput = z.infer<typeof assignUserClassesSchema>;
export type SchoolReportsQueryInput = z.infer<typeof schoolReportsQuerySchema>;
