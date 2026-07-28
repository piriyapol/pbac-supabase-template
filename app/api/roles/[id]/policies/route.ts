import { NextResponse } from 'next/server';
import { withAuth } from '@/lib/auth/middleware';
import { getSupabaseServerClient } from '@/utils/supabase/server';
import { logAuditEvent } from '@/lib/logger';



async function getRolePolicies(request: Request, context: { params: Promise<{ id: string }> }) {
  void request;
  const supabase = await getSupabaseServerClient();
  const { id } = await context.params;

  const { data, error } = await supabase
    .from('role_policies')
    .select('policy_id')
    .eq('role_id', id);

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  const policyIds = data.map((rp: any) => rp.policy_id);
  return NextResponse.json(policyIds);
}

async function syncRolePolicies(request: Request, context: { params: Promise<{ id: string }> }, payload: any) {
  const supabase = await getSupabaseServerClient();
  const { id } = await context.params;
  
  try {
    const body = await request.json();
    const { policy_ids } = body; // Array of UUIDs

    if (!Array.isArray(policy_ids)) {
      return NextResponse.json({ error: 'policy_ids must be an array' }, { status: 400 });
    }

    // Since Supabase REST doesn't have a built-in "sync" for many-to-many, 
    // we delete existing and insert new ones.
    
    // 1. Delete all existing policies for this role
    const { error: deleteError } = await supabase
      .from('role_policies')
      .delete()
      .eq('role_id', id);

    if (deleteError) {
      return NextResponse.json({ error: deleteError.message }, { status: 500 });
    }

    // 2. Insert new policies if any
    if (policy_ids.length > 0) {
      const inserts = policy_ids.map(policyId => ({
        role_id: id,
        policy_id: policyId
      }));

      const { error: insertError } = await supabase
        .from('role_policies')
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
      resourceType: 'role_policies',
      resourceId: id,
      metadata: { policyIds: policy_ids },
    });

    return NextResponse.json({ success: true });
  } catch {
    return NextResponse.json({ error: 'Invalid request body' }, { status: 400 });
  }
}

export const GET = withAuth(getRolePolicies, "auth:Read", "arn:pbac-template:auth:roles");
export const PUT = withAuth(syncRolePolicies, "auth:Write", "arn:pbac-template:auth:roles");
