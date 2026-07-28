import { requirePermission } from '@/lib/auth/server-auth';
import { AuditLogsClient } from './AuditLogsClient';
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

  // Time Range Filter
  if (range !== 'all') {
    const now = new Date();
    const pastDate = new Date();
    if (range === '15m') pastDate.setMinutes(now.getMinutes() - 15);
    else if (range === '1h') pastDate.setHours(now.getHours() - 1);
    else if (range === '24h') pastDate.setDate(now.getDate() - 1);
    else if (range === '7d') pastDate.setDate(now.getDate() - 7);
    else if (range === '30d') pastDate.setDate(now.getDate() - 30);
    
    query = query.gte('timestamp', pastDate.toISOString());
  }

  // Severity Filter
  if (severity !== 'all') {
    query = query.eq('severity', severity);
  }

  // Search Filter
  if (search) {
    const q = `%${search}%`;
    query = query.or(`actor_email.ilike.${q},action.ilike.${q},resource_type.ilike.${q},resource_id.ilike.${q},metadata->>reason.ilike.${q}`);
  }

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
