import mongoose from 'mongoose';
import { AuthenticatedUser } from '../middleware/auth';
import { Assignment, IAssignment } from '../models/assignment.model';
import { ClassModel } from '../models/class.model';
import { ExperimentSubject } from '../models/experiment.model';
import { School } from '../models/school.model';
import { Submission } from '../models/submission.model';
import { User } from '../models/user.model';
import { AppError } from '../utils/appError';
import {
  COMPLETED_SUBMISSION_STATUSES,
  REVIEWED_SUBMISSION_STATUSES,
  buildDateRangeFilter,
  serializeCsv,
  toObjectIdIfValid,
} from '../utils/reportHelpers';
import { AnalyticsUsageQueryInput } from '../validators/platform.validator';
import { SchoolReportsQueryInput } from '../validators/schoolAdmin.validator';
import { StudentReportsQueryInput } from '../validators/student.validator';
import { TeacherReportsQueryInput } from '../validators/teacher.validator';
import { getOrCreatePlatformSettings } from './platform.service';

// ---------------------------------------------------------------------------
// 1. STUDENT REPORTS (Own records only)
// ---------------------------------------------------------------------------

export async function getStudentReports(
  actor: AuthenticatedUser,
  query: StudentReportsQueryInput = {}
) {
  if (!actor.schoolId) {
    throw new AppError('No school assigned to this student account', 403, 'TENANT_MISSING');
  }
  const schoolId = new mongoose.Types.ObjectId(actor.schoolId);
  const studentId = new mongoose.Types.ObjectId(actor.id);

  const enrolledClasses = await ClassModel.find({
    schoolId,
    studentIds: studentId,
  })
    .sort({ name: 1 })
    .select('_id name subject gradeLevel');

  if (query.classId) {
    const allowed = enrolledClasses.some((c) => c._id.toString() === query.classId);
    if (!allowed) {
      throw new AppError(
        'You are not authorized to access reports for this class',
        403,
        'FORBIDDEN_CLASS_ACCESS'
      );
    }
  }

  const submissionMatch: Record<string, unknown> = {
    schoolId,
    studentId,
  };
  if (query.classId) {
    submissionMatch.classId = new mongoose.Types.ObjectId(query.classId);
  }
  if (query.subject) {
    submissionMatch.subject = query.subject;
  }
  const dateRange = buildDateRangeFilter({
    startDate: query.startDate,
    endDate: query.endDate,
  });
  if (dateRange) {
    submissionMatch.createdAt = dateRange;
  }

  const [overviewRaw, subjectRaw, historyDocs, settings] = await Promise.all([
    Submission.aggregate<{
      _id: null;
      totalRuns: number;
      completedRuns: number;
      reviewedRuns: number;
      avgScore: number | null;
      highestScore: number | null;
      lowestScore: number | null;
      totalDurationMinutes: number;
    }>([
      { $match: submissionMatch },
      {
        $group: {
          _id: null,
          totalRuns: { $sum: 1 },
          completedRuns: {
            $sum: { $cond: [{ $in: ['$status', COMPLETED_SUBMISSION_STATUSES] }, 1, 0] },
          },
          reviewedRuns: {
            $sum: { $cond: [{ $in: ['$status', REVIEWED_SUBMISSION_STATUSES] }, 1, 0] },
          },
          avgScore: { $avg: '$score' },
          highestScore: { $max: '$score' },
          lowestScore: { $min: '$score' },
          totalDurationMinutes: { $sum: '$durationMinutes' },
        },
      },
    ]),
    Submission.aggregate<{
      _id: ExperimentSubject;
      totalRuns: number;
      completedRuns: number;
      avgScore: number | null;
    }>([
      { $match: submissionMatch },
      {
        $group: {
          _id: '$subject',
          totalRuns: { $sum: 1 },
          completedRuns: {
            $sum: { $cond: [{ $in: ['$status', COMPLETED_SUBMISSION_STATUSES] }, 1, 0] },
          },
          avgScore: { $avg: '$score' },
        },
      },
      { $sort: { _id: 1 } },
    ]),
    Submission.find(submissionMatch)
      .sort({ submittedAt: -1, updatedAt: -1 })
      .limit(100)
      .populate('experimentId', 'title subject topic difficulty')
      .populate('classId', 'name gradeLevel')
      .populate('assignmentId', 'title maxScore dueDate'),
    getOrCreatePlatformSettings(),
  ]);

  const ov = overviewRaw[0];
  const totalRuns = ov?.totalRuns ?? 0;
  const completedRuns = ov?.completedRuns ?? 0;

  const scoreTrend = historyDocs
    .filter((doc) => doc.score !== null && doc.score !== undefined)
    .slice()
    .reverse()
    .map((doc) => {
      const exp = doc.experimentId as unknown as { title?: string } | null;
      const assign = doc.assignmentId as unknown as { maxScore?: number } | null;
      const dateObj = doc.reviewedAt ?? doc.submittedAt ?? doc.updatedAt;
      return {
        submissionId: doc._id.toString(),
        date: dateObj.toISOString().slice(0, 10),
        experimentTitle: exp?.title ?? 'Virtual Experiment',
        subject: doc.subject,
        score: doc.score as number,
        maxScore: assign?.maxScore ?? 100,
      };
    });

  const history = historyDocs.map((doc) => {
    const exp = doc.experimentId as unknown as {
      _id?: mongoose.Types.ObjectId;
      title?: string;
      subject?: string;
      topic?: string;
    } | null;
    const cls = doc.classId as unknown as { _id?: mongoose.Types.ObjectId; name?: string } | null;
    const assign = doc.assignmentId as unknown as {
      _id?: mongoose.Types.ObjectId;
      title?: string;
      maxScore?: number;
    } | null;

    return {
      _id: doc._id.toString(),
      experimentTitle: exp?.title ?? 'Virtual Experiment',
      experimentId: exp?._id?.toString() ?? '',
      subject: doc.subject,
      topic: exp?.topic ?? '',
      className: cls?.name ?? 'Self Exploration',
      assignmentTitle: assign?.title ?? null,
      maxScore: assign?.maxScore ?? 100,
      status: doc.status,
      score: doc.score ?? null,
      durationMinutes: doc.durationMinutes,
      observationsCount: doc.observations.length,
      measurementsCount: doc.measurements.length,
      observations: doc.observations,
      measurements: doc.measurements,
      answers: doc.answers,
      conclusion: doc.conclusion ?? '',
      teacherFeedback: doc.teacherFeedback ?? '',
      submittedAt: doc.submittedAt ?? null,
      reviewedAt: doc.reviewedAt ?? null,
      updatedAt: doc.updatedAt,
    };
  });

  return {
    overview: {
      totalRuns,
      completedRuns,
      reviewedRuns: ov?.reviewedRuns ?? 0,
      completionRate: totalRuns > 0 ? Math.round((completedRuns / totalRuns) * 100) : 0,
      avgScore: ov?.avgScore !== null && ov?.avgScore !== undefined ? Math.round(ov.avgScore) : null,
      highestScore: ov?.highestScore ?? null,
      lowestScore: ov?.lowestScore ?? null,
      totalDurationMinutes: ov?.totalDurationMinutes ?? 0,
    },
    allowExportReports: settings.adminPermissions?.allowStudentExportReports ?? true,
    classes: enrolledClasses.map((c) => ({
      _id: c._id.toString(),
      name: c.name,
      subject: c.subject,
    })),
    subjectBreakdown: subjectRaw.map((row) => ({
      subject: row._id,
      totalRuns: row.totalRuns,
      completedRuns: row.completedRuns,
      avgScore: row.avgScore !== null ? Math.round(row.avgScore) : null,
    })),
    scoreTrend,
    history,
  };
}

