import { NextResponse } from 'next/server';
import { getSupabaseServerClient } from '@/utils/supabase/server';
import { verifyPassword } from '@/lib/auth/password';
import { signToken } from '@/lib/auth/jwt';
import { logAuditEvent } from '@/lib/logger';
import { createAuthSession, hashToken } from '@/lib/auth/session';

export async function POST(request: Request) {
  try {
    const supabase = await getSupabaseServerClient();

    const { email, password } = await request.json();

    if (!email || !password) {
      return NextResponse.json({ error: 'Email and password are required' }, { status: 400 });
    }

    // Query user by email
    const { data: user, error } = await supabase
      .from('users')
      .select('user_id, email, password_hash, status, locked_until, failed_login_attempts, mfa_enabled')
      .eq('email', email)
      .single();

    if (error && error.code !== 'PGRST116') {
      console.error('Login database error:', error.message);
      return NextResponse.json(
        { error: 'Authentication service is not configured correctly' },
        { status: 500 }
      );
    }

    if (!user) {
      await logAuditEvent({
        actorEmail: email,
        ipAddress: request.headers.get('x-forwarded-for') || request.headers.get('x-real-ip'),
        userAgent: request.headers.get('user-agent'),
        action: 'FAILED_LOGIN',
        status: 'failure',
        severity: 'warning',
        resourceType: 'auth',
        metadata: { reason: 'User not found' }
      });
      return NextResponse.json({ error: 'Invalid credentials' }, { status: 401 });
    }

    if (user.status !== 'active') {
      return NextResponse.json({ error: `Account is ${user.status}` }, { status: 403 });
    }

    if (user.locked_until && new Date(user.locked_until) > new Date()) {
      return NextResponse.json({ error: 'Account is temporarily locked' }, { status: 403 });
    }

    if (!user.password_hash) {
      return NextResponse.json({ error: 'Password not set for this account' }, { status: 401 });
    }

    // Verify password using Argon2
    const isValid = await verifyPassword(user.password_hash, password);
    if (!isValid) {
      await supabase
        .from('users')
        .update({ failed_login_attempts: (user.failed_login_attempts || 0) + 1 })
        .eq('user_id', user.user_id);

      await logAuditEvent({
        actorId: user.user_id,
        actorEmail: email,
        ipAddress: request.headers.get('x-forwarded-for') || request.headers.get('x-real-ip'),
        userAgent: request.headers.get('user-agent'),
        action: 'FAILED_LOGIN',
        status: 'failure',
        severity: 'warning',
        resourceType: 'auth',
        metadata: { reason: 'Invalid password' }
      });
      return NextResponse.json({ error: 'Invalid credentials' }, { status: 401 });
    }

    if (user.mfa_enabled) {
      const mfaToken = await signToken({ sub: user.user_id, email: user.email, mfa: true }, '5m');
      
      const response = NextResponse.json({
        requires_mfa: true,
      });

      response.cookies.set({
        name: 'pbac_template_mfa_token',
        value: mfaToken,
        httpOnly: true,
        secure: process.env.NODE_ENV === 'production',
        sameSite: 'lax',
        path: '/',
        maxAge: 5 * 60 // 5 minutes
      });
      
      return response;
    }

    const provisionalToken = await signToken({ sub: user.user_id, email: user.email });
    const sessionId = await createAuthSession({
      supabase,
      userId: user.user_id,
      token: provisionalToken,
      request,
    });
    const token = await signToken({ sub: user.user_id, email: user.email, sid: sessionId });
    const { error: sessionUpdateError } = await supabase
      .from('auth_sessions')
      .update({ session_token_hash: hashToken(token) })
      .eq('auth_session_id', sessionId);

    if (sessionUpdateError) {
      return NextResponse.json({ error: 'Could not create session' }, { status: 500 });
    }

    await supabase
      .from('users')
      .update({
        failed_login_attempts: 0,
        last_login_at: new Date().toISOString(),
      })
      .eq('user_id', user.user_id);

    await logAuditEvent({
      actorId: user.user_id,
      actorEmail: email,
      ipAddress: request.headers.get('x-forwarded-for') || request.headers.get('x-real-ip'),
      userAgent: request.headers.get('user-agent'),
      action: 'LOGIN',
      status: 'success',
      severity: 'info',
      resourceType: 'auth'
    });

    const response = NextResponse.json({ 
      user: {
        id: user.user_id,
        email: user.email
      }
    });

    // Set HTTP-only secure cookie for auth
    response.cookies.set({
      name: 'pbac_template_token',
      value: token,
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      path: '/',
      maxAge: 60 * 60 * 24 // 1 day
    });

    // Set non-HTTP-only cookies for logging context (used by Supabase client in browser)
    response.cookies.set({
      name: 'pbac_template_actor_id',
      value: user.user_id,
      httpOnly: false,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      path: '/',
      maxAge: 60 * 60 * 24 // 1 day
    });
    
    response.cookies.set({
      name: 'pbac_template_actor_email',
      value: user.email,
      httpOnly: false,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      path: '/',
      maxAge: 60 * 60 * 24 // 1 day
    });

    return response;

  } catch (error) {
    console.error('Login error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
