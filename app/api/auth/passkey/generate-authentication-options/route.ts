import { NextResponse } from 'next/server';
import { getSupabaseServerClient } from '@/utils/supabase/server';
import { createPasskeyAuthenticationOptions } from '@/lib/auth/passkey';

export async function POST(request: Request) {
  try {
    const supabase = await getSupabaseServerClient();
    const { email } = await request.json();

    if (!email) {
      return NextResponse.json({ error: 'Email is required' }, { status: 400 });
    }

    // Get user by email
    const { data: user, error: userError } = await supabase
      .from('users')
      .select('user_id, status')
      .eq('email', email)
      .single();

    if (userError || !user) {
      // Even if user doesn't exist, we return generic options to prevent user enumeration
      const options = await createPasskeyAuthenticationOptions(undefined, []);
      return NextResponse.json(options);
    }

    if (user.status !== 'active') {
      return NextResponse.json({ error: `Account is ${user.status}` }, { status: 403 });
    }

    const { data: credentials } = await supabase
      .from('passkey_credentials')
      .select('*')
      .eq('user_id', user.user_id);

    const options = await createPasskeyAuthenticationOptions(
      { id: user.user_id },
      credentials || []
    );

    // Save challenge
    await supabase
      .from('passkey_challenges')
      .insert({
        user_id: user.user_id,
        challenge: options.challenge,
        expires_at: new Date(Date.now() + 5 * 60 * 1000).toISOString() // 5 mins
      });

    return NextResponse.json(options);
  } catch (error) {
    console.error('Passkey generate authentication options error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
