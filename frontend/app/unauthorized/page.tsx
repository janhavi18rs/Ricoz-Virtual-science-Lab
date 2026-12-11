'use client';

import { ShieldAlert } from 'lucide-react';
import Link from 'next/link';
import { Card, CardContent, CardFooter, CardHeader, CardTitle } from '@/components/ui/Card';
import { useAuth } from '@/hooks/useAuth';
import { getHomeRouteForRole, ROLE_LABELS } from '@/utils/roleRoutes';

export default function UnauthorizedPage() {
  const { user } = useAuth();

  return (
    <div className="flex min-h-dvh items-center justify-center bg-slate-50 px-4 py-12">
      <div className="w-full max-w-md">
        <Card elevated>
          <CardHeader>
            <div className="flex items-center gap-2.5">
              <span className="flex h-10 w-10 items-center justify-center rounded-lg bg-rose-50 text-rose-700">
                <ShieldAlert className="h-5 w-5" aria-hidden="true" />
              </span>
              <div>
                <CardTitle>403 — Access Denied</CardTitle>
                <p className="text-xs text-slate-500">Role-Based Authorization Enforced</p>
              </div>
            </div>
          </CardHeader>

          <CardContent className="space-y-2">
            <p>
              Your current account does not have permission to view the requested workspace or
              resource.
            </p>
            {user && (
              <p className="rounded-lg bg-slate-50 p-3 text-xs text-slate-700">
                Signed in as <span className="font-medium">{user.email}</span> (
                {ROLE_LABELS[user.role]}).
              </p>
            )}
          </CardContent>

          <CardFooter>
            {user ? (
              <Link
                href={getHomeRouteForRole(user.role)}
                className="inline-flex h-9 items-center rounded-lg bg-sky-600 px-4 text-xs font-medium text-white hover:bg-sky-700"
              >
                Go to Your {ROLE_LABELS[user.role]} Area
              </Link>
            ) : (
              <Link
                href="/login"
                className="inline-flex h-9 items-center rounded-lg bg-sky-600 px-4 text-xs font-medium text-white hover:bg-sky-700"
              >
                Sign In
              </Link>
            )}
            <Link
              href="/"
              className="inline-flex h-9 items-center rounded-lg border border-slate-300 bg-white px-4 text-xs font-medium text-slate-800 hover:bg-slate-50"
            >
              Overview
            </Link>
          </CardFooter>
        </Card>
      </div>
    </div>
  );
}
