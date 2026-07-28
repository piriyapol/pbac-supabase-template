"use client";

import { useState, useEffect, useRef } from "react";
import { Button } from "@/components/ui/button";
import { Loader2, UserCog, Shield, Trash2, Plus, Search, ChevronDown } from "lucide-react";

// --- Custom Searchable Dropdown ---
function SearchableSelect({ 
  value, 
  onChange, 
  options, 
  placeholder 
}: { 
  value: string, 
  onChange: (val: string) => void, 
  options: { id: string, label: string, description?: string }[],
  placeholder: string 
}) {
  const [isOpen, setIsOpen] = useState(false);
  const [search, setSearch] = useState("");
  const dropdownRef = useRef<HTMLDivElement>(null);

  // Close dropdown on outside click
  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);
  
  const filteredOptions = options.filter(o => 
    o.label.toLowerCase().includes(search.toLowerCase()) || 
    (o.description && o.description.toLowerCase().includes(search.toLowerCase()))
  );
  
  const selectedOption = options.find(o => o.id === value);

  return (
    <div className="relative w-full" ref={dropdownRef}>
      <div 
        className="flex items-center justify-between w-full border border-gray-300 rounded p-2.5 cursor-pointer bg-white hover:bg-gray-50 transition-colors"
        onClick={() => setIsOpen(!isOpen)}
      >
        <span className={`text-sm truncate ${selectedOption ? "text-gray-900" : "text-gray-500"}`}>
          {selectedOption ? selectedOption.label : placeholder}
        </span>
        <ChevronDown size={16} className="text-gray-400 ml-2 shrink-0" />
      </div>
      
      {isOpen && (
        <div className="absolute z-50 mt-1 w-full min-w-[250px] bg-white border border-gray-200 rounded-md shadow-xl overflow-hidden">
          <div className="p-2 border-b border-gray-100 bg-gray-50/50">
            <div className="relative">
              <Search size={14} className="absolute left-2.5 top-2.5 text-gray-400" />
              <input 
                type="text" 
                className="w-full pl-8 pr-3 py-1.5 border border-gray-300 rounded text-sm focus:outline-none focus:ring-1 focus:ring-indigo-500 focus:border-indigo-500" 
                placeholder="Search..."
                value={search}
                onChange={e => setSearch(e.target.value)}
                onClick={e => e.stopPropagation()}
                autoFocus
              />
            </div>
          </div>
          <div className="max-h-64 overflow-y-auto py-1">
            {filteredOptions.length === 0 ? (
              <div className="p-3 text-sm text-gray-500 text-center">No matches found</div>
            ) : (
              filteredOptions.map(o => (
                <div 
                  key={o.id} 
                  className={`px-3 py-2 text-sm hover:bg-indigo-50 cursor-pointer flex flex-col ${value === o.id ? 'bg-indigo-50/50' : ''}`}
                  onClick={() => { onChange(o.id); setIsOpen(false); setSearch(""); }}
                >
                  <span className={`font-medium ${value === o.id ? 'text-indigo-700' : 'text-gray-900'}`}>{o.label}</span>
                  {o.description && <span className="text-xs text-gray-500 truncate">{o.description}</span>}
                </div>
              ))
            )}
          </div>
        </div>
      )}
    </div>
  );
}

