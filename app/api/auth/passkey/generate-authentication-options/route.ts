import { NextResponse } from 'next/server';
import { getSupabaseServerClient } from '@/utils/supabase/server';
import { createPasskeyAuthenticationOptions } from '@/lib/auth/passkey';

export async function POST(request: Request) {
  try {
    const supabase = await getSupabaseServerClient();

    // 1. Generate empty options for discoverable credentials
    const options = await createPasskeyAuthenticationOptions(undefined, []);

    // 2. Save challenge in DB with no user tied to it yet
    const { data: challengeRecord, error: challengeError } = await supabase
      .from('passkey_challenges')
      .insert({
        challenge: options.challenge,
        expires_at: new Date(Date.now() + 5 * 60 * 1000).toISOString() // 5 mins
      })
      .select('challenge_id')
      .single();

    if (challengeError || !challengeRecord) {
      throw new Error('Failed to create challenge');
    }

    const response = NextResponse.json(options);

    // 3. Set a short-lived cookie to track this challenge during the auth flow
    response.cookies.set({
      name: 'pbac_passkey_challenge_id',
      value: challengeRecord.challenge_id,
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      path: '/',
      maxAge: 5 * 60 // 5 minutes
    });

    return response;
  } catch (error) {
    console.error('Passkey generate authentication options error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
