import { NextResponse } from 'next/server';
import { withAuth } from '@/lib/auth/middleware';
import { getSupabaseServerClient } from '@/utils/supabase/server';
import { fetchUserPolicies } from '@/lib/auth/fetchPolicies';
import { summarizePolicyDocuments } from '@/lib/auth/accessSummary';


const getProfileHandler = async (request: Request, context: any, payload: any) => {
  const supabase = await getSupabaseServerClient();
  const userId = payload.sub;

  const { data: user, error } = await supabase
    .from('users')
    .select(`
      user_id,
      user_code,
      username,
      display_name,
      given_name,
      family_name,
      email,
      email_verified,
      phone_number,
      phone_verified,
      job_title,
      status,
      mfa_enabled,
      last_login_at,
      locale,
      timezone,
      organization_units(organization_unit_name),
      user_roles(roles(role_name)),
      user_policies(policies(policy_name)),
      group_memberships(groups(group_name))
    `)
    .eq('user_id', userId)
    .single();

  if (error) {
    return NextResponse.json({ error: 'Database error' }, { status: 500 });
  }

  const policyDocuments = await fetchUserPolicies(userId, supabase);
  const typedUser = user as any;

  return NextResponse.json({
    ...typedUser,
    organization_unit_name: typedUser.organization_units?.organization_unit_name || null,
    role_names: typedUser.user_roles?.map((row: any) => row.roles?.role_name).filter(Boolean) || [],
    direct_policy_names: typedUser.user_policies?.map((row: any) => row.policies?.policy_name).filter(Boolean) || [],
    group_names: typedUser.group_memberships?.map((row: any) => row.groups?.group_name).filter(Boolean) || [],
    access_summary: summarizePolicyDocuments(policyDocuments),
  });
};

const updateProfileHandler = async (request: Request, context: any, payload: any) => {
  try {
    const supabase = await getSupabaseServerClient();
    const { display_name, given_name, family_name, phone_number, job_title, timezone, locale } = await request.json();
    const userId = payload.sub;

    if (!display_name || !given_name || !family_name) {
      return NextResponse.json({ error: 'Display name, given name, and family name are required' }, { status: 400 });
    }

    const { data, error } = await supabase
      .from('users')
      .update({
        display_name,
        given_name,
        family_name,
        phone_number,
        job_title,
        timezone,
        locale,
        updated_at: new Date().toISOString(),
      })
      .eq('user_id', userId)
      .select('user_id, display_name, given_name, family_name, email, phone_number, job_title, timezone, locale, status')
      .single();

    if (error) {
      console.error('Update profile error:', error);
      return NextResponse.json({ error: 'Database error' }, { status: 500 });
    }

    return NextResponse.json(data);
  } catch (error) {
    console.error('Update profile generic error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
};

export const GET = withAuth(getProfileHandler, "users:Read", "arn:pbac-template:users:profile");
export const PUT = withAuth(updateProfileHandler, "users:Write", "arn:pbac-template:users:profile");
