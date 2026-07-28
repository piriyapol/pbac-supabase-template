import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { verifyToken } from "@/lib/auth/jwt";
import { revokeSession } from "@/lib/auth/session";
import { logAuditEvent } from "@/lib/logger";
import { createSupabaseServiceClient } from "@/utils/supabase/service-role";

export async function POST() {
  const cookieStore = await cookies();
  const token = cookieStore.get("pbac_template_token")?.value;
  const response = NextResponse.json({ success: true });

  if (token) {
    const payload = await verifyToken(token);
    if (payload?.sub && typeof payload.sid === "string") {
      const supabase = createSupabaseServiceClient();
      await revokeSession({ supabase, sessionId: payload.sid, userId: payload.sub });
      await logAuditEvent({
        actorId: payload.sub,
        actorEmail: typeof payload.email === "string" ? payload.email : null,
        action: "LOGOUT",
        resourceType: "auth_sessions",
        resourceId: payload.sid,
      });
    }
  }

  response.cookies.set("pbac_template_token", "", { path: "/", maxAge: 0 });
  response.cookies.set("pbac_template_actor_id", "", { path: "/", maxAge: 0 });
  response.cookies.set("pbac_template_actor_email", "", { path: "/", maxAge: 0 });

  return response;
}
