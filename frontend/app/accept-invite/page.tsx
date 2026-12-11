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
    <div className="vsl-shell-bg flex min-h-dvh items-center justify-center px-4 py-12">
      <div className="w-full max-w-md">
        <Card elevated className="overflow-hidden p-0 sm:p-0">
          <CardHeader className="mb-0 border-b border-[#E3EFE8] bg-gradient-to-r from-[#EAF5F0] via-[#F4F9F6] to-white px-6 py-4">
            <div className="flex items-center gap-3">
              <span className="flex h-10 w-10 items-center justify-center rounded-xl border border-[#CAE2D5] bg-white text-[#2E8B68]">
                <KeyRound className="h-5 w-5" aria-hidden="true" />
              </span>
              <div>
                <CardTitle>Activate Invited Account</CardTitle>
                <p className="text-xs text-[#6E7F91]">
                  Enter your invitation token and choose a strong password.
                </p>
              </div>
            </div>
          </CardHeader>

          <CardContent className="p-6">
            <form onSubmit={(e) => void handleSubmit(e)} className="space-y-4">
              {error && (
                <div
                  role="alert"
                  className="rounded-xl border border-[#F4CFD5] bg-[#FDF0F2] px-3.5 py-2.5 text-xs font-medium text-[#9C3244]"
                >
                  {error}
                </div>
              )}

              <div className="space-y-1.5">
                <label htmlFor="invite-token" className="block text-xs font-semibold text-[#1B2838]">
                  Invitation Token
                </label>
                <input
                  id="invite-token"
                  type="text"
                  required
                  value={token}
                  onChange={(e) => setToken(e.target.value)}
                  placeholder="Paste invitation token"
                  className="vsl-input h-10 w-full px-3 text-sm"
                />
              </div>

              <div className="space-y-1.5">
                <label htmlFor="new-password" className="block text-xs font-semibold text-[#1B2838]">
                  Password (min 8 chars, upper, lower, number)
                </label>
                <input
                  id="new-password"
                  type="password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Create a strong password"
                  className="vsl-input h-10 w-full px-3 text-sm"
                />
              </div>

              <Button type="submit" loading={submitting} className="w-full">
                Activate Account &amp; Sign In
              </Button>
            </form>
          </CardContent>

          <CardFooter className="mt-0 bg-[#F8FBF9] px-6 py-3.5 text-xs text-[#6E7F91]">
            <Link href="/login" className="font-semibold text-[#247154] hover:underline">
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
        <div className="vsl-shell-bg flex min-h-dvh items-center justify-center text-sm text-[#4E6073]">
          Loading invitation form...
        </div>
      }
    >
      <AcceptInviteForm />
    </React.Suspense>
  );
}
