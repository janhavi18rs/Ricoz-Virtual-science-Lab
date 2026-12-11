'use client';

import { BarChart3, Clock, FlaskConical, Search, TrendingUp } from 'lucide-react';
import * as React from 'react';
import { PlatformAdminShell } from '@/components/layout/PlatformAdminShell';
import {
  CompletionTrendChart,
  ReportFilterBar,
  ReportFilterValues,
} from '@/components/reports/ReportVisuals';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/Card';
import { Pagination } from '@/components/ui/Pagination';
import { EmptyState, ErrorState, LoadingState } from '@/components/ui/StateNotice';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { ApiClientError } from '@/services/apiClient';
import { exportPlatformAnalyticsCsv, fetchPlatformUsage } from '@/services/platformAdmin.service';
import { PlatformUsageData } from '@/types/api';

const PAGE_SIZE = 8;

const DEFAULT_FILTERS: ReportFilterValues = {
  classId: '',
  schoolId: '',
  subject: '',
  startDate: '',
  endDate: '',
};

export default function PlatformAnalyticsPage() {
  const [days, setDays] = React.useState(30);
  const [filters, setFilters] = React.useState<ReportFilterValues>(DEFAULT_FILTERS);
  const [usage, setUsage] = React.useState<PlatformUsageData | null>(null);
  const [schoolOptions, setSchoolOptions] = React.useState<
    Array<{ schoolId: string; name: string; code: string }>
  >([]);
  const [loading, setLoading] = React.useState(true);
  const [exporting, setExporting] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);

  const [schoolSearch, setSchoolSearch] = React.useState('');
  const [page, setPage] = React.useState(1);

  const loadAnalytics = React.useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await fetchPlatformUsage({
        days,
        subject: filters.subject,
        schoolId: filters.schoolId || undefined,
        startDate: filters.startDate || undefined,
        endDate: filters.endDate || undefined,
      });
      setUsage(data);
      if (!filters.schoolId) {
        setSchoolOptions(
          data.schoolActivity.map((s) => ({
            schoolId: s.schoolId,
            name: s.name,
            code: s.code,
          }))
        );
      }
    } catch (err) {
      setError(err instanceof ApiClientError ? err.message : 'Failed to load usage analytics.');
    } finally {
      setLoading(false);
    }
  }, [days, filters]);

  React.useEffect(() => {
    void loadAnalytics();
  }, [loadAnalytics]);

  async function handleExport() {
    setExporting(true);
    setError(null);
    try {
      await exportPlatformAnalyticsCsv({
        days,
        subject: filters.subject,
        schoolId: filters.schoolId || undefined,
        startDate: filters.startDate || undefined,
        endDate: filters.endDate || undefined,
      });
    } catch (err) {
      setError(err instanceof ApiClientError ? err.message : 'Failed to export analytics CSV.');
    } finally {
      setExporting(false);
    }
  }

  const filteredSchools = React.useMemo(() => {
    if (!usage) return [];
    const term = schoolSearch.trim().toLowerCase();
    if (!term) return usage.schoolActivity;
    return usage.schoolActivity.filter(
      (s) => s.name.toLowerCase().includes(term) || s.code.toLowerCase().includes(term)
    );
  }, [usage, schoolSearch]);

  const totalPages = Math.max(1, Math.ceil(filteredSchools.length / PAGE_SIZE));
  const pagedSchools = filteredSchools.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);

  const maxPopularityRuns = React.useMemo(() => {
    if (!usage || usage.experimentPopularity.length === 0) return 1;
    return Math.max(1, ...usage.experimentPopularity.map((e) => e.totalRuns));
  }, [usage]);

  return (
    <PlatformAdminShell
      title="Platform Analytics &amp; Usage Reports"
      subtitle="Monitor system-wide usage statistics, school activity, and experiment popularity (aggregated telemetry, zero student PII)."
      actions={
        <select
          aria-label="Analytics time window"
          value={days}
          onChange={(e) => setDays(Number(e.target.value))}
          className="h-9 rounded-lg border border-[#CDDBD2] bg-white px-3 text-sm"
        >
          <option value={7}>Last 7 days</option>
          <option value={30}>Last 30 days</option>
          <option value={90}>Last 90 days</option>
          <option value={365}>Last 365 days</option>
        </select>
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
          setSchoolSearch('');
          setPage(1);
        }}
        schools={schoolOptions}
        onExport={() => void handleExport()}
        exporting={exporting}
      />

      {loading && !usage ? (
        <LoadingState label="Aggregating platform analytics..." />
      ) : error ? (
        <ErrorState message={error} onRetry={() => void loadAnalytics()} />
      ) : !usage ? (
        <EmptyState title="No analytics data" description="Analytics could not be loaded." />
      ) : (
        <div className="space-y-6">
          {/* System-Wide Usage Summary Cards */}
          <section aria-label="System-wide usage KPIs" className="grid gap-3 sm:grid-cols-4">
            <Card>
              <CardHeader className="mb-1">
                <CardTitle className="text-xs font-medium text-[#6E7F91]">
                  Total Simulation Runs
                </CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-2xl font-bold text-[#1B2838]">{usage.summary.totalRuns}</p>
                <p className="text-[11px] text-[#6E7F91]">
                  {usage.summary.completedRuns} completed
                </p>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="mb-1">
                <CardTitle className="text-xs font-medium text-[#6E7F91]">
                  Platform Completion Rate
                </CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-2xl font-bold text-emerald-700">
                  {usage.summary.completionRate}%
                </p>
                <p className="text-[11px] text-[#6E7F91]">Across filtered submissions</p>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="mb-1">
                <CardTitle className="text-xs font-medium text-[#6E7F91]">
                  System Average Score
                </CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-2xl font-bold text-[#247154]">
                  {usage.summary.avgScore !== null ? `${usage.summary.avgScore}%` : '—'}
                </p>
                <p className="text-[11px] text-[#6E7F91]">Aggregated across graded runs</p>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="mb-1">
                <CardTitle className="text-xs font-medium text-[#6E7F91]">
                  Active Participating Schools
                </CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-2xl font-bold text-[#1B2838]">
                  {usage.summary.activeSchoolsCount} / {usage.summary.totalSchoolsCount}
                </p>
                <p className="text-[11px] text-[#6E7F91]">Schools with recorded runs</p>
              </CardContent>
            </Card>
          </section>

          {/* Completion Trend & Subject Stats */}
          <div className="grid gap-6 lg:grid-cols-2">
            <Card>
              <CardHeader>
                <div className="flex items-center gap-2">
                  <TrendingUp className="h-4 w-4 text-[#2E8B68]" aria-hidden="true" />
                  <CardTitle>Experiment Completion Trends ({usage.windowDays}d)</CardTitle>
                </div>
              </CardHeader>
              <CardContent>
                <CompletionTrendChart
                  data={usage.completionTrend}
                  emptyLabel={`No experiment runs recorded within the last ${usage.windowDays} days.`}
                />
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <div className="flex items-center gap-2">
                  <BarChart3 className="h-4 w-4 text-emerald-600" aria-hidden="true" />
                  <CardTitle>Usage &amp; Scores by Subject</CardTitle>
                </div>
              </CardHeader>
              <CardContent>
                {usage.subjectStats.length === 0 ? (
                  <p className="rounded-lg bg-[#F8FBF9] p-4 text-xs text-[#6E7F91]">
                    No subject telemetry recorded for the selected filters.
                  </p>
                ) : (
                  <div className="space-y-3">
                    {usage.subjectStats.map((stat) => (
                      <div
                        key={stat.subject}
                        className="flex items-center justify-between rounded-lg border border-[#E1EAE4] bg-[#F8FBF9] p-3 text-xs"
                      >
                        <div>
                          <p className="font-semibold capitalize text-[#1B2838]">
                            {stat.subject} Laboratory
                          </p>
                          <p className="mt-0.5 flex items-center gap-1 text-[#6E7F91]">
                            <Clock className="h-3 w-3" aria-hidden="true" />
                            Avg duration: {stat.avgDurationMinutes} mins
                          </p>
                        </div>
                        <div className="text-right">
                          <p className="font-semibold text-[#1B2838]">
                            {stat.completedRuns} / {stat.totalRuns} completed
                          </p>
                          <p className="text-[#6E7F91]">
                            Avg score: {stat.avgScore !== null ? `${stat.avgScore}%` : '—'}
                          </p>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>
          </div>

          {/* Experiment Popularity Ranking */}
          <Card>
            <CardHeader>
              <div className="flex items-center gap-2">
                <FlaskConical className="h-4 w-4 text-[#555288]" aria-hidden="true" />
                <div>
                  <CardTitle>Experiment Popularity &amp; Usage</CardTitle>
                  <p className="text-xs text-[#6E7F91]">
                    Most frequently run experiments, cross-school adoption, and completion metrics
                  </p>
                </div>
              </div>
            </CardHeader>
            <CardContent className="p-0">
              {usage.experimentPopularity.length === 0 ? (
                <div className="p-4">
                  <EmptyState
                    title="No experiment usage recorded"
                    description="Popularity rankings appear automatically as schools run virtual labs."
                  />
                </div>
              ) : (
                <div className="overflow-hidden rounded-b-xl border-t border-[#E1EAE4]">
                  <div tabIndex={0} role="region" aria-label="Experiment popularity table" className="overflow-x-auto">
                    <table className="w-full border-collapse text-left text-sm">
                      <thead className="border-b border-[#E1EAE4] bg-[#F8FBF9] text-xs font-semibold text-[#4E6073] uppercase">
                        <tr>
                          <th className="px-4 py-3">Experiment</th>
                          <th className="px-4 py-3">Subject</th>
                          <th className="px-4 py-3">Schools Using</th>
                          <th className="px-4 py-3">Total Runs</th>
                          <th className="px-4 py-3">Completion</th>
                          <th className="px-4 py-3">Avg Score</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[#EDF3EF]">
                        {usage.experimentPopularity.map((exp) => {
                          const sharePct = Math.max(
                            6,
                            Math.round((exp.totalRuns / maxPopularityRuns) * 100)
                          );
                          return (
                            <tr key={exp.experimentId} className="hover:bg-[#F4F8F6]/70">
                              <td className="px-4 py-3">
                                <p className="font-medium text-[#1B2838]">{exp.title}</p>
                                <div className="mt-1 h-1.5 w-40 overflow-hidden rounded-full bg-[#EDF3EF]">
                                  <div
                                    className="h-full rounded-full bg-[#555288]"
                                    style={{ width: `${sharePct}%` }}
                                  />
                                </div>
                              </td>
                              <td className="px-4 py-3 text-xs capitalize text-[#3B4D61]">
                                {exp.subject}
                              </td>
                              <td className="px-4 py-3 text-xs text-[#3B4D61]">
                                {exp.schoolCount} school{exp.schoolCount === 1 ? '' : 's'}
                              </td>
                              <td className="px-4 py-3 text-xs font-semibold text-[#1B2838]">
                                {exp.totalRuns} ({exp.completedRuns} completed)
                              </td>
                              <td className="px-4 py-3 text-xs font-semibold text-emerald-700">
                                {exp.completionRate}%
                              </td>
                              <td className="px-4 py-3 text-xs text-[#3B4D61]">
                                {exp.avgScore !== null ? `${exp.avgScore}%` : '—'}
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}
            </CardContent>
          </Card>

          {/* School Activity Table */}
          <Card>
            <CardHeader>
              <div>
                <CardTitle>School Activity Breakdown</CardTitle>
                <p className="text-xs text-[#6E7F91]">
                  Real-time enrollment, run counts, and completion rates across schools
                </p>
              </div>
              <div className="relative w-full sm:w-64">
                <Search
                  className="pointer-events-none absolute top-2.5 left-3 h-4 w-4 text-[#7D8E9E]"
                  aria-hidden="true"
                />
                <input
                  type="search"
                  value={schoolSearch}
                  onChange={(e) => {
                    setSchoolSearch(e.target.value);
                    setPage(1);
                  }}
                  placeholder="Filter schools..."
                  aria-label="Filter school activity"
                  className="h-9 w-full rounded-lg border border-[#CDDBD2] bg-white pr-3 pl-9 text-sm"
                />
              </div>
            </CardHeader>

            <CardContent className="p-0">
              {pagedSchools.length === 0 ? (
                <div className="p-4">
                  <EmptyState
                    title="No school activity matches"
                    description="Adjust your search filter or verify registered schools."
                  />
                </div>
              ) : (
                <div className="overflow-hidden rounded-b-xl border-t border-[#E1EAE4]">
                  <div tabIndex={0} role="region" aria-label="School activity table" className="overflow-x-auto">
                    <table className="w-full border-collapse text-left text-sm">
                      <thead className="border-b border-[#E1EAE4] bg-[#F8FBF9] text-xs font-semibold text-[#4E6073] uppercase">
                        <tr>
                          <th className="px-4 py-3">School</th>
                          <th className="px-4 py-3">Status</th>
                          <th className="px-4 py-3">Students / Teachers</th>
                          <th className="px-4 py-3">Runs (Completed)</th>
                          <th className="px-4 py-3">Completion Rate</th>
                          <th className="px-4 py-3">Last Activity</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[#EDF3EF]">
                        {pagedSchools.map((row) => (
                          <tr key={row.schoolId} className="hover:bg-[#F4F8F6]/70">
                            <td className="px-4 py-3">
                              <p className="font-medium text-[#1B2838]">{row.name}</p>
                              <p className="text-xs text-[#6E7F91]">{row.code}</p>
                            </td>
                            <td className="px-4 py-3">
                              <StatusBadge
                                tone={
                                  row.status === 'active'
                                    ? 'healthy'
                                    : row.status === 'pending' || row.status === 'trial'
                                      ? 'warning'
                                      : 'error'
                                }
                                label={row.status}
                              />
                            </td>
                            <td className="px-4 py-3 text-xs text-[#3B4D61]">
                              {row.studentsCount} students &middot; {row.teachersCount} teachers
                            </td>
                            <td className="px-4 py-3 text-xs text-[#3B4D61]">
                              {row.totalRuns} ({row.completedRuns})
                            </td>
                            <td className="px-4 py-3 text-xs font-semibold text-[#1B2838]">
                              {row.completionRate}%
                            </td>
                            <td className="px-4 py-3 text-xs text-[#6E7F91]">
                              {row.lastActivityAt
                                ? new Date(row.lastActivityAt).toLocaleDateString()
                                : 'No activity'}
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
                      total: filteredSchools.length,
                      totalPages,
                    }}
                    onPageChange={setPage}
                  />
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      )}
    </PlatformAdminShell>
  );
}
