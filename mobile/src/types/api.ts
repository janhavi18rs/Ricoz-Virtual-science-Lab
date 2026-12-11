import type { SimulationConfig } from '../simulations/core/types';

export type UserRole = 'student' | 'teacher' | 'school_admin' | 'platform_admin';
export type UserStatus = 'invited' | 'active' | 'deactivated';
export type SchoolStatus = 'pending' | 'active' | 'deactivated' | 'suspended' | 'trial';
export type SubscriptionTier = 'free' | 'standard' | 'enterprise';
export type LabSubject = 'physics' | 'chemistry' | 'biology';
export type ClassSubject = LabSubject | 'general_science';
export type ExperimentStatus = 'draft' | 'in_review' | 'published' | 'archived';
export type ExperimentReviewStatus = 'pending_review' | 'approved' | 'changes_requested';
export type ExperimentDifficulty = 'beginner' | 'intermediate' | 'advanced';

export interface PaginationMeta {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}

export interface SchoolSummary {
  id: string;
  name: string;
  code: string;
  status: string;
}

export interface AuthUser {
  id: string;
  email: string;
  firstName: string;
  lastName: string;
  role: UserRole;
  schoolId: string | null;
  school?: SchoolSummary | null;
  status: UserStatus;
  bio?: string;
  gradeOrSubject?: string;
  lastLoginAt?: string | null;
  createdAt: string;
}

export interface SchoolSettings {
  allowStudentSelfExploration: boolean;
  requireTeacherApprovalForLateSubmissions: boolean;
  defaultAcademicYear: string;
  enabledSubjects: LabSubject[];
}

export interface SchoolRecord {
  _id: string;
  id?: string;
  name: string;
  code: string;
  contactEmail: string;
  country?: string;
  phone?: string;
  address?: string;
  description?: string;
  status: SchoolStatus;
  subscriptionTier: SubscriptionTier;
  maxStudents: number;
  maxTeachers: number;
  settings?: SchoolSettings;
  studentsCount?: number;
  teachersCount?: number;
  adminsCount?: number;
  createdAt: string;
  updatedAt: string;
}

