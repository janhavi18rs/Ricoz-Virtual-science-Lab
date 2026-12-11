'use client';

import { ShieldAlert } from 'lucide-react';
import Link from 'next/link';
import { Card, CardContent, CardFooter, CardHeader, CardTitle } from '@/components/ui/Card';
import { useAuth } from '@/hooks/useAuth';
import { getHomeRouteForRole, ROLE_LABELS } from '@/utils/roleRoutes';

export default function UnauthorizedPage() {
  const { user } = useAuth();

  return (
    <div className="vsl-shell-bg flex min-h-dvh items-center justify-center px-4 py-12">
      <div className="w-full max-w-md">
        <Card elevated className="overflow-hidden p-0 sm:p-0">
          <CardHeader className="mb-0 border-b border-[#F4CFD5] bg-gradient-to-r from-[#FDF0F2] via-[#FEF8F9] to-white px-6 py-4">
            <div className="flex items-center gap-3">
              <span className="flex h-10 w-10 items-center justify-center rounded-xl border border-[#F4CFD5] bg-white text-[#B84154]">
                <ShieldAlert className="h-5 w-5" aria-hidden="true" />
              </span>
              <div>
                <CardTitle>403 — Access Denied</CardTitle>
                <p className="text-xs text-[#6E7F91]">Role-Based Authorization Enforced</p>
              </div>
            </div>
          </CardHeader>

          <CardContent className="space-y-3 p-6">
            <p>
              Your current account does not have permission to view the requested workspace or
              resource.
            </p>
            {user && (
              <p className="rounded-xl border border-[#E1EAE4] bg-[#F8FBF9] p-3 text-xs text-[#4E6073]">
                Signed in as <span className="font-semibold text-[#1B2838]">{user.email}</span> (
                {ROLE_LABELS[user.role]}).
              </p>
            )}
          </CardContent>

          <CardFooter className="mt-0 bg-[#F8FBF9] px-6 py-3.5">
            {user ? (
              <Link
                href={getHomeRouteForRole(user.role)}
                className="inline-flex h-9 items-center rounded-xl bg-[#2E8B68] px-4 text-xs font-semibold text-white shadow-[0_2px_10px_-2px_rgba(46,139,104,0.38)] hover:bg-[#247154]"
              >
                Go to Your {ROLE_LABELS[user.role]} Area
              </Link>
            ) : (
              <Link
                href="/login"
                className="inline-flex h-9 items-center rounded-xl bg-[#2E8B68] px-4 text-xs font-semibold text-white shadow-[0_2px_10px_-2px_rgba(46,139,104,0.38)] hover:bg-[#247154]"
              >
                Sign In
              </Link>
            )}
            <Link
              href="/"
              className="inline-flex h-9 items-center rounded-xl border border-[#D5E1DA] bg-white px-4 text-xs font-medium text-[#1B2838] hover:bg-[#F5F9F7]"
            >
              Overview
            </Link>
          </CardFooter>
        </Card>
      </div>
    </div>
  );
}