export async function exportStudentReportsCsv(
  actor: AuthenticatedUser,
  query: StudentReportsQueryInput = {}
): Promise<string> {
  const report = await getStudentReports(actor, query);
  if (!report.allowExportReports) {
    throw new AppError(
      'Student report export is currently disabled by platform administrators',
      403,
      'REPORT_EXPORT_DISABLED'
    );
  }

  return serializeCsv(
    [
      'Date',
      'Experiment',
      'Subject',
      'Class',
      'Status',
      'Score',
      'Max Score',
      'Duration (min)',
      'Observations Count',
      'Teacher Feedback',
      'Conclusion',
    ],
    report.history.map((item) => [
      (item.submittedAt ?? item.updatedAt).toISOString().slice(0, 10),
      item.experimentTitle,
      item.subject,
      item.className,
      item.status,
      item.score !== null ? item.score : 'Ungraded',
      item.maxScore,
      item.durationMinutes,
      item.observationsCount,
      item.teacherFeedback,
      item.conclusion,
    ])
  );
}

// ---------------------------------------------------------------------------
// 2. TEACHER ASSESSMENT & CLASS REPORTS (Authorized classes only)
// ---------------------------------------------------------------------------

export async function getTeacherReports(
  actor: AuthenticatedUser,
  query: TeacherReportsQueryInput = {}
) {
  if (!actor.schoolId) {
    throw new AppError('No school assigned to this teacher account', 403, 'TENANT_MISSING');
  }
  const schoolId = new mongoose.Types.ObjectId(actor.schoolId);
  const teacherId = new mongoose.Types.ObjectId(actor.id);

  const authorizedClasses = await ClassModel.find({
    schoolId,
    teacherIds: teacherId,
  }).sort({ isArchived: 1, name: 1 });

  const classMap = new Map(authorizedClasses.map((c) => [c._id.toString(), c]));

  if (query.classId && !classMap.has(query.classId)) {
    throw new AppError(
      'You are not authorized to access reports for this class',
      403,
      'FORBIDDEN_CLASS_ACCESS'
    );
  }

  const targetClasses = query.classId
    ? authorizedClasses.filter((c) => c._id.toString() === query.classId)
    : authorizedClasses;
  const targetClassIds = targetClasses.map((c) => c._id);

  if (targetClassIds.length === 0) {
    return {
      summary: {
        totalSubmissions: 0,
        completedRuns: 0,
        reviewedRuns: 0,
        pendingReviewCount: 0,
        completionRate: 0,
        avgScore: null,
        overdueCount: 0,
        studentsNeedingSupportCount: 0,
      },
      classes: authorizedClasses.map((c) => ({
        _id: c._id.toString(),
        name: c.name,
        subject: c.subject,
      })),
      classStats: [],
      subjectStats: [],
      completionTrend: [],
      studentsNeedingSupport: [],
    };
  }

  const submissionMatch: Record<string, unknown> = {
    schoolId,
    classId: { $in: targetClassIds },
  };
  if (query.subject) {
    submissionMatch.subject = query.subject;
  }
  const dateRange = buildDateRangeFilter({
    startDate: query.startDate,
    endDate: query.endDate,
  });
  if (dateRange) {
    submissionMatch.createdAt = dateRange;
  }

  const assignmentFilter: mongoose.FilterQuery<IAssignment> = {
    schoolId,
    classId: { $in: targetClassIds },
  };

  const uniqueStudentIds = new Set<string>();
  for (const cls of targetClasses) {
    for (const sid of cls.studentIds) uniqueStudentIds.add(sid.toString());
  }

  const [
    classAggRaw,
    subjectAggRaw,
    trendAggRaw,
    studentAggRaw,
    assignments,
    students,
    assignmentSubmissions,
  ] = await Promise.all([
    Submission.aggregate<{
      _id: mongoose.Types.ObjectId;
      totalSubmissions: number;
      completedRuns: number;
      reviewedRuns: number;
      pendingReviewCount: number;
      avgScore: number | null;
    }>([
      { $match: submissionMatch },
      {
        $group: {
          _id: '$classId',
          totalSubmissions: { $sum: 1 },
          completedRuns: {
            $sum: { $cond: [{ $in: ['$status', COMPLETED_SUBMISSION_STATUSES] }, 1, 0] },
          },
          reviewedRuns: {
            $sum: { $cond: [{ $in: ['$status', REVIEWED_SUBMISSION_STATUSES] }, 1, 0] },
          },
          pendingReviewCount: {
            $sum: { $cond: [{ $in: ['$status', ['submitted', 'completed']] }, 1, 0] },
          },
          avgScore: { $avg: '$score' },
        },
      },
    ]),
    Submission.aggregate<{
      _id: ExperimentSubject;
      totalSubmissions: number;
      completedRuns: number;
      reviewedRuns: number;
      avgScore: number | null;
    }>([
      { $match: submissionMatch },
      {
        $group: {
          _id: '$subject',
          totalSubmissions: { $sum: 1 },
          completedRuns: {
            $sum: { $cond: [{ $in: ['$status', COMPLETED_SUBMISSION_STATUSES] }, 1, 0] },
          },
          reviewedRuns: {
            $sum: { $cond: [{ $in: ['$status', REVIEWED_SUBMISSION_STATUSES] }, 1, 0] },
          },
          avgScore: { $avg: '$score' },
        },
      },
      { $sort: { _id: 1 } },
    ]),
    Submission.aggregate<{
      _id: string;
      totalRuns: number;
      completedRuns: number;
      avgScore: number | null;
    }>([
      { $match: submissionMatch },
      {
        $group: {
          _id: { $dateToString: { format: '%Y-%m-%d', date: '$createdAt' } },
          totalRuns: { $sum: 1 },
          completedRuns: {
            $sum: { $cond: [{ $in: ['$status', COMPLETED_SUBMISSION_STATUSES] }, 1, 0] },
          },
          avgScore: { $avg: '$score' },
        },
      },
      { $sort: { _id: 1 } },
    ]),
    Submission.aggregate<{
      _id: mongoose.Types.ObjectId;
      totalRuns: number;
      completedRuns: number;
      avgScore: number | null;
      lowScoreCount: number;
    }>([
      { $match: submissionMatch },
      {
        $group: {
          _id: '$studentId',
          totalRuns: { $sum: 1 },
          completedRuns: {
            $sum: { $cond: [{ $in: ['$status', COMPLETED_SUBMISSION_STATUSES] }, 1, 0] },
          },
          avgScore: { $avg: '$score' },
          lowScoreCount: {
            $sum: {
              $cond: [
                { $and: [{ $ne: ['$score', null] }, { $lt: ['$score', 65] }] },
                1,
                0,
              ],
            },
          },
        },
      },
    ]),
    Assignment.find(assignmentFilter).populate('experimentId', 'subject'),
    uniqueStudentIds.size > 0
      ? User.find({
          _id: { $in: Array.from(uniqueStudentIds).map((id) => new mongoose.Types.ObjectId(id)) },
          schoolId,
          role: 'student',
        }).select('firstName lastName email gradeOrSubject')
      : [],
    Submission.find({
      schoolId,
      classId: { $in: targetClassIds },
      assignmentId: { $ne: null },
    }).select('assignmentId studentId status'),
  ]);

  const filteredAssignments = query.subject
    ? assignments.filter((a) => {
        const exp = a.experimentId as unknown as { subject?: string } | null;
        return exp?.subject === query.subject;
      })
    : assignments;

  const submissionStatusByAssignStudent = new Map<string, string>();
  for (const sub of assignmentSubmissions) {
    if (sub.assignmentId) {
      submissionStatusByAssignStudent.set(
        `${sub.assignmentId.toString()}:${sub.studentId.toString()}`,
        sub.status
      );
    }
  }

  const now = Date.now();
  const classOverdueCount = new Map<string, number>();
  const classAssignedCount = new Map<string, number>();
  const studentOverdueCount = new Map<string, number>();
  const studentAssignedCount = new Map<string, number>();

  for (const a of filteredAssignments) {
    const cid = a.classId.toString();
    classAssignedCount.set(cid, (classAssignedCount.get(cid) ?? 0) + 1);
    const cls = classMap.get(cid);
    if (!cls) continue;
    const isPastDue = Boolean(a.dueDate && a.dueDate.getTime() < now && a.status === 'active');

    for (const sidObj of cls.studentIds) {
      const sid = sidObj.toString();
      studentAssignedCount.set(sid, (studentAssignedCount.get(sid) ?? 0) + 1);
      if (isPastDue) {
        const st = submissionStatusByAssignStudent.get(`${a._id.toString()}:${sid}`);
        if (!st || st === 'in_progress') {
          classOverdueCount.set(cid, (classOverdueCount.get(cid) ?? 0) + 1);
          studentOverdueCount.set(sid, (studentOverdueCount.get(sid) ?? 0) + 1);
        }
      }
    }
  }

  const classAggMap = new Map(classAggRaw.map((row) => [row._id.toString(), row]));
  const classStats = targetClasses.map((cls) => {
    const cid = cls._id.toString();
    const agg = classAggMap.get(cid);
    const totalSubmissions = agg?.totalSubmissions ?? 0;
    const completedRuns = agg?.completedRuns ?? 0;
    return {
      classId: cid,
      name: cls.name,
      subject: cls.subject,
      gradeLevel: cls.gradeLevel,
      enrolledCount: cls.studentIds.length,
      assignedCount: classAssignedCount.get(cid) ?? 0,
      totalSubmissions,
      completedRuns,
      reviewedRuns: agg?.reviewedRuns ?? 0,
      pendingReviewCount: agg?.pendingReviewCount ?? 0,
      completionRate:
        totalSubmissions > 0 ? Math.round((completedRuns / totalSubmissions) * 100) : 0,
      avgScore:
        agg?.avgScore !== null && agg?.avgScore !== undefined ? Math.round(agg.avgScore) : null,
      overdueCount: classOverdueCount.get(cid) ?? 0,
    };
  });

  const studentAggMap = new Map(studentAggRaw.map((row) => [row._id.toString(), row]));
  const studentClassesMap = new Map<string, string[]>();
  for (const cls of targetClasses) {
    for (const sid of cls.studentIds) {
      const key = sid.toString();
      const list = studentClassesMap.get(key) ?? [];
      list.push(cls.name);
      studentClassesMap.set(key, list);
    }
  }

  const studentsNeedingSupport = students
    .map((st) => {
      const sid = st._id.toString();
      const agg = studentAggMap.get(sid);
      const overdue = studentOverdueCount.get(sid) ?? 0;
      const assigned = studentAssignedCount.get(sid) ?? 0;
      const completed = agg?.completedRuns ?? 0;
      const totalRuns = agg?.totalRuns ?? 0;
      const avgScore =
        agg?.avgScore !== null && agg?.avgScore !== undefined ? Math.round(agg.avgScore) : null;
      const reasons: string[] = [];

      if (overdue > 0) {
        reasons.push(`${overdue} overdue assignment${overdue > 1 ? 's' : ''}`);
      }
      if (avgScore !== null && avgScore < 65) {
        reasons.push(`Low assessment average (${avgScore}%)`);
      }
      if (assigned > 0 && totalRuns === 0) {
        reasons.push('No assigned experiments started');
      }

      return {
        studentId: sid,
        name: `${st.firstName} ${st.lastName}`,
        email: st.email,
        gradeOrSubject: st.gradeOrSubject ?? '—',
        classNames: studentClassesMap.get(sid) ?? [],
        assignedCount: assigned,
        completedCount: completed,
        avgScore,
        overdueCount: overdue,
        supportReasons: reasons,
      };
    })
    .filter((item) => item.supportReasons.length > 0)
    .sort((a, b) => b.overdueCount - a.overdueCount || (a.avgScore ?? 100) - (b.avgScore ?? 100));

  const totalSubmissions = classStats.reduce((sum, c) => sum + c.totalSubmissions, 0);
  const completedRuns = classStats.reduce((sum, c) => sum + c.completedRuns, 0);
  const reviewedRuns = classStats.reduce((sum, c) => sum + c.reviewedRuns, 0);
  const pendingReviewCount = classStats.reduce((sum, c) => sum + c.pendingReviewCount, 0);
  const overdueCount = classStats.reduce((sum, c) => sum + c.overdueCount, 0);

  const scoredRows = studentAggRaw.filter((r) => r.avgScore !== null);
  const avgScore =
    scoredRows.length > 0
      ? Math.round(scoredRows.reduce((s, r) => s + (r.avgScore ?? 0), 0) / scoredRows.length)
      : null;

  return {
    summary: {
      totalSubmissions,
      completedRuns,
      reviewedRuns,
      pendingReviewCount,
      completionRate: totalSubmissions > 0 ? Math.round((completedRuns / totalSubmissions) * 100) : 0,
      avgScore,
      overdueCount,
      studentsNeedingSupportCount: studentsNeedingSupport.length,
    },
    classes: authorizedClasses.map((c) => ({
      _id: c._id.toString(),
      name: c.name,
      subject: c.subject,
    })),
    classStats,
    subjectStats: subjectAggRaw.map((row) => ({
      subject: row._id,
      totalSubmissions: row.totalSubmissions,
      completedRuns: row.completedRuns,
      reviewedRuns: row.reviewedRuns,
      avgScore: row.avgScore !== null ? Math.round(row.avgScore) : null,
    })),
    completionTrend: trendAggRaw.map((row) => ({
      date: row._id,
      totalRuns: row.totalRuns,
      completedRuns: row.completedRuns,
      avgScore: row.avgScore !== null ? Math.round(row.avgScore) : null,
    })),
    studentsNeedingSupport,
  };
}

