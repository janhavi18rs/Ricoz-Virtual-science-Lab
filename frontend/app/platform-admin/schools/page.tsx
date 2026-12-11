'use client';

import { Building2, CheckCircle2, Eye, Pencil, Plus, Search, ShieldOff } from 'lucide-react';
import * as React from 'react';
import { PlatformAdminShell } from '@/components/layout/PlatformAdminShell';
import { Button } from '@/components/ui/Button';
import { Card, CardContent } from '@/components/ui/Card';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import { Modal } from '@/components/ui/Modal';
import { Pagination } from '@/components/ui/Pagination';
import { EmptyState, ErrorState, LoadingState } from '@/components/ui/StateNotice';
import { StatusBadge, StatusTone } from '@/components/ui/StatusBadge';
import { ApiClientError } from '@/services/apiClient';
import {
  createSchool,
  fetchSchoolDetails,
  fetchSchools,
  updateSchool,
  updateSchoolStatus,
} from '@/services/platformAdmin.service';
import {
  PaginationMeta,
  SchoolDetailsResponse,
  SchoolRecord,
  SchoolStatus,
  SubscriptionTier,
} from '@/types/api';
import { ROLE_LABELS } from '@/utils/roleRoutes';

function statusTone(status: SchoolStatus): StatusTone {
  if (status === 'active') return 'healthy';
  if (status === 'pending' || status === 'trial') return 'warning';
  return 'error';
}

