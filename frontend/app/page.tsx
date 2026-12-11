import { BookOpen, Building2, Shield, Users } from 'lucide-react';
import Link from 'next/link';
import { SystemHealthPanel } from '@/components/health/SystemHealthPanel';
import { AppShell } from '@/components/layout/AppShell';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/Card';

const PLATFORM_ROLES = [
  {
    title: 'Students',
    icon: BookOpen,
    description:
      'Explore Physics, Chemistry, and Biology simulations, record observations, and submit lab reports.',
  },
  {
    title: 'Teachers',
    icon: Users,
    description:
      'Manage classes, assign experiments with instructions, and monitor student progress and grades.',
  },
  {
    title: 'School Administrators',
    icon: Building2,
    description:
      'Manage school-scoped teachers, students, class rosters, and institutional lab activity.',
  },
  {
    title: 'Platform Administrators',
    icon: Shield,
    description:
      'Oversee all schools, users, experiment catalog definitions, and global platform settings.',
  },
];

export default function HomePage() {
  return (
    <AppShell
      pageTitle="Platform Foundation &amp; Connectivity"
      pageSubtitle="Verify Next.js frontend, Express.js API communication, request validation, and MongoDB health."
    >
      <SystemHealthPanel />

      <section aria-labelledby="roles-heading" className="space-y-3">
        <div className="flex items-center justify-between gap-3">
          <h2 id="roles-heading" className="text-lg font-semibold text-slate-900">
            Target SaaS User Roles
          </h2>
          <Link
            href="/labs"
            className="text-sm font-medium text-sky-700 hover:text-sky-800 hover:underline focus-visible:outline-2 focus-visible:outline-sky-600"
          >
            Preview Lab Disciplines &rarr;
          </Link>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          {PLATFORM_ROLES.map((role) => {
            const Icon = role.icon;
            return (
              <Card key={role.title}>
                <CardHeader>
                  <div className="flex items-center gap-2.5">
                    <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-slate-100 text-slate-700">
                      <Icon className="h-4 w-4" aria-hidden="true" />
                    </span>
                    <CardTitle>{role.title}</CardTitle>
                  </div>
                </CardHeader>
                <CardContent>
                  <p>{role.description}</p>
                </CardContent>
              </Card>
            );
          })}
        </div>
      </section>
    </AppShell>
  );
}
