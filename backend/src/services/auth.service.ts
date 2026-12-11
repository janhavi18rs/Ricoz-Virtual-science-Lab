import bcrypt from 'bcryptjs';
import { AuthenticatedUser } from '../middleware/auth';
import { School } from '../models/school.model';
import { IUser, User } from '../models/user.model';
import { AppError } from '../utils/appError';
import {
  generateInviteToken,
  hashOpaqueToken,
  signAccessToken,
  signRefreshToken,
  verifyRefreshToken,
} from '../utils/authTokens';

const BCRYPT_SALT_ROUNDS = 12;

export interface SanitizedUserDto {
  id: string;
  email: string;
  firstName: string;
  lastName: string;
  role: IUser['role'];
  schoolId: string | null;
  school?: {
    id: string;
    name: string;
    code: string;
    status: string;
  } | null;
  status: IUser['status'];
  bio?: string;
  gradeOrSubject?: string;
  lastLoginAt?: Date | null;
  createdAt: Date;
}

export async function formatUserDto(user: IUser): Promise<SanitizedUserDto> {
  const schoolId = user.schoolId ? user.schoolId.toString() : null;
  let schoolSummary: SanitizedUserDto['school'] = null;

  if (schoolId) {
    const school = await School.findById(schoolId).select('name code status');
    if (school) {
      schoolSummary = {
        id: school._id.toString(),
        name: school.name,
        code: school.code,
        status: school.status,
      };
    }
  }

  return {
    id: user._id.toString(),
    email: user.email,
    firstName: user.firstName,
    lastName: user.lastName,
    role: user.role,
    schoolId,
    school: schoolSummary,
    status: user.status,
    bio: user.bio,
    gradeOrSubject: user.gradeOrSubject,
    lastLoginAt: user.lastLoginAt ?? null,
    createdAt: user.createdAt,
  };
}

export async function hashPassword(plainText: string): Promise<string> {
  return bcrypt.hash(plainText, BCRYPT_SALT_ROUNDS);
}

async function issueTokensForUser(user: IUser): Promise<{
  accessToken: string;
  refreshToken: string;
}> {
  const schoolId = user.schoolId ? user.schoolId.toString() : null;
  const accessToken = signAccessToken({
    sub: user._id.toString(),
    role: user.role,
    schoolId,
    tokenVersion: user.tokenVersion,
  });

  const refreshToken = signRefreshToken({
    sub: user._id.toString(),
    tokenVersion: user.tokenVersion,
  });

  user.refreshTokenHash = hashOpaqueToken(refreshToken);
  await user.save();

  return { accessToken, refreshToken };
}

export async function loginUser(email: string, password: string): Promise<{
  user: SanitizedUserDto;
  accessToken: string;
  refreshToken: string;
}> {
  const user = await User.findOne({ email: email.toLowerCase().trim() }).select(
    '+passwordHash +refreshTokenHash'
  );

  if (!user || !user.passwordHash) {
    throw new AppError('Invalid email or password', 401, 'INVALID_CREDENTIALS');
  }

  const isPasswordValid = await bcrypt.compare(password, user.passwordHash);
  if (!isPasswordValid) {
    throw new AppError('Invalid email or password', 401, 'INVALID_CREDENTIALS');
  }

  if (user.status === 'invited') {
    throw new AppError(
      'Your account invitation has not been accepted yet',
      403,
      'INVITE_PENDING'
    );
  }

  if (user.status !== 'active') {
    throw new AppError(
      'Your account is deactivated. Contact your administrator.',
      403,
      'ACCOUNT_INACTIVE'
    );
  }

  if (user.role !== 'platform_admin') {
    if (!user.schoolId) {
      throw new AppError('No school assigned to this account', 403, 'TENANT_MISSING');
    }
    const school = await School.findById(user.schoolId).select('status');
    if (!school || !['active', 'trial'].includes(school.status)) {
      throw new AppError(
        'Your school is pending approval, deactivated, or suspended. Contact platform support.',
        403,
        'SCHOOL_SUSPENDED'
      );
    }
  }

  user.lastLoginAt = new Date();
  const { accessToken, refreshToken } = await issueTokensForUser(user);
  const dto = await formatUserDto(user);

  return { user: dto, accessToken, refreshToken };
}

