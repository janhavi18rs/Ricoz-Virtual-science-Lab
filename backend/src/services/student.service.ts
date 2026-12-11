import mongoose from 'mongoose';
import { AuthenticatedUser } from '../middleware/auth';
import { Assignment } from '../models/assignment.model';
import { ClassModel } from '../models/class.model';
import { Experiment } from '../models/experiment.model';
import { PlatformSetting } from '../models/platformSetting.model';
import { School } from '../models/school.model';
import { ISubmission, Submission } from '../models/submission.model';
import { AppError } from '../utils/appError';
import {
  ListStudentSubmissionsQueryInput,
  StartSubmissionInput,
  SubmitExperimentInput,
  UpdateSubmissionDraftInput,
} from '../validators/student.validator';
import { recordAuditLog } from './auditLog.service';

function requireStudentContext(actor: AuthenticatedUser): {
  schoolId: mongoose.Types.ObjectId;
  studentId: mongoose.Types.ObjectId;
} {
  if (!actor.schoolId) {
    throw new AppError('No school assigned to this student account', 403, 'TENANT_MISSING');
  }
  return {
    schoolId: new mongoose.Types.ObjectId(actor.schoolId),
    studentId: new mongoose.Types.ObjectId(actor.id),
  };
}

export async function getStudentDashboard(actor: AuthenticatedUser) {
  const { schoolId, studentId } = requireStudentContext(actor);

  const enrolledClasses = await ClassModel.find({
    schoolId,
    studentIds: studentId,
    isArchived: false,
  }).select('_id name subject gradeLevel');

  const classIds = enrolledClasses.map((c) => c._id);

  const [assignments, submissions] = await Promise.all([
    classIds.length > 0
      ? Assignment.find({
          schoolId,
          classId: { $in: classIds },
        })
          .sort({ dueDate: 1, createdAt: -1 })
          .populate('classId', 'name subject gradeLevel')
          .populate('experimentId', 'title subject topic difficulty estimatedDurationMinutes')
          .populate('teacherId', 'firstName lastName')
      : [],
    Submission.find({
      schoolId,
      studentId,
    })
      .sort({ updatedAt: -1 })
      .populate('experimentId', 'title subject topic')
      .populate('classId', 'name')
      .populate('assignmentId', 'title dueDate'),
  ]);

  const submissionByAssignment = new Map<string, ISubmission>();
  for (const sub of submissions) {
    if (sub.assignmentId) {
      const aid =
        typeof sub.assignmentId === 'object' && '_id' in sub.assignmentId
          ? String((sub.assignmentId as { _id: unknown })._id)
          : String(sub.assignmentId);
      submissionByAssignment.set(aid, sub);
    }
  }

  const now = Date.now();
  const assignmentItems = assignments.map((a) => {
    const sub = submissionByAssignment.get(a._id.toString());
    let progressState: 'not_started' | 'in_progress' | 'submitted' | 'reviewed' =
      'not_started';
    if (sub) {
      if (sub.status === 'in_progress') progressState = 'in_progress';
      else if (sub.status === 'submitted' || sub.status === 'completed') {
        progressState = 'submitted';
      } else {
        progressState = 'reviewed';
      }
    }

    const isOverdue = Boolean(
      a.dueDate &&
        a.dueDate.getTime() < now &&
        (progressState === 'not_started' || progressState === 'in_progress')
    );

    const exp = a.experimentId as unknown as {
      _id: mongoose.Types.ObjectId;
      title: string;
      subject: string;
      topic?: string;
      difficulty: string;
      estimatedDurationMinutes: number;
    } | null;

    return {
      assignmentId: a._id.toString(),
      title: a.title,
      instructions: a.instructions,
      dueDate: a.dueDate ?? null,
      status: a.status,
      classInfo: a.classId,
      experiment: exp,
      teacher: a.teacherId,
      progressState,
      isOverdue,
      submissionId: sub ? sub._id.toString() : null,
      score: sub?.score ?? null,
    };
  });

  const pendingActivities = assignmentItems.filter(
    (item) =>
      item.status === 'active' &&
      (item.progressState === 'not_started' || item.progressState === 'in_progress')
  );

  const completedSubmissions = submissions.filter((s) =>
    ['submitted', 'completed', 'reviewed', 'graded'].includes(s.status)
  );
  const reviewedSubmissions = submissions.filter((s) =>
    ['reviewed', 'graded'].includes(s.status)
  );

  const totalAssigned = assignmentItems.length;
  const completedAssigned = assignmentItems.filter(
    (item) => item.progressState === 'submitted' || item.progressState === 'reviewed'
  ).length;
  const completionRate =
    totalAssigned > 0 ? Math.round((completedAssigned / totalAssigned) * 100) : 0;

  return {
    totals: {
      enrolledClasses: enrolledClasses.length,
      assignedExperiments: totalAssigned,
      pendingActivities: pendingActivities.length,
      completedExperiments: completedSubmissions.length,
      reviewedExperiments: reviewedSubmissions.length,
      completionRate,
    },
    enrolledClasses,
    assignedExperiments: assignmentItems,
    pendingActivities,
    completedExperiments: completedSubmissions.slice(0, 6),
    recentActivity: submissions.slice(0, 6),
  };
}

