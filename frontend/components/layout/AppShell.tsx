'use client';

import {
  Activity,
  Atom,
  FlaskConical,
  Home,
  LogIn,
  LogOut,
  Menu,
  Microscope,
  ShieldCheck,
  Sparkles,
  UserCircle2,
  X,
} from 'lucide-react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import * as React from 'react';
import { Button } from '@/components/ui/Button';
import { HeroAtomWatermark, SidebarScienceIllustration } from '@/components/ui/ScienceDecor';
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
  {
    label: 'Physics Lab',
    icon: Atom,
    tag: 'Mechanics & Circuits',
    badgeClass: 'bg-[#F0EFFA] text-[#555288]',
  },
  {
    label: 'Chemistry Lab',
    icon: FlaskConical,
    tag: 'Titration & Reactions',
    badgeClass: 'bg-[#EDF4FA] text-[#3D759B]',
  },
  {
    label: 'Biology Lab',
    icon: Microscope,
    tag: 'Enzymes & Microscopy',
    badgeClass: 'bg-[#EAF5F0] text-[#2E8B68]',
  },
];

interface AppShellProps {
  children: React.ReactNode;
  pageTitle: string;
  pageSubtitle?: string;
  eyebrow?: string;
}

export function AppShell({ children, pageTitle, pageSubtitle, eyebrow }: AppShellProps) {
  const pathname = usePathname();
  const router = useRouter();
  const { user, loading, logout } = useAuth();
  const [mobileMenuOpen, setMobileMenuOpen] = React.useState(false);

  const navItems: NavItem[] = React.useMemo(() => {
    const items: NavItem[] = [
      { href: '/', label: 'Home', icon: Home },
      { href: '/platform-status', label: 'Platform Status', icon: Activity },
    ];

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
    <div className="vsl-shell-bg min-h-dvh text-[#1B2838]">
      <header className="sticky top-0 z-30 border-b border-[#E1EAE4] bg-white/90 backdrop-blur-sm">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileMenuOpen((prev) => !prev)}
              aria-expanded={mobileMenuOpen}
              aria-controls="primary-navigation"
              aria-label={mobileMenuOpen ? 'Close navigation menu' : 'Open navigation menu'}
              className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-[#DCE6DF] bg-white text-[#4E6073] hover:bg-[#EAF5F0] hover:text-[#1F644A] focus-visible:outline-2 focus-visible:outline-[#2E8B68] lg:hidden"
            >
              {mobileMenuOpen ? (
                <X className="h-5 w-5" aria-hidden="true" />
              ) : (
                <Menu className="h-5 w-5" aria-hidden="true" />
              )}
            </button>

            <Link
              href="/"
              className="flex items-center gap-3 font-semibold tracking-tight text-[#1B2838] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#2E8B68]"
            >
              <span className="flex h-10 w-10 items-center justify-center rounded-xl border border-[#CAE2D5] bg-[#EAF5F0] text-[#2E8B68] shadow-[0_2px_8px_-2px_rgba(46,139,104,0.2)]">
                <Atom className="h-5 w-5" aria-hidden="true" />
              </span>
              <span className="flex flex-col leading-tight">
                <span className="text-sm font-bold sm:text-base">
                  {process.env.NEXT_PUBLIC_APP_NAME || 'Virtual Science Lab'}
                </span>
                <span className="text-[11px] font-medium text-[#6E7F91]">
                  Secondary School SaaS
                </span>
              </span>
            </Link>
          </div>

          <div className="flex items-center gap-2.5 text-xs">
            {loading ? (
              <span className="rounded-full bg-[#F3F7F5] px-3 py-1 text-[#6E7F91]">
                Checking session...
              </span>
            ) : user ? (
              <>
                <span className="hidden items-center gap-1.5 rounded-full border border-[#CAE2D5] bg-[#EAF5F0] px-3 py-1 font-medium text-[#1F644A] sm:inline-flex">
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
                className="inline-flex h-9 items-center gap-1.5 rounded-xl bg-[#2E8B68] px-4 text-xs font-semibold text-white shadow-[0_2px_10px_-2px_rgba(46,139,104,0.38)] transition-colors hover:bg-[#247154] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#2E8B68]"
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
            className="flex flex-col justify-between gap-5 rounded-2xl border border-[#E1EAE4] bg-white p-4 shadow-[0_4px_20px_-6px_rgba(22,42,35,0.06)] lg:sticky lg:top-22"
          >
            <div className="space-y-5">
              <div>
                <p className="mb-2 px-2 text-[11px] font-semibold tracking-wider text-[#7D8E9E] uppercase">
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
                            'flex items-center justify-between gap-2 rounded-xl px-3 py-2.5 text-sm font-medium transition-all',
                            'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#2E8B68]',
                            isActive
                              ? 'border border-[#CAE2D5] bg-[#EAF5F0] text-[#1F644A] shadow-[0_2px_8px_-4px_rgba(46,139,104,0.28)]'
                              : 'text-[#4E6073] hover:bg-[#F4F8F6] hover:text-[#1B2838]'
                          )}
                        >
                          <span className="flex items-center gap-2.5">
                            <Icon
                              className={cn(
                                'h-4 w-4 shrink-0',
                                isActive ? 'text-[#2E8B68]' : 'text-[#7D8E9E]'
                              )}
                              aria-hidden="true"
                            />
                            <span>{item.label}</span>
                          </span>
                          {item.badge && (
                            <span className="rounded-full border border-[#DDE6E0] bg-[#F4F7F5] px-2 py-0.5 text-[11px] font-medium text-[#4E6073]">
                              {item.badge}
                            </span>
                          )}
                        </Link>
                      </li>
                    );
                  })}
                </ul>
              </div>

              <div className="border-t border-[#EDF3EF] pt-4">
                <p className="mb-2.5 px-2 text-[11px] font-semibold tracking-wider text-[#7D8E9E] uppercase">
                  Planned Lab Modules
                </p>
                <ul className="space-y-2">
                  {DISCIPLINE_LINKS.map((disc) => {
                    const Icon = disc.icon;
                    return (
                      <li
                        key={disc.label}
                        className="flex items-center gap-2.5 rounded-xl px-2 py-1.5 text-xs text-[#4E6073]"
                      >
                        <span
                          className={cn(
                            'flex h-8 w-8 shrink-0 items-center justify-center rounded-xl',
                            disc.badgeClass
                          )}
                        >
                          <Icon className="h-4 w-4" aria-hidden="true" />
                        </span>
                        <span className="min-w-0">
                          <span className="block font-semibold text-[#1B2838]">{disc.label}</span>
                          <span className="block truncate text-[11px] text-[#6E7F91]">{disc.tag}</span>
                        </span>
                      </li>
                    );
                  })}
                </ul>
              </div>
            </div>

            <SidebarScienceIllustration className="hidden lg:block" />
          </nav>
        </aside>

        <main className="min-w-0 space-y-6">
          <div className="relative overflow-hidden pb-2">
            <HeroAtomWatermark className="pointer-events-none absolute -top-4 right-2 hidden h-32 w-32 opacity-75 sm:block" />
            {eyebrow && (
              <div className="mb-2.5 inline-flex items-center gap-1.5 rounded-full border border-[#CAE2D5] bg-[#EAF5F0] px-3 py-1 text-xs font-medium text-[#1F644A]">
                <Sparkles className="h-3.5 w-3.5 text-[#C4733B]" aria-hidden="true" />
                <span>{eyebrow}</span>
              </div>
            )}
            <h1 className="relative text-2xl font-bold tracking-tight text-[#1B2838] sm:text-[26px]">
              {pageTitle}
            </h1>
            {pageSubtitle && (
              <p className="relative mt-1 max-w-2xl text-sm text-[#4E6073]">{pageSubtitle}</p>
            )}
          </div>
          {children}
        </main>
      </div>
    </div>
  );
}
