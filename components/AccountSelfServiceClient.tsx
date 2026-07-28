"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { PermissionGate } from "@/components/auth/PermissionGate";
import { Button } from "@/components/ui/button";
import { CreatableSelect } from "@/components/ui/creatable-select";
import { Input } from "@/components/ui/input";
import { PhoneNumberInput } from "@/components/ui/phone-number-input";
import { JOB_TITLE_OPTIONS, LOCALE_OPTIONS, TIMEZONE_OPTIONS, type SelectOption } from "@/lib/iam/dropdownOptions";
import { CheckCircle2, CircleDashed, Fingerprint, KeyRound, Loader2, Monitor, ShieldCheck, Sparkles } from "lucide-react";

type AccessSummaryItem = {
  module: string;
  actions: string[];
  scope: "all" | "own" | "same_org_unit" | "created_by_me" | "custom";
  summary: string;
};

type AccountProfile = {
  user_id: string;
  username: string;
  display_name: string;
  given_name: string;
  family_name: string;
  email: string;
  email_verified: boolean;
  phone_number: string | null;
  phone_verified: boolean;
  job_title: string | null;
  status: string;
  mfa_enabled: boolean;
  last_login_at: string | null;
  locale: string;
  timezone: string;
  organization_unit_name: string | null;
  role_names: string[];
  direct_policy_names: string[];
  group_names: string[];
  access_summary: AccessSummaryItem[];
};

type AuthSession = {
  auth_session_id: string;
  ip_address: string | null;
  user_agent: string | null;
  created_at: string;
  expires_at: string;
  revoked_at: string | null;
};

const scopeTone: Record<AccessSummaryItem["scope"], string> = {
  all: "bg-emerald-950 text-emerald-50",
  own: "bg-sky-950 text-sky-50",
  same_org_unit: "bg-amber-950 text-amber-50",
  created_by_me: "bg-cyan-950 text-cyan-50",
  custom: "bg-stone-950 text-stone-50",
};

function formatAction(action: string) {
  if (action === "*") return "Everything";
  return action.split(":")[1] || action;
}

function createGenericOption(label: string): SelectOption {
  return { id: label, label };
}

