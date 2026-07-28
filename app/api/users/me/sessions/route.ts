import { NextResponse } from "next/server";
import { withAuth } from "@/lib/auth/middleware";
import { getSupabaseServerClient } from "@/utils/supabase/server";

async function getSessions(request: Request, context: any, payload: any) {
  const supabase = await getSupabaseServerClient();
  const { data, error } = await supabase
    .from("auth_sessions")
    .select("auth_session_id, ip_address, user_agent, created_at, expires_at, revoked_at")
    .eq("user_id", payload.sub)
    .order("created_at", { ascending: false });

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json({
    current_session_id: payload.sid || null,
    sessions: data || [],
  });
}

export const GET = withAuth(getSessions, "users:Read", "arn:pbac-template:users:sessions");
