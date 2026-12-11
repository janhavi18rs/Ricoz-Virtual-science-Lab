'use client';

import { usePathname, useRouter } from 'next/navigation';
import * as React from 'react';
import { useAuth } from '@/hooks/useAuth';
import { UserRole } from '@/types/api';

interface RoleGuardProps {
  allowedRoles: UserRole[];
  children: React.ReactNode;
}

export function RoleGuard({ allowedRoles, children }: RoleGuardProps) {
  const { user, loading } = useAuth();
  const router = useRouter();
  const pathname = usePathname();

  React.useEffect(() => {
    if (loading) return;

    if (!user) {
      router.replace(`/login?next=${encodeURIComponent(pathname)}`);
      return;
    }

    if (!allowedRoles.includes(user.role)) {
      router.replace('/unauthorized');
    }
  }, [loading, user, allowedRoles, router, pathname]);

  if (loading || !user || !allowedRoles.includes(user.role)) {
    return (
      <div className="vsl-shell-bg flex min-h-dvh items-center justify-center p-6">
        <div className="flex items-center gap-3 rounded-2xl border border-[#E1EAE4] bg-white px-5 py-4 text-sm text-[#4E6073] shadow-[0_4px_20px_-6px_rgba(22,42,35,0.06)]">
          <span
            aria-hidden="true"
            className="h-4 w-4 animate-spin rounded-full border-2 border-[#2E8B68] border-t-transparent"
          />
          <span>Verifying session and role permissions...</span>
        </div>
      </div>
    );
  }

  return <>{children}</>;
}
