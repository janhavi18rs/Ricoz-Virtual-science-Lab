import { BookOpen, Building2, ChevronRight, Shield, Users } from 'lucide-react';
import Link from 'next/link';
import { SystemHealthPanel } from '@/components/health/SystemHealthPanel';
import { AppShell } from '@/components/layout/AppShell';
import { Card, CardContent, CardTitle } from '@/components/ui/Card';

const PLATFORM_ROLES = [
  {
    title: 'Students',
    href: '/student',
    icon: BookOpen,
    iconWrap: 'bg-[#EAF5F0] text-[#2E8B68] border-[#CAE2D5]',
    accentWash: 'from-[#EAF5F0]/55 via-white to-white',
    chevronClass: 'bg-[#EAF5F0] text-[#2E8B68]',
    description:
      'Explore Physics, Chemistry, and Biology simulations, record observations, and submit lab reports.',
  },
  {
    title: 'Teachers',
    href: '/teacher',
    icon: Users,
    iconWrap: 'bg-[#F0EFFA] text-[#555288] border-[#DBD8F2]',
    accentWash: 'from-[#F0EFFA]/55 via-white to-white',
    chevronClass: 'bg-[#F0EFFA] text-[#555288]',
    description:
      'Manage classes, assign experiments with instructions, and monitor student progress and grades.',
  },
  {
    title: 'School Administrators',
    href: '/school-admin',
    icon: Building2,
    iconWrap: 'bg-[#FDF2EA] text-[#C4733B] border-[#F3D9C3]',
    accentWash: 'from-[#FDF2EA]/55 via-white to-white',
    chevronClass: 'bg-[#FDF2EA] text-[#C4733B]',
    description:
      'Manage school-scoped teachers, students, class rosters, and institutional lab activity.',
  },
  {
    title: 'Platform Administrators',
    href: '/platform-admin',
    icon: Shield,
    iconWrap: 'bg-[#EDF4FA] text-[#3D759B] border-[#CFE0F0]',
    accentWash: 'from-[#EDF4FA]/55 via-white to-white',
    chevronClass: 'bg-[#EDF4FA] text-[#3D759B]',
    description:
      'Oversee all schools, users, experiment catalog definitions, and global platform settings.',
  },
];

export default function PlatformStatusPage() {
  return (
    <AppShell
      eyebrow="System Diagnostics &amp; Connectivity"
      pageTitle="Platform Foundation &amp; Connectivity"
      pageSubtitle="Verify Next.js frontend, Express.js API communication, request validation, and MongoDB health."
    >
      <SystemHealthPanel />

      <section aria-labelledby="roles-heading" className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-[#EAF5F0] text-[#2E8B68]">
              <Users className="h-4 w-4" aria-hidden="true" />
            </span>
            <h2 id="roles-heading" className="text-lg font-bold tracking-tight text-[#1B2838]">
              Target SaaS User Roles
            </h2>
          </div>
          <Link
            href="/labs"
            className="inline-flex items-center gap-1 rounded-full px-3 py-1 text-sm font-semibold text-[#247154] transition-colors hover:bg-[#EAF5F0] hover:text-[#1D5C43] focus-visible:outline-2 focus-visible:outline-[#2E8B68]"
          >
            Preview Lab Disciplines &rarr;
          </Link>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          {PLATFORM_ROLES.map((role) => {
            const Icon = role.icon;
            return (
              <Link
                key={role.title}
                href={role.href}
                aria-label={`Open ${role.title} workspace`}
                className="group block rounded-2xl focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#2E8B68]"
              >
                <Card
                  className={`h-full bg-gradient-to-br ${role.accentWash} p-5 transition-all duration-150 group-hover:border-[#BED1C6] group-hover:shadow-[0_10px_28px_-10px_rgba(22,42,35,0.12)]`}
                >
                  <div className="flex items-start justify-between gap-3.5">
                    <div className="flex items-start gap-3.5">
                      <span
                        className={`mt-0.5 flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl border ${role.iconWrap}`}
                      >
                        <Icon className="h-5 w-5" aria-hidden="true" />
                      </span>
                      <div className="min-w-0">
                        <CardTitle>{role.title}</CardTitle>
                        <CardContent className="mt-1">
                          <p className="text-xs leading-relaxed text-[#4E6073] sm:text-sm">
                            {role.description}
                          </p>
                        </CardContent>
                      </div>
                    </div>
                    <span
                      aria-hidden="true"
                      className={`mt-1 flex h-8 w-8 shrink-0 items-center justify-center rounded-full transition-transform duration-150 group-hover:translate-x-0.5 ${role.chevronClass}`}
                    >
                      <ChevronRight className="h-4 w-4" />
                    </span>
                  </div>
                </Card>
              </Link>
            );
          })}
        </div>
      </section>
    </AppShell>
  );
}
