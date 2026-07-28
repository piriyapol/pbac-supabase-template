import { requirePermission } from "@/lib/auth/server-auth";

export const dynamic = 'force-dynamic';

export default async function DashboardPage() {
  await requirePermission("dashboard:Read", "arn:pbac-template:dashboard");

  return (
    <div className="p-6 max-w-7xl mx-auto space-y-8">
      <div>
        <h1 className="text-3xl font-bold text-gray-900 tracking-tight">Template Overview</h1>
        <p className="text-gray-500 mt-2">Core authentication, authorization, and audit controls for your next application.</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-6">
        <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-6 flex flex-col">
          <span className="text-sm font-medium text-gray-500 uppercase tracking-wide">Auth</span>
          <span className="text-4xl font-extrabold text-teal-700 mt-2">JWT</span>
          <span className="text-sm text-gray-400 mt-2">Secure cookie session baseline</span>
        </div>

        <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-6 flex flex-col">
          <span className="text-sm font-medium text-gray-500 uppercase tracking-wide">PBAC</span>
          <span className="text-4xl font-extrabold text-slate-900 mt-2">JSON</span>
          <span className="text-sm text-gray-400 mt-2">Policy documents with conditions</span>
        </div>

        <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-6 flex flex-col">
          <span className="text-sm font-medium text-gray-500 uppercase tracking-wide">Conditions</span>
          <span className="text-4xl font-extrabold text-amber-600 mt-2">Rows</span>
          <span className="text-sm text-gray-400 mt-2">Owner and organization-unit filters</span>
        </div>

        <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-6 flex flex-col">
          <span className="text-sm font-medium text-gray-500 uppercase tracking-wide">Audit</span>
          <span className="text-4xl font-extrabold text-indigo-600 mt-2">Logs</span>
          <span className="text-sm text-gray-400 mt-2">Restricted to audit-capable roles</span>
        </div>
      </div>

      <div className="grid gap-6 xl:grid-cols-[1.3fr_0.9fr]">
        <div className="bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden">
          <div className="px-6 py-5 border-b border-gray-100">
            <h2 className="text-lg font-bold text-gray-900">What to try next</h2>
            <p className="text-sm text-gray-500 mt-1">Use the seeded roles to verify access boundaries without exposing global admin data on the dashboard.</p>
          </div>
          <div className="grid gap-3 p-6 md:grid-cols-2">
            <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4">
              <h3 className="font-semibold text-slate-900">Conditional Data Demo</h3>
              <p className="mt-2 text-sm leading-6 text-slate-600">Shows how policy conditions become row filters for CRUD APIs.</p>
            </div>
            <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4">
              <h3 className="font-semibold text-slate-900">Identity & Access</h3>
              <p className="mt-2 text-sm leading-6 text-slate-600">Manage identities, role catalogs, policy rules, and scoped data conditions.</p>
            </div>
            <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4">
              <h3 className="font-semibold text-slate-900">Audit Logs</h3>
              <p className="mt-2 text-sm leading-6 text-slate-600">Available only to roles with audit permissions.</p>
            </div>
            <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4">
              <h3 className="font-semibold text-slate-900">IAM Model</h3>
              <p className="mt-2 text-sm leading-6 text-slate-600">Users, groups, organization units, and linked identities are generic.</p>
            </div>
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
