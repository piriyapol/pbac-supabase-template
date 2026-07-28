import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";
import { AVAILABLE_ACTIONS, AVAILABLE_RESOURCES } from "@/lib/auth/permissions";
import { fetchUserPolicies } from "@/lib/auth/fetchPolicies";
import { verifyToken } from "@/lib/auth/jwt";
import { checkPermissions } from "@/lib/auth/pbacEngine";

export async function GET() {
  const token = (await cookies()).get("pbac_template_token")?.value;

  if (!token) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const payload = await verifyToken(token);
  if (!payload?.sub) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const supabase = createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
  );
  const policies = await fetchUserPolicies(payload.sub, supabase);

  const permissions = AVAILABLE_ACTIONS.flatMap((action) =>
    AVAILABLE_RESOURCES
      .filter((resource) => checkPermissions(policies, action, resource))
      .map((resource) => `${action}|${resource}`)
  );

  return NextResponse.json({
    user_id: payload.sub,
    permissions,
  });
}
