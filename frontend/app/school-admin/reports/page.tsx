'use client';

import { BarChart3, BookOpen, FlaskConical, RefreshCw, Search, TrendingUp, Users } from 'lucide-react';
import * as React from 'react';
import { SchoolAdminShell } from '@/components/layout/SchoolAdminShell';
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
import { StatusBadge } from '@/components/ui/StatusBadge';
import { ApiClientError } from '@/services/apiClient';
import { exportSchoolReportCsv, fetchSchoolReports } from '@/services/schoolAdmin.service';
import { SchoolAdminReportsData } from '@/types/api';

const PAGE_SIZE = 8;

const DEFAULT_FILTERS: ReportFilterValues = {
  classId: '',
  subject: '',
  startDate: '',
  endDate: '',
};

export default function SchoolReportsPage() {
  const [reports, setReports] = React.useState<SchoolAdminReportsData | null>(null);
  const [loading, setLoading] = React.useState(true);
  const [exporting, setExporting] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);

  const [filters, setFilters] = React.useState<ReportFilterValues>(DEFAULT_FILTERS);
  const [studentSearch, setStudentSearch] = React.useState('');
  const [studentPage, setStudentPage] = React.useState(1);

  const loadReports = React.useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await fetchSchoolReports({
        classId: filters.classId || undefined,
        subject: filters.subject,
        startDate: filters.startDate || undefined,
        endDate: filters.endDate || undefined,
      });
      setReports(data);
    } catch (err) {
      setError(err instanceof ApiClientError ? err.message : 'Failed to load school reports.');
    } finally {
      setLoading(false);
    }
  }, [filters]);

  React.useEffect(() => {
    void loadReports();
  }, [loadReports]);

  async function handleExport() {
    setExporting(true);
    setError(null);
    try {
      await exportSchoolReportCsv({
        classId: filters.classId || undefined,
        subject: filters.subject,
        startDate: filters.startDate || undefined,
        endDate: filters.endDate || undefined,
      });
    } catch (err) {
      setError(err instanceof ApiClientError ? err.message : 'Failed to export school report.');
    } finally {
      setExporting(false);
    }
  }

  const filteredStudents = React.useMemo(() => {
    if (!reports) return [];
    const term = studentSearch.trim().toLowerCase();
    if (!term) return reports.studentParticipation;
    return reports.studentParticipation.filter(
      (s) =>
        s.name.toLowerCase().includes(term) ||
        s.email.toLowerCase().includes(term) ||
        s.gradeOrSubject.toLowerCase().includes(term)
    );
  }, [reports, studentSearch]);

  const totalStudentPages = Math.max(1, Math.ceil(filteredStudents.length / PAGE_SIZE));
  const pagedStudents = filteredStudents.slice(
    (studentPage - 1) * PAGE_SIZE,
    studentPage * PAGE_SIZE
  );

  return (
    <SchoolAdminShell
      title="School Usage &amp; Completion Reports"
      subtitle="Monitor school-level usage statistics, student participation, and experiment completion trends."
      actions={
        <Button size="sm" variant="outline" loading={loading} onClick={() => void loadReports()}>
          <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
          Refresh
        </Button>
      }
    >
      <ReportFilterBar
        filters={filters}
        onChange={(next) => {
          setFilters(next);
          setStudentPage(1);
        }}
        onReset={() => {
          setFilters(DEFAULT_FILTERS);
          setStudentSearch('');
          setStudentPage(1);
        }}
        classes={reports?.classes}
        onExport={() => void handleExport()}
        exporting={exporting}
      />

      {loading && !reports ? (
        <LoadingState label="Generating school reports..." />
      ) : error ? (
        <ErrorState message={error} onRetry={() => void loadReports()} />
      ) : !reports ? (
        <EmptyState title="No report data" description="School reports could not be loaded." />
      ) : (
        <div className="space-y-6">
          {/* School Usage Summary KPIs */}
          <section aria-label="School usage summary" className="grid gap-3 sm:grid-cols-4">
            <Card>
              <CardHeader className="mb-1">
                <CardTitle className="text-xs font-medium text-[#6E7F91]">
                  Total Lab Runs
                </CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-2xl font-bold text-[#1B2838]">{reports.summary.totalRuns}</p>
                <p className="text-[11px] text-[#6E7F91]">
                  {reports.summary.completedRuns} completed
                </p>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="mb-1">
                <CardTitle className="text-xs font-medium text-[#6E7F91]">
                  Completion Rate
                </CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-2xl font-bold text-emerald-700">
                  {reports.summary.completionRate}%
                </p>
                <p className="text-[11px] text-[#6E7F91]">Across filtered school runs</p>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="mb-1">
                <CardTitle className="text-xs font-medium text-[#6E7F91]">
                  Student Participation
                </CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-2xl font-bold text-[#247154]">
                  {reports.summary.participationRate}%
                </p>
                <p className="text-[11px] text-[#6E7F91]">
                  {reports.summary.activeStudents} / {reports.summary.totalStudents} students active
                </p>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="mb-1">
                <CardTitle className="text-xs font-medium text-[#6E7F91]">
                  School Average Score
                </CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-2xl font-bold text-[#1B2838]">
                  {reports.summary.avgScore !== null ? `${reports.summary.avgScore}%` : '—'}
                </p>
                <p className="text-[11px] text-[#6E7F91]">Mean evaluated assessment score</p>
              </CardContent>
            </Card>
          </section>

          {/* Visual Trends & Subject Breakdown */}
          <div className="grid gap-6 lg:grid-cols-2">
            <Card>
              <CardHeader>
                <div className="flex items-center gap-2">
                  <TrendingUp className="h-4 w-4 text-[#2E8B68]" aria-hidden="true" />
                  <CardTitle>Experiment Completion Trends</CardTitle>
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
                  <CardTitle>Completion &amp; Scores by Subject</CardTitle>
                </div>
              </CardHeader>
              <CardContent>
                <SubjectPerformanceBars items={reports.subjectBreakdown} />
              </CardContent>
            </Card>
          </div>

          {/* Experiment Completion Statistics */}
          <Card>
            <CardHeader>
              <div className="flex items-center gap-2">
                <FlaskConical className="h-4 w-4 text-emerald-600" aria-hidden="true" />
                <CardTitle>Experiment Completion Statistics</CardTitle>
              </div>
            </CardHeader>
            <CardContent className="p-0">
              {reports.experimentStats.length === 0 ? (
                <div className="p-4">
                  <EmptyState
                    title="No experiment runs recorded"
                    description="Completion statistics will appear once students start experiments."
                  />
                </div>
              ) : (
                <div className="overflow-hidden rounded-b-xl border-t border-[#E1EAE4]">
                  <div tabIndex={0} role="region" aria-label="Experiment completion statistics" className="overflow-x-auto">
                    <table className="w-full border-collapse text-left text-sm">
                      <thead className="border-b border-[#E1EAE4] bg-[#F8FBF9] text-xs font-semibold text-[#4E6073] uppercase">
                        <tr>
                          <th className="px-4 py-3">Experiment</th>
                          <th className="px-4 py-3">Subject</th>
                          <th className="px-4 py-3">Runs (Completed)</th>
                          <th className="px-4 py-3">Completion Rate</th>
                          <th className="px-4 py-3">Avg Score / Time</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[#EDF3EF]">
                        {reports.experimentStats.map((exp) => (
                          <tr key={exp.experimentId} className="hover:bg-[#F4F8F6]/70">
                            <td className="px-4 py-3 font-medium text-[#1B2838]">{exp.title}</td>
                            <td className="px-4 py-3 capitalize text-[#3B4D61]">{exp.subject}</td>
                            <td className="px-4 py-3 text-xs text-[#3B4D61]">
                              {exp.totalRuns} ({exp.completedRuns})
                            </td>
                            <td className="px-4 py-3 text-xs font-semibold text-emerald-700">
                              {exp.completionRate}%
                            </td>
                            <td className="px-4 py-3 text-xs text-[#4E6073]">
                              {exp.avgScore !== null ? `${exp.avgScore}%` : '—'} &middot;{' '}
                              {exp.avgDurationMinutes}m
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

          {/* Class-Level Activity */}
          <Card>
            <CardHeader>
              <div className="flex items-center gap-2">
                <BookOpen className="h-4 w-4 text-[#2E8B68]" aria-hidden="true" />
                <CardTitle>Class-Level Activity</CardTitle>
              </div>
            </CardHeader>
            <CardContent className="p-0">
              {reports.classActivity.length === 0 ? (
                <div className="p-4">
                  <EmptyState
                    title="No classes found"
                    description="Create classes in Class Management to track class-level activity."
                  />
                </div>
              ) : (
                <div className="overflow-hidden rounded-b-xl border-t border-[#E1EAE4]">
                  <div tabIndex={0} role="region" aria-label="Class activity table" className="overflow-x-auto">
                    <table className="w-full border-collapse text-left text-sm">
                      <thead className="border-b border-[#E1EAE4] bg-[#F8FBF9] text-xs font-semibold text-[#4E6073] uppercase">
                        <tr>
                          <th className="px-4 py-3">Class</th>
                          <th className="px-4 py-3">Teachers</th>
                          <th className="px-4 py-3">Students</th>
                          <th className="px-4 py-3">Assigned Labs</th>
                          <th className="px-4 py-3">Completion</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[#EDF3EF]">
                        {reports.classActivity.map((cls) => (
                          <tr key={cls.classId} className="hover:bg-[#F4F8F6]/70">
                            <td className="px-4 py-3">
                              <p className="font-medium text-[#1B2838]">{cls.name}</p>
                              <p className="text-xs capitalize text-[#6E7F91]">
                                {cls.subject.replace('_', ' ')} &middot; {cls.gradeLevel}
                              </p>
                            </td>
                            <td className="px-4 py-3 text-xs text-[#3B4D61]">
                              {cls.teachers.length > 0 ? cls.teachers.join(', ') : 'Unassigned'}
                            </td>
                            <td className="px-4 py-3 text-xs text-[#3B4D61]">
                              {cls.studentsCount}
                            </td>
                            <td className="px-4 py-3 text-xs text-[#3B4D61]">
                              {cls.assignedExperiments}
                            </td>
                            <td className="px-4 py-3 text-xs">
                              <span className="font-semibold text-[#1B2838]">
                                {cls.completionRate}%
                              </span>{' '}
                              <span className="text-[#6E7F91]">
                                ({cls.completedRuns}/{cls.totalRuns})
                              </span>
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

          {/* Student Participation */}
          <Card>
            <CardHeader className="flex-wrap gap-3">
              <div className="flex items-center gap-2">
                <Users className="h-4 w-4 text-[#555288]" aria-hidden="true" />
                <CardTitle>Student Participation</CardTitle>
              </div>
              <div className="relative w-full sm:w-64">
                <Search
                  className="pointer-events-none absolute top-2.5 left-3 h-4 w-4 text-[#7D8E9E]"
                  aria-hidden="true"
                />
                <input
                  type="search"
                  value={studentSearch}
                  onChange={(e) => {
                    setStudentSearch(e.target.value);
                    setStudentPage(1);
                  }}
                  placeholder="Search students..."
                  aria-label="Search student participation"
                  className="h-9 w-full rounded-lg border border-[#CDDBD2] bg-white pr-3 pl-9 text-sm"
                />
              </div>
            </CardHeader>
            <CardContent className="p-0">
              {pagedStudents.length === 0 ? (
                <div className="p-4">
                  <EmptyState
                    title="No matching students"
                    description="Add students or clear your search filter."
                  />
                </div>
              ) : (
                <div className="overflow-hidden rounded-b-xl border-t border-[#E1EAE4]">
                  <div tabIndex={0} role="region" aria-label="Student participation table" className="overflow-x-auto">
                    <table className="w-full border-collapse text-left text-sm">
                      <thead className="border-b border-[#E1EAE4] bg-[#F8FBF9] text-xs font-semibold text-[#4E6073] uppercase">
                        <tr>
                          <th className="px-4 py-3">Student</th>
                          <th className="px-4 py-3">Classes</th>
                          <th className="px-4 py-3">Runs (Completed)</th>
                          <th className="px-4 py-3">Avg Score</th>
                          <th className="px-4 py-3">Status</th>
                          <th className="px-4 py-3">Last Active</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[#EDF3EF]">
                        {pagedStudents.map((st) => (
                          <tr key={st.studentId} className="hover:bg-[#F4F8F6]/70">
                            <td className="px-4 py-3">
                              <p className="font-medium text-[#1B2838]">{st.name}</p>
                              <p className="text-xs text-[#6E7F91]">
                                {st.email} &middot; {st.gradeOrSubject}
                              </p>
                            </td>
                            <td className="px-4 py-3 text-xs text-[#3B4D61]">
                              {st.enrolledClasses}
                            </td>
                            <td className="px-4 py-3 text-xs text-[#3B4D61]">
                              {st.totalRuns} ({st.completedRuns})
                            </td>
                            <td className="px-4 py-3 text-xs font-medium text-[#1B2838]">
                              {st.avgScore !== null ? `${st.avgScore}%` : '—'}
                            </td>
                            <td className="px-4 py-3">
                              <StatusBadge
                                tone={
                                  st.status === 'active'
                                    ? 'healthy'
                                    : st.status === 'invited'
                                      ? 'warning'
                                      : 'error'
                                }
                                label={st.status}
                              />
                            </td>
                            <td className="px-4 py-3 text-xs text-[#6E7F91]">
                              {st.lastActivityAt
                                ? new Date(st.lastActivityAt).toLocaleDateString()
                                : 'No activity'}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                  <Pagination
                    meta={{
                      page: studentPage,
                      limit: PAGE_SIZE,
                      total: filteredStudents.length,
                      totalPages: totalStudentPages,
                    }}
                    onPageChange={setStudentPage}
                  />
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      )}
    </SchoolAdminShell>
  );
}
