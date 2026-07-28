import { NextResponse } from 'next/server';
import { withAuth } from '@/lib/auth/middleware';
import { getSupabaseServerClient } from '@/utils/supabase/server';
import { logAuditEvent } from '@/lib/logger';



async function getUserRoles(request: Request, context: { params: Promise<{ id: string }> }) {
  void request;
  const supabase = await getSupabaseServerClient();
  const { id } = await context.params;

  const { data, error } = await supabase
    .from('user_roles')
    .select('role_id')
    .eq('user_id', id);

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  const roleIds = data.map((ur: any) => ur.role_id);
  return NextResponse.json(roleIds);
}

async function syncUserRoles(request: Request, context: { params: Promise<{ id: string }> }, payload: any) {
  const supabase = await getSupabaseServerClient();
  const { id } = await context.params;
  
  try {
    const body = await request.json();
    const { role_ids } = body; // Array of UUIDs

    if (!Array.isArray(role_ids)) {
      return NextResponse.json({ error: 'role_ids must be an array' }, { status: 400 });
    }

    // 1. Delete all existing roles for this user
    const { error: deleteError } = await supabase
      .from('user_roles')
      .delete()
      .eq('user_id', id);

    if (deleteError) {
      return NextResponse.json({ error: deleteError.message }, { status: 500 });
    }

    // 2. Insert new roles if any
    if (role_ids.length > 0) {
      const inserts = role_ids.map(roleId => ({
        user_id: id,
        role_id: roleId
      }));

      const { error: insertError } = await supabase
        .from('user_roles')
        .insert(inserts);

      if (insertError) {
        return NextResponse.json({ error: insertError.message }, { status: 500 });
      }
    }

    await logAuditEvent({
      actorId: payload.sub,
      actorEmail: typeof payload.email === 'string' ? payload.email : null,
      action: 'UPDATE',
      severity: 'warning',
      resourceType: 'user_roles',
      resourceId: id,
      metadata: { roleIds: role_ids },
    });

    return NextResponse.json({ success: true });
  } catch {
    return NextResponse.json({ error: 'Invalid request body' }, { status: 400 });
  }
}

export const GET = withAuth(getUserRoles, "auth:Read", "arn:pbac-template:auth:user-assignments");
export const PUT = withAuth(syncUserRoles, "auth:Write", "arn:pbac-template:auth:user-assignments");
