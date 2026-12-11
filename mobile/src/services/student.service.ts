import {
  ExperimentDifficulty,
  ExperimentRecord,
  LabSubject,
  PaginationMeta,
  StudentDashboardData,
  StudentReportsData,
  StudentSubmissionRecord,
  SubmissionStatus,
} from '../types/api';
import { apiRequest } from './apiClient';
import { downloadAndShareCsv } from './reportExport';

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

export async function fetchStudentDashboard(): Promise<StudentDashboardData> {
  const { body } = await apiRequest<StudentDashboardData>('/student/dashboard', {
    method: 'GET',
  });
  return body.data;
}

export async function fetchPublishedExperiments(params: {
  subject?: LabSubject | '';
  topic?: string;
  gradeLevel?: string;
  difficulty?: ExperimentDifficulty | '';
  search?: string;
  page?: number;
  limit?: number;
}): Promise<{ experiments: ExperimentRecord[]; meta: PaginationMeta }> {
  const { body } = await apiRequest<{ experiments: ExperimentRecord[] }>(
    `/experiments${buildQuery(params)}`,
    { method: 'GET' }
  );
  return {
    experiments: body.data.experiments,
    meta: body.meta as unknown as PaginationMeta,
  };
}

export async function fetchStudentExperimentById(id: string): Promise<ExperimentRecord> {
  const { body } = await apiRequest<{ experiment: ExperimentRecord }>(`/experiments/${id}`, {
    method: 'GET',
  });
  return body.data.experiment;
}

export async function fetchStudentAssignmentById(id: string): Promise<{
  _id: string;
  title: string;
  instructions?: string;
  dueDate?: string | null;
  maxScore: number;
  classId?: { _id: string; name: string; subject: string; gradeLevel: string };
  teacherId?: { firstName: string; lastName: string };
  experimentId: ExperimentRecord;
}> {
  const { body } = await apiRequest<{
    assignment: {
      _id: string;
      title: string;
      instructions?: string;
      dueDate?: string | null;
      maxScore: number;
      classId?: { _id: string; name: string; subject: string; gradeLevel: string };
      teacherId?: { firstName: string; lastName: string };
      experimentId: ExperimentRecord;
    };
  }>(`/student/assignments/${id}`, {
    method: 'GET',
  });
  return body.data.assignment;
}

export async function startStudentExperimentSession(payload: {
  experimentId: string;
  assignmentId?: string | null;
}): Promise<StudentSubmissionRecord> {
  const { body } = await apiRequest<{ submission: StudentSubmissionRecord }>(
    '/student/submissions/start',
    { method: 'POST', body: payload }
  );
  return body.data.submission;
}

export async function saveStudentSubmissionDraft(
  submissionId: string,
  payload: {
    observations?: Array<{ timestamp: string; note: string; metric?: string }>;
    measurements?: Array<{
      trialIndex: number;
      inputs: Record<string, unknown>;
      outputs: Record<string, unknown>;
    }>;
    answers?: Array<{ question: string; answer: string }>;
    conclusion?: string;
    durationMinutes?: number;
  }
): Promise<StudentSubmissionRecord> {
  const { body } = await apiRequest<{ submission: StudentSubmissionRecord }>(
    `/student/submissions/${submissionId}`,
    { method: 'PATCH', body: payload }
  );
  return body.data.submission;
}

export async function restartStudentSubmission(
  submissionId: string
): Promise<StudentSubmissionRecord> {
  const { body } = await apiRequest<{ submission: StudentSubmissionRecord }>(
    `/student/submissions/${submissionId}/restart`,
    { method: 'POST' }
  );
  return body.data.submission;
}

export async function submitStudentExperimentResults(
  submissionId: string,
  payload: {
    observations: Array<{ timestamp: string; note: string; metric?: string }>;
    measurements: Array<{
      trialIndex: number;
      inputs: Record<string, unknown>;
      outputs: Record<string, unknown>;
    }>;
    answers: Array<{ question: string; answer: string }>;
    conclusion: string;
    durationMinutes: number;
  }
): Promise<StudentSubmissionRecord> {
  const { body } = await apiRequest<{ submission: StudentSubmissionRecord }>(
    `/student/submissions/${submissionId}/submit`,
    { method: 'POST', body: payload }
  );
  return body.data.submission;
}

export async function fetchStudentSubmissions(params: {
  status?: SubmissionStatus | '';
  subject?: LabSubject | '';
  page?: number;
  limit?: number;
}): Promise<{ submissions: StudentSubmissionRecord[]; meta: PaginationMeta }> {
  const { body } = await apiRequest<{ submissions: StudentSubmissionRecord[] }>(
    `/student/submissions${buildQuery(params)}`,
    { method: 'GET' }
  );
  return {
    submissions: body.data.submissions,
    meta: body.meta as unknown as PaginationMeta,
  };
}

export async function fetchStudentSubmissionDetails(
  id: string
): Promise<StudentSubmissionRecord> {
  const { body } = await apiRequest<{ submission: StudentSubmissionRecord }>(
    `/student/submissions/${id}`,
    { method: 'GET' }
  );
  return body.data.submission;
}

export async function fetchStudentReports(params: {
  classId?: string;
  subject?: LabSubject | '';
  startDate?: string;
  endDate?: string;
} = {}): Promise<StudentReportsData> {
  const { body } = await apiRequest<StudentReportsData>(
    `/student/reports${buildQuery(params)}`,
    { method: 'GET' }
  );
  return body.data;
}

export async function exportStudentReportCsv(params: {
  classId?: string;
  subject?: LabSubject | '';
  startDate?: string;
  endDate?: string;
} = {}): Promise<void> {
  return downloadAndShareCsv(
    `/student/reports/export${buildQuery(params)}`,
    'student-progress-report.csv'
  );
}
