import { NextResponse } from 'next/server';
import { withAuth } from '@/lib/auth/middleware';
import { getSupabaseServerClient } from '@/utils/supabase/server';
import { logAuditEvent } from '@/lib/logger';



async function updatePolicy(request: Request, context: { params: Promise<{ id: string }> }, payload: any) {
  const supabase = await getSupabaseServerClient();
  try {
    const { id } = await context.params;
    const body = await request.json();
    const { policy_name, description, document } = body;

    const { data, error } = await supabase
      .from('policies')
      .update({ policy_name, description, document, updated_at: new Date().toISOString() })
      .eq('policy_id', id)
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
      resourceType: 'policies',
      resourceId: data.policy_id,
      metadata: { policyName: data.policy_name },
    });

    return NextResponse.json(data);
  } catch {
    return NextResponse.json({ error: 'Invalid request body' }, { status: 400 });
  }
}

async function deletePolicy(request: Request, context: { params: Promise<{ id: string }> }, payload: any) {
  void request;
  const supabase = await getSupabaseServerClient();
  const { id } = await context.params;
  
  const { error } = await supabase
    .from('policies')
    .delete()
    .eq('policy_id', id);

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  await logAuditEvent({
    actorId: payload.sub,
    actorEmail: typeof payload.email === 'string' ? payload.email : null,
    action: 'DELETE',
    severity: 'critical',
    resourceType: 'policies',
    resourceId: id,
  });

  return new NextResponse(null, { status: 204 });
}

export const PUT = withAuth(updatePolicy, "auth:Write", "arn:pbac-template:auth:policies");
export const DELETE = withAuth(deletePolicy, "auth:Write", "arn:pbac-template:auth:policies");
