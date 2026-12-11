import mongoose from 'mongoose';
import { AuthenticatedUser } from '../middleware/auth';
import { Experiment, IExperiment } from '../models/experiment.model';
import { PlatformSetting } from '../models/platformSetting.model';
import { AppError } from '../utils/appError';
import {
  CreateExperimentInput,
  ListExperimentsQueryInput,
  ReviewExperimentInput,
  UpdateExperimentInput,
} from '../validators/experiment.validator';
import { recordAuditLog } from './auditLog.service';

function escapeRegex(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function slugifyTitle(title: string): string {
  return title
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 100);
}

export async function listExperiments(
  actor: AuthenticatedUser,
  query: ListExperimentsQueryInput
): Promise<{
  experiments: IExperiment[];
  meta: { page: number; limit: number; total: number; totalPages: number };
}> {
  const filter: mongoose.FilterQuery<IExperiment> = {};

  if (actor.role !== 'platform_admin') {
    filter.status = 'published';
  } else if (query.status) {
    filter.status = query.status;
  }

  if (query.subject) {
    filter.subject = query.subject;
  }
  if (query.topic) {
    filter.topic = new RegExp(`^${escapeRegex(query.topic)}$`, 'i');
  }
  if (query.gradeLevel) {
    filter.gradeLevels = query.gradeLevel;
  }
  if (query.reviewStatus && actor.role === 'platform_admin') {
    filter.reviewStatus = query.reviewStatus;
  }
  if (query.difficulty) {
    filter.difficulty = query.difficulty;
  }
  if (query.search) {
    const safeRegex = new RegExp(escapeRegex(query.search), 'i');
    filter.$or = [{ title: safeRegex }, { summary: safeRegex }, { slug: safeRegex }];
  }

  const skip = (query.page - 1) * query.limit;
  const [experiments, total] = await Promise.all([
    Experiment.find(filter).sort({ updatedAt: -1 }).skip(skip).limit(query.limit),
    Experiment.countDocuments(filter),
  ]);

  return {
    experiments,
    meta: {
      page: query.page,
      limit: query.limit,
      total,
      totalPages: Math.max(1, Math.ceil(total / query.limit)),
    },
  };
}

export async function getExperimentById(
  id: string,
  actor: AuthenticatedUser
): Promise<IExperiment> {
  const experiment = await Experiment.findById(id);
  if (!experiment) {
    throw new AppError('Experiment not found', 404, 'EXPERIMENT_NOT_FOUND');
  }

  if (actor.role !== 'platform_admin' && experiment.status !== 'published') {
    throw new AppError('Experiment is not published', 403, 'FORBIDDEN_EXPERIMENT_ACCESS');
  }

  return experiment;
}

export async function createExperiment(
  actor: AuthenticatedUser,
  input: CreateExperimentInput
): Promise<IExperiment> {
  const baseSlug = input.slug || slugifyTitle(input.title);
  let slug = baseSlug;
  const existing = await Experiment.findOne({ slug });
  if (existing) {
    slug = `${baseSlug.slice(0, 90)}-${Date.now().toString(36)}`;
  }

  const experiment = await Experiment.create({
    ...input,
    slug,
    status: 'draft',
    reviewStatus: 'pending_review',
    createdBy: new mongoose.Types.ObjectId(actor.id),
    updatedBy: new mongoose.Types.ObjectId(actor.id),
  });

  await recordAuditLog({
    actor,
    action: 'EXPERIMENT_CREATED',
    targetType: 'experiment',
    targetId: experiment._id.toString(),
    summary: `Created draft experiment "${experiment.title}" (${experiment.subject})`,
    metadata: { subject: experiment.subject, slug: experiment.slug },
  });

  return experiment;
}

export async function updateExperiment(
  actor: AuthenticatedUser,
  id: string,
  input: UpdateExperimentInput
): Promise<IExperiment> {
  const experiment = await Experiment.findById(id);
  if (!experiment) {
    throw new AppError('Experiment not found', 404, 'EXPERIMENT_NOT_FOUND');
  }

  Object.assign(experiment, input, {
    updatedBy: new mongoose.Types.ObjectId(actor.id),
  });

  await experiment.save();

  await recordAuditLog({
    actor,
    action: 'EXPERIMENT_UPDATED',
    targetType: 'experiment',
    targetId: experiment._id.toString(),
    summary: `Updated experiment "${experiment.title}"`,
    metadata: { updatedFields: Object.keys(input) },
  });

  return experiment;
}

