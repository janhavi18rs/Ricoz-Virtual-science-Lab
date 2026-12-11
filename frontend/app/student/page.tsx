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
            className="inline-flex h-9 items-center gap-1.5 rounded-xl bg-[#2E8B68] px-3.5 text-xs font-semibold text-white shadow-[0_2px_10px_-2px_rgba(46,139,104,0.38)] transition-colors hover:bg-[#247154]"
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
                  <h2 className="text-sm font-semibold text-[#1B2838]">
                    Your Learning Progress
                  </h2>
                  <p className="text-xs text-[#6E7F91]">
                    Enrolled in {data.totals.enrolledClasses} active class
                    {data.totals.enrolledClasses === 1 ? '' : 'es'}
                  </p>
                </div>
                <span className="rounded-full border border-[#CAE2D5] bg-[#EAF5F0] px-3 py-1 text-xs font-bold text-[#1F644A]">
                  {data.totals.completionRate}% Assignments Completed
                </span>
              </div>

              <div className="h-3 w-full overflow-hidden rounded-full bg-[#EDF3EF]">
                <div
                  className="h-full rounded-full bg-[#2E8B68] transition-all"
                  style={{ width: `${data.totals.completionRate}%` }}
                />
              </div>

              <div className="grid gap-3 pt-1 sm:grid-cols-2 lg:grid-cols-4">
                <div className="rounded-xl border border-[#CFE0F0] bg-[#EDF4FA] p-3.5">
                  <p className="text-xs font-medium text-[#2F5D7D]">Assigned Experiments</p>
                  <p className="mt-0.5 text-xl font-bold text-[#1B2838]">
                    {data.totals.assignedExperiments}
                  </p>
                </div>
                <div className="rounded-xl border border-[#F3D9C3] bg-[#FDF2EA] p-3.5">
                  <p className="text-xs font-medium text-[#965222]">Pending Activities</p>
                  <p className="mt-0.5 text-xl font-bold text-[#7A3F15]">
                    {data.totals.pendingActivities}
                  </p>
                </div>
                <div className="rounded-xl border border-[#CAE2D5] bg-[#EAF5F0] p-3.5">
                  <p className="text-xs font-medium text-[#1F644A]">Completed Labs</p>
                  <p className="mt-0.5 text-xl font-bold text-[#154A36]">
                    {data.totals.completedExperiments}
                  </p>
                </div>
                <div className="rounded-xl border border-[#DBD8F2] bg-[#F0EFFA] p-3.5">
                  <p className="text-xs font-medium text-[#464373]">Teacher Reviewed</p>
                  <p className="mt-0.5 text-xl font-bold text-[#2F2D54]">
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
                  <p className="text-xs text-[#6E7F91]">
                    Experiments assigned by your teachers
                  </p>
                </div>
                <Link
                  href="/student/progress"
                  className="text-xs font-semibold text-[#247154] hover:underline"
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
                  <ul className="divide-y divide-[#EDF3EF]">
                    {data.assignedExperiments.map((item) => (
                      <li
                        key={item.assignmentId}
                        className="flex flex-wrap items-center justify-between gap-3 py-3 text-xs"
                      >
                        <div className="min-w-0 flex-1">
                          <p className="truncate font-semibold text-[#1B2838]">{item.title}</p>
                          <p className="mt-0.5 text-[#6E7F91]">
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
                                className="inline-flex h-8 items-center gap-1 rounded-xl bg-[#2E8B68] px-3 text-xs font-semibold text-white hover:bg-[#247154]"
                              >
                                <PlayCircle className="h-3.5 w-3.5" aria-hidden="true" />
                                {item.progressState === 'in_progress' ? 'Continue' : 'Start'}
                              </Link>
                            ) : (
                              <Link
                                href="/student/progress"
                                className="inline-flex h-8 items-center rounded-xl border border-[#D5E1DA] bg-white px-3 text-xs font-medium text-[#1B2838] hover:bg-[#F5F9F7]"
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
                  <p className="text-xs text-[#6E7F91]">
                    Your latest lab sessions and teacher reviews
                  </p>
                </div>
                <Link
                  href="/student/progress"
                  className="text-xs font-semibold text-[#247154] hover:underline"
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
                  <ul className="divide-y divide-[#EDF3EF]">
                    {data.recentActivity.map((sub) => (
                      <li
                        key={sub._id}
                        className="flex items-center justify-between gap-3 py-3 text-xs"
                      >
                        <div className="min-w-0 flex-1">
                          <p className="flex items-center gap-1.5 truncate font-semibold text-[#1B2838]">
                            {sub.status === 'reviewed' || sub.status === 'graded' ? (
                              <Award className="h-3.5 w-3.5 shrink-0 text-[#2E8B68]" aria-hidden="true" />
                            ) : sub.status === 'in_progress' ? (
                              <Clock className="h-3.5 w-3.5 shrink-0 text-[#C4733B]" aria-hidden="true" />
                            ) : (
                              <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-[#3D759B]" aria-hidden="true" />
                            )}
                            <span className="truncate">
                              {sub.experimentId?.title ?? 'Experiment'}
                            </span>
                          </p>
                          <p className="mt-0.5 capitalize text-[#6E7F91]">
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
