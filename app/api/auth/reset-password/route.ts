import { NextResponse } from "next/server";
import { hashPassword } from "@/lib/auth/password";
import { hashToken } from "@/lib/auth/session";
import { logAuditEvent } from "@/lib/logger";
import { createSupabaseServiceClient } from "@/utils/supabase/service-role";

export async function POST(request: Request) {
  const { token, new_password } = await request.json();

  if (!token || !new_password || new_password.length < 8) {
    return NextResponse.json({ error: "A valid reset token and a new password with at least 8 characters are required" }, { status: 400 });
  }

  const supabase = createSupabaseServiceClient();
  const { data: resetToken } = await supabase
    .from("password_reset_tokens")
    .select("password_reset_token_id, user_id, expires_at, used_at")
    .eq("token_hash", hashToken(token))
    .maybeSingle();

  if (!resetToken || resetToken.used_at || new Date(resetToken.expires_at) < new Date()) {
    return NextResponse.json({ error: "Reset link is invalid or expired" }, { status: 400 });
  }

  const passwordHash = await hashPassword(new_password);
  const { error: updateError } = await supabase
    .from("users")
    .update({
      password_hash: passwordHash,
      failed_login_attempts: 0,
      locked_until: null,
      updated_at: new Date().toISOString(),
    })
    .eq("user_id", resetToken.user_id);

  if (updateError) {
    return NextResponse.json({ error: updateError.message }, { status: 500 });
  }

  await supabase
    .from("password_reset_tokens")
    .update({ used_at: new Date().toISOString() })
    .eq("password_reset_token_id", resetToken.password_reset_token_id);

  await supabase
    .from("auth_sessions")
    .update({ revoked_at: new Date().toISOString() })
    .eq("user_id", resetToken.user_id)
    .is("revoked_at", null);

  const { data: user } = await supabase
    .from("users")
    .select("email")
    .eq("user_id", resetToken.user_id)
    .maybeSingle();

  await logAuditEvent({
    actorId: resetToken.user_id,
    actorEmail: user?.email || null,
    action: "UPDATE",
    severity: "critical",
    resourceType: "users",
    resourceId: resetToken.user_id,
    metadata: { action: "forgot_password_completed", sessionsRevoked: true },
  });

  return NextResponse.json({ success: true });
}
