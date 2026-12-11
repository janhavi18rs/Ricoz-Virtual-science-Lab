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
            <Card className="bg-gradient-to-br from-[#F0EFFA]/65 via-white to-white">
              <CardHeader className="mb-1">
                <CardTitle className="text-xs font-semibold text-[#4E6073]">
                  Total Classes
                </CardTitle>
                <span className="flex h-8 w-8 items-center justify-center rounded-xl border border-[#DBD8F2] bg-[#F0EFFA] text-[#555288]">
                  <BookOpen className="h-4 w-4" aria-hidden="true" />
                </span>
              </CardHeader>
              <CardContent>
                <p className="text-2xl font-bold text-[#1B2838]">{data.totals.classes}</p>
                <p className="mt-1 text-xs text-[#6E7F91]">Active assigned classes</p>
              </CardContent>
            </Card>

            <Card className="bg-gradient-to-br from-[#EAF5F0]/65 via-white to-white">
              <CardHeader className="mb-1">
                <CardTitle className="text-xs font-semibold text-[#4E6073]">
                  Total Students
                </CardTitle>
                <span className="flex h-8 w-8 items-center justify-center rounded-xl border border-[#CAE2D5] bg-[#EAF5F0] text-[#2E8B68]">
                  <GraduationCap className="h-4 w-4" aria-hidden="true" />
                </span>
              </CardHeader>
              <CardContent>
                <p className="text-2xl font-bold text-[#1B2838]">{data.totals.students}</p>
                <p className="mt-1 text-xs text-[#6E7F91]">Enrolled across your classes</p>
              </CardContent>
            </Card>

            <Card className="bg-gradient-to-br from-[#EDF4FA]/65 via-white to-white">
              <CardHeader className="mb-1">
                <CardTitle className="text-xs font-semibold text-[#4E6073]">
                  Assigned Experiments
                </CardTitle>
                <span className="flex h-8 w-8 items-center justify-center rounded-xl border border-[#CFE0F0] bg-[#EDF4FA] text-[#3D759B]">
                  <ClipboardList className="h-4 w-4" aria-hidden="true" />
                </span>
              </CardHeader>
              <CardContent>
                <p className="text-2xl font-bold text-[#1B2838]">
                  {data.totals.assignedExperiments}
                </p>
                <p className="mt-1 text-xs text-[#6E7F91]">Across all your classes</p>
              </CardContent>
            </Card>

            <Card className="bg-gradient-to-br from-[#FDF2EA]/65 via-white to-white">
              <CardHeader className="mb-1">
                <CardTitle className="text-xs font-semibold text-[#4E6073]">
                  Pending Submissions
                </CardTitle>
                <span className="flex h-8 w-8 items-center justify-center rounded-xl border border-[#F3D9C3] bg-[#FDF2EA] text-[#C4733B]">
                  <ClipboardCheck className="h-4 w-4" aria-hidden="true" />
                </span>
              </CardHeader>
              <CardContent>
                <p className="text-2xl font-bold text-[#1B2838]">
                  {data.totals.pendingSubmissions}
                </p>
                <p className="mt-1 text-xs text-[#6E7F91]">Awaiting teacher review</p>
              </CardContent>
            </Card>

            <Card className="bg-gradient-to-br from-[#EAF5F0]/65 via-white to-white">
              <CardHeader className="mb-1">
                <CardTitle className="text-xs font-semibold text-[#4E6073]">
                  Recently Completed
                </CardTitle>
                <span className="flex h-8 w-8 items-center justify-center rounded-xl border border-[#CAE2D5] bg-[#EAF5F0] text-[#2E8B68]">
                  <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                </span>
              </CardHeader>
              <CardContent>
                <p className="text-2xl font-bold text-[#1B2838]">
                  {data.totals.recentlyCompleted}
                </p>
                <p className="mt-1 text-xs text-[#6E7F91]">Latest student lab completions</p>
              </CardContent>
            </Card>
          </section>

          <div className="grid gap-6 lg:grid-cols-2">
            <Card>
              <CardHeader>
                <div>
                  <CardTitle>Recently Completed Experiments</CardTitle>
                  <p className="text-xs text-[#6E7F91]">
                    Latest student submissions across your authorized classes
                  </p>
                </div>
                <Link
                  href="/teacher/submissions"
                  className="text-xs font-semibold text-[#464373] hover:underline"
                >
                  Review Queue &rarr;
                </Link>
              </CardHeader>
              <CardContent>
                {data.recentCompleted.length === 0 ? (
                  <p className="rounded-xl border border-[#E1EAE4] bg-[#F8FBF9] p-4 text-xs text-[#6E7F91]">
                    No completed student experiments yet.
                  </p>
                ) : (
                  <ul className="divide-y divide-[#EDF3EF]">
                    {data.recentCompleted.map((sub) => (
                      <li
                        key={sub._id}
                        className="flex items-center justify-between gap-3 py-2.5 text-xs"
                      >
                        <div className="min-w-0">
                          <p className="truncate font-semibold text-[#1B2838]">
                            {sub.studentId
                              ? `${sub.studentId.firstName} ${sub.studentId.lastName}`
                              : 'Student'}{' '}
                            &mdash; {sub.experimentId?.title ?? 'Experiment'}
                          </p>
                          <p className="text-[#6E7F91]">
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
                  <p className="text-xs text-[#6E7F91]">Upcoming due dates for your classes</p>
                </div>
                <Link
                  href="/teacher/assignments"
                  className="text-xs font-semibold text-[#464373] hover:underline"
                >
                  Manage Assignments &rarr;
                </Link>
              </CardHeader>
              <CardContent>
                {data.activeAssignments.length === 0 ? (
                  <p className="rounded-xl border border-[#E1EAE4] bg-[#F8FBF9] p-4 text-xs text-[#6E7F91]">
                    No active assignments yet. Assign a lab from the Experiment Catalogue.
                  </p>
                ) : (
                  <ul className="divide-y divide-[#EDF3EF]">
                    {data.activeAssignments.map((a) => (
                      <li
                        key={a._id}
                        className="flex items-center justify-between gap-3 py-2.5 text-xs"
                      >
                        <div className="min-w-0">
                          <p className="truncate font-semibold text-[#1B2838]">{a.title}</p>
                          <p className="text-[#6E7F91]">
                            {a.classId?.name ?? 'Class'} &middot;{' '}
                            {a.experimentId?.title ?? 'Experiment'}
                          </p>
                        </div>
                        <span className="shrink-0 text-[#4E6073]">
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
