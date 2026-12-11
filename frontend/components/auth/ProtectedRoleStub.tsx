'use client';

import { ShieldCheck } from 'lucide-react';
import Link from 'next/link';
import * as React from 'react';
import { RoleGuard } from '@/components/auth/RoleGuard';
import { AppShell } from '@/components/layout/AppShell';
import { Card, CardContent, CardFooter, CardHeader, CardTitle } from '@/components/ui/Card';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { useAuth } from '@/hooks/useAuth';
import { verifyRoleScopeApi } from '@/services/auth.service';
import { UserRole } from '@/types/api';
import { ROLE_LABELS } from '@/utils/roleRoutes';

interface ProtectedRoleStubProps {
  requiredRole: UserRole;
  scopeSegment: 'student' | 'teacher' | 'school-admin' | 'platform-admin';
  title: string;
  subtitle: string;
}

export function ProtectedRoleStub({
  requiredRole,
  scopeSegment,
  title,
  subtitle,
}: ProtectedRoleStubProps) {
  const { user } = useAuth();
  const [apiCheck, setApiCheck] = React.useState<{
    status: 'checking' | 'verified' | 'error';
    message: string;
  }>({ status: 'checking', message: 'Verifying API authorization...' });

  React.useEffect(() => {
    if (!user || user.role !== requiredRole) return;

    let cancelled = false;
    verifyRoleScopeApi(scopeSegment)
      .then((res) => {
        if (!cancelled) {
          setApiCheck({
            status: 'verified',
            message: `Backend verified scope "${res.scope}" for role "${res.role}".`,
          });
        }
      })
      .catch((err) => {
        if (!cancelled) {
          setApiCheck({
            status: 'error',
            message: err instanceof Error ? err.message : 'Authorization check failed',
          });
        }
      });

    return () => {
      cancelled = true;
    };
  }, [user, requiredRole, scopeSegment]);

  return (
    <RoleGuard allowedRoles={[requiredRole]}>
      <AppShell pageTitle={title} pageSubtitle={subtitle}>
        <Card>
          <CardHeader>
            <div className="flex items-center gap-2.5">
              <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-emerald-50 text-emerald-700">
                <ShieldCheck className="h-5 w-5" aria-hidden="true" />
              </span>
              <div>
                <CardTitle>Authenticated &amp; Authorized Area</CardTitle>
                <p className="text-xs text-[#6E7F91]">
                  Protected route stub — full role dashboard will be built after auth testing.
                </p>
              </div>
            </div>
            <StatusBadge
              tone={
                apiCheck.status === 'verified'
                  ? 'healthy'
                  : apiCheck.status === 'error'
                    ? 'error'
                    : 'neutral'
              }
              label={
                apiCheck.status === 'verified'
                  ? 'RBAC Verified'
                  : apiCheck.status === 'error'
                    ? 'RBAC Failed'
                    : 'Verifying...'
              }
            />
          </CardHeader>

          <CardContent className="space-y-3">
            <dl className="grid gap-3 rounded-lg bg-[#F8FBF9] p-4 text-xs sm:grid-cols-3">
              <div>
                <dt className="text-[#6E7F91]">Signed-in User</dt>
                <dd className="mt-0.5 font-medium text-[#1B2838]">
                  {user?.firstName} {user?.lastName}
                </dd>
              </div>
              <div>
                <dt className="text-[#6E7F91]">Role</dt>
                <dd className="mt-0.5 font-medium text-[#1B2838]">
                  {user ? ROLE_LABELS[user.role] : '—'}
                </dd>
              </div>
              <div>
                <dt className="text-[#6E7F91]">School Scope</dt>
                <dd className="mt-0.5 font-medium text-[#1B2838]">
                  {user?.school?.name ?? (user?.role === 'platform_admin' ? 'All Schools (Global)' : '—')}
                </dd>
              </div>
            </dl>
            <p className="text-xs text-[#4E6073]">{apiCheck.message}</p>
          </CardContent>

          <CardFooter>
            <Link
              href="/profile"
              className="inline-flex h-8 items-center rounded-lg border border-[#CDDBD2] bg-white px-3 text-xs font-medium text-[#27384B] hover:bg-[#F4F8F6]"
            >
              Manage Profile &amp; Password
            </Link>
          </CardFooter>
        </Card>
      </AppShell>
    </RoleGuard>
  );
}
