import { cookies } from "next/headers";
import { verifyToken } from "./jwt";
import { checkPermissions } from "./pbacEngine";
import { redirect } from "next/navigation";
import { fetchUserPolicies } from "./fetchPolicies";
import { logAuditEvent } from "@/lib/logger";
import { createSupabaseServiceClient } from "@/utils/supabase/service-role";
import { isSessionActive } from "./session";

type RequiredPermission = {
  action: string;
  resource: string;
};

/**
 * Validates PBAC permissions on the server for Server Components.
 * Throws a redirect to /unauthorized if the user lacks the required permission.
 * Returns the userId if successful.
 */
export async function requirePermission(action: string, resource: string): Promise<string> {
  return requireAnyPermission([{ action, resource }]);
}

/**
 * Validates that the signed-in user has at least one of the required PBAC permissions.
 * Use this for feature containers that expose multiple independently-gated functions.
 */
export async function requireAnyPermission(requiredPermissions: RequiredPermission[]): Promise<string> {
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
    const supabase = createSupabaseServiceClient();
    const sessionIsActive = await isSessionActive({ supabase, payload, token });

    if (!sessionIsActive) {
      redirect('/login');
    }

    const policies = await fetchUserPolicies(userId, supabase);

    const isAllowed = requiredPermissions.some(({ action, resource }) =>
      checkPermissions(policies, action, resource)
    );
    
    if (!isAllowed) {
      const attemptedPermissions = requiredPermissions.map(({ action, resource }) => `${action} on ${resource}`);
      await logAuditEvent({
        actorId: userId,
        actorEmail: payload.email as string || null,
        action: 'UNAUTHORIZED_ACCESS',
        resourceType: requiredPermissions.map((permission) => permission.resource).join(','),
        severity: 'warning',
        status: 'failure',
        metadata: {
          attemptedPermissions,
          reason: 'Lacks PBAC permission'
        }
      });
      redirect('/unauthorized');
    }

    return userId;
  } catch (error) {
    console.error('requireAnyPermission error:', error);
    // If it's a Next.js redirect error, we MUST rethrow it or let it bubble up,
    // otherwise the redirect won't work in a try/catch.
    if (error instanceof Error && error.message.includes('NEXT_REDIRECT')) {
      throw error;
    }
    redirect('/login');
  }
}
