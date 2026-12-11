import mongoose from 'mongoose';
import { AuthenticatedUser } from '../middleware/auth';
import { AuditLog } from '../models/auditLog.model';
import { Experiment } from '../models/experiment.model';
import { IPlatformSetting, PlatformSetting } from '../models/platformSetting.model';
import { School } from '../models/school.model';
import { Submission } from '../models/submission.model';
import { User } from '../models/user.model';
import { UpdatePlatformSettingsInput } from '../validators/platform.validator';
import { recordAuditLog } from './auditLog.service';

export async function getOrCreatePlatformSettings(): Promise<IPlatformSetting> {
  let settings = await PlatformSetting.findOne({ key: 'global' });
  if (!settings) {
    settings = await PlatformSetting.create({ key: 'global' });
  }
  return settings;
}

export async function updatePlatformSettings(
  actor: AuthenticatedUser,
  input: UpdatePlatformSettingsInput
): Promise<IPlatformSetting> {
  const settings = await getOrCreatePlatformSettings();

  if (input.platformName !== undefined) settings.platformName = input.platformName;
  if (input.supportEmail !== undefined) settings.supportEmail = input.supportEmail;
  if (input.maintenanceMode !== undefined) settings.maintenanceMode = input.maintenanceMode;
  if (input.allowSelfExploration !== undefined) {
    settings.allowSelfExploration = input.allowSelfExploration;
  }
  if (input.requireContentReviewBeforePublish !== undefined) {
    settings.requireContentReviewBeforePublish = input.requireContentReviewBeforePublish;
  }
  if (input.enabledSubjects !== undefined) settings.enabledSubjects = input.enabledSubjects;
  if (input.defaultSchoolQuotas !== undefined) {
    settings.defaultSchoolQuotas = input.defaultSchoolQuotas;
  }
  if (input.adminPermissions !== undefined) {
    settings.adminPermissions = input.adminPermissions;
  }
  settings.updatedBy = new mongoose.Types.ObjectId(actor.id);

  await settings.save();

  await recordAuditLog({
    actor,
    action: 'SETTINGS_UPDATED',
    targetType: 'settings',
    targetId: settings._id.toString(),
    summary: 'Updated global platform configuration and permissions',
    metadata: { updatedFields: Object.keys(input) },
  });

  return settings;
}

export async function getPlatformOverview() {
  const [
    totalSchools,
    activeSchools,
    pendingSchools,
    totalStudents,
    totalTeachers,
    totalSchoolAdmins,
    totalExperiments,
    publishedExperiments,
    draftExperiments,
    totalSubmissions,
    completedSubmissions,
    recentSchools,
    recentUsers,
    recentActivities,
    subjectBreakdownRaw,
  ] = await Promise.all([
    School.countDocuments(),
    School.countDocuments({ status: 'active' }),
    School.countDocuments({ status: 'pending' }),
    User.countDocuments({ role: 'student' }),
    User.countDocuments({ role: 'teacher' }),
    User.countDocuments({ role: 'school_admin' }),
    Experiment.countDocuments(),
    Experiment.countDocuments({ status: 'published' }),
    Experiment.countDocuments({ status: 'draft' }),
    Submission.countDocuments(),
    Submission.countDocuments({ status: { $in: ['completed', 'graded'] } }),
    School.find().sort({ createdAt: -1 }).limit(5).select('name code status subscriptionTier createdAt'),
    User.find()
      .sort({ createdAt: -1 })
      .limit(5)
      .select('firstName lastName email role status schoolId createdAt')
      .populate('schoolId', 'name code'),
    AuditLog.find().sort({ createdAt: -1 }).limit(8),
    Submission.aggregate<{ _id: string; total: number; completed: number }>([
      {
        $group: {
          _id: '$subject',
          total: { $sum: 1 },
          completed: {
            $sum: {
              $cond: [{ $in: ['$status', ['completed', 'graded']] }, 1, 0],
            },
          },
        },
      },
    ]),
  ]);

  const completionRate =
    totalSubmissions > 0 ? Math.round((completedSubmissions / totalSubmissions) * 100) : 0;

  return {
    totals: {
      schools: totalSchools,
      activeSchools,
      pendingSchools,
      students: totalStudents,
      teachers: totalTeachers,
      schoolAdmins: totalSchoolAdmins,
      experiments: totalExperiments,
      publishedExperiments,
      draftExperiments,
      totalSubmissions,
      completedSubmissions,
      completionRate,
    },
    subjectBreakdown: subjectBreakdownRaw.map((row) => ({
      subject: row._id,
      totalRuns: row.total,
      completedRuns: row.completed,
    })),
    recentRegistrations: {
      schools: recentSchools,
      users: recentUsers,
    },
    recentActivities,
  };
}

export async function getPlatformUsageAnalytics(days: number = 30) {
  const startDate = new Date(Date.now() - days * 24 * 60 * 60 * 1000);

  const [
    completionTrendRaw,
    subjectStatsRaw,
    schools,
    schoolUserCountsRaw,
    schoolSubmissionStatsRaw,
  ] = await Promise.all([
    Submission.aggregate<{ _id: string; totalRuns: number; completedRuns: number }>([
      { $match: { createdAt: { $gte: startDate } } },
      {
        $group: {
          _id: { $dateToString: { format: '%Y-%m-%d', date: '$createdAt' } },
          totalRuns: { $sum: 1 },
          completedRuns: {
            $sum: {
              $cond: [{ $in: ['$status', ['completed', 'graded']] }, 1, 0],
            },
          },
        },
      },
      { $sort: { _id: 1 } },
    ]),
    Submission.aggregate<{
      _id: string;
      totalRuns: number;
      completedRuns: number;
      avgDurationMinutes: number;
      avgScore: number | null;
    }>([
      { $match: { createdAt: { $gte: startDate } } },
      {
        $group: {
          _id: '$subject',
          totalRuns: { $sum: 1 },
          completedRuns: {
            $sum: {
              $cond: [{ $in: ['$status', ['completed', 'graded']] }, 1, 0],
            },
          },
          avgDurationMinutes: { $avg: '$durationMinutes' },
          avgScore: { $avg: '$score' },
        },
      },
    ]),
    School.find().sort({ name: 1 }).select('name code status subscriptionTier'),
    User.aggregate<{ _id: { schoolId: mongoose.Types.ObjectId; role: string }; count: number }>([
      { $match: { schoolId: { $ne: null } } },
      { $group: { _id: { schoolId: '$schoolId', role: '$role' }, count: { $sum: 1 } } },
    ]),
    Submission.aggregate<{
      _id: mongoose.Types.ObjectId;
      totalRuns: number;
      completedRuns: number;
      lastActivityAt: Date;
    }>([
      {
        $group: {
          _id: '$schoolId',
          totalRuns: { $sum: 1 },
          completedRuns: {
            $sum: {
              $cond: [{ $in: ['$status', ['completed', 'graded']] }, 1, 0],
            },
          },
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
    { totalRuns: number; completedRuns: number; lastActivityAt: Date }
  >();
  for (const row of schoolSubmissionStatsRaw) {
    subMap.set(row._id.toString(), {
      totalRuns: row.totalRuns,
      completedRuns: row.completedRuns,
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
      lastActivityAt: sub?.lastActivityAt ?? null,
    };
  });

  return {
    windowDays: days,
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
    schoolActivity,
  };
}
