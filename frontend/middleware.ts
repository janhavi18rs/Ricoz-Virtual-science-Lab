import { NextRequest, NextResponse } from 'next/server';
import {
  ACCESS_TOKEN_COOKIE,
  evaluateRouteAccess,
  REFRESH_TOKEN_COOKIE,
} from '@/utils/routeGuard';

export async function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const accessToken = request.cookies.get(ACCESS_TOKEN_COOKIE)?.value;
  const refreshToken = request.cookies.get(REFRESH_TOKEN_COOKIE)?.value;

  const decision = await evaluateRouteAccess(
    pathname,
    accessToken,
    refreshToken,
    process.env.JWT_ACCESS_SECRET
  );

  if (decision.action === 'redirect_login') {
    const loginUrl = new URL('/login', request.url);
    loginUrl.searchParams.set('next', pathname);
    return NextResponse.redirect(loginUrl);
  }

  if (decision.action === 'redirect_unauthorized') {
    return NextResponse.redirect(new URL('/unauthorized', request.url));
  }

  return NextResponse.next();
}

export const config = {
  matcher: [
    '/student/:path*',
    '/teacher/:path*',
    '/school-admin/:path*',
    '/platform-admin/:path*',
    '/profile/:path*',
    '/labs/:path*',
  ],
};