export async function refreshUserSession(rawRefreshToken: string): Promise<{
  user: SanitizedUserDto;
  accessToken: string;
  refreshToken: string;
}> {
  let payload;
  try {
    payload = verifyRefreshToken(rawRefreshToken);
  } catch {
    throw new AppError('Invalid or expired refresh token', 401, 'INVALID_REFRESH_TOKEN');
  }

  const user = await User.findById(payload.sub).select('+refreshTokenHash');
  if (!user) {
    throw new AppError('User account not found', 401, 'UNAUTHORIZED');
  }

  if (user.status !== 'active') {
    throw new AppError('Account is deactivated', 403, 'ACCOUNT_INACTIVE');
  }

  if (user.tokenVersion !== payload.tokenVersion || !user.refreshTokenHash) {
    throw new AppError('Refresh session is no longer valid', 401, 'SESSION_REVOKED');
  }

  const incomingHash = hashOpaqueToken(rawRefreshToken);
  if (incomingHash !== user.refreshTokenHash) {
    // Possible token reuse: revoke all active sessions for safety
    user.tokenVersion += 1;
    user.refreshTokenHash = null;
    await user.save();
    throw new AppError('Refresh token reuse detected. Please log in again.', 401, 'TOKEN_REUSE');
  }

  if (user.role !== 'platform_admin' && user.schoolId) {
    const school = await School.findById(user.schoolId).select('status');
    if (!school || school.status === 'suspended') {
      throw new AppError('School account is suspended', 403, 'SCHOOL_SUSPENDED');
    }
  }

  const { accessToken, refreshToken } = await issueTokensForUser(user);
  const dto = await formatUserDto(user);

  return { user: dto, accessToken, refreshToken };
}

export async function logoutUser(userId?: string): Promise<void> {
  if (!userId) return;

  await User.findByIdAndUpdate(userId, {
    $inc: { tokenVersion: 1 },
    $set: { refreshTokenHash: null },
  });
}

export async function acceptUserInvite(rawToken: string, newPassword: string): Promise<{
  user: SanitizedUserDto;
  accessToken: string;
  refreshToken: string;
}> {
  const tokenHash = hashOpaqueToken(rawToken);
  const user = await User.findOne({
    inviteTokenHash: tokenHash,
    status: 'invited',
  }).select('+inviteTokenHash +inviteExpiresAt +passwordHash +refreshTokenHash');

  if (!user || !user.inviteExpiresAt || user.inviteExpiresAt.getTime() < Date.now()) {
    throw new AppError('Invitation token is invalid or has expired', 400, 'INVALID_INVITE_TOKEN');
  }

  user.passwordHash = await hashPassword(newPassword);
  user.status = 'active';
  user.inviteTokenHash = null;
  user.inviteExpiresAt = null;
  user.tokenVersion += 1;
  user.lastLoginAt = new Date();

  const { accessToken, refreshToken } = await issueTokensForUser(user);
  const dto = await formatUserDto(user);

  return { user: dto, accessToken, refreshToken };
}

export async function changeUserPassword(
  actor: AuthenticatedUser,
  currentPassword: string,
  newPassword: string
): Promise<void> {
  const user = await User.findById(actor.id).select('+passwordHash');
  if (!user || !user.passwordHash) {
    throw new AppError('User not found', 404, 'USER_NOT_FOUND');
  }

  const matches = await bcrypt.compare(currentPassword, user.passwordHash);
  if (!matches) {
    throw new AppError('Current password is incorrect', 401, 'INVALID_CREDENTIALS');
  }

  user.passwordHash = await hashPassword(newPassword);
  user.tokenVersion += 1;
  user.refreshTokenHash = null;
  await user.save();
}

export async function getAuthenticatedProfile(userId: string): Promise<SanitizedUserDto> {
  const user = await User.findById(userId);
  if (!user) {
    throw new AppError('User not found', 404, 'USER_NOT_FOUND');
  }
  return formatUserDto(user);
}

export function createInviteDetails(): {
  rawToken: string;
  tokenHash: string;
  expiresAt: Date;
} {
  const rawToken = generateInviteToken();
  return {
    rawToken,
    tokenHash: hashOpaqueToken(rawToken),
    expiresAt: new Date(Date.now() + 72 * 60 * 60 * 1000), // 72 hours
  };
}