export async function exportTeacherReportsCsv(
  actor: AuthenticatedUser,
  query: TeacherReportsQueryInput = {}
): Promise<string> {
  const report = await getTeacherReports(actor, query);

  const classSection = serializeCsv(
    [
      'Section',
      'Class',
      'Subject',
      'Grade',
      'Students',
      'Assigned Labs',
      'Total Submissions',
      'Completed',
      'Reviewed',
      'Completion Rate (%)',
      'Average Score (%)',
      'Overdue Items',
    ],
    report.classStats.map((c) => [
      'Class Summary',
      c.name,
      c.subject,
      c.gradeLevel,
      c.enrolledCount,
      c.assignedCount,
      c.totalSubmissions,
      c.completedRuns,
      c.reviewedRuns,
      c.completionRate,
      c.avgScore !== null ? c.avgScore : 'N/A',
      c.overdueCount,
    ])
  );

  const supportSection = serializeCsv(
    [
      'Section',
      'Student Name',
      'Email',
      'Classes',
      'Completed Labs',
      'Average Score (%)',
      'Overdue Count',
      'Support Reasons',
    ],
    report.studentsNeedingSupport.map((st) => [
      'Support Flagged',
      st.name,
      st.email,
      st.classNames.join('; '),
      st.completedCount,
      st.avgScore !== null ? st.avgScore : 'N/A',
      st.overdueCount,
      st.supportReasons.join('; '),
    ])
  );

  return `${classSection}\r\n${supportSection}`;
}

