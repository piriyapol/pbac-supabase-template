import { NextResponse } from 'next/server';
import { withAuth } from '@/lib/auth/middleware';
import { getSupabaseServerClient } from '@/utils/supabase/server';
import { verifyPasskeyRegistration } from '@/lib/auth/passkey';
import { logAuditEvent } from '@/lib/logger';

async function verifyRegistration(request: Request, context: any, user: any) {
  try {
    const supabase = await getSupabaseServerClient();
    const body = await request.json();

    // Get challenge
    const { data: challengeObj } = await supabase
      .from('passkey_challenges')
      .select('*')
      .eq('user_id', user.sub)
      .gt('expires_at', new Date().toISOString())
      .order('created_at', { ascending: false })
      .limit(1)
      .single();

    if (!challengeObj) {
      return NextResponse.json({ error: 'Registration session expired or not found' }, { status: 400 });
    }

    let verification;
    try {
      verification = await verifyPasskeyRegistration(body, challengeObj.challenge);
    } catch (error: any) {
      console.error(error);
      return NextResponse.json({ error: error.message }, { status: 400 });
    }

    if (verification.verified && verification.registrationInfo) {
      const { credential, credentialDeviceType, credentialBackedUp } = verification.registrationInfo;

      // Save credential
      await supabase
        .from('passkey_credentials')
        .insert({
          credential_id: Buffer.from(credential.id).toString('base64url'),
          user_id: user.sub,
          public_key: Buffer.from(credential.publicKey),
          webauthn_user_id: user.sub,
          counter: credential.counter,
          device_type: credentialDeviceType,
          backed_up: credentialBackedUp,
          transports: credential.transports,
        });

      // Delete challenge
      await supabase
        .from('passkey_challenges')
        .delete()
        .eq('challenge_id', challengeObj.challenge_id);

      await logAuditEvent({
        actorId: user.sub,
        actorEmail: user.email,
        action: 'REGISTER_PASSKEY',
        resourceType: 'users',
        resourceId: user.sub,
        metadata: { deviceType: credentialDeviceType }
      });

      return NextResponse.json({ verified: true });
    }

    return NextResponse.json({ error: 'Verification failed' }, { status: 400 });
  } catch (error) {
    console.error('Passkey verify registration error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}

export const POST = withAuth(verifyRegistration);
