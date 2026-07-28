"use client";

import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Loader2, Plus, Edit, Trash2, Shield } from "lucide-react";

export function RolesTab() {
  const [roles, setRoles] = useState<any[]>([]);
  const [policies, setPolicies] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isPolicyModalOpen, setIsPolicyModalOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  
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
      fetchData();
    } else {
      const error = await res.json();
      alert(error.error || "Failed to save role");
    }
    setSaving(false);
  };

  const handleDeleteRole = async (id: string) => {
    if (!confirm("Are you sure you want to delete this role?")) return;
    const res = await fetch(`/api/roles/${id}`, {
      method: "DELETE",
    });
    if (res.ok) fetchData();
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
    } else {
      const error = await res.json();
      alert(error.error || "Failed to sync policies");
    }
    setSaving(false);
  };

  if (loading) return <div className="py-12 flex justify-center"><Loader2 className="animate-spin text-gray-400" size={32} /></div>;

  return (
    <div className="space-y-4">
      <div className="flex justify-between items-center mb-6">
        <div>
          <h2 className="text-lg font-semibold">Roles</h2>
          <p className="text-sm text-gray-500">Manage user roles and assign policies</p>
        </div>
        <Button onClick={() => handleOpenModal()} className="bg-indigo-600 hover:bg-indigo-700 text-white">
          <Plus size={16} className="mr-2" /> Create Role
        </Button>
      </div>

      <div className="border border-gray-200 rounded-lg overflow-hidden">
        <table className="w-full text-sm text-left">
          <thead className="bg-gray-50 border-b border-gray-200 text-gray-700">
            <tr>
              <th className="px-6 py-3 font-medium">Role Name</th>
              <th className="px-6 py-3 font-medium">Description</th>
              <th className="px-6 py-3 font-medium text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-200">
            {roles.map(r => (
              <tr key={r.role_id} className="hover:bg-gray-50/50">
                <td className="px-6 py-4 font-medium text-gray-900">{r.role_name}</td>
                <td className="px-6 py-4 text-gray-500">{r.description || "-"}</td>
                <td className="px-6 py-4 text-right space-x-2">
                  <Button variant="ghost" size="sm" className="text-indigo-600 hover:bg-indigo-50" onClick={() => handleManagePolicies(r)}>
                    <Shield size={14} className="mr-1" /> Policies
                  </Button>
                  <Button variant="ghost" size="sm" onClick={() => handleOpenModal(r)}>
                    <Edit size={14} className="mr-1" /> Edit
                  </Button>
                  <Button variant="ghost" size="sm" className="text-red-600 hover:bg-red-50" onClick={() => handleDeleteRole(r.role_id)}>
                    <Trash2 size={14} className="mr-1" /> Delete
                  </Button>
                </td>
              </tr>
            ))}
            {roles.length === 0 && (
              <tr><td colSpan={3} className="px-6 py-8 text-center text-gray-500">No roles found.</td></tr>
            )}
          </tbody>
        </table>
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

      {/* Role Policies Manage Modal */}
      {isPolicyModalOpen && managingPoliciesForRole && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/50 backdrop-blur-sm p-4">
          <div className="bg-white rounded-2xl shadow-xl w-full max-w-lg flex flex-col max-h-[80vh]">
            <div className="px-6 py-4 border-b border-gray-100 flex justify-between items-center">
              <h3 className="text-lg font-bold text-gray-900">Manage Policies: {managingPoliciesForRole.role_name}</h3>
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
              <Button onClick={handleSavePolicies} disabled={saving} className="bg-indigo-600 hover:bg-indigo-700 text-white">
                {saving && <Loader2 className="mr-2 h-4 w-4 animate-spin" />} Save Policies
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
