'use client';

import { Save, Search, Shield, SlidersHorizontal } from 'lucide-react';
import * as React from 'react';
import { PlatformAdminShell } from '@/components/layout/PlatformAdminShell';
import { Button } from '@/components/ui/Button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/Card';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import { Pagination } from '@/components/ui/Pagination';
import { EmptyState, ErrorState, LoadingState } from '@/components/ui/StateNotice';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { ApiClientError } from '@/services/apiClient';
import {
  fetchAuditLogs,
  fetchPlatformSettings,
  updatePlatformSettings,
} from '@/services/platformAdmin.service';
import {
  AuditLogRecord,
  LabSubject,
  PaginationMeta,
  PlatformSettingsRecord,
} from '@/types/api';

const ALL_SUBJECTS: LabSubject[] = ['physics', 'chemistry', 'biology'];

export default function PlatformSettingsPage() {
  const [settings, setSettings] = React.useState<PlatformSettingsRecord | null>(null);
  const [loadingSettings, setLoadingSettings] = React.useState(true);
  const [settingsError, setSettingsError] = React.useState<string | null>(null);
  const [saveNotice, setSaveNotice] = React.useState<string | null>(null);
  const [saving, setSaving] = React.useState(false);
  const [confirmMaintenance, setConfirmMaintenance] = React.useState(false);

  // Audit logs state
  const [logs, setLogs] = React.useState<AuditLogRecord[]>([]);
  const [logsMeta, setLogsMeta] = React.useState<PaginationMeta>({
    page: 1,
    limit: 10,
    total: 0,
    totalPages: 1,
  });
  const [logsLoading, setLogsLoading] = React.useState(true);
  const [logsSearch, setLogsSearch] = React.useState('');
  const [targetTypeFilter, setTargetTypeFilter] = React.useState<
    'school' | 'user' | 'experiment' | 'settings' | ''
  >('');
  const [logsPage, setLogsPage] = React.useState(1);

  const loadSettings = React.useCallback(async () => {
    setLoadingSettings(true);
    setSettingsError(null);
    try {
      const data = await fetchPlatformSettings();
      setSettings(data);
    } catch (err) {
      setSettingsError(
        err instanceof ApiClientError ? err.message : 'Failed to load platform settings.'
      );
    } finally {
      setLoadingSettings(false);
    }
  }, []);

  const loadLogs = React.useCallback(async () => {
    setLogsLoading(true);
    try {
      const res = await fetchAuditLogs({
        search: logsSearch.trim() || undefined,
        targetType: targetTypeFilter,
        page: logsPage,
        limit: 10,
      });
      setLogs(res.logs);
      setLogsMeta(res.meta);
    } finally {
      setLogsLoading(false);
    }
  }, [logsSearch, targetTypeFilter, logsPage]);

  React.useEffect(() => {
    void loadSettings();
  }, [loadSettings]);

  React.useEffect(() => {
    void loadLogs();
  }, [loadLogs]);

  async function persistSettings() {
    if (!settings) return;
    setSaving(true);
    setSaveNotice(null);
    setSettingsError(null);
    try {
      const updated = await updatePlatformSettings({
        platformName: settings.platformName,
        supportEmail: settings.supportEmail,
        maintenanceMode: settings.maintenanceMode,
        allowSelfExploration: settings.allowSelfExploration,
        requireContentReviewBeforePublish: settings.requireContentReviewBeforePublish,
        enabledSubjects: settings.enabledSubjects,
        defaultSchoolQuotas: settings.defaultSchoolQuotas,
        adminPermissions: settings.adminPermissions,
      });
      setSettings(updated);
      setSaveNotice('Platform configuration and permissions saved.');
      setConfirmMaintenance(false);
      await loadLogs();
    } catch (err) {
      setSettingsError(
        err instanceof ApiClientError ? err.message : 'Failed to save platform settings.'
      );
    } finally {
      setSaving(false);
    }
  }

  function handleSettingsSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (settings?.maintenanceMode) {
      setConfirmMaintenance(true);
      return;
    }
    void persistSettings();
  }

  function toggleSubject(subject: LabSubject) {
    if (!settings) return;
    const exists = settings.enabledSubjects.includes(subject);
    if (exists && settings.enabledSubjects.length === 1) return;
    const next = exists
      ? settings.enabledSubjects.filter((s) => s !== subject)
      : [...settings.enabledSubjects, subject];
    setSettings({ ...settings, enabledSubjects: next });
  }

  return (
    <PlatformAdminShell
      title="Platform Settings & Audit Logs"
      subtitle="Manage global SaaS configuration, administrative permissions, and inspect system audit logs."
    >
      {loadingSettings && !settings ? (
        <LoadingState label="Loading platform settings..." />
      ) : settingsError && !settings ? (
        <ErrorState message={settingsError} onRetry={() => void loadSettings()} />
      ) : settings ? (
        <form onSubmit={handleSettingsSubmit} className="grid gap-6 lg:grid-cols-2">
          <Card>
            <CardHeader>
              <div className="flex items-center gap-2">
                <SlidersHorizontal className="h-4 w-4 text-[#2E8B68]" aria-hidden="true" />
                <CardTitle>Platform Configuration</CardTitle>
              </div>
            </CardHeader>
            <CardContent className="space-y-4">
              {saveNotice && (
                <div className="rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs text-emerald-800">
                  {saveNotice}
                </div>
              )}
              {settingsError && (
                <div className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-800">
                  {settingsError}
                </div>
              )}

              <div className="grid gap-3 sm:grid-cols-2">
                <div className="space-y-1">
                  <label htmlFor="s-name" className="block text-xs font-medium text-[#3B4D61]">
                    Platform Name
                  </label>
                  <input
                    id="s-name"
                    required
                    value={settings.platformName}
                    onChange={(e) => setSettings({ ...settings, platformName: e.target.value })}
                    className="h-9 w-full rounded-lg border border-[#CDDBD2] px-3 text-sm"
                  />
                </div>
                <div className="space-y-1">
                  <label htmlFor="s-email" className="block text-xs font-medium text-[#3B4D61]">
                    Support Email
                  </label>
                  <input
                    id="s-email"
                    type="email"
                    required
                    value={settings.supportEmail}
                    onChange={(e) => setSettings({ ...settings, supportEmail: e.target.value })}
                    className="h-9 w-full rounded-lg border border-[#CDDBD2] px-3 text-sm"
                  />
                </div>
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                <div className="space-y-1">
                  <label htmlFor="s-max-stu" className="block text-xs font-medium text-[#3B4D61]">
                    Default Max Students / School
                  </label>
                  <input
                    id="s-max-stu"
                    type="number"
                    min={1}
                    value={settings.defaultSchoolQuotas.maxStudents}
                    onChange={(e) =>
                      setSettings({
                        ...settings,
                        defaultSchoolQuotas: {
                          ...settings.defaultSchoolQuotas,
                          maxStudents: Number(e.target.value),
                        },
                      })
                    }
                    className="h-9 w-full rounded-lg border border-[#CDDBD2] px-3 text-sm"
                  />
                </div>
                <div className="space-y-1">
                  <label htmlFor="s-max-tch" className="block text-xs font-medium text-[#3B4D61]">
                    Default Max Teachers / School
                  </label>
                  <input
                    id="s-max-tch"
                    type="number"
                    min={1}
                    value={settings.defaultSchoolQuotas.maxTeachers}
                    onChange={(e) =>
                      setSettings({
                        ...settings,
                        defaultSchoolQuotas: {
                          ...settings.defaultSchoolQuotas,
                          maxTeachers: Number(e.target.value),
                        },
                      })
                    }
                    className="h-9 w-full rounded-lg border border-[#CDDBD2] px-3 text-sm"
                  />
                </div>
              </div>

              <div className="space-y-2">
                <p className="text-xs font-medium text-[#3B4D61]">Enabled Laboratory Disciplines</p>
                <div className="flex flex-wrap gap-3">
                  {ALL_SUBJECTS.map((subject) => (
                    <label
                      key={subject}
                      className="inline-flex items-center gap-2 rounded-lg border border-[#E1EAE4] bg-[#F8FBF9] px-3 py-1.5 text-xs font-medium capitalize text-[#27384B]"
                    >
                      <input
                        type="checkbox"
                        checked={settings.enabledSubjects.includes(subject)}
                        onChange={() => toggleSubject(subject)}
                      />
                      {subject}
                    </label>
                  ))}
                </div>
              </div>

              <div className="space-y-2 border-t border-[#EDF3EF] pt-3 text-xs">
                <label className="flex items-center justify-between gap-3">
                  <span className="font-medium text-[#3B4D61]">
                    Require content review approval before publishing
                  </span>
                  <input
                    type="checkbox"
                    checked={settings.requireContentReviewBeforePublish}
                    onChange={(e) =>
                      setSettings({
                        ...settings,
                        requireContentReviewBeforePublish: e.target.checked,
                      })
                    }
                  />
                </label>
                <label className="flex items-center justify-between gap-3">
                  <span className="font-medium text-[#3B4D61]">
                    Allow self-guided student lab exploration
                  </span>
                  <input
                    type="checkbox"
                    checked={settings.allowSelfExploration}
                    onChange={(e) =>
                      setSettings({ ...settings, allowSelfExploration: e.target.checked })
                    }
                  />
                </label>
                <label className="flex items-center justify-between gap-3">
                  <span className="font-medium text-rose-700">Maintenance Mode</span>
                  <input
                    type="checkbox"
                    checked={settings.maintenanceMode}
                    onChange={(e) =>
                      setSettings({ ...settings, maintenanceMode: e.target.checked })
                    }
                  />
                </label>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <div className="flex items-center gap-2">
                <Shield className="h-4 w-4 text-[#555288]" aria-hidden="true" />
                <CardTitle>Administrative Permissions</CardTitle>
              </div>
            </CardHeader>
            <CardContent className="flex flex-col justify-between space-y-4">
              <div className="space-y-3 text-xs">
                <label className="flex items-start justify-between gap-3 rounded-lg border border-[#E1EAE4] p-3">
                  <div>
                    <p className="font-medium text-[#1B2838]">
                      School Admin Direct User Creation
                    </p>
                    <p className="text-[#6E7F91]">
                      Allow school administrators to create teacher/student accounts directly.
                    </p>
                  </div>
                  <input
                    type="checkbox"
                    checked={settings.adminPermissions.allowSchoolAdminUserCreation}
                    onChange={(e) =>
                      setSettings({
                        ...settings,
                        adminPermissions: {
                          ...settings.adminPermissions,
                          allowSchoolAdminUserCreation: e.target.checked,
                        },
                      })
                    }
                  />
                </label>

                <label className="flex items-start justify-between gap-3 rounded-lg border border-[#E1EAE4] p-3">
                  <div>
                    <p className="font-medium text-[#1B2838]">School Admin Email Invitations</p>
                    <p className="text-[#6E7F91]">
                      Allow school administrators to issue onboarding invite tokens.
                    </p>
                  </div>
                  <input
                    type="checkbox"
                    checked={settings.adminPermissions.allowSchoolAdminInvites}
                    onChange={(e) =>
                      setSettings({
                        ...settings,
                        adminPermissions: {
                          ...settings.adminPermissions,
                          allowSchoolAdminInvites: e.target.checked,
                        },
                      })
                    }
                  />
                </label>

                <label className="flex items-start justify-between gap-3 rounded-lg border border-[#E1EAE4] p-3">
                  <div>
                    <p className="font-medium text-[#1B2838]">
                      Teacher Custom Assignment Instructions
                    </p>
                    <p className="text-[#6E7F91]">
                      Permit teachers to customize lab instructions when assigning experiments.
                    </p>
                  </div>
                  <input
                    type="checkbox"
                    checked={settings.adminPermissions.allowTeacherCustomInstructions}
                    onChange={(e) =>
                      setSettings({
                        ...settings,
                        adminPermissions: {
                          ...settings.adminPermissions,
                          allowTeacherCustomInstructions: e.target.checked,
                        },
                      })
                    }
                  />
                </label>

                <label className="flex items-start justify-between gap-3 rounded-lg border border-[#E1EAE4] p-3">
                  <div>
                    <p className="font-medium text-[#1B2838]">Student Lab Report Exports</p>
                    <p className="text-[#6E7F91]">
                      Allow students to export recorded observations and results.
                    </p>
                  </div>
                  <input
                    type="checkbox"
                    checked={settings.adminPermissions.allowStudentExportReports}
                    onChange={(e) =>
                      setSettings({
                        ...settings,
                        adminPermissions: {
                          ...settings.adminPermissions,
                          allowStudentExportReports: e.target.checked,
                        },
                      })
                    }
                  />
                </label>
              </div>

              <div className="flex justify-end border-t border-[#EDF3EF] pt-3">
                <Button type="submit" size="sm" loading={saving}>
                  <Save className="h-3.5 w-3.5" aria-hidden="true" />
                  Save Settings &amp; Permissions
                </Button>
              </div>
            </CardContent>
          </Card>
        </form>
      ) : null}

      {/* Audit Logs */}
      <Card>
        <CardHeader className="flex-wrap gap-3">
          <div>
            <CardTitle>Platform Audit Logs</CardTitle>
            <p className="text-xs text-[#6E7F91]">
              Immutable trail of administrative actions across schools, users, experiments, and
              settings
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
                value={logsSearch}
                onChange={(e) => {
                  setLogsSearch(e.target.value);
                  setLogsPage(1);
                }}
                placeholder="Search audit logs..."
                aria-label="Search audit logs"
                className="h-9 rounded-lg border border-[#CDDBD2] bg-white pr-3 pl-9 text-sm"
              />
            </div>

            <select
              aria-label="Filter by target type"
              value={targetTypeFilter}
              onChange={(e) => {
                setTargetTypeFilter(
                  e.target.value as 'school' | 'user' | 'experiment' | 'settings' | ''
                );
                setLogsPage(1);
              }}
              className="h-9 rounded-lg border border-[#CDDBD2] bg-white px-3 text-sm"
            >
              <option value="">All Targets</option>
              <option value="school">School</option>
              <option value="user">User</option>
              <option value="experiment">Experiment</option>
              <option value="settings">Settings</option>
            </select>
          </div>
        </CardHeader>

        <CardContent className="p-0">
          {logsLoading && logs.length === 0 ? (
            <div className="p-4">
              <LoadingState label="Loading audit logs..." />
            </div>
          ) : logs.length === 0 ? (
            <div className="p-4">
              <EmptyState
                title="No audit events found"
                description="Administrative actions will appear here as changes are made."
              />
            </div>
          ) : (
            <div className="overflow-hidden rounded-b-xl border-t border-[#E1EAE4]">
              <div tabIndex={0} role="region" aria-label="Audit logs table" className="overflow-x-auto">
                <table className="w-full border-collapse text-left text-sm">
                  <thead className="border-b border-[#E1EAE4] bg-[#F8FBF9] text-xs font-semibold text-[#4E6073] uppercase">
                    <tr>
                      <th className="px-4 py-3">Timestamp</th>
                      <th className="px-4 py-3">Action</th>
                      <th className="px-4 py-3">Target</th>
                      <th className="px-4 py-3">Actor</th>
                      <th className="px-4 py-3">Summary</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#EDF3EF]">
                    {logs.map((log) => (
                      <tr key={log._id} className="hover:bg-[#F4F8F6]/70">
                        <td className="px-4 py-3 text-xs whitespace-nowrap text-[#6E7F91]">
                          {new Date(log.createdAt).toLocaleString()}
                        </td>
                        <td className="px-4 py-3 text-xs font-semibold text-[#27384B]">
                          {log.action}
                        </td>
                        <td className="px-4 py-3">
                          <StatusBadge tone="neutral" label={log.targetType} />
                        </td>
                        <td className="px-4 py-3 text-xs text-[#3B4D61]">{log.actorEmail}</td>
                        <td className="px-4 py-3 text-xs text-[#3B4D61]">{log.summary}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <Pagination meta={logsMeta} onPageChange={setLogsPage} />
            </div>
          )}
        </CardContent>
      </Card>

      <ConfirmDialog
        open={confirmMaintenance}
        onClose={() => setConfirmMaintenance(false)}
        onConfirm={persistSettings}
        loading={saving}
        destructive
        confirmLabel="Enable Maintenance Mode"
        title="Save with Maintenance Mode Enabled?"
        description="Enabling maintenance mode signals scheduled platform downtime. Confirm you want to save these global settings."
      />
    </PlatformAdminShell>
  );
}
