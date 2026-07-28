import { NextResponse } from "next/server";
import { withAuth } from "@/lib/auth/middleware";
import { revokeSession } from "@/lib/auth/session";
import { logAuditEvent } from "@/lib/logger";
import { getSupabaseServerClient } from "@/utils/supabase/server";

async function revokeOwnSession(request: Request, context: { params: Promise<{ id: string }> }, payload: any) {
  const { id } = await context.params;
  const supabase = await getSupabaseServerClient();

  await revokeSession({ supabase, sessionId: id, userId: payload.sub });
  await logAuditEvent({
    actorId: payload.sub,
    actorEmail: typeof payload.email === "string" ? payload.email : null,
    action: "UPDATE",
    severity: "warning",
    resourceType: "auth_sessions",
    resourceId: id,
    metadata: { action: "self_service_session_revoke" },
  });

  return NextResponse.json({ success: true });
}

export const DELETE = withAuth(revokeOwnSession, "users:Write", "arn:pbac-template:users:sessions");
