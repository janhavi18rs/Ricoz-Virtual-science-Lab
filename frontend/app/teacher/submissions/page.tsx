'use client';

import { CheckCircle2, ClipboardCheck, Search } from 'lucide-react';
import * as React from 'react';
import { TeacherShell } from '@/components/layout/TeacherShell';
import { Button } from '@/components/ui/Button';
import { Card, CardContent } from '@/components/ui/Card';
import { Modal } from '@/components/ui/Modal';
import { Pagination } from '@/components/ui/Pagination';
import { EmptyState, ErrorState, LoadingState } from '@/components/ui/StateNotice';
import { StatusBadge, StatusTone } from '@/components/ui/StatusBadge';
import { ApiClientError } from '@/services/apiClient';
import {
  fetchTeacherClasses,
  fetchTeacherSubmissionDetails,
  fetchTeacherSubmissions,
  reviewTeacherSubmission,
} from '@/services/teacher.service';
import {
  ClassRecord,
  PaginationMeta,
  SubmissionStatus,
  TeacherSubmissionRecord,
} from '@/types/api';

function subStatusTone(status: SubmissionStatus): StatusTone {
  if (status === 'reviewed' || status === 'graded') return 'healthy';
  if (status === 'submitted' || status === 'completed') return 'warning';
  return 'neutral';
}

