import { apiRequest, downloadAuthenticatedCsv } from './apiClient';
import {
  AuditLogRecord,
  AuthUser,
  ExperimentDifficulty,
  ExperimentRecord,
  ExperimentReviewStatus,
  ExperimentStatus,
  LabSubject,
  PaginationMeta,
  PlatformOverviewData,
  PlatformSettingsRecord,
  PlatformUsageData,
  SchoolDetailsResponse,
  SchoolRecord,
  SchoolStatus,
  SubscriptionTier,
  UserRole,
  UserStatus,
} from '@/types/api';

function buildQuery(params: Record<string, string | number | undefined>): string {
  const qs = new URLSearchParams();
  for (const [key, val] of Object.entries(params)) {
    if (val !== undefined && val !== '') {
      qs.set(key, String(val));
    }
  }
  const str = qs.toString();
  return str ? `?${str}` : '';
}

// Overview & Analytics
export async function fetchPlatformOverview(): Promise<PlatformOverviewData> {
  const { body } = await apiRequest<PlatformOverviewData>('/platform/analytics/overview', {
    method: 'GET',
    cache: 'no-store',
  });
  return body.data;
}

export async function fetchPlatformUsage(
  params:
    | number
    | {
        days?: number;
        subject?: LabSubject | '';
        schoolId?: string;
        startDate?: string;
        endDate?: string;
      } = 30
): Promise<PlatformUsageData> {
  const queryObj = typeof params === 'number' ? { days: params } : params;
  const { body } = await apiRequest<PlatformUsageData>(
    `/platform/analytics/usage${buildQuery(queryObj)}`,
    {
      method: 'GET',
      cache: 'no-store',
    }
  );
  return body.data;
}

export async function exportPlatformAnalyticsCsv(params: {
  days?: number;
  subject?: LabSubject | '';
  schoolId?: string;
  startDate?: string;
  endDate?: string;
} = {}): Promise<void> {
  return downloadAuthenticatedCsv(
    `/platform/analytics/export${buildQuery(params)}`,
    'platform-analytics.csv'
  );
}

// School Management
export async function fetchSchools(params: {
  search?: string;
  status?: SchoolStatus | '';
  subscriptionTier?: SubscriptionTier | '';
  page?: number;
  limit?: number;
}): Promise<{ schools: SchoolRecord[]; meta: PaginationMeta }> {
  const { body } = await apiRequest<{ schools: SchoolRecord[] }>(
    `/schools${buildQuery(params)}`,
    { method: 'GET', cache: 'no-store' }
  );
  return {
    schools: body.data.schools,
    meta: body.meta as unknown as PaginationMeta,
  };
}

export async function fetchSchoolDetails(id: string): Promise<SchoolDetailsResponse> {
  const { body } = await apiRequest<SchoolDetailsResponse>(`/schools/${id}/details`, {
    method: 'GET',
    cache: 'no-store',
  });
  return body.data;
}

export async function createSchool(payload: {
  name: string;
  code: string;
  contactEmail: string;
  country?: string;
  status?: SchoolStatus;
  subscriptionTier?: SubscriptionTier;
  maxStudents?: number;
  maxTeachers?: number;
}): Promise<SchoolRecord> {
  const { body } = await apiRequest<{ school: SchoolRecord }>('/schools', {
    method: 'POST',
    body: payload,
  });
  return body.data.school;
}

export async function updateSchool(
  id: string,
  payload: {
    name?: string;
    contactEmail?: string;
    country?: string;
    subscriptionTier?: SubscriptionTier;
    maxStudents?: number;
    maxTeachers?: number;
  }
): Promise<SchoolRecord> {
  const { body } = await apiRequest<{ school: SchoolRecord }>(`/schools/${id}`, {
    method: 'PATCH',
    body: payload,
  });
  return body.data.school;
}

export async function updateSchoolStatus(
  id: string,
  status: SchoolStatus
): Promise<SchoolRecord> {
  const { body } = await apiRequest<{ school: SchoolRecord }>(`/schools/${id}/status`, {
    method: 'PATCH',
    body: { status },
  });
  return body.data.school;
}

// User Management
export async function fetchUsers(params: {
  search?: string;
  role?: UserRole | '';
  status?: UserStatus | '';
  schoolId?: string;
  page?: number;
  limit?: number;
}): Promise<{ users: AuthUser[]; meta: PaginationMeta }> {
  const { body } = await apiRequest<{ users: AuthUser[] }>(
    `/users${buildQuery(params)}`,
    { method: 'GET', cache: 'no-store' }
  );
  return {
    users: body.data.users,
    meta: body.meta as unknown as PaginationMeta,
  };
}

export async function fetchUserDetails(id: string): Promise<AuthUser> {
  const { body } = await apiRequest<{ user: AuthUser }>(`/users/${id}`, {
    method: 'GET',
    cache: 'no-store',
  });
  return body.data.user;
}

export async function createOrInviteUser(payload: {
  email: string;
  firstName: string;
  lastName: string;
  role: UserRole;
  schoolId?: string | null;
  password?: string;
  gradeOrSubject?: string;
}): Promise<{ user: AuthUser; inviteToken?: string }> {
  const { body } = await apiRequest<{ user: AuthUser; inviteToken?: string }>('/users', {
    method: 'POST',
    body: payload,
  });
  return body.data;
}

