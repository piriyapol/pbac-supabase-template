"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { AdminToast, type AdminToastState, ConfirmActionDialog } from "@/components/ui/admin-feedback";
import { PermissionGate } from "@/components/auth/PermissionGate";
import { useCapabilities } from "@/components/auth/useCapabilities";
import { CreatableSelect } from "@/components/ui/creatable-select";
import { PhoneNumberInput } from "@/components/ui/phone-number-input";
import { JOB_TITLE_OPTIONS, LOCALE_OPTIONS, TIMEZONE_OPTIONS, type SelectOption } from "@/lib/iam/dropdownOptions";
import { ChevronDown, Copy, KeyRound, Loader2, Plus, Search, Shield, Trash2, UserCog, UserPlus } from "lucide-react";

type UserForm = {
  username: string;
  display_name: string;
  given_name: string;
  family_name: string;
  email: string;
  email_verified: boolean;
  phone_number: string;
  phone_verified: boolean;
  job_title: string;
  organization_unit_id: string;
  status: string;
  mfa_enabled: boolean;
  locale: string;
  timezone: string;
};

const blankUserForm: UserForm = {
  username: "",
  display_name: "",
  given_name: "",
  family_name: "",
  email: "",
  email_verified: false,
  phone_number: "",
  phone_verified: false,
  job_title: "",
  organization_unit_id: "",
  status: "active",
  mfa_enabled: false,
  locale: "en",
  timezone: "UTC",
};

function SearchableSelect({
  value,
  onChange,
  options,
  placeholder,
}: {
  value: string;
  onChange: (val: string) => void;
  options: { id: string; label: string; description?: string }[];
  placeholder: string;
}) {
  const [isOpen, setIsOpen] = useState(false);
  const [search, setSearch] = useState("");
  const dropdownRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const filteredOptions = options.filter((option) =>
    option.label.toLowerCase().includes(search.toLowerCase()) ||
    option.description?.toLowerCase().includes(search.toLowerCase())
  );
  const selectedOption = options.find((option) => option.id === value);

  return (
    <div className="relative w-full" ref={dropdownRef}>
      <button
        type="button"
        className="flex min-h-10 w-full items-center justify-between rounded-xl border border-stone-200 bg-white px-3 py-2 text-left text-sm hover:bg-stone-50"
        onClick={() => setIsOpen(!isOpen)}
      >
        <span className={selectedOption ? "text-stone-950" : "text-stone-400"}>{selectedOption?.label || placeholder}</span>
        <ChevronDown size={16} className="text-stone-400" />
      </button>

      {isOpen && (
        <div className="absolute z-50 mt-1 w-full min-w-64 overflow-hidden rounded-2xl border border-stone-200 bg-white shadow-xl">
          <div className="border-b border-stone-100 bg-stone-50 p-2">
            <div className="relative">
              <Search size={14} className="absolute left-2.5 top-2.5 text-stone-400" />
              <input
                className="w-full rounded-xl border border-stone-200 py-2 pl-8 pr-3 text-sm outline-none focus:border-stone-950"
                placeholder="Search..."
                value={search}
                onChange={(event) => setSearch(event.target.value)}
              />
            </div>
          </div>
          <div className="max-h-64 overflow-y-auto p-1">
            {filteredOptions.map((option) => (
              <button
                key={option.id}
                type="button"
                className="block w-full rounded-xl px-3 py-2 text-left text-sm hover:bg-amber-50"
                onClick={() => {
                  onChange(option.id);
                  setIsOpen(false);
                  setSearch("");
                }}
              >
                <span className="font-semibold text-stone-950">{option.label}</span>
                {option.description && <span className="block text-xs text-stone-500">{option.description}</span>}
              </button>
            ))}
            {filteredOptions.length === 0 && <div className="p-3 text-center text-sm text-stone-500">No matches</div>}
          </div>
        </div>
      )}
    </div>
  );
}

function scopeClass(scope: string) {
  if (scope === "all") return "bg-emerald-950 text-emerald-50";
  if (scope === "own") return "bg-sky-950 text-sky-50";
  if (scope === "same_org_unit") return "bg-amber-950 text-amber-50";
  return "bg-stone-950 text-stone-50";
}