export default function TeacherSubmissionsPage() {
  const [submissions, setSubmissions] = React.useState<TeacherSubmissionRecord[]>([]);
  const [classes, setClasses] = React.useState<ClassRecord[]>([]);
  const [meta, setMeta] = React.useState<PaginationMeta>({
    page: 1,
    limit: 10,
    total: 0,
    totalPages: 1,
  });
  const [loading, setLoading] = React.useState(true);
  const [error, setError] = React.useState<string | null>(null);

  const [search, setSearch] = React.useState('');
  const [classId, setClassId] = React.useState('');
  const [statusFilter, setStatusFilter] = React.useState<SubmissionStatus | ''>('');
  const [page, setPage] = React.useState(1);

  const [activeSubmission, setActiveSubmission] = React.useState<TeacherSubmissionRecord | null>(
    null
  );
  const [detailLoading, setDetailLoading] = React.useState(false);
  const [feedback, setFeedback] = React.useState('');
  const [score, setScore] = React.useState('');
  const [reviewError, setReviewError] = React.useState<string | null>(null);
  const [savingReview, setSavingReview] = React.useState(false);

  const loadSubmissions = React.useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetchTeacherSubmissions({
        classId: classId || undefined,
        status: statusFilter,
        search: search.trim() || undefined,
        page,
        limit: 10,
      });
      setSubmissions(res.submissions);
      setMeta(res.meta);
    } catch (err) {
      setError(err instanceof ApiClientError ? err.message : 'Failed to load submissions.');
    } finally {
      setLoading(false);
    }
  }, [classId, statusFilter, search, page]);

  React.useEffect(() => {
    void loadSubmissions();
  }, [loadSubmissions]);

  React.useEffect(() => {
    fetchTeacherClasses({ page: 1, limit: 100 })
      .then((res) => setClasses(res.classes))
      .catch(() => setClasses([]));
  }, []);

  async function openReviewModal(subId: string) {
    setDetailLoading(true);
    setReviewError(null);
    try {
      const detail = await fetchTeacherSubmissionDetails(subId);
      setActiveSubmission(detail);
      setFeedback(detail.teacherFeedback ?? '');
      setScore(detail.score !== null && detail.score !== undefined ? String(detail.score) : '');
    } catch (err) {
      setError(err instanceof ApiClientError ? err.message : 'Unable to load submission.');
    } finally {
      setDetailLoading(false);
    }
  }

  async function handleSubmitReview(e: React.FormEvent) {
    e.preventDefault();
    if (!activeSubmission) return;
    setReviewError(null);
    setSavingReview(true);

    try {
      const numericScore = score.trim() === '' ? null : Number(score);
      await reviewTeacherSubmission(activeSubmission._id, {
        teacherFeedback: feedback.trim(),
        score: numericScore,
        markAs: numericScore !== null ? 'graded' : 'reviewed',
      });
      setActiveSubmission(null);
      await loadSubmissions();
    } catch (err) {
      setReviewError(err instanceof ApiClientError ? err.message : 'Failed to save review.');
    } finally {
      setSavingReview(false);
    }
  }

  return (
    <TeacherShell
      title="Submission Review"
      subtitle="Inspect student observations and submitted answers, provide feedback, and mark submissions as reviewed."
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
              placeholder="Search student name or email..."
              aria-label="Search submissions"
              className="h-9 w-full rounded-lg border border-[#CDDBD2] bg-white pr-3 pl-9 text-sm"
            />
          </div>

          <select
            aria-label="Filter by class"
            value={classId}
            onChange={(e) => {
              setClassId(e.target.value);
              setPage(1);
            }}
            className="h-9 rounded-lg border border-[#CDDBD2] bg-white px-3 text-sm"
          >
            <option value="">All Classes</option>
            {classes.map((c) => (
              <option key={c._id} value={c._id}>
                {c.name}
              </option>
            ))}
          </select>

          <select
            aria-label="Filter by submission status"
            value={statusFilter}
            onChange={(e) => {
              setStatusFilter(e.target.value as SubmissionStatus | '');
              setPage(1);
            }}
            className="h-9 rounded-lg border border-[#CDDBD2] bg-white px-3 text-sm"
          >
            <option value="">All Statuses</option>
            <option value="submitted">Submitted (Pending Review)</option>
            <option value="completed">Completed</option>
            <option value="reviewed">Reviewed</option>
            <option value="graded">Graded</option>
            <option value="in_progress">In Progress</option>
          </select>
        </CardContent>
      </Card>

      {loading && submissions.length === 0 ? (
        <LoadingState label="Loading student submissions..." />
      ) : error ? (
        <ErrorState message={error} onRetry={() => void loadSubmissions()} />
      ) : submissions.length === 0 ? (
        <EmptyState
          title="No submissions found"
          description="Student lab submissions for your classes will appear here."
        />
      ) : (
        <div className="overflow-hidden rounded-xl border border-[#E1EAE4] bg-white shadow-xs">
          <div tabIndex={0} role="region" aria-label="Submissions review table" className="overflow-x-auto">
            <table className="w-full border-collapse text-left text-sm">
              <thead className="border-b border-[#E1EAE4] bg-[#F8FBF9] text-xs font-semibold text-[#4E6073] uppercase">
                <tr>
                  <th className="px-4 py-3">Student</th>
                  <th className="px-4 py-3">Experiment &amp; Class</th>
                  <th className="px-4 py-3">Observations</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3">Score</th>
                  <th className="px-4 py-3 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#EDF3EF]">
                {submissions.map((sub) => (
                  <tr key={sub._id} className="hover:bg-[#F4F8F6]/70">
                    <td className="px-4 py-3">
                      <p className="font-medium text-[#1B2838]">
                        {sub.studentId
                          ? `${sub.studentId.firstName} ${sub.studentId.lastName}`
                          : 'Student'}
                      </p>
                      <p className="text-xs text-[#6E7F91]">{sub.studentId?.email ?? ''}</p>
                    </td>
                    <td className="px-4 py-3">
                      <p className="font-medium text-[#27384B]">
                        {sub.experimentId?.title ?? 'Experiment'}
                      </p>
                      <p className="text-xs text-[#6E7F91]">{sub.classId?.name ?? 'Class'}</p>
                    </td>
                    <td className="px-4 py-3 text-xs text-[#4E6073]">
                      {sub.observations.length} notes &middot; {sub.answers.length} answers
                    </td>
                    <td className="px-4 py-3">
                      <StatusBadge tone={subStatusTone(sub.status)} label={sub.status} />
                    </td>
                    <td className="px-4 py-3 text-xs font-medium text-[#1B2838]">
                      {sub.score !== null && sub.score !== undefined ? `${sub.score}%` : '—'}
                    </td>
                    <td className="px-4 py-3 text-right">
                      <Button
                        size="sm"
                        variant={
                          sub.status === 'submitted' || sub.status === 'completed'
                            ? 'primary'
                            : 'outline'
                        }
                        onClick={() => void openReviewModal(sub._id)}
                      >
                        <ClipboardCheck className="h-3.5 w-3.5" aria-hidden="true" />
                        Review
                      </Button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <Pagination meta={meta} onPageChange={setPage} />
        </div>
      )}

      <Modal
        open={Boolean(activeSubmission) || detailLoading}
        onClose={() => setActiveSubmission(null)}
        title={
          activeSubmission
            ? `Review: ${activeSubmission.studentId?.firstName ?? ''} ${activeSubmission.studentId?.lastName ?? ''}`
            : 'Loading Submission'
        }
        subtitle={
          activeSubmission
            ? `${activeSubmission.experimentId?.title ?? 'Experiment'} • ${activeSubmission.classId?.name ?? ''}`
            : undefined
        }
        maxWidthClass="max-w-2xl"
      >
        {detailLoading && !activeSubmission ? (
          <LoadingState label="Loading submission details..." />
        ) : activeSubmission ? (
          <form onSubmit={(e) => void handleSubmitReview(e)} className="space-y-4 text-xs">
            {reviewError && (
              <div className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-rose-800">
                {reviewError}
              </div>
            )}

            <div className="space-y-2">
              <h3 className="font-semibold text-[#27384B] uppercase">
                Student Observations ({activeSubmission.observations.length})
              </h3>
              {activeSubmission.observations.length === 0 ? (
                <p className="rounded-lg bg-[#F8FBF9] p-3 text-[#6E7F91]">
                  No observations recorded.
                </p>
              ) : (
                <ul className="space-y-1.5 rounded-lg bg-[#F8FBF9] p-3">
                  {activeSubmission.observations.map((obs, idx) => (
                    <li key={idx} className="flex items-start justify-between gap-2">
                      <span className="text-[#27384B]">
                        <span className="font-mono text-[#6E7F91]">[{obs.timestamp}]</span>{' '}
                        {obs.note}
                      </span>
                      {obs.metric && (
                        <span className="shrink-0 rounded bg-white px-2 py-0.5 font-medium text-[#3B4D61]">
                          {obs.metric}
                        </span>
                      )}
                    </li>
                  ))}
                </ul>
              )}
            </div>

            <div className="space-y-2">
              <h3 className="font-semibold text-[#27384B] uppercase">
                Submitted Answers ({activeSubmission.answers.length})
              </h3>
              {activeSubmission.answers.length === 0 ? (
                <p className="rounded-lg bg-[#F8FBF9] p-3 text-[#6E7F91]">
                  No written answers submitted.
                </p>
              ) : (
                <div className="space-y-2">
                  {activeSubmission.answers.map((item, idx) => (
                    <div key={idx} className="rounded-lg border border-[#E1EAE4] p-3">
                      <p className="font-medium text-[#1B2838]">{item.question}</p>
                      <p className="mt-1 text-[#3B4D61]">{item.answer}</p>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {activeSubmission.conclusion && (
              <div className="space-y-1">
                <h3 className="font-semibold text-[#27384B] uppercase">Student Conclusion</h3>
                <p className="rounded-lg bg-[#F8FBF9] p-3 text-[#3B4D61]">
                  {activeSubmission.conclusion}
                </p>
              </div>
            )}

            <div className="grid gap-3 border-t border-[#E1EAE4] pt-3 sm:grid-cols-4">
              <div className="space-y-1 sm:col-span-3">
                <label htmlFor="rev-feedback" className="block font-medium text-[#3B4D61]">
                  Teacher Feedback
                </label>
                <textarea
                  id="rev-feedback"
                  required
                  minLength={2}
                  rows={3}
                  value={feedback}
                  onChange={(e) => setFeedback(e.target.value)}
                  placeholder="Provide specific feedback on methodology, accuracy, and conclusion..."
                  className="w-full rounded-lg border border-[#CDDBD2] p-2.5 text-sm text-[#1B2838]"
                />
              </div>

              <div className="space-y-1">
                <label htmlFor="rev-score" className="block font-medium text-[#3B4D61]">
                  Score (0–100)
                </label>
                <input
                  id="rev-score"
                  type="number"
                  min={0}
                  max={100}
                  value={score}
                  onChange={(e) => setScore(e.target.value)}
                  placeholder="Optional"
                  className="h-9 w-full rounded-lg border border-[#CDDBD2] px-3 text-sm text-[#1B2838]"
                />
              </div>
            </div>

            <div className="flex justify-end gap-2 border-t border-[#EDF3EF] pt-3">
              <Button
                variant="outline"
                size="sm"
                onClick={() => setActiveSubmission(null)}
              >
                Cancel
              </Button>
              <Button type="submit" size="sm" loading={savingReview}>
                <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                Mark as Reviewed
              </Button>
            </div>
          </form>
        ) : null}
      </Modal>
    </TeacherShell>
  );
}
