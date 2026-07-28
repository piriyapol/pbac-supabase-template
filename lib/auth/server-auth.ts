import { cookies } from "next/headers";
import { verifyToken } from "./jwt";
import { checkPermissions, PolicyDocument } from "./pbacEngine";
import { redirect } from "next/navigation";
import { createClient } from "@supabase/supabase-js";
import { fetchUserPolicies } from "./fetchPolicies";
import { logAuditEvent } from "@/lib/logger";

/**
 * Validates PBAC permissions on the server for Server Components.
 * Throws a redirect to /unauthorized if the user lacks the required permission.
 * Returns the userId if successful.
 */
export async function requirePermission(action: string, resource: string): Promise<string> {
  const cookieStore = await cookies();
  const token = cookieStore.get('pbac_template_token')?.value;

  if (!token) {
    redirect('/login');
  }

  try {
    const payload = await verifyToken(token);
    if (!payload || !payload.sub) {
      redirect('/login');
    }

    const userId = payload.sub;

    const supabase = createClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
    );

    const policies = await fetchUserPolicies(userId, supabase);

    const isAllowed = checkPermissions(policies, action, resource);
    
    if (!isAllowed) {
      await logAuditEvent({
        actorId: userId,
        actorEmail: payload.email as string || null,
        action: 'UNAUTHORIZED_ACCESS',
        resourceType: resource,
        severity: 'warning',
        status: 'failure',
        metadata: {
          attemptedAction: action,
          reason: 'Lacks PBAC permission'
        }
      });
      redirect('/unauthorized');
    }

    return userId;
  } catch (error) {
    console.error('requirePermission error:', error);
    // If it's a Next.js redirect error, we MUST rethrow it or let it bubble up,
    // otherwise the redirect won't work in a try/catch.
    if (error instanceof Error && error.message.includes('NEXT_REDIRECT')) {
      throw error;
    }
    redirect('/login');
  }
}
