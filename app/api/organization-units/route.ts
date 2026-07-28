import { NextResponse } from 'next/server';
import { withAuth } from '@/lib/auth/middleware';
import { getSupabaseServerClient } from '@/utils/supabase/server';
import { logAuditEvent } from '@/lib/logger';

function normalizeOrgUnitCode(value: string) {
  return value
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 50);
}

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

async function createOrganizationUnit(request: Request, context: any, payload: any) {
  const supabase = await getSupabaseServerClient();
  const body = await request.json();
  const organizationUnitName = String(body.organization_unit_name || "").trim();
  const organizationUnitCode = normalizeOrgUnitCode(String(body.organization_unit_code || organizationUnitName));

  if (!organizationUnitName) {
    return NextResponse.json({ error: "Organization unit name is required" }, { status: 400 });
  }

  const { data, error } = await supabase
    .from('organization_units')
    .insert({
      organization_unit_name: organizationUnitName,
      organization_unit_code: organizationUnitCode || null,
    })
    .select('organization_unit_id, organization_unit_code, organization_unit_name')
    .single();

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  await logAuditEvent({
    actorId: payload.sub,
    actorEmail: typeof payload.email === 'string' ? payload.email : null,
    action: 'CREATE',
    severity: 'warning',
    resourceType: 'organization_units',
    resourceId: data.organization_unit_id,
    metadata: { organizationUnitName: data.organization_unit_name, organizationUnitCode: data.organization_unit_code },
  });

  return NextResponse.json(data, { status: 201 });
}

export const GET = withAuth(getOrganizationUnits, "organization-units:Read", "arn:pbac-template:organization-units:list");
export const POST = withAuth(createOrganizationUnit, "organization-units:Write", "arn:pbac-template:organization-units:list");
