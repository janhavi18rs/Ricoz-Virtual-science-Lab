import { Request, Response } from 'express';
import {
  exportStudentReportsCsv,
  getStudentReports,
} from '../services/reports.service';
import {
  getStudentAssignmentDetails,
  getStudentDashboard,
  getStudentSubmissionDetails,
  listStudentSubmissions,
  restartStudentSubmissionDraft,
  startOrResumeExperimentSession,
  submitStudentExperiment,
  updateStudentSubmissionDraft,
} from '../services/student.service';
import { sendSuccess } from '../utils/apiResponse';
import { asyncHandler } from '../utils/asyncHandler';
import {
  ListStudentSubmissionsQueryInput,
  StartSubmissionInput,
  StudentReportsQueryInput,
  SubmitExperimentInput,
  UpdateSubmissionDraftInput,
} from '../validators/student.validator';

export const getDashboard = asyncHandler(async (req: Request, res: Response) => {
  const data = await getStudentDashboard(req.user!);
  return sendSuccess(res, data, 200);
});

export const getAssignmentDetails = asyncHandler(async (req: Request, res: Response) => {
  const assignment = await getStudentAssignmentDetails(req.user!, req.params.id);
  return sendSuccess(res, { assignment }, 200);
});

export const postStartSession = asyncHandler(async (req: Request, res: Response) => {
  const submission = await startOrResumeExperimentSession(
    req.user!,
    req.body as StartSubmissionInput
  );
  return sendSuccess(res, { submission }, 200, 'Experiment session ready');
});

export const getSubmissions = asyncHandler(async (req: Request, res: Response) => {
  const query = req.query as unknown as ListStudentSubmissionsQueryInput;
  const result = await listStudentSubmissions(req.user!, query);
  return sendSuccess(res, { submissions: result.submissions }, 200, undefined, result.meta);
});

export const getSubmission = asyncHandler(async (req: Request, res: Response) => {
  const submission = await getStudentSubmissionDetails(req.user!, req.params.id);
  return sendSuccess(res, { submission }, 200);
});

export const patchSubmissionDraft = asyncHandler(async (req: Request, res: Response) => {
  const submission = await updateStudentSubmissionDraft(
    req.user!,
    req.params.id,
    req.body as UpdateSubmissionDraftInput
  );
  return sendSuccess(res, { submission }, 200, 'Experiment draft saved');
});

export const postRestartSubmission = asyncHandler(async (req: Request, res: Response) => {
  const submission = await restartStudentSubmissionDraft(req.user!, req.params.id);
  return sendSuccess(res, { submission }, 200, 'Experiment session restarted');
});

export const postSubmitExperiment = asyncHandler(async (req: Request, res: Response) => {
  const submission = await submitStudentExperiment(
    req.user!,
    req.params.id,
    req.body as SubmitExperimentInput
  );
  return sendSuccess(res, { submission }, 200, 'Experiment results submitted');
});

export const getReports = asyncHandler(async (req: Request, res: Response) => {
  const query = req.query as unknown as StudentReportsQueryInput;
  const data = await getStudentReports(req.user!, query);
  return sendSuccess(res, data, 200);
});

export const exportReports = asyncHandler(async (req: Request, res: Response) => {
  const query = req.query as unknown as StudentReportsQueryInput;
  const csv = await exportStudentReportsCsv(req.user!, query);
  res.setHeader('Content-Type', 'text/csv; charset=utf-8');
  res.setHeader('Content-Disposition', 'attachment; filename="student-progress-report.csv"');
  return res.status(200).send(csv);
});
