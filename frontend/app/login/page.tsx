'use client';

import { Atom, Lock, Mail } from 'lucide-react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import * as React from 'react';
import { Button } from '@/components/ui/Button';
import { Card, CardContent, CardFooter, CardHeader, CardTitle } from '@/components/ui/Card';
import { HeroAtomWatermark } from '@/components/ui/ScienceDecor';
import { useAuth } from '@/hooks/useAuth';
import { ApiClientError } from '@/services/apiClient';
import {
  getHomeRouteForRole,
  isRoleAllowedForPath,
  isSafeRedirectPath,
} from '@/utils/roleRoutes';

function LoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { user, loading, login } = useAuth();

  const [email, setEmail] = React.useState('');
  const [password, setPassword] = React.useState('');
  const [error, setError] = React.useState<string | null>(null);
  const [submitting, setSubmitting] = React.useState(false);

  const nextPath = searchParams.get('next');

  React.useEffect(() => {
    if (!loading && user) {
      const target =
        isSafeRedirectPath(nextPath) && isRoleAllowedForPath(nextPath, user.role)
          ? nextPath
          : getHomeRouteForRole(user.role);
      router.replace(target);
    }
  }, [loading, user, nextPath, router]);

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);

    const trimmedEmail = email.trim();
    if (!trimmedEmail || !password) {
      setError('Please enter both your email address and password.');
      return;
    }

    setSubmitting(true);
    try {
      const signedInUser = await login(trimmedEmail, password);
      const destination =
        isSafeRedirectPath(nextPath) && isRoleAllowedForPath(nextPath, signedInUser.role)
          ? nextPath
          : getHomeRouteForRole(signedInUser.role);
      router.replace(destination);
    } catch (err) {
      if (err instanceof ApiClientError) {
        setError(err.message);
      } else {
        setError('Unable to sign in right now. Please try again.');
      }
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="vsl-shell-bg relative flex min-h-dvh items-center justify-center overflow-hidden px-4 py-12">
      <HeroAtomWatermark className="pointer-events-none absolute top-10 right-12 hidden h-40 w-40 opacity-60 sm:block" />
      <div className="relative w-full max-w-md space-y-6">
        <div className="text-center">
          <Link
            href="/"
            className="inline-flex items-center gap-3 font-bold text-[#1B2838] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#2E8B68]"
          >
            <span className="flex h-11 w-11 items-center justify-center rounded-2xl border border-[#CAE2D5] bg-[#EAF5F0] text-[#2E8B68] shadow-[0_2px_10px_-2px_rgba(46,139,104,0.25)]">
              <Atom className="h-5 w-5" aria-hidden="true" />
            </span>
            <span className="text-xl tracking-tight">Virtual Science Lab</span>
          </Link>
          <p className="mt-2 text-sm text-[#4E6073]">
            Sign in with your school or platform account
          </p>
        </div>

        <Card elevated className="overflow-hidden p-0 sm:p-0">
          <CardHeader className="mb-0 border-b border-[#E3EFE8] bg-gradient-to-r from-[#EAF5F0] via-[#F4F9F6] to-white px-6 py-4">
            <CardTitle>Account Sign In</CardTitle>
          </CardHeader>

          <CardContent className="p-6">
            <form id="login-form" onSubmit={(e) => void handleSubmit(e)} className="space-y-4">
              {error && (
                <div
                  role="alert"
                  className="rounded-xl border border-[#F4CFD5] bg-[#FDF0F2] px-3.5 py-2.5 text-xs font-medium text-[#9C3244]"
                >
                  {error}
                </div>
              )}

              <div className="space-y-1.5">
                <label htmlFor="email" className="block text-xs font-semibold text-[#1B2838]">
                  Email Address
                </label>
                <div className="relative">
                  <Mail
                    className="pointer-events-none absolute top-3 left-3.5 h-4 w-4 text-[#6E7F91]"
                    aria-hidden="true"
                  />
                  <input
                    id="email"
                    name="email"
                    type="email"
                    autoComplete="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="you@school.edu"
                    className="vsl-input h-10 w-full pr-3 pl-10 text-sm"
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <label htmlFor="password" className="block text-xs font-semibold text-[#1B2838]">
                  Password
                </label>
                <div className="relative">
                  <Lock
                    className="pointer-events-none absolute top-3 left-3.5 h-4 w-4 text-[#6E7F91]"
                    aria-hidden="true"
                  />
                  <input
                    id="password"
                    name="password"
                    type="password"
                    autoComplete="current-password"
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Enter your password"
                    className="vsl-input h-10 w-full pr-3 pl-10 text-sm"
                  />
                </div>
              </div>

              <Button type="submit" loading={submitting} className="w-full">
                Sign In
              </Button>
            </form>
          </CardContent>

          <CardFooter className="mt-0 justify-between bg-[#F8FBF9] px-6 py-3.5 text-xs text-[#6E7F91]">
            <Link href="/accept-invite" className="font-semibold text-[#247154] hover:underline">
              Have an invite token?
            </Link>
            <Link href="/platform-status" className="font-medium hover:text-[#1B2838] hover:underline">
              Platform Status
            </Link>
          </CardFooter>
        </Card>
      </div>
    </div>
  );
}

export default function LoginPage() {
  return (
    <React.Suspense
      fallback={
        <div className="vsl-shell-bg flex min-h-dvh items-center justify-center text-sm text-[#4E6073]">
          Loading sign-in form...
        </div>
      }
    >
      <LoginForm />
    </React.Suspense>
  );
}
