'use client';

import {
  Activity,
  BookOpen,
  FlaskConical,
  GraduationCap,
  RefreshCw,
  Users,
} from 'lucide-react';
import Link from 'next/link';
import * as React from 'react';
import { SchoolAdminShell } from '@/components/layout/SchoolAdminShell';
import { Button } from '@/components/ui/Button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/Card';
import { EmptyState, ErrorState, LoadingState } from '@/components/ui/StateNotice';
import { ApiClientError } from '@/services/apiClient';
import { fetchSchoolDashboard } from '@/services/schoolAdmin.service';
import { SchoolAdminDashboardData } from '@/types/api';

export default function SchoolAdminDashboardPage() {
  const [data, setData] = React.useState<SchoolAdminDashboardData | null>(null);
  const [loading, setLoading] = React.useState(true);
  const [error, setError] = React.useState<string | null>(null);

  const loadDashboard = React.useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetchSchoolDashboard();
      setData(res);
    } catch (err) {
      setError(
        err instanceof ApiClientError ? err.message : 'Unable to load school dashboard.'
      );
    } finally {
      setLoading(false);
    }
  }, []);

  React.useEffect(() => {
    void loadDashboard();
  }, [loadDashboard]);

  return (
    <SchoolAdminShell
      title={data?.school.name ? `${data.school.name} Dashboard` : 'School Dashboard'}
      subtitle="Overview of your school's students, teachers, classes, assigned experiments, and lab activity."
      actions={
        <Button size="sm" variant="outline" loading={loading} onClick={() => void loadDashboard()}>
          <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
          Refresh
        </Button>
      }
    >
      {loading && !data ? (
        <LoadingState label="Loading school dashboard..." />
      ) : error ? (
        <ErrorState message={error} onRetry={() => void loadDashboard()} />
      ) : !data ? (
        <EmptyState title="No school data" description="Dashboard data could not be retrieved." />
      ) : (
        <div className="space-y-6">
          <section
            aria-label="School key metrics"
            className="grid gap-4 sm:grid-cols-2 xl:grid-cols-5"
          >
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
                <p className="mt-1 text-xs text-[#6E7F91]">
                  {data.totals.activeStudents} active &middot; cap {data.school.maxStudents}
                </p>
              </CardContent>
            </Card>

            <Card className="bg-gradient-to-br from-[#F0EFFA]/65 via-white to-white">
              <CardHeader className="mb-1">
                <CardTitle className="text-xs font-semibold text-[#4E6073]">
                  Total Teachers
                </CardTitle>
                <span className="flex h-8 w-8 items-center justify-center rounded-xl border border-[#DBD8F2] bg-[#F0EFFA] text-[#555288]">
                  <Users className="h-4 w-4" aria-hidden="true" />
                </span>
              </CardHeader>
              <CardContent>
                <p className="text-2xl font-bold text-[#1B2838]">{data.totals.teachers}</p>
                <p className="mt-1 text-xs text-[#6E7F91]">
                  {data.totals.activeTeachers} active &middot; cap {data.school.maxTeachers}
                </p>
              </CardContent>
            </Card>

            <Card className="bg-gradient-to-br from-[#EDF4FA]/65 via-white to-white">
              <CardHeader className="mb-1">
                <CardTitle className="text-xs font-semibold text-[#4E6073]">
                  Total Classes
                </CardTitle>
                <span className="flex h-8 w-8 items-center justify-center rounded-xl border border-[#CFE0F0] bg-[#EDF4FA] text-[#3D759B]">
                  <BookOpen className="h-4 w-4" aria-hidden="true" />
                </span>
              </CardHeader>
              <CardContent>
                <p className="text-2xl font-bold text-[#1B2838]">{data.totals.classes}</p>
                <p className="mt-1 text-xs text-[#6E7F91]">
                  {data.totals.activeClasses} active classes
                </p>
              </CardContent>
            </Card>

            <Card className="bg-gradient-to-br from-[#FDF2EA]/65 via-white to-white">
              <CardHeader className="mb-1">
                <CardTitle className="text-xs font-semibold text-[#4E6073]">
                  Assigned Experiments
                </CardTitle>
                <span className="flex h-8 w-8 items-center justify-center rounded-xl border border-[#F3D9C3] bg-[#FDF2EA] text-[#C4733B]">
                  <FlaskConical className="h-4 w-4" aria-hidden="true" />
                </span>
              </CardHeader>
              <CardContent>
                <p className="text-2xl font-bold text-[#1B2838]">
                  {data.totals.assignedExperiments}
                </p>
                <p className="mt-1 text-xs text-[#6E7F91]">Active &amp; closed assignments</p>
              </CardContent>
            </Card>

            <Card className="bg-gradient-to-br from-[#EAF5F0]/65 via-white to-white">
              <CardHeader className="mb-1">
                <CardTitle className="text-xs font-semibold text-[#4E6073]">
                  School Activity
                </CardTitle>
                <span className="flex h-8 w-8 items-center justify-center rounded-xl border border-[#CAE2D5] bg-[#EAF5F0] text-[#2E8B68]">
                  <Activity className="h-4 w-4" aria-hidden="true" />
                </span>
              </CardHeader>
              <CardContent>
                <p className="text-2xl font-bold text-[#1B2838]">
                  {data.totals.totalSubmissions} runs
                </p>
                <p className="mt-1 text-xs text-[#6E7F91]">
                  {data.totals.completionRate}% completion ({data.totals.completedSubmissions}{' '}
                  completed)
                </p>
              </CardContent>
            </Card>
          </section>

          <div className="grid gap-6 lg:grid-cols-2">
            <Card>
              <CardHeader>
                <div>
                  <CardTitle>Subject Lab Activity</CardTitle>
                  <p className="text-xs text-[#6E7F91]">
                    Experiment runs across Physics, Chemistry, and Biology in your school
                  </p>
                </div>
                <Link
                  href="/school-admin/reports"
                  className="text-xs font-semibold text-[#247154] hover:underline"
                >
                  Full Reports &rarr;
                </Link>
              </CardHeader>
              <CardContent>
                {data.subjectActivity.length === 0 ? (
                  <p className="rounded-xl border border-[#E1EAE4] bg-[#F8FBF9] p-4 text-xs text-[#6E7F91]">
                    No student experiment submissions recorded yet in your school.
                  </p>
                ) : (
                  <div className="space-y-3">
                    {data.subjectActivity.map((item) => {
                      const pct =
                        item.totalRuns > 0
                          ? Math.round((item.completedRuns / item.totalRuns) * 100)
                          : 0;
                      return (
                        <div key={item.subject} className="space-y-1 text-xs">
                          <div className="flex justify-between">
                            <span className="font-semibold capitalize text-[#1B2838]">
                              {item.subject}
                            </span>
                            <span className="text-[#6E7F91]">
                              {item.completedRuns}/{item.totalRuns} completed ({pct}%)
                            </span>
                          </div>
                          <div className="h-2.5 w-full overflow-hidden rounded-full bg-[#EDF3EF]">
                            <div
                              className="h-full rounded-full bg-[#2E8B68]"
                              style={{ width: `${pct}%` }}
                            />
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <div>
                  <CardTitle>Active Classes Summary</CardTitle>
                  <p className="text-xs text-[#6E7F91]">Latest classes in your institution</p>
                </div>
                <Link
                  href="/school-admin/classes"
                  className="text-xs font-semibold text-[#247154] hover:underline"
                >
                  Manage Classes &rarr;
                </Link>
              </CardHeader>
              <CardContent>
                {data.classSummary.length === 0 ? (
                  <p className="rounded-xl border border-[#E1EAE4] bg-[#F8FBF9] p-4 text-xs text-[#6E7F91]">
                    No classes created yet.
                  </p>
                ) : (
                  <ul className="divide-y divide-[#EDF3EF]">
                    {data.classSummary.map((cls) => (
                      <li
                        key={cls.id}
                        className="flex items-center justify-between gap-3 py-2.5 text-xs"
                      >
                        <div className="min-w-0">
                          <p className="truncate font-medium text-[#1B2838]">{cls.name}</p>
                          <p className="capitalize text-[#6E7F91]">
                            {cls.subject.replace('_', ' ')} &middot; {cls.gradeLevel}
                          </p>
                        </div>
                        <span className="shrink-0 text-[#4E6073]">
                          {cls.teachersCount} teachers &middot; {cls.studentsCount} students
                        </span>
                      </li>
                    ))}
                  </ul>
                )}
              </CardContent>
            </Card>
          </div>

          <div className="grid gap-6 lg:grid-cols-2">
            <Card>
              <CardHeader>
                <div>
                  <CardTitle>Recent Assigned Experiments</CardTitle>
                  <p className="text-xs text-[#6E7F91]">Latest lab assignments across classes</p>
                </div>
              </CardHeader>
              <CardContent>
                {data.recentAssignments.length === 0 ? (
                  <p className="rounded-lg bg-[#F8FBF9] p-4 text-xs text-[#6E7F91]">
                    No experiments assigned to classes yet.
                  </p>
                ) : (
                  <ul className="divide-y divide-[#EDF3EF]">
                    {data.recentAssignments.map((a) => (
                      <li key={a._id} className="py-2.5 text-xs">
                        <p className="font-medium text-[#1B2838]">{a.title}</p>
                        <p className="mt-0.5 text-[#6E7F91]">
                          {a.classId?.name ?? 'Class'} &middot;{' '}
                          {a.experimentId?.title ?? 'Experiment'}
                          {a.teacherId
                            ? ` • Assigned by ${a.teacherId.firstName} ${a.teacherId.lastName}`
                            : ''}
                        </p>
                      </li>
                    ))}
                  </ul>
                )}
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <div>
                  <CardTitle>Recent School Activity Log</CardTitle>
                  <p className="text-xs text-[#6E7F91]">Actions scoped to your school</p>
                </div>
              </CardHeader>
              <CardContent>
                {data.recentActivity.length === 0 ? (
                  <p className="rounded-lg bg-[#F8FBF9] p-4 text-xs text-[#6E7F91]">
                    No school audit events recorded yet.
                  </p>
                ) : (
                  <ul className="divide-y divide-[#EDF3EF]">
                    {data.recentActivity.map((log) => (
                      <li key={log._id} className="py-2.5 text-xs">
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-medium text-[#27384B]">{log.summary}</span>
                          <span className="shrink-0 text-[11px] text-[#7D8E9E]">
                            {new Date(log.createdAt).toLocaleDateString()}
                          </span>
                        </div>
                        <p className="mt-0.5 text-[#6E7F91]">
                          {log.action} &middot; {log.actorEmail}
                        </p>
                      </li>
                    ))}
                  </ul>
                )}
              </CardContent>
            </Card>
          </div>
        </div>
      )}
    </SchoolAdminShell>
  );
}