// ---------------------------------------------------------------------------
// 3. SCHOOL ADMIN REPORTS (Strict schoolId isolation, aggregated + own participation)
// ---------------------------------------------------------------------------

export async function getSchoolReportsFiltered(
  actor: AuthenticatedUser,
  query: SchoolReportsQueryInput = {}
) {
  if (!actor.schoolId) {
    throw new AppError('No school assigned to this account', 403, 'TENANT_MISSING');
  }
  const schoolId = new mongoose.Types.ObjectId(actor.schoolId);

  const allSchoolClasses = await ClassModel.find({ schoolId })
    .sort({ name: 1 })
    .populate('teacherIds', 'firstName lastName');

  if (query.classId) {
    const existsInSchool = allSchoolClasses.some((c) => c._id.toString() === query.classId);
    if (!existsInSchool) {
      throw new AppError(
        'Class not found within your school boundary',
        403,
        'FORBIDDEN_CLASS_ACCESS'
      );
    }
  }

  const submissionMatch: Record<string, unknown> = { schoolId };
  if (query.classId) {
    submissionMatch.classId = new mongoose.Types.ObjectId(query.classId);
  }
  if (query.subject) {
    submissionMatch.subject = query.subject;
  }
  const dateRange = buildDateRangeFilter({
    startDate: query.startDate,
    endDate: query.endDate,
  });
  if (dateRange) {
    submissionMatch.createdAt = dateRange;
  }

  const targetClasses = query.classId
    ? allSchoolClasses.filter((c) => c._id.toString() === query.classId)
    : allSchoolClasses;

  const [
    experimentStatsRaw,
    completionTrendRaw,
    subjectStatsRaw,
    students,
    studentSubmissionStatsRaw,
    classSubmissionStatsRaw,
    classAssignmentCountsRaw,
  ] = await Promise.all([
    Submission.aggregate<{
      _id: mongoose.Types.ObjectId;
      totalRuns: number;
      completedRuns: number;
      avgScore: number | null;
      avgDuration: number;
    }>([
      { $match: submissionMatch },
      {
        $group: {
          _id: '$experimentId',
          totalRuns: { $sum: 1 },
          completedRuns: {
            $sum: { $cond: [{ $in: ['$status', COMPLETED_SUBMISSION_STATUSES] }, 1, 0] },
          },
          avgScore: { $avg: '$score' },
          avgDuration: { $avg: '$durationMinutes' },
        },
      },
      {
        $lookup: {
          from: 'experiments',
          localField: '_id',
          foreignField: '_id',
          as: 'experiment',
        },
      },
      { $unwind: { path: '$experiment', preserveNullAndEmptyArrays: true } },
      { $sort: { totalRuns: -1 } },
    ]),
    Submission.aggregate<{ _id: string; totalRuns: number; completedRuns: number }>([
      { $match: submissionMatch },
      {
        $group: {
          _id: { $dateToString: { format: '%Y-%m-%d', date: '$createdAt' } },
          totalRuns: { $sum: 1 },
          completedRuns: {
            $sum: { $cond: [{ $in: ['$status', COMPLETED_SUBMISSION_STATUSES] }, 1, 0] },
          },
        },
      },
      { $sort: { _id: 1 } },
    ]),
    Submission.aggregate<{
      _id: ExperimentSubject;
      totalRuns: number;
      completedRuns: number;
      avgScore: number | null;
    }>([
      { $match: submissionMatch },
      {
        $group: {
          _id: '$subject',
          totalRuns: { $sum: 1 },
          completedRuns: {
            $sum: { $cond: [{ $in: ['$status', COMPLETED_SUBMISSION_STATUSES] }, 1, 0] },
          },
          avgScore: { $avg: '$score' },
        },
      },
      { $sort: { _id: 1 } },
    ]),
    User.find({ schoolId, role: 'student' })
      .sort({ lastName: 1, firstName: 1 })
      .select('firstName lastName email status gradeOrSubject lastLoginAt'),
    Submission.aggregate<{
      _id: mongoose.Types.ObjectId;
      totalRuns: number;
      completedRuns: number;
      avgScore: number | null;
      lastActivityAt: Date;
    }>([
      { $match: submissionMatch },
      {
        $group: {
          _id: '$studentId',
          totalRuns: { $sum: 1 },
          completedRuns: {
            $sum: { $cond: [{ $in: ['$status', COMPLETED_SUBMISSION_STATUSES] }, 1, 0] },
          },
          avgScore: { $avg: '$score' },
          lastActivityAt: { $max: '$updatedAt' },
        },
      },
    ]),
    Submission.aggregate<{
      _id: mongoose.Types.ObjectId;
      totalRuns: number;
      completedRuns: number;
    }>([
      { $match: { ...submissionMatch, classId: query.classId ? submissionMatch.classId : { $ne: null } } },
      {
        $group: {
          _id: '$classId',
          totalRuns: { $sum: 1 },
          completedRuns: {
            $sum: { $cond: [{ $in: ['$status', COMPLETED_SUBMISSION_STATUSES] }, 1, 0] },
          },
        },
      },
    ]),
    Assignment.aggregate<{ _id: mongoose.Types.ObjectId; count: number }>([
      {
        $match: query.classId
          ? { schoolId, classId: new mongoose.Types.ObjectId(query.classId) }
          : { schoolId },
      },
      { $group: { _id: '$classId', count: { $sum: 1 } } },
    ]),
  ]);

  const studentStatsMap = new Map(studentSubmissionStatsRaw.map((row) => [row._id.toString(), row]));
  const classSubMap = new Map(classSubmissionStatsRaw.map((row) => [row._id.toString(), row]));
  const classAssignMap = new Map(classAssignmentCountsRaw.map((row) => [row._id.toString(), row.count]));

  const studentClassCount = new Map<string, number>();
  for (const cls of allSchoolClasses) {
    for (const sid of cls.studentIds) {
      const key = sid.toString();
      studentClassCount.set(key, (studentClassCount.get(key) ?? 0) + 1);
    }
  }

  const experimentStats = experimentStatsRaw.map((row) => {
    const exp = (row as unknown as { experiment?: { title?: string; subject?: string } })
      .experiment;
    return {
      experimentId: row._id.toString(),
      title: exp?.title ?? 'Unknown Experiment',
      subject: exp?.subject ?? 'physics',
      totalRuns: row.totalRuns,
      completedRuns: row.completedRuns,
      completionRate:
        row.totalRuns > 0 ? Math.round((row.completedRuns / row.totalRuns) * 100) : 0,
      avgScore: row.avgScore !== null ? Math.round(row.avgScore) : null,
      avgDurationMinutes: Math.round(row.avgDuration || 0),
    };
  });

  const filteredStudentPool = query.classId
    ? students.filter((st) =>
        targetClasses.some((cls) =>
          cls.studentIds.some((id: mongoose.Types.ObjectId) => id.toString() === st._id.toString())
        )
      )
    : students;

  const studentParticipation = filteredStudentPool.map((st) => {
    const sid = st._id.toString();
    const sub = studentStatsMap.get(sid);
    const totalRuns = sub?.totalRuns ?? 0;
    const completedRuns = sub?.completedRuns ?? 0;
    return {
      studentId: sid,
      name: `${st.firstName} ${st.lastName}`,
      email: st.email,
      status: st.status,
      gradeOrSubject: st.gradeOrSubject ?? '—',
      enrolledClasses: studentClassCount.get(sid) ?? 0,
      totalRuns,
      completedRuns,
      avgScore:
        sub?.avgScore !== null && sub?.avgScore !== undefined ? Math.round(sub.avgScore) : null,
      lastActivityAt: sub?.lastActivityAt ?? st.lastLoginAt ?? null,
    };
  });

  const classActivity = targetClasses.map((cls) => {
    const cid = cls._id.toString();
    const sub = classSubMap.get(cid);
    const totalRuns = sub?.totalRuns ?? 0;
    const completedRuns = sub?.completedRuns ?? 0;
    const teachers = (
      cls.teacherIds as unknown as Array<{ firstName: string; lastName: string }>
    ).map((t) => `${t.firstName} ${t.lastName}`);

    return {
      classId: cid,
      name: cls.name,
      subject: cls.subject,
      gradeLevel: cls.gradeLevel,
      isArchived: cls.isArchived,
      teachers,
      studentsCount: cls.studentIds.length,
      assignedExperiments: classAssignMap.get(cid) ?? 0,
      totalRuns,
      completedRuns,
      completionRate: totalRuns > 0 ? Math.round((completedRuns / totalRuns) * 100) : 0,
    };
  });

  const totalRuns = experimentStats.reduce((sum, e) => sum + e.totalRuns, 0);
  const completedRuns = experimentStats.reduce((sum, e) => sum + e.completedRuns, 0);
  const activeStudents = studentParticipation.filter((s) => s.totalRuns > 0).length;
  const scoredStudents = studentParticipation.filter((s) => s.avgScore !== null);

  return {
    summary: {
      totalRuns,
      completedRuns,
      completionRate: totalRuns > 0 ? Math.round((completedRuns / totalRuns) * 100) : 0,
      avgScore:
        scoredStudents.length > 0
          ? Math.round(
              scoredStudents.reduce((s, r) => s + (r.avgScore ?? 0), 0) / scoredStudents.length
            )
          : null,
      totalStudents: studentParticipation.length,
      activeStudents,
      participationRate:
        studentParticipation.length > 0
          ? Math.round((activeStudents / studentParticipation.length) * 100)
          : 0,
    },
    classes: allSchoolClasses.map((c) => ({
      _id: c._id.toString(),
      name: c.name,
      subject: c.subject,
    })),
    completionTrend: completionTrendRaw.map((row) => ({
      date: row._id,
      totalRuns: row.totalRuns,
      completedRuns: row.completedRuns,
    })),
    subjectBreakdown: subjectStatsRaw.map((row) => ({
      subject: row._id,
      totalRuns: row.totalRuns,
      completedRuns: row.completedRuns,
      avgScore: row.avgScore !== null ? Math.round(row.avgScore) : null,
    })),
    experimentStats,
    studentParticipation,
    classActivity,
  };
}

