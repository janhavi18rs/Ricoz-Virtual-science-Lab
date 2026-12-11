import { Request, Response } from 'express';
import {
  acceptUserInvite,
  changeUserPassword,
  getAuthenticatedProfile,
  loginUser,
  logoutUser,
  refreshUserSession,
} from '../services/auth.service';
import { sendSuccess } from '../utils/apiResponse';
import { AppError } from '../utils/appError';
import { asyncHandler } from '../utils/asyncHandler';
import {
  clearAuthCookies,
  REFRESH_TOKEN_COOKIE,
  setAuthCookies,
} from '../utils/authTokens';
import {
  AcceptInviteInput,
  ChangePasswordInput,
  LoginInput,
} from '../validators/auth.validator';

function isMobileClient(req: Request): boolean {
  return req.headers['x-client-platform'] === 'mobile';
}

export const login = asyncHandler(async (req: Request, res: Response) => {
  const { email, password } = req.body as LoginInput;
  const result = await loginUser(email, password);

  setAuthCookies(res, result.accessToken, result.refreshToken);

  return sendSuccess(
    res,
    {
      user: result.user,
      ...(isMobileClient(req)
        ? { tokens: { accessToken: result.accessToken, refreshToken: result.refreshToken } }
        : {}),
    },
    200,
    'Login successful'
  );
});

export const refresh = asyncHandler(async (req: Request, res: Response) => {
  const cookieToken = req.cookies?.[REFRESH_TOKEN_COOKIE];
  const bodyToken =
    typeof (req.body as { refreshToken?: unknown } | undefined)?.refreshToken === 'string'
      ? (req.body as { refreshToken: string }).refreshToken.trim()
      : undefined;
  const rawRefreshToken =
    typeof cookieToken === 'string' && cookieToken.length > 0 ? cookieToken : bodyToken;

  if (!rawRefreshToken) {
    throw new AppError('Refresh token is missing', 401, 'MISSING_REFRESH_TOKEN');
  }

  const result = await refreshUserSession(rawRefreshToken);
  setAuthCookies(res, result.accessToken, result.refreshToken);

  return sendSuccess(
    res,
    {
      user: result.user,
      ...(isMobileClient(req)
        ? { tokens: { accessToken: result.accessToken, refreshToken: result.refreshToken } }
        : {}),
    },
    200,
    'Session refreshed'
  );
});

export const logout = asyncHandler(async (req: Request, res: Response) => {
  await logoutUser(req.user?.id);
  clearAuthCookies(res);

  return sendSuccess(res, { loggedOut: true }, 200, 'Logged out successfully');
});

export const getMe = asyncHandler(async (req: Request, res: Response) => {
  const user = await getAuthenticatedProfile(req.user!.id);
  return sendSuccess(res, { user }, 200);
});

export const acceptInvite = asyncHandler(async (req: Request, res: Response) => {
  const { token, password } = req.body as AcceptInviteInput;
  const result = await acceptUserInvite(token, password);

  setAuthCookies(res, result.accessToken, result.refreshToken);

  return sendSuccess(
    res,
    {
      user: result.user,
      ...(isMobileClient(req)
        ? { tokens: { accessToken: result.accessToken, refreshToken: result.refreshToken } }
        : {}),
    },
    200,
    'Invitation accepted and account activated'
  );
});

export const changePassword = asyncHandler(async (req: Request, res: Response) => {
  const { currentPassword, newPassword } = req.body as ChangePasswordInput;
  await changeUserPassword(req.user!, currentPassword, newPassword);
  clearAuthCookies(res);

  return sendSuccess(
    res,
    { passwordChanged: true },
    200,
    'Password updated. Please sign in again.'
  );
});
