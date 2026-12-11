'use client';

import {
  Activity,
  BookOpen,
  ClipboardCheck,
  ClipboardList,
  FlaskConical,
  GraduationCap,
  LayoutDashboard,
  LogOut,
  Menu,
  UserCircle2,
  X,
} from 'lucide-react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import * as React from 'react';
import { RoleGuard } from '@/components/auth/RoleGuard';
import { Button } from '@/components/ui/Button';
import { HeroAtomWatermark, SidebarScienceIllustration } from '@/components/ui/ScienceDecor';
import { useAuth } from '@/hooks/useAuth';
import { cn } from '@/utils/cn';

const TEACHER_NAV = [
  { href: '/teacher', label: 'Dashboard', icon: LayoutDashboard },
  { href: '/teacher/classes', label: 'Classes & Students', icon: BookOpen },
  { href: '/teacher/experiments', label: 'Experiment Catalogue', icon: FlaskConical },
  { href: '/teacher/assignments', label: 'Assignments', icon: ClipboardList },
  { href: '/teacher/progress', label: 'Student Progress', icon: Activity },
  { href: '/teacher/submissions', label: 'Submission Review', icon: ClipboardCheck },
];

interface TeacherShellProps {
  title: string;
  subtitle?: string;
  actions?: React.ReactNode;
  children: React.ReactNode;
}

export function TeacherShell({
  title,
  subtitle,
  actions,
  children,
}: TeacherShellProps) {
  const pathname = usePathname();
  const router = useRouter();
  const { user, logout } = useAuth();
  const [sidebarOpen, setSidebarOpen] = React.useState(false);

  async function handleLogout() {
    await logout();
    router.push('/login');
  }

  return (
    <RoleGuard allowedRoles={['teacher']}>
      <div className="vsl-shell-bg min-h-dvh text-[#1B2838]">
        <header className="sticky top-0 z-30 border-b border-[#E1EAE4] bg-white/90 backdrop-blur-sm">
          <div className="mx-auto flex h-16 max-w-[1400px] items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => setSidebarOpen((prev) => !prev)}
                aria-expanded={sidebarOpen}
                aria-controls="teacher-nav"
                aria-label={sidebarOpen ? 'Close teacher sidebar' : 'Open teacher sidebar'}
                className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-[#DCE6DF] bg-white text-[#4E6073] hover:bg-[#F0EFFA] hover:text-[#464373] focus-visible:outline-2 focus-visible:outline-[#555288] lg:hidden"
              >
                {sidebarOpen ? (
                  <X className="h-5 w-5" aria-hidden="true" />
                ) : (
                  <Menu className="h-5 w-5" aria-hidden="true" />
                )}
              </button>

              <Link
                href="/teacher"
                className="flex items-center gap-3 font-semibold focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#555288]"
              >
                <span className="flex h-10 w-10 items-center justify-center rounded-xl border border-[#DBD8F2] bg-[#F0EFFA] text-[#555288] shadow-[0_2px_8px_-2px_rgba(85,82,136,0.2)]">
                  <GraduationCap className="h-5 w-5" aria-hidden="true" />
                </span>
                <span className="flex flex-col leading-tight">
                  <span className="text-sm font-bold text-[#1B2838] sm:text-base">
                    {user?.school?.name || 'Teacher Workspace'}
                  </span>
                  <span className="text-[11px] font-medium text-[#6E7F91]">
                    Virtual Science Lab &middot; Educator Portal
                  </span>
                </span>
              </Link>
            </div>

            <div className="flex items-center gap-2.5">
              {user && (
                <span className="hidden items-center gap-1.5 rounded-full border border-[#DBD8F2] bg-[#F0EFFA] px-3 py-1 text-xs font-medium text-[#464373] sm:inline-flex">
                  {user.firstName} {user.lastName}
                </span>
              )}
              <Link
                href="/profile"
                className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-[#D5E1DA] bg-white px-3 text-xs font-medium text-[#1B2838] transition-colors hover:border-[#BED1C6] hover:bg-[#F5F9F7]"
              >
                <UserCircle2 className="h-3.5 w-3.5 text-[#555288]" aria-hidden="true" />
                <span className="hidden sm:inline">Profile</span>
              </Link>
              <Button size="sm" variant="outline" onClick={() => void handleLogout()}>
                <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
                <span className="hidden sm:inline">Sign Out</span>
              </Button>
            </div>
          </div>
        </header>

        <div className="mx-auto grid max-w-[1400px] grid-cols-1 gap-6 px-4 py-6 sm:px-6 lg:grid-cols-[250px_minmax(0,1fr)] lg:px-8">
          <aside
            id="teacher-nav"
            className={cn('lg:block', sidebarOpen ? 'block' : 'hidden')}
          >
            <nav
              aria-label="Teacher Navigation"
              className="sticky top-22 flex flex-col justify-between gap-4 rounded-2xl border border-[#E1EAE4] bg-white p-3.5 shadow-[0_4px_20px_-6px_rgba(22,42,35,0.06)]"
            >
              <div className="space-y-3">
                <p className="px-2.5 pt-1 text-[11px] font-semibold tracking-wider text-[#7D8E9E] uppercase">
                  Teaching Tools
                </p>
                <ul className="space-y-1">
                  {TEACHER_NAV.map((item) => {
                    const Icon = item.icon;
                    const active = pathname === item.href;

                    return (
                      <li key={item.href}>
                        <Link
                          href={item.href}
                          aria-current={active ? 'page' : undefined}
                          onClick={() => setSidebarOpen(false)}
                          className={cn(
                            'flex items-center gap-2.5 rounded-xl px-3 py-2.5 text-sm font-medium transition-all',
                            'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#555288]',
                            active
                              ? 'border border-[#DBD8F2] bg-[#F0EFFA] text-[#464373] shadow-[0_2px_8px_-4px_rgba(85,82,136,0.26)]'
                              : 'text-[#4E6073] hover:bg-[#F4F8F6] hover:text-[#1B2838]'
                          )}
                        >
                          <Icon
                            className={cn('h-4 w-4 shrink-0', active ? 'text-[#555288]' : 'text-[#7D8E9E]')}
                            aria-hidden="true"
                          />
                          <span>{item.label}</span>
                        </Link>
                      </li>
                    );
                  })}
                </ul>
              </div>
              <SidebarScienceIllustration className="hidden lg:block" />
            </nav>
          </aside>

          <main className="min-w-0 space-y-6">
            <div className="relative flex flex-wrap items-start justify-between gap-4 overflow-hidden border-b border-[#E1EAE4] pb-4">
              <HeroAtomWatermark className="pointer-events-none absolute -top-6 right-16 hidden h-28 w-28 opacity-55 md:block" />
              <div className="relative">
                <h1 className="text-2xl font-bold tracking-tight text-[#1B2838]">{title}</h1>
                {subtitle && <p className="mt-1 text-sm text-[#4E6073]">{subtitle}</p>}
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