export default function PlatformSchoolsPage() {
  const [schools, setSchools] = React.useState<SchoolRecord[]>([]);
  const [meta, setMeta] = React.useState<PaginationMeta>({
    page: 1,
    limit: 10,
    total: 0,
    totalPages: 1,
  });
  const [loading, setLoading] = React.useState(true);
  const [error, setError] = React.useState<string | null>(null);

  const [search, setSearch] = React.useState('');
  const [statusFilter, setStatusFilter] = React.useState<SchoolStatus | ''>('');
  const [tierFilter, setTierFilter] = React.useState<SubscriptionTier | ''>('');
  const [page, setPage] = React.useState(1);

  // Add/Edit modal state
  const [formOpen, setFormOpen] = React.useState(false);
  const [editingSchool, setEditingSchool] = React.useState<SchoolRecord | null>(null);
  const [formState, setFormState] = React.useState({
    name: '',
    code: '',
    contactEmail: '',
    country: '',
    status: 'active' as SchoolStatus,
    subscriptionTier: 'standard' as SubscriptionTier,
    maxStudents: 500,
    maxTeachers: 50,
  });
  const [formError, setFormError] = React.useState<string | null>(null);
  const [saving, setSaving] = React.useState(false);

  // Details modal
  const [detailsOpen, setDetailsOpen] = React.useState(false);
  const [detailsLoading, setDetailsLoading] = React.useState(false);
  const [detailsData, setDetailsData] = React.useState<SchoolDetailsResponse | null>(null);

  // Confirm status dialog
  const [statusTarget, setStatusTarget] = React.useState<{
    school: SchoolRecord;
    nextStatus: SchoolStatus;
  } | null>(null);
  const [statusUpdating, setStatusUpdating] = React.useState(false);

  const loadSchools = React.useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetchSchools({
        search: search.trim() || undefined,
        status: statusFilter,
        subscriptionTier: tierFilter,
        page,
        limit: 10,
      });
      setSchools(res.schools);
      setMeta(res.meta);
    } catch (err) {
      setError(err instanceof ApiClientError ? err.message : 'Failed to load schools.');
    } finally {
      setLoading(false);
    }
  }, [search, statusFilter, tierFilter, page]);

  React.useEffect(() => {
    void loadSchools();
  }, [loadSchools]);

  function openCreateModal() {
    setEditingSchool(null);
    setFormState({
      name: '',
      code: '',
      contactEmail: '',
      country: '',
      status: 'active',
      subscriptionTier: 'standard',
      maxStudents: 500,
      maxTeachers: 50,
    });
    setFormError(null);
    setFormOpen(true);
  }

  function openEditModal(school: SchoolRecord) {
    setEditingSchool(school);
    setFormState({
      name: school.name,
      code: school.code,
      contactEmail: school.contactEmail,
      country: school.country ?? '',
      status: school.status,
      subscriptionTier: school.subscriptionTier,
      maxStudents: school.maxStudents,
      maxTeachers: school.maxTeachers,
    });
    setFormError(null);
    setFormOpen(true);
  }

  async function handleSaveSchool(e: React.FormEvent) {
    e.preventDefault();
    setFormError(null);
    setSaving(true);
    try {
      if (editingSchool) {
        await updateSchool(editingSchool._id, {
          name: formState.name.trim(),
          contactEmail: formState.contactEmail.trim(),
          country: formState.country.trim() || undefined,
          subscriptionTier: formState.subscriptionTier,
          maxStudents: Number(formState.maxStudents),
          maxTeachers: Number(formState.maxTeachers),
        });
      } else {
        await createSchool({
          name: formState.name.trim(),
          code: formState.code.trim().toLowerCase(),
          contactEmail: formState.contactEmail.trim(),
          country: formState.country.trim() || undefined,
          status: formState.status,
          subscriptionTier: formState.subscriptionTier,
          maxStudents: Number(formState.maxStudents),
          maxTeachers: Number(formState.maxTeachers),
        });
      }
      setFormOpen(false);
      await loadSchools();
    } catch (err) {
      setFormError(err instanceof ApiClientError ? err.message : 'Unable to save school.');
    } finally {
      setSaving(false);
    }
  }

  async function openSchoolDetails(schoolId: string) {
    setDetailsOpen(true);
    setDetailsLoading(true);
    setDetailsData(null);
    try {
      const details = await fetchSchoolDetails(schoolId);
      setDetailsData(details);
    } catch {
      setDetailsData(null);
    } finally {
      setDetailsLoading(false);
    }
  }

  async function handleConfirmStatusChange() {
    if (!statusTarget) return;
    setStatusUpdating(true);
    try {
      await updateSchoolStatus(statusTarget.school._id, statusTarget.nextStatus);
      setStatusTarget(null);
      await loadSchools();
    } catch (err) {
      setError(err instanceof ApiClientError ? err.message : 'Failed to update school status.');
      setStatusTarget(null);
    } finally {
      setStatusUpdating(false);
    }
  }

  return (
    <PlatformAdminShell
      title="School Management"
      subtitle="Register schools, edit institutional settings, approve pending accounts, and inspect users."
      actions={
        <Button size="sm" onClick={openCreateModal}>
          <Plus className="h-4 w-4" aria-hidden="true" />
          Add School
        </Button>
      }
    >
      {/* Filters */}
      <Card>
        <CardContent className="grid gap-3 sm:grid-cols-4">
          <div className="relative sm:col-span-2">
            <Search
              className="pointer-events-none absolute top-2.5 left-3 h-4 w-4 text-[#7D8E9E]"
              aria-hidden="true"
            />
            <input
              type="search"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
              placeholder="Search by school name, code, or contact email..."
              aria-label="Search schools"
              className="h-9 w-full rounded-lg border border-[#CDDBD2] bg-white pr-3 pl-9 text-sm text-[#1B2838]"
            />
          </div>

          <select
            aria-label="Filter by status"
            value={statusFilter}
            onChange={(e) => {
              setStatusFilter(e.target.value as SchoolStatus | '');
              setPage(1);
            }}
            className="h-9 rounded-lg border border-[#CDDBD2] bg-white px-3 text-sm text-[#1B2838]"
          >
            <option value="">All Statuses</option>
            <option value="active">Active</option>
            <option value="pending">Pending Approval</option>
            <option value="trial">Trial</option>
            <option value="deactivated">Deactivated</option>
            <option value="suspended">Suspended</option>
          </select>

          <select
            aria-label="Filter by subscription tier"
            value={tierFilter}
            onChange={(e) => {
              setTierFilter(e.target.value as SubscriptionTier | '');
              setPage(1);
            }}
            className="h-9 rounded-lg border border-[#CDDBD2] bg-white px-3 text-sm text-[#1B2838]"
          >
            <option value="">All Tiers</option>
            <option value="free">Free</option>
            <option value="standard">Standard</option>
            <option value="enterprise">Enterprise</option>
          </select>
        </CardContent>
      </Card>

      {/* Schools Table */}
      {loading && schools.length === 0 ? (
        <LoadingState label="Loading registered schools..." />
      ) : error ? (
        <ErrorState message={error} onRetry={() => void loadSchools()} />
      ) : schools.length === 0 ? (
        <EmptyState
          title="No schools found"
          description="Try clearing your search filters or register a new secondary school."
          action={
            <Button size="sm" onClick={openCreateModal}>
              Add School
            </Button>
          }
        />
      ) : (
        <div className="overflow-hidden rounded-xl border border-[#E1EAE4] bg-white shadow-xs">
          <div tabIndex={0} role="region" aria-label="Registered schools table" className="overflow-x-auto">
            <table className="w-full border-collapse text-left text-sm">
              <thead className="border-b border-[#E1EAE4] bg-[#F8FBF9] text-xs font-semibold text-[#4E6073] uppercase">
                <tr>
                  <th className="px-4 py-3">School</th>
                  <th className="px-4 py-3">Tier</th>
                  <th className="px-4 py-3">Users</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#EDF3EF]">
                {schools.map((school) => (
                  <tr key={school._id} className="hover:bg-[#F4F8F6]/70">
                    <td className="px-4 py-3">
                      <p className="font-medium text-[#1B2838]">{school.name}</p>
                      <p className="text-xs text-[#6E7F91]">
                        {school.code} &middot; {school.contactEmail}
                      </p>
                    </td>
                    <td className="px-4 py-3 capitalize text-[#3B4D61]">
                      {school.subscriptionTier}
                    </td>
                    <td className="px-4 py-3 text-xs text-[#4E6073]">
                      {school.studentsCount ?? 0} students &middot; {school.teachersCount ?? 0}{' '}
                      teachers
                    </td>
                    <td className="px-4 py-3">
                      <StatusBadge tone={statusTone(school.status)} label={school.status} />
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex flex-wrap justify-end gap-1.5">
                        <Button
                          size="sm"
                          variant="ghost"
                          onClick={() => void openSchoolDetails(school._id)}
                          aria-label={`View details for ${school.name}`}
                        >
                          <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                          Details
                        </Button>
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => openEditModal(school)}
                        >
                          <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                          Edit
                        </Button>
                        {school.status !== 'active' ? (
                          <Button
                            size="sm"
                            variant="primary"
                            onClick={() =>
                              setStatusTarget({ school, nextStatus: 'active' })
                            }
                          >
                            <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                            Approve
                          </Button>
                        ) : (
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() =>
                              setStatusTarget({ school, nextStatus: 'deactivated' })
                            }
                          >
                            <ShieldOff className="h-3.5 w-3.5 text-rose-600" aria-hidden="true" />
                            Deactivate
                          </Button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <Pagination meta={meta} onPageChange={setPage} />
        </div>
      )}

      {/* Add / Edit School Modal */}
      <Modal
        open={formOpen}
        onClose={() => setFormOpen(false)}
        title={editingSchool ? `Edit School: ${editingSchool.name}` : 'Register New School'}
      >
        <form onSubmit={(e) => void handleSaveSchool(e)} className="space-y-4">
          {formError && (
            <div className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-800">
              {formError}
            </div>
          )}

          <div className="space-y-1">
            <label htmlFor="school-name" className="block text-xs font-medium text-[#3B4D61]">
              School Name
            </label>
            <input
              id="school-name"
              required
              value={formState.name}
              onChange={(e) => setFormState((s) => ({ ...s, name: e.target.value }))}
              className="h-9 w-full rounded-lg border border-[#CDDBD2] px-3 text-sm"
            />
          </div>

          {!editingSchool && (
            <div className="space-y-1">
              <label htmlFor="school-code" className="block text-xs font-medium text-[#3B4D61]">
                School Code (slug)
              </label>
              <input
                id="school-code"
                required
                value={formState.code}
                onChange={(e) => setFormState((s) => ({ ...s, code: e.target.value }))}
                placeholder="e.g. oakridge-high"
                className="h-9 w-full rounded-lg border border-[#CDDBD2] px-3 text-sm"
              />
            </div>
          )}

          <div className="grid gap-3 sm:grid-cols-2">
            <div className="space-y-1">
              <label htmlFor="school-email" className="block text-xs font-medium text-[#3B4D61]">
                Contact Email
              </label>
              <input
                id="school-email"
                type="email"
                required
                value={formState.contactEmail}
                onChange={(e) => setFormState((s) => ({ ...s, contactEmail: e.target.value }))}
                className="h-9 w-full rounded-lg border border-[#CDDBD2] px-3 text-sm"
              />
            </div>

            <div className="space-y-1">
              <label htmlFor="school-country" className="block text-xs font-medium text-[#3B4D61]">
                Country
              </label>
              <input
                id="school-country"
                value={formState.country}
                onChange={(e) => setFormState((s) => ({ ...s, country: e.target.value }))}
                className="h-9 w-full rounded-lg border border-[#CDDBD2] px-3 text-sm"
              />
            </div>
          </div>

          <div className="grid gap-3 sm:grid-cols-3">
            <div className="space-y-1">
              <label htmlFor="school-tier" className="block text-xs font-medium text-[#3B4D61]">
                Tier
              </label>
              <select
                id="school-tier"
                value={formState.subscriptionTier}
                onChange={(e) =>
                  setFormState((s) => ({
                    ...s,
                    subscriptionTier: e.target.value as SubscriptionTier,
                  }))
                }
                className="h-9 w-full rounded-lg border border-[#CDDBD2] bg-white px-2.5 text-sm"
              >
                <option value="free">Free</option>
                <option value="standard">Standard</option>
                <option value="enterprise">Enterprise</option>
              </select>
            </div>

            <div className="space-y-1">
              <label htmlFor="school-max-students" className="block text-xs font-medium text-[#3B4D61]">
                Max Students
              </label>
              <input
                id="school-max-students"
                type="number"
                min={1}
                value={formState.maxStudents}
                onChange={(e) =>
                  setFormState((s) => ({ ...s, maxStudents: Number(e.target.value) }))
                }
                className="h-9 w-full rounded-lg border border-[#CDDBD2] px-3 text-sm"
              />
            </div>

            <div className="space-y-1">
              <label htmlFor="school-max-teachers" className="block text-xs font-medium text-[#3B4D61]">
                Max Teachers
              </label>
              <input
                id="school-max-teachers"
                type="number"
                min={1}
                value={formState.maxTeachers}
                onChange={(e) =>
                  setFormState((s) => ({ ...s, maxTeachers: Number(e.target.value) }))
                }
                className="h-9 w-full rounded-lg border border-[#CDDBD2] px-3 text-sm"
              />
            </div>
          </div>

          <div className="flex justify-end gap-2 border-t border-[#EDF3EF] pt-3">
            <Button variant="outline" size="sm" onClick={() => setFormOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" size="sm" loading={saving}>
              {editingSchool ? 'Save Changes' : 'Create School'}
            </Button>
          </div>
        </form>
      </Modal>

      {/* School Details & Associated Users Modal */}
      <Modal
        open={detailsOpen}
        onClose={() => setDetailsOpen(false)}
        title={detailsData?.school.name ?? 'School Details'}
        subtitle={detailsData?.school.code}
        maxWidthClass="max-w-2xl"
      >
        {detailsLoading ? (
          <LoadingState label="Loading school details and users..." />
        ) : !detailsData ? (
          <ErrorState message="Unable to retrieve school details." />
        ) : (
          <div className="space-y-4">
            <dl className="grid grid-cols-2 gap-3 rounded-lg bg-[#F8FBF9] p-3 text-xs sm:grid-cols-4">
              <div>
                <dt className="text-[#6E7F91]">Status</dt>
                <dd className="mt-1">
                  <StatusBadge
                    tone={statusTone(detailsData.school.status)}
                    label={detailsData.school.status}
                  />
                </dd>
              </div>
              <div>
                <dt className="text-[#6E7F91]">Students</dt>
                <dd className="mt-1 font-semibold text-[#1B2838]">
                  {detailsData.stats.studentsCount} / {detailsData.school.maxStudents}
                </dd>
              </div>
              <div>
                <dt className="text-[#6E7F91]">Teachers</dt>
                <dd className="mt-1 font-semibold text-[#1B2838]">
                  {detailsData.stats.teachersCount} / {detailsData.school.maxTeachers}
                </dd>
              </div>
              <div>
                <dt className="text-[#6E7F91]">Lab Completions</dt>
                <dd className="mt-1 font-semibold text-[#1B2838]">
                  {detailsData.stats.completedSubmissions} / {detailsData.stats.totalSubmissions}
                </dd>
              </div>
            </dl>

            <div>
              <h3 className="mb-2 flex items-center gap-1.5 text-xs font-semibold tracking-wider text-[#6E7F91] uppercase">
                <Building2 className="h-3.5 w-3.5" aria-hidden="true" />
                Associated Users ({detailsData.users.length})
              </h3>
              {detailsData.users.length === 0 ? (
                <p className="rounded-lg border border-dashed border-[#E1EAE4] p-4 text-center text-xs text-[#6E7F91]">
                  No users associated with this school yet.
                </p>
              ) : (
                <div className="max-h-64 overflow-y-auto rounded-lg border border-[#E1EAE4]">
                  <table className="w-full text-left text-xs">
                    <thead className="sticky top-0 border-b border-[#E1EAE4] bg-[#F8FBF9] text-[#4E6073]">
                      <tr>
                        <th className="px-3 py-2">Name</th>
                        <th className="px-3 py-2">Role</th>
                        <th className="px-3 py-2">Status</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#EDF3EF]">
                      {detailsData.users.map((u) => (
                        <tr key={u.id}>
                          <td className="px-3 py-2">
                            <p className="font-medium text-[#1B2838]">
                              {u.firstName} {u.lastName}
                            </p>
                            <p className="text-[#6E7F91]">{u.email}</p>
                          </td>
                          <td className="px-3 py-2">{ROLE_LABELS[u.role]}</td>
                          <td className="px-3 py-2">
                            <StatusBadge
                              tone={
                                u.status === 'active'
                                  ? 'healthy'
                                  : u.status === 'invited'
                                    ? 'warning'
                                    : 'error'
                              }
                              label={u.status}
                            />
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </div>
        )}
      </Modal>

      {/* Approve / Deactivate Confirmation Dialog */}
      <ConfirmDialog
        open={Boolean(statusTarget)}
        onClose={() => setStatusTarget(null)}
        onConfirm={handleConfirmStatusChange}
        loading={statusUpdating}
        destructive={statusTarget?.nextStatus === 'deactivated'}
        confirmLabel={statusTarget?.nextStatus === 'active' ? 'Approve School' : 'Deactivate School'}
        title={
          statusTarget?.nextStatus === 'active'
            ? `Approve ${statusTarget?.school.name}?`
            : `Deactivate ${statusTarget?.school.name}?`
        }
        description={
          statusTarget?.nextStatus === 'active'
            ? 'Approving this school allows its administrators, teachers, and students to sign in immediately.'
            : 'Deactivating this school immediately blocks all teachers, students, and school administrators in this institution from accessing the platform.'
        }
      />
    </PlatformAdminShell>
  );
}
