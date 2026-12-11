import mongoose from 'mongoose';
import { AuthenticatedUser } from '../middleware/auth';
import { AuditLog, AuditTargetType, IAuditLog } from '../models/auditLog.model';
import { ListAuditLogsQueryInput } from '../validators/platform.validator';

function escapeRegex(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

export async function recordAuditLog(params: {
  actor: AuthenticatedUser;
  action: string;
  targetType: AuditTargetType;
  targetId: string;
  summary: string;
  schoolId?: string | null;
  metadata?: Record<string, unknown>;
}): Promise<void> {
  await AuditLog.create({
    actorId: new mongoose.Types.ObjectId(params.actor.id),
    actorEmail: params.actor.email,
    actorRole: params.actor.role,
    schoolId: params.schoolId ? new mongoose.Types.ObjectId(params.schoolId) : null,
    action: params.action,
    targetType: params.targetType,
    targetId: params.targetId,
    summary: params.summary,
    metadata: params.metadata ?? {},
  });
}

export async function listAuditLogs(query: ListAuditLogsQueryInput): Promise<{
  logs: IAuditLog[];
  meta: { page: number; limit: number; total: number; totalPages: number };
}> {
  const filter: mongoose.FilterQuery<IAuditLog> = {};

  if (query.targetType) {
    filter.targetType = query.targetType;
  }

  if (query.action) {
    filter.action = query.action;
  }

  if (query.search) {
    const safeRegex = new RegExp(escapeRegex(query.search), 'i');
    filter.$or = [
      { summary: safeRegex },
      { actorEmail: safeRegex },
      { action: safeRegex },
    ];
  }

  const skip = (query.page - 1) * query.limit;
  const [logs, total] = await Promise.all([
    AuditLog.find(filter).sort({ createdAt: -1 }).skip(skip).limit(query.limit),
    AuditLog.countDocuments(filter),
  ]);

  return {
    logs,
    meta: {
      page: query.page,
      limit: query.limit,
      total,
      totalPages: Math.max(1, Math.ceil(total / query.limit)),
    },
  };
}
