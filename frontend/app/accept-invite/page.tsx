'use client';

import { KeyRound } from 'lucide-react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import * as React from 'react';
import { Button } from '@/components/ui/Button';
import { Card, CardContent, CardFooter, CardHeader, CardTitle } from '@/components/ui/Card';
import { useAuth } from '@/hooks/useAuth';
import { ApiClientError } from '@/services/apiClient';
import { acceptInviteRequest } from '@/services/auth.service';
import { getHomeRouteForRole } from '@/utils/roleRoutes';

function AcceptInviteForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { setUser } = useAuth();

  const [token, setToken] = React.useState(searchParams.get('token') ?? '');
  const [password, setPassword] = React.useState('');
  const [error, setError] = React.useState<string | null>(null);
  const [submitting, setSubmitting] = React.useState(false);

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    setSubmitting(true);

    try {
      const activatedUser = await acceptInviteRequest(token.trim(), password);
      setUser(activatedUser);
      router.replace(getHomeRouteForRole(activatedUser.role));
    } catch (err) {
      if (err instanceof ApiClientError) {
        setError(err.message);
      } else {
        setError('Unable to accept invitation. Check your token and password requirements.');
      }
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="flex min-h-dvh items-center justify-center bg-slate-50 px-4 py-12">
      <div className="w-full max-w-md">
        <Card elevated>
          <CardHeader>
            <div className="flex items-center gap-2.5">
              <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-sky-50 text-sky-700">
                <KeyRound className="h-5 w-5" aria-hidden="true" />
              </span>
              <div>
                <CardTitle>Activate Invited Account</CardTitle>
                <p className="text-xs text-slate-500">
                  Enter your invitation token and choose a strong password.
                </p>
              </div>
            </div>
          </CardHeader>

          <CardContent>
            <form onSubmit={(e) => void handleSubmit(e)} className="space-y-4">
              {error && (
                <div
                  role="alert"
                  className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-medium text-rose-800"
                >
                  {error}
                </div>
              )}

              <div className="space-y-1.5">
                <label htmlFor="invite-token" className="block text-xs font-medium text-slate-700">
                  Invitation Token
                </label>
                <input
                  id="invite-token"
                  type="text"
                  required
                  value={token}
                  onChange={(e) => setToken(e.target.value)}
                  placeholder="Paste invitation token"
                  className="h-10 w-full rounded-lg border border-slate-300 bg-white px-3 text-sm text-slate-900 focus:border-sky-500 focus:outline-none"
                />
              </div>

              <div className="space-y-1.5">
                <label htmlFor="new-password" className="block text-xs font-medium text-slate-700">
                  Password (min 8 chars, upper, lower, number)
                </label>
                <input
                  id="new-password"
                  type="password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Create a strong password"
                  className="h-10 w-full rounded-lg border border-slate-300 bg-white px-3 text-sm text-slate-900 focus:border-sky-500 focus:outline-none"
                />
              </div>

              <Button type="submit" loading={submitting} className="w-full">
                Activate Account &amp; Sign In
              </Button>
            </form>
          </CardContent>

          <CardFooter className="text-xs text-slate-500">
            <Link href="/login" className="font-medium text-sky-700 hover:underline">
              &larr; Back to Sign In
            </Link>
          </CardFooter>
        </Card>
      </div>
    </div>
  );
}

export default function AcceptInvitePage() {
  return (
    <React.Suspense
      fallback={
        <div className="flex min-h-dvh items-center justify-center bg-slate-50 text-sm text-slate-500">
          Loading invitation form...
        </div>
      }
    >
      <AcceptInviteForm />
    </React.Suspense>
  );
}
