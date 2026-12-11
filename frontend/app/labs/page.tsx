'use client';

import { Atom, FlaskConical, Microscope } from 'lucide-react';
import { RoleGuard } from '@/components/auth/RoleGuard';
import { AppShell } from '@/components/layout/AppShell';
import { Card, CardContent, CardFooter, CardTitle } from '@/components/ui/Card';
import { StatusBadge } from '@/components/ui/StatusBadge';

const LAB_DISCIPLINES = [
  {
    name: 'Physics Laboratory',
    icon: Atom,
    iconWrap: 'border-[#DBD8F2] bg-[#F0EFFA] text-[#555288]',
    wash: 'from-[#F0EFFA]/65 via-[#F7F6FC] to-white',
    plannedLabs: ['Simple Pendulum & Gravity', 'Projectile Motion', "Ohm's Law Circuit Bench"],
    description:
      'Real-time 2D mechanics, kinematics, and electronics simulations with live measurement plots.',
  },
  {
    name: 'Chemistry Laboratory',
    icon: FlaskConical,
    iconWrap: 'border-[#CFE0F0] bg-[#EDF4FA] text-[#3D759B]',
    wash: 'from-[#EDF4FA]/65 via-[#F5F9FD] to-white',
    plannedLabs: ['Acid–Base Titration', 'Ideal Gas Law Chamber', 'Reaction Rate Factors'],
    description:
      'Interactive glassware, indicator color transitions, pH curves, and stoichiometric calculators.',
  },
  {
    name: 'Biology Laboratory',
    icon: Microscope,
    iconWrap: 'border-[#CAE2D5] bg-[#EAF5F0] text-[#2E8B68]',
    wash: 'from-[#EAF5F0]/65 via-[#F4F9F6] to-white',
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
        <section aria-label="Laboratory disciplines" className="grid gap-5 md:grid-cols-3">
          {LAB_DISCIPLINES.map((lab) => {
            const Icon = lab.icon;
            return (
              <Card key={lab.name} className="overflow-hidden p-0 sm:p-0">
                <div className={`border-b border-[#EDF3EF] bg-gradient-to-r ${lab.wash} px-5 py-4`}>
                  <div className="flex items-center gap-3">
                    <span
                      className={`flex h-10 w-10 items-center justify-center rounded-xl border bg-white ${lab.iconWrap}`}
                    >
                      <Icon className="h-5 w-5" aria-hidden="true" />
                    </span>
                    <CardTitle>{lab.name}</CardTitle>
                  </div>
                </div>
                <CardContent className="space-y-3 px-5 pt-4">
                  <p>{lab.description}</p>
                  <ul className="list-disc space-y-1 pl-4 text-xs text-[#4E6073]">
                    {lab.plannedLabs.map((item) => (
                      <li key={item}>{item}</li>
                    ))}
                  </ul>
                </CardContent>
                <CardFooter className="mt-0 px-5 pb-5">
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
