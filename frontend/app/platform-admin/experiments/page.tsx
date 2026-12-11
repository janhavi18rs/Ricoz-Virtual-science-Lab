'use client';

import {
  Archive,
  CheckCircle2,
  FlaskConical,
  Pencil,
  Plus,
  Search,
  Trash2,
} from 'lucide-react';
import * as React from 'react';
import { PlatformAdminShell } from '@/components/layout/PlatformAdminShell';
import { Button } from '@/components/ui/Button';
import { Card, CardContent } from '@/components/ui/Card';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import { Modal } from '@/components/ui/Modal';
import { Pagination } from '@/components/ui/Pagination';
import { EmptyState, ErrorState, LoadingState } from '@/components/ui/StateNotice';
import { StatusBadge, StatusTone } from '@/components/ui/StatusBadge';
import { ApiClientError } from '@/services/apiClient';
import {
  createExperiment,
  deleteDraftExperiment,
  fetchExperiments,
  updateExperiment,
  updateExperimentStatus,
} from '@/services/platformAdmin.service';
import {
  ExperimentDifficulty,
  ExperimentRecord,
  ExperimentStatus,
  LabSubject,
  PaginationMeta,
} from '@/types/api';

function expStatusTone(status: ExperimentStatus): StatusTone {
  if (status === 'published') return 'healthy';
  if (status === 'in_review' || status === 'draft') return 'warning';
  return 'neutral';
}

function splitLines(value: string): string[] {
  return value
    .split('\n')
    .map((line) => line.trim())
    .filter(Boolean);
}

