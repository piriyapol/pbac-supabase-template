import type { SupabaseClient } from "@supabase/supabase-js";

export type AccessContext = Record<string, string | string[] | null>;

export async function buildUserAccessContext(userId: string, supabase: SupabaseClient): Promise<AccessContext> {
  const { data: user } = await supabase
    .from("users")
    .select("user_id, email, organization_unit_id")
    .eq("user_id", userId)
    .single();

  const { data: memberships } = await supabase
    .from("group_memberships")
    .select("group_id")
    .eq("user_id", userId);

  return {
    "request:user.id": user?.user_id || userId,
    "request:user.email": user?.email || null,
    "request:user.organization_unit_id": user?.organization_unit_id || null,
    "request:user.group_ids": memberships?.map((membership) => membership.group_id) || [],
  };
}

export function withResourceContext(
  requestContext: AccessContext,
  resourceContext: Record<string, string | null | undefined>
): AccessContext {
  const normalizedResourceContext = Object.fromEntries(
    Object.entries(resourceContext).map(([key, value]) => [key, value ?? null])
  ) as AccessContext;

  return {
    ...requestContext,
    ...normalizedResourceContext,
  };
}
