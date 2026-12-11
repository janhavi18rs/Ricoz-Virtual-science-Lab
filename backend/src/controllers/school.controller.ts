import { Request, Response } from 'express';
import {
  createSchool,
  getSchoolById,
  getSchoolDetailsWithUsers,
  listAllSchools,
  updateSchool,
  updateSchoolStatus,
} from '../services/school.service';
import { sendSuccess } from '../utils/apiResponse';
import { asyncHandler } from '../utils/asyncHandler';
import {
  CreateSchoolInput,
  ListSchoolsQueryInput,
  UpdateSchoolInput,
  UpdateSchoolStatusInput,
} from '../validators/school.validator';

export const getSchools = asyncHandler(async (req: Request, res: Response) => {
  const query = req.query as unknown as ListSchoolsQueryInput;
  const result = await listAllSchools(query);
  return sendSuccess(res, { schools: result.schools }, 200, undefined, result.meta);
});

export const postSchool = asyncHandler(async (req: Request, res: Response) => {
  const school = await createSchool(req.body as CreateSchoolInput, req.user);
  return sendSuccess(res, { school }, 201, 'School registered successfully');
});

export const getSchool = asyncHandler(async (req: Request, res: Response) => {
  const school = await getSchoolById(req.params.id, req.user!);
  return sendSuccess(res, { school }, 200);
});

export const getSchoolDetails = asyncHandler(async (req: Request, res: Response) => {
  const details = await getSchoolDetailsWithUsers(req.params.id, req.user!);
  return sendSuccess(res, details, 200);
});

export const patchSchool = asyncHandler(async (req: Request, res: Response) => {
  const school = await updateSchool(req.params.id, req.body as UpdateSchoolInput, req.user);
  return sendSuccess(res, { school }, 200, 'School updated successfully');
});

export const patchSchoolStatus = asyncHandler(async (req: Request, res: Response) => {
  const { status } = req.body as UpdateSchoolStatusInput;
  const school = await updateSchoolStatus(req.params.id, status, req.user!);
  return sendSuccess(res, { school }, 200, `School status updated to ${status}`);
});