export async function getStudentAssignmentDetails(
  actor: AuthenticatedUser,
  assignmentId: string
) {
  const { schoolId, studentId } = requireStudentContext(actor);

  const assignment = await Assignment.findById(assignmentId)
    .populate('classId', 'name subject gradeLevel studentIds')
    .populate('experimentId')
    .populate('teacherId', 'firstName lastName');

  if (!assignment) {
    throw new AppError('Assignment not found', 404, 'ASSIGNMENT_NOT_FOUND');
  }

  if (assignment.schoolId.toString() !== schoolId.toString()) {
    throw new AppError('Cross-school access is forbidden', 403, 'FORBIDDEN_SCHOOL_SCOPE');
  }

  const cls = assignment.classId as unknown as {
    studentIds?: mongoose.Types.ObjectId[];
  } | null;
  const isEnrolled = cls?.studentIds?.some((sid) => sid.toString() === studentId.toString());
  if (!isEnrolled) {
    throw new AppError(
      'You are not enrolled in the class for this assignment',
      403,
      'FORBIDDEN_ASSIGNMENT_ACCESS'
    );
  }

  return assignment;
}

export async function startOrResumeExperimentSession(
  actor: AuthenticatedUser,
  input: StartSubmissionInput
) {
  const { schoolId, studentId } = requireStudentContext(actor);

  const experiment = await Experiment.findById(input.experimentId);
  if (!experiment || experiment.status !== 'published') {
    throw new AppError(
      'Experiment is not available or not published',
      404,
      'EXPERIMENT_NOT_AVAILABLE'
    );
  }

  let classId: mongoose.Types.ObjectId | null = null;
  let assignmentId: mongoose.Types.ObjectId | null = null;

  if (input.assignmentId) {
    const assignment = await Assignment.findById(input.assignmentId);
    if (!assignment) {
      throw new AppError('Assignment not found', 404, 'ASSIGNMENT_NOT_FOUND');
    }
    if (assignment.schoolId.toString() !== schoolId.toString()) {
      throw new AppError('Cross-school access is forbidden', 403, 'FORBIDDEN_SCHOOL_SCOPE');
    }
    if (assignment.experimentId.toString() !== experiment._id.toString()) {
      throw new AppError(
        'Assignment does not match the selected experiment',
        400,
        'ASSIGNMENT_EXPERIMENT_MISMATCH'
      );
    }

    const cls = await ClassModel.findById(assignment.classId).select('studentIds schoolId');
    if (
      !cls ||
      cls.schoolId.toString() !== schoolId.toString() ||
      !cls.studentIds.some((sid: mongoose.Types.ObjectId) => sid.toString() === studentId.toString())
    ) {
      throw new AppError(
        'You are not enrolled in this assignment class',
        403,
        'FORBIDDEN_ASSIGNMENT_ACCESS'
      );
    }

    classId = cls._id;
    assignmentId = assignment._id;

    // Return existing draft or submitted record for this assignment if one exists
    const existing = await Submission.findOne({
      schoolId,
      studentId,
      assignmentId,
    });
    if (existing) {
      return existing;
    }
  } else {
    // Self-guided exploration check
    const [platformSettings, school] = await Promise.all([
      PlatformSetting.findOne({ key: 'global' }).select('allowSelfExploration'),
      School.findById(schoolId).select('settings'),
    ]);

    if (
      (platformSettings && platformSettings.allowSelfExploration === false) ||
      school?.settings?.allowStudentSelfExploration === false
    ) {
      throw new AppError(
        'Self-guided experiment exploration is disabled by your school or platform settings',
        403,
        'SELF_EXPLORATION_DISABLED'
      );
    }

    const existingDraft = await Submission.findOne({
      schoolId,
      studentId,
      experimentId: experiment._id,
      assignmentId: null,
      status: 'in_progress',
    });
    if (existingDraft) {
      return existingDraft;
    }
  }

  return Submission.create({
    schoolId,
    classId,
    assignmentId,
    studentId,
    experimentId: experiment._id,
    subject: experiment.subject,
    status: 'in_progress',
    durationMinutes: 0,
    observations: [],
    measurements: [],
    answers: (experiment.questions ?? []).map((q: { prompt: string }) => ({
      question: q.prompt,
      answer: '',
    })),
    conclusion: '',
  });
}

