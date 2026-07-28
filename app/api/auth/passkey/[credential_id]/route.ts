import { NextResponse } from 'next/server';
import { withAuth } from '@/lib/auth/middleware';
import { getSupabaseServerClient } from '@/utils/supabase/server';
import { logAuditEvent } from '@/lib/logger';

async function deletePasskey(request: Request, context: any, user: any) {
  try {
    const { credential_id } = await context.params;
    const supabase = await getSupabaseServerClient();
    
    // Delete credential
    await supabase
      .from('passkey_credentials')
      .delete()
      .eq('credential_id', credential_id)
      .eq('user_id', user.sub);

    await logAuditEvent({
      actorId: user.sub,
      actorEmail: user.email,
      action: 'DELETE_PASSKEY',
      resourceType: 'users',
      resourceId: user.sub,
      severity: 'warning'
    });

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('Delete passkey error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}

export const DELETE = withAuth(deletePasskey);
