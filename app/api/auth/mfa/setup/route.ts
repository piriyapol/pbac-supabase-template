import { NextResponse } from 'next/server';
import { withAuth } from '@/lib/auth/middleware';
import { getSupabaseServerClient } from '@/utils/supabase/server';
import { setupTOTP } from '@/lib/auth/mfa';

async function setupMFA(request: Request, context: any, user: any) {
  try {
    const supabase = await getSupabaseServerClient();
    
    // Check if MFA is already enabled
    const { data: dbUser } = await supabase
      .from('users')
      .select('mfa_enabled')
      .eq('user_id', user.sub)
      .single();

    if (dbUser?.mfa_enabled) {
      return NextResponse.json({ error: 'MFA is already enabled' }, { status: 400 });
    }

    const { secret, qrCodeUrl } = await setupTOTP(user.email);

    // Save secret
    const { error: upsertError } = await supabase
      .from('mfa_factors')
      .upsert({
        user_id: user.sub,
        factor_type: 'totp',
        secret: secret,
        is_verified: false
      }, { onConflict: 'user_id, factor_type' });

    if (upsertError) {
      console.error('MFA upsert error:', upsertError);
      throw new Error(upsertError.message);
    }

    return NextResponse.json({ secret, qrCodeUrl });
  } catch (error: any) {
    console.error('MFA setup error:', error);
    return NextResponse.json({ error: error.message || 'Internal server error' }, { status: 500 });
  }
}

export const POST = withAuth(setupMFA);
