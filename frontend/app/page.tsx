'use client';

import {
  Activity,
  ArrowRight,
  Atom,
  Award,
  BarChart3,
  FlaskConical,
  GraduationCap,
  Home,
  Info,
  Leaf,
  LogOut,
  Mail,
  Menu,
  Search,
  Sparkles,
  X,
} from 'lucide-react';
import Link from 'next/link';
import * as React from 'react';
import {
  BiologyLabThumb,
  ChemistryLabThumb,
  LandingHeroIllustration,
  PhysicsLabThumb,
  RoleAvatarIllustration,
} from '@/components/landing/LandingIllustrations';
import { Button } from '@/components/ui/Button';
import { useAuth } from '@/hooks/useAuth';
import { getHomeRouteForRole, ROLE_LABELS } from '@/utils/roleRoutes';

const NAV_LINKS = [
  { href: '#home', label: 'Home', icon: Home, active: true },
  { href: '#labs', label: 'Labs', icon: FlaskConical },
  { href: '#about', label: 'About', icon: Info },
  { href: '#features', label: 'Features', icon: Sparkles },
  { href: '#contact', label: 'Contact', icon: Mail },
];

const HOW_IT_WORKS_STEPS = [
  {
    step: '1',
    title: 'Choose a Lab',
    description: 'Pick from curated Physics, Chemistry, and Biology experiments.',
    icon: Search,
    iconWrap: 'bg-[#EAF5F0] text-[#2E8B68] border-[#CAE2D5]',
  },
  {
    step: '2',
    title: 'Perform Experiments',
    description: 'Adjust apparatus controls and interact with live simulations.',
    icon: FlaskConical,
    iconWrap: 'bg-[#F0EFFA] text-[#555288] border-[#DBD8F2]',
  },
  {
    step: '3',
    title: 'Record Observations',
    description: 'Capture measurements, lab notes, and scientific conclusions.',
    icon: BarChart3,
    iconWrap: 'bg-[#EDF4FA] text-[#3D759B] border-[#CFE0F0]',
  },
  {
    step: '4',
    title: 'Learn & Grow',
    description: 'Submit reports, review feedback, and track your lab progress.',
    icon: Award,
    iconWrap: 'bg-[#FDF2EA] text-[#C4733B] border-[#F3D9C3]',
  },
];

const AUDIENCE_CARDS = [
  {
    role: 'student' as const,
    title: 'Students',
    description: 'Explore concepts through interactive labs.',
    surface: 'border-[#CAE2D5] bg-gradient-to-r from-[#EAF5F0]/80 via-[#F5FAF7] to-white',
    href: '/student',
  },
  {
    role: 'teacher' as const,
    title: 'Teachers',
    description: 'Create learning experiences and monitor progress.',
    surface: 'border-[#DBD8F2] bg-gradient-to-r from-[#F0EFFA]/80 via-[#F8F7FC] to-white',
    href: '/teacher',
  },
  {
    role: 'school_admin' as const,
    title: 'School Administrators',
    description: 'Manage school activity and access.',
    surface: 'border-[#F3D9C3] bg-gradient-to-r from-[#FDF2EA]/80 via-[#FEF9F5] to-white',
    href: '/school-admin',
  },
];

