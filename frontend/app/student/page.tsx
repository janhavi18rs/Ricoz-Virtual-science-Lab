'use client';

import {
  Award,
  CheckCircle2,
  Clock,
  FlaskConical,
  PlayCircle,
  RefreshCw,
} from 'lucide-react';
import Link from 'next/link';
import * as React from 'react';
import { StudentShell } from '@/components/layout/StudentShell';
import { Button } from '@/components/ui/Button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/Card';
import { EmptyState, ErrorState, LoadingState } from '@/components/ui/StateNotice';
import { StatusBadge, StatusTone } from '@/components/ui/StatusBadge';
import { useAuth } from '@/hooks/useAuth';
import { ApiClientError } from '@/services/apiClient';
import { fetchStudentDashboard } from '@/services/student.service';
import { StudentDashboardData } from '@/types/api';

function stateTone(state: string, overdue: boolean): StatusTone {
  if (overdue) return 'error';
  if (state === 'reviewed' || state === 'graded') return 'healthy';
  if (state === 'submitted' || state === 'completed' || state === 'in_progress') {
    return 'warning';
  }
  return 'neutral';
}

export default function StudentDashboardPage() {
  const { user } = useAuth();
  const [data, setData] = React.useState<StudentDashboardData | null>(null);
  const [loading, setLoading] = React.useState(true);
  const [error, setError] = React.useState<string | null>(null);

  const loadDashboard = React.useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetchStudentDashboard();
      setData(res);
    } catch (err) {
      setError(
        err instanceof ApiClientError ? err.message : 'Unable to load your student dashboard.'
      );
    } finally {
      setLoading(false);
    }
  }, []);

  React.useEffect(() => {
    void loadDashboard();
  }, [loadDashboard]);

  return (
    <StudentShell
      title={`Welcome back, ${user?.firstName ?? 'Student'}!`}
      subtitle="Explore virtual Physics, Chemistry, and Biology labs, track assignments, and review teacher feedback."
      actions={
        <div className="flex items-center gap-2">
          <Button
            size="sm"
            variant="outline"
            loading={loading}
            onClick={() => void loadDashboard()}
          >
            <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
            Refresh
          </Button>
          <Link
            href="/student/experiments"
            className="inline-flex h-8 items-center gap-1.5 rounded-lg bg-sky-600 px-3 text-xs font-medium text-white hover:bg-sky-700"
          >
            <FlaskConical className="h-3.5 w-3.5" aria-hidden="true" />
            Explore Labs
          </Link>
        </div>
      }
    >
      {loading && !data ? (
        <LoadingState label="Loading your virtual lab workspace..." />
      ) : error ? (
        <ErrorState message={error} onRetry={() => void loadDashboard()} />
      ) : !data ? (
        <EmptyState
          title="No dashboard data"
          description="Your student workspace could not be loaded."
        />
      ) : (
        <div className="space-y-6">
          {/* Learning Progress & KPI Banner */}
          <Card>
            <CardContent className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h2 className="text-sm font-semibold text-slate-900">
                    Your Learning Progress
                  </h2>
                  <p className="text-xs text-slate-500">
                    Enrolled in {data.totals.enrolledClasses} active class
                    {data.totals.enrolledClasses === 1 ? '' : 'es'}
                  </p>
                </div>
                <span className="text-sm font-bold text-sky-700">
                  {data.totals.completionRate}% Assignments Completed
                </span>
              </div>

              <div className="h-3 w-full overflow-hidden rounded-full bg-slate-100">
                <div
                  className="h-full rounded-full bg-sky-600 transition-all"
                  style={{ width: `${data.totals.completionRate}%` }}
                />
              </div>

              <div className="grid gap-3 pt-1 sm:grid-cols-2 lg:grid-cols-4">
                <div className="rounded-lg bg-slate-50 p-3">
                  <p className="text-xs text-slate-500">Assigned Experiments</p>
                  <p className="mt-0.5 text-xl font-bold text-slate-900">
                    {data.totals.assignedExperiments}
                  </p>
                </div>
                <div className="rounded-lg bg-amber-50 p-3">
                  <p className="text-xs text-amber-700">Pending Activities</p>
                  <p className="mt-0.5 text-xl font-bold text-amber-900">
                    {data.totals.pendingActivities}
                  </p>
                </div>
                <div className="rounded-lg bg-emerald-50 p-3">
                  <p className="text-xs text-emerald-700">Completed Labs</p>
                  <p className="mt-0.5 text-xl font-bold text-emerald-900">
                    {data.totals.completedExperiments}
                  </p>
                </div>
                <div className="rounded-lg bg-indigo-50 p-3">
                  <p className="text-xs text-indigo-700">Teacher Reviewed</p>
                  <p className="mt-0.5 text-xl font-bold text-indigo-900">
                    {data.totals.reviewedExperiments}
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>

          <div className="grid gap-6 lg:grid-cols-2">
            {/* Pending Activities & Assigned Experiments */}
            <Card>
              <CardHeader>
                <div>
                  <CardTitle>Assigned &amp; Pending Activities</CardTitle>
                  <p className="text-xs text-slate-500">
                    Experiments assigned by your teachers
                  </p>
                </div>
                <Link
                  href="/student/progress"
                  className="text-xs font-medium text-sky-700 hover:underline"
                >
                  View All &rarr;
                </Link>
              </CardHeader>
              <CardContent>
                {data.assignedExperiments.length === 0 ? (
                  <EmptyState
                    title="No assigned experiments yet"
                    description="Browse the Experiment Catalogue to practice Physics, Chemistry, and Biology simulations."
                  />
                ) : (
                  <ul className="divide-y divide-slate-100">
                    {data.assignedExperiments.map((item) => (
                      <li
                        key={item.assignmentId}
                        className="flex flex-wrap items-center justify-between gap-3 py-3 text-xs"
                      >
                        <div className="min-w-0 flex-1">
                          <p className="truncate font-semibold text-slate-900">{item.title}</p>
                          <p className="mt-0.5 text-slate-500">
                            {item.classInfo?.name ?? 'Class'} &middot;{' '}
                            {item.experiment?.title ?? 'Experiment'}
                            {item.dueDate
                              ? ` • Due ${new Date(item.dueDate).toLocaleDateString()}`
                              : ''}
                          </p>
                        </div>

                        <div className="flex items-center gap-2">
                          <StatusBadge
                            tone={stateTone(item.progressState, item.isOverdue)}
                            label={
                              item.isOverdue
                                ? 'Overdue'
                                : item.progressState.replace('_', ' ')
                            }
                          />
                          {item.experiment?._id &&
                            (item.progressState === 'not_started' ||
                            item.progressState === 'in_progress' ? (
                              <Link
                                href={`/student/player/${item.experiment._id}?assignmentId=${item.assignmentId}`}
                                className="inline-flex h-7 items-center gap-1 rounded-lg bg-sky-600 px-2.5 text-xs font-medium text-white hover:bg-sky-700"
                              >
                                <PlayCircle className="h-3.5 w-3.5" aria-hidden="true" />
                                {item.progressState === 'in_progress' ? 'Continue' : 'Start'}
                              </Link>
                            ) : (
                              <Link
                                href="/student/progress"
                                className="inline-flex h-7 items-center rounded-lg border border-slate-300 bg-white px-2.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
                              >
                                View
                              </Link>
                            ))}
                        </div>
                      </li>
                    ))}
                  </ul>
                )}
              </CardContent>
            </Card>

            {/* Completed Experiments & Recent Activity */}
            <Card>
              <CardHeader>
                <div>
                  <CardTitle>Completed &amp; Recent Lab Activity</CardTitle>
                  <p className="text-xs text-slate-500">
                    Your latest lab sessions and teacher reviews
                  </p>
                </div>
                <Link
                  href="/student/progress"
                  className="text-xs font-medium text-sky-700 hover:underline"
                >
                  Feedback &amp; Scores &rarr;
                </Link>
              </CardHeader>
              <CardContent>
                {data.recentActivity.length === 0 ? (
                  <EmptyState
                    title="No lab activity yet"
                    description="Start any experiment to record observations and see your activity timeline."
                  />
                ) : (
                  <ul className="divide-y divide-slate-100">
                    {data.recentActivity.map((sub) => (
                      <li
                        key={sub._id}
                        className="flex items-center justify-between gap-3 py-3 text-xs"
                      >
                        <div className="min-w-0 flex-1">
                          <p className="flex items-center gap-1.5 truncate font-semibold text-slate-900">
                            {sub.status === 'reviewed' || sub.status === 'graded' ? (
                              <Award className="h-3.5 w-3.5 shrink-0 text-emerald-600" aria-hidden="true" />
                            ) : sub.status === 'in_progress' ? (
                              <Clock className="h-3.5 w-3.5 shrink-0 text-amber-600" aria-hidden="true" />
                            ) : (
                              <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-sky-600" aria-hidden="true" />
                            )}
                            <span className="truncate">
                              {sub.experimentId?.title ?? 'Experiment'}
                            </span>
                          </p>
                          <p className="mt-0.5 capitalize text-slate-500">
                            {sub.subject} &middot; {new Date(sub.updatedAt).toLocaleDateString()}
                            {sub.score !== null && sub.score !== undefined
                              ? ` • Score: ${sub.score}%`
                              : ''}
                          </p>
                        </div>

                        <StatusBadge
                          tone={stateTone(sub.status, false)}
                          label={sub.status.replace('_', ' ')}
                        />
                      </li>
                    ))}
                  </ul>
                )}
              </CardContent>
            </Card>
          </div>
        </div>
      )}
    </StudentShell>
  );
}
