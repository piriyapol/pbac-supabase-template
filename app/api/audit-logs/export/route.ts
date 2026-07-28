import { NextResponse } from "next/server";
import { withAuth } from "@/lib/auth/middleware";
import { applyAuditLogFilters, toCsvAuditLogs, toOcsfAuditLogs } from "@/lib/audit/auditLogFilters";
import { logAuditEvent } from "@/lib/logger";
import { createSupabaseServiceClient } from "@/utils/supabase/service-role";

async function exportAuditLogs(request: Request, context: any, payload: any) {
  const url = new URL(request.url);
  const format = url.searchParams.get("format") === "csv" ? "csv" : "json";
  const filters = {
    range: url.searchParams.get("range") || "24h",
    search: url.searchParams.get("search") || "",
    severity: url.searchParams.get("severity") || "all",
  };

  const supabase = createSupabaseServiceClient();
  let query = supabase.from("audit_logs").select("*");
  query = applyAuditLogFilters(query, filters);

  const { data, error } = await query.order("timestamp", { ascending: false }).limit(5000);

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  const logs = data || [];
  await logAuditEvent({
    actorId: payload.sub,
    actorEmail: typeof payload.email === "string" ? payload.email : null,
    action: "EXPORT",
    severity: "warning",
    resourceType: "audit_logs",
    metadata: {
      format,
      filters,
      exportedRows: logs.length,
    },
  });

  const date = new Date().toISOString().split("T")[0];
  if (format === "csv") {
    return new NextResponse(toCsvAuditLogs(logs), {
      headers: {
        "Content-Type": "text/csv; charset=utf-8",
        "Content-Disposition": `attachment; filename="audit-logs-${date}.csv"`,
      },
    });
  }

  return new NextResponse(JSON.stringify(toOcsfAuditLogs(logs), null, 2), {
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Content-Disposition": `attachment; filename="audit-logs-ocsf-${date}.json"`,
    },
  });
}

export const GET = withAuth(exportAuditLogs, "audit:Export", "arn:pbac-template:audit:exports");
