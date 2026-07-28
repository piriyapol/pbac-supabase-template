"use client";

import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Loader2, Plus, Trash2 } from "lucide-react";

type ExampleRecord = {
  example_record_id: string;
  title: string;
  description: string | null;
  status: "draft" | "active" | "archived";
  owner_id: string;
  organization_unit_id: string | null;
  created_at: string;
  capabilities: {
    canUpdate: boolean;
    canDelete: boolean;
  };
};

type AccessSummary = {
  mode: "all" | "conditional" | "none";
  filters: { column: string; value: string }[];
  canCreate: boolean;
  message: string;
};

export function ExampleRecordsClient() {
  const [records, setRecords] = useState<ExampleRecord[]>([]);
  const [access, setAccess] = useState<AccessSummary | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [formData, setFormData] = useState({
    title: "",
    description: "",
    status: "draft",
  });

  const fetchRecords = async () => {
    setLoading(true);
    setError("");

    const res = await fetch("/api/example-records");
    const data = await res.json();

    if (!res.ok) {
      setError(data.error || "Failed to load example records");
      setLoading(false);
      return;
    }

    setRecords(data.records || []);
    setAccess(data.access || null);
    setLoading(false);
  };

  useEffect(() => {
    fetchRecords();
  }, []);

  const createRecord = async (event: React.FormEvent) => {
    event.preventDefault();
    setSaving(true);
    setError("");

    const res = await fetch("/api/example-records", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(formData),
    });

    if (!res.ok) {
      const data = await res.json();
      setError(data.error || "Failed to create record");
      setSaving(false);
      return;
    }

    setFormData({ title: "", description: "", status: "draft" });
    await fetchRecords();
    setSaving(false);
  };

  const updateRecordStatus = async (record: ExampleRecord, status: ExampleRecord["status"]) => {
    setError("");
    const res = await fetch(`/api/example-records/${record.example_record_id}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        title: record.title,
        description: record.description,
        status,
        organization_unit_id: record.organization_unit_id,
      }),
    });

    if (!res.ok) {
      const data = await res.json();
      setError(data.error || "Failed to update record");
      return;
    }

    await fetchRecords();
  };

  const deleteRecord = async (record: ExampleRecord) => {
    setError("");
    const res = await fetch(`/api/example-records/${record.example_record_id}`, {
      method: "DELETE",
    });

    if (!res.ok) {
      const data = await res.json();
      setError(data.error || "Failed to delete record");
      return;
    }

    await fetchRecords();
  };

  return (
    <div className="space-y-6">
      <section className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm">
        <div className="flex flex-col gap-2 md:flex-row md:items-start md:justify-between">
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.24em] text-teal-700">Conditional PBAC Demo</p>
            <h1 className="mt-2 text-3xl font-bold text-slate-950">Example Records</h1>
            <p className="mt-2 max-w-2xl text-sm leading-6 text-slate-600">
              This table only receives records allowed by the signed-in user&apos;s policy conditions. Try different seeded users to see owner-only, organization-unit, and admin-wide access.
            </p>
          </div>
          <div className="rounded-2xl border border-teal-100 bg-teal-50 px-4 py-3 text-sm text-teal-900">
            <div className="font-semibold">Applied access mode</div>
            <div className="mt-1 font-mono text-xs">{access?.mode || "loading"}</div>
          </div>
        </div>

        {access && (
          <div className="mt-5 rounded-2xl border border-dashed border-slate-300 bg-slate-50 p-4">
            <p className="text-sm font-semibold text-slate-800">{access.message}</p>
            <div className="mt-3 flex flex-wrap gap-2">
              {access.filters.length === 0 ? (
                <span className="rounded-full bg-white px-3 py-1 text-xs font-mono text-slate-600 ring-1 ring-slate-200">no row filter</span>
              ) : (
                access.filters.map((filter) => (
                  <span key={`${filter.column}-${filter.value}`} className="rounded-full bg-white px-3 py-1 text-xs font-mono text-slate-700 ring-1 ring-slate-200">
                    {filter.column} = {filter.value.slice(0, 8)}...
                  </span>
                ))
              )}
            </div>
          </div>
        )}
      </section>

      <section className="grid gap-6 lg:grid-cols-[360px_1fr]">
        <form onSubmit={createRecord} className="rounded-3xl border border-slate-200 bg-white p-5 shadow-sm">
          <h2 className="text-lg font-bold text-slate-950">Create Record</h2>
          <p className="mt-1 text-sm text-slate-500">
            {access?.canCreate
              ? "New records are owned by you and inherit your organization unit."
              : "Your current policy does not allow creating example records."}
          </p>

          <div className={`mt-5 space-y-4 ${access?.canCreate ? "" : "pointer-events-none opacity-45"}`}>
            <div>
              <label className="mb-1.5 block text-sm font-medium text-slate-700">Title</label>
              <Input value={formData.title} onChange={(e) => setFormData({ ...formData, title: e.target.value })} required />
            </div>
            <div>
              <label className="mb-1.5 block text-sm font-medium text-slate-700">Description</label>
              <textarea
                className="min-h-24 w-full rounded-md border border-slate-200 px-3 py-2 text-sm outline-none focus:border-teal-700 focus:ring-2 focus:ring-teal-700/15"
                value={formData.description}
                onChange={(e) => setFormData({ ...formData, description: e.target.value })}
              />
            </div>
            <div>
              <label className="mb-1.5 block text-sm font-medium text-slate-700">Status</label>
              <select
                className="h-10 w-full rounded-md border border-slate-200 px-3 text-sm outline-none focus:border-teal-700 focus:ring-2 focus:ring-teal-700/15"
                value={formData.status}
                onChange={(e) => setFormData({ ...formData, status: e.target.value })}
              >
                <option value="draft">draft</option>
                <option value="active">active</option>
                <option value="archived">archived</option>
              </select>
            </div>
          </div>

          {error && <div className="mt-4 rounded-xl border border-red-100 bg-red-50 px-3 py-2 text-sm text-red-700">{error}</div>}

          <Button type="submit" disabled={saving || !access?.canCreate} className="mt-5 w-full bg-teal-700 text-white hover:bg-teal-800">
            {saving ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Plus className="mr-2 h-4 w-4" />}
            Create scoped record
          </Button>
        </form>

        <div className="overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-sm">
          {loading ? (
            <div className="flex h-72 items-center justify-center">
              <Loader2 className="h-8 w-8 animate-spin text-slate-400" />
            </div>
          ) : (
            <table className="w-full text-left text-sm">
              <thead className="border-b border-slate-200 bg-slate-50 text-slate-700">
                <tr>
                  <th className="px-5 py-3 font-semibold">Record</th>
                  <th className="px-5 py-3 font-semibold">Status</th>
                  <th className="px-5 py-3 font-semibold">Owner</th>
                  <th className="px-5 py-3 text-right font-semibold">CRUD</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {records.map((record) => (
                  <tr key={record.example_record_id} className="hover:bg-slate-50">
                    <td className="px-5 py-4">
                      <div className="font-semibold text-slate-950">{record.title}</div>
                      <div className="mt-1 max-w-lg text-xs text-slate-500">{record.description || "No description"}</div>
                    </td>
                    <td className="px-5 py-4">
                      <select
                        className="rounded-full border border-slate-200 bg-white px-3 py-1 text-xs"
                        value={record.status}
                        disabled={!record.capabilities.canUpdate}
                        onChange={(event) => updateRecordStatus(record, event.target.value as ExampleRecord["status"])}
                      >
                        <option value="draft">draft</option>
                        <option value="active">active</option>
                        <option value="archived">archived</option>
                      </select>
                    </td>
                    <td className="px-5 py-4 font-mono text-xs text-slate-500">{record.owner_id.slice(0, 8)}...</td>
                    <td className="px-5 py-4 text-right">
                      {record.capabilities.canDelete ? (
                        <Button variant="ghost" size="sm" className="text-red-600 hover:bg-red-50 hover:text-red-700" onClick={() => deleteRecord(record)}>
                          <Trash2 className="mr-1 h-4 w-4" />
                          Delete
                        </Button>
                      ) : (
                        <span className="text-xs text-slate-400">No delete access</span>
                      )}
                    </td>
                  </tr>
                ))}
                {records.length === 0 && (
                  <tr>
                    <td colSpan={4} className="px-5 py-16 text-center text-slate-500">No records are visible under your current policy conditions.</td>
                  </tr>
                )}
              </tbody>
            </table>
          )}
        </div>
      </section>
    </div>
  );
}
