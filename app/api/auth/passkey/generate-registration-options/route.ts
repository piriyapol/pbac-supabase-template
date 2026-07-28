import { NextResponse } from 'next/server';
import { withAuth } from '@/lib/auth/middleware';
import { getSupabaseServerClient } from '@/utils/supabase/server';
import { createPasskeyRegistrationOptions } from '@/lib/auth/passkey';

async function generateRegistrationOptions(request: Request, context: any, user: any) {
  try {
    const supabase = await getSupabaseServerClient();
    
    const { data: credentials } = await supabase
      .from('passkey_credentials')
      .select('*')
      .eq('user_id', user.sub);

    const options = await createPasskeyRegistrationOptions(
      { id: user.sub, email: user.email },
      credentials || []
    );

    // Save challenge
    await supabase
      .from('passkey_challenges')
      .insert({
        user_id: user.sub,
        challenge: options.challenge,
        expires_at: new Date(Date.now() + 5 * 60 * 1000).toISOString() // 5 mins
      });

    return NextResponse.json(options);
  } catch (error) {
    console.error('Passkey generate registration options error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}

export const GET = withAuth(generateRegistrationOptions);
