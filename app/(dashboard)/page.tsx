import { requirePermission } from "@/lib/auth/server-auth";
import { getSupabaseServerClient } from "@/utils/supabase/server";

export const dynamic = 'force-dynamic';

export default async function DashboardPage() {
  const supabase = await getSupabaseServerClient();
  await requirePermission("dashboard:Read", "arn:pbac-template:dashboard");

  const [
    { count: usersCount },
    { count: rolesCount },
    { count: policiesCount },
    { count: assignmentsCount },
    { data: recentAuditLogs },
  ] = await Promise.all([
    supabase.from("users").select("*", { count: "exact", head: true }),
    supabase.from("roles").select("*", { count: "exact", head: true }),
    supabase.from("policies").select("*", { count: "exact", head: true }),
    supabase.from("user_roles").select("*", { count: "exact", head: true }),
    supabase
      .from("audit_logs")
      .select("audit_log_id, timestamp, actor_email, action, resource_type, status, severity")
      .order("timestamp", { ascending: false })
      .limit(6),
  ]);

  return (
    <div className="p-6 max-w-7xl mx-auto space-y-8">
      <div>
        <h1 className="text-3xl font-bold text-gray-900 tracking-tight">Template Overview</h1>
        <p className="text-gray-500 mt-2">Core authentication, authorization, and audit controls for your next application.</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-6">
        <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-6 flex flex-col">
          <span className="text-sm font-medium text-gray-500 uppercase tracking-wide">Users</span>
          <span className="text-4xl font-extrabold text-teal-700 mt-2">{usersCount || 0}</span>
          <span className="text-sm text-gray-400 mt-2">Accounts available in the template</span>
        </div>

        <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-6 flex flex-col">
          <span className="text-sm font-medium text-gray-500 uppercase tracking-wide">Roles</span>
          <span className="text-4xl font-extrabold text-slate-900 mt-2">{rolesCount || 0}</span>
          <span className="text-sm text-gray-400 mt-2">Reusable role definitions</span>
        </div>

        <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-6 flex flex-col">
          <span className="text-sm font-medium text-gray-500 uppercase tracking-wide">Policies</span>
          <span className="text-4xl font-extrabold text-amber-600 mt-2">{policiesCount || 0}</span>
          <span className="text-sm text-gray-400 mt-2">Policy documents powering PBAC</span>
        </div>

        <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-6 flex flex-col">
          <span className="text-sm font-medium text-gray-500 uppercase tracking-wide">Role Assignments</span>
          <span className="text-4xl font-extrabold text-indigo-600 mt-2">{assignmentsCount || 0}</span>
          <span className="text-sm text-gray-400 mt-2">Current user-to-role links</span>
        </div>
      </div>

      <div className="grid gap-6 xl:grid-cols-[1.3fr_0.9fr]">
        <div className="bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden">
          <div className="px-6 py-5 border-b border-gray-100">
            <h2 className="text-lg font-bold text-gray-900">Recent Audit Activity</h2>
            <p className="text-sm text-gray-500 mt-1">A quick check that login, admin, and authorization events are being captured.</p>
          </div>
          <div className="divide-y divide-gray-100">
            {(recentAuditLogs || []).map((log) => (
              <div key={log.audit_log_id} className="px-6 py-4 flex items-start justify-between gap-4">
                <div>
                  <p className="font-medium text-gray-900">{log.action}</p>
                  <p className="text-sm text-gray-500">{log.actor_email || "System event"} on {log.resource_type}</p>
                </div>
                <div className="text-right">
                  <p className="text-sm font-medium text-gray-700">{log.status}</p>
                  <p className="text-xs text-gray-500">{new Date(log.timestamp).toLocaleString()}</p>
                </div>
              </div>
            ))}
            {(!recentAuditLogs || recentAuditLogs.length === 0) && (
              <div className="px-6 py-10 text-sm text-gray-500">No audit events yet.</div>
            )}
          </div>
        </div>

        <div className="bg-gradient-to-br from-slate-950 via-slate-900 to-teal-900 rounded-2xl p-6 text-white shadow-sm">
          <p className="text-sm uppercase tracking-[0.18em] text-teal-200/80">Template reminder</p>
          <h2 className="text-2xl font-semibold mt-3">Permissions must stay in sync.</h2>
          <p className="text-sm text-slate-200/85 mt-3 leading-6">
            When you add or change functionality, update the required action and resource in the function, in <code>permissions.ts</code>, and in the seed data.
          </p>
          <div className="mt-6 space-y-3 text-sm text-slate-200/85">
            <p>Use generic modules first, then extend them intentionally for your product.</p>
            <p>Keep audit logging on authentication, admin changes, and sensitive data updates.</p>
            <p>Replace example roles and policies before shipping to production.</p>
          </div>
        </div>
      </div>
    </div>
  );
}