export interface ClassRecord {
  _id: string;
  schoolId: string;
  name: string;
  code?: string;
  subject: ClassSubject;
  gradeLevel: string;
  academicYear: string;
  description?: string;
  teacherIds: Array<
    string | { _id: string; firstName: string; lastName: string; email: string }
  >;
  studentIds: Array<
    string | { _id: string; firstName: string; lastName: string; email: string }
  >;
  teachersCount?: number;
  studentsCount?: number;
  assignedExperimentsCount?: number;
  isArchived: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface ClassDetailsResponse {
  classInfo: {
    _id: string;
    schoolId: string;
    name: string;
    code?: string;
    subject: ClassSubject;
    gradeLevel: string;
    academicYear: string;
    description?: string;
    isArchived: boolean;
    teacherIds: Array<{
      _id: string;
      firstName: string;
      lastName: string;
      email: string;
      status: UserStatus;
      gradeOrSubject?: string;
    }>;
    studentIds: Array<{
      _id: string;
      firstName: string;
      lastName: string;
      email: string;
      status: UserStatus;
      gradeOrSubject?: string;
    }>;
  };
  stats: {
    assignmentsCount: number;
    submissionsTotal: number;
    submissionsCompleted: number;
  };
}

export interface SchoolAdminDashboardData {
  school: {
    _id: string;
    name: string;
    code: string;
    status: SchoolStatus;
    subscriptionTier: SubscriptionTier;
    maxStudents: number;
    maxTeachers: number;
  };
  totals: {
    students: number;
    activeStudents: number;
    teachers: number;
    activeTeachers: number;
    classes: number;
    activeClasses: number;
    assignedExperiments: number;
    totalSubmissions: number;
    completedSubmissions: number;
    completionRate: number;
  };
  subjectActivity: Array<{
    subject: LabSubject;
    totalRuns: number;
    completedRuns: number;
  }>;
  recentAssignments: Array<{
    _id: string;
    title: string;
    dueDate?: string | null;
    status: string;
    createdAt: string;
    classId?: { _id: string; name: string; gradeLevel: string; subject: ClassSubject } | null;
    experimentId?: { _id: string; title: string; subject: LabSubject } | null;
    teacherId?: { _id: string; firstName: string; lastName: string } | null;
  }>;
  classSummary: Array<{
    id: string;
    name: string;
    subject: ClassSubject;
    gradeLevel: string;
    teachersCount: number;
    studentsCount: number;
  }>;
  recentActivity: AuditLogRecord[];
}

export interface SchoolAdminReportsData {
  summary: {
    totalRuns: number;
    completedRuns: number;
    completionRate: number;
    avgScore: number | null;
    totalStudents: number;
    activeStudents: number;
    participationRate: number;
  };
  classes: Array<{
    _id: string;
    name: string;
    subject: ClassSubject;
  }>;
  completionTrend: Array<{
    date: string;
    totalRuns: number;
    completedRuns: number;
  }>;
  subjectBreakdown: Array<{
    subject: LabSubject;
    totalRuns: number;
    completedRuns: number;
    avgScore: number | null;
  }>;
  experimentStats: Array<{
    experimentId: string;
    title: string;
    subject: LabSubject;
    totalRuns: number;
    completedRuns: number;
    completionRate: number;
    avgScore: number | null;
    avgDurationMinutes: number;
  }>;
  studentParticipation: Array<{
    studentId: string;
    name: string;
    email: string;
    status: UserStatus;
    gradeOrSubject: string;
    enrolledClasses: number;
    totalRuns: number;
    completedRuns: number;
    avgScore: number | null;
    lastActivityAt: string | null;
  }>;
  classActivity: Array<{
    classId: string;
    name: string;
    subject: ClassSubject;
    gradeLevel: string;
    isArchived: boolean;
    teachers: string[];
    studentsCount: number;
    assignedExperiments: number;
    totalRuns: number;
    completedRuns: number;
    completionRate: number;
  }>;
}

export type SubmissionStatus =
  | 'in_progress'
  | 'submitted'
  | 'completed'
  | 'reviewed'
  | 'graded';

export interface TeacherSubmissionRecord {
  _id: string;
  schoolId: string;
  classId?: { _id: string; name: string; subject?: ClassSubject; gradeLevel?: string } | null;
  assignmentId?: {
    _id: string;
    title: string;
    instructions?: string;
    dueDate?: string | null;
    maxScore?: number;
  } | null;
  studentId?: {
    _id: string;
    firstName: string;
    lastName: string;
    email: string;
    gradeOrSubject?: string;
  } | null;
  experimentId?: {
    _id: string;
    title: string;
    subject: LabSubject;
    learningObjectives?: string[];
  } | null;
  subject: LabSubject;
  status: SubmissionStatus;
  durationMinutes: number;
  score?: number | null;
  observations: Array<{ timestamp: string; note: string; metric?: string }>;
  measurements: Array<{
    trialIndex: number;
    inputs: Record<string, unknown>;
    outputs: Record<string, unknown>;
  }>;
  answers: Array<{ question: string; answer: string }>;
  conclusion?: string;
  teacherFeedback?: string;
  reviewedAt?: string | null;
  submittedAt?: string | null;
  completedAt?: string | null;
  updatedAt: string;
}

export interface TeacherAssignmentRecord {
  _id: string;
  schoolId: string;
  classId?: {
    _id: string;
    name: string;
    subject: ClassSubject;
    gradeLevel: string;
  } | null;
  experimentId?: {
    _id: string;
    title: string;
    subject: LabSubject;
    difficulty: ExperimentDifficulty;
    estimatedDurationMinutes: number;
  } | null;
  title: string;
  instructions?: string;
  dueDate?: string | null;
  maxScore: number;
  status: 'active' | 'closed';
  enrolledStudentsCount?: number;
  submissionsCount?: number;
  reviewedCount?: number;
  createdAt: string;
}

export interface TeacherDashboardData {
  totals: {
    classes: number;
    students: number;
    assignedExperiments: number;
    pendingSubmissions: number;
    recentlyCompleted: number;
  };
  recentCompleted: TeacherSubmissionRecord[];
  activeAssignments: TeacherAssignmentRecord[];
}

export interface TeacherStudentSummary {
  id: string;
  firstName: string;
  lastName: string;
  email: string;
  status: UserStatus;
  gradeOrSubject: string;
  bio?: string;
  classes: Array<{ id: string; name: string; subject: string }>;
  submissionsCount: number;
  pendingReviewCount: number;
}

export interface TeacherStudentDetails {
  student: {
    _id: string;
    firstName: string;
    lastName: string;
    email: string;
    status: UserStatus;
    gradeOrSubject?: string;
    bio?: string;
    lastLoginAt?: string | null;
  };
  classes: Array<{ id: string; name: string; subject: ClassSubject; gradeLevel: string }>;
  submissions: TeacherSubmissionRecord[];
}

export interface TeacherProgressResponse {
  summary: {
    notStarted: number;
    inProgress: number;
    submitted: number;
    reviewed: number;
    overdue: number;
  };
  rows: Array<{
    assignmentId: string;
    assignmentTitle: string;
    experimentTitle: string;
    subject: string;
    classId: string;
    className: string;
    studentId: string;
    studentName: string;
    studentEmail: string;
    dueDate: string | null;
    progressState: 'not_started' | 'in_progress' | 'submitted' | 'reviewed';
    isOverdue: boolean;
    submissionId: string | null;
    score: number | null;
    updatedAt: string | null;
  }>;
}

export interface StudentAssignmentItem {
  assignmentId: string;
  title: string;
  instructions?: string;
  dueDate: string | null;
  status: 'active' | 'closed';
  classInfo?: {
    _id: string;
    name: string;
    subject: ClassSubject;
    gradeLevel: string;
  } | null;
  experiment?: {
    _id: string;
    title: string;
    subject: LabSubject;
    topic?: string;
    difficulty: ExperimentDifficulty;
    estimatedDurationMinutes: number;
  } | null;
  teacher?: {
    _id: string;
    firstName: string;
    lastName: string;
  } | null;
  progressState: 'not_started' | 'in_progress' | 'submitted' | 'reviewed';
  isOverdue: boolean;
  submissionId: string | null;
  score: number | null;
}

export interface StudentSubmissionRecord extends TeacherSubmissionRecord {
  reviewedBy?: {
    _id: string;
    firstName: string;
    lastName: string;
  } | null;
}

export interface StudentDashboardData {
  totals: {
    enrolledClasses: number;
    assignedExperiments: number;
    pendingActivities: number;
    completedExperiments: number;
    reviewedExperiments: number;
    completionRate: number;
  };
  enrolledClasses: Array<{
    _id: string;
    name: string;
    subject: ClassSubject;
    gradeLevel: string;
  }>;
  assignedExperiments: StudentAssignmentItem[];
  pendingActivities: StudentAssignmentItem[];
  completedExperiments: StudentSubmissionRecord[];
  recentActivity: StudentSubmissionRecord[];
}

export interface SchoolDetailsResponse {
  school: SchoolRecord;
  users: AuthUser[];
  stats: {
    studentsCount: number;
    teachersCount: number;
    adminsCount: number;
    totalSubmissions: number;
    completedSubmissions: number;
  };
}

export interface ExperimentQuestion {
  id: string;
  prompt: string;
  hint?: string;
}

export interface SubjectMatterReviewChecklist {
  formulasVerified: boolean;
  safetyVerified: boolean;
  objectivesAligned: boolean;
}

export interface ExperimentRecord {
  _id: string;
  title: string;
  slug: string;
  subject: LabSubject;
  topic?: string;
  gradeLevels: string[];
  difficulty: ExperimentDifficulty;
  estimatedDurationMinutes: number;
  simulationKey: string;
  simulationConfig?: SimulationConfig;
  summary: string;
  description: string;
  theory?: string;
  prerequisites?: string[];
  learningObjectives: string[];
  safetyInstructions: string[];
  procedureSteps: string[];
  questions?: ExperimentQuestion[];
  status: ExperimentStatus;
  reviewStatus: ExperimentReviewStatus;
  reviewChecklist?: SubjectMatterReviewChecklist;
  reviewNotes?: string;
  reviewedAt?: string | null;
  publishedAt?: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface AuditLogRecord {
  _id: string;
  actorId: string;
  actorEmail: string;
  actorRole: UserRole;
  schoolId?: string | null;
  action: string;
  targetType: 'school' | 'user' | 'experiment' | 'settings';
  targetId: string;
  summary: string;
  metadata?: Record<string, unknown>;
  createdAt: string;
}

export interface PlatformOverviewData {
  totals: {
    schools: number;
    activeSchools: number;
    pendingSchools: number;
    students: number;
    teachers: number;
    schoolAdmins: number;
    experiments: number;
    publishedExperiments: number;
    draftExperiments: number;
    totalSubmissions: number;
    completedSubmissions: number;
    completionRate: number;
  };
  subjectBreakdown: Array<{
    subject: LabSubject;
    totalRuns: number;
    completedRuns: number;
  }>;
  recentRegistrations: {
    schools: Array<{
      _id: string;
      name: string;
      code: string;
      status: SchoolStatus;
      subscriptionTier: SubscriptionTier;
      createdAt: string;
    }>;
    users: Array<{
      _id: string;
      firstName: string;
      lastName: string;
      email: string;
      role: UserRole;
      status: UserStatus;
      schoolId?: { _id: string; name: string; code: string } | null;
      createdAt: string;
    }>;
  };
  recentActivities: AuditLogRecord[];
}

export interface StudentReportsData {
  overview: {
    totalRuns: number;
    completedRuns: number;
    reviewedRuns: number;
    completionRate: number;
    avgScore: number | null;
    highestScore: number | null;
    lowestScore: number | null;
    totalDurationMinutes: number;
  };
  allowExportReports: boolean;
  classes: Array<{
    _id: string;
    name: string;
    subject: ClassSubject;
  }>;
  subjectBreakdown: Array<{
    subject: LabSubject;
    totalRuns: number;
    completedRuns: number;
    avgScore: number | null;
  }>;
  scoreTrend: Array<{
    submissionId: string;
    date: string;
    experimentTitle: string;
    subject: LabSubject;
    score: number;
    maxScore: number;
  }>;
  history: Array<{
    _id: string;
    experimentTitle: string;
    experimentId: string;
    subject: LabSubject;
    topic: string;
    className: string;
    assignmentTitle: string | null;
    maxScore: number;
    status: SubmissionStatus;
    score: number | null;
    durationMinutes: number;
    observationsCount: number;
    measurementsCount: number;
    observations: Array<{ timestamp: string; note: string; metric?: string }>;
    measurements: Array<{
      trialIndex: number;
      inputs: Record<string, unknown>;
      outputs: Record<string, unknown>;
    }>;
    answers: Array<{ question: string; answer: string }>;
    conclusion: string;
    teacherFeedback: string;
    submittedAt: string | null;
    reviewedAt: string | null;
    updatedAt: string;
  }>;
}

export interface TeacherReportsData {
  summary: {
    totalSubmissions: number;
    completedRuns: number;
    reviewedRuns: number;
    pendingReviewCount: number;
    completionRate: number;
    avgScore: number | null;
    overdueCount: number;
    studentsNeedingSupportCount: number;
  };
  classes: Array<{
    _id: string;
    name: string;
    subject: ClassSubject;
  }>;
  classStats: Array<{
    classId: string;
    name: string;
    subject: ClassSubject;
    gradeLevel: string;
    enrolledCount: number;
    assignedCount: number;
    totalSubmissions: number;
    completedRuns: number;
    reviewedRuns: number;
    pendingReviewCount: number;
    completionRate: number;
    avgScore: number | null;
    overdueCount: number;
  }>;
  subjectStats: Array<{
    subject: LabSubject;
    totalSubmissions: number;
    completedRuns: number;
    reviewedRuns: number;
    avgScore: number | null;
  }>;
  completionTrend: Array<{
    date: string;
    totalRuns: number;
    completedRuns: number;
    avgScore: number | null;
  }>;
  studentsNeedingSupport: Array<{
    studentId: string;
    name: string;
    email: string;
    gradeOrSubject: string;
    classNames: string[];
    assignedCount: number;
    completedCount: number;
    avgScore: number | null;
    overdueCount: number;
    supportReasons: string[];
  }>;
}

export interface PlatformUsageData {
  windowDays: number;
  summary: {
    totalRuns: number;
    completedRuns: number;
    completionRate: number;
    avgScore: number | null;
    activeSchoolsCount: number;
    totalSchoolsCount: number;
  };
  completionTrend: Array<{
    date: string;
    totalRuns: number;
    completedRuns: number;
  }>;
  subjectStats: Array<{
    subject: LabSubject;
    totalRuns: number;
    completedRuns: number;
    avgDurationMinutes: number;
    avgScore: number | null;
  }>;
  experimentPopularity: Array<{
    experimentId: string;
    title: string;
    subject: LabSubject;
    difficulty: ExperimentDifficulty;
    totalRuns: number;
    completedRuns: number;
    completionRate: number;
    avgScore: number | null;
    avgDurationMinutes: number;
    schoolCount: number;
  }>;
  schoolActivity: Array<{
    schoolId: string;
    name: string;
    code: string;
    status: SchoolStatus;
    subscriptionTier: SubscriptionTier;
    studentsCount: number;
    teachersCount: number;
    totalRuns: number;
    completedRuns: number;
    completionRate: number;
    avgScore?: number | null;
    lastActivityAt: string | null;
  }>;
}

export interface PlatformSettingsRecord {
  _id: string;
  key: 'global';
  platformName: string;
  supportEmail: string;
  maintenanceMode: boolean;
  allowSelfExploration: boolean;
  requireContentReviewBeforePublish: boolean;
  enabledSubjects: LabSubject[];
  defaultSchoolQuotas: {
    maxStudents: number;
    maxTeachers: number;
  };
  adminPermissions: {
    allowSchoolAdminUserCreation: boolean;
    allowSchoolAdminInvites: boolean;
    allowTeacherCustomInstructions: boolean;
    allowStudentExportReports: boolean;
  };
  updatedAt: string;
}

export interface ApiSuccessResponse<T> {
  success: true;
  message?: string;
  data: T;
  meta?: Record<string, unknown>;
}

export interface ApiErrorDetail {
  path: string;
  message: string;
  code?: string;
}

export interface ApiErrorResponse {
  success: false;
  error: {
    code: string;
    message: string;
    details?: ApiErrorDetail[] | unknown;
  };
}

export type ApiResponse<T> = ApiSuccessResponse<T> | ApiErrorResponse;

export interface DatabaseHealth {
  state: 'disconnected' | 'connected' | 'connecting' | 'disconnecting' | 'unknown';
  connected: boolean;
  latencyMs: number | null;
  databaseName: string | null;
  writeProbeOk?: boolean;
}

export interface HealthReport {
  status: 'ok' | 'degraded';
  service: string;
  environment: string;
  timestamp: string;
  uptimeSeconds: number;
  database: DatabaseHealth;
}

export interface ValidationSampleResult {
  received: {
    clientName: string;
    subject?: LabSubject;
  };
  validatedAt: string;
}