export default function LandingPage() {
  const { user, loading, logout } = useAuth();
  const [mobileMenuOpen, setMobileMenuOpen] = React.useState(false);

  const primaryCtaHref = user ? getHomeRouteForRole(user.role) : '/login';
  const primaryCtaLabel = user ? `Open ${ROLE_LABELS[user.role]} Area` : 'Get Started';
  const labsHref =
    user?.role === 'student'
      ? '/student/experiments'
      : user?.role === 'teacher'
        ? '/teacher/experiments'
        : '/labs';

  const SUBJECT_CARDS = [
    {
      title: 'Physics',
      subtitle: 'Mechanics & Circuits',
      description: 'Run pendulum oscillations and Ohm’s law DC circuit investigations.',
      icon: Atom,
      surface: 'border-[#CAE2D5] bg-gradient-to-r from-[#EAF5F0]/85 via-[#F4FAF7] to-white',
      iconBadge: 'bg-white border-[#CAE2D5] text-[#2E8B68]',
      thumb: <PhysicsLabThumb />,
    },
    {
      title: 'Chemistry',
      subtitle: 'Reactions & Titrations',
      description: 'Perform acid–base titrations with pH meters and indicator transitions.',
      icon: FlaskConical,
      surface: 'border-[#DBD8F2] bg-gradient-to-r from-[#F0EFFA]/85 via-[#F7F6FC] to-white',
      iconBadge: 'bg-white border-[#DBD8F2] text-[#555288]',
      thumb: <ChemistryLabThumb />,
    },
    {
      title: 'Biology',
      subtitle: 'Enzymes & Microscopy',
      description: 'Measure catalase reaction kinetics across temperature and pH ranges.',
      icon: Leaf,
      surface: 'border-[#CFE0F0] bg-gradient-to-r from-[#EDF4FA]/85 via-[#F5F9FD] to-white',
      iconBadge: 'bg-white border-[#CFE0F0] text-[#3D759B]',
      thumb: <BiologyLabThumb />,
    },
  ];

  return (
    <div id="home" className="vsl-shell-bg min-h-dvh text-[#1B2838]">
      {/* A. Sticky Top Navigation Bar */}
      <header className="sticky top-0 z-40 border-b border-[#E1EAE4] bg-white/90 backdrop-blur-sm">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
          <Link
            href="/"
            className="flex items-center gap-3 font-semibold tracking-tight text-[#1B2838] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#2E8B68]"
          >
            <span className="flex h-10 w-10 items-center justify-center rounded-xl border border-[#CAE2D5] bg-[#EAF5F0] text-[#2E8B68] shadow-[0_2px_8px_-2px_rgba(46,139,104,0.2)]">
              <FlaskConical className="h-5 w-5" aria-hidden="true" />
            </span>
            <span className="flex flex-col leading-tight">
              <span className="text-sm font-bold sm:text-base">Virtual Science Lab</span>
              <span className="text-[11px] font-medium text-[#6E7F91]">
                Explore &middot; Experiment &middot; Learn
              </span>
            </span>
          </Link>

          <nav
            aria-label="Landing Navigation"
            className="hidden items-center gap-1 rounded-full border border-[#E1EAE4] bg-[#F8FBF9] p-1 lg:flex"
          >
            {NAV_LINKS.map((item) => {
              const Icon = item.icon;
              return (
                <a
                  key={item.href}
                  href={item.href}
                  className={
                    item.active
                      ? 'inline-flex items-center gap-1.5 rounded-full border border-[#CAE2D5] bg-[#EAF5F0] px-3.5 py-1.5 text-xs font-semibold text-[#1F644A] transition-colors focus-visible:outline-2 focus-visible:outline-[#2E8B68]'
                      : 'inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-medium text-[#4E6073] transition-colors hover:bg-white hover:text-[#1B2838] focus-visible:outline-2 focus-visible:outline-[#2E8B68]'
                  }
                >
                  <Icon className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>{item.label}</span>
                </a>
              );
            })}
          </nav>

          <div className="flex items-center gap-2">
            {loading ? (
              <span className="hidden text-xs text-[#6E7F91] sm:inline">Checking session...</span>
            ) : user ? (
              <>
                <Link
                  href={primaryCtaHref}
                  className="hidden h-9 items-center gap-1.5 rounded-full bg-[#2E8B68] px-4 text-xs font-semibold text-white shadow-[0_2px_10px_-2px_rgba(46,139,104,0.38)] transition-colors hover:bg-[#247154] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#2E8B68] sm:inline-flex"
                >
                  <span>Dashboard</span>
                  <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                </Link>
                <Button size="sm" variant="outline" onClick={() => void logout()} className="rounded-full">
                  <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
                  <span className="hidden sm:inline">Sign Out</span>
                </Button>
              </>
            ) : (
              <>
                <Link
                  href="/login"
                  className="hidden h-9 items-center rounded-full border border-[#D5E1DA] bg-white px-4 text-xs font-semibold text-[#1B2838] transition-colors hover:border-[#BED1C6] hover:bg-[#F5F9F7] focus-visible:outline-2 focus-visible:outline-[#2E8B68] sm:inline-flex"
                >
                  Sign In
                </Link>
                <Link
                  href="/login"
                  className="inline-flex h-9 items-center gap-1.5 rounded-full bg-[#2E8B68] px-4 text-xs font-semibold text-white shadow-[0_2px_10px_-2px_rgba(46,139,104,0.38)] transition-colors hover:bg-[#247154] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#2E8B68]"
                >
                  <span>Get Started</span>
                  <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                </Link>
              </>
            )}

            <button
              type="button"
              onClick={() => setMobileMenuOpen((prev) => !prev)}
              aria-expanded={mobileMenuOpen}
              aria-label={mobileMenuOpen ? 'Close navigation menu' : 'Open navigation menu'}
              className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-[#DCE6DF] bg-white text-[#4E6073] hover:bg-[#EAF5F0] hover:text-[#1F644A] focus-visible:outline-2 focus-visible:outline-[#2E8B68] lg:hidden"
            >
              {mobileMenuOpen ? (
                <X className="h-5 w-5" aria-hidden="true" />
              ) : (
                <Menu className="h-5 w-5" aria-hidden="true" />
              )}
            </button>
          </div>
        </div>

        {/* Mobile Nav Drawer */}
        {mobileMenuOpen && (
          <div className="border-t border-[#E1EAE4] bg-white px-4 py-3 lg:hidden">
            <nav aria-label="Mobile Landing Navigation" className="flex flex-col gap-1">
              {NAV_LINKS.map((item) => {
                const Icon = item.icon;
                return (
                  <a
                    key={item.href}
                    href={item.href}
                    onClick={() => setMobileMenuOpen(false)}
                    className="flex items-center gap-2.5 rounded-xl px-3 py-2 text-sm font-medium text-[#3B4D61] hover:bg-[#EAF5F0] hover:text-[#1F644A]"
                  >
                    <Icon className="h-4 w-4 text-[#2E8B68]" aria-hidden="true" />
                    <span>{item.label}</span>
                  </a>
                );
              })}
              <div className="mt-2 flex flex-wrap gap-2 border-t border-[#EDF3EF] pt-3">
                <Link
                  href="/login"
                  onClick={() => setMobileMenuOpen(false)}
                  className="inline-flex h-9 flex-1 items-center justify-center rounded-xl border border-[#D5E1DA] bg-white px-3 text-xs font-semibold text-[#1B2838]"
                >
                  Sign In
                </Link>
                <Link
                  href={primaryCtaHref}
                  onClick={() => setMobileMenuOpen(false)}
                  className="inline-flex h-9 flex-1 items-center justify-center gap-1 rounded-xl bg-[#2E8B68] px-3 text-xs font-semibold text-white"
                >
                  <span>{user ? 'Dashboard' : 'Get Started'}</span>
                  <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                </Link>
              </div>
            </nav>
          </div>
        )}
      </header>

      <main className="mx-auto max-w-7xl space-y-12 px-4 py-8 sm:space-y-16 sm:px-6 lg:px-8 lg:py-12">
        {/* B. Hero Section */}
        <section aria-labelledby="hero-heading" className="grid items-center gap-8 lg:grid-cols-12 lg:gap-10">
          <div className="space-y-5 lg:col-span-6">
            <div className="inline-flex items-center gap-2 rounded-full border border-[#CAE2D5] bg-[#EAF5F0] px-3.5 py-1 text-xs font-semibold text-[#1F644A]">
              <GraduationCap className="h-3.5 w-3.5 text-[#2E8B68]" aria-hidden="true" />
              <span>Next-Gen Virtual Laboratory</span>
            </div>

            <h1
              id="hero-heading"
              className="text-4xl font-extrabold tracking-tight text-[#1B2838] sm:text-5xl lg:leading-[1.12]"
            >
              Explore. Experiment.{' '}
              <span className="relative inline-block text-[#2E8B68]">
                Learn.
                <svg
                  viewBox="0 0 140 14"
                  fill="none"
                  aria-hidden="true"
                  className="absolute -bottom-1.5 left-0 h-3 w-full"
                >
                  <path
                    d="M4 10 C38 3, 98 3, 136 9"
                    stroke="#6BB392"
                    strokeWidth="4"
                    strokeLinecap="round"
                  />
                </svg>
              </span>
            </h1>

            <p className="max-w-xl text-base leading-relaxed text-[#4E6073] sm:text-lg">
              A browser-based virtual science laboratory platform for secondary schools — empowering
              students, teachers, and school administrators with interactive Physics, Chemistry, and
              Biology simulations.
            </p>

            <div className="flex flex-wrap items-center gap-3 pt-1">
              <Link
                href={primaryCtaHref}
                className="inline-flex h-11 items-center gap-2 rounded-full bg-[#2E8B68] px-6 text-sm font-semibold text-white shadow-[0_6px_18px_-4px_rgba(46,139,104,0.45)] transition-colors hover:bg-[#247154] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#2E8B68]"
              >
                <span>{primaryCtaLabel}</span>
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>

              <Link
                href={labsHref}
                className="inline-flex h-11 items-center gap-2 rounded-full border border-[#D5E1DA] bg-white px-6 text-sm font-semibold text-[#1B2838] shadow-[0_2px_10px_-4px_rgba(22,42,35,0.08)] transition-colors hover:border-[#BED1C6] hover:bg-[#F5F9F7] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#2E8B68]"
              >
                <FlaskConical className="h-4 w-4 text-[#2E8B68]" aria-hidden="true" />
                <span>Explore Labs</span>
              </Link>
            </div>
          </div>

          <div className="lg:col-span-6">
            <LandingHeroIllustration />
          </div>
        </section>

        {/* C. Explore Our Labs */}
        <section
          id="labs"
          aria-labelledby="explore-labs-heading"
          className="scroll-mt-24 rounded-3xl border border-[#E1EAE4] bg-white/85 p-6 shadow-[0_4px_20px_-6px_rgba(22,42,35,0.05)] sm:p-8"
        >
          <div className="grid items-center gap-6 lg:grid-cols-12">
            <div className="space-y-3 lg:col-span-3">
              <h2
                id="explore-labs-heading"
                className="text-2xl font-bold tracking-tight text-[#1B2838]"
              >
                Explore Our Labs
              </h2>
              <p className="text-sm leading-relaxed text-[#4E6073]">
                Dive into interactive experiments across Physics, Chemistry and Biology.
              </p>
              <Link
                href={labsHref}
                className="inline-flex h-9 items-center gap-1.5 rounded-full border border-[#CAE2D5] bg-[#EAF5F0] px-4 text-xs font-semibold text-[#1F644A] transition-colors hover:bg-[#DCF0E6] focus-visible:outline-2 focus-visible:outline-[#2E8B68]"
              >
                <span>Browse All Labs</span>
                <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
              </Link>
            </div>

            <div className="grid gap-4 sm:grid-cols-3 lg:col-span-9">
              {SUBJECT_CARDS.map((lab) => {
                const Icon = lab.icon;
                return (
                  <Link
                    key={lab.title}
                    href={labsHref}
                    className={`group flex flex-col justify-between rounded-2xl border p-4 transition-all duration-150 hover:shadow-[0_10px_28px_-10px_rgba(22,42,35,0.12)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#2E8B68] ${lab.surface}`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="space-y-2">
                        <span
                          className={`inline-flex h-9 w-9 items-center justify-center rounded-xl border ${lab.iconBadge}`}
                        >
                          <Icon className="h-4 w-4" aria-hidden="true" />
                        </span>
                        <div>
                          <h3 className="text-base font-bold text-[#1B2838]">{lab.title}</h3>
                          <p className="text-xs font-medium text-[#4E6073]">{lab.subtitle}</p>
                        </div>
                      </div>
                      {lab.thumb}
                    </div>

                    <p className="mt-2 text-xs leading-relaxed text-[#4E6073]">{lab.description}</p>

                    <span className="mt-3 inline-flex items-center gap-1 text-xs font-semibold text-[#1F644A] group-hover:underline">
                      <span>Explore Lab</span>
                      <ArrowRight
                        className="h-3.5 w-3.5 transition-transform duration-150 group-hover:translate-x-0.5"
                        aria-hidden="true"
                      />
                    </span>
                  </Link>
                );
              })}
            </div>
          </div>
        </section>

        {/* D. How It Works */}
        <section
          id="features"
          aria-labelledby="how-it-works-heading"
          className="scroll-mt-24 rounded-3xl border border-[#E1EAE4] bg-white/85 p-6 shadow-[0_4px_20px_-6px_rgba(22,42,35,0.05)] sm:p-8"
        >
          <div className="grid items-center gap-6 lg:grid-cols-12">
            <div className="space-y-2 lg:col-span-3">
              <h2
                id="how-it-works-heading"
                className="text-2xl font-bold tracking-tight text-[#1B2838]"
              >
                How It Works
              </h2>
              <p className="text-sm text-[#4E6073]">Get started in just a few simple steps!</p>
            </div>

            <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4 lg:col-span-9">
              {HOW_IT_WORKS_STEPS.map((item, idx) => {
                const Icon = item.icon;
                return (
                  <div key={item.step} className="relative flex items-center gap-2">
                    <div className="relative flex h-full w-full flex-col items-center rounded-2xl border border-[#E1EAE4] bg-white px-4 pt-6 pb-5 text-center shadow-[0_4px_16px_-6px_rgba(22,42,35,0.06)]">
                      <span className="absolute -top-3 inline-flex h-6 w-6 items-center justify-center rounded-full border border-[#D5E1DA] bg-[#F4F8F6] text-xs font-bold text-[#1F644A]">
                        {item.step}
                      </span>
                      <span
                        className={`flex h-10 w-10 items-center justify-center rounded-xl border ${item.iconWrap}`}
                      >
                        <Icon className="h-5 w-5" aria-hidden="true" />
                      </span>
                      <h3 className="mt-3 text-sm font-bold text-[#1B2838]">{item.title}</h3>
                      <p className="mt-1 text-xs leading-relaxed text-[#4E6073]">
                        {item.description}
                      </p>
                    </div>
                    {idx < HOW_IT_WORKS_STEPS.length - 1 && (
                      <ArrowRight
                        aria-hidden="true"
                        className="hidden h-4 w-4 shrink-0 text-[#9EB4A7] xl:block"
                      />
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        </section>

        {/* E. Who Is It For? */}
        <section
          id="about"
          aria-labelledby="who-is-it-for-heading"
          className="scroll-mt-24 rounded-3xl border border-[#E1EAE4] bg-white/85 p-6 shadow-[0_4px_20px_-6px_rgba(22,42,35,0.05)] sm:p-8"
        >
          <div className="grid items-center gap-6 lg:grid-cols-12">
            <div className="space-y-2 lg:col-span-3">
              <h2
                id="who-is-it-for-heading"
                className="text-2xl font-bold tracking-tight text-[#1B2838]"
              >
                Who is it for?
              </h2>
              <p className="text-sm leading-relaxed text-[#4E6073]">
                A comprehensive platform for everyone in the learning ecosystem.
              </p>
            </div>

            <div className="grid gap-4 sm:grid-cols-3 lg:col-span-9">
              {AUDIENCE_CARDS.map((card) => (
                <Link
                  key={card.title}
                  href={card.href}
                  className={`group flex items-center gap-4 rounded-2xl border p-4 transition-all duration-150 hover:shadow-[0_10px_28px_-10px_rgba(22,42,35,0.12)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#2E8B68] ${card.surface}`}
                >
                  <RoleAvatarIllustration role={card.role} />
                  <div className="min-w-0">
                    <h3 className="text-sm font-bold text-[#1B2838] group-hover:text-[#1F644A]">
                      {card.title}
                    </h3>
                    <p className="mt-1 text-xs leading-relaxed text-[#4E6073]">
                      {card.description}
                    </p>
                  </div>
                </Link>
              ))}
            </div>
          </div>
        </section>

        {/* F. Final CTA Banner */}
        <section
          aria-labelledby="final-cta-heading"
          className="relative overflow-hidden rounded-3xl border border-[#CAE2D5] bg-gradient-to-r from-[#EAF5F0] via-[#F4FAF7] to-[#EAF5F0] px-6 py-7 shadow-[0_6px_24px_-10px_rgba(46,139,104,0.2)] sm:px-10"
        >
          <div className="flex flex-col items-start justify-between gap-5 sm:flex-row sm:items-center">
            <div className="flex items-center gap-4">
              <span className="hidden h-12 w-12 shrink-0 items-center justify-center rounded-2xl border border-[#CAE2D5] bg-white text-[#2E8B68] sm:flex">
                <Atom className="h-6 w-6" aria-hidden="true" />
              </span>
              <div>
                <h2
                  id="final-cta-heading"
                  className="text-lg font-bold tracking-tight text-[#1B2838] sm:text-xl"
                >
                  Ready to experience the future of science education?
                </h2>
                <p className="mt-0.5 text-sm text-[#4E6073]">
                  Sign in with your school account or invitation token to start experimenting.
                </p>
              </div>
            </div>

            <Link
              href={primaryCtaHref}
              className="inline-flex h-11 shrink-0 items-center gap-2 rounded-full bg-[#2E8B68] px-6 text-sm font-semibold text-white shadow-[0_6px_18px_-4px_rgba(46,139,104,0.45)] transition-colors hover:bg-[#247154] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#2E8B68]"
            >
              <span>{user ? 'Open Dashboard' : 'Sign In Now'}</span>
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          </div>
        </section>
      </main>

      {/* G. Footer */}
      <footer
        id="contact"
        className="mt-10 border-t border-[#E1EAE4] bg-white/85 backdrop-blur-xs"
      >
        <div className="mx-auto grid max-w-7xl gap-8 px-4 py-10 sm:grid-cols-2 sm:px-6 lg:grid-cols-4 lg:px-8">
          <div className="space-y-2.5 sm:col-span-2 lg:col-span-2">
            <div className="flex items-center gap-2.5">
              <span className="flex h-9 w-9 items-center justify-center rounded-xl border border-[#CAE2D5] bg-[#EAF5F0] text-[#2E8B68]">
                <FlaskConical className="h-4 w-4" aria-hidden="true" />
              </span>
              <span className="text-base font-bold text-[#1B2838]">Virtual Science Lab</span>
            </div>
            <p className="max-w-md text-xs leading-relaxed text-[#4E6073]">
              Interactive browser-based Physics, Chemistry, and Biology laboratories designed for
              secondary schools.
            </p>
          </div>

          <div className="space-y-2.5">
            <h3 className="text-xs font-semibold tracking-wider text-[#6E7F91] uppercase">
              Navigation
            </h3>
            <ul className="space-y-1.5 text-xs text-[#3B4D61]">
              <li>
                <a href="#home" className="hover:text-[#1F644A] hover:underline">
                  Home
                </a>
              </li>
              <li>
                <a href="#labs" className="hover:text-[#1F644A] hover:underline">
                  Explore Labs
                </a>
              </li>
              <li>
                <a href="#features" className="hover:text-[#1F644A] hover:underline">
                  How It Works
                </a>
              </li>
              <li>
                <a href="#about" className="hover:text-[#1F644A] hover:underline">
                  Who Is It For
                </a>
              </li>
              <li>
                <Link
                  href="/platform-status"
                  className="inline-flex items-center gap-1 hover:text-[#1F644A] hover:underline"
                >
                  <Activity className="h-3 w-3" aria-hidden="true" />
                  <span>Platform Status</span>
                </Link>
              </li>
            </ul>
          </div>

          <div className="space-y-2.5">
            <h3 className="text-xs font-semibold tracking-wider text-[#6E7F91] uppercase">
              Access &amp; Onboarding
            </h3>
            <ul className="space-y-1.5 text-xs text-[#3B4D61]">
              <li>
                <Link href="/login" className="font-medium text-[#247154] hover:underline">
                  Sign In to Workspace
                </Link>
              </li>
              <li>
                <Link href="/accept-invite" className="hover:text-[#1F644A] hover:underline">
                  Activate Invitation Token
                </Link>
              </li>
              <li className="pt-1 text-[#6E7F91]">
                School accounts are provisioned by your School or Platform Administrator.
              </li>
            </ul>
          </div>
        </div>

        <div className="border-t border-[#EDF3EF] bg-[#F8FBF9]">
          <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-4 py-4 text-xs text-[#6E7F91] sm:px-6 lg:px-8">
            <p>&copy; {new Date().getFullYear()} Virtual Science Lab. All rights reserved.</p>
            <Link href="/platform-status" className="hover:text-[#1F644A] hover:underline">
              System Diagnostics
            </Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
