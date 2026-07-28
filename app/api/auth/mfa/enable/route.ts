import { NextResponse } from 'next/server';
import { withAuth } from '@/lib/auth/middleware';
import { getSupabaseServerClient } from '@/utils/supabase/server';
import { verifyTOTP } from '@/lib/auth/mfa';
import { logAuditEvent } from '@/lib/logger';

async function enableMFA(request: Request, context: any, user: any) {
  try {
    const supabase = await getSupabaseServerClient();
    const { code } = await request.json();
    
    if (!code) {
      return NextResponse.json({ error: 'Code is required' }, { status: 400 });
    }

    const { data: factor } = await supabase
      .from('mfa_factors')
      .select('mfa_factor_id, secret')
      .eq('user_id', user.sub)
      .eq('factor_type', 'totp')
      .eq('is_verified', false)
      .single();

    if (!factor) {
      return NextResponse.json({ error: 'No pending MFA setup found' }, { status: 400 });
    }

    const isValid = verifyTOTP(code, factor.secret);

    if (!isValid) {
      return NextResponse.json({ error: 'Invalid verification code' }, { status: 400 });
    }

    // Mark factor as verified
    await supabase
      .from('mfa_factors')
      .update({ is_verified: true, updated_at: new Date().toISOString() })
      .eq('mfa_factor_id', factor.mfa_factor_id);
      
    // Enable MFA for user
    await supabase
      .from('users')
      .update({ mfa_enabled: true, updated_at: new Date().toISOString() })
      .eq('user_id', user.sub);

    await logAuditEvent({
      actorId: user.sub,
      actorEmail: user.email,
      action: 'ENABLE_MFA',
      resourceType: 'users',
      resourceId: user.sub,
    });

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('MFA enable error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}

export const POST = withAuth(enableMFA);
