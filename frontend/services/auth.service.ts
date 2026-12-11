import { apiRequest } from './apiClient';
import { AuthUser } from '@/types/api';

export async function loginRequest(email: string, password: string): Promise<AuthUser> {
  const { body } = await apiRequest<{ user: AuthUser }>('/auth/login', {
    method: 'POST',
    body: { email, password },
  });
  return body.data.user;
}

export async function logoutRequest(): Promise<void> {
  await apiRequest<{ loggedOut: boolean }>('/auth/logout', {
    method: 'POST',
    skipAuthRefresh: true,
  });
}

export async function getCurrentUserRequest(): Promise<AuthUser> {
  const { body } = await apiRequest<{ user: AuthUser }>('/auth/me', {
    method: 'GET',
    cache: 'no-store',
  });
  return body.data.user;
}

export async function acceptInviteRequest(token: string, password: string): Promise<AuthUser> {
  const { body } = await apiRequest<{ user: AuthUser }>('/auth/accept-invite', {
    method: 'POST',
    body: { token, password },
  });
  return body.data.user;
}

export async function changePasswordRequest(
  currentPassword: string,
  newPassword: string
): Promise<void> {
  await apiRequest<{ passwordChanged: boolean }>('/auth/change-password', {
    method: 'PATCH',
    body: { currentPassword, newPassword },
  });
}

export async function updateOwnProfileRequest(payload: {
  firstName?: string;
  lastName?: string;
  bio?: string;
  gradeOrSubject?: string;
}): Promise<AuthUser> {
  const { body } = await apiRequest<{ user: AuthUser }>('/users/me/profile', {
    method: 'PATCH',
    body: payload,
  });
  return body.data.user;
}

export async function verifyRoleScopeApi(
  scopeSegment: 'student' | 'teacher' | 'school-admin' | 'platform-admin'
): Promise<{ scope: string; role: string; schoolId: string | null }> {
  const { body } = await apiRequest<{
    scope: string;
    role: string;
    schoolId: string | null;
  }>(`/rbac/${scopeSegment}`, {
    method: 'GET',
    cache: 'no-store',
  });
  return body.data;
}
