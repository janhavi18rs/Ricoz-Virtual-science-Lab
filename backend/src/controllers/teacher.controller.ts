import { Request, Response } from 'express';
import {
  exportTeacherReportsCsv,
  getTeacherReports,
} from '../services/reports.service';
import {
  createTeacherAssignment,
  getTeacherDashboard,
  getTeacherStudentDetails,
  getTeacherStudentProgress,
  getTeacherSubmissionDetails,
  listRosterCandidates,
  listTeacherAssignments,
  listTeacherAuthorizedStudents,
  listTeacherSubmissions,
  reviewTeacherSubmission,
  updateTeacherAssignment,
} from '../services/teacher.service';
import { sendSuccess } from '../utils/apiResponse';
import { asyncHandler } from '../utils/asyncHandler';
import {
  CreateAssignmentInput,
  ListAssignmentsQueryInput,
  ListSubmissionsQueryInput,
  ReviewSubmissionInput,
  TeacherProgressQueryInput,
  TeacherReportsQueryInput,
  UpdateAssignmentInput,
} from '../validators/teacher.validator';

export const getDashboard = asyncHandler(async (req: Request, res: Response) => {
  const data = await getTeacherDashboard(req.user!);
  return sendSuccess(res, data, 200);
});

export const getStudents = asyncHandler(async (req: Request, res: Response) => {
  const data = await listTeacherAuthorizedStudents(req.user!);
  return sendSuccess(res, data, 200);
});

export const getStudentDetails = asyncHandler(async (req: Request, res: Response) => {
  const data = await getTeacherStudentDetails(req.user!, req.params.id);
  return sendSuccess(res, data, 200);
});

export const getRosterCandidates = asyncHandler(async (req: Request, res: Response) => {
  const search = typeof req.query.search === 'string' ? req.query.search : undefined;
  const candidates = await listRosterCandidates(req.user!, search);
  return sendSuccess(res, { candidates }, 200);
});

export const getAssignments = asyncHandler(async (req: Request, res: Response) => {
  const query = req.query as unknown as ListAssignmentsQueryInput;
  const result = await listTeacherAssignments(req.user!, query);
  return sendSuccess(res, { assignments: result.assignments }, 200, undefined, result.meta);
});

export const postAssignment = asyncHandler(async (req: Request, res: Response) => {
  const assignment = await createTeacherAssignment(
    req.user!,
    req.body as CreateAssignmentInput
  );
  return sendSuccess(res, { assignment }, 201, 'Experiment assigned to class');
});

export const patchAssignment = asyncHandler(async (req: Request, res: Response) => {
  const assignment = await updateTeacherAssignment(
    req.user!,
    req.params.id,
    req.body as UpdateAssignmentInput
  );
  return sendSuccess(res, { assignment }, 200, 'Assignment updated');
});

export const getProgress = asyncHandler(async (req: Request, res: Response) => {
  const query = req.query as unknown as TeacherProgressQueryInput;
  const data = await getTeacherStudentProgress(req.user!, query);
  return sendSuccess(res, data, 200);
});

export const getSubmissions = asyncHandler(async (req: Request, res: Response) => {
  const query = req.query as unknown as ListSubmissionsQueryInput;
  const result = await listTeacherSubmissions(req.user!, query);
  return sendSuccess(res, { submissions: result.submissions }, 200, undefined, result.meta);
});

export const getSubmission = asyncHandler(async (req: Request, res: Response) => {
  const submission = await getTeacherSubmissionDetails(req.user!, req.params.id);
  return sendSuccess(res, { submission }, 200);
});

export const patchSubmissionReview = asyncHandler(async (req: Request, res: Response) => {
  const submission = await reviewTeacherSubmission(
    req.user!,
    req.params.id,
    req.body as ReviewSubmissionInput
  );
  return sendSuccess(res, { submission }, 200, 'Submission marked as reviewed');
});

export const getReports = asyncHandler(async (req: Request, res: Response) => {
  const query = req.query as unknown as TeacherReportsQueryInput;
  const data = await getTeacherReports(req.user!, query);
  return sendSuccess(res, data, 200);
});

export const exportReports = asyncHandler(async (req: Request, res: Response) => {
  const query = req.query as unknown as TeacherReportsQueryInput;
  const csv = await exportTeacherReportsCsv(req.user!, query);
  res.setHeader('Content-Type', 'text/csv; charset=utf-8');
  res.setHeader('Content-Disposition', 'attachment; filename="teacher-class-report.csv"');
  return res.status(200).send(csv);
});
