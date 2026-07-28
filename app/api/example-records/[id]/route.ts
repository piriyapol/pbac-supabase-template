import { NextResponse } from "next/server";
import { withAuth } from "@/lib/auth/middleware";
import { buildUserAccessContext, withResourceContext } from "@/lib/auth/accessContext";
import { fetchUserPolicies } from "@/lib/auth/fetchPolicies";
import { checkPermissions } from "@/lib/auth/pbacEngine";
import { getSupabaseServerClient } from "@/utils/supabase/server";
import { logAuditEvent } from "@/lib/logger";

const RESOURCE = "arn:pbac-template:example-records:*";

function recordContext(accessContext: Record<string, any>, record: any) {
  return withResourceContext(accessContext, {
    "resource:owner_id": record.owner_id,
    "resource:created_by": record.created_by,
    "resource:organization_unit_id": record.organization_unit_id,
  });
}

async function updateExampleRecord(request: Request, context: any, payload: any) {
  const supabase = await getSupabaseServerClient();
  const { id } = await context.params;
  const body = await request.json();

  const { data: existingRecord, error: lookupError } = await supabase
    .from("example_records")
    .select("example_record_id, title, description, status, owner_id, organization_unit_id, created_by")
    .eq("example_record_id", id)
    .single();

  if (lookupError || !existingRecord) {
    return NextResponse.json({ error: "Record not found" }, { status: 404 });
  }

  const policies = await fetchUserPolicies(payload.sub, supabase);
  const accessContext = await buildUserAccessContext(payload.sub, supabase);
  const currentRecordAllowed = checkPermissions(
    policies,
    "example-records:Write",
    RESOURCE,
    recordContext(accessContext, existingRecord),
    false
  );

  const nextRecordAllowed = checkPermissions(
    policies,
    "example-records:Write",
    RESOURCE,
    recordContext(accessContext, {
      ...existingRecord,
      organization_unit_id: body.organization_unit_id || existingRecord.organization_unit_id,
    }),
    false
  );

  if (!currentRecordAllowed || !nextRecordAllowed) {
    return NextResponse.json({ error: "Forbidden - record is outside your allowed scope" }, { status: 403 });
  }

  const { data, error } = await supabase
    .from("example_records")
    .update({
      title: body.title,
      description: body.description || null,
      status: body.status || "draft",
      organization_unit_id: body.organization_unit_id || existingRecord.organization_unit_id,
      updated_by: payload.sub,
      updated_at: new Date().toISOString(),
    })
    .eq("example_record_id", id)
    .select("example_record_id, record_key, title, description, status, owner_id, organization_unit_id, created_by, updated_by, created_at, updated_at")
    .single();

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  await logAuditEvent({
    actorId: payload.sub,
    actorEmail: payload.email as string || null,
    action: "UPDATE",
    status: "success",
    severity: "info",
    resourceType: "example_records",
    resourceId: data.example_record_id,
    metadata: { oldValues: existingRecord, newValues: data },
  });

  return NextResponse.json(data);
}

async function deleteExampleRecord(request: Request, context: any, payload: any) {
  const supabase = await getSupabaseServerClient();
  const { id } = await context.params;

  const { data: existingRecord, error: lookupError } = await supabase
    .from("example_records")
    .select("example_record_id, title, description, status, owner_id, organization_unit_id, created_by")
    .eq("example_record_id", id)
    .single();

  if (lookupError || !existingRecord) {
    return NextResponse.json({ error: "Record not found" }, { status: 404 });
  }

  const policies = await fetchUserPolicies(payload.sub, supabase);
  const accessContext = await buildUserAccessContext(payload.sub, supabase);
  const isAllowed = checkPermissions(
    policies,
    "example-records:Delete",
    RESOURCE,
    recordContext(accessContext, existingRecord),
    false
  );

  if (!isAllowed) {
    return NextResponse.json({ error: "Forbidden - record is outside your allowed scope" }, { status: 403 });
  }

  const { error } = await supabase
    .from("example_records")
    .delete()
    .eq("example_record_id", id);

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  await logAuditEvent({
    actorId: payload.sub,
    actorEmail: payload.email as string || null,
    action: "DELETE",
    status: "success",
    severity: "warning",
    resourceType: "example_records",
    resourceId: existingRecord.example_record_id,
    metadata: { oldValues: existingRecord },
  });

  return new NextResponse(null, { status: 204 });
}

export const PUT = withAuth(updateExampleRecord, "example-records:Write", RESOURCE);
export const DELETE = withAuth(deleteExampleRecord, "example-records:Delete", RESOURCE);
