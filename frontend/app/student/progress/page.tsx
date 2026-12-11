'use client';

import { Award, BarChart3, Clock, Eye, PlayCircle, RefreshCw, TrendingUp } from 'lucide-react';
import Link from 'next/link';
import * as React from 'react';
import { StudentShell } from '@/components/layout/StudentShell';
import {
  ReportFilterBar,
  ReportFilterValues,
  ScoreTrendChart,
  SubjectPerformanceBars,
} from '@/components/reports/ReportVisuals';
import { Button } from '@/components/ui/Button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/Card';
import { Modal } from '@/components/ui/Modal';
import { Pagination } from '@/components/ui/Pagination';
import { EmptyState, ErrorState, LoadingState } from '@/components/ui/StateNotice';
import { StatusBadge, StatusTone } from '@/components/ui/StatusBadge';
import { ApiClientError } from '@/services/apiClient';
import {
  exportStudentReportCsv,
  fetchStudentDashboard,
  fetchStudentReports,
  fetchStudentSubmissionDetails,
  fetchStudentSubmissions,
} from '@/services/student.service';
import {
  PaginationMeta,
  StudentAssignmentItem,
  StudentReportsData,
  StudentSubmissionRecord,
  SubmissionStatus,
} from '@/types/api';

function subTone(status: string, overdue = false): StatusTone {
  if (overdue) return 'error';
  if (status === 'reviewed' || status === 'graded') return 'healthy';
  if (status === 'submitted' || status === 'completed' || status === 'in_progress') {
    return 'warning';
  }
  return 'neutral';
}

const DEFAULT_FILTERS: ReportFilterValues = {
  classId: '',
  subject: '',
  startDate: '',
  endDate: '',
};