export function UsersAuthTab() {
  const [users, setUsers] = useState<any[]>([]);
  const [roles, setRoles] = useState<any[]>([]);
  const [policies, setPolicies] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  
  const [isRolesModalOpen, setIsRolesModalOpen] = useState(false);
  const [isPolicyModalOpen, setIsPolicyModalOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  
  const [managingForUser, setManagingForUser] = useState<any>(null);
  const [selectedItems, setSelectedItems] = useState<string[]>([]); // For policies only now
  
  // New state for IAM-style row assignments
  const [assignedRoleRows, setAssignedRoleRows] = useState<{ id: string, role_id: string }[]>([]);

  const fetchData = async () => {
    setLoading(true);
    const [usersRes, rolesRes, policiesRes] = await Promise.all([
      fetch("/api/users"),
      fetch("/api/roles"),
      fetch("/api/policies")
    ]);
    
    if (usersRes.ok) setUsers(await usersRes.json());
    if (rolesRes.ok) setRoles(await rolesRes.json());
    if (policiesRes.ok) setPolicies(await policiesRes.json());
    
    setLoading(false);
  };

  useEffect(() => {
    fetchData();
  }, []);

  // --- Manage User Roles (GCP IAM Style) ---
  const handleManageRoles = async (user: any) => {
    setManagingForUser(user);
    setSaving(true);
    const res = await fetch(`/api/users/${user.user_id}/roles`, {
    });
    
    if (res.ok) {
      const data = await res.json(); // array of role_ids
      if (data.length > 0) {
        setAssignedRoleRows(data.map((roleId: string) => ({ id: crypto.randomUUID(), role_id: roleId })));
      } else {
        setAssignedRoleRows([{ id: crypto.randomUUID(), role_id: "" }]);
      }
      setIsRolesModalOpen(true);
    }
    setSaving(false);
  };

  const handleSaveRoles = async () => {
    setSaving(true);
    // Extract non-empty role_ids and remove duplicates just in case
    const validRoleIds = Array.from(new Set(assignedRoleRows.filter(r => r.role_id !== "").map(r => r.role_id)));
    
    const res = await fetch(`/api/users/${managingForUser.user_id}/roles`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ role_ids: validRoleIds })
    });

    if (res.ok) {
      setIsRolesModalOpen(false);
    } else {
      alert("Failed to sync roles");
    }
    setSaving(false);
  };

  const addRoleRow = () => {
    setAssignedRoleRows([...assignedRoleRows, { id: crypto.randomUUID(), role_id: "" }]);
  };

  const removeRoleRow = (id: string) => {
    setAssignedRoleRows(assignedRoleRows.filter(r => r.id !== id));
  };

  const updateRoleRow = (id: string, role_id: string) => {
    setAssignedRoleRows(assignedRoleRows.map(r => r.id === id ? { ...r, role_id } : r));
  };

  // --- Manage User Policies (Overrides) ---
  const handleManagePolicies = async (user: any) => {
    setManagingForUser(user);
    setSaving(true);
    const res = await fetch(`/api/users/${user.user_id}/policies`, {
    });
    
    if (res.ok) {
      const data = await res.json();
      setSelectedItems(data);
      setIsPolicyModalOpen(true);
    }
    setSaving(false);
  };

  const handleSavePolicies = async () => {
    setSaving(true);
    const res = await fetch(`/api/users/${managingForUser.user_id}/policies`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ policy_ids: selectedItems })
    });

    if (res.ok) {
      setIsPolicyModalOpen(false);
    } else {
      alert("Failed to sync direct policies");
    }
    setSaving(false);
  };

  const toggleSelection = (id: string) => {
    setSelectedItems(prev => prev.includes(id) ? prev.filter(i => i !== id) : [...prev, id]);
  };

  // Prepare options for select
  const roleOptions = roles.map(r => ({ id: r.role_id, label: r.role_name, description: r.description }));

  if (loading) return <div className="py-12 flex justify-center"><Loader2 className="animate-spin text-gray-400" size={32} /></div>;

  return (
    <div className="space-y-4">
      <div className="flex justify-between items-center mb-6">
        <div>
          <h2 className="text-lg font-semibold">User Access</h2>
          <p className="text-sm text-gray-500">Assign reusable roles and optional direct policy overrides.</p>
        </div>
      </div>

      <div className="border border-gray-200 rounded-lg overflow-hidden">
        <table className="w-full text-sm text-left">
          <thead className="bg-gray-50 border-b border-gray-200 text-gray-700">
            <tr>
              <th className="px-6 py-3 font-medium">Display Name</th>
              <th className="px-6 py-3 font-medium">Username</th>
              <th className="px-6 py-3 font-medium">Email</th>
              <th className="px-6 py-3 font-medium">Status</th>
              <th className="px-6 py-3 font-medium text-right">Access Management</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-200">
            {users.map(u => (
              <tr key={u.user_id} className="hover:bg-gray-50/50">
                <td className="px-6 py-4 font-medium text-gray-900">{u.display_name}</td>
                <td className="px-6 py-4 text-gray-500">{u.username}</td>
                <td className="px-6 py-4 text-gray-500">{u.email}</td>
                <td className="px-6 py-4">
                  {u.status === 'active' ? 
                    <span className="inline-flex items-center px-2 py-0.5 rounded text-xs font-medium bg-green-100 text-green-800">Active</span> : 
                    <span className="inline-flex items-center px-2 py-0.5 rounded text-xs font-medium bg-gray-100 text-gray-800">{u.status}</span>
                  }
                </td>
                <td className="px-6 py-4 text-right space-x-2">
                  <Button variant="outline" size="sm" onClick={() => handleManageRoles(u)}>
                    <UserCog size={14} className="mr-1" /> Roles
                  </Button>
                  <Button variant="outline" size="sm" onClick={() => handleManagePolicies(u)}>
                    <Shield size={14} className="mr-1" /> Direct Policies
                  </Button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* GCP IAM Style Roles Selection Modal */}
      {isRolesModalOpen && managingForUser && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/50 backdrop-blur-sm p-4">
          <div className="bg-[#f8f9fa] rounded shadow-xl w-full max-w-2xl flex flex-col max-h-[85vh] border border-gray-300">
            
            <div className="px-6 py-5 border-b border-gray-200 flex justify-between items-center bg-white">
              <h3 className="text-xl font-normal text-gray-900">Assign roles to &quot;{managingForUser.email}&quot;</h3>
              <button onClick={() => setIsRolesModalOpen(false)} className="text-gray-400 hover:text-gray-600">✕</button>
            </div>
            
            <div className="p-6 overflow-y-auto flex-1 space-y-5">
              <div className="text-sm text-gray-600 mb-2">
                Roles are composed of sets of permissions and determine what the principal can do with this resource.
              </div>

              <div className="space-y-3">
                {assignedRoleRows.map((row) => (
                  <div key={row.id} className="flex items-start space-x-3 bg-white p-3 border border-gray-200 rounded shadow-sm">
                    <div className="flex-1 space-y-1">
                      <label className="text-xs font-medium text-gray-500 uppercase tracking-wider">Role</label>
                      <SearchableSelect 
                        options={roleOptions}
                        value={row.role_id}
                        onChange={(val) => updateRoleRow(row.id, val)}
                        placeholder="Select a role..."
                      />
                    </div>
                    {/* Placeholder for IAM Condition to make it look authentic */}
                    <div className="w-1/3 space-y-1 opacity-50 pointer-events-none">
                      <label className="text-xs font-medium text-gray-500 uppercase tracking-wider">Condition (optional)</label>
                      <div className="border border-dashed border-gray-300 rounded p-2.5 text-sm text-gray-400 bg-gray-50">
                        Add condition
                      </div>
                    </div>
                    <div className="pt-6">
                      <button 
                        onClick={() => removeRoleRow(row.id)}
                        className="text-gray-400 hover:text-red-600 p-2 rounded hover:bg-red-50 transition-colors"
                        title="Delete assignment"
                      >
                        <Trash2 size={18} />
                      </button>
                    </div>
                  </div>
                ))}

                <Button 
                  type="button" 
                  variant="ghost" 
                  className="text-indigo-600 hover:text-indigo-800 hover:bg-indigo-50 font-medium px-2"
                  onClick={addRoleRow}
                >
                  <Plus size={16} className="mr-1" /> Add another role
                </Button>
              </div>
            </div>

            <div className="p-5 border-t border-gray-200 flex justify-end space-x-3 bg-white">
              <Button variant="outline" onClick={() => setIsRolesModalOpen(false)}>Cancel</Button>
              <Button onClick={handleSaveRoles} disabled={saving} className="bg-indigo-600 hover:bg-indigo-700 text-white">
                {saving && <Loader2 className="mr-2 h-4 w-4 animate-spin" />} Save
              </Button>
            </div>
          </div>
        </div>
      )}

      {/* Direct Policies Selection Modal */}
      {isPolicyModalOpen && managingForUser && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/50 backdrop-blur-sm p-4">
          <div className="bg-white rounded-2xl shadow-xl w-full max-w-lg flex flex-col max-h-[80vh]">
            <div className="px-6 py-4 border-b border-gray-100 flex justify-between items-center">
              <h3 className="text-lg font-bold text-gray-900">Policy Overrides: {managingForUser.display_name}</h3>
              <button onClick={() => setIsPolicyModalOpen(false)} className="text-gray-400 hover:text-gray-600">✕</button>
            </div>
            <div className="p-6 overflow-y-auto flex-1 space-y-2">
              {policies.map(p => (
                <label key={p.policy_id} className="flex items-center space-x-3 p-3 border border-gray-100 rounded-lg hover:bg-gray-50 cursor-pointer">
                  <input 
                    type="checkbox" 
                    className="w-4 h-4 text-indigo-600 rounded border-gray-300 focus:ring-indigo-500"
                    checked={selectedItems.includes(p.policy_id)}
                    onChange={() => toggleSelection(p.policy_id)}
                  />
                  <div>
                    <div className="font-medium text-gray-900">{p.policy_name}</div>
                    <div className="text-xs text-gray-500">{p.description}</div>
                  </div>
                </label>
              ))}
            </div>
            <div className="p-6 border-t border-gray-100 flex justify-end space-x-3 bg-gray-50/50 rounded-b-2xl">
              <Button variant="outline" onClick={() => setIsPolicyModalOpen(false)}>Cancel</Button>
              <Button onClick={handleSavePolicies} disabled={saving} className="bg-indigo-600 hover:bg-indigo-700 text-white">
                {saving && <Loader2 className="mr-2 h-4 w-4 animate-spin" />} Save Overrides
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
