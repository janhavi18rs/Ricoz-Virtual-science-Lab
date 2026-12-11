import { apiRequest, downloadAuthenticatedCsv } from './apiClient';
import {
  ClassDetailsResponse,
  ClassRecord,
  ClassSubject,
  ExperimentDifficulty,
  ExperimentRecord,
  LabSubject,
  PaginationMeta,
  SubmissionStatus,
  TeacherAssignmentRecord,
  TeacherDashboardData,
  TeacherProgressResponse,
  TeacherReportsData,
  TeacherStudentDetails,
  TeacherStudentSummary,
  TeacherSubmissionRecord,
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

export async function fetchTeacherDashboard(): Promise<TeacherDashboardData> {
  const { body } = await apiRequest<TeacherDashboardData>('/teacher/dashboard', {
    method: 'GET',
    cache: 'no-store',
  });
  return body.data;
}

// Class management
export async function fetchTeacherClasses(params: {
  search?: string;
  subject?: ClassSubject | '';
  page?: number;
  limit?: number;
}): Promise<{ classes: ClassRecord[]; meta: PaginationMeta }> {
  const { body } = await apiRequest<{ classes: ClassRecord[] }>(
    `/classes${buildQuery({ ...params, isArchived: 'false' })}`,
    { method: 'GET', cache: 'no-store' }
  );
  return {
    classes: body.data.classes,
    meta: body.meta as unknown as PaginationMeta,
  };
}

export async function createTeacherClass(payload: {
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

export async function fetchTeacherClassDetails(
  classId: string
): Promise<ClassDetailsResponse> {
  const { body } = await apiRequest<ClassDetailsResponse>(`/classes/${classId}`, {
    method: 'GET',
    cache: 'no-store',
  });
  return body.data;
}

export async function addStudentsToTeacherClass(
  classId: string,
  studentIds: string[]
): Promise<void> {
  await apiRequest(`/classes/${classId}/students`, {
    method: 'POST',
    body: { studentIds },
  });
}

export async function removeStudentFromTeacherClass(
  classId: string,
  studentId: string
): Promise<void> {
  await apiRequest(`/classes/${classId}/students/${studentId}`, {
    method: 'DELETE',
  });
}

export async function fetchRosterCandidates(search?: string): Promise<
  Array<{
    id: string;
    firstName: string;
    lastName: string;
    email: string;
    gradeOrSubject: string;
  }>
> {
  const { body } = await apiRequest<{
    candidates: Array<{
      id: string;
      firstName: string;
      lastName: string;
      email: string;
      gradeOrSubject: string;
    }>;
  }>(`/teacher/roster-candidates${buildQuery({ search })}`, {
    method: 'GET',
    cache: 'no-store',
  });
  return body.data.candidates;
}

export async function fetchTeacherStudents(): Promise<TeacherStudentSummary[]> {
  const { body } = await apiRequest<{ students: TeacherStudentSummary[] }>(
    '/teacher/students',
    { method: 'GET', cache: 'no-store' }
  );
  return body.data.students;
}

export async function fetchTeacherStudentDetails(
  studentId: string
): Promise<TeacherStudentDetails> {
  const { body } = await apiRequest<TeacherStudentDetails>(
    `/teacher/students/${studentId}`,
    { method: 'GET', cache: 'no-store' }
  );
  return body.data;
}

// Experiment catalogue
export async function fetchPublishedExperiments(params: {
  search?: string;
  subject?: LabSubject | '';
  topic?: string;
  gradeLevel?: string;
  difficulty?: ExperimentDifficulty | '';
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

// Assignments
export async function fetchTeacherAssignments(params: {
  classId?: string;
  status?: 'active' | 'closed' | '';
  search?: string;
  page?: number;
  limit?: number;
}): Promise<{ assignments: TeacherAssignmentRecord[]; meta: PaginationMeta }> {
  const { body } = await apiRequest<{ assignments: TeacherAssignmentRecord[] }>(
    `/teacher/assignments${buildQuery(params)}`,
    { method: 'GET', cache: 'no-store' }
  );
  return {
    assignments: body.data.assignments,
    meta: body.meta as unknown as PaginationMeta,
  };
}

export async function createTeacherAssignment(payload: {
  classId: string;
  experimentId: string;
  title: string;
  instructions?: string;
  dueDate?: string | null;
  maxScore?: number;
}): Promise<TeacherAssignmentRecord> {
  const { body } = await apiRequest<{ assignment: TeacherAssignmentRecord }>(
    '/teacher/assignments',
    {
      method: 'POST',
      body: payload,
    }
  );
  return body.data.assignment;
}

export async function updateTeacherAssignment(
  id: string,
  payload: Partial<{
    title: string;
    instructions: string;
    dueDate: string | null;
    status: 'active' | 'closed';
  }>
): Promise<TeacherAssignmentRecord> {
  const { body } = await apiRequest<{ assignment: TeacherAssignmentRecord }>(
    `/teacher/assignments/${id}`,
    {
      method: 'PATCH',
      body: payload,
    }
  );
  return body.data.assignment;
}

// Progress
export async function fetchTeacherProgress(params: {
  classId?: string;
  assignmentId?: string;
  progressState?: 'not_started' | 'in_progress' | 'submitted' | 'reviewed' | 'overdue' | '';
  search?: string;
}): Promise<TeacherProgressResponse> {
  const { body } = await apiRequest<TeacherProgressResponse>(
    `/teacher/progress${buildQuery(params)}`,
    { method: 'GET', cache: 'no-store' }
  );
  return body.data;
}

// Submissions & Review
export async function fetchTeacherSubmissions(params: {
  classId?: string;
  assignmentId?: string;
  status?: SubmissionStatus | '';
  search?: string;
  page?: number;
  limit?: number;
}): Promise<{ submissions: TeacherSubmissionRecord[]; meta: PaginationMeta }> {
  const { body } = await apiRequest<{ submissions: TeacherSubmissionRecord[] }>(
    `/teacher/submissions${buildQuery(params)}`,
    { method: 'GET', cache: 'no-store' }
  );
  return {
    submissions: body.data.submissions,
    meta: body.meta as unknown as PaginationMeta,
  };
}

export async function fetchTeacherSubmissionDetails(
  id: string
): Promise<TeacherSubmissionRecord> {
  const { body } = await apiRequest<{ submission: TeacherSubmissionRecord }>(
    `/teacher/submissions/${id}`,
    { method: 'GET', cache: 'no-store' }
  );
  return body.data.submission;
}

export async function reviewTeacherSubmission(
  id: string,
  payload: {
    teacherFeedback: string;
    score?: number | null;
    markAs?: 'reviewed' | 'graded';
  }
): Promise<TeacherSubmissionRecord> {
  const { body } = await apiRequest<{ submission: TeacherSubmissionRecord }>(
    `/teacher/submissions/${id}/review`,
    {
      method: 'PATCH',
      body: payload,
    }
  );
  return body.data.submission;
}

// Assessment & Class Reports
export async function fetchTeacherReports(params: {
  classId?: string;
  subject?: LabSubject | '';
  startDate?: string;
  endDate?: string;
} = {}): Promise<TeacherReportsData> {
  const { body } = await apiRequest<TeacherReportsData>(
    `/teacher/reports${buildQuery(params)}`,
    { method: 'GET', cache: 'no-store' }
  );
  return body.data;
}

export async function exportTeacherReportCsv(params: {
  classId?: string;
  subject?: LabSubject | '';
  startDate?: string;
  endDate?: string;
} = {}): Promise<void> {
  return downloadAuthenticatedCsv(
    `/teacher/reports/export${buildQuery(params)}`,
    'teacher-class-report.csv'
  );
}