export function AccountSelfServiceClient() {
  const router = useRouter();
  const [profile, setProfile] = useState<AccountProfile | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [passwordMessage, setPasswordMessage] = useState("");
  const [passwordError, setPasswordError] = useState("");
  const [sessions, setSessions] = useState<AuthSession[]>([]);
  const [currentSessionId, setCurrentSessionId] = useState<string | null>(null);
  const [formData, setFormData] = useState({
    display_name: "",
    given_name: "",
    family_name: "",
    phone_number: "",
    job_title: "",
    locale: "en",
    timezone: "UTC",
  });
  const [passwordForm, setPasswordForm] = useState({
    current_password: "",
    new_password: "",
    confirm_password: "",
  });

  const loadProfile = async () => {
    setLoading(true);
    setError("");

    const res = await fetch("/api/users/me");
    const data = await res.json();

    if (!res.ok) {
      setError(data.error || "Could not load profile");
      setLoading(false);
      return;
    }

    setProfile(data);
    setFormData({
      display_name: data.display_name || "",
      given_name: data.given_name || "",
      family_name: data.family_name || "",
      phone_number: data.phone_number || "",
      job_title: data.job_title || "",
      locale: data.locale || "en",
      timezone: data.timezone || "UTC",
    });
    setLoading(false);
  };

  const loadSessions = async () => {
    const res = await fetch("/api/users/me/sessions");
    if (!res.ok) return;

    const data = await res.json();
    setSessions(data.sessions || []);
    setCurrentSessionId(data.current_session_id || null);
  };

  useEffect(() => {
    loadProfile();
    loadSessions();
  }, []);

  const saveProfile = async (event: React.FormEvent) => {
    event.preventDefault();
    setSaving(true);
    setMessage("");
    setError("");

    const res = await fetch("/api/users/me", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(formData),
    });

    if (!res.ok) {
      const data = await res.json();
      setError(data.error || "Could not save profile");
      setSaving(false);
      return;
    }

    setMessage("Profile updated.");
    await loadProfile();
    setSaving(false);
  };

  const changePassword = async (event: React.FormEvent) => {
    event.preventDefault();
    setPasswordMessage("");
    setPasswordError("");

    if (passwordForm.new_password !== passwordForm.confirm_password) {
      setPasswordError("New password and confirmation do not match.");
      return;
    }

    const res = await fetch("/api/users/me/password", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        current_password: passwordForm.current_password,
        new_password: passwordForm.new_password,
      }),
    });

    if (!res.ok) {
      const data = await res.json();
      setPasswordError(data.error || "Could not change password");
      return;
    }

    setPasswordForm({ current_password: "", new_password: "", confirm_password: "" });
    setPasswordMessage("Password changed successfully.");
  };

  const revokeSession = async (sessionId: string) => {
    const res = await fetch(`/api/users/me/sessions/${sessionId}`, {
      method: "DELETE",
    });

    if (res.ok) {
      await loadSessions();
      if (sessionId === currentSessionId) {
        router.push("/login");
        router.refresh();
      }
    }
  };

  if (loading) {
    return (
      <div className="flex h-[70vh] items-center justify-center">
        <Loader2 className="h-9 w-9 animate-spin text-stone-500" />
      </div>
    );
  }

  if (!profile) {
    return <div className="rounded-3xl bg-white p-6 text-red-700">{error || "Profile unavailable"}</div>;
  }

  return (
    <div className="mx-auto max-w-7xl space-y-6">
      <section className="relative overflow-hidden rounded-[2rem] bg-[#15130F] p-7 text-white shadow-[0_24px_80px_rgba(20,18,14,0.22)]">
        <div className="absolute right-8 top-8 h-40 w-40 rounded-full bg-amber-400/20 blur-3xl" />
        <div className="absolute bottom-0 left-1/2 h-24 w-[42rem] -translate-x-1/2 bg-[radial-gradient(circle,#F4C95D33_0,#F4C95D00_70%)]" />
        <div className="relative grid gap-6 lg:grid-cols-[1.2fr_0.8fr]">
          <div>
            <div className="flex items-center gap-3">
              <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-[#F4C95D] text-xl font-black text-[#15130F]">
                {profile.display_name.slice(0, 2).toUpperCase()}
              </div>
              <div>
                <p className="text-xs font-bold uppercase tracking-[0.28em] text-amber-200">Self Service Identity</p>
                <h1 className="mt-1 text-4xl font-black tracking-tight">{profile.display_name}</h1>
              </div>
            </div>
            <p className="mt-5 max-w-2xl text-sm leading-6 text-stone-300">
              This page shows the access your policies create. If a module says “only owned records” or “same organization unit,” the API filters the data before the table receives it.
            </p>
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            <div className="rounded-2xl border border-white/10 bg-white/10 p-4 backdrop-blur">
              <Fingerprint className="h-5 w-5 text-amber-200" />
              <div className="mt-3 text-xs uppercase tracking-[0.2em] text-stone-400">Username</div>
              <div className="mt-1 font-mono text-sm">{profile.username}</div>
            </div>
            <div className="rounded-2xl border border-white/10 bg-white/10 p-4 backdrop-blur">
              <ShieldCheck className="h-5 w-5 text-emerald-200" />
              <div className="mt-3 text-xs uppercase tracking-[0.2em] text-stone-400">Status</div>
              <div className="mt-1 capitalize">{profile.status}</div>
            </div>
          </div>
        </div>
      </section>

      <div className="grid gap-6 lg:grid-cols-[420px_1fr]">
        <PermissionGate action="users:Write" resource="arn:pbac-template:users:profile">
          <form onSubmit={saveProfile} className="rounded-[1.75rem] border border-stone-200 bg-white p-6 shadow-sm">
            <h2 className="text-xl font-black text-stone-950">Profile Details</h2>
            <p className="mt-1 text-sm text-stone-500">Update the shared IAM profile fields used by the app shell.</p>

            <div className="mt-6 space-y-4">
              <div>
                <label className="mb-1.5 block text-sm font-semibold text-stone-700">Display name</label>
                <Input value={formData.display_name} onChange={(e) => setFormData({ ...formData, display_name: e.target.value })} required />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="mb-1.5 block text-sm font-semibold text-stone-700">Given name</label>
                  <Input value={formData.given_name} onChange={(e) => setFormData({ ...formData, given_name: e.target.value })} required />
                </div>
                <div>
                  <label className="mb-1.5 block text-sm font-semibold text-stone-700">Family name</label>
                  <Input value={formData.family_name} onChange={(e) => setFormData({ ...formData, family_name: e.target.value })} required />
                </div>
              </div>
              <div>
                <label className="mb-1.5 block text-sm font-semibold text-stone-700">Email</label>
                <Input value={profile.email} disabled className="bg-stone-50" />
              </div>
              <div>
                <label className="mb-1.5 block text-sm font-semibold text-stone-700">Phone</label>
                <PhoneNumberInput value={formData.phone_number} locale={formData.locale} onChange={(value) => setFormData({ ...formData, phone_number: value })} />
              </div>
              <div>
                <label className="mb-1.5 block text-sm font-semibold text-stone-700">Job title</label>
                <CreatableSelect
                  value={formData.job_title}
                  onChange={(value) => setFormData({ ...formData, job_title: value })}
                  options={JOB_TITLE_OPTIONS}
                  placeholder="Select or add job title"
                  canCreate
                  createHint="Use custom job title"
                  onCreate={createGenericOption}
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="mb-1.5 block text-sm font-semibold text-stone-700">Locale</label>
                  <CreatableSelect
                    value={formData.locale}
                    onChange={(value) => setFormData({ ...formData, locale: value })}
                    options={LOCALE_OPTIONS}
                    placeholder="Select locale"
                    searchPlaceholder="Search locale..."
                  />
                </div>
                <div>
                  <label className="mb-1.5 block text-sm font-semibold text-stone-700">Timezone</label>
                  <CreatableSelect
                    value={formData.timezone}
                    onChange={(value) => setFormData({ ...formData, timezone: value })}
                    options={TIMEZONE_OPTIONS}
                    placeholder="Select timezone"
                    searchPlaceholder="Search timezone..."
                  />
                </div>
              </div>
            </div>

            {message && <div className="mt-4 rounded-xl border border-emerald-100 bg-emerald-50 px-3 py-2 text-sm text-emerald-800">{message}</div>}
            {error && <div className="mt-4 rounded-xl border border-red-100 bg-red-50 px-3 py-2 text-sm text-red-700">{error}</div>}

            <Button type="submit" disabled={saving} className="mt-6 w-full bg-[#15130F] text-white hover:bg-stone-800">
              {saving && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              Save profile
            </Button>
          </form>
        </PermissionGate>

        <div className="space-y-6">
          <section className="grid gap-4 md:grid-cols-3">
            <div className="rounded-[1.5rem] border border-stone-200 bg-white p-5 shadow-sm">
              <KeyRound className="h-5 w-5 text-stone-700" />
              <div className="mt-4 text-xs font-bold uppercase tracking-[0.2em] text-stone-400">Roles</div>
              <div className="mt-3 flex flex-wrap gap-2">
                {profile.role_names.map((role) => <span key={role} className="rounded-full bg-stone-950 px-3 py-1 text-xs font-semibold text-white">{role}</span>)}
              </div>
            </div>
            <div className="rounded-[1.5rem] border border-stone-200 bg-white p-5 shadow-sm">
              <Sparkles className="h-5 w-5 text-amber-700" />
              <div className="mt-4 text-xs font-bold uppercase tracking-[0.2em] text-stone-400">Groups</div>
              <div className="mt-3 flex flex-wrap gap-2">
                {profile.group_names.map((group) => <span key={group} className="rounded-full bg-amber-100 px-3 py-1 text-xs font-semibold text-amber-950">{group}</span>)}
              </div>
            </div>
            <div className="rounded-[1.5rem] border border-stone-200 bg-white p-5 shadow-sm">
              <CircleDashed className="h-5 w-5 text-sky-700" />
              <div className="mt-4 text-xs font-bold uppercase tracking-[0.2em] text-stone-400">Org Unit</div>
              <div className="mt-3 text-sm font-semibold text-stone-950">{profile.organization_unit_name || "Not assigned"}</div>
            </div>
          </section>

          <section className="grid gap-4 md:grid-cols-2">
            <PermissionGate action="users:Write" resource="arn:pbac-template:users:profile">
              <form onSubmit={changePassword} className="rounded-[1.75rem] border border-stone-200 bg-white p-6 shadow-sm">
                <h2 className="text-xl font-black text-stone-950">Security Settings</h2>
                <p className="mt-1 text-sm text-stone-500">Change your password after an admin reset or whenever you need to rotate credentials.</p>
                <div className="mt-5 space-y-3">
                  <Input type="password" placeholder="Current password" value={passwordForm.current_password} onChange={(event) => setPasswordForm({ ...passwordForm, current_password: event.target.value })} />
                  <Input type="password" placeholder="New password" value={passwordForm.new_password} onChange={(event) => setPasswordForm({ ...passwordForm, new_password: event.target.value })} />
                  <Input type="password" placeholder="Confirm new password" value={passwordForm.confirm_password} onChange={(event) => setPasswordForm({ ...passwordForm, confirm_password: event.target.value })} />
                </div>
                {passwordMessage && <div className="mt-4 rounded-xl border border-emerald-100 bg-emerald-50 px-3 py-2 text-sm text-emerald-800">{passwordMessage}</div>}
                {passwordError && <div className="mt-4 rounded-xl border border-red-100 bg-red-50 px-3 py-2 text-sm text-red-700">{passwordError}</div>}
                <Button type="submit" className="mt-5 w-full bg-stone-950 text-white hover:bg-stone-800">Change password</Button>
              </form>
            </PermissionGate>

            <div className="rounded-[1.75rem] border border-stone-200 bg-[#15130F] p-6 text-white shadow-sm">
              <h2 className="text-xl font-black">Account Health</h2>
              <div className="mt-5 grid gap-3">
                <div className="flex items-center justify-between rounded-2xl border border-white/10 bg-white/10 p-3">
                  <span className="text-sm text-stone-300">Email verification</span>
                  <span className="text-sm font-bold">{profile.email_verified ? "Verified" : "Not verified"}</span>
                </div>
                <div className="flex items-center justify-between rounded-2xl border border-white/10 bg-white/10 p-3">
                  <span className="text-sm text-stone-300">Phone verification</span>
                  <span className="text-sm font-bold">{profile.phone_verified ? "Verified" : "Not verified"}</span>
                </div>
                <div className="flex items-center justify-between rounded-2xl border border-white/10 bg-white/10 p-3">
                  <span className="text-sm text-stone-300">MFA</span>
                  <span className="text-sm font-bold">{profile.mfa_enabled ? "Enabled" : "Ask admin to enable"}</span>
                </div>
                <div className="rounded-2xl border border-white/10 bg-white/10 p-3">
                  <div className="text-sm text-stone-300">Last login</div>
                  <div className="mt-1 text-sm font-bold">{profile.last_login_at ? new Date(profile.last_login_at).toLocaleString() : "No login recorded"}</div>
                </div>
              </div>
            </div>
          </section>

          <section className="rounded-[1.75rem] border border-stone-200 bg-white p-6 shadow-sm">
            <div className="flex items-center justify-between gap-4">
              <div>
                <h2 className="text-xl font-black text-stone-950">What Can I Access?</h2>
                <p className="mt-1 text-sm text-stone-500">Plain-language view of the policy statements attached to your account.</p>
              </div>
              <CheckCircle2 className="h-7 w-7 text-emerald-700" />
            </div>

            <div className="mt-6 grid gap-3">
              {profile.access_summary.map((item, index) => (
                <div key={`${item.module}-${index}`} className="rounded-2xl border border-stone-200 bg-[#FBFAF6] p-4">
                  <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
                    <div>
                      <div className="text-sm font-black capitalize text-stone-950">{item.module.replaceAll("-", " ")}</div>
                      <div className="mt-1 text-sm text-stone-600">{item.summary}</div>
                    </div>
                    <span className={`w-fit rounded-full px-3 py-1 text-xs font-bold ${scopeTone[item.scope]}`}>
                      {item.scope.replaceAll("_", " ")}
                    </span>
                  </div>
                  <div className="mt-3 flex flex-wrap gap-2">
                    {item.actions.map((action) => (
                      <span key={action} className="rounded-full border border-stone-200 bg-white px-2.5 py-1 text-xs font-mono text-stone-600">
                        {formatAction(action)}
                      </span>
                    ))}
                  </div>
                </div>
              ))}
              {profile.access_summary.length === 0 && (
                <div className="rounded-2xl border border-dashed border-stone-300 bg-[#FBFAF6] p-8 text-center text-sm text-stone-500">
                  No access statements are attached to your account.
                </div>
              )}
            </div>
          </section>

          <section className="rounded-[1.75rem] border border-stone-200 bg-white p-6 shadow-sm">
            <div className="flex items-center justify-between gap-4">
              <div>
                <h2 className="text-xl font-black text-stone-950">Active Sessions</h2>
                <p className="mt-1 text-sm text-stone-500">Review signed-in devices and revoke sessions you no longer trust.</p>
              </div>
              <Monitor className="h-7 w-7 text-stone-700" />
            </div>

            <div className="mt-5 space-y-3">
              {sessions.map((session) => {
                const isCurrent = session.auth_session_id === currentSessionId;
                const isRevoked = Boolean(session.revoked_at);

                return (
                  <div key={session.auth_session_id} className="rounded-2xl border border-stone-200 bg-[#FBFAF6] p-4">
                    <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
                      <div>
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="font-mono text-xs text-stone-500">{session.auth_session_id.slice(0, 8)}...</span>
                          {isCurrent && <span className="rounded-full bg-emerald-100 px-2.5 py-1 text-xs font-bold text-emerald-800">Current</span>}
                          {isRevoked && <span className="rounded-full bg-red-100 px-2.5 py-1 text-xs font-bold text-red-800">Revoked</span>}
                        </div>
                        <div className="mt-2 text-sm text-stone-700">{session.user_agent || "Unknown device"}</div>
                        <div className="mt-1 text-xs text-stone-500">
                          IP {session.ip_address || "unknown"} · Created {new Date(session.created_at).toLocaleString()} · Expires {new Date(session.expires_at).toLocaleString()}
                        </div>
                      </div>
                      <PermissionGate action="users:Write" resource="arn:pbac-template:users:sessions" mode="hide">
                        <Button variant="outline" size="sm" disabled={isRevoked} onClick={() => revokeSession(session.auth_session_id)}>
                          Revoke
                        </Button>
                      </PermissionGate>
                    </div>
                  </div>
                );
              })}
              {sessions.length === 0 && (
                <div className="rounded-2xl border border-dashed border-stone-300 bg-[#FBFAF6] p-8 text-center text-sm text-stone-500">
                  No sessions found.
                </div>
              )}
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}