export async function exportSchoolReportsCsv(
  actor: AuthenticatedUser,
  query: SchoolReportsQueryInput = {}
): Promise<string> {
  const report = await getSchoolReportsFiltered(actor, query);

  const expSection = serializeCsv(
    [
      'Section',
      'Experiment',
      'Subject',
      'Total Runs',
      'Completed Runs',
      'Completion Rate (%)',
      'Avg Score (%)',
      'Avg Duration (min)',
    ],
    report.experimentStats.map((e) => [
      'Experiment Completion',
      e.title,
      e.subject,
      e.totalRuns,
      e.completedRuns,
      e.completionRate,
      e.avgScore !== null ? e.avgScore : 'N/A',
      e.avgDurationMinutes,
    ])
  );

  const classSection = serializeCsv(
    [
      'Section',
      'Class',
      'Subject',
      'Grade',
      'Enrolled Students',
      'Assigned Labs',
      'Total Runs',
      'Completed Runs',
      'Completion Rate (%)',
    ],
    report.classActivity.map((c) => [
      'Class Activity',
      c.name,
      c.subject,
      c.gradeLevel,
      c.studentsCount,
      c.assignedExperiments,
      c.totalRuns,
      c.completedRuns,
      c.completionRate,
    ])
  );

  return `${expSection}\r\n${classSection}`;
}

