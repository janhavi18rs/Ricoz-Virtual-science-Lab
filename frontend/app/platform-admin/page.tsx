'use client';

import {
  Activity,
  Building2,
  FlaskConical,
  GraduationCap,
  RefreshCw,
  Users,
} from 'lucide-react';
import Link from 'next/link';
import * as React from 'react';
import { PlatformAdminShell } from '@/components/layout/PlatformAdminShell';
import { Button } from '@/components/ui/Button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/Card';
import { EmptyState, ErrorState, LoadingState } from '@/components/ui/StateNotice';
import { StatusBadge, StatusTone } from '@/components/ui/StatusBadge';
import { ApiClientError } from '@/services/apiClient';
import { fetchPlatformOverview } from '@/services/platformAdmin.service';
import { PlatformOverviewData } from '@/types/api';
import { ROLE_LABELS } from '@/utils/roleRoutes';

function schoolStatusTone(status: string): StatusTone {
  if (status === 'active') return 'healthy';
  if (status === 'pending' || status === 'trial') return 'warning';
  return 'error';
}

export default function PlatformAdminOverviewPage() {
  const [data, setData] = React.useState<PlatformOverviewData | null>(null);
  const [loading, setLoading] = React.useState(true);
  const [error, setError] = React.useState<string | null>(null);

  const loadOverview = React.useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const overview = await fetchPlatformOverview();
      setData(overview);
    } catch (err) {
      setError(
        err instanceof ApiClientError ? err.message : 'Unable to load platform overview.'
      );
    } finally {
      setLoading(false);
    }
  }, []);

  React.useEffect(() => {
    void loadOverview();
  }, [loadOverview]);

  return (
    <PlatformAdminShell
      title="Platform Overview"
      subtitle="System-wide telemetry across registered schools, users, virtual experiments, and audit activity."
      actions={
        <Button size="sm" variant="outline" loading={loading} onClick={() => void loadOverview()}>
          <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
          Refresh
        </Button>
      }
    >
      {loading && !data ? (
        <LoadingState label="Loading platform overview..." />
      ) : error ? (
        <ErrorState message={error} onRetry={() => void loadOverview()} />
      ) : !data ? (
        <EmptyState
          title="No overview data available"
          description="Platform telemetry could not be retrieved."
        />
      ) : (
        <div className="space-y-6">
          {/* Primary KPI Cards */}
          <section
            aria-label="Platform key metrics"
            className="grid gap-4 sm:grid-cols-2 xl:grid-cols-5"
          >
            <Card className="bg-gradient-to-br from-[#EDF4FA]/65 via-white to-white">
              <CardHeader className="mb-1">
                <CardTitle className="text-xs font-semibold text-[#4E6073]">
                  Registered Schools
                </CardTitle>
                <span className="flex h-8 w-8 items-center justify-center rounded-xl border border-[#CFE0F0] bg-[#EDF4FA] text-[#3D759B]">
                  <Building2 className="h-4 w-4" aria-hidden="true" />
                </span>
              </CardHeader>
              <CardContent>
                <p className="text-2xl font-bold text-[#1B2838]">{data.totals.schools}</p>
                <p className="mt-1 text-xs text-[#6E7F91]">
                  {data.totals.activeSchools} active &middot; {data.totals.pendingSchools} pending
                </p>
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
                <p className="mt-1 text-xs text-[#6E7F91]">Across all tenant schools</p>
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
                  +{data.totals.schoolAdmins} school admins
                </p>
              </CardContent>
            </Card>

            <Card className="bg-gradient-to-br from-[#FDF2EA]/65 via-white to-white">
              <CardHeader className="mb-1">
                <CardTitle className="text-xs font-semibold text-[#4E6073]">
                  Total Experiments
                </CardTitle>
                <span className="flex h-8 w-8 items-center justify-center rounded-xl border border-[#F3D9C3] bg-[#FDF2EA] text-[#C4733B]">
                  <FlaskConical className="h-4 w-4" aria-hidden="true" />
                </span>
              </CardHeader>
              <CardContent>
                <p className="text-2xl font-bold text-[#1B2838]">{data.totals.experiments}</p>
                <p className="mt-1 text-xs text-[#6E7F91]">
                  {data.totals.publishedExperiments} published &middot; {data.totals.draftExperiments}{' '}
                  drafts
                </p>
              </CardContent>
            </Card>

            <Card className="bg-gradient-to-br from-[#EAF5F0]/65 via-white to-white">
              <CardHeader className="mb-1">
                <CardTitle className="text-xs font-semibold text-[#4E6073]">
                  Platform Activity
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
                  {data.totals.completionRate}% completion rate ({data.totals.completedSubmissions}{' '}
                  completed)
                </p>
              </CardContent>
            </Card>
          </section>

          {/* Subject Activity & Recent Schools */}
          <div className="grid gap-6 lg:grid-cols-2">
            <Card>
              <CardHeader>
                <div>
                  <CardTitle>Overall Platform Activity by Discipline</CardTitle>
                  <p className="text-xs text-[#6E7F91]">
                    Experiment runs and completions grouped by laboratory subject
                  </p>
                </div>
                <Link
                  href="/platform-admin/analytics"
                  className="text-xs font-semibold text-[#247154] hover:underline"
                >
                  Full Analytics &rarr;
                </Link>
              </CardHeader>
              <CardContent>
                {data.subjectBreakdown.length === 0 ? (
                  <p className="rounded-xl border border-[#E1EAE4] bg-[#F8FBF9] p-4 text-xs text-[#6E7F91]">
                    No student experiment submissions recorded yet.
                  </p>
                ) : (
                  <div className="space-y-3">
                    {data.subjectBreakdown.map((item) => {
                      const pct =
                        item.totalRuns > 0
                          ? Math.round((item.completedRuns / item.totalRuns) * 100)
                          : 0;
                      return (
                        <div key={item.subject} className="space-y-1">
                          <div className="flex items-center justify-between text-xs">
                            <span className="font-semibold capitalize text-[#1B2838]">
                              {item.subject}
                            </span>
                            <span className="text-[#6E7F91]">
                              {item.completedRuns}/{item.totalRuns} completed ({pct}%)
                            </span>
                          </div>
                          <div className="h-2.5 w-full overflow-hidden rounded-full bg-[#EDF3EF]">
                            <div
                              className="h-full rounded-full bg-[#2E8B68] transition-all"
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
                  <CardTitle>Recent School Registrations</CardTitle>
                  <p className="text-xs text-[#6E7F91]">Latest institutions onboarded</p>
                </div>
                <Link
                  href="/platform-admin/schools"
                  className="text-xs font-semibold text-[#247154] hover:underline"
                >
                  Manage Schools &rarr;
                </Link>
              </CardHeader>
              <CardContent>
                {data.recentRegistrations.schools.length === 0 ? (
                  <p className="rounded-xl border border-[#E1EAE4] bg-[#F8FBF9] p-4 text-xs text-[#6E7F91]">
                    No schools registered yet.
                  </p>
                ) : (
                  <ul className="divide-y divide-[#EDF3EF]">
                    {data.recentRegistrations.schools.map((school) => (
                      <li
                        key={school._id}
                        className="flex items-center justify-between gap-3 py-2.5 text-xs"
                      >
                        <div className="min-w-0">
                          <p className="truncate font-medium text-[#1B2838]">{school.name}</p>
                          <p className="text-[#6E7F91]">
                            {school.code} &middot; {school.subscriptionTier}
                          </p>
                        </div>
                        <StatusBadge
                          tone={schoolStatusTone(school.status)}
                          label={school.status}
                        />
                      </li>
                    ))}
                  </ul>
                )}
              </CardContent>
            </Card>
          </div>

          {/* Recent User Registrations & Audit Activities */}
          <div className="grid gap-6 lg:grid-cols-2">
            <Card>
              <CardHeader>
                <div>
                  <CardTitle>Recent User Registrations</CardTitle>
                  <p className="text-xs text-[#6E7F91]">Newest accounts across all schools</p>
                </div>
                <Link
                  href="/platform-admin/users"
                  className="text-xs font-medium text-[#247154] hover:underline"
                >
                  View All Users &rarr;
                </Link>
              </CardHeader>
              <CardContent>
                {data.recentRegistrations.users.length === 0 ? (
                  <p className="rounded-lg bg-[#F8FBF9] p-4 text-xs text-[#6E7F91]">
                    No users registered yet.
                  </p>
                ) : (
                  <ul className="divide-y divide-[#EDF3EF]">
                    {data.recentRegistrations.users.map((u) => (
                      <li
                        key={u._id}
                        className="flex items-center justify-between gap-3 py-2.5 text-xs"
                      >
                        <div className="min-w-0">
                          <p className="truncate font-medium text-[#1B2838]">
                            {u.firstName} {u.lastName}{' '}
                            <span className="font-normal text-[#6E7F91]">({u.email})</span>
                          </p>
                          <p className="text-[#6E7F91]">
                            {ROLE_LABELS[u.role]}
                            {u.schoolId?.name ? ` • ${u.schoolId.name}` : ' • Global'}
                          </p>
                        </div>
                        <StatusBadge
                          tone={u.status === 'active' ? 'healthy' : u.status === 'invited' ? 'warning' : 'error'}
                          label={u.status}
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
                  <CardTitle>Recent Administrative Activities</CardTitle>
                  <p className="text-xs text-[#6E7F91]">Latest platform audit log events</p>
                </div>
                <Link
                  href="/platform-admin/settings"
                  className="text-xs font-medium text-[#247154] hover:underline"
                >
                  Audit Logs &rarr;
                </Link>
              </CardHeader>
              <CardContent>
                {data.recentActivities.length === 0 ? (
                  <p className="rounded-lg bg-[#F8FBF9] p-4 text-xs text-[#6E7F91]">
                    No administrative actions recorded yet.
                  </p>
                ) : (
                  <ul className="divide-y divide-[#EDF3EF]">
                    {data.recentActivities.map((log) => (
                      <li key={log._id} className="py-2.5 text-xs">
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-semibold text-[#27384B]">{log.summary}</span>
                          <span className="shrink-0 text-[11px] text-[#7D8E9E]">
                            {new Date(log.createdAt).toLocaleString()}
                          </span>
                        </div>
                        <p className="mt-0.5 text-[#6E7F91]">
                          {log.action} &middot; by {log.actorEmail}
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
    </PlatformAdminShell>
  );
}
