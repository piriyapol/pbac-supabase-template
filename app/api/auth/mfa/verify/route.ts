import { NextResponse } from 'next/server';
import { cookies } from 'next/headers';
import { getSupabaseServerClient } from '@/utils/supabase/server';
import { verifyToken, signToken } from '@/lib/auth/jwt';
import { logAuditEvent } from '@/lib/logger';
import { createAuthSession, hashToken } from '@/lib/auth/session';
import { verifyTOTP } from '@/lib/auth/mfa';

export async function POST(request: Request) {
  try {
    const supabase = await getSupabaseServerClient();
    const { code } = await request.json();

    const cookieStore = await cookies();
    const mfaToken = cookieStore.get('pbac_template_mfa_token')?.value;
    if (!mfaToken || !code) {
      return NextResponse.json({ error: 'Missing MFA token or code' }, { status: 400 });
    }

    const payload = await verifyToken(mfaToken);
    if (!payload || !payload.mfa || !payload.sub || !payload.email) {
      return NextResponse.json({ error: 'Invalid or expired MFA session' }, { status: 401 });
    }

    const userId = payload.sub as string;
    const email = payload.email as string;

    // Get the TOTP secret for the user
    const { data: factor, error: factorError } = await supabase
      .from('mfa_factors')
      .select('secret')
      .eq('user_id', userId)
      .eq('factor_type', 'totp')
      .eq('is_verified', true)
      .single();

    if (factorError || !factor) {
      return NextResponse.json({ error: 'MFA factor not found' }, { status: 400 });
    }

    // Verify TOTP code
    const isValid = verifyTOTP(code, factor.secret);

    if (!isValid) {
      await logAuditEvent({
        actorId: userId,
        actorEmail: email,
        ipAddress: request.headers.get('x-forwarded-for') || request.headers.get('x-real-ip'),
        userAgent: request.headers.get('user-agent'),
        action: 'FAILED_MFA',
        status: 'failure',
        severity: 'warning',
        resourceType: 'auth',
        metadata: { reason: 'Invalid TOTP code' }
      });
      return NextResponse.json({ error: 'Invalid code' }, { status: 401 });
    }

    // Generate final session
    const provisionalToken = await signToken({ sub: userId, email });
    const sessionId = await createAuthSession({
      supabase,
      userId,
      token: provisionalToken,
      request,
    });
    const token = await signToken({ sub: userId, email, sid: sessionId });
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
        last_login_at: new Date().toISOString(),
      })
      .eq('user_id', userId);

    await logAuditEvent({
      actorId: userId,
      actorEmail: email,
      ipAddress: request.headers.get('x-forwarded-for') || request.headers.get('x-real-ip'),
      userAgent: request.headers.get('user-agent'),
      action: 'LOGIN',
      status: 'success',
      severity: 'info',
      resourceType: 'auth',
      metadata: { method: 'mfa_totp' }
    });

    const response = NextResponse.json({ 
      user: { id: userId, email }
    });

    // Clear MFA token
    response.cookies.delete('pbac_template_mfa_token');

    // Set standard auth tokens
    response.cookies.set({
      name: 'pbac_template_token',
      value: token,
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      path: '/',
      maxAge: 60 * 60 * 24 
    });

    response.cookies.set({
      name: 'pbac_template_actor_id',
      value: userId,
      httpOnly: false,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      path: '/',
      maxAge: 60 * 60 * 24
    });
    
    response.cookies.set({
      name: 'pbac_template_actor_email',
      value: email,
      httpOnly: false,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      path: '/',
      maxAge: 60 * 60 * 24
    });

    return response;

  } catch (error) {
    console.error('MFA verify error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
