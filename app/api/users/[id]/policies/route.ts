import { NextResponse } from 'next/server';
import { withAuth } from '@/lib/auth/middleware';
import { getSupabaseServerClient } from '@/utils/supabase/server';
import { logAuditEvent } from '@/lib/logger';



async function getUserPolicies(request: Request, context: { params: Promise<{ id: string }> }) {
  void request;
  const supabase = await getSupabaseServerClient();
  const { id } = await context.params;

  const { data, error } = await supabase
    .from('user_policies')
    .select('policy_id')
    .eq('user_id', id);

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  const policyIds = data.map((up: any) => up.policy_id);
  return NextResponse.json(policyIds);
}

async function syncUserPolicies(request: Request, context: { params: Promise<{ id: string }> }, payload: any) {
  const supabase = await getSupabaseServerClient();
  const { id } = await context.params;
  
  try {
    const body = await request.json();
    const { policy_ids } = body; // Array of UUIDs

    if (!Array.isArray(policy_ids)) {
      return NextResponse.json({ error: 'policy_ids must be an array' }, { status: 400 });
    }

    // 1. Delete all existing policies for this user
    const { error: deleteError } = await supabase
      .from('user_policies')
      .delete()
      .eq('user_id', id);

    if (deleteError) {
      return NextResponse.json({ error: deleteError.message }, { status: 500 });
    }

    // 2. Insert new policies if any
    if (policy_ids.length > 0) {
      const inserts = policy_ids.map(policyId => ({
        user_id: id,
        policy_id: policyId
      }));

      const { error: insertError } = await supabase
        .from('user_policies')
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
      resourceType: 'user_policies',
      resourceId: id,
      metadata: { policyIds: policy_ids },
    });

    return NextResponse.json({ success: true });
  } catch {
    return NextResponse.json({ error: 'Invalid request body' }, { status: 400 });
  }
}

export const GET = withAuth(getUserPolicies, "auth:Read", "arn:pbac-template:auth:user-assignments");
export const PUT = withAuth(syncUserPolicies, "auth:Write", "arn:pbac-template:auth:user-assignments");
