import mongoose from 'mongoose';
import { AuthenticatedUser } from '../middleware/auth';
import { Assignment, IAssignment } from '../models/assignment.model';
import { ClassModel, IClass } from '../models/class.model';
import { Experiment } from '../models/experiment.model';
import { ISubmission, Submission } from '../models/submission.model';
import { User } from '../models/user.model';
import { AppError } from '../utils/appError';
import {
  CreateAssignmentInput,
  ListAssignmentsQueryInput,
  ListSubmissionsQueryInput,
  ReviewSubmissionInput,
  TeacherProgressQueryInput,
  UpdateAssignmentInput,
} from '../validators/teacher.validator';
import { recordAuditLog } from './auditLog.service';

function escapeRegex(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function requireTeacherContext(actor: AuthenticatedUser): {
  schoolId: mongoose.Types.ObjectId;
  teacherId: mongoose.Types.ObjectId;
} {
  if (!actor.schoolId) {
    throw new AppError('No school assigned to this account', 403, 'TENANT_MISSING');
  }
  return {
    schoolId: new mongoose.Types.ObjectId(actor.schoolId),
    teacherId: new mongoose.Types.ObjectId(actor.id),
  };
}

async function getTeacherClasses(actor: AuthenticatedUser): Promise<IClass[]> {
  const { schoolId, teacherId } = requireTeacherContext(actor);
  return ClassModel.find({
    schoolId,
    teacherIds: teacherId,
  }).sort({ isArchived: 1, createdAt: -1 });
}

export async function getTeacherDashboard(actor: AuthenticatedUser) {
  const { schoolId } = requireTeacherContext(actor);
  const classes = await getTeacherClasses(actor);
  const classIds = classes.map((c) => c._id);

  const uniqueStudentIds = new Set<string>();
  for (const cls of classes) {
    for (const sid of cls.studentIds) {
      uniqueStudentIds.add(sid.toString());
    }
  }

  const [
    assignedExperimentsCount,
    pendingSubmissionsCount,
    recentlyCompleted,
    activeAssignments,
  ] =
    classIds.length > 0
      ? await Promise.all([
          Assignment.countDocuments({ schoolId, classId: { $in: classIds } }),
          Submission.countDocuments({
            schoolId,
            classId: { $in: classIds },
            status: { $in: ['submitted', 'completed'] },
          }),
          Submission.find({
            schoolId,
            classId: { $in: classIds },
            status: { $in: ['submitted', 'completed', 'reviewed', 'graded'] },
          })
            .sort({ updatedAt: -1 })
            .limit(6)
            .populate('studentId', 'firstName lastName email')
            .populate('experimentId', 'title subject')
            .populate('classId', 'name subject'),
          Assignment.find({
            schoolId,
            classId: { $in: classIds },
            status: 'active',
          })
            .sort({ dueDate: 1, createdAt: -1 })
            .limit(5)
            .populate('classId', 'name gradeLevel')
            .populate('experimentId', 'title subject'),
        ])
      : [0, 0, [], []];

  return {
    totals: {
      classes: classes.filter((c) => !c.isArchived).length,
      students: uniqueStudentIds.size,
      assignedExperiments: assignedExperimentsCount,
      pendingSubmissions: pendingSubmissionsCount,
      recentlyCompleted: recentlyCompleted.length,
    },
    recentCompleted: recentlyCompleted,
    activeAssignments,
  };
}

export async function listTeacherAuthorizedStudents(actor: AuthenticatedUser) {
  const { schoolId } = requireTeacherContext(actor);
  const classes = await getTeacherClasses(actor);

  const studentClassesMap = new Map<string, Array<{ id: string; name: string; subject: string }>>();
  for (const cls of classes) {
    for (const sid of cls.studentIds) {
      const key = sid.toString();
      const arr = studentClassesMap.get(key) ?? [];
      arr.push({ id: cls._id.toString(), name: cls.name, subject: cls.subject });
      studentClassesMap.set(key, arr);
    }
  }

  const studentIds = Array.from(studentClassesMap.keys()).map(
    (id) => new mongoose.Types.ObjectId(id)
  );
  if (studentIds.length === 0) {
    return { students: [] };
  }

  const [studentDocs, submissionStats] = await Promise.all([
    User.find({
      _id: { $in: studentIds },
      schoolId,
      role: 'student',
    })
      .sort({ lastName: 1, firstName: 1 })
      .select('firstName lastName email status gradeOrSubject bio lastLoginAt'),
    Submission.aggregate<{ _id: mongoose.Types.ObjectId; total: number; pending: number }>([
      {
        $match: {
          schoolId,
          classId: { $in: classes.map((c) => c._id) },
          studentId: { $in: studentIds },
        },
      },
      {
        $group: {
          _id: '$studentId',
          total: { $sum: 1 },
          pending: {
            $sum: { $cond: [{ $in: ['$status', ['submitted', 'completed']] }, 1, 0] },
          },
        },
      },
    ]),
  ]);

  const subMap = new Map(submissionStats.map((s) => [s._id.toString(), s]));

  return {
    students: studentDocs.map((st) => {
      const id = st._id.toString();
      const stats = subMap.get(id);
      return {
        id,
        firstName: st.firstName,
        lastName: st.lastName,
        email: st.email,
        status: st.status,
        gradeOrSubject: st.gradeOrSubject ?? '—',
        bio: st.bio,
        classes: studentClassesMap.get(id) ?? [],
        submissionsCount: stats?.total ?? 0,
        pendingReviewCount: stats?.pending ?? 0,
      };
    }),
  };
}

export async function getTeacherStudentDetails(
  actor: AuthenticatedUser,
  studentId: string
) {
  const { schoolId } = requireTeacherContext(actor);
  const classes = await getTeacherClasses(actor);

  const enrolledClasses = classes.filter((cls) =>
    cls.studentIds.some((sid) => sid.toString() === studentId)
  );

  if (enrolledClasses.length === 0) {
    throw new AppError(
      'You are not authorized to view this student',
      403,
      'FORBIDDEN_STUDENT_ACCESS'
    );
  }

  const student = await User.findOne({
    _id: new mongoose.Types.ObjectId(studentId),
    schoolId,
    role: 'student',
  }).select('firstName lastName email status gradeOrSubject bio lastLoginAt createdAt');

  if (!student) {
    throw new AppError('Student not found', 404, 'USER_NOT_FOUND');
  }

  const submissions = await Submission.find({
    schoolId,
    classId: { $in: enrolledClasses.map((c) => c._id) },
    studentId: student._id,
  })
    .sort({ updatedAt: -1 })
    .populate('experimentId', 'title subject')
    .populate('classId', 'name');

  return {
    student,
    classes: enrolledClasses.map((c) => ({
      id: c._id.toString(),
      name: c.name,
      subject: c.subject,
      gradeLevel: c.gradeLevel,
    })),
    submissions,
  };
}

export async function listRosterCandidates(actor: AuthenticatedUser, search?: string) {
  const { schoolId } = requireTeacherContext(actor);
  const filter: mongoose.FilterQuery<{ schoolId: mongoose.Types.ObjectId; role: string; status: string; $or?: unknown[] }> = {
    schoolId,
    role: 'student',
    status: 'active',
  };

  if (search) {
    const safeRegex = new RegExp(escapeRegex(search), 'i');
    filter.$or = [{ firstName: safeRegex }, { lastName: safeRegex }, { email: safeRegex }];
  }

  const candidates = await User.find(filter)
    .sort({ lastName: 1, firstName: 1 })
    .limit(100)
    .select('firstName lastName email gradeOrSubject');

  return candidates.map((u) => ({
    id: u._id.toString(),
    firstName: u.firstName,
    lastName: u.lastName,
    email: u.email,
    gradeOrSubject: u.gradeOrSubject ?? '—',
  }));
}

export async function listTeacherAssignments(
  actor: AuthenticatedUser,
  query: ListAssignmentsQueryInput
) {
  const { schoolId } = requireTeacherContext(actor);
  const classes = await getTeacherClasses(actor);
  const authorizedClassIds = new Set(classes.map((c) => c._id.toString()));

  if (query.classId && !authorizedClassIds.has(query.classId)) {
    throw new AppError(
      'You are not authorized to access assignments for this class',
      403,
      'FORBIDDEN_CLASS_ACCESS'
    );
  }

  const filter: mongoose.FilterQuery<IAssignment> = {
    schoolId,
    classId: query.classId
      ? new mongoose.Types.ObjectId(query.classId)
      : { $in: classes.map((c) => c._id) },
  };

  if (query.status) {
    filter.status = query.status;
  }
  if (query.search) {
    filter.title = new RegExp(escapeRegex(query.search), 'i');
  }

  const skip = (query.page - 1) * query.limit;
  const [docs, total] = await Promise.all([
    Assignment.find(filter)
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(query.limit)
      .populate('classId', 'name subject gradeLevel studentIds')
      .populate('experimentId', 'title subject difficulty estimatedDurationMinutes'),
    Assignment.countDocuments(filter),
  ]);

  const assignmentIds = docs.map((d) => d._id);
  const submissionCountsRaw =
    assignmentIds.length > 0
      ? await Submission.aggregate<{
          _id: mongoose.Types.ObjectId;
          total: number;
          submitted: number;
          reviewed: number;
        }>([
          { $match: { schoolId, assignmentId: { $in: assignmentIds } } },
          {
            $group: {
              _id: '$assignmentId',
              total: { $sum: 1 },
              submitted: {
                $sum: {
                  $cond: [
                    { $in: ['$status', ['submitted', 'completed', 'reviewed', 'graded']] },
                    1,
                    0,
                  ],
                },
              },
              reviewed: {
                $sum: { $cond: [{ $in: ['$status', ['reviewed', 'graded']] }, 1, 0] },
              },
            },
          },
        ])
      : [];

  const subCountMap = new Map(submissionCountsRaw.map((r) => [r._id.toString(), r]));

  const assignments = docs.map((doc) => {
    const json = doc.toJSON() as Record<string, unknown>;
    const cls = doc.classId as unknown as { studentIds?: unknown[] } | null;
    const stats = subCountMap.get(doc._id.toString());
    return {
      ...json,
      enrolledStudentsCount: cls?.studentIds?.length ?? 0,
      submissionsCount: stats?.submitted ?? 0,
      reviewedCount: stats?.reviewed ?? 0,
    };
  });

  return {
    assignments,
    meta: {
      page: query.page,
      limit: query.limit,
      total,
      totalPages: Math.max(1, Math.ceil(total / query.limit)),
    },
  };
}

export async function createTeacherAssignment(
  actor: AuthenticatedUser,
  input: CreateAssignmentInput
) {
  const { schoolId, teacherId } = requireTeacherContext(actor);

  const classDoc = await ClassModel.findById(input.classId);
  if (!classDoc) {
    throw new AppError('Class not found', 404, 'CLASS_NOT_FOUND');
  }
  if (classDoc.schoolId.toString() !== schoolId.toString()) {
    throw new AppError('Cross-school access is forbidden', 403, 'FORBIDDEN_SCHOOL_SCOPE');
  }
  if (!classDoc.teacherIds.some((t: mongoose.Types.ObjectId) => t.toString() === actor.id)) {
    throw new AppError(
      'You are not authorized to assign experiments to this class',
      403,
      'FORBIDDEN_CLASS_ACCESS'
    );
  }

  const experiment = await Experiment.findById(input.experimentId);
  if (!experiment || experiment.status !== 'published') {
    throw new AppError(
      'Only published experiments can be assigned to classes',
      400,
      'EXPERIMENT_NOT_PUBLISHED'
    );
  }

  const created = await Assignment.create({
    schoolId,
    classId: classDoc._id,
    experimentId: experiment._id,
    teacherId,
    title: input.title,
    instructions: input.instructions,
    dueDate: input.dueDate ? new Date(input.dueDate) : null,
    maxScore: input.maxScore,
    status: 'active',
  });

  await recordAuditLog({
    actor,
    action: 'ASSIGNMENT_CREATED',
    targetType: 'school',
    targetId: created._id.toString(),
    schoolId: schoolId.toString(),
    summary: `Assigned "${experiment.title}" to class "${classDoc.name}"`,
  });

  return created;
}

export async function updateTeacherAssignment(
  actor: AuthenticatedUser,
  assignmentId: string,
  input: UpdateAssignmentInput
) {
  const { schoolId } = requireTeacherContext(actor);
  const classes = await getTeacherClasses(actor);
  const authorizedClassIds = new Set(classes.map((c) => c._id.toString()));

  const assignment = await Assignment.findById(assignmentId);
  if (!assignment) {
    throw new AppError('Assignment not found', 404, 'ASSIGNMENT_NOT_FOUND');
  }
  if (
    assignment.schoolId.toString() !== schoolId.toString() ||
    !authorizedClassIds.has(assignment.classId.toString())
  ) {
    throw new AppError(
      'You are not authorized to modify this assignment',
      403,
      'FORBIDDEN_CLASS_ACCESS'
    );
  }

  if (input.title !== undefined) assignment.title = input.title;
  if (input.instructions !== undefined) assignment.instructions = input.instructions;
  if (input.dueDate !== undefined) {
    assignment.dueDate = input.dueDate ? new Date(input.dueDate) : null;
  }
  if (input.maxScore !== undefined) assignment.maxScore = input.maxScore;
  if (input.status !== undefined) assignment.status = input.status;

  await assignment.save();
  return assignment;
}

export async function getTeacherStudentProgress(
  actor: AuthenticatedUser,
  query: TeacherProgressQueryInput
) {
  const { schoolId } = requireTeacherContext(actor);
  const classes = await getTeacherClasses(actor);
  const authorizedClassMap = new Map(classes.map((c) => [c._id.toString(), c]));

  if (query.classId && !authorizedClassMap.has(query.classId)) {
    throw new AppError(
      'You are not authorized to access this class progress',
      403,
      'FORBIDDEN_CLASS_ACCESS'
    );
  }

  const targetClassIds = query.classId
    ? [new mongoose.Types.ObjectId(query.classId)]
    : classes.map((c) => c._id);

  if (targetClassIds.length === 0) {
    return {
      summary: { notStarted: 0, inProgress: 0, submitted: 0, reviewed: 0, overdue: 0 },
      rows: [],
    };
  }

  const assignmentFilter: mongoose.FilterQuery<IAssignment> = {
    schoolId,
    classId: { $in: targetClassIds },
  };
  if (query.assignmentId) {
    assignmentFilter._id = new mongoose.Types.ObjectId(query.assignmentId);
  }

  const assignments = await Assignment.find(assignmentFilter)
    .sort({ dueDate: 1, createdAt: -1 })
    .populate('experimentId', 'title subject');

  const assignmentIds = assignments.map((a) => a._id);
  const allStudentIds = new Set<string>();
  for (const a of assignments) {
    const cls = authorizedClassMap.get(a.classId.toString());
    if (cls) {
      for (const sid of cls.studentIds) allStudentIds.add(sid.toString());
    }
  }

  const [students, submissions] = await Promise.all([
    allStudentIds.size > 0
      ? User.find({
          _id: { $in: Array.from(allStudentIds).map((id) => new mongoose.Types.ObjectId(id)) },
          schoolId,
        }).select('firstName lastName email')
      : [],
    assignmentIds.length > 0
      ? Submission.find({
          schoolId,
          assignmentId: { $in: assignmentIds },
        })
      : [],
  ]);

  const studentMap = new Map(students.map((s) => [s._id.toString(), s]));
  const submissionMap = new Map<string, ISubmission>();
  for (const sub of submissions) {
    if (sub.assignmentId) {
      submissionMap.set(`${sub.assignmentId.toString()}:${sub.studentId.toString()}`, sub);
    }
  }

  const now = Date.now();
  const summary = { notStarted: 0, inProgress: 0, submitted: 0, reviewed: 0, overdue: 0 };

  type ProgressState = 'not_started' | 'in_progress' | 'submitted' | 'reviewed';
  const rows: Array<{
    assignmentId: string;
    assignmentTitle: string;
    experimentTitle: string;
    subject: string;
    classId: string;
    className: string;
    studentId: string;
    studentName: string;
    studentEmail: string;
    dueDate: Date | null;
    progressState: ProgressState;
    isOverdue: boolean;
    submissionId: string | null;
    score: number | null;
    updatedAt: Date | null;
  }> = [];

  for (const assignment of assignments) {
    const cls = authorizedClassMap.get(assignment.classId.toString());
    if (!cls) continue;
    const exp = assignment.experimentId as unknown as { title?: string; subject?: string } | null;

    for (const sid of cls.studentIds) {
      const student = studentMap.get(sid.toString());
      if (!student) continue;

      const sub = submissionMap.get(`${assignment._id.toString()}:${student._id.toString()}`);
      let progressState: ProgressState = 'not_started';
      if (sub) {
        if (sub.status === 'in_progress') progressState = 'in_progress';
        else if (sub.status === 'submitted' || sub.status === 'completed') {
          progressState = 'submitted';
        } else {
          progressState = 'reviewed';
        }
      }

      const isOverdue = Boolean(
        assignment.dueDate &&
          assignment.dueDate.getTime() < now &&
          (progressState === 'not_started' || progressState === 'in_progress')
      );

      if (progressState === 'not_started') summary.notStarted += 1;
      if (progressState === 'in_progress') summary.inProgress += 1;
      if (progressState === 'submitted') summary.submitted += 1;
      if (progressState === 'reviewed') summary.reviewed += 1;
      if (isOverdue) summary.overdue += 1;

      const row = {
        assignmentId: assignment._id.toString(),
        assignmentTitle: assignment.title,
        experimentTitle: exp?.title ?? 'Experiment',
        subject: exp?.subject ?? cls.subject,
        classId: cls._id.toString(),
        className: cls.name,
        studentId: student._id.toString(),
        studentName: `${student.firstName} ${student.lastName}`,
        studentEmail: student.email,
        dueDate: assignment.dueDate ?? null,
        progressState,
        isOverdue,
        submissionId: sub ? sub._id.toString() : null,
        score: sub?.score ?? null,
        updatedAt: sub?.updatedAt ?? null,
      };

      if (query.progressState) {
        if (query.progressState === 'overdue' && !row.isOverdue) continue;
        if (query.progressState !== 'overdue' && row.progressState !== query.progressState) {
          continue;
        }
      }

      if (query.search) {
        const term = query.search.toLowerCase();
        const matches =
          row.studentName.toLowerCase().includes(term) ||
          row.studentEmail.toLowerCase().includes(term) ||
          row.assignmentTitle.toLowerCase().includes(term);
        if (!matches) continue;
      }

      rows.push(row);
    }
  }

  return { summary, rows };
}

export async function listTeacherSubmissions(
  actor: AuthenticatedUser,
  query: ListSubmissionsQueryInput
) {
  const { schoolId } = requireTeacherContext(actor);
  const classes = await getTeacherClasses(actor);
  const authorizedClassIds = new Set(classes.map((c) => c._id.toString()));

  if (query.classId && !authorizedClassIds.has(query.classId)) {
    throw new AppError(
      'You are not authorized to access submissions for this class',
      403,
      'FORBIDDEN_CLASS_ACCESS'
    );
  }

  const filter: mongoose.FilterQuery<ISubmission> = {
    schoolId,
    classId: query.classId
      ? new mongoose.Types.ObjectId(query.classId)
      : { $in: classes.map((c) => c._id) },
  };

  if (query.assignmentId) {
    filter.assignmentId = new mongoose.Types.ObjectId(query.assignmentId);
  }
  if (query.status) {
    filter.status = query.status;
  }

  if (query.search) {
    const safeRegex = new RegExp(escapeRegex(query.search), 'i');
    const matchingStudents = await User.find({
      schoolId,
      role: 'student',
      $or: [{ firstName: safeRegex }, { lastName: safeRegex }, { email: safeRegex }],
    }).select('_id');
    filter.studentId = { $in: matchingStudents.map((s) => s._id) };
  }

  const skip = (query.page - 1) * query.limit;
  const [submissions, total] = await Promise.all([
    Submission.find(filter)
      .sort({ submittedAt: -1, updatedAt: -1 })
      .skip(skip)
      .limit(query.limit)
      .populate('studentId', 'firstName lastName email gradeOrSubject')
      .populate('experimentId', 'title subject')
      .populate('classId', 'name')
      .populate('assignmentId', 'title dueDate maxScore'),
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

export async function getTeacherSubmissionDetails(
  actor: AuthenticatedUser,
  submissionId: string
) {
  const { schoolId } = requireTeacherContext(actor);
  const classes = await getTeacherClasses(actor);
  const authorizedClassIds = new Set(classes.map((c) => c._id.toString()));

  const submission = await Submission.findById(submissionId)
    .populate('studentId', 'firstName lastName email gradeOrSubject')
    .populate('experimentId', 'title subject learningObjectives')
    .populate('classId', 'name subject gradeLevel')
    .populate('assignmentId', 'title instructions dueDate maxScore');

  if (!submission) {
    throw new AppError('Submission not found', 404, 'SUBMISSION_NOT_FOUND');
  }

  if (
    submission.schoolId.toString() !== schoolId.toString() ||
    !submission.classId ||
    !authorizedClassIds.has((submission.classId as unknown as { _id: mongoose.Types.ObjectId })._id.toString())
  ) {
    throw new AppError(
      'You are not authorized to access this submission',
      403,
      'FORBIDDEN_CLASS_ACCESS'
    );
  }

  return submission;
}

export async function reviewTeacherSubmission(
  actor: AuthenticatedUser,
  submissionId: string,
  input: ReviewSubmissionInput
) {
  const { schoolId, teacherId } = requireTeacherContext(actor);
  const classes = await getTeacherClasses(actor);
  const authorizedClassIds = new Set(classes.map((c) => c._id.toString()));

  const submission = await Submission.findById(submissionId);
  if (!submission) {
    throw new AppError('Submission not found', 404, 'SUBMISSION_NOT_FOUND');
  }

  if (
    submission.schoolId.toString() !== schoolId.toString() ||
    !submission.classId ||
    !authorizedClassIds.has(submission.classId.toString())
  ) {
    throw new AppError(
      'You are not authorized to review this submission',
      403,
      'FORBIDDEN_CLASS_ACCESS'
    );
  }

  submission.teacherFeedback = input.teacherFeedback;
  if (input.score !== undefined) {
    submission.score = input.score;
  }
  submission.status = input.score !== null && input.score !== undefined && input.markAs === 'graded'
    ? 'graded'
    : 'reviewed';
  submission.reviewedBy = teacherId;
  submission.reviewedAt = new Date();
  if (!submission.completedAt) {
    submission.completedAt = new Date();
  }

  await submission.save();

  await recordAuditLog({
    actor,
    action: 'SUBMISSION_REVIEWED',
    targetType: 'school',
    targetId: submission._id.toString(),
    schoolId: schoolId.toString(),
    summary: `Reviewed student submission ${submission._id.toString()}`,
    metadata: { status: submission.status, score: submission.score },
  });

  return getTeacherSubmissionDetails(actor, submission._id.toString());
}
