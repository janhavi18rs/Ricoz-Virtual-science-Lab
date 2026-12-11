import { AuthUser } from '../types/api';
import { apiRequest } from './apiClient';
import { AuthTokenPair, clearAuthTokens, saveAuthTokens } from './tokenStorage';

interface AuthResponsePayload {
  user: AuthUser;
  tokens?: AuthTokenPair;
}

export async function loginRequest(email: string, password: string): Promise<AuthUser> {
  const { body } = await apiRequest<AuthResponsePayload>('/auth/login', {
    method: 'POST',
    body: { email, password },
  });
  if (body.data.tokens) {
    await saveAuthTokens(body.data.tokens);
  }
  return body.data.user;
}

export async function logoutRequest(): Promise<void> {
  try {
    await apiRequest<{ loggedOut: boolean }>('/auth/logout', {
      method: 'POST',
      skipAuthRefresh: true,
    });
  } finally {
    await clearAuthTokens();
  }
}

export async function getCurrentUserRequest(): Promise<AuthUser> {
  const { body } = await apiRequest<{ user: AuthUser }>('/auth/me', {
    method: 'GET',
  });
  return body.data.user;
}

export async function acceptInviteRequest(token: string, password: string): Promise<AuthUser> {
  const { body } = await apiRequest<AuthResponsePayload>('/auth/accept-invite', {
    method: 'POST',
    body: { token, password },
  });
  if (body.data.tokens) {
    await saveAuthTokens(body.data.tokens);
  }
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
  await clearAuthTokens();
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
