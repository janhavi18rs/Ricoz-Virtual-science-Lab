import { Request, Response } from 'express';
import {
  getUserClassAssignments,
  setUserClassAssignments,
} from '../services/class.service';
import {
  exportSchoolReportsCsv,
  getSchoolReportsFiltered,
} from '../services/reports.service';
import {
  getOwnSchoolSettings,
  getSchoolAdminDashboard,
  updateOwnSchoolSettings,
} from '../services/schoolAdmin.service';
import { sendSuccess } from '../utils/apiResponse';
import { asyncHandler } from '../utils/asyncHandler';
import {
  AssignUserClassesInput,
  SchoolReportsQueryInput,
  UpdateSchoolSettingsInput,
} from '../validators/schoolAdmin.validator';

export const getDashboard = asyncHandler(async (req: Request, res: Response) => {
  const data = await getSchoolAdminDashboard(req.user!);
  return sendSuccess(res, data, 200);
});

export const getReports = asyncHandler(async (req: Request, res: Response) => {
  const query = req.query as unknown as SchoolReportsQueryInput;
  const data = await getSchoolReportsFiltered(req.user!, query);
  return sendSuccess(res, data, 200);
});

export const exportReports = asyncHandler(async (req: Request, res: Response) => {
  const query = req.query as unknown as SchoolReportsQueryInput;
  const csv = await exportSchoolReportsCsv(req.user!, query);
  res.setHeader('Content-Type', 'text/csv; charset=utf-8');
  res.setHeader('Content-Disposition', 'attachment; filename="school-reports.csv"');
  return res.status(200).send(csv);
});

export const getSchoolSettings = asyncHandler(async (req: Request, res: Response) => {
  const school = await getOwnSchoolSettings(req.user!);
  return sendSuccess(res, { school }, 200);
});

export const patchSchoolSettings = asyncHandler(async (req: Request, res: Response) => {
  const school = await updateOwnSchoolSettings(
    req.user!,
    req.body as UpdateSchoolSettingsInput
  );
  return sendSuccess(res, { school }, 200, 'School profile and settings updated');
});

export const getUserClasses = asyncHandler(async (req: Request, res: Response) => {
  const data = await getUserClassAssignments(req.user!, req.params.id);
  return sendSuccess(res, data, 200);
});

export const putUserClasses = asyncHandler(async (req: Request, res: Response) => {
  const { classIds } = req.body as AssignUserClassesInput;
  const data = await setUserClassAssignments(req.user!, req.params.id, classIds);
  return sendSuccess(res, data, 200, 'Class assignments updated');
});
