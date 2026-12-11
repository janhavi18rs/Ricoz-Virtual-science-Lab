'use client';

import {
  Award,
  FlaskConical,
  Home,
  LogOut,
  Menu,
  Sparkles,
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

const STUDENT_NAV = [
  { href: '/student', label: 'My Lab Home', icon: Home },
  { href: '/student/experiments', label: 'Experiment Catalogue', icon: FlaskConical },
  { href: '/student/progress', label: 'Progress & Feedback', icon: Award },
];

interface StudentShellProps {
  title: string;
  subtitle?: string;
  actions?: React.ReactNode;
  children: React.ReactNode;
}

export function StudentShell({
  title,
  subtitle,
  actions,
  children,
}: StudentShellProps) {
  const pathname = usePathname();
  const router = useRouter();
  const { user, logout } = useAuth();
  const [sidebarOpen, setSidebarOpen] = React.useState(false);

  async function handleLogout() {
    await logout();
    router.push('/login');
  }

  return (
    <RoleGuard allowedRoles={['student']}>
      <div className="vsl-shell-bg min-h-dvh text-[#1B2838]">
        <header className="sticky top-0 z-30 border-b border-[#E1EAE4] bg-white/90 backdrop-blur-sm">
          <div className="mx-auto flex h-16 max-w-[1400px] items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => setSidebarOpen((prev) => !prev)}
                aria-expanded={sidebarOpen}
                aria-controls="student-nav"
                aria-label={sidebarOpen ? 'Close student menu' : 'Open student menu'}
                className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-[#DCE6DF] bg-white text-[#4E6073] hover:bg-[#EAF5F0] hover:text-[#1F644A] focus-visible:outline-2 focus-visible:outline-[#2E8B68] lg:hidden"
              >
                {sidebarOpen ? (
                  <X className="h-5 w-5" aria-hidden="true" />
                ) : (
                  <Menu className="h-5 w-5" aria-hidden="true" />
                )}
              </button>

              <Link
                href="/student"
                className="flex items-center gap-3 font-semibold focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#2E8B68]"
              >
                <span className="flex h-10 w-10 items-center justify-center rounded-xl border border-[#CAE2D5] bg-[#EAF5F0] text-[#2E8B68] shadow-[0_2px_8px_-2px_rgba(46,139,104,0.2)]">
                  <Sparkles className="h-5 w-5" aria-hidden="true" />
                </span>
                <span className="flex flex-col leading-tight">
                  <span className="text-sm font-bold text-[#1B2838] sm:text-base">
                    Virtual Science Lab
                  </span>
                  <span className="text-[11px] font-medium text-[#6E7F91]">
                    {user?.school?.name || 'Student Laboratory'}
                  </span>
                </span>
              </Link>
            </div>

            <div className="flex items-center gap-2.5">
              {user && (
                <span className="hidden items-center gap-1.5 rounded-full border border-[#CAE2D5] bg-[#EAF5F0] px-3 py-1 text-xs font-medium text-[#1F644A] sm:inline-flex">
                  {user.firstName} {user.lastName}
                  {user.gradeOrSubject ? ` • ${user.gradeOrSubject}` : ''}
                </span>
              )}
              <Link
                href="/profile"
                className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-[#D5E1DA] bg-white px-3 text-xs font-medium text-[#1B2838] transition-colors hover:border-[#BED1C6] hover:bg-[#F5F9F7]"
              >
                <UserCircle2 className="h-3.5 w-3.5 text-[#2E8B68]" aria-hidden="true" />
                <span className="hidden sm:inline">Profile</span>
              </Link>
              <Button size="sm" variant="outline" onClick={() => void handleLogout()}>
                <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
                <span className="hidden sm:inline">Sign Out</span>
              </Button>
            </div>
          </div>
        </header>

        <div className="mx-auto grid max-w-[1400px] grid-cols-1 gap-6 px-4 py-6 sm:px-6 lg:grid-cols-[245px_minmax(0,1fr)] lg:px-8">
          <aside
            id="student-nav"
            className={cn('lg:block', sidebarOpen ? 'block' : 'hidden')}
          >
            <nav
              aria-label="Student Navigation"
              className="sticky top-22 flex flex-col justify-between gap-4 rounded-2xl border border-[#E1EAE4] bg-white p-3.5 shadow-[0_4px_20px_-6px_rgba(22,42,35,0.06)]"
            >
              <div className="space-y-3">
                <p className="px-2.5 pt-1 text-[11px] font-semibold tracking-wider text-[#7D8E9E] uppercase">
                  Student Lab
                </p>
                <ul className="space-y-1">
                  {STUDENT_NAV.map((item) => {
                    const Icon = item.icon;
                    const active =
                      item.href === '/student'
                        ? pathname === '/student'
                        : pathname.startsWith(item.href);

                    return (
                      <li key={item.href}>
                        <Link
                          href={item.href}
                          aria-current={active ? 'page' : undefined}
                          onClick={() => setSidebarOpen(false)}
                          className={cn(
                            'flex items-center gap-2.5 rounded-xl px-3 py-2.5 text-sm font-medium transition-all',
                            'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#2E8B68]',
                            active
                              ? 'border border-[#CAE2D5] bg-[#EAF5F0] text-[#1F644A] shadow-[0_2px_8px_-4px_rgba(46,139,104,0.28)]'
                              : 'text-[#4E6073] hover:bg-[#F4F8F6] hover:text-[#1B2838]'
                          )}
                        >
                          <Icon
                            className={cn('h-4 w-4 shrink-0', active ? 'text-[#2E8B68]' : 'text-[#7D8E9E]')}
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
