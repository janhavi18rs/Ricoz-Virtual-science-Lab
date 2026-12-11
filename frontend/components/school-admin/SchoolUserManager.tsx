'use client';

import {
  BookOpen,
  Eye,
  Pencil,
  Plus,
  Search,
  UserCheck,
  UserX,
} from 'lucide-react';
import * as React from 'react';
import { SchoolAdminShell } from '@/components/layout/SchoolAdminShell';
import { Button } from '@/components/ui/Button';
import { Card, CardContent } from '@/components/ui/Card';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import { Modal } from '@/components/ui/Modal';
import { Pagination } from '@/components/ui/Pagination';
import { EmptyState, ErrorState, LoadingState } from '@/components/ui/StateNotice';
import { StatusBadge, StatusTone } from '@/components/ui/StatusBadge';
import { ApiClientError } from '@/services/apiClient';
import {
  assignUserToClasses,
  createOrInviteSchoolUser,
  fetchClasses,
  fetchSchoolUsers,
  fetchUserClassIds,
  updateSchoolUser,
  updateSchoolUserStatus,
} from '@/services/schoolAdmin.service';
import { AuthUser, ClassRecord, PaginationMeta, UserStatus } from '@/types/api';

function userTone(status: UserStatus): StatusTone {
  if (status === 'active') return 'healthy';
  if (status === 'invited') return 'warning';
  return 'error';
}

interface SchoolUserManagerProps {
  role: 'student' | 'teacher';
}

