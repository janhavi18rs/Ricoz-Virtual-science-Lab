'use client';

import { Building2, Save, SlidersHorizontal } from 'lucide-react';
import * as React from 'react';
import { SchoolAdminShell } from '@/components/layout/SchoolAdminShell';
import { Button } from '@/components/ui/Button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/Card';
import { ErrorState, LoadingState } from '@/components/ui/StateNotice';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { ApiClientError } from '@/services/apiClient';
import {
  fetchOwnSchoolSettings,
  updateOwnSchoolSettings,
} from '@/services/schoolAdmin.service';
import { LabSubject, SchoolRecord } from '@/types/api';

const SUBJECTS: LabSubject[] = ['physics', 'chemistry', 'biology'];

export default function SchoolSettingsPage() {
  const [school, setSchool] = React.useState<SchoolRecord | null>(null);
  const [loading, setLoading] = React.useState(true);
  const [error, setError] = React.useState<string | null>(null);
  const [saveMessage, setSaveMessage] = React.useState<string | null>(null);
  const [saving, setSaving] = React.useState(false);

  const [form, setForm] = React.useState({
    name: '',
    contactEmail: '',
    country: '',
    phone: '',
    address: '',
    description: '',
    defaultAcademicYear: '2026-2027',
    allowStudentSelfExploration: true,
    requireTeacherApprovalForLateSubmissions: false,
    enabledSubjects: ['physics', 'chemistry', 'biology'] as LabSubject[],
  });

  const loadSchool = React.useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await fetchOwnSchoolSettings();
      setSchool(data);
      setForm({
        name: data.name,
        contactEmail: data.contactEmail,
        country: data.country ?? '',
        phone: data.phone ?? '',
        address: data.address ?? '',
        description: data.description ?? '',
        defaultAcademicYear: data.settings?.defaultAcademicYear ?? '2026-2027',
        allowStudentSelfExploration: data.settings?.allowStudentSelfExploration ?? true,
        requireTeacherApprovalForLateSubmissions:
          data.settings?.requireTeacherApprovalForLateSubmissions ?? false,
        enabledSubjects: data.settings?.enabledSubjects ?? [
          'physics',
          'chemistry',
          'biology',
        ],
      });
    } catch (err) {
      setError(
        err instanceof ApiClientError ? err.message : 'Unable to load school settings.'
      );
    } finally {
      setLoading(false);
    }
  }, []);

  React.useEffect(() => {
    void loadSchool();
  }, [loadSchool]);

  function toggleSubject(subject: LabSubject) {
    setForm((prev) => {
      const exists = prev.enabledSubjects.includes(subject);
      if (exists && prev.enabledSubjects.length === 1) return prev;
      return {
        ...prev,
        enabledSubjects: exists
          ? prev.enabledSubjects.filter((s) => s !== subject)
          : [...prev.enabledSubjects, subject],
      };
    });
  }

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setSaveMessage(null);
    setError(null);
    try {
      const updated = await updateOwnSchoolSettings({
        name: form.name.trim(),
        contactEmail: form.contactEmail.trim(),
        country: form.country.trim() || undefined,
        phone: form.phone.trim() || undefined,
        address: form.address.trim() || undefined,
        description: form.description.trim() || undefined,
        settings: {
          defaultAcademicYear: form.defaultAcademicYear.trim(),
          allowStudentSelfExploration: form.allowStudentSelfExploration,
          requireTeacherApprovalForLateSubmissions:
            form.requireTeacherApprovalForLateSubmissions,
          enabledSubjects: form.enabledSubjects,
        },
      });
      setSchool(updated);
      setSaveMessage('School profile and permitted settings updated.');
    } catch (err) {
      setError(
        err instanceof ApiClientError ? err.message : 'Unable to save school settings.'
      );
    } finally {
      setSaving(false);
    }
  }

  return (
    <SchoolAdminShell
      title="School Settings & Profile"
      subtitle="View your institutional account details and manage permitted school profile and lab settings."
    >
      {loading && !school ? (
        <LoadingState label="Loading school profile..." />
      ) : error && !school ? (
        <ErrorState message={error} onRetry={() => void loadSchool()} />
      ) : school ? (
        <div className="space-y-6">
          {/* Read-Only Account Details (Managed by Platform Admin) */}
          <Card>
            <CardHeader>
              <div className="flex items-center gap-2">
                <Building2 className="h-4 w-4 text-emerald-600" aria-hidden="true" />
                <CardTitle>Institutional Account Details</CardTitle>
              </div>
              <StatusBadge
                tone={school.status === 'active' ? 'healthy' : 'warning'}
                label={school.status}
              />
            </CardHeader>
            <CardContent>
              <dl className="grid grid-cols-2 gap-4 rounded-lg bg-[#F8FBF9] p-4 text-xs sm:grid-cols-4">
                <div>
                  <dt className="text-[#6E7F91]">School Code</dt>
                  <dd className="mt-0.5 font-semibold text-[#1B2838]">{school.code}</dd>
                </div>
                <div>
                  <dt className="text-[#6E7F91]">Subscription Tier</dt>
                  <dd className="mt-0.5 font-semibold capitalize text-[#1B2838]">
                    {school.subscriptionTier}
                  </dd>
                </div>
                <div>
                  <dt className="text-[#6E7F91]">Student Capacity</dt>
                  <dd className="mt-0.5 font-semibold text-[#1B2838]">
                    {school.maxStudents} max
                  </dd>
                </div>
                <div>
                  <dt className="text-[#6E7F91]">Teacher Capacity</dt>
                  <dd className="mt-0.5 font-semibold text-[#1B2838]">
                    {school.maxTeachers} max
                  </dd>
                </div>
              </dl>
            </CardContent>
          </Card>

          <form onSubmit={(e) => void handleSave(e)} className="grid gap-6 lg:grid-cols-2">
            <Card>
              <CardHeader>
                <CardTitle>School Profile</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                {saveMessage && (
                  <div className="rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs text-emerald-800">
                    {saveMessage}
                  </div>
                )}
                {error && (
                  <div className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-800">
                    {error}
                  </div>
                )}

                <div className="space-y-1">
                  <label htmlFor="ss-name" className="block text-xs font-medium text-[#3B4D61]">
                    School Name
                  </label>
                  <input
                    id="ss-name"
                    required
                    value={form.name}
                    onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
                    className="h-9 w-full rounded-lg border border-[#CDDBD2] px-3 text-sm"
                  />
                </div>

                <div className="grid gap-3 sm:grid-cols-2">
                  <div className="space-y-1">
                    <label htmlFor="ss-email" className="block text-xs font-medium text-[#3B4D61]">
                      Contact Email
                    </label>
                    <input
                      id="ss-email"
                      type="email"
                      required
                      value={form.contactEmail}
                      onChange={(e) => setForm((f) => ({ ...f, contactEmail: e.target.value }))}
                      className="h-9 w-full rounded-lg border border-[#CDDBD2] px-3 text-sm"
                    />
                  </div>
                  <div className="space-y-1">
                    <label htmlFor="ss-phone" className="block text-xs font-medium text-[#3B4D61]">
                      Phone
                    </label>
                    <input
                      id="ss-phone"
                      value={form.phone}
                      onChange={(e) => setForm((f) => ({ ...f, phone: e.target.value }))}
                      className="h-9 w-full rounded-lg border border-[#CDDBD2] px-3 text-sm"
                    />
                  </div>
                </div>

                <div className="grid gap-3 sm:grid-cols-2">
                  <div className="space-y-1">
                    <label htmlFor="ss-country" className="block text-xs font-medium text-[#3B4D61]">
                      Country
                    </label>
                    <input
                      id="ss-country"
                      value={form.country}
                      onChange={(e) => setForm((f) => ({ ...f, country: e.target.value }))}
                      className="h-9 w-full rounded-lg border border-[#CDDBD2] px-3 text-sm"
                    />
                  </div>
                  <div className="space-y-1">
                    <label htmlFor="ss-address" className="block text-xs font-medium text-[#3B4D61]">
                      Address
                    </label>
                    <input
                      id="ss-address"
                      value={form.address}
                      onChange={(e) => setForm((f) => ({ ...f, address: e.target.value }))}
                      className="h-9 w-full rounded-lg border border-[#CDDBD2] px-3 text-sm"
                    />
                  </div>
                </div>

                <div className="space-y-1">
                  <label htmlFor="ss-desc" className="block text-xs font-medium text-[#3B4D61]">
                    School Description
                  </label>
                  <textarea
                    id="ss-desc"
                    rows={3}
                    value={form.description}
                    onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))}
                    className="w-full rounded-lg border border-[#CDDBD2] p-2.5 text-sm"
                  />
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <div className="flex items-center gap-2">
                  <SlidersHorizontal className="h-4 w-4 text-[#2E8B68]" aria-hidden="true" />
                  <CardTitle>Permitted School-Level Settings</CardTitle>
                </div>
              </CardHeader>
              <CardContent className="flex flex-col justify-between space-y-4">
                <div className="space-y-4">
                  <div className="space-y-1">
                    <label htmlFor="ss-year" className="block text-xs font-medium text-[#3B4D61]">
                      Default Academic Year
                    </label>
                    <input
                      id="ss-year"
                      required
                      value={form.defaultAcademicYear}
                      onChange={(e) =>
                        setForm((f) => ({ ...f, defaultAcademicYear: e.target.value }))
                      }
                      className="h-9 w-full rounded-lg border border-[#CDDBD2] px-3 text-sm"
                    />
                  </div>

                  <div className="space-y-2">
                    <p className="text-xs font-medium text-[#3B4D61]">
                      Active Laboratory Subjects
                    </p>
                    <div className="flex flex-wrap gap-2.5">
                      {SUBJECTS.map((subj) => (
                        <label
                          key={subj}
                          className="inline-flex items-center gap-2 rounded-lg border border-[#E1EAE4] bg-[#F8FBF9] px-3 py-1.5 text-xs font-medium capitalize text-[#27384B]"
                        >
                          <input
                            type="checkbox"
                            checked={form.enabledSubjects.includes(subj)}
                            onChange={() => toggleSubject(subj)}
                          />
                          {subj}
                        </label>
                      ))}
                    </div>
                  </div>

                  <div className="space-y-2.5 border-t border-[#EDF3EF] pt-3 text-xs">
                    <label className="flex items-center justify-between gap-3">
                      <span className="font-medium text-[#3B4D61]">
                        Allow students to explore unassigned published labs
                      </span>
                      <input
                        type="checkbox"
                        checked={form.allowStudentSelfExploration}
                        onChange={(e) =>
                          setForm((f) => ({
                            ...f,
                            allowStudentSelfExploration: e.target.checked,
                          }))
                        }
                      />
                    </label>

                    <label className="flex items-center justify-between gap-3">
                      <span className="font-medium text-[#3B4D61]">
                        Require teacher approval for late lab submissions
                      </span>
                      <input
                        type="checkbox"
                        checked={form.requireTeacherApprovalForLateSubmissions}
                        onChange={(e) =>
                          setForm((f) => ({
                            ...f,
                            requireTeacherApprovalForLateSubmissions: e.target.checked,
                          }))
                        }
                      />
                    </label>
                  </div>
                </div>

                <div className="flex justify-end border-t border-[#EDF3EF] pt-3">
                  <Button type="submit" size="sm" loading={saving}>
                    <Save className="h-3.5 w-3.5" aria-hidden="true" />
                    Save School Settings
                  </Button>
                </div>
              </CardContent>
            </Card>
          </form>
        </div>
      ) : null}
    </SchoolAdminShell>
  );
}
