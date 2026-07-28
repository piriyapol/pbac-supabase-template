import { NextResponse } from 'next/server';
import { withAuth } from '@/lib/auth/middleware';
import { getSupabaseServerClient } from '@/utils/supabase/server';

async function listPasskeys(request: Request, context: any, user: any) {
  try {
    const supabase = await getSupabaseServerClient();
    
    const { data: credentials } = await supabase
      .from('passkey_credentials')
      .select('credential_id, created_at, last_used_at, device_type')
      .eq('user_id', user.sub);

    return NextResponse.json({ passkeys: credentials || [] });
  } catch (error) {
    console.error('List passkeys error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}

export const GET = withAuth(listPasskeys);
