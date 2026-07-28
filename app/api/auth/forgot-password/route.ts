import crypto from "crypto";
import { NextResponse } from "next/server";
import { hashToken } from "@/lib/auth/session";
import { logAuditEvent } from "@/lib/logger";
import { createSupabaseServiceClient } from "@/utils/supabase/service-role";

export async function POST(request: Request) {
  const { email } = await request.json();

  if (!email) {
    return NextResponse.json({ error: "Email is required" }, { status: 400 });
  }

  const supabase = createSupabaseServiceClient();
  const { data: user } = await supabase
    .from("users")
    .select("user_id, email, status")
    .eq("email", email)
    .maybeSingle();

  let resetUrl: string | null = null;

  if (user?.user_id && user.status === "active") {
    const resetToken = crypto.randomBytes(32).toString("base64url");
    const expiresAt = new Date(Date.now() + 30 * 60 * 1000).toISOString();

    await supabase
      .from("password_reset_tokens")
      .insert({
        user_id: user.user_id,
        token_hash: hashToken(resetToken),
        requested_ip_address: request.headers.get("x-forwarded-for") || request.headers.get("x-real-ip"),
        requested_user_agent: request.headers.get("user-agent"),
        expires_at: expiresAt,
      });

    const url = new URL(request.url);
    resetUrl = `${url.origin}/reset-password?token=${encodeURIComponent(resetToken)}`;

    await logAuditEvent({
      actorId: user.user_id,
      actorEmail: user.email,
      action: "UPDATE",
      severity: "warning",
      resourceType: "password_reset_tokens",
      metadata: { action: "forgot_password_requested" },
    });
  }

  return NextResponse.json({
    success: true,
    message: "If the email belongs to an active account, password reset instructions are available.",
    reset_url: process.env.NODE_ENV === "production" ? null : resetUrl,
  });
}
