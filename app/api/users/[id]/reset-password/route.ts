import { NextResponse } from 'next/server';
import { withAuth } from '@/lib/auth/middleware';
import { hashPassword } from '@/lib/auth/password';
import { logAuditEvent } from '@/lib/logger';
import { getSupabaseServerClient } from '@/utils/supabase/server';

function generateTemporaryPassword() {
  return `Tmp-${crypto.randomUUID().replaceAll('-', '').slice(0, 14)}!`;
}

async function resetPassword(request: Request, context: { params: Promise<{ id: string }> }, payload: any) {
  const supabase = await getSupabaseServerClient();
  const { id } = await context.params;
  const temporaryPassword = generateTemporaryPassword();
  const passwordHash = await hashPassword(temporaryPassword);

  const { data, error } = await supabase
    .from('users')
    .update({
      password_hash: passwordHash,
      failed_login_attempts: 0,
      locked_until: null,
      updated_at: new Date().toISOString(),
    })
    .eq('user_id', id)
    .select('user_id, email')
    .single();

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  await logAuditEvent({
    actorId: payload.sub,
    actorEmail: payload.email as string || null,
    action: 'UPDATE',
    severity: 'critical',
    resourceType: 'users',
    resourceId: id,
    metadata: { action: 'password_reset', user: data.email },
  });

  return NextResponse.json({
    temporary_password: temporaryPassword,
    message: 'Temporary password generated. Show it once and ask the user to change it after sign-in.',
  });
}

export const POST = withAuth(resetPassword, "users:Write", "arn:pbac-template:users:list");
