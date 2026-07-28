import { NextResponse } from 'next/server';
import { withAuth } from '@/lib/auth/middleware';
import { getSupabaseServerClient } from '@/utils/supabase/server';
import { logAuditEvent } from '@/lib/logger';



async function getRoles(request: Request) {
  void request;
  const supabase = await getSupabaseServerClient();
  const { data, error } = await supabase
    .from('roles')
    .select('*, role_policies(policies(policy_name, document))')
    .order('role_name', { ascending: true });

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json(data);
}

async function createRole(request: Request, context: any, payload: any) {
  const supabase = await getSupabaseServerClient();
  try {
    const body = await request.json();
    const { role_name, description } = body;

    if (!role_name) {
      return NextResponse.json({ error: 'Role name is required' }, { status: 400 });
    }

    const { data, error } = await supabase
      .from('roles')
      .insert([{ role_name, description }])
      .select()
      .single();

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    await logAuditEvent({
      actorId: payload.sub,
      actorEmail: typeof payload.email === 'string' ? payload.email : null,
      action: 'CREATE',
      severity: 'warning',
      resourceType: 'roles',
      resourceId: data.role_id,
      metadata: { roleName: data.role_name },
    });

    return NextResponse.json(data, { status: 201 });
  } catch {
    return NextResponse.json({ error: 'Invalid request body' }, { status: 400 });
  }
}

export const GET = withAuth(getRoles, "auth:Read", "arn:pbac-template:auth:roles");
export const POST = withAuth(createRole, "auth:Write", "arn:pbac-template:auth:roles");
