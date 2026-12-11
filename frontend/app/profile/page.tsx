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
                  <div className="rounded-xl border border-[#CAE2D5] bg-[#EAF5F0] px-3.5 py-2 text-xs text-[#1F644A]">
                    {profileMessage}
                  </div>
                )}
                {profileError && (
                  <div className="rounded-xl border border-[#F4CFD5] bg-[#FDF0F2] px-3.5 py-2 text-xs text-[#9C3244]">
                    {profileError}
                  </div>
                )}

                <div className="grid gap-3 sm:grid-cols-2">
                  <div className="space-y-1">
                    <label htmlFor="firstName" className="block text-xs font-semibold text-[#1B2838]">
                      First Name
                    </label>
                    <input
                      id="firstName"
                      type="text"
                      required
                      value={firstName}
                      onChange={(e) => setFirstName(e.target.value)}
                      className="vsl-input h-9 w-full px-3 text-sm"
                    />
                  </div>
                  <div className="space-y-1">
                    <label htmlFor="lastName" className="block text-xs font-semibold text-[#1B2838]">
                      Last Name
                    </label>
                    <input
                      id="lastName"
                      type="text"
                      required
                      value={lastName}
                      onChange={(e) => setLastName(e.target.value)}
                      className="vsl-input h-9 w-full px-3 text-sm"
                    />
                  </div>
                </div>

                <div className="space-y-1">
                  <label htmlFor="gradeOrSubject" className="block text-xs font-semibold text-[#1B2838]">
                    Grade / Department
                  </label>
                  <input
                    id="gradeOrSubject"
                    type="text"
                    value={gradeOrSubject}
                    onChange={(e) => setGradeOrSubject(e.target.value)}
                    placeholder="e.g. Grade 10 or Physics"
                    className="vsl-input h-9 w-full px-3 text-sm"
                  />
                </div>

                <div className="space-y-1">
                  <label htmlFor="bio" className="block text-xs font-semibold text-[#1B2838]">
                    Bio
                  </label>
                  <textarea
                    id="bio"
                    rows={3}
                    value={bio}
                    onChange={(e) => setBio(e.target.value)}
                    className="vsl-input w-full p-3 text-sm"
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
                <p className="text-xs text-[#6E7F91]">
                  Updating your password revokes existing sessions across devices.
                </p>
              </div>
            </CardHeader>
            <CardContent>
              <form onSubmit={(e) => void handleChangePassword(e)} className="space-y-4">
                {passwordMessage && (
                  <div className="rounded-xl border border-[#CAE2D5] bg-[#EAF5F0] px-3.5 py-2 text-xs text-[#1F644A]">
                    {passwordMessage}
                  </div>
                )}
                {passwordError && (
                  <div className="rounded-xl border border-[#F4CFD5] bg-[#FDF0F2] px-3.5 py-2 text-xs text-[#9C3244]">
                    {passwordError}
                  </div>
                )}

                <div className="space-y-1">
                  <label htmlFor="currentPassword" className="block text-xs font-semibold text-[#1B2838]">
                    Current Password
                  </label>
                  <input
                    id="currentPassword"
                    type="password"
                    required
                    value={currentPassword}
                    onChange={(e) => setCurrentPassword(e.target.value)}
                    className="vsl-input h-9 w-full px-3 text-sm"
                  />
                </div>

                <div className="space-y-1">
                  <label htmlFor="newPassword" className="block text-xs font-semibold text-[#1B2838]">
                    New Password
                  </label>
                  <input
                    id="newPassword"
                    type="password"
                    required
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    placeholder="Min 8 chars, upper, lower, number"
                    className="vsl-input h-9 w-full px-3 text-sm"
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
