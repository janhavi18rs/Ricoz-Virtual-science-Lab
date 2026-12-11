'use client';

import { useRouter } from 'next/navigation';
import * as React from 'react';
import { RoleGuard } from '@/components/auth/RoleGuard';
import { AppShell } from '@/components/layout/AppShell';
import { Button } from '@/components/ui/Button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/Card';
import { useAuth } from '@/hooks/useAuth';
import { ApiClientError } from '@/services/apiClient';
import { changePasswordRequest, updateOwnProfileRequest } from '@/services/auth.service';
import { ROLE_LABELS } from '@/utils/roleRoutes';

export default function ProfilePage() {
  const router = useRouter();
  const { user, setUser, logout } = useAuth();

  const [firstName, setFirstName] = React.useState('');
  const [lastName, setLastName] = React.useState('');
  const [gradeOrSubject, setGradeOrSubject] = React.useState('');
  const [bio, setBio] = React.useState('');
  const [profileMessage, setProfileMessage] = React.useState<string | null>(null);
  const [profileError, setProfileError] = React.useState<string | null>(null);
  const [savingProfile, setSavingProfile] = React.useState(false);

  const [currentPassword, setCurrentPassword] = React.useState('');
  const [newPassword, setNewPassword] = React.useState('');
  const [passwordMessage, setPasswordMessage] = React.useState<string | null>(null);
  const [passwordError, setPasswordError] = React.useState<string | null>(null);
  const [savingPassword, setSavingPassword] = React.useState(false);

  React.useEffect(() => {
    if (!user) return;
    setFirstName(user.firstName);
    setLastName(user.lastName);
    setGradeOrSubject(user.gradeOrSubject ?? '');
    setBio(user.bio ?? '');
  }, [user]);

  async function handleSaveProfile(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setProfileMessage(null);
    setProfileError(null);
    setSavingProfile(true);

    try {
      const updated = await updateOwnProfileRequest({
        firstName: firstName.trim(),
        lastName: lastName.trim(),
        gradeOrSubject: gradeOrSubject.trim(),
        bio: bio.trim(),
      });
      setUser(updated);
      setProfileMessage('Profile details updated successfully.');
    } catch (err) {
      setProfileError(err instanceof ApiClientError ? err.message : 'Failed to update profile.');
    } finally {
      setSavingProfile(false);
    }
  }

  async function handleChangePassword(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setPasswordMessage(null);
    setPasswordError(null);
    setSavingPassword(true);

    try {
      await changePasswordRequest(currentPassword, newPassword);
      setPasswordMessage('Password changed. Redirecting to sign in...');
      await logout();
      router.replace('/login');
    } catch (err) {
      setPasswordError(
        err instanceof ApiClientError ? err.message : 'Failed to update password.'
      );
    } finally {
      setSavingPassword(false);
    }
  }

  return (
    <RoleGuard allowedRoles={['student', 'teacher', 'school_admin', 'platform_admin']}>
      <AppShell
        pageTitle="Profile &amp; Account Security"
        pageSubtitle="Manage your permitted profile fields and update your password."
      >
        <div className="grid gap-6 md:grid-cols-2">
          <Card>
            <CardHeader>
              <div>
                <CardTitle>Personal Information</CardTitle>
                <p className="text-xs text-slate-500">
                  Role ({user ? ROLE_LABELS[user.role] : '—'}) and school assignment are managed by
                  administrators.
                </p>
              </div>
            </CardHeader>
            <CardContent>
              <form onSubmit={(e) => void handleSaveProfile(e)} className="space-y-4">
                {profileMessage && (
                  <div className="rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs text-emerald-800">
                    {profileMessage}
                  </div>
                )}
                {profileError && (
                  <div className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-800">
                    {profileError}
                  </div>
                )}

                <div className="grid gap-3 sm:grid-cols-2">
                  <div className="space-y-1">
                    <label htmlFor="firstName" className="block text-xs font-medium text-slate-700">
                      First Name
                    </label>
                    <input
                      id="firstName"
                      type="text"
                      required
                      value={firstName}
                      onChange={(e) => setFirstName(e.target.value)}
                      className="h-9 w-full rounded-lg border border-slate-300 px-3 text-sm text-slate-900"
                    />
                  </div>
                  <div className="space-y-1">
                    <label htmlFor="lastName" className="block text-xs font-medium text-slate-700">
                      Last Name
                    </label>
                    <input
                      id="lastName"
                      type="text"
                      required
                      value={lastName}
                      onChange={(e) => setLastName(e.target.value)}
                      className="h-9 w-full rounded-lg border border-slate-300 px-3 text-sm text-slate-900"
                    />
                  </div>
                </div>

                <div className="space-y-1">
                  <label htmlFor="gradeOrSubject" className="block text-xs font-medium text-slate-700">
                    Grade / Department
                  </label>
                  <input
                    id="gradeOrSubject"
                    type="text"
                    value={gradeOrSubject}
                    onChange={(e) => setGradeOrSubject(e.target.value)}
                    placeholder="e.g. Grade 10 or Physics"
                    className="h-9 w-full rounded-lg border border-slate-300 px-3 text-sm text-slate-900"
                  />
                </div>

                <div className="space-y-1">
                  <label htmlFor="bio" className="block text-xs font-medium text-slate-700">
                    Bio
                  </label>
                  <textarea
                    id="bio"
                    rows={3}
                    value={bio}
                    onChange={(e) => setBio(e.target.value)}
                    className="w-full rounded-lg border border-slate-300 p-3 text-sm text-slate-900"
                  />
                </div>

                <Button type="submit" size="sm" loading={savingProfile}>
                  Save Profile
                </Button>
              </form>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <div>
                <CardTitle>Change Password</CardTitle>
                <p className="text-xs text-slate-500">
                  Updating your password revokes existing sessions across devices.
                </p>
              </div>
            </CardHeader>
            <CardContent>
              <form onSubmit={(e) => void handleChangePassword(e)} className="space-y-4">
                {passwordMessage && (
                  <div className="rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs text-emerald-800">
                    {passwordMessage}
                  </div>
                )}
                {passwordError && (
                  <div className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-800">
                    {passwordError}
                  </div>
                )}

                <div className="space-y-1">
                  <label htmlFor="currentPassword" className="block text-xs font-medium text-slate-700">
                    Current Password
                  </label>
                  <input
                    id="currentPassword"
                    type="password"
                    required
                    value={currentPassword}
                    onChange={(e) => setCurrentPassword(e.target.value)}
                    className="h-9 w-full rounded-lg border border-slate-300 px-3 text-sm text-slate-900"
                  />
                </div>

                <div className="space-y-1">
                  <label htmlFor="newPassword" className="block text-xs font-medium text-slate-700">
                    New Password
                  </label>
                  <input
                    id="newPassword"
                    type="password"
                    required
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    placeholder="Min 8 chars, upper, lower, number"
                    className="h-9 w-full rounded-lg border border-slate-300 px-3 text-sm text-slate-900"
                  />
                </div>

                <Button type="submit" size="sm" variant="secondary" loading={savingPassword}>
                  Update Password
                </Button>
              </form>
            </CardContent>
          </Card>
        </div>
      </AppShell>
    </RoleGuard>
  );
}
