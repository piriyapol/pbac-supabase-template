import { createClient } from "@supabase/supabase-js";

export function getSupabaseServiceRoleKey() {
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;

  if (!key || key.startsWith("replace_with_")) {
    throw new Error("SUPABASE_SERVICE_ROLE_KEY is required for server-side template operations.");
  }

  return key;
}

export function createSupabaseServiceClient() {
  return createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    getSupabaseServiceRoleKey()
  );
}
