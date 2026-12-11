'use client';

import { GraduationCap, Lock, Mail } from 'lucide-react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import * as React from 'react';
import { Button } from '@/components/ui/Button';
import { Card, CardContent, CardFooter, CardHeader, CardTitle } from '@/components/ui/Card';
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
    <div className="flex min-h-dvh items-center justify-center bg-slate-50 px-4 py-12">
      <div className="w-full max-w-md space-y-6">
        <div className="text-center">
          <Link
            href="/"
            className="inline-flex items-center gap-2.5 font-semibold text-slate-900"
          >
            <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-sky-600 text-white shadow-xs">
              <GraduationCap className="h-5 w-5" aria-hidden="true" />
            </span>
            <span className="text-lg">Virtual Science Lab</span>
          </Link>
          <p className="mt-2 text-sm text-slate-600">
            Sign in with your school or platform account
          </p>
        </div>

        <Card elevated>
          <CardHeader>
            <CardTitle>Account Sign In</CardTitle>
          </CardHeader>

          <CardContent>
            <form id="login-form" onSubmit={(e) => void handleSubmit(e)} className="space-y-4">
              {error && (
                <div
                  role="alert"
                  className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-medium text-rose-800"
                >
                  {error}
                </div>
              )}

              <div className="space-y-1.5">
                <label htmlFor="email" className="block text-xs font-medium text-slate-700">
                  Email Address
                </label>
                <div className="relative">
                  <Mail
                    className="pointer-events-none absolute top-2.5 left-3 h-4 w-4 text-slate-400"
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
                    className="h-10 w-full rounded-lg border border-slate-300 bg-white pr-3 pl-9 text-sm text-slate-900 focus:border-sky-500 focus:outline-none"
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <label htmlFor="password" className="block text-xs font-medium text-slate-700">
                  Password
                </label>
                <div className="relative">
                  <Lock
                    className="pointer-events-none absolute top-2.5 left-3 h-4 w-4 text-slate-400"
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
                    className="h-10 w-full rounded-lg border border-slate-300 bg-white pr-3 pl-9 text-sm text-slate-900 focus:border-sky-500 focus:outline-none"
                  />
                </div>
              </div>

              <Button type="submit" loading={submitting} className="w-full">
                Sign In
              </Button>
            </form>
          </CardContent>

          <CardFooter className="justify-between text-xs text-slate-500">
            <Link href="/accept-invite" className="font-medium text-sky-700 hover:underline">
              Have an invite token?
            </Link>
            <Link href="/" className="hover:underline">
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
        <div className="flex min-h-dvh items-center justify-center bg-slate-50 text-sm text-slate-500">
          Loading sign-in form...
        </div>
      }
    >
      <LoginForm />
    </React.Suspense>
  );
}