// ---------------------------------------------------------------------------
// 4. PLATFORM ADMIN ANALYTICS (System-wide aggregate metrics only, zero student PII)
// ---------------------------------------------------------------------------

export async function getPlatformUsageAnalyticsFiltered(filters: AnalyticsUsageQueryInput) {
  const days = filters.days ?? 30;
  const dateRange = buildDateRangeFilter({
    startDate: filters.startDate,
    endDate: filters.endDate,
    days,
  });

  const matchStage: Record<string, unknown> = {};
  if (dateRange) {
    matchStage.createdAt = dateRange;
  }
  if (filters.subject) {
    matchStage.subject = filters.subject;
  }
  const schoolObjId = toObjectIdIfValid(filters.schoolId);
  if (schoolObjId) {
    matchStage.schoolId = schoolObjId;
  }

  const [
    completionTrendRaw,
    subjectStatsRaw,
    experimentPopularityRaw,
    schools,
    schoolUserCountsRaw,
    schoolSubmissionStatsRaw,
  ] = await Promise.all([
    Submission.aggregate<{ _id: string; totalRuns: number; completedRuns: number }>([
      { $match: matchStage },
      {
        $group: {
          _id: { $dateToString: { format: '%Y-%m-%d', date: '$createdAt' } },
          totalRuns: { $sum: 1 },
          completedRuns: {
            $sum: { $cond: [{ $in: ['$status', COMPLETED_SUBMISSION_STATUSES] }, 1, 0] },
          },
        },
      },
      { $sort: { _id: 1 } },
    ]),
    Submission.aggregate<{
      _id: ExperimentSubject;
      totalRuns: number;
      completedRuns: number;
      avgDurationMinutes: number;
      avgScore: number | null;
    }>([
      { $match: matchStage },
      {
        $group: {
          _id: '$subject',
          totalRuns: { $sum: 1 },
          completedRuns: {
            $sum: { $cond: [{ $in: ['$status', COMPLETED_SUBMISSION_STATUSES] }, 1, 0] },
          },
          avgDurationMinutes: { $avg: '$durationMinutes' },
          avgScore: { $avg: '$score' },
        },
      },
      { $sort: { totalRuns: -1 } },
    ]),
    Submission.aggregate<{
      _id: mongoose.Types.ObjectId;
      totalRuns: number;
      completedRuns: number;
      avgDurationMinutes: number;
      avgScore: number | null;
      schoolIds: mongoose.Types.ObjectId[];
    }>([
      { $match: matchStage },
      {
        $group: {
          _id: '$experimentId',
          totalRuns: { $sum: 1 },
          completedRuns: {
            $sum: { $cond: [{ $in: ['$status', COMPLETED_SUBMISSION_STATUSES] }, 1, 0] },
          },
          avgDurationMinutes: { $avg: '$durationMinutes' },
          avgScore: { $avg: '$score' },
          schoolIds: { $addToSet: '$schoolId' },
        },
      },
      {
        $lookup: {
          from: 'experiments',
          localField: '_id',
          foreignField: '_id',
          as: 'experiment',
        },
      },
      { $unwind: { path: '$experiment', preserveNullAndEmptyArrays: true } },
      { $sort: { totalRuns: -1 } },
    ]),
    School.find(schoolObjId ? { _id: schoolObjId } : {})
      .sort({ name: 1 })
      .select('name code status subscriptionTier'),
    User.aggregate<{ _id: { schoolId: mongoose.Types.ObjectId; role: string }; count: number }>([
      { $match: { schoolId: { $ne: null } } },
      { $group: { _id: { schoolId: '$schoolId', role: '$role' }, count: { $sum: 1 } } },
    ]),
    Submission.aggregate<{
      _id: mongoose.Types.ObjectId;
      totalRuns: number;
      completedRuns: number;
      avgScore: number | null;
      lastActivityAt: Date;
    }>([
      { $match: matchStage },
      {
        $group: {
          _id: '$schoolId',
          totalRuns: { $sum: 1 },
          completedRuns: {
            $sum: { $cond: [{ $in: ['$status', COMPLETED_SUBMISSION_STATUSES] }, 1, 0] },
          },
          avgScore: { $avg: '$score' },
          lastActivityAt: { $max: '$updatedAt' },
        },
      },
    ]),
  ]);

  const userCountMap = new Map<string, { studentsCount: number; teachersCount: number }>();
  for (const row of schoolUserCountsRaw) {
    const sid = row._id.schoolId.toString();
    const cur = userCountMap.get(sid) ?? { studentsCount: 0, teachersCount: 0 };
    if (row._id.role === 'student') cur.studentsCount = row.count;
    if (row._id.role === 'teacher') cur.teachersCount = row.count;
    userCountMap.set(sid, cur);
  }

  const subMap = new Map<
    string,
    { totalRuns: number; completedRuns: number; avgScore: number | null; lastActivityAt: Date }
  >();
  for (const row of schoolSubmissionStatsRaw) {
    subMap.set(row._id.toString(), {
      totalRuns: row.totalRuns,
      completedRuns: row.completedRuns,
      avgScore: row.avgScore,
      lastActivityAt: row.lastActivityAt,
    });
  }

  const schoolActivity = schools.map((school) => {
    const sid = school._id.toString();
    const counts = userCountMap.get(sid) ?? { studentsCount: 0, teachersCount: 0 };
    const sub = subMap.get(sid);
    const totalRuns = sub?.totalRuns ?? 0;
    const completedRuns = sub?.completedRuns ?? 0;
    return {
      schoolId: sid,
      name: school.name,
      code: school.code,
      status: school.status,
      subscriptionTier: school.subscriptionTier,
      studentsCount: counts.studentsCount,
      teachersCount: counts.teachersCount,
      totalRuns,
      completedRuns,
      completionRate: totalRuns > 0 ? Math.round((completedRuns / totalRuns) * 100) : 0,
      avgScore:
        sub?.avgScore !== null && sub?.avgScore !== undefined ? Math.round(sub.avgScore) : null,
      lastActivityAt: sub?.lastActivityAt ?? null,
    };
  });

  const experimentPopularity = experimentPopularityRaw.map((row) => {
    const exp = (
      row as unknown as {
        experiment?: { title?: string; subject?: string; difficulty?: string };
      }
    ).experiment;
    return {
      experimentId: row._id.toString(),
      title: exp?.title ?? 'Unknown Experiment',
      subject: exp?.subject ?? 'physics',
      difficulty: exp?.difficulty ?? 'intermediate',
      totalRuns: row.totalRuns,
      completedRuns: row.completedRuns,
      completionRate:
        row.totalRuns > 0 ? Math.round((row.completedRuns / row.totalRuns) * 100) : 0,
      avgScore: row.avgScore !== null ? Math.round(row.avgScore) : null,
      avgDurationMinutes: Math.round(row.avgDurationMinutes || 0),
      schoolCount: row.schoolIds.length,
    };
  });

  const totalRuns = subjectStatsRaw.reduce((sum, s) => sum + s.totalRuns, 0);
  const completedRuns = subjectStatsRaw.reduce((sum, s) => sum + s.completedRuns, 0);
  const scoredSubjects = subjectStatsRaw.filter((s) => s.avgScore !== null);

  return {
    windowDays: days,
    summary: {
      totalRuns,
      completedRuns,
      completionRate: totalRuns > 0 ? Math.round((completedRuns / totalRuns) * 100) : 0,
      avgScore:
        scoredSubjects.length > 0
          ? Math.round(
              scoredSubjects.reduce((s, r) => s + (r.avgScore ?? 0), 0) / scoredSubjects.length
            )
          : null,
      activeSchoolsCount: schoolActivity.filter((s) => s.totalRuns > 0).length,
      totalSchoolsCount: schoolActivity.length,
    },
    completionTrend: completionTrendRaw.map((row) => ({
      date: row._id,
      totalRuns: row.totalRuns,
      completedRuns: row.completedRuns,
    })),
    subjectStats: subjectStatsRaw.map((row) => ({
      subject: row._id,
      totalRuns: row.totalRuns,
      completedRuns: row.completedRuns,
      avgDurationMinutes: Math.round(row.avgDurationMinutes || 0),
      avgScore: row.avgScore !== null ? Math.round(row.avgScore) : null,
    })),
    experimentPopularity,
    schoolActivity,
  };
}

