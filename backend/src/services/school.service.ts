import mongoose from 'mongoose';
import { AuthenticatedUser } from '../middleware/auth';
import { ISchool, School, SchoolStatus } from '../models/school.model';
import { Submission } from '../models/submission.model';
import { User } from '../models/user.model';
import { AppError } from '../utils/appError';
import {
  CreateSchoolInput,
  ListSchoolsQueryInput,
  UpdateSchoolInput,
} from '../validators/school.validator';
import { recordAuditLog } from './auditLog.service';
import { formatUserDto, SanitizedUserDto } from './auth.service';

function escapeRegex(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

export interface SchoolWithCounts extends Record<string, unknown> {
  _id: mongoose.Types.ObjectId;
  id: string;
  name: string;
  code: string;
  contactEmail: string;
  country?: string;
  status: SchoolStatus;
  subscriptionTier: string;
  maxStudents: number;
  maxTeachers: number;
  studentsCount: number;
  teachersCount: number;
  adminsCount: number;
  createdAt: Date;
  updatedAt: Date;
}

export async function listAllSchools(query: Partial<ListSchoolsQueryInput> = {}): Promise<{
  schools: SchoolWithCounts[];
  meta: { page: number; limit: number; total: number; totalPages: number };
}> {
  const page = query.page ?? 1;
  const limit = query.limit ?? 10;
  const filter: mongoose.FilterQuery<ISchool> = {};

  if (query.status) {
    filter.status = query.status;
  }
  if (query.subscriptionTier) {
    filter.subscriptionTier = query.subscriptionTier;
  }
  if (query.search) {
    const safeRegex = new RegExp(escapeRegex(query.search), 'i');
    filter.$or = [{ name: safeRegex }, { code: safeRegex }, { contactEmail: safeRegex }];
  }

  const skip = (page - 1) * limit;
  const [schoolDocs, total] = await Promise.all([
    School.find(filter).sort({ createdAt: -1 }).skip(skip).limit(limit),
    School.countDocuments(filter),
  ]);

  const schoolIds = schoolDocs.map((s) => s._id);
  const roleCounts =
    schoolIds.length > 0
      ? await User.aggregate<{
          _id: { schoolId: mongoose.Types.ObjectId; role: string };
          count: number;
        }>([
          { $match: { schoolId: { $in: schoolIds } } },
          { $group: { _id: { schoolId: '$schoolId', role: '$role' }, count: { $sum: 1 } } },
        ])
      : [];

  const countMap = new Map<
    string,
    { studentsCount: number; teachersCount: number; adminsCount: number }
  >();
  for (const row of roleCounts) {
    const sid = row._id.schoolId.toString();
    const entry = countMap.get(sid) ?? {
      studentsCount: 0,
      teachersCount: 0,
      adminsCount: 0,
    };
    if (row._id.role === 'student') entry.studentsCount = row.count;
    if (row._id.role === 'teacher') entry.teachersCount = row.count;
    if (row._id.role === 'school_admin') entry.adminsCount = row.count;
    countMap.set(sid, entry);
  }

  const schools: SchoolWithCounts[] = schoolDocs.map((doc) => {
    const json = doc.toJSON() as Record<string, unknown>;
    const counts = countMap.get(doc._id.toString()) ?? {
      studentsCount: 0,
      teachersCount: 0,
      adminsCount: 0,
    };
    return {
      ...json,
      _id: doc._id as mongoose.Types.ObjectId,
      id: doc._id.toString(),
      name: doc.name,
      code: doc.code,
      contactEmail: doc.contactEmail,
      country: doc.country,
      status: doc.status,
      subscriptionTier: doc.subscriptionTier,
      maxStudents: doc.maxStudents,
      maxTeachers: doc.maxTeachers,
      createdAt: doc.createdAt,
      updatedAt: doc.updatedAt,
      ...counts,
    };
  });

  return {
    schools,
    meta: {
      page,
      limit,
      total,
      totalPages: Math.max(1, Math.ceil(total / limit)),
    },
  };
}

export async function createSchool(
  input: CreateSchoolInput,
  actor?: AuthenticatedUser
): Promise<ISchool> {
  const existing = await School.findOne({ code: input.code.toLowerCase() });
  if (existing) {
    throw new AppError('A school with this code already exists', 409, 'DUPLICATE_SCHOOL_CODE');
  }

  const school = await School.create(input);

  if (actor) {
    await recordAuditLog({
      actor,
      action: 'SCHOOL_CREATED',
      targetType: 'school',
      targetId: school._id.toString(),
      schoolId: school._id.toString(),
      summary: `Registered school "${school.name}" (${school.code})`,
    });
  }

  return school;
}

export async function getSchoolById(
  schoolId: string,
  actor: AuthenticatedUser
): Promise<ISchool> {
  if (actor.role !== 'platform_admin' && actor.schoolId !== schoolId) {
    throw new AppError('Cross-school access is forbidden', 403, 'FORBIDDEN_SCHOOL_SCOPE');
  }

  const school = await School.findById(schoolId);
  if (!school) {
    throw new AppError('School not found', 404, 'SCHOOL_NOT_FOUND');
  }

  return school;
}

export async function getSchoolDetailsWithUsers(
  schoolId: string,
  actor: AuthenticatedUser
): Promise<{
  school: ISchool;
  users: SanitizedUserDto[];
  stats: {
    studentsCount: number;
    teachersCount: number;
    adminsCount: number;
    totalSubmissions: number;
    completedSubmissions: number;
  };
}> {
  const school = await getSchoolById(schoolId, actor);

  const [userDocs, totalSubmissions, completedSubmissions] = await Promise.all([
    User.find({ schoolId: school._id }).sort({ createdAt: -1 }).limit(100),
    Submission.countDocuments({ schoolId: school._id }),
    Submission.countDocuments({ schoolId: school._id, status: { $in: ['completed', 'graded'] } }),
  ]);

  const users = await Promise.all(userDocs.map((u) => formatUserDto(u)));

  return {
    school,
    users,
    stats: {
      studentsCount: userDocs.filter((u) => u.role === 'student').length,
      teachersCount: userDocs.filter((u) => u.role === 'teacher').length,
      adminsCount: userDocs.filter((u) => u.role === 'school_admin').length,
      totalSubmissions,
      completedSubmissions,
    },
  };
}

export async function updateSchool(
  schoolId: string,
  input: UpdateSchoolInput,
  actor?: AuthenticatedUser
): Promise<ISchool> {
  const school = await School.findByIdAndUpdate(
    schoolId,
    { $set: input },
    { new: true, runValidators: true }
  );

  if (!school) {
    throw new AppError('School not found', 404, 'SCHOOL_NOT_FOUND');
  }

  if (actor) {
    await recordAuditLog({
      actor,
      action: 'SCHOOL_UPDATED',
      targetType: 'school',
      targetId: school._id.toString(),
      schoolId: school._id.toString(),
      summary: `Updated details for school "${school.name}"`,
      metadata: { updatedFields: Object.keys(input) },
    });
  }

  return school;
}

export async function updateSchoolStatus(
  schoolId: string,
  status: SchoolStatus,
  actor: AuthenticatedUser
): Promise<ISchool> {
  const school = await School.findByIdAndUpdate(
    schoolId,
    { $set: { status } },
    { new: true, runValidators: true }
  );

  if (!school) {
    throw new AppError('School not found', 404, 'SCHOOL_NOT_FOUND');
  }

  const action =
    status === 'active'
      ? 'SCHOOL_APPROVED'
      : status === 'deactivated'
        ? 'SCHOOL_DEACTIVATED'
        : 'SCHOOL_STATUS_UPDATED';

  await recordAuditLog({
    actor,
    action,
    targetType: 'school',
    targetId: school._id.toString(),
    schoolId: school._id.toString(),
    summary: `Set school "${school.name}" status to ${status}`,
    metadata: { status },
  });

  return school;
}
