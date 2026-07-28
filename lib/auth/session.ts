import crypto from "crypto";
import type { SupabaseClient } from "@supabase/supabase-js";
import type { JWTPayload } from "jose";

export function hashToken(token: string) {
  return crypto.createHash("sha256").update(token).digest("hex");
}

export async function createAuthSession({
  supabase,
  userId,
  token,
  request,
}: {
  supabase: SupabaseClient;
  userId: string;
  token: string;
  request: Request;
}) {
  const expiresAt = new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString();
  const { data, error } = await supabase
    .from("auth_sessions")
    .insert({
      user_id: userId,
      session_token_hash: hashToken(token),
      ip_address: request.headers.get("x-forwarded-for") || request.headers.get("x-real-ip") || null,
      user_agent: request.headers.get("user-agent"),
      expires_at: expiresAt,
    })
    .select("auth_session_id")
    .single();

  if (error) throw error;
  return data.auth_session_id as string;
}

export async function isSessionActive({
  supabase,
  payload,
  token,
}: {
  supabase: SupabaseClient;
  payload: JWTPayload;
  token: string;
}) {
  if (!payload.sid || typeof payload.sid !== "string") {
    return false;
  }

  const { data } = await supabase
    .from("auth_sessions")
    .select("auth_session_id")
    .eq("auth_session_id", payload.sid)
    .eq("user_id", payload.sub)
    .eq("session_token_hash", hashToken(token))
    .is("revoked_at", null)
    .gt("expires_at", new Date().toISOString())
    .maybeSingle();

  return Boolean(data);
}

export async function revokeSession({
  supabase,
  sessionId,
  userId,
}: {
  supabase: SupabaseClient;
  sessionId: string;
  userId: string;
}) {
  const { error } = await supabase
    .from("auth_sessions")
    .update({ revoked_at: new Date().toISOString() })
    .eq("auth_session_id", sessionId)
    .eq("user_id", userId)
    .is("revoked_at", null);

  if (error) throw error;
}
