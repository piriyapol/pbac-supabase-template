import { NextResponse } from 'next/server';
import { withAuth } from '@/lib/auth/middleware';
import { getSupabaseServerClient } from '@/utils/supabase/server';
import { logAuditEvent } from '@/lib/logger';

const editableFields = [
  'username',
  'display_name',
  'given_name',
  'family_name',
  'email',
  'email_verified',
  'phone_number',
  'phone_verified',
  'job_title',
  'organization_unit_id',
  'status',
  'mfa_enabled',
  'locked_until',
  'locale',
  'timezone',
];

async function updateUser(request: Request, context: { params: Promise<{ id: string }> }, payload: any) {
  const supabase = await getSupabaseServerClient();
  const { id } = await context.params;
  const body = await request.json();

  const updates = Object.fromEntries(
    editableFields
      .filter((field) => Object.prototype.hasOwnProperty.call(body, field))
      .map((field) => [field, body[field] === '' ? null : body[field]])
  );

  if (Object.keys(updates).length === 0) {
    return NextResponse.json({ error: 'No supported user fields provided' }, { status: 400 });
  }

  if (updates.status === 'active') {
    updates.deactivated_at = null;
  }

  if (updates.status && updates.status !== 'active') {
    updates.deactivated_at = new Date().toISOString();
  }

  updates.updated_at = new Date().toISOString();

  const { data, error } = await supabase
    .from('users')
    .update(updates)
    .eq('user_id', id)
    .select('user_id, username, display_name, email, status')
    .single();

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  await logAuditEvent({
    actorId: payload.sub,
    actorEmail: payload.email as string || null,
    action: 'UPDATE',
    severity: 'warning',
    resourceType: 'users',
    resourceId: id,
    metadata: { updatedFields: Object.keys(updates), user: data.email },
  });

  return NextResponse.json(data);
}

async function deactivateUser(request: Request, context: { params: Promise<{ id: string }> }, payload: any) {
  const supabase = await getSupabaseServerClient();
  const { id } = await context.params;

  const { data, error } = await supabase
    .from('users')
    .update({
      status: 'inactive',
      deactivated_at: new Date().toISOString(),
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
    action: 'DELETE',
    severity: 'critical',
    resourceType: 'users',
    resourceId: id,
    metadata: { deactivatedUser: data.email, mode: 'soft_delete' },
  });

  return NextResponse.json({ success: true });
}

export const PUT = withAuth(updateUser, "users:Write", "arn:pbac-template:users:list");
export const DELETE = withAuth(deactivateUser, "users:Delete", "arn:pbac-template:users:list");
