import { NextResponse } from 'next/server';
import { cookies } from 'next/headers';
import { getSupabaseServerClient } from '@/utils/supabase/server';
import { verifyPasskeyAuthentication } from '@/lib/auth/passkey';
import { logAuditEvent } from '@/lib/logger';
import { createAuthSession, hashToken } from '@/lib/auth/session';
import { signToken } from '@/lib/auth/jwt';

export async function POST(request: Request) {
  try {
    const supabase = await getSupabaseServerClient();
    const { response: authResponse } = await request.json();

    if (!authResponse) {
      return NextResponse.json({ error: 'Auth response is required' }, { status: 400 });
    }

    // Get challenge from cookie
    const cookieStore = await cookies();
    const challengeId = cookieStore.get('pbac_passkey_challenge_id')?.value;

    if (!challengeId) {
      return NextResponse.json({ error: 'Authentication session expired or not found' }, { status: 400 });
    }

    const { data: challengeObj } = await supabase
      .from('passkey_challenges')
      .select('*')
      .eq('challenge_id', challengeId)
      .gt('expires_at', new Date().toISOString())
      .single();

    if (!challengeObj) {
      return NextResponse.json({ error: 'Authentication session expired or invalid' }, { status: 400 });
    }

    // Get credential by ID to identify the user
    const credentialId = authResponse.id;
    const { data: credential } = await supabase
      .from('passkey_credentials')
      .select('*')
      .eq('credential_id', credentialId)
      .single();

    if (!credential) {
      return NextResponse.json({ error: 'Passkey not recognized' }, { status: 401 });
    }

    // Fetch user associated with this credential
    const { data: user, error: userError } = await supabase
      .from('users')
      .select('user_id, email, status')
      .eq('user_id', credential.user_id)
      .single();

    if (userError || !user || user.status !== 'active') {
      return NextResponse.json({ error: 'Invalid user or account disabled' }, { status: 401 });
    }

    let verification;
    try {
      verification = await verifyPasskeyAuthentication(
        authResponse, 
        challengeObj.challenge, 
        credential
      );
    } catch (error: any) {
      console.error(error);
      return NextResponse.json({ error: error.message }, { status: 400 });
    }

    if (verification.verified && verification.authenticationInfo) {
      const { newCounter } = verification.authenticationInfo;

      // Update counter
      await supabase
        .from('passkey_credentials')
        .update({ counter: newCounter, last_used_at: new Date().toISOString() })
        .eq('credential_id', credentialId);

      // Delete challenge
      await supabase
        .from('passkey_challenges')
        .delete()
        .eq('challenge_id', challengeObj.challenge_id);

      // Issue session
      const provisionalToken = await signToken({ sub: user.user_id, email: user.email });
      const sessionId = await createAuthSession({
        supabase,
        userId: user.user_id,
        token: provisionalToken,
        request,
      });
      const token = await signToken({ sub: user.user_id, email: user.email, sid: sessionId });
      
      await supabase
        .from('auth_sessions')
        .update({ session_token_hash: hashToken(token) })
        .eq('auth_session_id', sessionId);

      await supabase
        .from('users')
        .update({
          failed_login_attempts: 0,
          last_login_at: new Date().toISOString(),
        })
        .eq('user_id', user.user_id);

      await logAuditEvent({
        actorId: user.user_id,
        actorEmail: user.email,
        ipAddress: request.headers.get('x-forwarded-for') || request.headers.get('x-real-ip'),
        userAgent: request.headers.get('user-agent'),
        action: 'LOGIN',
        status: 'success',
        severity: 'info',
        resourceType: 'auth',
        metadata: { method: 'passkey' }
      });

      const response = NextResponse.json({ 
        user: { id: user.user_id, email: user.email }
      });

      // Clear the challenge cookie
      response.cookies.delete('pbac_passkey_challenge_id');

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
        value: user.user_id,
        httpOnly: false,
        secure: process.env.NODE_ENV === 'production',
        sameSite: 'lax',
        path: '/',
        maxAge: 60 * 60 * 24
      });
      
      response.cookies.set({
        name: 'pbac_template_actor_email',
        value: user.email,
        httpOnly: false,
        secure: process.env.NODE_ENV === 'production',
        sameSite: 'lax',
        path: '/',
        maxAge: 60 * 60 * 24
      });

      return response;
    }

    return NextResponse.json({ error: 'Verification failed' }, { status: 400 });
  } catch (error) {
    console.error('Passkey verify authentication error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
