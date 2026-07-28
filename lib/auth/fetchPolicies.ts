import { PolicyDocument } from './pbacEngine';
import { SupabaseClient } from '@supabase/supabase-js';

/**
 * Fetches all PBAC policies attached to a user and their roles.
 * Uses the Supabase REST API instead of pg to avoid connection pooler issues.
 */
export async function fetchUserPolicies(userId: string, supabase: SupabaseClient): Promise<PolicyDocument[]> {
  const documents: PolicyDocument[] = [];

  try {
    // 1. Fetch user-specific policies
    const { data: userPoliciesData } = await supabase
      .from('user_policies')
      .select('policies(document)')
      .eq('user_id', userId);

    if (userPoliciesData) {
      userPoliciesData.forEach((up: any) => {
        if (up.policies?.document) {
          documents.push(up.policies.document as PolicyDocument);
        }
      });
    }

    // 2. Fetch role-based policies
    const { data: userRolesData } = await supabase
      .from('user_roles')
      .select('role_id')
      .eq('user_id', userId);

    const roleIds = userRolesData?.map((ur: any) => ur.role_id) || [];

    if (roleIds.length > 0) {
      const { data: rolePoliciesData } = await supabase
        .from('role_policies')
        .select('policies(document)')
        .in('role_id', roleIds);

      if (rolePoliciesData) {
        rolePoliciesData.forEach((rp: any) => {
          if (rp.policies?.document) {
            documents.push(rp.policies.document as PolicyDocument);
          }
        });
      }
    }
  } catch (error) {
    console.error('Error fetching policies via Supabase:', error);
  }

  return documents;
}
