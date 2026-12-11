import mongoose from 'mongoose';
import { AuthenticatedUser } from '../middleware/auth';
import { Assignment } from '../models/assignment.model';
import { AuditLog } from '../models/auditLog.model';
import { ClassModel } from '../models/class.model';
import { School } from '../models/school.model';
import { Submission } from '../models/submission.model';
import { User } from '../models/user.model';
import { AppError } from '../utils/appError';
import { UpdateSchoolSettingsInput } from '../validators/schoolAdmin.validator';
import { recordAuditLog } from './auditLog.service';

function requireSchoolId(actor: AuthenticatedUser): mongoose.Types.ObjectId {
  if (!actor.schoolId) {
    throw new AppError('No school assigned to this account', 403, 'TENANT_MISSING');
  }
  return new mongoose.Types.ObjectId(actor.schoolId);
}

export async function getSchoolAdminDashboard(actor: AuthenticatedUser) {
  const schoolId = requireSchoolId(actor);

  const [
    school,
    totalStudents,
    activeStudents,
    totalTeachers,
    activeTeachers,
    totalClasses,
    activeClasses,
    assignedExperiments,
    totalSubmissions,
    completedSubmissions,
    recentAssignments,
    classDocs,
    recentLogs,
    subjectActivityRaw,
  ] = await Promise.all([
    School.findById(schoolId).select('name code status subscriptionTier maxStudents maxTeachers'),
    User.countDocuments({ schoolId, role: 'student' }),
    User.countDocuments({ schoolId, role: 'student', status: 'active' }),
    User.countDocuments({ schoolId, role: 'teacher' }),
    User.countDocuments({ schoolId, role: 'teacher', status: 'active' }),
    ClassModel.countDocuments({ schoolId }),
    ClassModel.countDocuments({ schoolId, isArchived: false }),
    Assignment.countDocuments({ schoolId }),
    Submission.countDocuments({ schoolId }),
    Submission.countDocuments({ schoolId, status: { $in: ['completed', 'graded'] } }),
    Assignment.find({ schoolId })
      .sort({ createdAt: -1 })
      .limit(5)
      .populate('classId', 'name gradeLevel subject')
      .populate('experimentId', 'title subject')
      .populate('teacherId', 'firstName lastName'),
    ClassModel.find({ schoolId, isArchived: false })
      .sort({ createdAt: -1 })
      .limit(6)
      .select('name subject gradeLevel teacherIds studentIds'),
    AuditLog.find({ schoolId }).sort({ createdAt: -1 }).limit(8),
    Submission.aggregate<{ _id: string; totalRuns: number; completedRuns: number }>([
      { $match: { schoolId } },
      {
        $group: {
          _id: '$subject',
          totalRuns: { $sum: 1 },
          completedRuns: {
            $sum: {
              $cond: [{ $in: ['$status', ['completed', 'graded']] }, 1, 0],
            },
          },
        },
      },
    ]),
  ]);

  if (!school) {
    throw new AppError('School not found', 404, 'SCHOOL_NOT_FOUND');
  }

  const completionRate =
    totalSubmissions > 0 ? Math.round((completedSubmissions / totalSubmissions) * 100) : 0;

  return {
    school,
    totals: {
      students: totalStudents,
      activeStudents,
      teachers: totalTeachers,
      activeTeachers,
      classes: totalClasses,
      activeClasses,
      assignedExperiments,
      totalSubmissions,
      completedSubmissions,
      completionRate,
    },
    subjectActivity: subjectActivityRaw.map((row) => ({
      subject: row._id,
      totalRuns: row.totalRuns,
      completedRuns: row.completedRuns,
    })),
    recentAssignments,
    classSummary: classDocs.map((c) => ({
      id: c._id.toString(),
      name: c.name,
      subject: c.subject,
      gradeLevel: c.gradeLevel,
      teachersCount: c.teacherIds.length,
      studentsCount: c.studentIds.length,
    })),
    recentActivity: recentLogs,
  };
}

