'use client';

import { Eye, Pencil, Plus, Search, UserCheck, UserX } from 'lucide-react';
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
  createOrInviteUser,
  fetchSchools,
  fetchUserDetails,
  fetchUsers,
  updateUser,
  updateUserStatus,
} from '@/services/platformAdmin.service';
import {
  AuthUser,
  PaginationMeta,
  SchoolRecord,
  UserRole,
  UserStatus,
} from '@/types/api';
import { ROLE_LABELS } from '@/utils/roleRoutes';

function userStatusTone(status: UserStatus): StatusTone {
  if (status === 'active') return 'healthy';
  if (status === 'invited') return 'warning';
  return 'error';
}

export default function PlatformUsersPage() {
  const [users, setUsers] = React.useState<AuthUser[]>([]);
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
  const [roleFilter, setRoleFilter] = React.useState<UserRole | ''>('');
  const [statusFilter, setStatusFilter] = React.useState<UserStatus | ''>('');
  const [schoolFilter, setSchoolFilter] = React.useState('');
  const [page, setPage] = React.useState(1);

  // Create/Edit Modal
  const [formOpen, setFormOpen] = React.useState(false);
  const [editingUser, setEditingUser] = React.useState<AuthUser | null>(null);
  const [inviteNotice, setInviteNotice] = React.useState<string | null>(null);
  const [formState, setFormState] = React.useState({
    email: '',
    firstName: '',
    lastName: '',
    role: 'student' as UserRole,
    schoolId: '',
    gradeOrSubject: '',
    password: '',
  });
  const [formError, setFormError] = React.useState<string | null>(null);
  const [saving, setSaving] = React.useState(false);

  // User Details Modal
  const [selectedUser, setSelectedUser] = React.useState<AuthUser | null>(null);
  const [detailsOpen, setDetailsOpen] = React.useState(false);

  // Status Confirmation Dialog
  const [statusTarget, setStatusTarget] = React.useState<{
    user: AuthUser;
    nextStatus: 'active' | 'deactivated';
  } | null>(null);
  const [statusUpdating, setStatusUpdating] = React.useState(false);

  React.useEffect(() => {
    fetchSchools({ page: 1, limit: 100 })
      .then((res) => setSchools(res.schools))
      .catch(() => setSchools([]));
  }, []);

  const loadUsers = React.useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetchUsers({
        search: search.trim() || undefined,
        role: roleFilter,
        status: statusFilter,
        schoolId: schoolFilter || undefined,
        page,
        limit: 10,
      });
      setUsers(res.users);
      setMeta(res.meta);
    } catch (err) {
      setError(err instanceof ApiClientError ? err.message : 'Failed to load users.');
    } finally {
      setLoading(false);
    }
  }, [search, roleFilter, statusFilter, schoolFilter, page]);

  React.useEffect(() => {
    void loadUsers();
  }, [loadUsers]);

  function openCreateModal() {
    setEditingUser(null);
    setInviteNotice(null);
    setFormError(null);
    setFormState({
      email: '',
      firstName: '',
      lastName: '',
      role: 'student',
      schoolId: schools[0]?._id ?? '',
      gradeOrSubject: '',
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
      role: u.role,
      schoolId: u.schoolId ?? '',
      gradeOrSubject: u.gradeOrSubject ?? '',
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
        await updateUser(editingUser.id, {
          firstName: formState.firstName.trim(),
          lastName: formState.lastName.trim(),
          role: formState.role,
          schoolId: formState.role === 'platform_admin' ? null : formState.schoolId || null,
          gradeOrSubject: formState.gradeOrSubject.trim() || undefined,
        });
        setFormOpen(false);
      } else {
        const result = await createOrInviteUser({
          email: formState.email.trim(),
          firstName: formState.firstName.trim(),
          lastName: formState.lastName.trim(),
          role: formState.role,
          schoolId: formState.role === 'platform_admin' ? null : formState.schoolId || null,
          gradeOrSubject: formState.gradeOrSubject.trim() || undefined,
          ...(formState.password.trim() ? { password: formState.password.trim() } : {}),
        });
        if (result.inviteToken) {
          setInviteNotice(`User invited! One-time token: ${result.inviteToken}`);
        } else {
          setFormOpen(false);
        }
      }
      await loadUsers();
    } catch (err) {
      setFormError(err instanceof ApiClientError ? err.message : 'Unable to save user.');
    } finally {
      setSaving(false);
    }
  }

  async function openUserDetails(userId: string) {
    setDetailsOpen(true);
    try {
      const detail = await fetchUserDetails(userId);
      setSelectedUser(detail);
    } catch {
      setSelectedUser(null);
    }
  }

  async function handleConfirmStatusChange() {
    if (!statusTarget) return;
    setStatusUpdating(true);
    try {
      await updateUserStatus(statusTarget.user.id, statusTarget.nextStatus);
      setStatusTarget(null);
      await loadUsers();
    } catch (err) {
      setError(err instanceof ApiClientError ? err.message : 'Failed to update user status.');
      setStatusTarget(null);
    } finally {
      setStatusUpdating(false);
    }
  }

  return (
    <PlatformAdminShell
      title="User Management"
      subtitle="Search users across all registered schools, assign permitted roles, and manage account status."
      actions={
        <Button size="sm" onClick={openCreateModal}>
          <Plus className="h-4 w-4" aria-hidden="true" />
          Add / Invite User
        </Button>
      }
    >
      <Card>
        <CardContent className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <div className="relative">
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
              placeholder="Search name or email..."
              aria-label="Search users"
              className="h-9 w-full rounded-lg border border-[#CDDBD2] bg-white pr-3 pl-9 text-sm"
            />
          </div>

          <select
            aria-label="Filter by school"
            value={schoolFilter}
            onChange={(e) => {
              setSchoolFilter(e.target.value);
              setPage(1);
            }}
            className="h-9 rounded-lg border border-[#CDDBD2] bg-white px-3 text-sm"
          >
            <option value="">All Schools</option>
            {schools.map((s) => (
              <option key={s._id} value={s._id}>
                {s.name}
              </option>
            ))}
          </select>

          <select
            aria-label="Filter by role"
            value={roleFilter}
            onChange={(e) => {
              setRoleFilter(e.target.value as UserRole | '');
              setPage(1);
            }}
            className="h-9 rounded-lg border border-[#CDDBD2] bg-white px-3 text-sm"
          >
            <option value="">All Roles</option>
            <option value="student">Student</option>
            <option value="teacher">Teacher</option>
            <option value="school_admin">School Administrator</option>
            <option value="platform_admin">Platform Administrator</option>
          </select>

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
        <LoadingState label="Loading platform users..." />
      ) : error ? (
        <ErrorState message={error} onRetry={() => void loadUsers()} />
      ) : users.length === 0 ? (
        <EmptyState
          title="No matching users"
          description="Adjust your search or role filters, or invite a new user."
        />
      ) : (
        <div className="overflow-hidden rounded-xl border border-[#E1EAE4] bg-white shadow-xs">
          <div tabIndex={0} role="region" aria-label="Platform users table" className="overflow-x-auto">
            <table className="w-full border-collapse text-left text-sm">
              <thead className="border-b border-[#E1EAE4] bg-[#F8FBF9] text-xs font-semibold text-[#4E6073] uppercase">
                <tr>
                  <th className="px-4 py-3">User</th>
                  <th className="px-4 py-3">Role</th>
                  <th className="px-4 py-3">School</th>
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
                    <td className="px-4 py-3 text-xs font-medium text-[#3B4D61]">
                      {ROLE_LABELS[u.role]}
                    </td>
                    <td className="px-4 py-3 text-xs text-[#4E6073]">
                      {u.school?.name ?? (u.role === 'platform_admin' ? 'Global' : '—')}
                    </td>
                    <td className="px-4 py-3">
                      <StatusBadge tone={userStatusTone(u.status)} label={u.status} />
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex flex-wrap justify-end gap-1.5">
                        <Button
                          size="sm"
                          variant="ghost"
                          onClick={() => void openUserDetails(u.id)}
                        >
                          <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                          View
                        </Button>
                        <Button size="sm" variant="outline" onClick={() => openEditModal(u)}>
                          <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                          Edit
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

      {/* Create / Edit User Modal */}
      <Modal
        open={formOpen}
        onClose={() => setFormOpen(false)}
        title={editingUser ? `Edit User: ${editingUser.email}` : 'Add or Invite User'}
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
              <label htmlFor="u-email" className="block text-xs font-medium text-[#3B4D61]">
                Email Address
              </label>
              <input
                id="u-email"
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
              <label htmlFor="u-first" className="block text-xs font-medium text-[#3B4D61]">
                First Name
              </label>
              <input
                id="u-first"
                required
                value={formState.firstName}
                onChange={(e) => setFormState((s) => ({ ...s, firstName: e.target.value }))}
                className="h-9 w-full rounded-lg border border-[#CDDBD2] px-3 text-sm"
              />
            </div>
            <div className="space-y-1">
              <label htmlFor="u-last" className="block text-xs font-medium text-[#3B4D61]">
                Last Name
              </label>
              <input
                id="u-last"
                required
                value={formState.lastName}
                onChange={(e) => setFormState((s) => ({ ...s, lastName: e.target.value }))}
                className="h-9 w-full rounded-lg border border-[#CDDBD2] px-3 text-sm"
              />
            </div>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <div className="space-y-1">
              <label htmlFor="u-role" className="block text-xs font-medium text-[#3B4D61]">
                Role
              </label>
              <select
                id="u-role"
                value={formState.role}
                onChange={(e) => setFormState((s) => ({ ...s, role: e.target.value as UserRole }))}
                className="h-9 w-full rounded-lg border border-[#CDDBD2] bg-white px-2.5 text-sm"
              >
                <option value="student">Student</option>
                <option value="teacher">Teacher</option>
                <option value="school_admin">School Administrator</option>
                <option value="platform_admin">Platform Administrator</option>
              </select>
            </div>

            {formState.role !== 'platform_admin' && (
              <div className="space-y-1">
                <label htmlFor="u-school" className="block text-xs font-medium text-[#3B4D61]">
                  Assigned School
                </label>
                <select
                  id="u-school"
                  required
                  value={formState.schoolId}
                  onChange={(e) => setFormState((s) => ({ ...s, schoolId: e.target.value }))}
                  className="h-9 w-full rounded-lg border border-[#CDDBD2] bg-white px-2.5 text-sm"
                >
                  <option value="">Select school...</option>
                  {schools.map((s) => (
                    <option key={s._id} value={s._id}>
                      {s.name}
                    </option>
                  ))}
                </select>
              </div>
            )}
          </div>

          <div className="space-y-1">
            <label htmlFor="u-grade" className="block text-xs font-medium text-[#3B4D61]">
              Grade / Department (optional)
            </label>
            <input
              id="u-grade"
              value={formState.gradeOrSubject}
              onChange={(e) => setFormState((s) => ({ ...s, gradeOrSubject: e.target.value }))}
              className="h-9 w-full rounded-lg border border-[#CDDBD2] px-3 text-sm"
            />
          </div>

          {!editingUser && (
            <div className="space-y-1">
              <label htmlFor="u-password" className="block text-xs font-medium text-[#3B4D61]">
                Initial Password (leave blank to send an invitation token)
              </label>
              <input
                id="u-password"
                type="password"
                value={formState.password}
                onChange={(e) => setFormState((s) => ({ ...s, password: e.target.value }))}
                placeholder="Optional — min 8 chars, upper, lower, number"
                className="h-9 w-full rounded-lg border border-[#CDDBD2] px-3 text-sm"
              />
            </div>
          )}

          <div className="flex justify-end gap-2 border-t border-[#EDF3EF] pt-3">
            <Button variant="outline" size="sm" onClick={() => setFormOpen(false)}>
              Close
            </Button>
            <Button type="submit" size="sm" loading={saving}>
              {editingUser ? 'Save Changes' : formState.password ? 'Create User' : 'Send Invite'}
            </Button>
          </div>
        </form>
      </Modal>

      {/* User Details Modal */}
      <Modal
        open={detailsOpen}
        onClose={() => setDetailsOpen(false)}
        title={selectedUser ? `${selectedUser.firstName} ${selectedUser.lastName}` : 'User Details'}
        subtitle={selectedUser?.email}
      >
        {selectedUser ? (
          <dl className="grid grid-cols-2 gap-3 rounded-lg bg-[#F8FBF9] p-4 text-xs">
            <div>
              <dt className="text-[#6E7F91]">Role</dt>
              <dd className="mt-0.5 font-medium text-[#1B2838]">
                {ROLE_LABELS[selectedUser.role]}
              </dd>
            </div>
            <div>
              <dt className="text-[#6E7F91]">Status</dt>
              <dd className="mt-0.5">
                <StatusBadge
                  tone={userStatusTone(selectedUser.status)}
                  label={selectedUser.status}
                />
              </dd>
            </div>
            <div>
              <dt className="text-[#6E7F91]">School</dt>
              <dd className="mt-0.5 font-medium text-[#1B2838]">
                {selectedUser.school?.name ?? 'Global Platform'}
              </dd>
            </div>
            <div>
              <dt className="text-[#6E7F91]">Grade / Subject</dt>
              <dd className="mt-0.5 font-medium text-[#1B2838]">
                {selectedUser.gradeOrSubject || '—'}
              </dd>
            </div>
            <div className="col-span-2">
              <dt className="text-[#6E7F91]">Bio</dt>
              <dd className="mt-0.5 text-[#3B4D61]">{selectedUser.bio || 'No bio provided.'}</dd>
            </div>
            <div>
              <dt className="text-[#6E7F91]">Last Login</dt>
              <dd className="mt-0.5 text-[#3B4D61]">
                {selectedUser.lastLoginAt
                  ? new Date(selectedUser.lastLoginAt).toLocaleString()
                  : 'Never'}
              </dd>
            </div>
            <div>
              <dt className="text-[#6E7F91]">Created</dt>
              <dd className="mt-0.5 text-[#3B4D61]">
                {new Date(selectedUser.createdAt).toLocaleDateString()}
              </dd>
            </div>
          </dl>
        ) : (
          <LoadingState label="Loading user details..." />
        )}
      </Modal>

      {/* Confirm Activate/Deactivate */}
      <ConfirmDialog
        open={Boolean(statusTarget)}
        onClose={() => setStatusTarget(null)}
        onConfirm={handleConfirmStatusChange}
        loading={statusUpdating}
        destructive={statusTarget?.nextStatus === 'deactivated'}
        confirmLabel={
          statusTarget?.nextStatus === 'active' ? 'Activate User' : 'Deactivate User'
        }
        title={
          statusTarget?.nextStatus === 'active'
            ? `Activate ${statusTarget?.user.email}?`
            : `Deactivate ${statusTarget?.user.email}?`
        }
        description={
          statusTarget?.nextStatus === 'active'
            ? 'This account will regain access to the Virtual Science Lab platform.'
            : 'Deactivating this account immediately revokes active sessions and blocks sign-in.'
        }
      />
    </PlatformAdminShell>
  );
}
