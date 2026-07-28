import { NextResponse } from "next/server";
import { withAuth } from "@/lib/auth/middleware";
import { buildUserAccessContext, withResourceContext } from "@/lib/auth/accessContext";
import { fetchUserPolicies } from "@/lib/auth/fetchPolicies";
import { checkPermissions, getRecordAccessFilters, hasUnconditionalAllow } from "@/lib/auth/pbacEngine";
import { getSupabaseServerClient } from "@/utils/supabase/server";
import { logAuditEvent } from "@/lib/logger";

const RESOURCE = "arn:pbac-template:example-records:*";

function applyRecordFilters(query: any, filters: { column: string; value: string }[]) {
  if (filters.length === 0) return null;
  return query.or(filters.map((filter) => `${filter.column}.eq.${filter.value}`).join(","));
}

async function getExampleRecords(request: Request, context: any, payload: any) {
  const supabase = await getSupabaseServerClient();
  const policies = await fetchUserPolicies(payload.sub, supabase);
  const accessContext = await buildUserAccessContext(payload.sub, supabase);
  const hasFullAccess = hasUnconditionalAllow(policies, "example-records:Read", RESOURCE);
  const filters = hasFullAccess ? [] : getRecordAccessFilters(policies, "example-records:Read", RESOURCE, accessContext);

  let query = supabase
    .from("example_records")
    .select("example_record_id, record_key, title, description, status, owner_id, organization_unit_id, created_by, updated_by, created_at, updated_at")
    .order("created_at", { ascending: false });

  if (!hasFullAccess) {
    const filteredQuery = applyRecordFilters(query, filters);
    if (!filteredQuery) {
      return NextResponse.json({
        records: [],
        access: {
          mode: "none",
          filters: [],
          message: "No policy condition grants access to these records.",
        },
      });
    }
    query = filteredQuery;
  }

  const { data, error } = await query;

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  const canCreate = checkPermissions(
    policies,
    "example-records:Write",
    RESOURCE,
    withResourceContext(accessContext, {
      "resource:owner_id": payload.sub,
      "resource:created_by": payload.sub,
      "resource:organization_unit_id": typeof accessContext["request:user.organization_unit_id"] === "string"
        ? accessContext["request:user.organization_unit_id"]
        : null,
    }),
    false
  );

  const records = (data || []).map((record) => {
    const resourceContext = withResourceContext(accessContext, {
      "resource:owner_id": record.owner_id,
      "resource:created_by": record.created_by,
      "resource:organization_unit_id": record.organization_unit_id,
    });

    return {
      ...record,
      capabilities: {
        canUpdate: checkPermissions(policies, "example-records:Write", RESOURCE, resourceContext, false),
        canDelete: checkPermissions(policies, "example-records:Delete", RESOURCE, resourceContext, false),
      },
    };
  });

  return NextResponse.json({
    records,
    access: {
      mode: hasFullAccess ? "all" : "conditional",
      filters,
      canCreate,
      message: hasFullAccess
        ? "Unconditional policy grants access to all example records."
        : "Policy conditions were translated into row filters before data was returned.",
    },
  });
}

async function createExampleRecord(request: Request, context: any, payload: any) {
  const supabase = await getSupabaseServerClient();
  const policies = await fetchUserPolicies(payload.sub, supabase);
  const accessContext = await buildUserAccessContext(payload.sub, supabase);
  const body = await request.json();
  const organizationUnitId = body.organization_unit_id || accessContext["request:user.organization_unit_id"];

  const resourceContext = withResourceContext(accessContext, {
    "resource:owner_id": payload.sub,
    "resource:created_by": payload.sub,
    "resource:organization_unit_id": typeof organizationUnitId === "string" ? organizationUnitId : null,
  });

  const isAllowed = checkPermissions(policies, "example-records:Write", RESOURCE, resourceContext, false);
  if (!isAllowed) {
    return NextResponse.json({ error: "Forbidden - record would be outside your allowed scope" }, { status: 403 });
  }

  if (!body.title || typeof body.title !== "string") {
    return NextResponse.json({ error: "Title is required" }, { status: 400 });
  }

  const { data, error } = await supabase
    .from("example_records")
    .insert({
      record_key: `custom-${crypto.randomUUID()}`,
      title: body.title,
      description: body.description || null,
      status: body.status || "draft",
      owner_id: payload.sub,
      organization_unit_id: organizationUnitId,
      created_by: payload.sub,
      updated_by: payload.sub,
    })
    .select("example_record_id, record_key, title, description, status, owner_id, organization_unit_id, created_by, updated_by, created_at, updated_at")
    .single();

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  await logAuditEvent({
    actorId: payload.sub,
    actorEmail: payload.email as string || null,
    action: "CREATE",
    status: "success",
    severity: "info",
    resourceType: "example_records",
    resourceId: data.example_record_id,
    metadata: { newValues: data },
  });

  return NextResponse.json(data, { status: 201 });
}

export const GET = withAuth(getExampleRecords, "example-records:Read", RESOURCE);
export const POST = withAuth(createExampleRecord, "example-records:Write", RESOURCE);
