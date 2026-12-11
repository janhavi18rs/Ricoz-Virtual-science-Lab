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
            <Card>
              <CardHeader className="mb-1">
                <CardTitle className="text-xs font-medium text-slate-500">
                  Registered Schools
                </CardTitle>
                <Building2 className="h-4 w-4 text-sky-600" aria-hidden="true" />
              </CardHeader>
              <CardContent>
                <p className="text-2xl font-bold text-slate-900">{data.totals.schools}</p>
                <p className="mt-1 text-xs text-slate-500">
                  {data.totals.activeSchools} active &middot; {data.totals.pendingSchools} pending
                </p>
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
                <p className="mt-1 text-xs text-slate-500">Across all tenant schools</p>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="mb-1">
                <CardTitle className="text-xs font-medium text-slate-500">
                  Total Teachers
                </CardTitle>
                <Users className="h-4 w-4 text-indigo-600" aria-hidden="true" />
              </CardHeader>
              <CardContent>
                <p className="text-2xl font-bold text-slate-900">{data.totals.teachers}</p>
                <p className="mt-1 text-xs text-slate-500">
                  +{data.totals.schoolAdmins} school admins
                </p>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="mb-1">
                <CardTitle className="text-xs font-medium text-slate-500">
                  Total Experiments
                </CardTitle>
                <FlaskConical className="h-4 w-4 text-amber-600" aria-hidden="true" />
              </CardHeader>
              <CardContent>
                <p className="text-2xl font-bold text-slate-900">{data.totals.experiments}</p>
                <p className="mt-1 text-xs text-slate-500">
                  {data.totals.publishedExperiments} published &middot; {data.totals.draftExperiments}{' '}
                  drafts
                </p>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="mb-1">
                <CardTitle className="text-xs font-medium text-slate-500">
                  Platform Activity
                </CardTitle>
                <Activity className="h-4 w-4 text-rose-600" aria-hidden="true" />
              </CardHeader>
              <CardContent>
                <p className="text-2xl font-bold text-slate-900">
                  {data.totals.totalSubmissions} runs
                </p>
                <p className="mt-1 text-xs text-slate-500">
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
                  <p className="text-xs text-slate-500">
                    Experiment runs and completions grouped by laboratory subject
                  </p>
                </div>
                <Link
                  href="/platform-admin/analytics"
                  className="text-xs font-medium text-sky-700 hover:underline"
                >
                  Full Analytics &rarr;
                </Link>
              </CardHeader>
              <CardContent>
                {data.subjectBreakdown.length === 0 ? (
                  <p className="rounded-lg bg-slate-50 p-4 text-xs text-slate-500">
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
                            <span className="font-medium capitalize text-slate-800">
                              {item.subject}
                            </span>
                            <span className="text-slate-500">
                              {item.completedRuns}/{item.totalRuns} completed ({pct}%)
                            </span>
                          </div>
                          <div className="h-2.5 w-full overflow-hidden rounded-full bg-slate-100">
                            <div
                              className="h-full rounded-full bg-sky-600 transition-all"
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
                  <p className="text-xs text-slate-500">Latest institutions onboarded</p>
                </div>
                <Link
                  href="/platform-admin/schools"
                  className="text-xs font-medium text-sky-700 hover:underline"
                >
                  Manage Schools &rarr;
                </Link>
              </CardHeader>
              <CardContent>
                {data.recentRegistrations.schools.length === 0 ? (
                  <p className="rounded-lg bg-slate-50 p-4 text-xs text-slate-500">
                    No schools registered yet.
                  </p>
                ) : (
                  <ul className="divide-y divide-slate-100">
                    {data.recentRegistrations.schools.map((school) => (
                      <li
                        key={school._id}
                        className="flex items-center justify-between gap-3 py-2.5 text-xs"
                      >
                        <div className="min-w-0">
                          <p className="truncate font-medium text-slate-900">{school.name}</p>
                          <p className="text-slate-500">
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
                  <p className="text-xs text-slate-500">Newest accounts across all schools</p>
                </div>
                <Link
                  href="/platform-admin/users"
                  className="text-xs font-medium text-sky-700 hover:underline"
                >
                  View All Users &rarr;
                </Link>
              </CardHeader>
              <CardContent>
                {data.recentRegistrations.users.length === 0 ? (
                  <p className="rounded-lg bg-slate-50 p-4 text-xs text-slate-500">
                    No users registered yet.
                  </p>
                ) : (
                  <ul className="divide-y divide-slate-100">
                    {data.recentRegistrations.users.map((u) => (
                      <li
                        key={u._id}
                        className="flex items-center justify-between gap-3 py-2.5 text-xs"
                      >
                        <div className="min-w-0">
                          <p className="truncate font-medium text-slate-900">
                            {u.firstName} {u.lastName}{' '}
                            <span className="font-normal text-slate-500">({u.email})</span>
                          </p>
                          <p className="text-slate-500">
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
                  <p className="text-xs text-slate-500">Latest platform audit log events</p>
                </div>
                <Link
                  href="/platform-admin/settings"
                  className="text-xs font-medium text-sky-700 hover:underline"
                >
                  Audit Logs &rarr;
                </Link>
              </CardHeader>
              <CardContent>
                {data.recentActivities.length === 0 ? (
                  <p className="rounded-lg bg-slate-50 p-4 text-xs text-slate-500">
                    No administrative actions recorded yet.
                  </p>
                ) : (
                  <ul className="divide-y divide-slate-100">
                    {data.recentActivities.map((log) => (
                      <li key={log._id} className="py-2.5 text-xs">
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-semibold text-slate-800">{log.summary}</span>
                          <span className="shrink-0 text-[11px] text-slate-400">
                            {new Date(log.createdAt).toLocaleString()}
                          </span>
                        </div>
                        <p className="mt-0.5 text-slate-500">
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
