'use client';

import {
  AlertTriangle,
  BarChart3,
  BookOpen,
  ClipboardCheck,
  RefreshCw,
  Search,
  TrendingUp,
} from 'lucide-react';
import Link from 'next/link';
import * as React from 'react';
import { TeacherShell } from '@/components/layout/TeacherShell';
import {
  CompletionTrendChart,
  ReportFilterBar,
  ReportFilterValues,
  SubjectPerformanceBars,
} from '@/components/reports/ReportVisuals';
import { Button } from '@/components/ui/Button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/Card';
import { Pagination } from '@/components/ui/Pagination';
import { EmptyState, ErrorState, LoadingState } from '@/components/ui/StateNotice';
import { StatusBadge, StatusTone } from '@/components/ui/StatusBadge';
import { ApiClientError } from '@/services/apiClient';
import {
  exportTeacherReportCsv,
  fetchTeacherClasses,
  fetchTeacherProgress,
  fetchTeacherReports,
} from '@/services/teacher.service';
import { ClassRecord, TeacherProgressResponse, TeacherReportsData } from '@/types/api';

const PAGE_SIZE = 10;

const DEFAULT_FILTERS: ReportFilterValues = {
  classId: '',
  subject: '',
  startDate: '',
  endDate: '',
};

function progressTone(state: string, overdue: boolean): StatusTone {
  if (overdue) return 'error';
  if (state === 'reviewed') return 'healthy';
  if (state === 'submitted' || state === 'in_progress') return 'warning';
  return 'neutral';
}

