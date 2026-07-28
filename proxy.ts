import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';
import { verifyToken } from '@/lib/auth/jwt';
import { decodeJwt } from 'jose';

const protectedPaths = ['/settings', '/api/users', '/api/roles', '/api/policies', '/api/audit-logs'];

export async function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const isProtected = protectedPaths.some((path) => pathname.startsWith(path));

  if (isProtected) {
    const authHeader = request.headers.get('authorization');
    const token = authHeader?.split(' ')[1] || request.cookies.get('pbac_template_token')?.value;

    if (!token) {
      fetch(new URL('/api/auth/log-anomaly', request.url), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ipAddress: request.headers.get('x-forwarded-for') || 'unknown',
          userAgent: request.headers.get('user-agent'),
          path: pathname,
        }),
      }).catch(console.error);
    } else {
      try {
        await verifyToken(token);
      } catch {
        let actorId: string | null = null;
        let actorEmail: string | null = null;

        try {
          const payload = decodeJwt(token);
          actorId = typeof payload.sub === 'string' ? payload.sub : null;
          actorEmail = typeof payload.email === 'string' ? payload.email : null;
        } catch {
          // Ignore malformed token payloads.
        }

        fetch(new URL('/api/auth/log-anomaly', request.url), {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            ipAddress: request.headers.get('x-forwarded-for') || 'unknown',
            userAgent: request.headers.get('user-agent'),
            path: pathname,
            reason: 'Invalid or expired token',
            actorId,
            actorEmail,
          }),
        }).catch(console.error);
      }
    }
  }

  return NextResponse.next();
}

export const config = {
  matcher: [
    '/((?!_next/static|_next/image|favicon.ico).*)',
  ],
};
