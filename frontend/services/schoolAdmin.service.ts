import { apiRequest, downloadAuthenticatedCsv } from './apiClient';
import {
  AuthUser,
  ClassDetailsResponse,
  ClassRecord,
  ClassSubject,
  LabSubject,
  PaginationMeta,
  SchoolAdminDashboardData,
  SchoolAdminReportsData,
  SchoolRecord,
  UserStatus,
} from '@/types/api';

function buildQuery(params: Record<string, string | number | boolean | undefined>): string {
  const qs = new URLSearchParams();
  for (const [key, val] of Object.entries(params)) {
    if (val !== undefined && val !== '') {
      qs.set(key, String(val));
    }
  }
  const str = qs.toString();
  return str ? `?${str}` : '';
}

export async function fetchSchoolDashboard(): Promise<SchoolAdminDashboardData> {
  const { body } = await apiRequest<SchoolAdminDashboardData>('/school-admin/dashboard', {
    method: 'GET',
    cache: 'no-store',
  });
  return body.data;
}

export async function fetchSchoolReports(params: {
  classId?: string;
  subject?: LabSubject | '';
  startDate?: string;
  endDate?: string;
} = {}): Promise<SchoolAdminReportsData> {
  const { body } = await apiRequest<SchoolAdminReportsData>(
    `/school-admin/reports${buildQuery(params)}`,
    {
      method: 'GET',
      cache: 'no-store',
    }
  );
  return body.data;
}

export async function exportSchoolReportCsv(params: {
  classId?: string;
  subject?: LabSubject | '';
  startDate?: string;
  endDate?: string;
} = {}): Promise<void> {
  return downloadAuthenticatedCsv(
    `/school-admin/reports/export${buildQuery(params)}`,
    'school-reports.csv'
  );
}

export async function fetchOwnSchoolSettings(): Promise<SchoolRecord> {
  const { body } = await apiRequest<{ school: SchoolRecord }>('/school-admin/settings', {
    method: 'GET',
    cache: 'no-store',
  });
  return body.data.school;
}

export async function updateOwnSchoolSettings(payload: {
  name?: string;
  contactEmail?: string;
  country?: string;
  phone?: string;
  address?: string;
  description?: string;
  settings?: {
    allowStudentSelfExploration?: boolean;
    requireTeacherApprovalForLateSubmissions?: boolean;
    defaultAcademicYear?: string;
    enabledSubjects?: LabSubject[];
  };
}): Promise<SchoolRecord> {
  const { body } = await apiRequest<{ school: SchoolRecord }>('/school-admin/settings', {
    method: 'PATCH',
    body: payload,
  });
  return body.data.school;
}

// School-scoped student & teacher operations (enforced on backend by req.user.schoolId)
export async function fetchSchoolUsers(params: {
  role: 'student' | 'teacher';
  search?: string;
  status?: UserStatus | '';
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

export async function createOrInviteSchoolUser(payload: {
  email: string;
  firstName: string;
  lastName: string;
  role: 'student' | 'teacher';
  gradeOrSubject?: string;
  password?: string;
}): Promise<{ user: AuthUser; inviteToken?: string }> {
  const { body } = await apiRequest<{ user: AuthUser; inviteToken?: string }>('/users', {
    method: 'POST',
    body: payload,
  });
  return body.data;
}

export async function updateSchoolUser(
  userId: string,
  payload: { firstName?: string; lastName?: string; gradeOrSubject?: string; bio?: string }
): Promise<AuthUser> {
  const { body } = await apiRequest<{ user: AuthUser }>(`/users/${userId}`, {
    method: 'PATCH',
    body: payload,
  });
  return body.data.user;
}

export async function updateSchoolUserStatus(
  userId: string,
  status: 'active' | 'deactivated'
): Promise<AuthUser> {
  const { body } = await apiRequest<{ user: AuthUser }>(`/users/${userId}/status`, {
    method: 'PATCH',
    body: { status },
  });
  return body.data.user;
}

export async function fetchUserClassIds(userId: string): Promise<string[]> {
  const { body } = await apiRequest<{ classIds: string[] }>(
    `/school-admin/users/${userId}/classes`,
    { method: 'GET', cache: 'no-store' }
  );
  return body.data.classIds;
}

export async function assignUserToClasses(
  userId: string,
  classIds: string[]
): Promise<string[]> {
  const { body } = await apiRequest<{ classIds: string[] }>(
    `/school-admin/users/${userId}/classes`,
    {
      method: 'PUT',
      body: { classIds },
    }
  );
  return body.data.classIds;
}

// Class management
export async function fetchClasses(params: {
  search?: string;
  subject?: ClassSubject | '';
  isArchived?: 'true' | 'false' | '';
  page?: number;
  limit?: number;
}): Promise<{ classes: ClassRecord[]; meta: PaginationMeta }> {
  const { body } = await apiRequest<{ classes: ClassRecord[] }>(
    `/classes${buildQuery(params)}`,
    { method: 'GET', cache: 'no-store' }
  );
  return {
    classes: body.data.classes,
    meta: body.meta as unknown as PaginationMeta,
  };
}

export async function fetchClassDetails(classId: string): Promise<ClassDetailsResponse> {
  const { body } = await apiRequest<ClassDetailsResponse>(`/classes/${classId}`, {
    method: 'GET',
    cache: 'no-store',
  });
  return body.data;
}

export async function createClass(payload: {
  name: string;
  code?: string;
  subject: ClassSubject;
  gradeLevel: string;
  academicYear: string;
  description?: string;
}): Promise<ClassRecord> {
  const { body } = await apiRequest<{ classInfo: ClassRecord }>('/classes', {
    method: 'POST',
    body: payload,
  });
  return body.data.classInfo;
}

export async function updateClass(
  classId: string,
  payload: Partial<{
    name: string;
    code: string;
    subject: ClassSubject;
    gradeLevel: string;
    academicYear: string;
    description: string;
    isArchived: boolean;
  }>
): Promise<ClassRecord> {
  const { body } = await apiRequest<{ classInfo: ClassRecord }>(`/classes/${classId}`, {
    method: 'PATCH',
    body: payload,
  });
  return body.data.classInfo;
}

export async function assignClassTeachers(
  classId: string,
  teacherIds: string[]
): Promise<void> {
  await apiRequest(`/classes/${classId}/teachers`, {
    method: 'PUT',
    body: { teacherIds },
  });
}

export async function addStudentsToClass(
  classId: string,
  studentIds: string[]
): Promise<void> {
  await apiRequest(`/classes/${classId}/students`, {
    method: 'POST',
    body: { studentIds },
  });
}

export async function removeStudentFromClass(
  classId: string,
  studentId: string
): Promise<void> {
  await apiRequest(`/classes/${classId}/students/${studentId}`, {
    method: 'DELETE',
  });
}