export default function StudentProgressPage() {
  const [pendingAssignments, setPendingAssignments] = React.useState<StudentAssignmentItem[]>([]);
  const [reports, setReports] = React.useState<StudentReportsData | null>(null);
  const [submissions, setSubmissions] = React.useState<StudentSubmissionRecord[]>([]);
  const [meta, setMeta] = React.useState<PaginationMeta>({
    page: 1,
    limit: 10,
    total: 0,
    totalPages: 1,
  });
  const [loading, setLoading] = React.useState(true);
  const [exporting, setExporting] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);

  const [filters, setFilters] = React.useState<ReportFilterValues>(DEFAULT_FILTERS);
  const [status, setStatus] = React.useState<SubmissionStatus | ''>('');
  const [page, setPage] = React.useState(1);

  const [reviewSubmission, setReviewSubmission] = React.useState<StudentSubmissionRecord | null>(
    null
  );
  const [detailLoading, setDetailLoading] = React.useState(false);

  const loadProgress = React.useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [dash, rep, subsRes] = await Promise.all([
        fetchStudentDashboard(),
        fetchStudentReports({
          classId: filters.classId || undefined,
          subject: filters.subject,
          startDate: filters.startDate || undefined,
          endDate: filters.endDate || undefined,
        }),
        fetchStudentSubmissions({ subject: filters.subject, status, page, limit: 10 }),
      ]);
      setPendingAssignments(dash.pendingActivities);
      setReports(rep);
      setSubmissions(subsRes.submissions);
      setMeta(subsRes.meta);
    } catch (err) {
      setError(
        err instanceof ApiClientError ? err.message : 'Unable to load your progress and feedback.'
      );
    } finally {
      setLoading(false);
    }
  }, [filters, status, page]);

  React.useEffect(() => {
    void loadProgress();
  }, [loadProgress]);

  async function handleExport() {
    setExporting(true);
    setError(null);
    try {
      await exportStudentReportCsv({
        classId: filters.classId || undefined,
        subject: filters.subject,
        startDate: filters.startDate || undefined,
        endDate: filters.endDate || undefined,
      });
    } catch (err) {
      setError(err instanceof ApiClientError ? err.message : 'Failed to export CSV report.');
    } finally {
      setExporting(false);
    }
  }

  async function openSubmissionModal(id: string) {
    setDetailLoading(true);
    try {
      const detail = await fetchStudentSubmissionDetails(id);
      setReviewSubmission(detail);
    } finally {
      setDetailLoading(false);
    }
  }

  return (
    <StudentShell
      title="My Progress, Assessments &amp; Feedback"
      subtitle="Monitor completion history, submitted observations, assessment scores, and teacher feedback."
      actions={
        <Button size="sm" variant="outline" loading={loading} onClick={() => void loadProgress()}>
          <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
          Refresh
        </Button>
      }
    >
      {loading && !reports ? (
        <LoadingState label="Loading your assessment & progress report..." />
      ) : error ? (
        <ErrorState message={error} onRetry={() => void loadProgress()} />
      ) : (
        <div className="space-y-6">
          <ReportFilterBar
            filters={filters}
            onChange={(next) => {
              setFilters(next);
              setPage(1);
            }}
            onReset={() => {
              setFilters(DEFAULT_FILTERS);
              setStatus('');
              setPage(1);
            }}
            classes={reports?.classes}
            onExport={() => void handleExport()}
            exporting={exporting}
            exportDisabledReason={
              reports && !reports.allowExportReports
                ? 'CSV export is currently disabled by your platform administrator.'
                : undefined
            }
          />

          {/* Progress & Assessment Overview */}
          {reports && (
            <>
              <section aria-label="Student progress overview" className="grid gap-3 sm:grid-cols-4">
                <Card>
                  <CardHeader className="mb-1">
                    <CardTitle className="text-xs font-medium text-[#6E7F91]">
                      Completion Rate
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <p className="text-2xl font-bold text-[#1B2838]">
                      {reports.overview.completionRate}%
                    </p>
                    <p className="text-[11px] text-[#6E7F91]">
                      {reports.overview.completedRuns} of {reports.overview.totalRuns} lab runs
                    </p>
                  </CardContent>
                </Card>

                <Card>
                  <CardHeader className="mb-1">
                    <CardTitle className="text-xs font-medium text-[#6E7F91]">
                      Average Score
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <p className="text-2xl font-bold text-[#247154]">
                      {reports.overview.avgScore !== null ? `${reports.overview.avgScore}%` : '—'}
                    </p>
                    <p className="text-[11px] text-[#6E7F91]">
                      {reports.overview.highestScore !== null
                        ? `Best: ${reports.overview.highestScore}%`
                        : 'Awaiting grades'}
                    </p>
                  </CardContent>
                </Card>

                <Card>
                  <CardHeader className="mb-1">
                    <CardTitle className="text-xs font-medium text-[#6E7F91]">
                      Reviewed Reports
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <p className="text-2xl font-bold text-emerald-700">
                      {reports.overview.reviewedRuns}
                    </p>
                    <p className="text-[11px] text-[#6E7F91]">With educator evaluation</p>
                  </CardContent>
                </Card>

                <Card>
                  <CardHeader className="mb-1">
                    <CardTitle className="text-xs font-medium text-[#6E7F91]">
                      Total Lab Time
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <p className="flex items-center gap-1.5 text-2xl font-bold text-[#1B2838]">
                      <Clock className="h-5 w-5 text-[#7D8E9E]" aria-hidden="true" />
                      {reports.overview.totalDurationMinutes}m
                    </p>
                    <p className="text-[11px] text-[#6E7F91]">Active virtual lab duration</p>
                  </CardContent>
                </Card>
              </section>

              <div className="grid gap-6 lg:grid-cols-2">
                <Card>
                  <CardHeader>
                    <div className="flex items-center gap-2">
                      <TrendingUp className="h-4 w-4 text-[#2E8B68]" aria-hidden="true" />
                      <CardTitle>Assessment Score Trend</CardTitle>
                    </div>
                  </CardHeader>
                  <CardContent>
                    <ScoreTrendChart data={reports.scoreTrend} />
                  </CardContent>
                </Card>

                <Card>
                  <CardHeader>
                    <div className="flex items-center gap-2">
                      <BarChart3 className="h-4 w-4 text-emerald-600" aria-hidden="true" />
                      <CardTitle>Progress &amp; Scores by Subject</CardTitle>
                    </div>
                  </CardHeader>
                  <CardContent>
                    <SubjectPerformanceBars items={reports.subjectBreakdown} />
                  </CardContent>
                </Card>
              </div>
            </>
          )}

          {/* Pending Assignments */}
          <Card>
            <CardHeader>
              <div>
                <CardTitle>Pending Assignments ({pendingAssignments.length})</CardTitle>
                <p className="text-xs text-[#6E7F91]">
                  Assignments waiting to be started or submitted
                </p>
              </div>
            </CardHeader>
            <CardContent>
              {pendingAssignments.length === 0 ? (
                <p className="rounded-lg bg-[#F8FBF9] p-4 text-xs text-[#6E7F91]">
                  You have no pending assignments! Explore more labs in the Experiment Catalogue.
                </p>
              ) : (
                <ul className="divide-y divide-[#EDF3EF]">
                  {pendingAssignments.map((item) => (
                    <li
                      key={item.assignmentId}
                      className="flex flex-wrap items-center justify-between gap-3 py-3 text-xs"
                    >
                      <div>
                        <p className="font-semibold text-[#1B2838]">{item.title}</p>
                        <p className="text-[#6E7F91]">
                          {item.classInfo?.name ?? 'Class'} &middot;{' '}
                          {item.experiment?.title ?? 'Experiment'}
                          {item.dueDate
                            ? ` • Due ${new Date(item.dueDate).toLocaleDateString()}`
                            : ''}
                        </p>
                      </div>
                      <div className="flex items-center gap-2">
                        <StatusBadge
                          tone={subTone(item.progressState, item.isOverdue)}
                          label={item.isOverdue ? 'Overdue' : item.progressState.replace('_', ' ')}
                        />
                        {item.experiment?._id && (
                          <Link
                            href={`/student/player/${item.experiment._id}?assignmentId=${item.assignmentId}`}
                            className="inline-flex h-7 items-center gap-1 rounded-lg bg-[#2E8B68] px-2.5 text-xs font-medium text-white hover:bg-[#247154]"
                          >
                            <PlayCircle className="h-3.5 w-3.5" aria-hidden="true" />
                            {item.progressState === 'in_progress' ? 'Continue' : 'Start'}
                          </Link>
                        )}
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </CardContent>
          </Card>

          {/* Submissions & Teacher Feedback */}
          <Card>
            <CardHeader className="flex-wrap gap-3">
              <div>
                <CardTitle>Experiment History, Observations &amp; Feedback</CardTitle>
                <p className="text-xs text-[#6E7F91]">
                  Inspect your submitted observations, assessment scores, and educator comments
                </p>
              </div>
              <select
                aria-label="Filter by status"
                value={status}
                onChange={(e) => {
                  setStatus(e.target.value as SubmissionStatus | '');
                  setPage(1);
                }}
                className="h-9 rounded-lg border border-[#CDDBD2] bg-white px-3 text-xs"
              >
                <option value="">All Statuses</option>
                <option value="in_progress">In Progress</option>
                <option value="submitted">Submitted</option>
                <option value="reviewed">Reviewed</option>
                <option value="graded">Graded</option>
              </select>
            </CardHeader>

            <CardContent className="p-0">
              {submissions.length === 0 ? (
                <div className="p-4">
                  <EmptyState
                    title="No submissions yet"
                    description="Launch an experiment from your dashboard or catalogue to record your first lab report."
                  />
                </div>
              ) : (
                <div className="overflow-hidden rounded-b-xl border-t border-[#E1EAE4]">
                  <div tabIndex={0} role="region" aria-label="Previous submissions table" className="overflow-x-auto">
                    <table className="w-full border-collapse text-left text-sm">
                      <thead className="border-b border-[#E1EAE4] bg-[#F8FBF9] text-xs font-semibold text-[#4E6073] uppercase">
                        <tr>
                          <th className="px-4 py-3">Experiment</th>
                          <th className="px-4 py-3">Observations</th>
                          <th className="px-4 py-3">Status</th>
                          <th className="px-4 py-3">Score</th>
                          <th className="px-4 py-3">Teacher Feedback</th>
                          <th className="px-4 py-3 text-right">Report</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[#EDF3EF]">
                        {submissions.map((sub) => (
                          <tr key={sub._id} className="hover:bg-[#F4F8F6]/70">
                            <td className="px-4 py-3">
                              <p className="font-medium text-[#1B2838]">
                                {sub.experimentId?.title ?? 'Experiment'}
                              </p>
                              <p className="text-xs capitalize text-[#6E7F91]">
                                {sub.subject} &middot;{' '}
                                {sub.assignmentId?.title ?? 'Self-Guided Exploration'}
                              </p>
                            </td>
                            <td className="px-4 py-3 text-xs text-[#4E6073]">
                              {sub.observations.length} notes &middot; {sub.measurements.length} trials
                            </td>
                            <td className="px-4 py-3">
                              <StatusBadge
                                tone={subTone(sub.status)}
                                label={sub.status.replace('_', ' ')}
                              />
                            </td>
                            <td className="px-4 py-3 text-xs font-semibold text-[#1B2838]">
                              {sub.score !== null && sub.score !== undefined
                                ? `${sub.score}%`
                                : '—'}
                            </td>
                            <td className="max-w-xs truncate px-4 py-3 text-xs text-[#4E6073]">
                              {sub.teacherFeedback || 'Awaiting teacher feedback'}
                            </td>
                            <td className="px-4 py-3 text-right">
                              <Button
                                size="sm"
                                variant="outline"
                                onClick={() => void openSubmissionModal(sub._id)}
                              >
                                <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                                View Report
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
            </CardContent>
          </Card>
        </div>
      )}

      {/* Submission Review Modal */}
      <Modal
        open={Boolean(reviewSubmission) || detailLoading}
        onClose={() => setReviewSubmission(null)}
        title={reviewSubmission?.experimentId?.title ?? 'Submission Details'}
        subtitle={
          reviewSubmission
            ? `${reviewSubmission.subject.toUpperCase()} • Status: ${reviewSubmission.status}`
            : undefined
        }
        maxWidthClass="max-w-2xl"
      >
        {detailLoading && !reviewSubmission ? (
          <LoadingState label="Loading submission report..." />
        ) : reviewSubmission ? (
          <div className="space-y-4 text-xs">
            {(reviewSubmission.teacherFeedback ||
              (reviewSubmission.score !== null && reviewSubmission.score !== undefined)) && (
              <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-3.5 text-emerald-950">
                <div className="flex items-center justify-between gap-2">
                  <span className="flex items-center gap-1.5 font-semibold">
                    <Award className="h-4 w-4 text-emerald-700" aria-hidden="true" />
                    Teacher Feedback
                  </span>
                  {reviewSubmission.score !== null &&
                    reviewSubmission.score !== undefined && (
                      <span className="rounded-full bg-white px-2.5 py-0.5 font-bold text-emerald-800">
                        Score: {reviewSubmission.score}%
                      </span>
                    )}
                </div>
                <p className="mt-1.5 text-emerald-900">
                  {reviewSubmission.teacherFeedback || 'Marked as reviewed.'}
                </p>
              </div>
            )}

            <div>
              <h3 className="mb-1.5 font-semibold text-[#27384B] uppercase">
                Recorded Observations ({reviewSubmission.observations.length})
              </h3>
              {reviewSubmission.observations.length === 0 ? (
                <p className="text-[#6E7F91]">No observations recorded.</p>
              ) : (
                <ul className="space-y-1 rounded-lg bg-[#F8FBF9] p-3">
                  {reviewSubmission.observations.map((o, i) => (
                    <li key={i}>
                      <span className="font-mono text-[#7D8E9E]">[{o.timestamp}]</span> {o.note}
                    </li>
                  ))}
                </ul>
              )}
            </div>

            {reviewSubmission.answers.length > 0 && (
              <div>
                <h3 className="mb-1.5 font-semibold text-[#27384B] uppercase">Your Answers</h3>
                <div className="space-y-2">
                  {reviewSubmission.answers.map((a, i) => (
                    <div key={i} className="rounded-lg border border-[#E1EAE4] p-2.5">
                      <p className="font-medium text-[#1B2838]">{a.question}</p>
                      <p className="mt-1 text-[#3B4D61]">{a.answer || '—'}</p>
                    </div>
                  ))}
                </div>
              </div>
            )}

            <div>
              <h3 className="mb-1 font-semibold text-[#27384B] uppercase">Conclusion</h3>
              <p className="rounded-lg bg-[#F8FBF9] p-3 text-[#3B4D61]">
                {reviewSubmission.conclusion || 'No conclusion entered.'}
              </p>
            </div>
          </div>
        ) : null}
      </Modal>
    </StudentShell>
  );
}
