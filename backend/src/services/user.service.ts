import mongoose from 'mongoose';
import { AuthenticatedUser } from '../middleware/auth';
import { School } from '../models/school.model';
import { IUser, User } from '../models/user.model';
import { AppError } from '../utils/appError';
import {
  CreateUserInput,
  ListUsersQueryInput,
  UpdateOwnProfileInput,
  UpdateUserByAdminInput,
} from '../validators/user.validator';
import { recordAuditLog } from './auditLog.service';
import {
  createInviteDetails,
  formatUserDto,
  hashPassword,
  SanitizedUserDto,
} from './auth.service';

function escapeRegex(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

export async function listUsers(
  actor: AuthenticatedUser,
  query: ListUsersQueryInput
): Promise<{
  users: SanitizedUserDto[];
  meta: { page: number; limit: number; total: number; totalPages: number };
}> {
  const filter: mongoose.FilterQuery<IUser> = {};

  if (actor.role === 'school_admin') {
    if (query.schoolId && query.schoolId !== actor.schoolId) {
      throw new AppError('Cross-school access is forbidden', 403, 'FORBIDDEN_SCHOOL_SCOPE');
    }
    filter.schoolId = new mongoose.Types.ObjectId(actor.schoolId!);
  } else if (actor.role === 'platform_admin') {
    if (query.schoolId) {
      filter.schoolId = new mongoose.Types.ObjectId(query.schoolId);
    }
  } else {
    throw new AppError('Insufficient permissions to list users', 403, 'FORBIDDEN_ROLE');
  }

  if (query.role) {
    filter.role = query.role;
  }
  if (query.status) {
    filter.status = query.status;
  }
  if (query.search) {
    const safeRegex = new RegExp(escapeRegex(query.search), 'i');
    filter.$or = [
      { firstName: safeRegex },
      { lastName: safeRegex },
      { email: safeRegex },
    ];
  }

  const skip = (query.page - 1) * query.limit;
  const [docs, total] = await Promise.all([
    User.find(filter).sort({ createdAt: -1 }).skip(skip).limit(query.limit),
    User.countDocuments(filter),
  ]);

  const users = await Promise.all(docs.map((doc) => formatUserDto(doc)));

  return {
    users,
    meta: {
      page: query.page,
      limit: query.limit,
      total,
      totalPages: Math.max(1, Math.ceil(total / query.limit)),
    },
  };
}

export async function getUserById(
  targetUserId: string,
  actor: AuthenticatedUser
): Promise<SanitizedUserDto> {
  const target = await User.findById(targetUserId);
  if (!target) {
    throw new AppError('User not found', 404, 'USER_NOT_FOUND');
  }

  if (actor.role === 'platform_admin') {
    return formatUserDto(target);
  }

  if (actor.role === 'school_admin') {
    if (!target.schoolId || target.schoolId.toString() !== actor.schoolId) {
      throw new AppError('Cross-school access is forbidden', 403, 'FORBIDDEN_SCHOOL_SCOPE');
    }
    return formatUserDto(target);
  }

  if (target._id.toString() !== actor.id) {
    throw new AppError('You can only access your own user record', 403, 'FORBIDDEN_ROLE');
  }

  return formatUserDto(target);
}

export async function createOrInviteUser(
  actor: AuthenticatedUser,
  input: CreateUserInput
): Promise<{
  user: SanitizedUserDto;
  inviteToken?: string;
}> {
  let targetSchoolId: string | null = null;

  if (actor.role === 'school_admin') {
    if (input.role === 'platform_admin' || input.role === 'school_admin') {
      throw new AppError(
        'School administrators may only create student or teacher accounts',
        403,
        'FORBIDDEN_ROLE_ASSIGNMENT'
      );
    }

    if (input.schoolId && input.schoolId !== actor.schoolId) {
      throw new AppError('Cannot create users for another school', 403, 'FORBIDDEN_SCHOOL_SCOPE');
    }
    targetSchoolId = actor.schoolId;
  } else if (actor.role === 'platform_admin') {
    if (input.role === 'platform_admin') {
      targetSchoolId = null;
    } else {
      if (!input.schoolId) {
        throw new AppError(
          'schoolId is required when creating a school-scoped user',
          400,
          'SCHOOL_ID_REQUIRED'
        );
      }
      targetSchoolId = input.schoolId;
    }
  } else {
    throw new AppError('Only administrators can create or invite users', 403, 'FORBIDDEN_ROLE');
  }

  if (targetSchoolId) {
    const school = await School.findById(targetSchoolId).select('status');
    if (!school) {
      throw new AppError('Assigned school does not exist', 404, 'SCHOOL_NOT_FOUND');
    }
  }

  const existing = await User.findOne({ email: input.email.toLowerCase() });
  if (existing) {
    throw new AppError('A user with this email already exists', 409, 'DUPLICATE_EMAIL');
  }

  let passwordHash: string | null = null;
  let status: IUser['status'] = 'active';
  let inviteToken: string | undefined;
  let inviteTokenHash: string | null = null;
  let inviteExpiresAt: Date | null = null;

  if (input.password) {
    passwordHash = await hashPassword(input.password);
  } else {
    const invite = createInviteDetails();
    inviteToken = invite.rawToken;
    inviteTokenHash = invite.tokenHash;
    inviteExpiresAt = invite.expiresAt;
    status = 'invited';
  }

  const created = await User.create({
    email: input.email.toLowerCase(),
    firstName: input.firstName,
    lastName: input.lastName,
    role: input.role,
    schoolId: targetSchoolId ? new mongoose.Types.ObjectId(targetSchoolId) : null,
    status,
    passwordHash,
    inviteTokenHash,
    inviteExpiresAt,
    gradeOrSubject: input.gradeOrSubject,
  });

  const dto = await formatUserDto(created);

  await recordAuditLog({
    actor,
    action: inviteToken ? 'USER_INVITED' : 'USER_CREATED',
    targetType: 'user',
    targetId: created._id.toString(),
    schoolId: targetSchoolId,
    summary: `${inviteToken ? 'Invited' : 'Created'} ${created.role} account for ${created.email}`,
    metadata: { role: created.role },
  });

  return {
    user: dto,
    ...(inviteToken ? { inviteToken } : {}),
  };
}

export async function updateUserByAdmin(
  actor: AuthenticatedUser,
  targetUserId: string,
  input: UpdateUserByAdminInput
): Promise<SanitizedUserDto> {
  const target = await User.findById(targetUserId);
  if (!target) {
    throw new AppError('User not found', 404, 'USER_NOT_FOUND');
  }

  if (actor.role === 'school_admin') {
    if (!target.schoolId || target.schoolId.toString() !== actor.schoolId) {
      throw new AppError('Cross-school access is forbidden', 403, 'FORBIDDEN_SCHOOL_SCOPE');
    }

    if (target.role === 'platform_admin' || target.role === 'school_admin') {
      throw new AppError(
        'School administrators cannot modify administrator accounts',
        403,
        'FORBIDDEN_ROLE'
      );
    }

    if (input.role && !['student', 'teacher'].includes(input.role)) {
      throw new AppError(
        'School administrators may only assign student or teacher roles',
        403,
        'FORBIDDEN_ROLE_ASSIGNMENT'
      );
    }
  } else if (actor.role !== 'platform_admin') {
    throw new AppError('Only administrators can update users', 403, 'FORBIDDEN_ROLE');
  }

  if (input.firstName !== undefined) target.firstName = input.firstName;
  if (input.lastName !== undefined) target.lastName = input.lastName;
  if (input.gradeOrSubject !== undefined) target.gradeOrSubject = input.gradeOrSubject;
  if (input.bio !== undefined) target.bio = input.bio;
  if (actor.role === 'platform_admin' && input.schoolId !== undefined) {
    target.schoolId = input.schoolId ? new mongoose.Types.ObjectId(input.schoolId) : null;
  }
  if (input.role !== undefined) {
    target.role = input.role;
    if (input.role === 'platform_admin') {
      target.schoolId = null;
    }
  }

  await target.save();

  await recordAuditLog({
    actor,
    action: input.role ? 'USER_ROLE_UPDATED' : 'USER_UPDATED',
    targetType: 'user',
    targetId: target._id.toString(),
    schoolId: target.schoolId ? target.schoolId.toString() : null,
    summary: `Updated user ${target.email}${input.role ? ` (role: ${target.role})` : ''}`,
    metadata: { updatedFields: Object.keys(input) },
  });

  return formatUserDto(target);
}

export async function updateUserStatus(
  actor: AuthenticatedUser,
  targetUserId: string,
  status: 'active' | 'deactivated'
): Promise<SanitizedUserDto> {
  if (actor.id === targetUserId && status === 'deactivated') {
    throw new AppError('You cannot deactivate your own account', 400, 'CANNOT_DEACTIVATE_SELF');
  }

  const target = await User.findById(targetUserId);
  if (!target) {
    throw new AppError('User not found', 404, 'USER_NOT_FOUND');
  }

  if (actor.role === 'school_admin') {
    if (!target.schoolId || target.schoolId.toString() !== actor.schoolId) {
      throw new AppError('Cross-school access is forbidden', 403, 'FORBIDDEN_SCHOOL_SCOPE');
    }
    if (!['student', 'teacher'].includes(target.role)) {
      throw new AppError(
        'School administrators can only activate or deactivate students and teachers',
        403,
        'FORBIDDEN_ROLE'
      );
    }
  } else if (actor.role !== 'platform_admin') {
    throw new AppError('Only administrators can change account status', 403, 'FORBIDDEN_ROLE');
  }

  target.status = status;
  if (status === 'deactivated') {
    target.tokenVersion += 1;
    target.refreshTokenHash = null;
  }

  await target.save();

  await recordAuditLog({
    actor,
    action: status === 'active' ? 'USER_ACTIVATED' : 'USER_DEACTIVATED',
    targetType: 'user',
    targetId: target._id.toString(),
    schoolId: target.schoolId ? target.schoolId.toString() : null,
    summary: `Set account status of ${target.email} to ${status}`,
    metadata: { status },
  });

  return formatUserDto(target);
}

export async function updateOwnProfile(
  actor: AuthenticatedUser,
  input: UpdateOwnProfileInput
): Promise<SanitizedUserDto> {
  const user = await User.findById(actor.id);
  if (!user) {
    throw new AppError('User not found', 404, 'USER_NOT_FOUND');
  }

  if (input.firstName !== undefined) user.firstName = input.firstName;
  if (input.lastName !== undefined) user.lastName = input.lastName;
  if (input.bio !== undefined) user.bio = input.bio;
  if (input.gradeOrSubject !== undefined) user.gradeOrSubject = input.gradeOrSubject;

  await user.save();
  return formatUserDto(user);
}
