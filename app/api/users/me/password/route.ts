import { NextResponse } from 'next/server';
import { withAuth } from '@/lib/auth/middleware';
import { hashPassword, verifyPassword } from '@/lib/auth/password';
import { logAuditEvent } from '@/lib/logger';
import { getSupabaseServerClient } from '@/utils/supabase/server';

async function changePassword(request: Request, context: any, payload: any) {
  const supabase = await getSupabaseServerClient();
  const { current_password, new_password } = await request.json();

  if (!current_password || !new_password || new_password.length < 8) {
    return NextResponse.json({ error: 'Current password and a new password with at least 8 characters are required' }, { status: 400 });
  }

  const { data: user, error: lookupError } = await supabase
    .from('users')
    .select('user_id, email, password_hash')
    .eq('user_id', payload.sub)
    .single();

  if (lookupError || !user?.password_hash) {
    return NextResponse.json({ error: 'Password change is unavailable for this account' }, { status: 400 });
  }

  const currentPasswordIsValid = await verifyPassword(user.password_hash, current_password);
  if (!currentPasswordIsValid) {
    return NextResponse.json({ error: 'Current password is incorrect' }, { status: 401 });
  }

  const passwordHash = await hashPassword(new_password);
  const { error } = await supabase
    .from('users')
    .update({
      password_hash: passwordHash,
      failed_login_attempts: 0,
      locked_until: null,
      updated_at: new Date().toISOString(),
    })
    .eq('user_id', payload.sub);

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  await logAuditEvent({
    actorId: payload.sub,
    actorEmail: user.email,
    action: 'UPDATE',
    severity: 'warning',
    resourceType: 'users',
    resourceId: payload.sub,
    metadata: { action: 'self_service_password_change' },
  });

  return NextResponse.json({ success: true });
}

export const PUT = withAuth(changePassword, "users:Write", "arn:pbac-template:users:profile");
