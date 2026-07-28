"use client";

import { useMemo, useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { AdminToast, type AdminToastState, ConfirmActionDialog } from "@/components/ui/admin-feedback";
import { PermissionGate } from "@/components/auth/PermissionGate";
import { Loader2, Plus, Edit, Trash2, Shield } from "lucide-react";

export function RolesTab() {
  const [roles, setRoles] = useState<any[]>([]);
  const [policies, setPolicies] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [query, setQuery] = useState("");
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isPolicyModalOpen, setIsPolicyModalOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState<AdminToastState>(null);
  const [rolePendingDelete, setRolePendingDelete] = useState<any>(null);
  
  const [editingRole, setEditingRole] = useState<any>(null);
  const [formData, setFormData] = useState({ role_name: "", description: "" });
  
  const [selectedPolicies, setSelectedPolicies] = useState<string[]>([]);
  const [managingPoliciesForRole, setManagingPoliciesForRole] = useState<any>(null);

  const fetchData = async () => {
    setLoading(true);
    const [rolesRes, policiesRes] = await Promise.all([
      fetch("/api/roles"),
      fetch("/api/policies")
    ]);
    
    if (rolesRes.ok) setRoles(await rolesRes.json());
    if (policiesRes.ok) setPolicies(await policiesRes.json());
    
    setLoading(false);
  };

  useEffect(() => {
    fetchData();
  }, []);

  const filteredRoles = useMemo(() => {
    const normalized = query.toLowerCase();
    return roles.filter((role) =>
      [role.role_name, role.description]
        .filter(Boolean)
        .some((value) => String(value).toLowerCase().includes(normalized)) ||
      (role.role_policies || []).some((row: any) => row.policies?.policy_name?.toLowerCase().includes(normalized))
    );
  }, [query, roles]);

  useEffect(() => {
    setPage(1);
  }, [pageSize, query]);

  // --- Role CRUD ---
  const handleOpenModal = (role?: any) => {
    if (role) {
      setEditingRole(role);
      setFormData({ role_name: role.role_name, description: role.description || "" });
    } else {
      setEditingRole(null);
      setFormData({ role_name: "", description: "" });
    }
    setIsModalOpen(true);
  };

  const handleSaveRole = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    
    const url = editingRole ? `/api/roles/${editingRole.role_id}` : "/api/roles";
    const method = editingRole ? "PUT" : "POST";
    
    const res = await fetch(url, {
      method,
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(formData)
    });

    if (res.ok) {
      setIsModalOpen(false);
      setToast({ tone: "success", message: "Role saved." });
      await fetchData();
    } else {
      const error = await res.json();
      setToast({ tone: "error", message: error.error || "Failed to save role" });
    }
    setSaving(false);
  };

  const handleDeleteRole = async () => {
    if (!rolePendingDelete) return;
    const res = await fetch(`/api/roles/${rolePendingDelete.role_id}`, {
      method: "DELETE",
    });
    if (res.ok) {
      setToast({ tone: "success", message: "Role deleted." });
      setRolePendingDelete(null);
      fetchData();
    } else {
      const error = await res.json();
      setToast({ tone: "error", message: error.error || "Failed to delete role" });
    }
  };

  // --- Manage Role Policies ---
  const handleManagePolicies = async (role: any) => {
    setManagingPoliciesForRole(role);
    setSaving(true);
    const res = await fetch(`/api/roles/${role.role_id}/policies`, {
    });
    
    if (res.ok) {
      const data = await res.json(); // Array of policy_id
      setSelectedPolicies(data);
      setIsPolicyModalOpen(true);
    }
    setSaving(false);
  };

  const togglePolicy = (policyId: string) => {
    setSelectedPolicies(prev => 
      prev.includes(policyId) ? prev.filter(id => id !== policyId) : [...prev, policyId]
    );
  };

  const handleSavePolicies = async () => {
    setSaving(true);
    const res = await fetch(`/api/roles/${managingPoliciesForRole.role_id}/policies`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ policy_ids: selectedPolicies })
    });

    if (res.ok) {
      setIsPolicyModalOpen(false);
      setToast({ tone: "success", message: "Policy attachments saved." });
      await fetchData();
    } else {
      const error = await res.json();
      setToast({ tone: "error", message: error.error || "Failed to sync policies" });
    }
    setSaving(false);
  };

  if (loading) return <div className="py-12 flex justify-center"><Loader2 className="animate-spin text-gray-400" size={32} /></div>;

  const totalPages = Math.max(1, Math.ceil(filteredRoles.length / pageSize));
  const paginatedRoles = filteredRoles.slice((page - 1) * pageSize, page * pageSize);

  return (
    <div className="space-y-5">
      <AdminToast toast={toast} onClose={() => setToast(null)} />
      <div className="flex flex-col gap-4 rounded-[1.5rem] border border-stone-200 bg-[#FBFAF6] p-5 md:flex-row md:items-center md:justify-between">
        <div>
          <h2 className="text-xl font-black text-stone-950">Role Catalog</h2>
          <p className="text-sm text-stone-500">Reusable access bundles. Search by role, attached policy, or permission shape.</p>
        </div>
        <div className="flex flex-col gap-2 sm:flex-row">
          <Input placeholder="Search roles or policies..." value={query} onChange={(event) => setQuery(event.target.value)} />
          <select className="h-10 rounded-md border border-stone-200 px-3 text-sm" value={pageSize} onChange={(event) => setPageSize(Number(event.target.value))}>
            <option value={10}>10 rows</option>
            <option value={25}>25 rows</option>
            <option value={50}>50 rows</option>
          </select>
          <PermissionGate action="auth:Write" resource="arn:pbac-template:auth:roles" mode="hide">
            <Button onClick={() => handleOpenModal()} className="bg-stone-950 text-white hover:bg-stone-800">
              <Plus size={16} className="mr-2" /> Create Role
            </Button>
          </PermissionGate>
        </div>
      </div>

      <PermissionGate action="auth:Write" resource="arn:pbac-template:auth:roles">
        <div className="hidden" />
      </PermissionGate>

      <div className="overflow-x-auto rounded-[1.5rem] border border-stone-200 bg-white shadow-sm">
        <table className="min-w-[900px] w-full text-sm text-left">
          <thead className="border-b border-stone-200 bg-[#F8F5EC] text-stone-700">
            <tr>
              <th className="px-6 py-4 font-bold">Role</th>
              <th className="px-6 py-4 font-bold">Policy Attachments</th>
              <th className="px-6 py-4 font-bold">Permission Shape</th>
              <th className="px-6 py-4 font-bold text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-stone-100">
            {paginatedRoles.map(r => {
              const rolePolicies = r.role_policies || [];
              const statements = rolePolicies.flatMap((row: any) => row.policies?.document?.Statement || []);
              const hasWildcard = statements.some((statement: any) => statement.Action?.includes?.("*") || statement.Action === "*");
              const hasConditions = statements.some((statement: any) => Boolean(statement.Condition));

              return (
              <tr key={r.role_id} className="hover:bg-[#FBFAF6]">
                <td className="px-6 py-5">
                  <div className="font-black text-stone-950">{r.role_name}</div>
                  <div className="mt-1 max-w-md text-sm text-stone-500">{r.description || "-"}</div>
                </td>
                <td className="px-6 py-5">
                  <div className="flex flex-wrap gap-2">
                    {rolePolicies.slice(0, 4).map((row: any) => (
                      <span key={row.policies?.policy_name} className="rounded-full bg-stone-100 px-2.5 py-1 text-xs font-semibold text-stone-700">{row.policies?.policy_name}</span>
                    ))}
                    {rolePolicies.length > 4 && <span className="rounded-full bg-stone-950 px-2.5 py-1 text-xs font-semibold text-white">+{rolePolicies.length - 4}</span>}
                    {rolePolicies.length === 0 && <span className="text-xs text-stone-400">No policies</span>}
                  </div>
                </td>
                <td className="px-6 py-5">
                  <div className="flex flex-wrap gap-2">
                    <span className={`rounded-full px-2.5 py-1 text-xs font-bold ${hasWildcard ? "bg-red-50 text-red-700 ring-1 ring-red-100" : "bg-emerald-50 text-emerald-800 ring-1 ring-emerald-100"}`}>
                      {hasWildcard ? "Wildcard" : "Scoped actions"}
                    </span>
                    <span className={`rounded-full px-2.5 py-1 text-xs font-bold ${hasConditions ? "bg-amber-100 text-amber-950" : "bg-stone-100 text-stone-600"}`}>
                      {hasConditions ? "Has conditions" : "No conditions"}
                    </span>
                  </div>
                </td>
                <td className="px-6 py-5 text-right space-x-2">
                  <PermissionGate action="auth:Write" resource="arn:pbac-template:auth:roles" mode="hide">
                    <Button variant="ghost" size="sm" className="text-stone-800 hover:bg-stone-100" onClick={() => handleManagePolicies(r)}>
                      <Shield size={14} className="mr-1" /> Attach Policies
                    </Button>
                    <Button variant="ghost" size="sm" onClick={() => handleOpenModal(r)}>
                      <Edit size={14} className="mr-1" /> Edit
                    </Button>
                    <Button variant="ghost" size="sm" className="text-red-600 hover:bg-red-50" onClick={() => setRolePendingDelete(r)}>
                      <Trash2 size={14} className="mr-1" /> Delete
                    </Button>
                  </PermissionGate>
                </td>
              </tr>
              );
            })}
            {roles.length === 0 && (
              <tr><td colSpan={4} className="px-6 py-8 text-center text-gray-500">No roles found.</td></tr>
            )}
          </tbody>
        </table>
        <div className="flex flex-col gap-3 border-t border-stone-100 bg-[#FBFAF6] px-6 py-4 text-sm text-stone-600 md:flex-row md:items-center md:justify-between">
          <span>Showing {filteredRoles.length === 0 ? 0 : (page - 1) * pageSize + 1}-{Math.min(page * pageSize, filteredRoles.length)} of {filteredRoles.length} roles</span>
          <div className="flex items-center gap-2">
            <Button variant="outline" size="sm" disabled={page === 1} onClick={() => setPage((current) => Math.max(1, current - 1))}>Previous</Button>
            <span className="font-mono text-xs">Page {page} / {totalPages}</span>
            <Button variant="outline" size="sm" disabled={page === totalPages} onClick={() => setPage((current) => Math.min(totalPages, current + 1))}>Next</Button>
          </div>
        </div>
      </div>

      {/* Role Create/Edit Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/50 backdrop-blur-sm p-4">
          <div className="bg-white rounded-2xl shadow-xl w-full max-w-md">
            <div className="px-6 py-4 border-b border-gray-100 flex justify-between items-center">
              <h3 className="text-lg font-bold text-gray-900">{editingRole ? "Edit Role" : "Create Role"}</h3>
              <button onClick={() => setIsModalOpen(false)} className="text-gray-400 hover:text-gray-600">✕</button>
            </div>
            <form onSubmit={handleSaveRole} className="p-6 space-y-4">
              <div className="space-y-1.5">
                <label className="text-sm font-medium text-gray-700">Role Name</label>
                <Input value={formData.role_name} onChange={(e) => setFormData({...formData, role_name: e.target.value})} required />
              </div>
              <div className="space-y-1.5">
                <label className="text-sm font-medium text-gray-700">Description</label>
                <Input value={formData.description} onChange={(e) => setFormData({...formData, description: e.target.value})} />
              </div>
              <div className="pt-4 flex justify-end space-x-3">
                <Button type="button" variant="outline" onClick={() => setIsModalOpen(false)}>Cancel</Button>
                <Button type="submit" disabled={saving} className="bg-indigo-600 hover:bg-indigo-700 text-white">
                  {saving && <Loader2 className="mr-2 h-4 w-4 animate-spin" />} Save Role
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}

      <ConfirmActionDialog
        open={Boolean(rolePendingDelete)}
        title="Delete role?"
        description={`Delete ${rolePendingDelete?.role_name || "this role"}? Users assigned through this role may lose access immediately.`}
        confirmLabel="Delete role"
        onCancel={() => setRolePendingDelete(null)}
        onConfirm={handleDeleteRole}
      />

      {/* Role Policies Manage Modal */}
      {isPolicyModalOpen && managingPoliciesForRole && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/50 backdrop-blur-sm p-4">
          <div className="bg-white rounded-2xl shadow-xl w-full max-w-lg flex flex-col max-h-[80vh]">
            <div className="px-6 py-4 border-b border-gray-100 flex justify-between items-center">
              <h3 className="text-lg font-bold text-gray-900">Policy Attachments: {managingPoliciesForRole.role_name}</h3>
              <button onClick={() => setIsPolicyModalOpen(false)} className="text-gray-400 hover:text-gray-600">✕</button>
            </div>
            <div className="p-6 overflow-y-auto flex-1 space-y-2">
              {policies.map(p => (
                <label key={p.policy_id} className="flex items-start space-x-3 p-3 border border-gray-100 rounded-lg hover:bg-gray-50 cursor-pointer transition-colors">
                  <input 
                    type="checkbox" 
                    className="mt-1 w-4 h-4 text-indigo-600 rounded border-gray-300 focus:ring-indigo-500"
                    checked={selectedPolicies.includes(p.policy_id)}
                    onChange={() => togglePolicy(p.policy_id)}
                  />
                  <div>
                    <div className="font-medium text-gray-900">{p.policy_name}</div>
                    <div className="text-xs text-gray-500">{p.description}</div>
                  </div>
                </label>
              ))}
              {policies.length === 0 && <p className="text-gray-500 text-sm">No policies created yet.</p>}
            </div>
            <div className="p-6 border-t border-gray-100 flex justify-end space-x-3 bg-gray-50/50 rounded-b-2xl">
              <Button variant="outline" onClick={() => setIsPolicyModalOpen(false)}>Cancel</Button>
              <PermissionGate action="auth:Write" resource="arn:pbac-template:auth:roles" mode="hide">
                <Button onClick={handleSavePolicies} disabled={saving} className="bg-indigo-600 hover:bg-indigo-700 text-white">
                  {saving && <Loader2 className="mr-2 h-4 w-4 animate-spin" />} Save Attachments
                </Button>
              </PermissionGate>
            </div>
            <PermissionGate action="auth:Write" resource="arn:pbac-template:auth:roles">
              <div className="hidden" />
            </PermissionGate>
          </div>
        </div>
      )}
    </div>
  );
}
