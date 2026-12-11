'use client';

import { Atom, FlaskConical, Microscope } from 'lucide-react';
import { RoleGuard } from '@/components/auth/RoleGuard';
import { AppShell } from '@/components/layout/AppShell';
import { Card, CardContent, CardFooter, CardHeader, CardTitle } from '@/components/ui/Card';
import { StatusBadge } from '@/components/ui/StatusBadge';

const LAB_DISCIPLINES = [
  {
    name: 'Physics Laboratory',
    icon: Atom,
    plannedLabs: ['Simple Pendulum & Gravity', 'Projectile Motion', "Ohm's Law Circuit Bench"],
    description:
      'Real-time 2D mechanics, kinematics, and electronics simulations with live measurement plots.',
  },
  {
    name: 'Chemistry Laboratory',
    icon: FlaskConical,
    plannedLabs: ['Acid–Base Titration', 'Ideal Gas Law Chamber', 'Reaction Rate Factors'],
    description:
      'Interactive glassware, indicator color transitions, pH curves, and stoichiometric calculators.',
  },
  {
    name: 'Biology Laboratory',
    icon: Microscope,
    plannedLabs: ['Enzyme Kinetics (Catalase)', 'Osmosis & Diffusion', 'Virtual Light Microscopy'],
    description:
      'Cellular and biochemical simulations tracking reaction rates, temperature/pH curves, and specimens.',
  },
];

export default function LabsOverviewPage() {
  return (
    <RoleGuard allowedRoles={['student', 'teacher', 'school_admin', 'platform_admin']}>
      <AppShell
        pageTitle="Virtual Science Laboratories"
        pageSubtitle="Protected foundation layout for browser-based Physics, Chemistry, and Biology modules."
      >
        <section aria-label="Laboratory disciplines" className="grid gap-4 md:grid-cols-3">
          {LAB_DISCIPLINES.map((lab) => {
            const Icon = lab.icon;
            return (
              <Card key={lab.name}>
                <CardHeader>
                  <div className="flex items-center gap-2.5">
                    <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-sky-50 text-sky-700">
                      <Icon className="h-5 w-5" aria-hidden="true" />
                    </span>
                    <CardTitle>{lab.name}</CardTitle>
                  </div>
                </CardHeader>
                <CardContent className="space-y-3">
                  <p>{lab.description}</p>
                  <ul className="list-disc space-y-1 pl-4 text-xs text-slate-600">
                    {lab.plannedLabs.map((item) => (
                      <li key={item}>{item}</li>
                    ))}
                  </ul>
                </CardContent>
                <CardFooter>
                  <StatusBadge tone="neutral" label="Upcoming Phase" />
                </CardFooter>
              </Card>
            );
          })}
        </section>
      </AppShell>
    </RoleGuard>
  );
}