export async function exportPlatformAnalyticsCsv(
  filters: AnalyticsUsageQueryInput
): Promise<string> {
  const analytics = await getPlatformUsageAnalyticsFiltered(filters);

  const popularityCsv = serializeCsv(
    [
      'Section',
      'Experiment Title',
      'Subject',
      'Total Runs',
      'Completed Runs',
      'Completion Rate (%)',
      'Avg Score (%)',
      'Active Schools',
    ],
    analytics.experimentPopularity.map((e) => [
      'Experiment Popularity',
      e.title,
      e.subject,
      e.totalRuns,
      e.completedRuns,
      e.completionRate,
      e.avgScore !== null ? e.avgScore : 'N/A',
      e.schoolCount,
    ])
  );

  const schoolCsv = serializeCsv(
    [
      'Section',
      'School Name',
      'School Code',
      'Status',
      'Tier',
      'Students',
      'Teachers',
      'Total Runs',
      'Completed Runs',
      'Completion Rate (%)',
    ],
    analytics.schoolActivity.map((s) => [
      'School Activity',
      s.name,
      s.code,
      s.status,
      s.subscriptionTier,
      s.studentsCount,
      s.teachersCount,
      s.totalRuns,
      s.completedRuns,
      s.completionRate,
    ])
  );

  return `${popularityCsv}\r\n${schoolCsv}`;
}
