import { NextResponse } from 'next/server';
import { withAuth } from '@/lib/auth/middleware';
import { getSupabaseServerClient } from '@/utils/supabase/server';
import { logAuditEvent } from '@/lib/logger';



async function getPolicies(request: Request) {
  void request;
  const supabase = await getSupabaseServerClient();
  const { data, error } = await supabase
    .from('policies')
    .select('*')
    .order('created_at', { ascending: false });

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json(data);
}

async function createPolicy(request: Request, context: any, payload: any) {
  const supabase = await getSupabaseServerClient();
  try {
    const body = await request.json();
    const { policy_name, description, document } = body;

    if (!policy_name || !document) {
      return NextResponse.json({ error: 'Policy name and document are required' }, { status: 400 });
    }

    const { data, error } = await supabase
      .from('policies')
      .insert([{ policy_name, description, document }])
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
      resourceType: 'policies',
      resourceId: data.policy_id,
      metadata: { policyName: data.policy_name },
    });

    return NextResponse.json(data, { status: 201 });
  } catch {
    return NextResponse.json({ error: 'Invalid request body' }, { status: 400 });
  }
}

export const GET = withAuth(getPolicies, "auth:Read", "arn:pbac-template:auth:policies");
export const POST = withAuth(createPolicy, "auth:Write", "arn:pbac-template:auth:policies");