export default function PlatformExperimentsPage() {
  const [experiments, setExperiments] = React.useState<ExperimentRecord[]>([]);
  const [meta, setMeta] = React.useState<PaginationMeta>({
    page: 1,
    limit: 10,
    total: 0,
    totalPages: 1,
  });
  const [loading, setLoading] = React.useState(true);
  const [error, setError] = React.useState<string | null>(null);
  const [actionBanner, setActionBanner] = React.useState<string | null>(null);

  const [search, setSearch] = React.useState('');
  const [subjectFilter, setSubjectFilter] = React.useState<LabSubject | ''>('');
  const [statusFilter, setStatusFilter] = React.useState<ExperimentStatus | ''>('');
  const [page, setPage] = React.useState(1);

  const [formOpen, setFormOpen] = React.useState(false);
  const [editingExp, setEditingExp] = React.useState<ExperimentRecord | null>(null);
  const [formState, setFormState] = React.useState({
    title: '',
    subject: 'physics' as LabSubject,
    difficulty: 'intermediate' as ExperimentDifficulty,
    estimatedDurationMinutes: 30,
    gradeLevelsText: 'Grade 9, Grade 10',
    simulationKey: '',
    summary: '',
    description: '',
    procedureText: '',
  });
  const [formError, setFormError] = React.useState<string | null>(null);
  const [saving, setSaving] = React.useState(false);

  const [confirmAction, setConfirmAction] = React.useState<{
    type: 'delete' | 'archive' | 'publish';
    experiment: ExperimentRecord;
  } | null>(null);
  const [actionBusy, setActionBusy] = React.useState(false);

  const loadExperiments = React.useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetchExperiments({
        search: search.trim() || undefined,
        subject: subjectFilter,
        status: statusFilter,
        page,
        limit: 10,
      });
      setExperiments(res.experiments);
      setMeta(res.meta);
    } catch (err) {
      setError(err instanceof ApiClientError ? err.message : 'Failed to load experiments.');
    } finally {
      setLoading(false);
    }
  }, [search, subjectFilter, statusFilter, page]);

  React.useEffect(() => {
    void loadExperiments();
  }, [loadExperiments]);

  function openCreateModal() {
    setEditingExp(null);
    setFormError(null);
    setFormState({
      title: '',
      subject: 'physics',
      difficulty: 'intermediate',
      estimatedDurationMinutes: 30,
      gradeLevelsText: 'Grade 9, Grade 10',
      simulationKey: '',
      summary: '',
      description: '',
      procedureText: '',
    });
    setFormOpen(true);
  }

  function openEditModal(exp: ExperimentRecord) {
    setEditingExp(exp);
    setFormError(null);
    setFormState({
      title: exp.title,
      subject: exp.subject,
      difficulty: exp.difficulty,
      estimatedDurationMinutes: exp.estimatedDurationMinutes,
      gradeLevelsText: exp.gradeLevels.join(', '),
      simulationKey: exp.simulationKey,
      summary: exp.summary,
      description: exp.description,
      procedureText: exp.procedureSteps.join('\n'),
    });
    setFormOpen(true);
  }

  async function handleSaveExperiment(e: React.FormEvent) {
    e.preventDefault();
    setFormError(null);
    setSaving(true);
    const gradeLevels = formState.gradeLevelsText
      .split(',')
      .map((g) => g.trim())
      .filter(Boolean);

    try {
      if (editingExp) {
        await updateExperiment(editingExp._id, {
          title: formState.title.trim(),
          subject: formState.subject,
          difficulty: formState.difficulty,
          estimatedDurationMinutes: Number(formState.estimatedDurationMinutes),
          gradeLevels: gradeLevels.length > 0 ? gradeLevels : ['Grade 9'],
          simulationKey: formState.simulationKey.trim(),
          summary: formState.summary.trim(),
          description: formState.description.trim(),
          procedureSteps: splitLines(formState.procedureText),
        });
      } else {
        await createExperiment({
          title: formState.title.trim(),
          subject: formState.subject,
          difficulty: formState.difficulty,
          estimatedDurationMinutes: Number(formState.estimatedDurationMinutes),
          gradeLevels: gradeLevels.length > 0 ? gradeLevels : ['Grade 9'],
          simulationKey: formState.simulationKey.trim(),
          summary: formState.summary.trim(),
          description: formState.description.trim(),
          learningObjectives: [],
          safetyInstructions: [],
          procedureSteps: splitLines(formState.procedureText),
        });
      }
      setFormOpen(false);
      await loadExperiments();
    } catch (err) {
      setFormError(err instanceof ApiClientError ? err.message : 'Unable to save experiment.');
    } finally {
      setSaving(false);
    }
  }

  async function handleConfirmAction() {
    if (!confirmAction) return;
    setActionBusy(true);
    setActionBanner(null);
    try {
      const { type, experiment } = confirmAction;
      if (type === 'delete') {
        await deleteDraftExperiment(experiment._id);
      } else if (type === 'archive') {
        await updateExperimentStatus(experiment._id, 'archived');
      } else {
        await updateExperimentStatus(experiment._id, 'published');
      }
      setConfirmAction(null);
      await loadExperiments();
    } catch (err) {
      setActionBanner(
        err instanceof ApiClientError ? err.message : 'Action could not be completed.'
      );
      setConfirmAction(null);
    } finally {
      setActionBusy(false);
    }
  }

  return (
    <PlatformAdminShell
      title="Experiment Management"
      subtitle="Create, edit, categorize (Physics, Chemistry, Biology), publish, archive, or delete draft experiments."
      actions={
        <Button size="sm" onClick={openCreateModal}>
          <Plus className="h-4 w-4" aria-hidden="true" />
          New Draft Experiment
        </Button>
      }
    >
      {actionBanner && (
        <div
          role="alert"
          className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-xs font-medium text-amber-900"
        >
          {actionBanner}
        </div>
      )}

      <Card>
        <CardContent className="grid gap-3 sm:grid-cols-4">
          <div className="relative sm:col-span-2">
            <Search
              className="pointer-events-none absolute top-2.5 left-3 h-4 w-4 text-[#7D8E9E]"
              aria-hidden="true"
            />
            <input
              type="search"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
              placeholder="Search experiment title, slug, or summary..."
              aria-label="Search experiments"
              className="h-9 w-full rounded-lg border border-[#CDDBD2] bg-white pr-3 pl-9 text-sm"
            />
          </div>

          <select
            aria-label="Filter by subject"
            value={subjectFilter}
            onChange={(e) => {
              setSubjectFilter(e.target.value as LabSubject | '');
              setPage(1);
            }}
            className="h-9 rounded-lg border border-[#CDDBD2] bg-white px-3 text-sm"
          >
            <option value="">All Subjects</option>
            <option value="physics">Physics</option>
            <option value="chemistry">Chemistry</option>
            <option value="biology">Biology</option>
          </select>

          <select
            aria-label="Filter by status"
            value={statusFilter}
            onChange={(e) => {
              setStatusFilter(e.target.value as ExperimentStatus | '');
              setPage(1);
            }}
            className="h-9 rounded-lg border border-[#CDDBD2] bg-white px-3 text-sm"
          >
            <option value="">All Statuses</option>
            <option value="draft">Draft</option>
            <option value="in_review">In Review</option>
            <option value="published">Published</option>
            <option value="archived">Archived</option>
          </select>
        </CardContent>
      </Card>

      {loading && experiments.length === 0 ? (
        <LoadingState label="Loading experiments catalog..." />
      ) : error ? (
        <ErrorState message={error} onRetry={() => void loadExperiments()} />
      ) : experiments.length === 0 ? (
        <EmptyState
          title="No experiments match your filters"
          description="Create a new draft experiment or adjust subject/status filters."
          action={
            <Button size="sm" onClick={openCreateModal}>
              New Draft Experiment
            </Button>
          }
        />
      ) : (
        <div className="overflow-hidden rounded-xl border border-[#E1EAE4] bg-white shadow-xs">
          <div tabIndex={0} role="region" aria-label="Experiments catalog table" className="overflow-x-auto">
            <table className="w-full border-collapse text-left text-sm">
              <thead className="border-b border-[#E1EAE4] bg-[#F8FBF9] text-xs font-semibold text-[#4E6073] uppercase">
                <tr>
                  <th className="px-4 py-3">Experiment</th>
                  <th className="px-4 py-3">Subject</th>
                  <th className="px-4 py-3">Review</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#EDF3EF]">
                {experiments.map((exp) => (
                  <tr key={exp._id} className="hover:bg-[#F4F8F6]/70">
                    <td className="px-4 py-3">
                      <p className="font-medium text-[#1B2838]">{exp.title}</p>
                      <p className="text-xs text-[#6E7F91]">
                        {exp.difficulty} &middot; {exp.estimatedDurationMinutes}m &middot;{' '}
                        {exp.gradeLevels.join(', ')}
                      </p>
                    </td>
                    <td className="px-4 py-3">
                      <span className="inline-flex items-center gap-1 rounded-md bg-[#EDF3EF] px-2 py-0.5 text-xs font-medium capitalize text-[#3B4D61]">
                        <FlaskConical className="h-3 w-3" aria-hidden="true" />
                        {exp.subject}
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      <StatusBadge
                        tone={
                          exp.reviewStatus === 'approved'
                            ? 'healthy'
                            : exp.reviewStatus === 'changes_requested'
                              ? 'error'
                              : 'warning'
                        }
                        label={exp.reviewStatus.replace('_', ' ')}
                      />
                    </td>
                    <td className="px-4 py-3">
                      <StatusBadge tone={expStatusTone(exp.status)} label={exp.status} />
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex flex-wrap justify-end gap-1.5">
                        <Button size="sm" variant="outline" onClick={() => openEditModal(exp)}>
                          <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                          Edit
                        </Button>
                        {exp.status !== 'published' && (
                          <Button
                            size="sm"
                            variant="primary"
                            onClick={() =>
                              setConfirmAction({ type: 'publish', experiment: exp })
                            }
                          >
                            <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                            Publish
                          </Button>
                        )}
                        {exp.status !== 'archived' && (
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() =>
                              setConfirmAction({ type: 'archive', experiment: exp })
                            }
                          >
                            <Archive className="h-3.5 w-3.5" aria-hidden="true" />
                            Archive
                          </Button>
                        )}
                        {exp.status === 'draft' && (
                          <Button
                            size="sm"
                            variant="ghost"
                            onClick={() =>
                              setConfirmAction({ type: 'delete', experiment: exp })
                            }
                            aria-label={`Delete draft ${exp.title}`}
                          >
                            <Trash2 className="h-3.5 w-3.5 text-rose-600" aria-hidden="true" />
                            Delete
                          </Button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <Pagination meta={meta} onPageChange={setPage} />
        </div>
      )}

      {/* Create / Edit Experiment Modal */}
      <Modal
        open={formOpen}
        onClose={() => setFormOpen(false)}
        title={editingExp ? `Edit Experiment: ${editingExp.title}` : 'New Draft Experiment'}
        maxWidthClass="max-w-2xl"
      >
        <form onSubmit={(e) => void handleSaveExperiment(e)} className="space-y-4">
          {formError && (
            <div className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-800">
              {formError}
            </div>
          )}

          <div className="grid gap-3 sm:grid-cols-2">
            <div className="space-y-1 sm:col-span-2">
              <label htmlFor="exp-title" className="block text-xs font-medium text-[#3B4D61]">
                Experiment Title
              </label>
              <input
                id="exp-title"
                required
                value={formState.title}
                onChange={(e) => setFormState((s) => ({ ...s, title: e.target.value }))}
                className="h-9 w-full rounded-lg border border-[#CDDBD2] px-3 text-sm"
              />
            </div>

            <div className="space-y-1">
              <label htmlFor="exp-subject" className="block text-xs font-medium text-[#3B4D61]">
                Discipline
              </label>
              <select
                id="exp-subject"
                value={formState.subject}
                onChange={(e) =>
                  setFormState((s) => ({ ...s, subject: e.target.value as LabSubject }))
                }
                className="h-9 w-full rounded-lg border border-[#CDDBD2] bg-white px-2.5 text-sm"
              >
                <option value="physics">Physics</option>
                <option value="chemistry">Chemistry</option>
                <option value="biology">Biology</option>
              </select>
            </div>

            <div className="space-y-1">
              <label htmlFor="exp-difficulty" className="block text-xs font-medium text-[#3B4D61]">
                Difficulty
              </label>
              <select
                id="exp-difficulty"
                value={formState.difficulty}
                onChange={(e) =>
                  setFormState((s) => ({
                    ...s,
                    difficulty: e.target.value as ExperimentDifficulty,
                  }))
                }
                className="h-9 w-full rounded-lg border border-[#CDDBD2] bg-white px-2.5 text-sm"
              >
                <option value="beginner">Beginner</option>
                <option value="intermediate">Intermediate</option>
                <option value="advanced">Advanced</option>
              </select>
            </div>

            <div className="space-y-1">
              <label htmlFor="exp-simkey" className="block text-xs font-medium text-[#3B4D61]">
                Simulation Key
              </label>
              <input
                id="exp-simkey"
                required
                value={formState.simulationKey}
                onChange={(e) => setFormState((s) => ({ ...s, simulationKey: e.target.value }))}
                placeholder="e.g. pendulum-gravity"
                className="h-9 w-full rounded-lg border border-[#CDDBD2] px-3 text-sm"
              />
            </div>

            <div className="space-y-1">
              <label htmlFor="exp-duration" className="block text-xs font-medium text-[#3B4D61]">
                Duration (minutes)
              </label>
              <input
                id="exp-duration"
                type="number"
                min={5}
                max={180}
                value={formState.estimatedDurationMinutes}
                onChange={(e) =>
                  setFormState((s) => ({
                    ...s,
                    estimatedDurationMinutes: Number(e.target.value),
                  }))
                }
                className="h-9 w-full rounded-lg border border-[#CDDBD2] px-3 text-sm"
              />
            </div>
          </div>

          <div className="space-y-1">
            <label htmlFor="exp-grades" className="block text-xs font-medium text-[#3B4D61]">
              Grade Levels (comma-separated)
            </label>
            <input
              id="exp-grades"
              value={formState.gradeLevelsText}
              onChange={(e) => setFormState((s) => ({ ...s, gradeLevelsText: e.target.value }))}
              className="h-9 w-full rounded-lg border border-[#CDDBD2] px-3 text-sm"
            />
          </div>

          <div className="space-y-1">
            <label htmlFor="exp-summary" className="block text-xs font-medium text-[#3B4D61]">
              Short Summary
            </label>
            <input
              id="exp-summary"
              required
              minLength={10}
              value={formState.summary}
              onChange={(e) => setFormState((s) => ({ ...s, summary: e.target.value }))}
              className="h-9 w-full rounded-lg border border-[#CDDBD2] px-3 text-sm"
            />
          </div>

          <div className="space-y-1">
            <label htmlFor="exp-desc" className="block text-xs font-medium text-[#3B4D61]">
              Full Description
            </label>
            <textarea
              id="exp-desc"
              required
              minLength={20}
              rows={3}
              value={formState.description}
              onChange={(e) => setFormState((s) => ({ ...s, description: e.target.value }))}
              className="w-full rounded-lg border border-[#CDDBD2] p-3 text-sm"
            />
          </div>

          <div className="space-y-1">
            <label htmlFor="exp-steps" className="block text-xs font-medium text-[#3B4D61]">
              Procedure Steps (one step per line)
            </label>
            <textarea
              id="exp-steps"
              rows={3}
              value={formState.procedureText}
              onChange={(e) => setFormState((s) => ({ ...s, procedureText: e.target.value }))}
              className="w-full rounded-lg border border-[#CDDBD2] p-3 text-sm"
            />
          </div>

          <div className="flex justify-end gap-2 border-t border-[#EDF3EF] pt-3">
            <Button variant="outline" size="sm" onClick={() => setFormOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" size="sm" loading={saving}>
              {editingExp ? 'Save Experiment' : 'Create Draft'}
            </Button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        open={Boolean(confirmAction)}
        onClose={() => setConfirmAction(null)}
        onConfirm={handleConfirmAction}
        loading={actionBusy}
        destructive={confirmAction?.type !== 'publish'}
        confirmLabel={
          confirmAction?.type === 'delete'
            ? 'Delete Draft'
            : confirmAction?.type === 'archive'
              ? 'Archive Experiment'
              : 'Publish Experiment'
        }
        title={
          confirmAction?.type === 'delete'
            ? `Delete draft "${confirmAction.experiment.title}"?`
            : confirmAction?.type === 'archive'
              ? `Archive "${confirmAction.experiment.title}"?`
              : `Publish "${confirmAction?.experiment.title}"?`
        }
        description={
          confirmAction?.type === 'delete'
            ? 'This permanently removes the draft experiment from MongoDB.'
            : confirmAction?.type === 'archive'
              ? 'Archived experiments are hidden from active school assignments and student exploration.'
              : 'Publishing makes this experiment visible across enabled schools (content review approval may be required by platform settings).'
        }
      />
    </PlatformAdminShell>
  );
}