export async function getSchoolAdminReports(actor: AuthenticatedUser) {
  const schoolId = requireSchoolId(actor);

  const [
    experimentStatsRaw,
    students,
    classes,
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
      { $match: { schoolId } },
      {
        $group: {
          _id: '$experimentId',
          totalRuns: { $sum: 1 },
          completedRuns: {
            $sum: {
              $cond: [{ $in: ['$status', ['completed', 'graded']] }, 1, 0],
            },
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
    ]),
    User.find({ schoolId, role: 'student' })
      .sort({ lastName: 1, firstName: 1 })
      .select('firstName lastName email status gradeOrSubject lastLoginAt'),
    ClassModel.find({ schoolId })
      .sort({ name: 1 })
      .populate('teacherIds', 'firstName lastName'),
    Submission.aggregate<{
      _id: mongoose.Types.ObjectId;
      totalRuns: number;
      completedRuns: number;
      avgScore: number | null;
      lastActivityAt: Date;
    }>([
      { $match: { schoolId } },
      {
        $group: {
          _id: '$studentId',
          totalRuns: { $sum: 1 },
          completedRuns: {
            $sum: {
              $cond: [{ $in: ['$status', ['completed', 'graded']] }, 1, 0],
            },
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
      { $match: { schoolId, classId: { $ne: null } } },
      {
        $group: {
          _id: '$classId',
          totalRuns: { $sum: 1 },
          completedRuns: {
            $sum: {
              $cond: [{ $in: ['$status', ['completed', 'graded']] }, 1, 0],
            },
          },
        },
      },
    ]),
    Assignment.aggregate<{ _id: mongoose.Types.ObjectId; count: number }>([
      { $match: { schoolId } },
      { $group: { _id: '$classId', count: { $sum: 1 } } },
    ]),
  ]);

  const studentStatsMap = new Map(
    studentSubmissionStatsRaw.map((row) => [row._id.toString(), row])
  );
  const classSubMap = new Map(
    classSubmissionStatsRaw.map((row) => [row._id.toString(), row])
  );
  const classAssignMap = new Map(
    classAssignmentCountsRaw.map((row) => [row._id.toString(), row.count])
  );

  // Count how many classes each student is enrolled in within this school
  const studentClassCount = new Map<string, number>();
  for (const cls of classes) {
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

  const studentParticipation = students.map((st) => {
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
      avgScore: sub?.avgScore !== null && sub?.avgScore !== undefined ? Math.round(sub.avgScore) : null,
      lastActivityAt: sub?.lastActivityAt ?? st.lastLoginAt ?? null,
    };
  });

  const classActivity = classes.map((cls) => {
    const cid = cls._id.toString();
    const sub = classSubMap.get(cid);
    const totalRuns = sub?.totalRuns ?? 0;
    const completedRuns = sub?.completedRuns ?? 0;
    const teachers = (cls.teacherIds as unknown as Array<{ firstName: string; lastName: string }>).map(
      (t) => `${t.firstName} ${t.lastName}`
    );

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

  return {
    experimentStats,
    studentParticipation,
    classActivity,
  };
}

export async function getOwnSchoolSettings(actor: AuthenticatedUser) {
  const schoolId = requireSchoolId(actor);
  const school = await School.findById(schoolId);
  if (!school) {
    throw new AppError('School not found', 404, 'SCHOOL_NOT_FOUND');
  }
  return school;
}

export async function updateOwnSchoolSettings(
  actor: AuthenticatedUser,
  input: UpdateSchoolSettingsInput
) {
  const schoolId = requireSchoolId(actor);
  const school = await School.findById(schoolId);
  if (!school) {
    throw new AppError('School not found', 404, 'SCHOOL_NOT_FOUND');
  }

  if (input.name !== undefined) school.name = input.name;
  if (input.contactEmail !== undefined) school.contactEmail = input.contactEmail;
  if (input.country !== undefined) school.country = input.country;
  if (input.phone !== undefined) school.phone = input.phone;
  if (input.address !== undefined) school.address = input.address;
  if (input.description !== undefined) school.description = input.description;

  if (input.settings) {
    school.settings = {
      allowStudentSelfExploration:
        input.settings.allowStudentSelfExploration ??
        school.settings?.allowStudentSelfExploration ??
        true,
      requireTeacherApprovalForLateSubmissions:
        input.settings.requireTeacherApprovalForLateSubmissions ??
        school.settings?.requireTeacherApprovalForLateSubmissions ??
        false,
      defaultAcademicYear:
        input.settings.defaultAcademicYear ??
        school.settings?.defaultAcademicYear ??
        '2026-2027',
      enabledSubjects:
        input.settings.enabledSubjects ??
        school.settings?.enabledSubjects ?? ['physics', 'chemistry', 'biology'],
    };
  }

  await school.save();

  await recordAuditLog({
    actor,
    action: 'SCHOOL_SETTINGS_UPDATED',
    targetType: 'school',
    targetId: school._id.toString(),
    schoolId: school._id.toString(),
    summary: `Updated profile/settings for "${school.name}"`,
    metadata: { updatedFields: Object.keys(input) },
  });

  return school;
}
