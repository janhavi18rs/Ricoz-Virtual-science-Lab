'use client';

import {
  BookOpen,
  CheckCircle2,
  ClipboardCheck,
  ClipboardList,
  GraduationCap,
  RefreshCw,
} from 'lucide-react';
import Link from 'next/link';
import * as React from 'react';
import { TeacherShell } from '@/components/layout/TeacherShell';
import { Button } from '@/components/ui/Button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/Card';
import { EmptyState, ErrorState, LoadingState } from '@/components/ui/StateNotice';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { ApiClientError } from '@/services/apiClient';
import { fetchTeacherDashboard } from '@/services/teacher.service';
import { TeacherDashboardData } from '@/types/api';

export default function TeacherDashboardPage() {
  const [data, setData] = React.useState<TeacherDashboardData | null>(null);
  const [loading, setLoading] = React.useState(true);
  const [error, setError] = React.useState<string | null>(null);

  const loadDashboard = React.useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetchTeacherDashboard();
      setData(res);
    } catch (err) {
      setError(
        err instanceof ApiClientError ? err.message : 'Unable to load teacher dashboard.'
      );
    } finally {
      setLoading(false);
    }
  }, []);

  React.useEffect(() => {
    void loadDashboard();
  }, [loadDashboard]);

  return (
    <TeacherShell
      title="Teacher Dashboard"
      subtitle="Monitor your assigned classes, students, lab assignments, and pending submissions."
      actions={
        <Button size="sm" variant="outline" loading={loading} onClick={() => void loadDashboard()}>
          <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
          Refresh
        </Button>
      }
    >
      {loading && !data ? (
        <LoadingState label="Loading teacher dashboard..." />
      ) : error ? (
        <ErrorState message={error} onRetry={() => void loadDashboard()} />
      ) : !data ? (
        <EmptyState
          title="No dashboard data"
          description="Teacher telemetry could not be retrieved."
        />
      ) : (
        <div className="space-y-6">
          <section
            aria-label="Teacher summary metrics"
            className="grid gap-4 sm:grid-cols-2 xl:grid-cols-5"
          >
            <Card>
              <CardHeader className="mb-1">
                <CardTitle className="text-xs font-medium text-slate-500">
                  Total Classes
                </CardTitle>
                <BookOpen className="h-4 w-4 text-indigo-600" aria-hidden="true" />
              </CardHeader>
              <CardContent>
                <p className="text-2xl font-bold text-slate-900">{data.totals.classes}</p>
                <p className="mt-1 text-xs text-slate-500">Active assigned classes</p>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="mb-1">
                <CardTitle className="text-xs font-medium text-slate-500">
                  Total Students
                </CardTitle>
                <GraduationCap className="h-4 w-4 text-emerald-600" aria-hidden="true" />
              </CardHeader>
              <CardContent>
                <p className="text-2xl font-bold text-slate-900">{data.totals.students}</p>
                <p className="mt-1 text-xs text-slate-500">Enrolled across your classes</p>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="mb-1">
                <CardTitle className="text-xs font-medium text-slate-500">
                  Assigned Experiments
                </CardTitle>
                <ClipboardList className="h-4 w-4 text-sky-600" aria-hidden="true" />
              </CardHeader>
              <CardContent>
                <p className="text-2xl font-bold text-slate-900">
                  {data.totals.assignedExperiments}
                </p>
                <p className="mt-1 text-xs text-slate-500">Across all your classes</p>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="mb-1">
                <CardTitle className="text-xs font-medium text-slate-500">
                  Pending Submissions
                </CardTitle>
                <ClipboardCheck className="h-4 w-4 text-amber-600" aria-hidden="true" />
              </CardHeader>
              <CardContent>
                <p className="text-2xl font-bold text-slate-900">
                  {data.totals.pendingSubmissions}
                </p>
                <p className="mt-1 text-xs text-slate-500">Awaiting teacher review</p>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="mb-1">
                <CardTitle className="text-xs font-medium text-slate-500">
                  Recently Completed
                </CardTitle>
                <CheckCircle2 className="h-4 w-4 text-teal-600" aria-hidden="true" />
              </CardHeader>
              <CardContent>
                <p className="text-2xl font-bold text-slate-900">
                  {data.totals.recentlyCompleted}
                </p>
                <p className="mt-1 text-xs text-slate-500">Latest student lab completions</p>
              </CardContent>
            </Card>
          </section>

          <div className="grid gap-6 lg:grid-cols-2">
            <Card>
              <CardHeader>
                <div>
                  <CardTitle>Recently Completed Experiments</CardTitle>
                  <p className="text-xs text-slate-500">
                    Latest student submissions across your authorized classes
                  </p>
                </div>
                <Link
                  href="/teacher/submissions"
                  className="text-xs font-medium text-indigo-700 hover:underline"
                >
                  Review Queue &rarr;
                </Link>
              </CardHeader>
              <CardContent>
                {data.recentCompleted.length === 0 ? (
                  <p className="rounded-lg bg-slate-50 p-4 text-xs text-slate-500">
                    No completed student experiments yet.
                  </p>
                ) : (
                  <ul className="divide-y divide-slate-100">
                    {data.recentCompleted.map((sub) => (
                      <li
                        key={sub._id}
                        className="flex items-center justify-between gap-3 py-2.5 text-xs"
                      >
                        <div className="min-w-0">
                          <p className="truncate font-medium text-slate-900">
                            {sub.studentId
                              ? `${sub.studentId.firstName} ${sub.studentId.lastName}`
                              : 'Student'}{' '}
                            &mdash; {sub.experimentId?.title ?? 'Experiment'}
                          </p>
                          <p className="text-slate-500">
                            {sub.classId?.name ?? 'Class'} &middot;{' '}
                            {new Date(sub.updatedAt).toLocaleDateString()}
                          </p>
                        </div>
                        <StatusBadge
                          tone={
                            sub.status === 'reviewed' || sub.status === 'graded'
                              ? 'healthy'
                              : 'warning'
                          }
                          label={sub.status}
                        />
                      </li>
                    ))}
                  </ul>
                )}
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <div>
                  <CardTitle>Active Lab Assignments</CardTitle>
                  <p className="text-xs text-slate-500">Upcoming due dates for your classes</p>
                </div>
                <Link
                  href="/teacher/assignments"
                  className="text-xs font-medium text-indigo-700 hover:underline"
                >
                  Manage Assignments &rarr;
                </Link>
              </CardHeader>
              <CardContent>
                {data.activeAssignments.length === 0 ? (
                  <p className="rounded-lg bg-slate-50 p-4 text-xs text-slate-500">
                    No active assignments yet. Assign a lab from the Experiment Catalogue.
                  </p>
                ) : (
                  <ul className="divide-y divide-slate-100">
                    {data.activeAssignments.map((a) => (
                      <li
                        key={a._id}
                        className="flex items-center justify-between gap-3 py-2.5 text-xs"
                      >
                        <div className="min-w-0">
                          <p className="truncate font-medium text-slate-900">{a.title}</p>
                          <p className="text-slate-500">
                            {a.classId?.name ?? 'Class'} &middot;{' '}
                            {a.experimentId?.title ?? 'Experiment'}
                          </p>
                        </div>
                        <span className="shrink-0 text-slate-600">
                          {a.dueDate ? `Due ${new Date(a.dueDate).toLocaleDateString()}` : 'No due date'}
                        </span>
                      </li>
                    ))}
                  </ul>
                )}
              </CardContent>
            </Card>
          </div>
        </div>
      )}
    </TeacherShell>
  );
}