export function SchoolUserManager({ role }: SchoolUserManagerProps) {
  const isStudent = role === 'student';
  const singular = isStudent ? 'Student' : 'Teacher';
  const plural = isStudent ? 'Students' : 'Teachers';

  const [users, setUsers] = React.useState<AuthUser[]>([]);
  const [classes, setClasses] = React.useState<ClassRecord[]>([]);
  const [meta, setMeta] = React.useState<PaginationMeta>({
    page: 1,
    limit: 10,
    total: 0,
    totalPages: 1,
  });
  const [loading, setLoading] = React.useState(true);
  const [error, setError] = React.useState<string | null>(null);

  const [search, setSearch] = React.useState('');
  const [statusFilter, setStatusFilter] = React.useState<UserStatus | ''>('');
  const [page, setPage] = React.useState(1);

  // Add / Edit modal
  const [formOpen, setFormOpen] = React.useState(false);
  const [editingUser, setEditingUser] = React.useState<AuthUser | null>(null);
  const [formState, setFormState] = React.useState({
    email: '',
    firstName: '',
    lastName: '',
    gradeOrSubject: '',
    bio: '',
    password: '',
  });
  const [inviteNotice, setInviteNotice] = React.useState<string | null>(null);
  const [formError, setFormError] = React.useState<string | null>(null);
  const [saving, setSaving] = React.useState(false);

  // Profile modal
  const [profileOpen, setProfileOpen] = React.useState(false);
  const [profileUser, setProfileUser] = React.useState<AuthUser | null>(null);
  const [profileClassIds, setProfileClassIds] = React.useState<string[]>([]);

  // Assign classes modal
  const [assignOpen, setAssignOpen] = React.useState(false);
  const [assignUser, setAssignUser] = React.useState<AuthUser | null>(null);
  const [selectedClassIds, setSelectedClassIds] = React.useState<string[]>([]);
  const [assignSaving, setAssignSaving] = React.useState(false);

  // Confirm status dialog
  const [statusTarget, setStatusTarget] = React.useState<{
    user: AuthUser;
    nextStatus: 'active' | 'deactivated';
  } | null>(null);
  const [statusBusy, setStatusBusy] = React.useState(false);

  const loadUsers = React.useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetchSchoolUsers({
        role,
        search: search.trim() || undefined,
        status: statusFilter,
        page,
        limit: 10,
      });
      setUsers(res.users);
      setMeta(res.meta);
    } catch (err) {
      setError(
        err instanceof ApiClientError ? err.message : `Failed to load ${plural.toLowerCase()}.`
      );
    } finally {
      setLoading(false);
    }
  }, [role, plural, search, statusFilter, page]);

  React.useEffect(() => {
    void loadUsers();
  }, [loadUsers]);

  React.useEffect(() => {
    fetchClasses({ isArchived: 'false', page: 1, limit: 100 })
      .then((res) => setClasses(res.classes))
      .catch(() => setClasses([]));
  }, []);

  function openCreateModal() {
    setEditingUser(null);
    setInviteNotice(null);
    setFormError(null);
    setFormState({
      email: '',
      firstName: '',
      lastName: '',
      gradeOrSubject: '',
      bio: '',
      password: '',
    });
    setFormOpen(true);
  }

  function openEditModal(u: AuthUser) {
    setEditingUser(u);
    setInviteNotice(null);
    setFormError(null);
    setFormState({
      email: u.email,
      firstName: u.firstName,
      lastName: u.lastName,
      gradeOrSubject: u.gradeOrSubject ?? '',
      bio: u.bio ?? '',
      password: '',
    });
    setFormOpen(true);
  }

  async function handleSaveUser(e: React.FormEvent) {
    e.preventDefault();
    setFormError(null);
    setInviteNotice(null);
    setSaving(true);

    try {
      if (editingUser) {
        await updateSchoolUser(editingUser.id, {
          firstName: formState.firstName.trim(),
          lastName: formState.lastName.trim(),
          gradeOrSubject: formState.gradeOrSubject.trim() || undefined,
          bio: formState.bio.trim() || undefined,
        });
        setFormOpen(false);
      } else {
        const res = await createOrInviteSchoolUser({
          email: formState.email.trim(),
          firstName: formState.firstName.trim(),
          lastName: formState.lastName.trim(),
          role,
          gradeOrSubject: formState.gradeOrSubject.trim() || undefined,
          ...(formState.password.trim() ? { password: formState.password.trim() } : {}),
        });
        if (res.inviteToken) {
          setInviteNotice(`${singular} invited! One-time invite token: ${res.inviteToken}`);
        } else {
          setFormOpen(false);
        }
      }
      await loadUsers();
    } catch (err) {
      setFormError(
        err instanceof ApiClientError ? err.message : `Unable to save ${singular.toLowerCase()}.`
      );
    } finally {
      setSaving(false);
    }
  }

  async function openProfileModal(u: AuthUser) {
    setProfileUser(u);
    setProfileClassIds([]);
    setProfileOpen(true);
    try {
      const ids = await fetchUserClassIds(u.id);
      setProfileClassIds(ids);
    } catch {
      setProfileClassIds([]);
    }
  }

  async function openAssignModal(u: AuthUser) {
    setAssignUser(u);
    setSelectedClassIds([]);
    setAssignOpen(true);
    try {
      const ids = await fetchUserClassIds(u.id);
      setSelectedClassIds(ids);
    } catch {
      setSelectedClassIds([]);
    }
  }

  function toggleClassId(id: string) {
    setSelectedClassIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  }

  async function handleSaveClassAssignments() {
    if (!assignUser) return;
    setAssignSaving(true);
    try {
      await assignUserToClasses(assignUser.id, selectedClassIds);
      setAssignOpen(false);
    } catch (err) {
      setError(
        err instanceof ApiClientError ? err.message : 'Failed to update class assignments.'
      );
      setAssignOpen(false);
    } finally {
      setAssignSaving(false);
    }
  }

  async function handleConfirmStatus() {
    if (!statusTarget) return;
    setStatusBusy(true);
    try {
      await updateSchoolUserStatus(statusTarget.user.id, statusTarget.nextStatus);
      setStatusTarget(null);
      await loadUsers();
    } catch (err) {
      setError(err instanceof ApiClientError ? err.message : 'Failed to update account status.');
      setStatusTarget(null);
    } finally {
      setStatusBusy(false);
    }
  }

  return (
    <SchoolAdminShell
      title={`${singular} Management`}
      subtitle={`Add, invite, edit, assign to classes, and manage account status for ${plural.toLowerCase()} in your school.`}
      actions={
        <Button size="sm" onClick={openCreateModal}>
          <Plus className="h-4 w-4" aria-hidden="true" />
          Add / Invite {singular}
        </Button>
      }
    >
      <Card>
        <CardContent className="grid gap-3 sm:grid-cols-3">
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
              placeholder={`Search ${plural.toLowerCase()} by name or email...`}
              aria-label={`Search ${plural.toLowerCase()}`}
              className="h-9 w-full rounded-lg border border-[#CDDBD2] bg-white pr-3 pl-9 text-sm"
            />
          </div>

          <select
            aria-label="Filter by status"
            value={statusFilter}
            onChange={(e) => {
              setStatusFilter(e.target.value as UserStatus | '');
              setPage(1);
            }}
            className="h-9 rounded-lg border border-[#CDDBD2] bg-white px-3 text-sm"
          >
            <option value="">All Statuses</option>
            <option value="active">Active</option>
            <option value="invited">Invited</option>
            <option value="deactivated">Deactivated</option>
          </select>
        </CardContent>
      </Card>

      {loading && users.length === 0 ? (
        <LoadingState label={`Loading school ${plural.toLowerCase()}...`} />
      ) : error ? (
        <ErrorState message={error} onRetry={() => void loadUsers()} />
      ) : users.length === 0 ? (
        <EmptyState
          title={`No ${plural.toLowerCase()} found`}
          description={`Add or invite ${plural.toLowerCase()} to your school or clear search filters.`}
          action={
            <Button size="sm" onClick={openCreateModal}>
              Add / Invite {singular}
            </Button>
          }
        />
      ) : (
        <div className="overflow-hidden rounded-xl border border-[#E1EAE4] bg-white shadow-xs">
          <div
            tabIndex={0}
            role="region"
            aria-label={`School ${plural.toLowerCase()} table`}
            className="overflow-x-auto"
          >
            <table className="w-full border-collapse text-left text-sm">
              <thead className="border-b border-[#E1EAE4] bg-[#F8FBF9] text-xs font-semibold text-[#4E6073] uppercase">
                <tr>
                  <th className="px-4 py-3">{singular}</th>
                  <th className="px-4 py-3">{isStudent ? 'Grade Level' : 'Subject / Dept'}</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#EDF3EF]">
                {users.map((u) => (
                  <tr key={u.id} className="hover:bg-[#F4F8F6]/70">
                    <td className="px-4 py-3">
                      <p className="font-medium text-[#1B2838]">
                        {u.firstName} {u.lastName}
                      </p>
                      <p className="text-xs text-[#6E7F91]">{u.email}</p>
                    </td>
                    <td className="px-4 py-3 text-xs text-[#3B4D61]">
                      {u.gradeOrSubject || '—'}
                    </td>
                    <td className="px-4 py-3">
                      <StatusBadge tone={userTone(u.status)} label={u.status} />
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex flex-wrap justify-end gap-1.5">
                        <Button
                          size="sm"
                          variant="ghost"
                          onClick={() => void openProfileModal(u)}
                        >
                          <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                          Profile
                        </Button>
                        <Button size="sm" variant="outline" onClick={() => openEditModal(u)}>
                          <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                          Edit
                        </Button>
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => void openAssignModal(u)}
                        >
                          <BookOpen className="h-3.5 w-3.5" aria-hidden="true" />
                          Classes
                        </Button>
                        {u.status === 'active' ? (
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() =>
                              setStatusTarget({ user: u, nextStatus: 'deactivated' })
                            }
                          >
                            <UserX className="h-3.5 w-3.5 text-rose-600" aria-hidden="true" />
                            Deactivate
                          </Button>
                        ) : (
                          <Button
                            size="sm"
                            variant="primary"
                            onClick={() => setStatusTarget({ user: u, nextStatus: 'active' })}
                          >
                            <UserCheck className="h-3.5 w-3.5" aria-hidden="true" />
                            Activate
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

      {/* Add / Edit Modal */}
      <Modal
        open={formOpen}
        onClose={() => setFormOpen(false)}
        title={
          editingUser
            ? `Edit ${singular}: ${editingUser.firstName} ${editingUser.lastName}`
            : `Add or Invite ${singular}`
        }
      >
        <form onSubmit={(e) => void handleSaveUser(e)} className="space-y-4">
          {formError && (
            <div className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-800">
              {formError}
            </div>
          )}
          {inviteNotice && (
            <div className="rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs break-all text-emerald-900">
              {inviteNotice}
            </div>
          )}

          {!editingUser && (
            <div className="space-y-1">
              <label htmlFor="su-email" className="block text-xs font-medium text-[#3B4D61]">
                Email Address
              </label>
              <input
                id="su-email"
                type="email"
                required
                value={formState.email}
                onChange={(e) => setFormState((s) => ({ ...s, email: e.target.value }))}
                className="h-9 w-full rounded-lg border border-[#CDDBD2] px-3 text-sm"
              />
            </div>
          )}

          <div className="grid gap-3 sm:grid-cols-2">
            <div className="space-y-1">
              <label htmlFor="su-first" className="block text-xs font-medium text-[#3B4D61]">
                First Name
              </label>
              <input
                id="su-first"
                required
                value={formState.firstName}
                onChange={(e) => setFormState((s) => ({ ...s, firstName: e.target.value }))}
                className="h-9 w-full rounded-lg border border-[#CDDBD2] px-3 text-sm"
              />
            </div>
            <div className="space-y-1">
              <label htmlFor="su-last" className="block text-xs font-medium text-[#3B4D61]">
                Last Name
              </label>
              <input
                id="su-last"
                required
                value={formState.lastName}
                onChange={(e) => setFormState((s) => ({ ...s, lastName: e.target.value }))}
                className="h-9 w-full rounded-lg border border-[#CDDBD2] px-3 text-sm"
              />
            </div>
          </div>

          <div className="space-y-1">
            <label htmlFor="su-grade" className="block text-xs font-medium text-[#3B4D61]">
              {isStudent ? 'Grade Level' : 'Subject / Department'}
            </label>
            <input
              id="su-grade"
              value={formState.gradeOrSubject}
              onChange={(e) => setFormState((s) => ({ ...s, gradeOrSubject: e.target.value }))}
              placeholder={isStudent ? 'e.g. Grade 10' : 'e.g. Physics & Chemistry'}
              className="h-9 w-full rounded-lg border border-[#CDDBD2] px-3 text-sm"
            />
          </div>

          {editingUser ? (
            <div className="space-y-1">
              <label htmlFor="su-bio" className="block text-xs font-medium text-[#3B4D61]">
                Notes / Bio
              </label>
              <textarea
                id="su-bio"
                rows={2}
                value={formState.bio}
                onChange={(e) => setFormState((s) => ({ ...s, bio: e.target.value }))}
                className="w-full rounded-lg border border-[#CDDBD2] p-2.5 text-sm"
              />
            </div>
          ) : (
            <div className="space-y-1">
              <label htmlFor="su-pass" className="block text-xs font-medium text-[#3B4D61]">
                Initial Password (leave blank to generate invite token)
              </label>
              <input
                id="su-pass"
                type="password"
                value={formState.password}
                onChange={(e) => setFormState((s) => ({ ...s, password: e.target.value }))}
                className="h-9 w-full rounded-lg border border-[#CDDBD2] px-3 text-sm"
              />
            </div>
          )}

          <div className="flex justify-end gap-2 border-t border-[#EDF3EF] pt-3">
            <Button variant="outline" size="sm" onClick={() => setFormOpen(false)}>
              Close
            </Button>
            <Button type="submit" size="sm" loading={saving}>
              {editingUser
                ? 'Save Details'
                : formState.password
                  ? `Create ${singular}`
                  : `Send ${singular} Invite`}
            </Button>
          </div>
        </form>
      </Modal>

      {/* Profile View Modal */}
      <Modal
        open={profileOpen}
        onClose={() => setProfileOpen(false)}
        title={profileUser ? `${profileUser.firstName} ${profileUser.lastName}` : `${singular} Profile`}
        subtitle={profileUser?.email}
      >
        {profileUser && (
          <div className="space-y-4">
            <dl className="grid grid-cols-2 gap-3 rounded-lg bg-[#F8FBF9] p-3 text-xs">
              <div>
                <dt className="text-[#6E7F91]">Status</dt>
                <dd className="mt-1">
                  <StatusBadge tone={userTone(profileUser.status)} label={profileUser.status} />
                </dd>
              </div>
              <div>
                <dt className="text-[#6E7F91]">{isStudent ? 'Grade Level' : 'Subject / Dept'}</dt>
                <dd className="mt-1 font-medium text-[#1B2838]">
                  {profileUser.gradeOrSubject || '—'}
                </dd>
              </div>
              <div className="col-span-2">
                <dt className="text-[#6E7F91]">Bio</dt>
                <dd className="mt-1 text-[#3B4D61]">{profileUser.bio || 'No bio provided.'}</dd>
              </div>
            </dl>

            <div>
              <h3 className="mb-2 text-xs font-semibold text-[#4E6073] uppercase">
                Assigned Classes ({profileClassIds.length})
              </h3>
              {profileClassIds.length === 0 ? (
                <p className="text-xs text-[#6E7F91]">Not assigned to any classes yet.</p>
              ) : (
                <ul className="space-y-1.5 text-xs">
                  {classes
                    .filter((c) => profileClassIds.includes(c._id))
                    .map((c) => (
                      <li
                        key={c._id}
                        className="flex items-center justify-between rounded-lg border border-[#E1EAE4] px-3 py-2"
                      >
                        <span className="font-medium text-[#27384B]">{c.name}</span>
                        <span className="capitalize text-[#6E7F91]">
                          {c.subject.replace('_', ' ')} &middot; {c.gradeLevel}
                        </span>
                      </li>
                    ))}
                </ul>
              )}
            </div>
          </div>
        )}
      </Modal>

      {/* Assign to Classes Modal */}
      <Modal
        open={assignOpen}
        onClose={() => setAssignOpen(false)}
        title={`Assign ${singular} to Classes`}
        subtitle={assignUser ? `${assignUser.firstName} ${assignUser.lastName}` : undefined}
      >
        <div className="space-y-4">
          {classes.length === 0 ? (
            <p className="text-xs text-[#6E7F91]">
              No active classes exist in your school yet. Create a class first.
            </p>
          ) : (
            <div className="max-h-64 space-y-2 overflow-y-auto">
              {classes.map((cls) => (
                <label
                  key={cls._id}
                  className="flex items-center justify-between gap-3 rounded-lg border border-[#E1EAE4] px-3 py-2 text-xs hover:bg-[#F4F8F6]"
                >
                  <div>
                    <p className="font-medium text-[#1B2838]">{cls.name}</p>
                    <p className="capitalize text-[#6E7F91]">
                      {cls.subject.replace('_', ' ')} &middot; {cls.gradeLevel}
                    </p>
                  </div>
                  <input
                    type="checkbox"
                    checked={selectedClassIds.includes(cls._id)}
                    onChange={() => toggleClassId(cls._id)}
                  />
                </label>
              ))}
            </div>
          )}

          <div className="flex justify-end gap-2 border-t border-[#EDF3EF] pt-3">
            <Button variant="outline" size="sm" onClick={() => setAssignOpen(false)}>
              Cancel
            </Button>
            <Button size="sm" loading={assignSaving} onClick={() => void handleSaveClassAssignments()}>
              Save Class Assignments
            </Button>
          </div>
        </div>
      </Modal>

      <ConfirmDialog
        open={Boolean(statusTarget)}
        onClose={() => setStatusTarget(null)}
        onConfirm={handleConfirmStatus}
        loading={statusBusy}
        destructive={statusTarget?.nextStatus === 'deactivated'}
        confirmLabel={
          statusTarget?.nextStatus === 'active'
            ? `Activate ${singular}`
            : `Deactivate ${singular}`
        }
        title={
          statusTarget?.nextStatus === 'active'
            ? `Activate ${statusTarget?.user.email}?`
            : `Deactivate ${statusTarget?.user.email}?`
        }
        description={
          statusTarget?.nextStatus === 'active'
            ? `This ${singular.toLowerCase()} account will regain access to your school portal.`
            : `Deactivating immediately revokes active sessions and prevents this ${singular.toLowerCase()} from signing in.`
        }
      />
    </SchoolAdminShell>
  );
}
