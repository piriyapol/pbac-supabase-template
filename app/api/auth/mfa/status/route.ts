import { NextResponse } from 'next/server';
import { withAuth } from '@/lib/auth/middleware';
import { getSupabaseServerClient } from '@/utils/supabase/server';

async function mfaStatus(request: Request, context: any, user: any) {
  try {
    const supabase = await getSupabaseServerClient();
    
    const { data: dbUser } = await supabase
      .from('users')
      .select('mfa_enabled')
      .eq('user_id', user.sub)
      .single();

    return NextResponse.json({ mfaEnabled: dbUser?.mfa_enabled || false });
  } catch (error) {
    console.error('MFA status error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}

export const GET = withAuth(mfaStatus);
