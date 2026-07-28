import { NextResponse } from 'next/server';
import { withAuth } from '@/lib/auth/middleware';
import { getSupabaseServerClient } from '@/utils/supabase/server';
import { logAuditEvent } from '@/lib/logger';

async function disableMFA(request: Request, context: any, user: any) {
  try {
    const supabase = await getSupabaseServerClient();
    
    // Delete factors
    await supabase
      .from('mfa_factors')
      .delete()
      .eq('user_id', user.sub);
      
    // Disable MFA for user
    await supabase
      .from('users')
      .update({ mfa_enabled: false, updated_at: new Date().toISOString() })
      .eq('user_id', user.sub);

    await logAuditEvent({
      actorId: user.sub,
      actorEmail: user.email,
      action: 'DISABLE_MFA',
      resourceType: 'users',
      resourceId: user.sub,
      severity: 'warning'
    });

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('MFA disable error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}

export const POST = withAuth(disableMFA);
