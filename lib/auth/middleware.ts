import { NextResponse } from 'next/server';
import { cookies } from 'next/headers';
import { verifyToken } from './jwt';
import { checkPermissions } from './pbacEngine';
import { fetchUserPolicies } from './fetchPolicies';
import { createSupabaseServiceClient } from '@/utils/supabase/service-role';
import { isSessionActive } from './session';

/**
 * A Higher-Order Function to protect API Route Handlers.
 * Verifies JWT and optionally checks PBAC permissions.
 * 
 * @param handler The actual route handler logic
 * @param requiredAction The action string (e.g., 'users:Delete')
 * @param requiredResource The resource string (e.g., 'arn:myapp:api:users')
 */
export function withAuth(
  handler: (request: Request, context: any, user: any) => Promise<NextResponse>,
  requiredAction?: string,
  requiredResource?: string
) {
  return async (request: Request, context: any) => {
    try {
      // 1. Extract Token
      let token = '';
      const authHeader = request.headers.get('Authorization');
      if (authHeader && authHeader.startsWith('Bearer ') && authHeader.split(' ')[1] !== 'null' && authHeader.split(' ')[1] !== 'undefined') {
        token = authHeader.split(' ')[1] || '';
      } else {
        token = (await cookies()).get('pbac_template_token')?.value || '';
      }

      if (!token) {
        return NextResponse.json({ error: 'Unauthorized - Missing Token' }, { status: 401 });
      }

      // 2. Verify Token using Jose
      const payload = await verifyToken(token);
      if (!payload || !payload.sub) {
        return NextResponse.json({ error: 'Unauthorized - Invalid or Expired Token' }, { status: 401 });
      }

      const userId = payload.sub;
      const supabase = createSupabaseServiceClient();

      const sessionIsActive = await isSessionActive({ supabase, payload, token });
      if (!sessionIsActive) {
        return NextResponse.json({ error: 'Unauthorized - Session Revoked or Expired' }, { status: 401 });
      }

      // 3. PBAC Check
      if (requiredAction && requiredResource) {
        const policies = await fetchUserPolicies(userId, supabase);

        const isAllowed = checkPermissions(policies, requiredAction, requiredResource);
        
        if (!isAllowed) {
          return NextResponse.json({ error: 'Forbidden - Insufficient Permissions' }, { status: 403 });
        }
      }

      // 4. Proceed to the actual handler
      return await handler(request, context, payload);

    } catch (error) {
      console.error('Auth middleware error:', error);
      return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 });
    }
  };
}
