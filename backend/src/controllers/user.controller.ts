import { Request, Response } from 'express';
import {
  createOrInviteUser,
  getUserById,
  listUsers,
  updateOwnProfile,
  updateUserByAdmin,
  updateUserStatus,
} from '../services/user.service';
import { sendSuccess } from '../utils/apiResponse';
import { asyncHandler } from '../utils/asyncHandler';
import {
  CreateUserInput,
  ListUsersQueryInput,
  UpdateOwnProfileInput,
  UpdateUserByAdminInput,
  UpdateUserStatusInput,
} from '../validators/user.validator';

export const getUsers = asyncHandler(async (req: Request, res: Response) => {
  const query = req.query as unknown as ListUsersQueryInput;
  const result = await listUsers(req.user!, query);
  return sendSuccess(res, { users: result.users }, 200, undefined, result.meta);
});

export const getUser = asyncHandler(async (req: Request, res: Response) => {
  const user = await getUserById(req.params.id, req.user!);
  return sendSuccess(res, { user }, 200);
});

export const postUser = asyncHandler(async (req: Request, res: Response) => {
  const result = await createOrInviteUser(req.user!, req.body as CreateUserInput);
  return sendSuccess(
    res,
    result,
    201,
    result.inviteToken
      ? 'User invited successfully'
      : 'User account created successfully'
  );
});

export const patchUser = asyncHandler(async (req: Request, res: Response) => {
  const user = await updateUserByAdmin(
    req.user!,
    req.params.id,
    req.body as UpdateUserByAdminInput
  );
  return sendSuccess(res, { user }, 200, 'User updated successfully');
});

export const patchUserStatus = asyncHandler(async (req: Request, res: Response) => {
  const { status } = req.body as UpdateUserStatusInput;
  const user = await updateUserStatus(req.user!, req.params.id, status);
  return sendSuccess(res, { user }, 200, `User account marked as ${status}`);
});

export const patchOwnProfile = asyncHandler(async (req: Request, res: Response) => {
  const user = await updateOwnProfile(req.user!, req.body as UpdateOwnProfileInput);
  return sendSuccess(res, { user }, 200, 'Profile updated successfully');
});