export default function TeacherProgressPage() {
  const [data, setData] = React.useState<TeacherProgressResponse | null>(null);
  const [reports, setReports] = React.useState<TeacherReportsData | null>(null);
  const [classes, setClasses] = React.useState<ClassRecord[]>([]);
  const [loading, setLoading] = React.useState(true);
  const [exporting, setExporting] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);

  const [filters, setFilters] = React.useState<ReportFilterValues>(DEFAULT_FILTERS);
  const [progressState, setProgressState] = React.useState<
    'not_started' | 'in_progress' | 'submitted' | 'reviewed' | 'overdue' | ''
  >('');
  const [search, setSearch] = React.useState('');
  const [page, setPage] = React.useState(1);

  const loadAll = React.useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [progressRes, reportRes] = await Promise.all([
        fetchTeacherProgress({
          classId: filters.classId || undefined,
          progressState,
          search: search.trim() || undefined,
        }),
        fetchTeacherReports({
          classId: filters.classId || undefined,
          subject: filters.subject,
          startDate: filters.startDate || undefined,
          endDate: filters.endDate || undefined,
        }),
      ]);
      setData(progressRes);
      setReports(reportRes);
    } catch (err) {
      setError(err instanceof ApiClientError ? err.message : 'Failed to load assessment reports.');
    } finally {
      setLoading(false);
    }
  }, [filters, progressState, search]);

  React.useEffect(() => {
    void loadAll();
  }, [loadAll]);

  React.useEffect(() => {
    fetchTeacherClasses({ page: 1, limit: 100 })
      .then((res) => setClasses(res.classes))
      .catch(() => setClasses([]));
  }, []);

  async function handleExport() {
    setExporting(true);
    setError(null);
    try {
      await exportTeacherReportCsv({
        classId: filters.classId || undefined,
        subject: filters.subject,
        startDate: filters.startDate || undefined,
        endDate: filters.endDate || undefined,
      });
    } catch (err) {
      setError(err instanceof ApiClientError ? err.message : 'Failed to export class report.');
    } finally {
      setExporting(false);
    }
  }

  const rows = data?.rows ?? [];
  const totalPages = Math.max(1, Math.ceil(rows.length / PAGE_SIZE));
  const pagedRows = rows.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);

  return (
    <TeacherShell
      title="Student Progress &amp; Class Assessment Reports"
      subtitle="Monitor class completion statistics, identify students requiring additional support, and track assignment progress."
      actions={
        <div className="flex items-center gap-2">
          <Link
            href="/teacher/submissions"
            className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-[#CDDBD2] bg-white px-3 text-xs font-medium text-[#3B4D61] hover:bg-[#F4F8F6]"
          >
            <ClipboardCheck className="h-3.5 w-3.5" aria-hidden="true" />
            Review Submissions
          </Link>
          <Button size="sm" variant="outline" loading={loading} onClick={() => void loadAll()}>
            <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
            Refresh
          </Button>
        </div>
      }
    >
      <ReportFilterBar
        filters={filters}
        onChange={(next) => {
          setFilters(next);
          setPage(1);
        }}
        onReset={() => {
          setFilters(DEFAULT_FILTERS);
          setProgressState('');
          setSearch('');
          setPage(1);
        }}
        classes={classes.map((c) => ({ _id: c._id, name: c.name, subject: c.subject }))}
        onExport={() => void handleExport()}
        exporting={exporting}
      />

      {loading && !reports ? (
        <LoadingState label="Aggregating class completion & support analytics..." />
      ) : error ? (
        <ErrorState message={error} onRetry={() => void loadAll()} />
      ) : (
        <div className="space-y-6">
          {/* Teacher Report KPI Strip */}
          {reports && (
            <section aria-label="Teacher assessment summary" className="grid gap-3 sm:grid-cols-4">
              <Card>
                <CardHeader className="mb-1">
                  <CardTitle className="text-xs font-medium text-[#6E7F91]">
                    Class Completion Rate
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <p className="text-2xl font-bold text-[#1B2838]">
                    {reports.summary.completionRate}%
                  </p>
                  <p className="text-[11px] text-[#6E7F91]">
                    {reports.summary.completedRuns} / {reports.summary.totalSubmissions} submissions
                  </p>
                </CardContent>
              </Card>

              <Card>
                <CardHeader className="mb-1">
                  <CardTitle className="text-xs font-medium text-[#6E7F91]">
                    Average Assessment Score
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <p className="text-2xl font-bold text-[#247154]">
                    {reports.summary.avgScore !== null ? `${reports.summary.avgScore}%` : '—'}
                  </p>
                  <p className="text-[11px] text-[#6E7F91]">
                    {reports.summary.reviewedRuns} graded/reviewed reports
                  </p>
                </CardContent>
              </Card>

              <Card>
                <CardHeader className="mb-1">
                  <CardTitle className="text-xs font-medium text-[#6E7F91]">
                    Pending Review
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <p className="text-2xl font-bold text-amber-600">
                    {reports.summary.pendingReviewCount}
                  </p>
                  <p className="text-[11px] text-[#6E7F91]">Awaiting educator feedback</p>
                </CardContent>
              </Card>

              <Card>
                <CardHeader className="mb-1">
                  <CardTitle className="text-xs font-medium text-[#6E7F91]">
                    Students Needing Support
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <p
                    className={
                      reports.summary.studentsNeedingSupportCount > 0
                        ? 'text-2xl font-bold text-rose-600'
                        : 'text-2xl font-bold text-emerald-700'
                    }
                  >
                    {reports.summary.studentsNeedingSupportCount}
                  </p>
                  <p className="text-[11px] text-[#6E7F91]">
                    {reports.summary.overdueCount} total overdue tasks
                  </p>
                </CardContent>
              </Card>
            </section>
          )}

          {/* Charts: Completion Trend & Subject Breakdown */}
          {reports && (
            <div className="grid gap-6 lg:grid-cols-2">
              <Card>
                <CardHeader>
                  <div className="flex items-center gap-2">
                    <TrendingUp className="h-4 w-4 text-[#2E8B68]" aria-hidden="true" />
                    <CardTitle>Submission &amp; Completion Trend</CardTitle>
                  </div>
                </CardHeader>
                <CardContent>
                  <CompletionTrendChart data={reports.completionTrend} />
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <div className="flex items-center gap-2">
                    <BarChart3 className="h-4 w-4 text-emerald-600" aria-hidden="true" />
                    <CardTitle>Subject Completion &amp; Scores</CardTitle>
                  </div>
                </CardHeader>
                <CardContent>
                  <SubjectPerformanceBars
                    items={reports.subjectStats.map((s) => ({
                      subject: s.subject,
                      totalRuns: s.totalSubmissions,
                      completedRuns: s.completedRuns,
                      avgScore: s.avgScore,
                    }))}
                  />
                </CardContent>
              </Card>
            </div>
          )}

          {/* Students Requiring Additional Support */}
          {reports && (
            <Card>
              <CardHeader>
                <div className="flex items-center gap-2">
                  <AlertTriangle className="h-4 w-4 text-rose-600" aria-hidden="true" />
                  <div>
                    <CardTitle>Students Requiring Additional Support</CardTitle>
                    <p className="text-xs text-[#6E7F91]">
                      Students in your classes with overdue assignments, low assessment scores (&lt;65%), or unstarted work
                    </p>
                  </div>
                </div>
              </CardHeader>
              <CardContent className="p-0">
                {reports.studentsNeedingSupport.length === 0 ? (
                  <div className="p-4">
                    <EmptyState
                      title="No students flagged for support"
                      description="All students matching the current filters are on track."
                    />
                  </div>
                ) : (
                  <div className="overflow-hidden rounded-b-xl border-t border-[#E1EAE4]">
                    <div tabIndex={0} role="region" aria-label="Students needing support table" className="overflow-x-auto">
                      <table className="w-full border-collapse text-left text-sm">
                        <thead className="border-b border-[#E1EAE4] bg-[#F8FBF9] text-xs font-semibold text-[#4E6073] uppercase">
                          <tr>
                            <th className="px-4 py-3">Student</th>
                            <th className="px-4 py-3">Classes</th>
                            <th className="px-4 py-3">Completed</th>
                            <th className="px-4 py-3">Avg Score</th>
                            <th className="px-4 py-3">Support Flags</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-[#EDF3EF]">
                          {reports.studentsNeedingSupport.map((st) => (
                            <tr key={st.studentId} className="hover:bg-rose-50/40">
                              <td className="px-4 py-3">
                                <p className="font-medium text-[#1B2838]">{st.name}</p>
                                <p className="text-xs text-[#6E7F91]">{st.email}</p>
                              </td>
                              <td className="px-4 py-3 text-xs text-[#3B4D61]">
                                {st.classNames.join(', ')}
                              </td>
                              <td className="px-4 py-3 text-xs text-[#3B4D61]">
                                {st.completedCount} / {st.assignedCount} assigned
                              </td>
                              <td className="px-4 py-3 text-xs font-semibold text-[#1B2838]">
                                {st.avgScore !== null ? `${st.avgScore}%` : '—'}
                              </td>
                              <td className="px-4 py-3">
                                <div className="flex flex-wrap gap-1.5">
                                  {st.supportReasons.map((reason, idx) => (
                                    <StatusBadge key={idx} tone="error" label={reason} />
                                  ))}
                                </div>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                )}
              </CardContent>
            </Card>
          )}

          {/* Class Completion Statistics Table */}
          {reports && reports.classStats.length > 0 && (
            <Card>
              <CardHeader>
                <div className="flex items-center gap-2">
                  <BookOpen className="h-4 w-4 text-[#2E8B68]" aria-hidden="true" />
                  <CardTitle>Class Completion Statistics</CardTitle>
                </div>
              </CardHeader>
              <CardContent className="p-0">
                <div className="overflow-hidden rounded-b-xl border-t border-[#E1EAE4]">
                  <div tabIndex={0} role="region" aria-label="Class completion statistics table" className="overflow-x-auto">
                    <table className="w-full border-collapse text-left text-sm">
                      <thead className="border-b border-[#E1EAE4] bg-[#F8FBF9] text-xs font-semibold text-[#4E6073] uppercase">
                        <tr>
                          <th className="px-4 py-3">Class</th>
                          <th className="px-4 py-3">Students</th>
                          <th className="px-4 py-3">Completed / Total</th>
                          <th className="px-4 py-3">Completion Rate</th>
                          <th className="px-4 py-3">Avg Score</th>
                          <th className="px-4 py-3">Overdue</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[#EDF3EF]">
                        {reports.classStats.map((cls) => (
                          <tr key={cls.classId} className="hover:bg-[#F4F8F6]/70">
                            <td className="px-4 py-3">
                              <p className="font-medium text-[#1B2838]">{cls.name}</p>
                              <p className="text-xs capitalize text-[#6E7F91]">
                                {cls.subject.replace('_', ' ')} &middot; {cls.gradeLevel}
                              </p>
                            </td>
                            <td className="px-4 py-3 text-xs text-[#3B4D61]">{cls.enrolledCount}</td>
                            <td className="px-4 py-3 text-xs text-[#3B4D61]">
                              {cls.completedRuns} / {cls.totalSubmissions}
                            </td>
                            <td className="px-4 py-3 text-xs font-semibold text-emerald-700">
                              {cls.completionRate}%
                            </td>
                            <td className="px-4 py-3 text-xs font-medium text-[#1B2838]">
                              {cls.avgScore !== null ? `${cls.avgScore}%` : '—'}
                            </td>
                            <td className="px-4 py-3 text-xs font-semibold text-rose-600">
                              {cls.overdueCount}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              </CardContent>
            </Card>
          )}

          {/* Assignment Progress Tracker */}
          {data && (
            <Card>
              <CardHeader className="flex-wrap gap-3">
                <div>
                  <CardTitle>Detailed Student Assignment Progress</CardTitle>
                  <p className="text-xs text-[#6E7F91]">
                    {data.summary.notStarted} not started &middot; {data.summary.inProgress} in
                    progress &middot; {data.summary.submitted} submitted &middot;{' '}
                    {data.summary.reviewed} reviewed &middot; {data.summary.overdue} overdue
                  </p>
                </div>
                <div className="flex flex-wrap gap-2">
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
                      placeholder="Search student or assignment..."
                      aria-label="Search student progress"
                      className="h-9 rounded-lg border border-[#CDDBD2] bg-white pr-3 pl-9 text-xs"
                    />
                  </div>
                  <select
                    aria-label="Filter by progress state"
                    value={progressState}
                    onChange={(e) => {
                      setProgressState(
                        e.target.value as
                          | 'not_started'
                          | 'in_progress'
                          | 'submitted'
                          | 'reviewed'
                          | 'overdue'
                          | ''
                      );
                      setPage(1);
                    }}
                    className="h-9 rounded-lg border border-[#CDDBD2] bg-white px-3 text-xs"
                  >
                    <option value="">All Progress States</option>
                    <option value="not_started">Not Started</option>
                    <option value="in_progress">In Progress</option>
                    <option value="submitted">Submitted (Pending Review)</option>
                    <option value="reviewed">Reviewed</option>
                    <option value="overdue">Overdue Only</option>
                  </select>
                </div>
              </CardHeader>

              <CardContent className="p-0">
                {pagedRows.length === 0 ? (
                  <div className="p-4">
                    <EmptyState
                      title="No progress records match"
                      description="Assign experiments to classes with enrolled students or adjust filters."
                    />
                  </div>
                ) : (
                  <div className="overflow-hidden rounded-b-xl border-t border-[#E1EAE4]">
                    <div tabIndex={0} role="region" aria-label="Student progress table" className="overflow-x-auto">
                      <table className="w-full border-collapse text-left text-sm">
                        <thead className="border-b border-[#E1EAE4] bg-[#F8FBF9] text-xs font-semibold text-[#4E6073] uppercase">
                          <tr>
                            <th className="px-4 py-3">Student</th>
                            <th className="px-4 py-3">Class</th>
                            <th className="px-4 py-3">Assignment</th>
                            <th className="px-4 py-3">Due Date</th>
                            <th className="px-4 py-3">Status</th>
                            <th className="px-4 py-3">Score</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-[#EDF3EF]">
                          {pagedRows.map((row) => (
                            <tr
                              key={`${row.assignmentId}:${row.studentId}`}
                              className="hover:bg-[#F4F8F6]/70"
                            >
                              <td className="px-4 py-3">
                                <p className="font-medium text-[#1B2838]">{row.studentName}</p>
                                <p className="text-xs text-[#6E7F91]">{row.studentEmail}</p>
                              </td>
                              <td className="px-4 py-3 text-xs text-[#3B4D61]">{row.className}</td>
                              <td className="px-4 py-3">
                                <p className="font-medium text-[#27384B]">{row.assignmentTitle}</p>
                                <p className="text-xs text-[#6E7F91]">{row.experimentTitle}</p>
                              </td>
                              <td className="px-4 py-3 text-xs">
                                {row.dueDate ? new Date(row.dueDate).toLocaleDateString() : '—'}
                              </td>
                              <td className="px-4 py-3">
                                <StatusBadge
                                  tone={progressTone(row.progressState, row.isOverdue)}
                                  label={
                                    row.isOverdue
                                      ? `Overdue (${row.progressState.replace('_', ' ')})`
                                      : row.progressState.replace('_', ' ')
                                  }
                                />
                              </td>
                              <td className="px-4 py-3 text-xs font-medium text-[#1B2838]">
                                {row.score !== null ? `${row.score}%` : '—'}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                    <Pagination
                      meta={{
                        page,
                        limit: PAGE_SIZE,
                        total: rows.length,
                        totalPages,
                      }}
                      onPageChange={setPage}
                    />
                  </div>
                )}
              </CardContent>
            </Card>
          )}
        </div>
      )}
    </TeacherShell>
  );
}
