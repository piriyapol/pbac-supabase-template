import { NextResponse } from 'next/server';
import { withAuth } from '@/lib/auth/middleware';
import { getSupabaseServerClient } from '@/utils/supabase/server';
import { logAuditEvent } from '@/lib/logger';



async function updateRole(request: Request, context: { params: Promise<{ id: string }> }, payload: any) {
  const supabase = await getSupabaseServerClient();
  try {
    const { id } = await context.params;
    const body = await request.json();
    const { role_name, description } = body;

    const { data, error } = await supabase
      .from('roles')
      .update({ role_name, description })
      .eq('role_id', id)
      .select()
      .single();

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    await logAuditEvent({
      actorId: payload.sub,
      actorEmail: typeof payload.email === 'string' ? payload.email : null,
      action: 'UPDATE',
      severity: 'warning',
      resourceType: 'roles',
      resourceId: data.role_id,
      metadata: { roleName: data.role_name },
    });

    return NextResponse.json(data);
  } catch {
    return NextResponse.json({ error: 'Invalid request body' }, { status: 400 });
  }
}

async function deleteRole(request: Request, context: { params: Promise<{ id: string }> }, payload: any) {
  void request;
  const supabase = await getSupabaseServerClient();
  const { id } = await context.params;
  
  const { error } = await supabase
    .from('roles')
    .delete()
    .eq('role_id', id);

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  await logAuditEvent({
    actorId: payload.sub,
    actorEmail: typeof payload.email === 'string' ? payload.email : null,
    action: 'DELETE',
    severity: 'critical',
    resourceType: 'roles',
    resourceId: id,
  });

  return new NextResponse(null, { status: 204 });
}

export const PUT = withAuth(updateRole, "auth:Write", "arn:pbac-template:auth:roles");
export const DELETE = withAuth(deleteRole, "auth:Write", "arn:pbac-template:auth:roles");
