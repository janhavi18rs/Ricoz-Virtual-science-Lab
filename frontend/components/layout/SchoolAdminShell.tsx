'use client';

import {
  BarChart3,
  BookOpen,
  Building2,
  GraduationCap,
  LayoutDashboard,
  LogOut,
  Menu,
  Settings,
  UserCircle2,
  Users,
  X,
} from 'lucide-react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import * as React from 'react';
import { RoleGuard } from '@/components/auth/RoleGuard';
import { Button } from '@/components/ui/Button';
import { useAuth } from '@/hooks/useAuth';
import { cn } from '@/utils/cn';

const SCHOOL_NAV = [
  { href: '/school-admin', label: 'School Dashboard', icon: LayoutDashboard },
  { href: '/school-admin/students', label: 'Students', icon: GraduationCap },
  { href: '/school-admin/teachers', label: 'Teachers', icon: Users },
  { href: '/school-admin/classes', label: 'Classes', icon: BookOpen },
  { href: '/school-admin/reports', label: 'School Reports', icon: BarChart3 },
  { href: '/school-admin/settings', label: 'School Settings', icon: Settings },
];

interface SchoolAdminShellProps {
  title: string;
  subtitle?: string;
  actions?: React.ReactNode;
  children: React.ReactNode;
}

export function SchoolAdminShell({
  title,
  subtitle,
  actions,
  children,
}: SchoolAdminShellProps) {
  const pathname = usePathname();
  const router = useRouter();
  const { user, logout } = useAuth();
  const [sidebarOpen, setSidebarOpen] = React.useState(false);

  async function handleLogout() {
    await logout();
    router.push('/login');
  }

  return (
    <RoleGuard allowedRoles={['school_admin']}>
      <div className="min-h-dvh bg-slate-50 text-slate-900">
        <header className="sticky top-0 z-30 border-b border-slate-200 bg-white/95 backdrop-blur-xs">
          <div className="mx-auto flex h-16 max-w-[1400px] items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => setSidebarOpen((prev) => !prev)}
                aria-expanded={sidebarOpen}
                aria-controls="school-admin-nav"
                aria-label={sidebarOpen ? 'Close school sidebar' : 'Open school sidebar'}
                className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 text-slate-700 hover:bg-slate-100 lg:hidden"
              >
                {sidebarOpen ? (
                  <X className="h-5 w-5" aria-hidden="true" />
                ) : (
                  <Menu className="h-5 w-5" aria-hidden="true" />
                )}
              </button>

              <Link href="/school-admin" className="flex items-center gap-2.5 font-semibold">
                <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-emerald-600 text-white shadow-xs">
                  <Building2 className="h-5 w-5" aria-hidden="true" />
                </span>
                <span className="flex flex-col leading-tight">
                  <span className="text-sm sm:text-base text-slate-900">
                    {user?.school?.name || 'School Administration'}
                  </span>
                  <span className="text-[11px] font-normal text-slate-500">
                    Virtual Science Lab &middot; School Portal
                  </span>
                </span>
              </Link>
            </div>

            <div className="flex items-center gap-2.5">
              {user && (
                <span className="hidden items-center gap-1.5 rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1 text-xs font-medium text-emerald-800 sm:inline-flex">
                  {user.firstName} {user.lastName}
                </span>
              )}
              <Link
                href="/profile"
                className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-2.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
              >
                <UserCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                <span className="hidden sm:inline">Profile</span>
              </Link>
              <Button size="sm" variant="outline" onClick={() => void handleLogout()}>
                <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
                <span className="hidden sm:inline">Sign Out</span>
              </Button>
            </div>
          </div>
        </header>

        <div className="mx-auto grid max-w-[1400px] grid-cols-1 gap-6 px-4 py-6 sm:px-6 lg:grid-cols-[240px_minmax(0,1fr)] lg:px-8">
          <aside
            id="school-admin-nav"
            className={cn('lg:block', sidebarOpen ? 'block' : 'hidden')}
          >
            <nav
              aria-label="School Administrator Navigation"
              className="sticky top-22 space-y-4 rounded-xl border border-slate-200 bg-white p-3 shadow-xs"
            >
              <p className="px-2.5 pt-1 text-[11px] font-semibold tracking-wider text-slate-400 uppercase">
                School Management
              </p>
              <ul className="space-y-1">
                {SCHOOL_NAV.map((item) => {
                  const Icon = item.icon;
                  const active = pathname === item.href;

                  return (
                    <li key={item.href}>
                      <Link
                        href={item.href}
                        aria-current={active ? 'page' : undefined}
                        onClick={() => setSidebarOpen(false)}
                        className={cn(
                          'flex items-center gap-2.5 rounded-lg px-3 py-2 text-sm font-medium transition-colors',
                          'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-600',
                          active
                            ? 'border border-emerald-200 bg-emerald-50 text-emerald-800'
                            : 'text-slate-700 hover:bg-slate-100'
                        )}
                      >
                        <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                        <span>{item.label}</span>
                      </Link>
                    </li>
                  );
                })}
              </ul>
            </nav>
          </aside>

          <main className="min-w-0 space-y-6">
            <div className="flex flex-wrap items-start justify-between gap-4 border-b border-slate-200 pb-4">
              <div>
                <h1 className="text-2xl font-bold tracking-tight text-slate-900">{title}</h1>
                {subtitle && <p className="mt-1 text-sm text-slate-600">{subtitle}</p>}
              </div>
              {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
            </div>
            {children}
          </main>
        </div>
      </div>
    </RoleGuard>
  );
}