export async function updateUser(
  id: string,
  payload: {
    firstName?: string;
    lastName?: string;
    role?: UserRole;
    schoolId?: string | null;
    gradeOrSubject?: string;
  }
): Promise<AuthUser> {
  const { body } = await apiRequest<{ user: AuthUser }>(`/users/${id}`, {
    method: 'PATCH',
    body: payload,
  });
  return body.data.user;
}

export async function updateUserStatus(
  id: string,
  status: 'active' | 'deactivated'
): Promise<AuthUser> {
  const { body } = await apiRequest<{ user: AuthUser }>(`/users/${id}/status`, {
    method: 'PATCH',
    body: { status },
  });
  return body.data.user;
}

// Experiment & Content Management
export async function fetchExperiments(params: {
  search?: string;
  subject?: LabSubject | '';
  status?: ExperimentStatus | '';
  reviewStatus?: ExperimentReviewStatus | '';
  page?: number;
  limit?: number;
}): Promise<{ experiments: ExperimentRecord[]; meta: PaginationMeta }> {
  const { body } = await apiRequest<{ experiments: ExperimentRecord[] }>(
    `/experiments${buildQuery(params)}`,
    { method: 'GET', cache: 'no-store' }
  );
  return {
    experiments: body.data.experiments,
    meta: body.meta as unknown as PaginationMeta,
  };
}

export async function createExperiment(payload: {
  title: string;
  slug?: string;
  subject: LabSubject;
  gradeLevels: string[];
  difficulty: ExperimentDifficulty;
  estimatedDurationMinutes: number;
  simulationKey: string;
  summary: string;
  description: string;
  learningObjectives: string[];
  safetyInstructions: string[];
  procedureSteps: string[];
}): Promise<ExperimentRecord> {
  const { body } = await apiRequest<{ experiment: ExperimentRecord }>('/experiments', {
    method: 'POST',
    body: payload,
  });
  return body.data.experiment;
}

export async function updateExperiment(
  id: string,
  payload: Partial<{
    title: string;
    subject: LabSubject;
    gradeLevels: string[];
    difficulty: ExperimentDifficulty;
    estimatedDurationMinutes: number;
    simulationKey: string;
    summary: string;
    description: string;
    learningObjectives: string[];
    safetyInstructions: string[];
    procedureSteps: string[];
  }>
): Promise<ExperimentRecord> {
  const { body } = await apiRequest<{ experiment: ExperimentRecord }>(`/experiments/${id}`, {
    method: 'PATCH',
    body: payload,
  });
  return body.data.experiment;
}

export async function reviewExperimentContent(
  id: string,
  payload: {
    reviewStatus: ExperimentReviewStatus;
    reviewNotes?: string;
    reviewChecklist?: {
      formulasVerified: boolean;
      safetyVerified: boolean;
      objectivesAligned: boolean;
    };
  }
): Promise<ExperimentRecord> {
  const { body } = await apiRequest<{ experiment: ExperimentRecord }>(
    `/experiments/${id}/review`,
    {
      method: 'PATCH',
      body: payload,
    }
  );
  return body.data.experiment;
}

export async function updateExperimentStatus(
  id: string,
  status: ExperimentStatus
): Promise<ExperimentRecord> {
  const { body } = await apiRequest<{ experiment: ExperimentRecord }>(
    `/experiments/${id}/status`,
    {
      method: 'PATCH',
      body: { status },
    }
  );
  return body.data.experiment;
}

export async function deleteDraftExperiment(id: string): Promise<void> {
  await apiRequest<{ deletedId: string }>(`/experiments/${id}`, {
    method: 'DELETE',
  });
}

// Platform Settings & Audit Logs
export async function fetchPlatformSettings(): Promise<PlatformSettingsRecord> {
  const { body } = await apiRequest<{ settings: PlatformSettingsRecord }>(
    '/platform/settings',
    { method: 'GET', cache: 'no-store' }
  );
  return body.data.settings;
}

export async function updatePlatformSettings(
  payload: Partial<Omit<PlatformSettingsRecord, '_id' | 'key' | 'updatedAt'>>
): Promise<PlatformSettingsRecord> {
  const { body } = await apiRequest<{ settings: PlatformSettingsRecord }>(
    '/platform/settings',
    {
      method: 'PATCH',
      body: payload,
    }
  );
  return body.data.settings;
}

export async function fetchAuditLogs(params: {
  search?: string;
  targetType?: 'school' | 'user' | 'experiment' | 'settings' | '';
  page?: number;
  limit?: number;
}): Promise<{ logs: AuditLogRecord[]; meta: PaginationMeta }> {
  const { body } = await apiRequest<{ logs: AuditLogRecord[] }>(
    `/platform/audit-logs${buildQuery(params)}`,
    { method: 'GET', cache: 'no-store' }
  );
  return {
    logs: body.data.logs,
    meta: body.meta as unknown as PaginationMeta,
  };
}
