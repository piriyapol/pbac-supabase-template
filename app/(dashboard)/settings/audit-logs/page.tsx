import { requirePermission } from '@/lib/auth/server-auth';
import { AuditLogsClient } from './AuditLogsClient';
import { applyAuditLogFilters } from '@/lib/audit/auditLogFilters';
import { createSupabaseServiceClient } from '@/utils/supabase/service-role';

export default async function AuditLogsPage(props: {
  searchParams: Promise<{ [key: string]: string | undefined }>;
}) {
  // Ensure the user has admin/settings access
  await requirePermission("audit:Read", "arn:pbac-template:audit:logs");

  const searchParams = await props.searchParams;
  const range = searchParams.range || '24h';
  const search = searchParams.search || '';
  const severity = searchParams.severity || 'all';

  const supabase = createSupabaseServiceClient();

  let query = supabase.from('audit_logs').select('*');
  query = applyAuditLogFilters(query, { range, search, severity });

  // Execute query (limit 1000 for safety, we assume SIEM has limits or pagination later)
  const { data: initialLogs } = await query.order('timestamp', { ascending: false }).limit(1000);

  return (
    <div className="flex-1 space-y-4 p-8 pt-6">
      <div className="flex items-center justify-between space-y-2">
        <h2 className="text-3xl font-bold tracking-tight text-gray-900">Audit Logs</h2>
      </div>
      <AuditLogsClient 
        initialLogs={initialLogs || []} 
        currentRange={range}
        currentSearch={search}
        currentSeverity={severity}
      />
    </div>
  );
}
