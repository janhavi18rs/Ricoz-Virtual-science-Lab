'use client';

import {
  Activity,
  Atom,
  FlaskConical,
  GraduationCap,
  LogIn,
  LogOut,
  Menu,
  Microscope,
  ShieldCheck,
  UserCircle2,
  X,
} from 'lucide-react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import * as React from 'react';
import { Button } from '@/components/ui/Button';
import { useAuth } from '@/hooks/useAuth';
import { cn } from '@/utils/cn';
import { getHomeRouteForRole, ROLE_LABELS } from '@/utils/roleRoutes';

interface NavItem {
  href: string;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  badge?: string;
}

const DISCIPLINE_LINKS = [
  { label: 'Physics Lab', icon: Atom, tag: 'Mechanics & Circuits' },
  { label: 'Chemistry Lab', icon: FlaskConical, tag: 'Titration & Reactions' },
  { label: 'Biology Lab', icon: Microscope, tag: 'Enzymes & Microscopy' },
];

interface AppShellProps {
  children: React.ReactNode;
  pageTitle: string;
  pageSubtitle?: string;
}

export function AppShell({ children, pageTitle, pageSubtitle }: AppShellProps) {
  const pathname = usePathname();
  const router = useRouter();
  const { user, loading, logout } = useAuth();
  const [mobileMenuOpen, setMobileMenuOpen] = React.useState(false);

  const navItems: NavItem[] = React.useMemo(() => {
    const items: NavItem[] = [{ href: '/', label: 'Platform Overview', icon: Activity }];

    if (user) {
      items.push({
        href: getHomeRouteForRole(user.role),
        label: `${ROLE_LABELS[user.role]} Area`,
        icon: ShieldCheck,
      });
      items.push({
        href: '/labs',
        label: 'Virtual Laboratories',
        icon: FlaskConical,
        badge: '3 Subjects',
      });
      items.push({
        href: '/profile',
        label: 'Profile & Security',
        icon: UserCircle2,
      });
    }

    return items;
  }, [user]);

  async function handleLogout() {
    await logout();
    router.push('/login');
  }

  return (
    <div className="min-h-dvh bg-slate-50 text-slate-900">
      <header className="sticky top-0 z-30 border-b border-slate-200 bg-white/95 backdrop-blur-xs">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileMenuOpen((prev) => !prev)}
              aria-expanded={mobileMenuOpen}
              aria-controls="primary-navigation"
              aria-label={mobileMenuOpen ? 'Close navigation menu' : 'Open navigation menu'}
              className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 text-slate-700 hover:bg-slate-100 focus-visible:outline-2 focus-visible:outline-sky-600 lg:hidden"
            >
              {mobileMenuOpen ? (
                <X className="h-5 w-5" aria-hidden="true" />
              ) : (
                <Menu className="h-5 w-5" aria-hidden="true" />
              )}
            </button>

            <Link
              href="/"
              className="flex items-center gap-2.5 font-semibold tracking-tight text-slate-900 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-600"
            >
              <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-sky-600 text-white shadow-xs">
                <GraduationCap className="h-5 w-5" aria-hidden="true" />
              </span>
              <span className="flex flex-col leading-tight">
                <span className="text-sm sm:text-base">
                  {process.env.NEXT_PUBLIC_APP_NAME || 'Virtual Science Lab'}
                </span>
                <span className="text-[11px] font-normal text-slate-500">
                  Secondary School SaaS
                </span>
              </span>
            </Link>
          </div>

          <div className="flex items-center gap-2.5 text-xs">
            {loading ? (
              <span className="text-slate-400">Checking session...</span>
            ) : user ? (
              <>
                <span className="hidden items-center gap-1.5 rounded-full border border-sky-200 bg-sky-50 px-3 py-1 font-medium text-sky-800 sm:inline-flex">
                  <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
                  {user.firstName} {user.lastName} ({ROLE_LABELS[user.role]})
                </span>
                <Button size="sm" variant="outline" onClick={() => void handleLogout()}>
                  <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
                  Sign Out
                </Button>
              </>
            ) : (
              <Link
                href="/login"
                className="inline-flex h-8 items-center gap-1.5 rounded-lg bg-sky-600 px-3 text-xs font-medium text-white hover:bg-sky-700 focus-visible:outline-2 focus-visible:outline-sky-600"
              >
                <LogIn className="h-3.5 w-3.5" aria-hidden="true" />
                Sign In
              </Link>
            )}
          </div>
        </div>
      </header>

      <div className="mx-auto grid max-w-7xl grid-cols-1 gap-6 px-4 py-6 sm:px-6 lg:grid-cols-[260px_minmax(0,1fr)] lg:px-8">
        <aside id="primary-navigation" className={cn('lg:block', mobileMenuOpen ? 'block' : 'hidden')}>
          <nav
            aria-label="Primary"
            className="space-y-6 rounded-xl border border-slate-200 bg-white p-4 shadow-xs"
          >
            <div>
              <p className="mb-2 px-2 text-xs font-semibold tracking-wider text-slate-400 uppercase">
                Workspace
              </p>
              <ul className="space-y-1">
                {navItems.map((item) => {
                  const Icon = item.icon;
                  const isActive = pathname === item.href;

                  return (
                    <li key={item.href}>
                      <Link
                        href={item.href}
                        aria-current={isActive ? 'page' : undefined}
                        onClick={() => setMobileMenuOpen(false)}
                        className={cn(
                          'flex items-center justify-between gap-2 rounded-lg px-3 py-2 text-sm font-medium transition-colors',
                          'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-600',
                          isActive
                            ? 'border border-sky-200 bg-sky-50 text-sky-800'
                            : 'text-slate-700 hover:bg-slate-100'
                        )}
                      >
                        <span className="flex items-center gap-2.5">
                          <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                          <span>{item.label}</span>
                        </span>
                        {item.badge && (
                          <span className="rounded-md bg-slate-100 px-1.5 py-0.5 text-[11px] font-medium text-slate-600">
                            {item.badge}
                          </span>
                        )}
                      </Link>
                    </li>
                  );
                })}
              </ul>
            </div>

            <div className="border-t border-slate-100 pt-4">
              <p className="mb-2 px-2 text-xs font-semibold tracking-wider text-slate-400 uppercase">
                Planned Lab Modules
              </p>
              <ul className="space-y-2">
                {DISCIPLINE_LINKS.map((disc) => {
                  const Icon = disc.icon;
                  return (
                    <li
                      key={disc.label}
                      className="flex items-center gap-2.5 rounded-lg px-2.5 py-1.5 text-xs text-slate-600"
                    >
                      <Icon className="h-4 w-4 shrink-0 text-slate-400" aria-hidden="true" />
                      <span className="min-w-0">
                        <span className="block font-medium text-slate-700">{disc.label}</span>
                        <span className="block truncate text-[11px] text-slate-400">{disc.tag}</span>
                      </span>
                    </li>
                  );
                })}
              </ul>
            </div>
          </nav>
        </aside>

        <main className="min-w-0 space-y-6">
          <div className="border-b border-slate-200 pb-4">
            <h1 className="text-2xl font-bold tracking-tight text-slate-900">{pageTitle}</h1>
            {pageSubtitle && <p className="mt-1 text-sm text-slate-600">{pageSubtitle}</p>}
          </div>
          {children}
        </main>
      </div>
    </div>
  );
}