export function IdentityDirectoryTab() {
  const { can } = useCapabilities();
  const [users, setUsers] = useState<any[]>([]);
  const [roles, setRoles] = useState<any[]>([]);
  const [policies, setPolicies] = useState<any[]>([]);
  const [orgUnits, setOrgUnits] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [query, setQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [scopeFilter, setScopeFilter] = useState("all");
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);

  const [isUserModalOpen, setIsUserModalOpen] = useState(false);
  const [editingUser, setEditingUser] = useState<any>(null);
  const [userForm, setUserForm] = useState<UserForm>(blankUserForm);
  const [generatedPassword, setGeneratedPassword] = useState("");
  const [toast, setToast] = useState<AdminToastState>(null);
  const [userPendingDeactivate, setUserPendingDeactivate] = useState<any>(null);
  const [userPendingPasswordReset, setUserPendingPasswordReset] = useState<any>(null);
  const [isOrgUnitModalOpen, setIsOrgUnitModalOpen] = useState(false);
  const [orgUnitForm, setOrgUnitForm] = useState({ organization_unit_name: "", organization_unit_code: "" });

  const [isRolesModalOpen, setIsRolesModalOpen] = useState(false);
  const [isPolicyModalOpen, setIsPolicyModalOpen] = useState(false);
  const [managingForUser, setManagingForUser] = useState<any>(null);
  const [assignedRoleRows, setAssignedRoleRows] = useState<{ id: string; role_id: string }[]>([]);
  const [selectedItems, setSelectedItems] = useState<string[]>([]);

  const fetchData = async () => {
    setLoading(true);
    const [usersRes, rolesRes, policiesRes, orgUnitsRes] = await Promise.all([
      fetch("/api/users"),
      fetch("/api/roles"),
      fetch("/api/policies"),
      fetch("/api/organization-units"),
    ]);

    if (usersRes.ok) setUsers(await usersRes.json());
    if (rolesRes.ok) setRoles(await rolesRes.json());
    if (policiesRes.ok) setPolicies(await policiesRes.json());
    if (orgUnitsRes.ok) setOrgUnits(await orgUnitsRes.json());
    setLoading(false);
  };

  useEffect(() => {
    fetchData();
  }, []);

  const filteredUsers = useMemo(() => {
    const normalized = query.toLowerCase();
    return users.filter((user) =>
      (statusFilter === "all" || user.status === statusFilter) &&
      (
        scopeFilter === "all" ||
        (scopeFilter === "full" && (user.access_summary || []).some((item: any) => item.scope === "all")) ||
        (scopeFilter === "direct-overrides" && (user.direct_policy_names || []).length > 0) ||
        (user.access_summary || []).some((item: any) => item.scope === scopeFilter)
      ) &&
      [user.display_name, user.username, user.email, user.organization_unit_name, user.job_title]
        .filter(Boolean)
        .some((value) => String(value).toLowerCase().includes(normalized))
    );
  }, [query, scopeFilter, statusFilter, users]);

  useEffect(() => {
    setPage(1);
  }, [pageSize, query, scopeFilter, statusFilter]);

  const openCreateUser = () => {
    setEditingUser(null);
    setGeneratedPassword("");
    setUserForm(blankUserForm);
    setIsUserModalOpen(true);
  };

  const openEditUser = (user: any) => {
    setEditingUser(user);
    setGeneratedPassword("");
    setUserForm({
      username: user.username || "",
      display_name: user.display_name || "",
      given_name: user.given_name || "",
      family_name: user.family_name || "",
      email: user.email || "",
      email_verified: Boolean(user.email_verified),
      phone_number: user.phone_number || "",
      phone_verified: Boolean(user.phone_verified),
      job_title: user.job_title || "",
      organization_unit_id: user.organization_unit_id || "",
      status: user.status || "active",
      mfa_enabled: Boolean(user.mfa_enabled),
      locale: user.locale || "en",
      timezone: user.timezone || "UTC",
    });
    setIsUserModalOpen(true);
  };

  const saveUser = async (event: React.FormEvent) => {
    event.preventDefault();
    setSaving(true);
    setGeneratedPassword("");

    const url = editingUser ? `/api/users/${editingUser.user_id}` : "/api/users";
    const method = editingUser ? "PUT" : "POST";
    const res = await fetch(url, {
      method,
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(userForm),
    });
    const data = await res.json();

    if (!res.ok) {
      setToast({ tone: "error", message: data.error || "Failed to save user" });
      setSaving(false);
      return;
    }

    if (data.temporary_password) {
      setGeneratedPassword(data.temporary_password);
    } else {
      setIsUserModalOpen(false);
      setToast({ tone: "success", message: "Identity saved." });
    }

    await fetchData();
    setSaving(false);
  };

  const updateUserStatus = async (user: any, status: string) => {
    const lockedUntil = status === "locked" ? new Date(Date.now() + 60 * 60 * 1000).toISOString() : null;
    const res = await fetch(`/api/users/${user.user_id}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status, locked_until: lockedUntil }),
    });

    if (!res.ok) {
      const data = await res.json();
      setToast({ tone: "error", message: data.error || "Failed to update status" });
      return;
    }

    setToast({ tone: "success", message: "User status updated." });
    await fetchData();
  };

  const deactivateUser = async () => {
    if (!userPendingDeactivate) return;
    const res = await fetch(`/api/users/${userPendingDeactivate.user_id}`, { method: "DELETE" });
    if (!res.ok) {
      const data = await res.json();
      setToast({ tone: "error", message: data.error || "Failed to deactivate user" });
      return;
    }
    setToast({ tone: "success", message: "User deactivated." });
    setUserPendingDeactivate(null);
    await fetchData();
  };

  const resetPassword = async () => {
    if (!userPendingPasswordReset) return;
    setManagingForUser(userPendingPasswordReset);
    setSaving(true);
    const res = await fetch(`/api/users/${userPendingPasswordReset.user_id}/reset-password`, { method: "POST" });
    const data = await res.json();
    if (!res.ok) {
      setToast({ tone: "error", message: data.error || "Failed to reset password" });
      setSaving(false);
      return;
    }
    setGeneratedPassword(data.temporary_password);
    setUserPendingPasswordReset(null);
    setSaving(false);
  };

  const handleManageRoles = async (user: any) => {
    setManagingForUser(user);
    setSaving(true);
    const res = await fetch(`/api/users/${user.user_id}/roles`);

    if (res.ok) {
      const data = await res.json();
      setAssignedRoleRows(data.length > 0 ? data.map((roleId: string) => ({ id: crypto.randomUUID(), role_id: roleId })) : [{ id: crypto.randomUUID(), role_id: "" }]);
      setIsRolesModalOpen(true);
    }
    setSaving(false);
  };

  const handleSaveRoles = async () => {
    setSaving(true);
    const validRoleIds = Array.from(new Set(assignedRoleRows.filter((row) => row.role_id !== "").map((row) => row.role_id)));

    const res = await fetch(`/api/users/${managingForUser.user_id}/roles`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ role_ids: validRoleIds }),
    });

    if (res.ok) {
      setIsRolesModalOpen(false);
      setToast({ tone: "success", message: "Role membership saved." });
      await fetchData();
    } else {
      setToast({ tone: "error", message: "Failed to sync roles" });
    }
    setSaving(false);
  };

  const handleManagePolicies = async (user: any) => {
    setManagingForUser(user);
    setSaving(true);
    const res = await fetch(`/api/users/${user.user_id}/policies`);

    if (res.ok) {
      setSelectedItems(await res.json());
      setIsPolicyModalOpen(true);
    }
    setSaving(false);
  };

  const handleSavePolicies = async () => {
    setSaving(true);
    const res = await fetch(`/api/users/${managingForUser.user_id}/policies`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ policy_ids: selectedItems }),
    });

    if (res.ok) {
      setIsPolicyModalOpen(false);
      setToast({ tone: "success", message: "Direct entitlements saved." });
      await fetchData();
    } else {
      setToast({ tone: "error", message: "Failed to sync direct policies" });
    }
    setSaving(false);
  };

  const createGenericOption = (label: string): SelectOption => ({ id: label, label });
  const openOrganizationUnitForm = (label: string): SelectOption | null => {
    const code = label
      .trim()
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "")
      .slice(0, 50);

    setOrgUnitForm({ organization_unit_name: label, organization_unit_code: code });
    setIsOrgUnitModalOpen(true);
    return null;
  };

  const submitOrganizationUnit = async (event: React.FormEvent) => {
    event.preventDefault();
    setSaving(true);
    const res = await fetch("/api/organization-units", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(orgUnitForm),
    });
    const data = await res.json();

    if (!res.ok) {
      setToast({ tone: "error", message: data.error || "Failed to create organization unit" });
      setSaving(false);
      return;
    }

    setOrgUnits((current) =>
      [...current, data].sort((a, b) => String(a.organization_unit_name).localeCompare(String(b.organization_unit_name)))
    );
    setUserForm((current) => ({ ...current, organization_unit_id: data.organization_unit_id }));
    setIsOrgUnitModalOpen(false);
    setToast({ tone: "success", message: "Organization unit created." });
    setSaving(false);
  };

  const roleOptions = roles.map((role) => ({ id: role.role_id, label: role.role_name, description: role.description }));
  const orgUnitOptions = orgUnits.map((orgUnit) => ({
    id: orgUnit.organization_unit_id,
    label: orgUnit.organization_unit_name,
    description: orgUnit.organization_unit_code,
  }));
  const canCreateOrgUnit = can("organization-units:Write", "arn:pbac-template:organization-units:list");
  const activeUsers = users.filter((user) => user.status === "active").length;
  const riskUsers = users.filter((user) => (user.direct_policy_names || []).length > 0 || user.status === "locked").length;
  const totalPages = Math.max(1, Math.ceil(filteredUsers.length / pageSize));
  const paginatedUsers = filteredUsers.slice((page - 1) * pageSize, page * pageSize);

  if (loading) {
    return <div className="flex justify-center py-12"><Loader2 className="h-8 w-8 animate-spin text-stone-400" /></div>;
  }

  return (
    <div className="space-y-6">
      <AdminToast toast={toast} onClose={() => setToast(null)} />
      <section className="relative overflow-hidden rounded-[1.75rem] bg-[#17140F] p-6 text-white">
        <div className="absolute -right-10 -top-10 h-44 w-44 rounded-full bg-amber-400/20 blur-3xl" />
        <div className="relative flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between">
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.26em] text-amber-200">Identity Directory</p>
            <h2 className="mt-2 text-3xl font-black tracking-tight">Lifecycle Operations</h2>
            <p className="mt-2 max-w-2xl text-sm leading-6 text-stone-300">
              Create identities, repair sign-in issues, reset credentials, manage role membership, assign direct entitlements, and verify data visibility.
            </p>
          </div>
          <div className="grid grid-cols-3 gap-2 text-center">
            <div className="rounded-2xl border border-white/10 bg-white/10 px-4 py-3">
              <div className="text-2xl font-black">{users.length}</div>
              <div className="text-[11px] uppercase tracking-[0.18em] text-stone-400">Total</div>
            </div>
            <div className="rounded-2xl border border-white/10 bg-white/10 px-4 py-3">
              <div className="text-2xl font-black">{activeUsers}</div>
              <div className="text-[11px] uppercase tracking-[0.18em] text-stone-400">Active</div>
            </div>
            <div className="rounded-2xl border border-white/10 bg-white/10 px-4 py-3">
              <div className="text-2xl font-black">{riskUsers}</div>
              <div className="text-[11px] uppercase tracking-[0.18em] text-stone-400">Needs Review</div>
            </div>
          </div>
        </div>
      </section>

      <div className="grid gap-3 rounded-[1.5rem] border border-stone-200 bg-white p-4 shadow-sm xl:grid-cols-[1fr_auto_auto_auto_auto] xl:items-center">
        <div className="relative w-full md:max-w-md">
          <Search className="absolute left-3 top-2.5 h-4 w-4 text-stone-400" />
          <Input className="pl-9" placeholder="Search users, email, org unit..." value={query} onChange={(event) => setQuery(event.target.value)} />
        </div>
        <select className="h-10 rounded-xl border border-stone-200 bg-white px-3 text-sm" value={statusFilter} onChange={(event) => setStatusFilter(event.target.value)}>
          <option value="all">All statuses</option>
          <option value="active">Active</option>
          <option value="inactive">Inactive</option>
          <option value="pending">Pending</option>
          <option value="suspended">Suspended</option>
          <option value="locked">Locked</option>
        </select>
        <select className="h-10 rounded-xl border border-stone-200 bg-white px-3 text-sm" value={scopeFilter} onChange={(event) => setScopeFilter(event.target.value)}>
          <option value="all">All scopes</option>
          <option value="full">Full access</option>
          <option value="own">Own records</option>
          <option value="same_org_unit">Same org unit</option>
          <option value="custom">Custom condition</option>
          <option value="direct-overrides">Direct overrides</option>
        </select>
        <select className="h-10 rounded-xl border border-stone-200 bg-white px-3 text-sm" value={pageSize} onChange={(event) => setPageSize(Number(event.target.value))}>
          <option value={10}>10 rows</option>
          <option value={25}>25 rows</option>
          <option value={50}>50 rows</option>
        </select>
        <PermissionGate action="users:Write" resource="arn:pbac-template:users:list" mode="hide">
          <Button onClick={openCreateUser} className="bg-stone-950 text-white hover:bg-stone-800">
            <UserPlus className="mr-2 h-4 w-4" />
            Create Identity
          </Button>
        </PermissionGate>
      </div>

      <PermissionGate action="users:Write" resource="arn:pbac-template:users:list">
        <div className="hidden" />
      </PermissionGate>

      <div className="overflow-x-auto rounded-[1.5rem] border border-stone-200 bg-white shadow-sm">
        <table className="min-w-[1180px] w-full text-left text-sm">
          <thead className="border-b border-stone-200 bg-[#F8F5EC] text-stone-700">
            <tr>
              <th className="px-6 py-4 font-bold">User</th>
              <th className="px-6 py-4 font-bold">Entitlements</th>
              <th className="px-6 py-4 font-bold">Data Visibility</th>
              <th className="px-6 py-4 font-bold">Support State</th>
              <th className="px-6 py-4 text-right font-bold">Lifecycle Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-stone-100">
            {paginatedUsers.map((user) => (
              <tr key={user.user_id} className="align-top hover:bg-[#FBFAF6]">
                <td className="px-6 py-5">
                  <div className="flex gap-3">
                    <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-stone-950 text-sm font-black text-white">
                      {user.display_name?.slice(0, 2).toUpperCase()}
                    </div>
                    <div>
                      <div className="font-black text-stone-950">{user.display_name}</div>
                      <div className="font-mono text-xs text-stone-500">{user.username}</div>
                      <div className="mt-1 text-xs text-stone-500">{user.email}</div>
                      <div className="mt-2 text-xs text-stone-500">{user.job_title || "No job title"} · {user.organization_unit_name || "No org unit"}</div>
                    </div>
                  </div>
                </td>
                <td className="px-6 py-5">
                  <div className="flex max-w-xs flex-wrap gap-2">
                    {(user.role_names || []).map((role: string) => (
                      <span key={role} className="rounded-full bg-stone-950 px-2.5 py-1 text-xs font-semibold text-white">{role}</span>
                    ))}
                    {(user.group_names || []).map((group: string) => (
                      <span key={group} className="rounded-full bg-amber-100 px-2.5 py-1 text-xs font-semibold text-amber-950">{group}</span>
                    ))}
                    {(user.direct_policy_names || []).map((policy: string) => (
                      <span key={policy} className="rounded-full bg-red-50 px-2.5 py-1 text-xs font-semibold text-red-700 ring-1 ring-red-100">{policy}</span>
                    ))}
                  </div>
                </td>
                <td className="px-6 py-5">
                  <div className="flex max-w-md flex-wrap gap-2">
                    {(user.access_summary || []).slice(0, 5).map((item: any, index: number) => (
                      <span key={`${item.module}-${index}`} className={`rounded-full px-2.5 py-1 text-xs font-bold ${scopeClass(item.scope)}`}>
                        {item.module.replaceAll("-", " ")} · {item.scope.replaceAll("_", " ")}
                      </span>
                    ))}
                  </div>
                  <div className="mt-2 text-xs leading-5 text-stone-500">
                    {(user.access_summary || []).find((item: any) => item.scope !== "all")?.summary || "Administrative or unconditional access."}
                  </div>
                </td>
                <td className="px-6 py-5">
                  <div className="flex flex-wrap gap-2">
                    <span className={`rounded-full px-2.5 py-1 text-xs font-bold capitalize ${user.status === "active" ? "bg-emerald-100 text-emerald-800" : "bg-stone-100 text-stone-700"}`}>{user.status}</span>
                    <span className={`rounded-full px-2.5 py-1 text-xs font-bold ${user.mfa_enabled ? "bg-sky-100 text-sky-800" : "bg-stone-100 text-stone-500"}`}>{user.mfa_enabled ? "MFA on" : "MFA off"}</span>
                    <span className="rounded-full bg-stone-100 px-2.5 py-1 text-xs font-bold text-stone-600">{user.failed_login_attempts || 0} failed</span>
                  </div>
                  <div className="mt-2 text-xs text-stone-500">Last login: {user.last_login_at ? new Date(user.last_login_at).toLocaleString() : "Never"}</div>
                </td>
                <td className="px-6 py-5 text-right">
                  <div className="flex flex-wrap justify-end gap-2">
                    <PermissionGate action="users:Write" resource="arn:pbac-template:users:list" mode="hide">
                      <Button variant="outline" size="sm" onClick={() => openEditUser(user)}>Edit</Button>
                      <Button variant="outline" size="sm" onClick={() => setUserPendingPasswordReset(user)}><KeyRound className="mr-1 h-4 w-4" /> Reset</Button>
                      <select className="rounded-md border border-stone-200 px-2 text-xs" value={user.status} onChange={(event) => updateUserStatus(user, event.target.value)}>
                        <option value="active">Active</option>
                        <option value="inactive">Inactive</option>
                        <option value="suspended">Suspended</option>
                        <option value="locked">Locked 1h</option>
                      </select>
                    </PermissionGate>
                    <PermissionGate action="auth:Read" resource="arn:pbac-template:auth:user-assignments" mode="hide">
                      <Button variant="outline" size="sm" onClick={() => handleManageRoles(user)}><UserCog className="mr-1 h-4 w-4" /> Role Membership</Button>
                      <Button variant="outline" size="sm" onClick={() => handleManagePolicies(user)}><Shield className="mr-1 h-4 w-4" /> Direct Entitlements</Button>
                    </PermissionGate>
                    <PermissionGate action="users:Delete" resource="arn:pbac-template:users:list" mode="hide">
                      <Button variant="ghost" size="sm" className="text-red-700 hover:bg-red-50" onClick={() => setUserPendingDeactivate(user)}>
                        <Trash2 className="mr-1 h-4 w-4" /> Deactivate
                      </Button>
                    </PermissionGate>
                  </div>
                </td>
              </tr>
            ))}
            {filteredUsers.length === 0 && (
              <tr>
                <td colSpan={5} className="px-6 py-12 text-center text-stone-500">No users match your search.</td>
              </tr>
            )}
          </tbody>
        </table>
        <div className="flex flex-col gap-3 border-t border-stone-100 bg-[#FBFAF6] px-6 py-4 text-sm text-stone-600 md:flex-row md:items-center md:justify-between">
          <span>
            Showing {filteredUsers.length === 0 ? 0 : (page - 1) * pageSize + 1}-{Math.min(page * pageSize, filteredUsers.length)} of {filteredUsers.length} users
          </span>
          <div className="flex items-center gap-2">
            <Button variant="outline" size="sm" disabled={page === 1} onClick={() => setPage((current) => Math.max(1, current - 1))}>Previous</Button>
            <span className="font-mono text-xs">Page {page} / {totalPages}</span>
            <Button variant="outline" size="sm" disabled={page === totalPages} onClick={() => setPage((current) => Math.min(totalPages, current + 1))}>Next</Button>
          </div>
        </div>
      </div>

      {generatedPassword && (
        <div className="fixed inset-0 z-[120] flex items-center justify-center bg-black/50 p-4 backdrop-blur-sm">
          <div className="w-full max-w-lg rounded-[1.75rem] bg-white p-6 shadow-2xl">
            <h3 className="text-xl font-black text-stone-950">Temporary Password</h3>
            <p className="mt-2 text-sm text-stone-500">Show this once to the user. Ask them to change it from My Account after sign-in.</p>
            <div className="mt-4 rounded-2xl border border-dashed border-stone-300 bg-stone-50 p-4 font-mono text-lg text-stone-950">{generatedPassword}</div>
            <div className="mt-5 flex justify-end gap-2">
              <Button variant="outline" onClick={() => navigator.clipboard.writeText(generatedPassword)}><Copy className="mr-2 h-4 w-4" /> Copy</Button>
              <Button className="bg-stone-950 text-white hover:bg-stone-800" onClick={() => { setGeneratedPassword(""); setIsUserModalOpen(false); }}>Close</Button>
            </div>
          </div>
        </div>
      )}

      {isUserModalOpen && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/50 p-4 backdrop-blur-sm">
          <div className="flex max-h-[90vh] w-full max-w-3xl flex-col overflow-hidden rounded-[1.75rem] bg-white shadow-2xl">
            <div className="border-b border-stone-100 px-6 py-5">
              <h3 className="text-xl font-black text-stone-950">{editingUser ? "Edit User" : "Create User"}</h3>
              <p className="mt-1 text-sm text-stone-500">Manage identity, verification, security state, and organization assignment.</p>
            </div>
            <form onSubmit={saveUser} className="overflow-y-auto p-6">
              <div className="grid gap-4 md:grid-cols-2">
                <label className="space-y-1.5 text-sm font-semibold text-stone-700">Username<Input value={userForm.username} onChange={(event) => setUserForm({ ...userForm, username: event.target.value })} required /></label>
                <label className="space-y-1.5 text-sm font-semibold text-stone-700">Email<Input type="email" value={userForm.email} onChange={(event) => setUserForm({ ...userForm, email: event.target.value })} required /></label>
                <label className="space-y-1.5 text-sm font-semibold text-stone-700">Display Name<Input value={userForm.display_name} onChange={(event) => setUserForm({ ...userForm, display_name: event.target.value })} required /></label>
                <label className="space-y-1.5 text-sm font-semibold text-stone-700">Job Title
                  <CreatableSelect
                    value={userForm.job_title}
                    onChange={(value) => setUserForm({ ...userForm, job_title: value })}
                    options={JOB_TITLE_OPTIONS}
                    placeholder="Select or add job title"
                    canCreate
                    createHint="Use custom job title"
                    onCreate={createGenericOption}
                  />
                </label>
                <label className="space-y-1.5 text-sm font-semibold text-stone-700">Given Name<Input value={userForm.given_name} onChange={(event) => setUserForm({ ...userForm, given_name: event.target.value })} required /></label>
                <label className="space-y-1.5 text-sm font-semibold text-stone-700">Family Name<Input value={userForm.family_name} onChange={(event) => setUserForm({ ...userForm, family_name: event.target.value })} required /></label>
                <label className="space-y-1.5 text-sm font-semibold text-stone-700">Phone<PhoneNumberInput value={userForm.phone_number} locale={userForm.locale} onChange={(value) => setUserForm({ ...userForm, phone_number: value })} /></label>
                <label className="space-y-1.5 text-sm font-semibold text-stone-700">Organization Unit
                  <CreatableSelect
                    value={userForm.organization_unit_id}
                    onChange={(value) => setUserForm({ ...userForm, organization_unit_id: value })}
                    options={[{ id: "", label: "None", description: "No organization unit assigned" }, ...orgUnitOptions]}
                    placeholder="Select organization unit"
                    searchPlaceholder="Search org units or type a new one..."
                    canCreate={canCreateOrgUnit}
                    createHint={canCreateOrgUnit ? "Create organization unit" : "Requires organization-units:Write"}
                    onCreate={openOrganizationUnitForm}
                  />
                </label>
                <label className="space-y-1.5 text-sm font-semibold text-stone-700">Locale
                  <CreatableSelect
                    value={userForm.locale}
                    onChange={(value) => setUserForm({ ...userForm, locale: value })}
                    options={LOCALE_OPTIONS}
                    placeholder="Select locale"
                    searchPlaceholder="Search locale..."
                  />
                </label>
                <label className="space-y-1.5 text-sm font-semibold text-stone-700">Timezone
                  <CreatableSelect
                    value={userForm.timezone}
                    onChange={(value) => setUserForm({ ...userForm, timezone: value })}
                    options={TIMEZONE_OPTIONS}
                    placeholder="Select timezone"
                    searchPlaceholder="Search timezone..."
                  />
                </label>
                <label className="space-y-1.5 text-sm font-semibold text-stone-700">Status
                  <select className="h-10 rounded-md border border-stone-200 px-3 text-sm" value={userForm.status} onChange={(event) => setUserForm({ ...userForm, status: event.target.value })}>
                    <option value="active">Active</option>
                    <option value="inactive">Inactive</option>
                    <option value="pending">Pending</option>
                    <option value="suspended">Suspended</option>
                    <option value="locked">Locked</option>
                  </select>
                </label>
              </div>
              <div className="mt-5 grid gap-3 rounded-2xl bg-stone-50 p-4 md:grid-cols-3">
                <label className="flex items-center gap-2 text-sm font-semibold text-stone-700"><input type="checkbox" checked={userForm.email_verified} onChange={(event) => setUserForm({ ...userForm, email_verified: event.target.checked })} /> Email verified</label>
                <label className="flex items-center gap-2 text-sm font-semibold text-stone-700"><input type="checkbox" checked={userForm.phone_verified} onChange={(event) => setUserForm({ ...userForm, phone_verified: event.target.checked })} /> Phone verified</label>
                <label className="flex items-center gap-2 text-sm font-semibold text-stone-700"><input type="checkbox" checked={userForm.mfa_enabled} onChange={(event) => setUserForm({ ...userForm, mfa_enabled: event.target.checked })} /> MFA enabled</label>
              </div>
              {!editingUser && (
                <div className="mt-4 rounded-2xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-950">
                  A temporary password will be generated after creation.
                </div>
              )}
              <div className="mt-6 flex justify-end gap-2">
                <Button type="button" variant="outline" onClick={() => setIsUserModalOpen(false)}>Cancel</Button>
                <Button type="submit" disabled={saving} className="bg-stone-950 text-white hover:bg-stone-800">{saving && <Loader2 className="mr-2 h-4 w-4 animate-spin" />} Save User</Button>
              </div>
            </form>
          </div>
        </div>
      )}

      {isOrgUnitModalOpen && (
        <div className="fixed inset-0 z-[140] flex items-center justify-center bg-black/55 p-4 backdrop-blur-sm">
          <form onSubmit={submitOrganizationUnit} className="w-full max-w-md rounded-[1.75rem] border border-stone-200 bg-white p-6 shadow-2xl">
            <p className="text-xs font-bold uppercase tracking-[0.22em] text-amber-700">Master Data</p>
            <h3 className="mt-2 text-xl font-black text-stone-950">Create Organization Unit</h3>
            <p className="mt-2 text-sm leading-6 text-stone-500">
              Organization units are used by row-scope permissions. Confirm the name and code before adding it to the directory.
            </p>
            <div className="mt-5 space-y-4">
              <label className="space-y-1.5 text-sm font-semibold text-stone-700">Name
                <Input
                  value={orgUnitForm.organization_unit_name}
                  onChange={(event) => setOrgUnitForm({ ...orgUnitForm, organization_unit_name: event.target.value })}
                  required
                />
              </label>
              <label className="space-y-1.5 text-sm font-semibold text-stone-700">Code
                <Input
                  value={orgUnitForm.organization_unit_code}
                  onChange={(event) => setOrgUnitForm({ ...orgUnitForm, organization_unit_code: event.target.value })}
                  placeholder="security-ops"
                />
              </label>
            </div>
            <div className="mt-6 flex justify-end gap-2">
              <Button type="button" variant="outline" onClick={() => setIsOrgUnitModalOpen(false)}>Cancel</Button>
              <Button type="submit" disabled={saving} className="bg-stone-950 text-white hover:bg-stone-800">
                {saving && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                Create and select
              </Button>
            </div>
          </form>
        </div>
      )}

      {isRolesModalOpen && managingForUser && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/50 p-4 backdrop-blur-sm">
          <div className="flex max-h-[85vh] w-full max-w-2xl flex-col rounded-[1.75rem] border border-stone-200 bg-[#f8f5ec] shadow-2xl">
            <div className="border-b border-stone-200 bg-white px-6 py-5">
              <h3 className="text-xl font-black text-stone-950">Role Membership</h3>
              <p className="mt-1 text-sm text-stone-500">{managingForUser.display_name} · {managingForUser.email}</p>
            </div>
            <div className="flex-1 space-y-3 overflow-y-auto p-6">
              {assignedRoleRows.map((row) => (
                <div key={row.id} className="flex items-start gap-3 rounded-2xl border border-stone-200 bg-white p-3">
                  <div className="flex-1">
                    <SearchableSelect options={roleOptions} value={row.role_id} onChange={(value) => setAssignedRoleRows(assignedRoleRows.map((item) => item.id === row.id ? { ...item, role_id: value } : item))} placeholder="Select a role..." />
                  </div>
                  <button type="button" onClick={() => setAssignedRoleRows(assignedRoleRows.filter((item) => item.id !== row.id))} className="rounded-lg p-2 text-stone-400 hover:bg-red-50 hover:text-red-700"><Trash2 size={18} /></button>
                </div>
              ))}
              <Button type="button" variant="ghost" onClick={() => setAssignedRoleRows([...assignedRoleRows, { id: crypto.randomUUID(), role_id: "" }])}><Plus className="mr-2 h-4 w-4" /> Add role</Button>
            </div>
            <div className="flex justify-end gap-2 border-t border-stone-200 bg-white p-5">
              <Button variant="outline" onClick={() => setIsRolesModalOpen(false)}>Cancel</Button>
              <PermissionGate action="auth:Write" resource="arn:pbac-template:auth:user-assignments" mode="hide">
                <Button onClick={handleSaveRoles} disabled={saving} className="bg-stone-950 text-white hover:bg-stone-800">Save Membership</Button>
              </PermissionGate>
            </div>
            <PermissionGate action="auth:Write" resource="arn:pbac-template:auth:user-assignments">
              <div className="hidden" />
            </PermissionGate>
          </div>
        </div>
      )}

      {isPolicyModalOpen && managingForUser && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/50 p-4 backdrop-blur-sm">
          <div className="flex max-h-[80vh] w-full max-w-lg flex-col rounded-[1.75rem] bg-white shadow-2xl">
            <div className="border-b border-stone-100 px-6 py-4">
              <h3 className="text-lg font-black text-stone-950">Direct Entitlements</h3>
              <p className="mt-1 text-sm text-stone-500">{managingForUser.display_name}. Prefer role membership unless this is a documented exception.</p>
            </div>
            <div className="flex-1 space-y-2 overflow-y-auto p-6">
              {policies.map((policy) => (
                <label key={policy.policy_id} className="flex cursor-pointer items-start gap-3 rounded-2xl border border-stone-100 p-3 hover:bg-stone-50">
                  <input type="checkbox" className="mt-1" checked={selectedItems.includes(policy.policy_id)} onChange={() => setSelectedItems((prev) => prev.includes(policy.policy_id) ? prev.filter((id) => id !== policy.policy_id) : [...prev, policy.policy_id])} />
                  <span>
                    <span className="block font-semibold text-stone-950">{policy.policy_name}</span>
                    <span className="block text-xs text-stone-500">{policy.description}</span>
                  </span>
                </label>
              ))}
            </div>
            <div className="flex justify-end gap-2 border-t border-stone-100 bg-stone-50 p-5">
              <Button variant="outline" onClick={() => setIsPolicyModalOpen(false)}>Cancel</Button>
              <PermissionGate action="auth:Write" resource="arn:pbac-template:auth:user-assignments" mode="hide">
                <Button onClick={handleSavePolicies} disabled={saving} className="bg-stone-950 text-white hover:bg-stone-800">Save Entitlements</Button>
              </PermissionGate>
            </div>
            <PermissionGate action="auth:Write" resource="arn:pbac-template:auth:user-assignments">
              <div className="hidden" />
            </PermissionGate>
          </div>
        </div>
      )}
      <ConfirmActionDialog
        open={Boolean(userPendingDeactivate)}
        title="Deactivate user?"
        description={`Deactivate ${userPendingDeactivate?.display_name || "this user"}? They will no longer be able to sign in.`}
        confirmLabel="Deactivate user"
        onCancel={() => setUserPendingDeactivate(null)}
        onConfirm={deactivateUser}
      />
      <ConfirmActionDialog
        open={Boolean(userPendingPasswordReset)}
        title="Generate temporary password?"
        description={`Generate a temporary password for ${userPendingPasswordReset?.display_name || "this user"}? Share it through a secure channel and ask the user to change it after signing in.`}
        confirmLabel="Generate password"
        tone="warning"
        onCancel={() => setUserPendingPasswordReset(null)}
        onConfirm={resetPassword}
      />
    </div>
  );
}
