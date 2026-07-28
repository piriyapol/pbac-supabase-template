import { NextResponse } from 'next/server';
import { withAuth } from '@/lib/auth/middleware';
import { getSupabaseServerClient } from '@/utils/supabase/server';

async function getOrganizationUnits() {
  const supabase = await getSupabaseServerClient();
  const { data, error } = await supabase
    .from('organization_units')
    .select('organization_unit_id, organization_unit_code, organization_unit_name')
    .order('organization_unit_name', { ascending: true });

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json(data || []);
}

export const GET = withAuth(getOrganizationUnits, "users:Read", "arn:pbac-template:users:list");