export async function listStudentSubmissions(
  actor: AuthenticatedUser,
  query: ListStudentSubmissionsQueryInput
) {
  const { schoolId, studentId } = requireStudentContext(actor);

  const filter: mongoose.FilterQuery<ISubmission> = {
    schoolId,
    studentId,
  };

  if (query.status) filter.status = query.status;
  if (query.subject) filter.subject = query.subject;

  const skip = (query.page - 1) * query.limit;
  const [submissions, total] = await Promise.all([
    Submission.find(filter)
      .sort({ updatedAt: -1 })
      .skip(skip)
      .limit(query.limit)
      .populate('experimentId', 'title subject topic difficulty')
      .populate('classId', 'name subject')
      .populate('assignmentId', 'title dueDate maxScore')
      .populate('reviewedBy', 'firstName lastName'),
    Submission.countDocuments(filter),
  ]);

  return {
    submissions,
    meta: {
      page: query.page,
      limit: query.limit,
      total,
      totalPages: Math.max(1, Math.ceil(total / query.limit)),
    },
  };
}

async function findOwnedSubmission(
  actor: AuthenticatedUser,
  submissionId: string
): Promise<ISubmission> {
  const { schoolId, studentId } = requireStudentContext(actor);

  const submission = await Submission.findById(submissionId);
  if (!submission) {
    throw new AppError('Submission not found', 404, 'SUBMISSION_NOT_FOUND');
  }

  if (
    submission.schoolId.toString() !== schoolId.toString() ||
    submission.studentId.toString() !== studentId.toString()
  ) {
    throw new AppError(
      'You are not authorized to access this submission',
      403,
      'FORBIDDEN_SUBMISSION_ACCESS'
    );
  }

  return submission;
}

export async function getStudentSubmissionDetails(
  actor: AuthenticatedUser,
  submissionId: string
) {
  await findOwnedSubmission(actor, submissionId);

  return Submission.findById(submissionId)
    .populate('experimentId', 'title subject topic learningObjectives questions')
    .populate('classId', 'name subject gradeLevel')
    .populate('assignmentId', 'title instructions dueDate maxScore')
    .populate('reviewedBy', 'firstName lastName');
}

export async function updateStudentSubmissionDraft(
  actor: AuthenticatedUser,
  submissionId: string,
  input: UpdateSubmissionDraftInput
) {
  const submission = await findOwnedSubmission(actor, submissionId);

  if (submission.status !== 'in_progress') {
    throw new AppError(
      'Submitted experiments cannot be modified',
      400,
      'SUBMISSION_LOCKED'
    );
  }

  if (input.observations !== undefined) submission.observations = input.observations;
  if (input.measurements !== undefined) submission.measurements = input.measurements;
  if (input.answers !== undefined) submission.answers = input.answers;
  if (input.conclusion !== undefined) submission.conclusion = input.conclusion;
  if (input.durationMinutes !== undefined) submission.durationMinutes = input.durationMinutes;

  await submission.save();
  return submission;
}

export async function restartStudentSubmissionDraft(
  actor: AuthenticatedUser,
  submissionId: string
) {
  const submission = await findOwnedSubmission(actor, submissionId);

  if (submission.status !== 'in_progress') {
    throw new AppError(
      'Only in-progress experiments can be restarted',
      400,
      'SUBMISSION_LOCKED'
    );
  }

  submission.observations = [];
  submission.measurements = [];
  submission.durationMinutes = 0;
  await submission.save();

  return submission;
}

export async function submitStudentExperiment(
  actor: AuthenticatedUser,
  submissionId: string,
  input: SubmitExperimentInput
) {
  const submission = await findOwnedSubmission(actor, submissionId);

  if (submission.status !== 'in_progress') {
    throw new AppError(
      'This experiment has already been submitted',
      400,
      'ALREADY_SUBMITTED'
    );
  }

  submission.observations = input.observations;
  submission.measurements = input.measurements;
  submission.answers = input.answers;
  submission.conclusion = input.conclusion;
  submission.durationMinutes = input.durationMinutes;
  submission.status = 'submitted';
  submission.submittedAt = new Date();
  submission.completedAt = new Date();

  await submission.save();

  await recordAuditLog({
    actor,
    action: 'SUBMISSION_SUBMITTED',
    targetType: 'school',
    targetId: submission._id.toString(),
    schoolId: actor.schoolId,
    summary: `Student ${actor.email} submitted lab results (${submission.subject})`,
  });

  return getStudentSubmissionDetails(actor, submission._id.toString());
}
