import { Request, Response } from 'express';
import {
  createExperiment,
  deleteDraftExperiment,
  getExperimentById,
  listExperiments,
  reviewExperimentContent,
  updateExperiment,
  updateExperimentStatus,
} from '../services/experiment.service';
import { sendSuccess } from '../utils/apiResponse';
import { asyncHandler } from '../utils/asyncHandler';
import {
  CreateExperimentInput,
  ListExperimentsQueryInput,
  ReviewExperimentInput,
  UpdateExperimentInput,
  UpdateExperimentStatusInput,
} from '../validators/experiment.validator';

export const getExperiments = asyncHandler(async (req: Request, res: Response) => {
  const query = req.query as unknown as ListExperimentsQueryInput;
  const result = await listExperiments(req.user!, query);
  return sendSuccess(res, { experiments: result.experiments }, 200, undefined, result.meta);
});

export const getExperiment = asyncHandler(async (req: Request, res: Response) => {
  const experiment = await getExperimentById(req.params.id, req.user!);
  return sendSuccess(res, { experiment }, 200);
});

export const postExperiment = asyncHandler(async (req: Request, res: Response) => {
  const experiment = await createExperiment(req.user!, req.body as CreateExperimentInput);
  return sendSuccess(res, { experiment }, 201, 'Draft experiment created');
});

export const patchExperiment = asyncHandler(async (req: Request, res: Response) => {
  const experiment = await updateExperiment(
    req.user!,
    req.params.id,
    req.body as UpdateExperimentInput
  );
  return sendSuccess(res, { experiment }, 200, 'Experiment updated successfully');
});

export const patchExperimentReview = asyncHandler(async (req: Request, res: Response) => {
  const experiment = await reviewExperimentContent(
    req.user!,
    req.params.id,
    req.body as ReviewExperimentInput
  );
  return sendSuccess(res, { experiment }, 200, 'Experiment content review updated');
});

export const patchExperimentStatus = asyncHandler(async (req: Request, res: Response) => {
  const { status } = req.body as UpdateExperimentStatusInput;
  const experiment = await updateExperimentStatus(req.user!, req.params.id, status);
  return sendSuccess(res, { experiment }, 200, `Experiment status updated to ${status}`);
});

export const deleteExperiment = asyncHandler(async (req: Request, res: Response) => {
  const result = await deleteDraftExperiment(req.user!, req.params.id);
  return sendSuccess(res, result, 200, 'Draft experiment deleted');
});
