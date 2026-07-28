import { createClient } from "@supabase/supabase-js";
import { headers } from "next/headers";
import { getSupabaseServiceRoleKey } from "@/utils/supabase/service-role";

// Ensure we have access to Supabase env variables
const getLoggerSupabase = () => {
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!;
  return createClient(supabaseUrl, getSupabaseServiceRoleKey());
};

export type AuditSeverity = 'info' | 'warning' | 'critical';
export type AuditStatus = 'success' | 'failure';
export type AuditAction = 'LOGIN' | 'LOGOUT' | 'EXPORT' | 'VIEW' | 'CREATE' | 'UPDATE' | 'DELETE' | 'FAILED_LOGIN' | 'UNAUTHORIZED_ACCESS' | 'ENABLE_MFA' | 'DISABLE_MFA' | 'FAILED_MFA' | 'REGISTER_PASSKEY' | 'DELETE_PASSKEY';

export interface AuditLogOptions {
  actorId?: string | null;
  actorEmail?: string | null;
  ipAddress?: string | null;
  userAgent?: string | null;
  action: AuditAction;
  status?: AuditStatus;
  severity?: AuditSeverity;
  resourceType: string;
  resourceId?: string | null;
  metadata?: Record<string, any> | null;
}

/**
 * Log an event to the audit_logs table.
 * Used for application-level events (like Logins, page views, exports)
 * where the DB trigger isn't suitable or we want to capture Request headers (IP, User-Agent).
 */
export async function logAuditEvent({
  actorId = null,
  actorEmail = null,
  ipAddress = null,
  userAgent = null,
  action,
  status = 'success',
  severity = 'info',
  resourceType,
  resourceId = null,
  metadata = null,
}: AuditLogOptions) {
  try {
    let finalIp = ipAddress;
    let finalUa = userAgent;

    // Dynamically extract headers if we are in a Next.js Server Component / Action / Route context
    if (!finalIp || !finalUa) {
      try {
        const headersList = await headers();
        if (!finalIp) finalIp = headersList.get('x-forwarded-for') || headersList.get('x-real-ip') || 'unknown';
        if (!finalUa) finalUa = headersList.get('user-agent') || 'unknown';
      } catch {
        // Not in a request context (e.g. background job)
      }
    }

    const supabase = getLoggerSupabase();
    const { error } = await supabase
      .from('audit_logs')
      .insert({
        actor_id: actorId,
        actor_email: actorEmail,
        ip_address: finalIp,
        user_agent: finalUa,
        action,
        status,
        severity,
        resource_type: resourceType,
        resource_id: resourceId,
        metadata,
      });

    if (error) {
      console.error('[Audit Logger] Failed to insert log:', error.message);
    }
  } catch (err) {
    console.error('[Audit Logger] Exception inserting log:', err);
  }
}
