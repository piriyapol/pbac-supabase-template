import { NextResponse } from 'next/server';
import { withAuth } from '@/lib/auth/middleware';
import { getSupabaseServerClient } from '@/utils/supabase/server';



async function updateRole(request: Request, context: { params: Promise<{ id: string }> }) {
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

    return NextResponse.json(data);
  } catch {
    return NextResponse.json({ error: 'Invalid request body' }, { status: 400 });
  }
}

async function deleteRole(request: Request, context: { params: Promise<{ id: string }> }) {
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

  return new NextResponse(null, { status: 204 });
}

export const PUT = withAuth(updateRole, "auth:Write", "arn:pbac-template:auth:roles");
export const DELETE = withAuth(deleteRole, "auth:Write", "arn:pbac-template:auth:roles");
