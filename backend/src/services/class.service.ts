import mongoose from 'mongoose';
import { AuthenticatedUser } from '../middleware/auth';
import { Assignment } from '../models/assignment.model';
import { ClassModel, IClass } from '../models/class.model';
import { Submission } from '../models/submission.model';
import { User } from '../models/user.model';
import { AppError } from '../utils/appError';
import {
  CreateClassInput,
  ListClassesQueryInput,
  UpdateClassInput,
} from '../validators/class.validator';
import { recordAuditLog } from './auditLog.service';

function escapeRegex(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function requireActorSchoolId(actor: AuthenticatedUser): string {
  if (!actor.schoolId) {
    throw new AppError('No school assigned to this account', 403, 'TENANT_MISSING');
  }
  return actor.schoolId;
}

async function assertSchoolMembersExist(
  schoolId: string,
  userIds: string[],
  expectedRole: 'teacher' | 'student'
): Promise<mongoose.Types.ObjectId[]> {
  const uniqueIds = Array.from(new Set(userIds));
  if (uniqueIds.length === 0) return [];

  const objectIds = uniqueIds.map((id) => new mongoose.Types.ObjectId(id));
  const matching = await User.find({
    _id: { $in: objectIds },
    schoolId: new mongoose.Types.ObjectId(schoolId),
    role: expectedRole,
  }).select('_id');

  if (matching.length !== uniqueIds.length) {
    throw new AppError(
      `One or more selected ${expectedRole}s do not belong to your school`,
      403,
      'FORBIDDEN_SCHOOL_SCOPE'
    );
  }

  return objectIds;
}

export async function listSchoolClasses(
  actor: AuthenticatedUser,
  query: ListClassesQueryInput
): Promise<{
  classes: Array<
    Record<string, unknown> & {
      teachersCount: number;
      studentsCount: number;
      assignedExperimentsCount: number;
    }
  >;
  meta: { page: number; limit: number; total: number; totalPages: number };
}> {
  const schoolId = requireActorSchoolId(actor);
  const filter: mongoose.FilterQuery<IClass> = {
    schoolId: new mongoose.Types.ObjectId(schoolId),
  };

  if (actor.role === 'teacher') {
    filter.teacherIds = new mongoose.Types.ObjectId(actor.id);
  } else if (actor.role === 'student') {
    filter.studentIds = new mongoose.Types.ObjectId(actor.id);
  }

  if (query.subject) filter.subject = query.subject;
  if (query.gradeLevel) filter.gradeLevel = query.gradeLevel;
  if (query.isArchived !== undefined) filter.isArchived = query.isArchived;
  if (query.search) {
    const safeRegex = new RegExp(escapeRegex(query.search), 'i');
    filter.$or = [{ name: safeRegex }, { code: safeRegex }, { gradeLevel: safeRegex }];
  }

  const skip = (query.page - 1) * query.limit;
  const [docs, total] = await Promise.all([
    ClassModel.find(filter)
      .sort({ isArchived: 1, createdAt: -1 })
      .skip(skip)
      .limit(query.limit)
      .populate('teacherIds', 'firstName lastName email'),
    ClassModel.countDocuments(filter),
  ]);

  const classIds = docs.map((c) => c._id);
  const assignmentCountsRaw =
    classIds.length > 0
      ? await Assignment.aggregate<{ _id: mongoose.Types.ObjectId; count: number }>([
          {
            $match: {
              schoolId: new mongoose.Types.ObjectId(schoolId),
              classId: { $in: classIds },
            },
          },
          { $group: { _id: '$classId', count: { $sum: 1 } } },
        ])
      : [];

  const assignmentCountMap = new Map(
    assignmentCountsRaw.map((row) => [row._id.toString(), row.count])
  );

  const classes = docs.map((doc) => {
    const json = doc.toJSON() as Record<string, unknown>;
    return {
      ...json,
      teachersCount: doc.teacherIds.length,
      studentsCount: doc.studentIds.length,
      assignedExperimentsCount: assignmentCountMap.get(doc._id.toString()) ?? 0,
    };
  });

  return {
    classes,
    meta: {
      page: query.page,
      limit: query.limit,
      total,
      totalPages: Math.max(1, Math.ceil(total / query.limit)),
    },
  };
}

function extractObjectIdString(value: unknown): string {
  if (typeof value === 'string') return value;
  if (value && typeof value === 'object' && '_id' in value) {
    return String((value as { _id: unknown })._id);
  }
  return String(value);
}

function assertActorCanAccessClass(actor: AuthenticatedUser, classDoc: IClass): void {
  if (classDoc.schoolId.toString() !== actor.schoolId) {
    throw new AppError('Cross-school access is forbidden', 403, 'FORBIDDEN_SCHOOL_SCOPE');
  }

  if (actor.role === 'teacher') {
    const teachesClass = classDoc.teacherIds.some(
      (t) => extractObjectIdString(t) === actor.id
    );
    if (!teachesClass) {
      throw new AppError(
        'You are not authorized to access this class',
        403,
        'FORBIDDEN_CLASS_ACCESS'
      );
    }
  } else if (actor.role === 'student') {
    const enrolledInClass = classDoc.studentIds.some(
      (s) => extractObjectIdString(s) === actor.id
    );
    if (!enrolledInClass) {
      throw new AppError(
        'You are not enrolled in this class',
        403,
        'FORBIDDEN_CLASS_ACCESS'
      );
    }
  }
}

export async function createSchoolClass(
  actor: AuthenticatedUser,
  input: CreateClassInput
): Promise<IClass> {
  const schoolId = requireActorSchoolId(actor);

  const requestedTeacherIds =
    actor.role === 'teacher'
      ? Array.from(new Set([...(input.teacherIds ?? []), actor.id]))
      : (input.teacherIds ?? []);

  const [teacherObjectIds, studentObjectIds] = await Promise.all([
    assertSchoolMembersExist(schoolId, requestedTeacherIds, 'teacher'),
    assertSchoolMembersExist(schoolId, input.studentIds ?? [], 'student'),
  ]);

  const created = await ClassModel.create({
    schoolId: new mongoose.Types.ObjectId(schoolId),
    name: input.name,
    code: input.code,
    subject: input.subject,
    gradeLevel: input.gradeLevel,
    academicYear: input.academicYear,
    description: input.description,
    teacherIds: teacherObjectIds,
    studentIds: studentObjectIds,
  });

  await recordAuditLog({
    actor,
    action: 'CLASS_CREATED',
    targetType: 'school',
    targetId: created._id.toString(),
    schoolId,
    summary: `Created class "${created.name}" (${created.gradeLevel})`,
  });

  return created;
}

export async function getSchoolClassDetails(
  actor: AuthenticatedUser,
  classId: string
) {
  const schoolId = requireActorSchoolId(actor);

  const classDoc = await ClassModel.findById(classId)
    .populate('teacherIds', 'firstName lastName email status gradeOrSubject')
    .populate('studentIds', 'firstName lastName email status gradeOrSubject');

  if (!classDoc) {
    throw new AppError('Class not found', 404, 'CLASS_NOT_FOUND');
  }

  assertActorCanAccessClass(actor, classDoc);

  const [assignmentsCount, submissionsTotal, submissionsCompleted] = await Promise.all([
    Assignment.countDocuments({
      schoolId: new mongoose.Types.ObjectId(schoolId),
      classId: classDoc._id,
    }),
    Submission.countDocuments({
      schoolId: new mongoose.Types.ObjectId(schoolId),
      classId: classDoc._id,
    }),
    Submission.countDocuments({
      schoolId: new mongoose.Types.ObjectId(schoolId),
      classId: classDoc._id,
      status: { $in: ['completed', 'graded'] },
    }),
  ]);

  return {
    classInfo: classDoc,
    stats: {
      assignmentsCount,
      submissionsTotal,
      submissionsCompleted,
    },
  };
}

export async function updateSchoolClass(
  actor: AuthenticatedUser,
  classId: string,
  input: UpdateClassInput
): Promise<IClass> {
  const schoolId = requireActorSchoolId(actor);

  const classDoc = await ClassModel.findById(classId);
  if (!classDoc) {
    throw new AppError('Class not found', 404, 'CLASS_NOT_FOUND');
  }

  assertActorCanAccessClass(actor, classDoc);

  Object.assign(classDoc, input);
  await classDoc.save();

  await recordAuditLog({
    actor,
    action: 'CLASS_UPDATED',
    targetType: 'school',
    targetId: classDoc._id.toString(),
    schoolId,
    summary: `Updated class "${classDoc.name}"`,
    metadata: { updatedFields: Object.keys(input) },
  });

  return classDoc;
}

export async function assignTeachersToClass(
  actor: AuthenticatedUser,
  classId: string,
  teacherIds: string[]
): Promise<IClass> {
  const schoolId = requireActorSchoolId(actor);

  const classDoc = await ClassModel.findById(classId);
  if (!classDoc) {
    throw new AppError('Class not found', 404, 'CLASS_NOT_FOUND');
  }

  if (classDoc.schoolId.toString() !== schoolId) {
    throw new AppError('Cross-school access is forbidden', 403, 'FORBIDDEN_SCHOOL_SCOPE');
  }

  const validTeacherIds = await assertSchoolMembersExist(schoolId, teacherIds, 'teacher');
  classDoc.teacherIds = validTeacherIds;
  await classDoc.save();

  await recordAuditLog({
    actor,
    action: 'CLASS_TEACHERS_UPDATED',
    targetType: 'school',
    targetId: classDoc._id.toString(),
    schoolId,
    summary: `Assigned ${validTeacherIds.length} teacher(s) to "${classDoc.name}"`,
  });

  return classDoc;
}

export async function addStudentsToClass(
  actor: AuthenticatedUser,
  classId: string,
  studentIds: string[]
): Promise<IClass> {
  const schoolId = requireActorSchoolId(actor);

  const classDoc = await ClassModel.findById(classId);
  if (!classDoc) {
    throw new AppError('Class not found', 404, 'CLASS_NOT_FOUND');
  }

  assertActorCanAccessClass(actor, classDoc);

  const validStudentIds = await assertSchoolMembersExist(schoolId, studentIds, 'student');
  const existingSet = new Set(classDoc.studentIds.map((id: mongoose.Types.ObjectId) => id.toString()));

  for (const sid of validStudentIds) {
    if (!existingSet.has(sid.toString())) {
      classDoc.studentIds.push(sid);
    }
  }

  await classDoc.save();

  await recordAuditLog({
    actor,
    action: 'CLASS_STUDENTS_ADDED',
    targetType: 'school',
    targetId: classDoc._id.toString(),
    schoolId,
    summary: `Added student(s) to class "${classDoc.name}"`,
  });

  return classDoc;
}

export async function removeStudentFromClass(
  actor: AuthenticatedUser,
  classId: string,
  studentId: string
): Promise<IClass> {
  const schoolId = requireActorSchoolId(actor);

  const classDoc = await ClassModel.findById(classId);
  if (!classDoc) {
    throw new AppError('Class not found', 404, 'CLASS_NOT_FOUND');
  }

  assertActorCanAccessClass(actor, classDoc);

  classDoc.studentIds = classDoc.studentIds.filter(
    (id: mongoose.Types.ObjectId) => id.toString() !== studentId
  );
  await classDoc.save();

  await recordAuditLog({
    actor,
    action: 'CLASS_STUDENT_REMOVED',
    targetType: 'school',
    targetId: classDoc._id.toString(),
    schoolId,
    summary: `Removed student ${studentId} from class "${classDoc.name}"`,
  });

  return classDoc;
}

export async function getUserClassAssignments(
  actor: AuthenticatedUser,
  targetUserId: string
): Promise<{ classIds: string[]; classes: IClass[] }> {
  const schoolId = requireActorSchoolId(actor);
  const targetUser = await User.findById(targetUserId).select('schoolId role');

  if (!targetUser) {
    throw new AppError('User not found', 404, 'USER_NOT_FOUND');
  }

  if (!targetUser.schoolId || targetUser.schoolId.toString() !== schoolId) {
    throw new AppError('Cross-school access is forbidden', 403, 'FORBIDDEN_SCHOOL_SCOPE');
  }

  if (!['student', 'teacher'].includes(targetUser.role)) {
    throw new AppError('Only students and teachers can be assigned to classes', 400, 'INVALID_ROLE');
  }

  const field = targetUser.role === 'teacher' ? 'teacherIds' : 'studentIds';
  const classes = await ClassModel.find({
    schoolId: new mongoose.Types.ObjectId(schoolId),
    [field]: targetUser._id,
  }).sort({ name: 1 });

  return {
    classIds: classes.map((c) => c._id.toString()),
    classes,
  };
}

export async function setUserClassAssignments(
  actor: AuthenticatedUser,
  targetUserId: string,
  classIds: string[]
): Promise<{ classIds: string[] }> {
  const schoolId = requireActorSchoolId(actor);
  const targetUser = await User.findById(targetUserId).select('schoolId role email');

  if (!targetUser) {
    throw new AppError('User not found', 404, 'USER_NOT_FOUND');
  }

  if (!targetUser.schoolId || targetUser.schoolId.toString() !== schoolId) {
    throw new AppError('Cross-school access is forbidden', 403, 'FORBIDDEN_SCHOOL_SCOPE');
  }

  if (!['student', 'teacher'].includes(targetUser.role)) {
    throw new AppError('Only students and teachers can be assigned to classes', 400, 'INVALID_ROLE');
  }

  const uniqueClassIds = Array.from(new Set(classIds));
  if (uniqueClassIds.length > 0) {
    const classDocs = await ClassModel.find({
      _id: { $in: uniqueClassIds.map((id) => new mongoose.Types.ObjectId(id)) },
      schoolId: new mongoose.Types.ObjectId(schoolId),
    }).select('_id');

    if (classDocs.length !== uniqueClassIds.length) {
      throw new AppError(
        'One or more selected classes do not belong to your school',
        403,
        'FORBIDDEN_SCHOOL_SCOPE'
      );
    }
  }

  const schoolObjectId = new mongoose.Types.ObjectId(schoolId);
  const field = targetUser.role === 'teacher' ? 'teacherIds' : 'studentIds';

  // Remove user from any school classes not in uniqueClassIds, and add to selected classes
  await ClassModel.updateMany(
    { schoolId: schoolObjectId },
    { $pull: { [field]: targetUser._id } }
  );

  if (uniqueClassIds.length > 0) {
    await ClassModel.updateMany(
      {
        schoolId: schoolObjectId,
        _id: { $in: uniqueClassIds.map((id) => new mongoose.Types.ObjectId(id)) },
      },
      { $addToSet: { [field]: targetUser._id } }
    );
  }

  await recordAuditLog({
    actor,
    action: 'USER_CLASSES_UPDATED',
    targetType: 'user',
    targetId: targetUser._id.toString(),
    schoolId,
    summary: `Updated class assignments for ${targetUser.email} (${uniqueClassIds.length} classes)`,
  });

  return { classIds: uniqueClassIds };
}
