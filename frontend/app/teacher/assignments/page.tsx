'use client';

import { CheckCircle2, Lock, Pencil, Plus, Search } from 'lucide-react';
import { useSearchParams } from 'next/navigation';
import * as React from 'react';
import { TeacherShell } from '@/components/layout/TeacherShell';
import { Button } from '@/components/ui/Button';
import { Card, CardContent } from '@/components/ui/Card';
import { Modal } from '@/components/ui/Modal';
import { Pagination } from '@/components/ui/Pagination';
import { EmptyState, ErrorState, LoadingState } from '@/components/ui/StateNotice';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { ApiClientError } from '@/services/apiClient';
import {
  createTeacherAssignment,
  fetchPublishedExperiments,
  fetchTeacherAssignments,
  fetchTeacherClasses,
  updateTeacherAssignment,
} from '@/services/teacher.service';
import {
  ClassRecord,
  ExperimentRecord,
  PaginationMeta,
  TeacherAssignmentRecord,
} from '@/types/api';

function AssignmentsContent() {
  const searchParams = useSearchParams();
  const preselectedExperimentId = searchParams.get('experimentId') ?? '';

  const [assignments, setAssignments] = React.useState<TeacherAssignmentRecord[]>([]);
  const [classes, setClasses] = React.useState<ClassRecord[]>([]);
  const [experiments, setExperiments] = React.useState<ExperimentRecord[]>([]);
  const [meta, setMeta] = React.useState<PaginationMeta>({
    page: 1,
    limit: 10,
    total: 0,
    totalPages: 1,
  });
  const [loading, setLoading] = React.useState(true);
  const [error, setError] = React.useState<string | null>(null);

  const [search, setSearch] = React.useState('');
  const [classFilter, setClassFilter] = React.useState('');
  const [statusFilter, setStatusFilter] = React.useState<'active' | 'closed' | ''>('');
  const [page, setPage] = React.useState(1);

  const [modalOpen, setModalOpen] = React.useState(false);
  const [editing, setEditing] = React.useState<TeacherAssignmentRecord | null>(null);
  const [formState, setFormState] = React.useState({
    classId: '',
    experimentId: preselectedExperimentId,
    title: '',
    instructions: '',
    dueDate: '',
    maxScore: 100,
  });
  const [formError, setFormError] = React.useState<string | null>(null);
  const [saving, setSaving] = React.useState(false);

  const loadAssignments = React.useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetchTeacherAssignments({
        classId: classFilter || undefined,
        status: statusFilter,
        search: search.trim() || undefined,
        page,
        limit: 10,
      });
      setAssignments(res.assignments);
      setMeta(res.meta);
    } catch (err) {
      setError(err instanceof ApiClientError ? err.message : 'Failed to load assignments.');
    } finally {
      setLoading(false);
    }
  }, [classFilter, statusFilter, search, page]);

  React.useEffect(() => {
    void loadAssignments();
  }, [loadAssignments]);

  React.useEffect(() => {
    Promise.all([
      fetchTeacherClasses({ page: 1, limit: 100 }),
      fetchPublishedExperiments({ page: 1, limit: 100 }),
    ])
      .then(([clsRes, expRes]) => {
        setClasses(clsRes.classes);
        setExperiments(expRes.experiments);
        if (preselectedExperimentId) {
          const matched = expRes.experiments.find((e) => e._id === preselectedExperimentId);
          setFormState((f) => ({
            ...f,
            classId: clsRes.classes[0]?._id ?? '',
            experimentId: preselectedExperimentId,
            title: matched ? `${matched.title} Assignment` : f.title,
          }));
          setModalOpen(true);
        }
      })
      .catch(() => {
        setClasses([]);
        setExperiments([]);
      });
  }, [preselectedExperimentId]);

  function openCreateModal() {
    setEditing(null);
    setFormError(null);
    setFormState({
      classId: classes[0]?._id ?? '',
      experimentId: experiments[0]?._id ?? '',
      title: experiments[0] ? `${experiments[0].title} Assignment` : '',
      instructions: '',
      dueDate: '',
      maxScore: 100,
    });
    setModalOpen(true);
  }

  function openEditModal(a: TeacherAssignmentRecord) {
    setEditing(a);
    setFormError(null);
    setFormState({
      classId: a.classId?._id ?? '',
      experimentId: a.experimentId?._id ?? '',
      title: a.title,
      instructions: a.instructions ?? '',
      dueDate: a.dueDate ? new Date(a.dueDate).toISOString().slice(0, 10) : '',
      maxScore: a.maxScore,
    });
    setModalOpen(true);
  }

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    setFormError(null);
    setSaving(true);
    try {
      if (editing) {
        await updateTeacherAssignment(editing._id, {
          title: formState.title.trim(),
          instructions: formState.instructions.trim() || undefined,
          dueDate: formState.dueDate ? new Date(formState.dueDate).toISOString() : null,
        });
      } else {
        await createTeacherAssignment({
          classId: formState.classId,
          experimentId: formState.experimentId,
          title: formState.title.trim(),
          instructions: formState.instructions.trim() || undefined,
          dueDate: formState.dueDate ? new Date(formState.dueDate).toISOString() : null,
          maxScore: Number(formState.maxScore),
        });
      }
      setModalOpen(false);
      await loadAssignments();
    } catch (err) {
      setFormError(err instanceof ApiClientError ? err.message : 'Unable to save assignment.');
    } finally {
      setSaving(false);
    }
  }

  async function handleToggleStatus(a: TeacherAssignmentRecord) {
    const nextStatus = a.status === 'active' ? 'closed' : 'active';
    await updateTeacherAssignment(a._id, { status: nextStatus });
    await loadAssignments();
  }

  return (
    <TeacherShell
      title="Assignment Management"
      subtitle="Assign published experiments to your classes, customize instructions, set due dates, and manage status."
      actions={
        <Button size="sm" onClick={openCreateModal}>
          <Plus className="h-4 w-4" aria-hidden="true" />
          Assign Experiment
        </Button>
      }
    >
      <Card>
        <CardContent className="grid gap-3 sm:grid-cols-3">
          <div className="relative">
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
              placeholder="Search assignment title..."
              aria-label="Search assignments"
              className="h-9 w-full rounded-lg border border-[#CDDBD2] bg-white pr-3 pl-9 text-sm"
            />
          </div>

          <select
            aria-label="Filter by class"
            value={classFilter}
            onChange={(e) => {
              setClassFilter(e.target.value);
              setPage(1);
            }}
            className="h-9 rounded-lg border border-[#CDDBD2] bg-white px-3 text-sm"
          >
            <option value="">All Your Classes</option>
            {classes.map((c) => (
              <option key={c._id} value={c._id}>
                {c.name}
              </option>
            ))}
          </select>

          <select
            aria-label="Filter by assignment status"
            value={statusFilter}
            onChange={(e) => {
              setStatusFilter(e.target.value as 'active' | 'closed' | '');
              setPage(1);
            }}
            className="h-9 rounded-lg border border-[#CDDBD2] bg-white px-3 text-sm"
          >
            <option value="">All Statuses</option>
            <option value="active">Active</option>
            <option value="closed">Closed</option>
          </select>
        </CardContent>
      </Card>

      {loading && assignments.length === 0 ? (
        <LoadingState label="Loading assignments..." />
      ) : error ? (
        <ErrorState message={error} onRetry={() => void loadAssignments()} />
      ) : assignments.length === 0 ? (
        <EmptyState
          title="No assignments found"
          description="Assign a Physics, Chemistry, or Biology experiment to one of your classes."
          action={
            <Button size="sm" onClick={openCreateModal}>
              Assign Experiment
            </Button>
          }
        />
      ) : (
        <div className="overflow-hidden rounded-xl border border-[#E1EAE4] bg-white shadow-xs">
          <div tabIndex={0} role="region" aria-label="Assignments table" className="overflow-x-auto">
            <table className="w-full border-collapse text-left text-sm">
              <thead className="border-b border-[#E1EAE4] bg-[#F8FBF9] text-xs font-semibold text-[#4E6073] uppercase">
                <tr>
                  <th className="px-4 py-3">Assignment</th>
                  <th className="px-4 py-3">Class</th>
                  <th className="px-4 py-3">Due Date</th>
                  <th className="px-4 py-3">Submissions</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#EDF3EF]">
                {assignments.map((a) => {
                  const isOverdue = Boolean(
                    a.dueDate && new Date(a.dueDate).getTime() < Date.now() && a.status === 'active'
                  );
                  return (
                    <tr key={a._id} className="hover:bg-[#F4F8F6]/70">
                      <td className="px-4 py-3">
                        <p className="font-medium text-[#1B2838]">{a.title}</p>
                        <p className="text-xs text-[#6E7F91]">
                          {a.experimentId?.title ?? 'Experiment'}
                        </p>
                      </td>
                      <td className="px-4 py-3 text-xs text-[#3B4D61]">
                        {a.classId?.name ?? '—'}
                      </td>
                      <td className="px-4 py-3 text-xs">
                        {a.dueDate ? (
                          <span className={isOverdue ? 'font-semibold text-rose-600' : 'text-[#3B4D61]'}>
                            {new Date(a.dueDate).toLocaleDateString()}
                            {isOverdue ? ' (Past due)' : ''}
                          </span>
                        ) : (
                          <span className="text-[#7D8E9E]">No due date</span>
                        )}
                      </td>
                      <td className="px-4 py-3 text-xs text-[#3B4D61]">
                        {a.submissionsCount ?? 0} / {a.enrolledStudentsCount ?? 0} submitted (
                        {a.reviewedCount ?? 0} reviewed)
                      </td>
                      <td className="px-4 py-3">
                        <StatusBadge
                          tone={a.status === 'active' ? 'healthy' : 'neutral'}
                          label={a.status}
                        />
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex justify-end gap-1.5">
                          <Button size="sm" variant="outline" onClick={() => openEditModal(a)}>
                            <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                            Edit
                          </Button>
                          <Button
                            size="sm"
                            variant="ghost"
                            onClick={() => void handleToggleStatus(a)}
                          >
                            {a.status === 'active' ? (
                              <>
                                <Lock className="h-3.5 w-3.5" aria-hidden="true" />
                                Close
                              </>
                            ) : (
                              <>
                                <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                                Reopen
                              </>
                            )}
                          </Button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          <Pagination meta={meta} onPageChange={setPage} />
        </div>
      )}

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editing ? `Edit Assignment: ${editing.title}` : 'Assign Experiment to Class'}
      >
        <form onSubmit={(e) => void handleSave(e)} className="space-y-4">
          {formError && (
            <div className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-800">
              {formError}
            </div>
          )}

          {!editing && (
            <div className="grid gap-3 sm:grid-cols-2">
              <div className="space-y-1">
                <label htmlFor="as-class" className="block text-xs font-medium text-[#3B4D61]">
                  Target Class
                </label>
                <select
                  id="as-class"
                  required
                  value={formState.classId}
                  onChange={(e) => setFormState((f) => ({ ...f, classId: e.target.value }))}
                  className="h-9 w-full rounded-lg border border-[#CDDBD2] bg-white px-2.5 text-sm"
                >
                  <option value="">Select class...</option>
                  {classes.map((c) => (
                    <option key={c._id} value={c._id}>
                      {c.name}
                    </option>
                  ))}
                </select>
              </div>

              <div className="space-y-1">
                <label htmlFor="as-exp" className="block text-xs font-medium text-[#3B4D61]">
                  Experiment
                </label>
                <select
                  id="as-exp"
                  required
                  value={formState.experimentId}
                  onChange={(e) => {
                    const exp = experiments.find((x) => x._id === e.target.value);
                    setFormState((f) => ({
                      ...f,
                      experimentId: e.target.value,
                      title: f.title || (exp ? `${exp.title} Assignment` : ''),
                    }));
                  }}
                  className="h-9 w-full rounded-lg border border-[#CDDBD2] bg-white px-2.5 text-sm"
                >
                  <option value="">Select experiment...</option>
                  {experiments.map((exp) => (
                    <option key={exp._id} value={exp._id}>
                      {exp.title} ({exp.subject})
                    </option>
                  ))}
                </select>
              </div>
            </div>
          )}

          <div className="space-y-1">
            <label htmlFor="as-title" className="block text-xs font-medium text-[#3B4D61]">
              Assignment Title
            </label>
            <input
              id="as-title"
              required
              value={formState.title}
              onChange={(e) => setFormState((f) => ({ ...f, title: e.target.value }))}
              className="h-9 w-full rounded-lg border border-[#CDDBD2] px-3 text-sm"
            />
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <div className="space-y-1">
              <label htmlFor="as-due" className="block text-xs font-medium text-[#3B4D61]">
                Due Date
              </label>
              <input
                id="as-due"
                type="date"
                value={formState.dueDate}
                onChange={(e) => setFormState((f) => ({ ...f, dueDate: e.target.value }))}
                className="h-9 w-full rounded-lg border border-[#CDDBD2] px-3 text-sm"
              />
            </div>

            {!editing && (
              <div className="space-y-1">
                <label htmlFor="as-score" className="block text-xs font-medium text-[#3B4D61]">
                  Max Score
                </label>
                <input
                  id="as-score"
                  type="number"
                  min={1}
                  max={1000}
                  value={formState.maxScore}
                  onChange={(e) =>
                    setFormState((f) => ({ ...f, maxScore: Number(e.target.value) }))
                  }
                  className="h-9 w-full rounded-lg border border-[#CDDBD2] px-3 text-sm"
                />
              </div>
            )}
          </div>

          <div className="space-y-1">
            <label htmlFor="as-inst" className="block text-xs font-medium text-[#3B4D61]">
              Custom Teacher Instructions
            </label>
            <textarea
              id="as-inst"
              rows={3}
              value={formState.instructions}
              onChange={(e) => setFormState((f) => ({ ...f, instructions: e.target.value }))}
              placeholder="Specify required trials, variables to test, or analysis questions..."
              className="w-full rounded-lg border border-[#CDDBD2] p-2.5 text-sm"
            />
          </div>

          <div className="flex justify-end gap-2 border-t border-[#EDF3EF] pt-3">
            <Button variant="outline" size="sm" onClick={() => setModalOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" size="sm" loading={saving}>
              {editing ? 'Save Changes' : 'Create Assignment'}
            </Button>
          </div>
        </form>
      </Modal>
    </TeacherShell>
  );
}

export default function TeacherAssignmentsPage() {
  return (
    <React.Suspense
      fallback={
        <TeacherShell title="Assignment Management">
          <LoadingState label="Loading assignments workspace..." />
        </TeacherShell>
      }
    >
      <AssignmentsContent />
    </React.Suspense>
  );
}
