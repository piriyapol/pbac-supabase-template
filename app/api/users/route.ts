import { NextResponse } from 'next/server';
import { withAuth } from '@/lib/auth/middleware';
import { getSupabaseServerClient } from '@/utils/supabase/server';
import { fetchUserPolicies } from '@/lib/auth/fetchPolicies';
import { summarizePolicyDocuments } from '@/lib/auth/accessSummary';
import { hashPassword } from '@/lib/auth/password';
import { logAuditEvent } from '@/lib/logger';

function generateTemporaryPassword() {
  return `Tmp-${crypto.randomUUID().replaceAll('-', '').slice(0, 14)}!`;
}


async function getUsers(request: Request) {
  void request;
  const supabase = await getSupabaseServerClient();
  const { data, error } = await supabase
    .from('users')
    .select(`
      user_id,
      username,
      user_code,
      display_name,
      given_name,
      family_name,
      email,
      email_verified,
      phone_number,
      phone_verified,
      status,
      mfa_enabled,
      failed_login_attempts,
      last_login_at,
      locked_until,
      job_title,
      locale,
      timezone,
      organization_unit_id,
      organization_units(organization_unit_name),
      user_roles(roles(role_name)),
      user_policies(policies(policy_name)),
      group_memberships(groups(group_name))
    `)
    .order('display_name', { ascending: true });

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  const users = await Promise.all((data || []).map(async (user: any) => {
    const policyDocuments = await fetchUserPolicies(user.user_id, supabase);

    return {
      ...user,
      organization_unit_name: user.organization_units?.organization_unit_name || null,
      role_names: user.user_roles?.map((row: any) => row.roles?.role_name).filter(Boolean) || [],
      direct_policy_names: user.user_policies?.map((row: any) => row.policies?.policy_name).filter(Boolean) || [],
      group_names: user.group_memberships?.map((row: any) => row.groups?.group_name).filter(Boolean) || [],
      access_summary: summarizePolicyDocuments(policyDocuments),
    };
  }));

  return NextResponse.json(users);
}

async function createUser(request: Request, context: any, payload: any) {
  const supabase = await getSupabaseServerClient();
  const body = await request.json();

  if (!body.email || !body.username || !body.display_name || !body.given_name || !body.family_name) {
    return NextResponse.json({ error: 'email, username, display_name, given_name, and family_name are required' }, { status: 400 });
  }

  const temporaryPassword = body.password || generateTemporaryPassword();
  const passwordHash = await hashPassword(temporaryPassword);

  const { data, error } = await supabase
    .from('users')
    .insert({
      user_code: body.user_code || `usr-${crypto.randomUUID().slice(0, 8)}`,
      username: body.username,
      display_name: body.display_name,
      given_name: body.given_name,
      family_name: body.family_name,
      email: body.email,
      email_verified: Boolean(body.email_verified),
      phone_number: body.phone_number || null,
      phone_verified: Boolean(body.phone_verified),
      job_title: body.job_title || null,
      organization_unit_id: body.organization_unit_id || null,
      status: body.status || 'active',
      mfa_enabled: Boolean(body.mfa_enabled),
      locale: body.locale || 'en',
      timezone: body.timezone || 'UTC',
      password_hash: passwordHash,
      failed_login_attempts: 0,
    })
    .select('user_id, username, display_name, email, status')
    .single();

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  await logAuditEvent({
    actorId: payload.sub,
    actorEmail: payload.email as string || null,
    action: 'CREATE',
    severity: 'warning',
    resourceType: 'users',
    resourceId: data.user_id,
    metadata: { createdUser: data.email },
  });

  return NextResponse.json({ user: data, temporary_password: temporaryPassword }, { status: 201 });
}

export const GET = withAuth(getUsers, "users:Read", "arn:pbac-template:users:list");
export const POST = withAuth(createUser, "users:Write", "arn:pbac-template:users:list");