export async function reviewExperimentContent(
  actor: AuthenticatedUser,
  id: string,
  input: ReviewExperimentInput
): Promise<IExperiment> {
  const experiment = await Experiment.findById(id);
  if (!experiment) {
    throw new AppError('Experiment not found', 404, 'EXPERIMENT_NOT_FOUND');
  }

  const checklist =
    input.reviewChecklist ??
    (input.reviewStatus === 'approved'
      ? { formulasVerified: true, safetyVerified: true, objectivesAligned: true }
      : {
          formulasVerified: experiment.reviewChecklist?.formulasVerified ?? false,
          safetyVerified: experiment.reviewChecklist?.safetyVerified ?? false,
          objectivesAligned: experiment.reviewChecklist?.objectivesAligned ?? false,
        });

  if (
    input.reviewStatus === 'approved' &&
    (!checklist.formulasVerified || !checklist.safetyVerified || !checklist.objectivesAligned)
  ) {
    throw new AppError(
      'Subject-matter review approval requires formulas, safety, and objectives to be verified',
      400,
      'REVIEW_CHECKLIST_INCOMPLETE'
    );
  }

  experiment.reviewStatus = input.reviewStatus;
  experiment.reviewChecklist = checklist;
  experiment.reviewNotes = input.reviewNotes ?? '';
  experiment.reviewedBy = new mongoose.Types.ObjectId(actor.id);
  experiment.reviewedAt = new Date();
  experiment.updatedBy = new mongoose.Types.ObjectId(actor.id);

  if (input.reviewStatus === 'changes_requested' && experiment.status === 'in_review') {
    experiment.status = 'draft';
  }

  await experiment.save();

  await recordAuditLog({
    actor,
    action: 'CONTENT_REVIEWED',
    targetType: 'experiment',
    targetId: experiment._id.toString(),
    summary: `Reviewed content for "${experiment.title}": ${input.reviewStatus}`,
    metadata: { reviewStatus: input.reviewStatus, reviewChecklist: checklist },
  });

  return experiment;
}

export async function updateExperimentStatus(
  actor: AuthenticatedUser,
  id: string,
  status: IExperiment['status']
): Promise<IExperiment> {
  const experiment = await Experiment.findById(id);
  if (!experiment) {
    throw new AppError('Experiment not found', 404, 'EXPERIMENT_NOT_FOUND');
  }

  if (status === 'published') {
    const settings = await PlatformSetting.findOne({ key: 'global' });
    const requireReview = settings ? settings.requireContentReviewBeforePublish : true;
    const checklistOk =
      experiment.reviewChecklist?.formulasVerified &&
      experiment.reviewChecklist?.safetyVerified &&
      experiment.reviewChecklist?.objectivesAligned;
    if (requireReview && (experiment.reviewStatus !== 'approved' || !checklistOk)) {
      throw new AppError(
        'Experiment content must pass subject-matter review before publishing',
        400,
        'CONTENT_REVIEW_REQUIRED'
      );
    }
    experiment.publishedAt = new Date();
  }

  experiment.status = status;
  experiment.updatedBy = new mongoose.Types.ObjectId(actor.id);
  await experiment.save();

  const actionMap: Record<IExperiment['status'], string> = {
    draft: 'EXPERIMENT_REVERTED_TO_DRAFT',
    in_review: 'EXPERIMENT_SUBMITTED_FOR_REVIEW',
    published: 'EXPERIMENT_PUBLISHED',
    archived: 'EXPERIMENT_ARCHIVED',
  };

  await recordAuditLog({
    actor,
    action: actionMap[status],
    targetType: 'experiment',
    targetId: experiment._id.toString(),
    summary: `Set experiment "${experiment.title}" status to ${status}`,
    metadata: { status },
  });

  return experiment;
}

export async function deleteDraftExperiment(
  actor: AuthenticatedUser,
  id: string
): Promise<{ deletedId: string }> {
  const experiment = await Experiment.findById(id);
  if (!experiment) {
    throw new AppError('Experiment not found', 404, 'EXPERIMENT_NOT_FOUND');
  }

  if (experiment.status !== 'draft') {
    throw new AppError(
      'Only draft experiments can be deleted. Archive published experiments instead.',
      400,
      'CANNOT_DELETE_NON_DRAFT'
    );
  }

  await Experiment.deleteOne({ _id: experiment._id });

  await recordAuditLog({
    actor,
    action: 'EXPERIMENT_DELETED',
    targetType: 'experiment',
    targetId: id,
    summary: `Deleted draft experiment "${experiment.title}"`,
  });

  return { deletedId: id };
}
