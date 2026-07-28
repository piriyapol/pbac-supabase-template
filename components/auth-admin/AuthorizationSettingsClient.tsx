"use client";

import { useState } from "react";
import { PermissionGate } from "@/components/auth/PermissionGate";
import { useCapabilities } from "@/components/auth/useCapabilities";
import { IdentityDirectoryTab } from "@/components/auth-admin/IdentityDirectoryTab";
import { PoliciesTab } from "@/components/auth-admin/PoliciesTab";
import { RolesTab } from "@/components/auth-admin/RolesTab";

type Tab = "identities" | "roles" | "policies";

const tabs = [
  {
    id: "identities",
    eyebrow: "Directory",
    label: "Identities",
    description: "Users, support, and entitlements",
    action: "users:Read",
    resource: "arn:pbac-template:users:list",
  },
  {
    id: "roles",
    eyebrow: "Access Model",
    label: "Role Catalog",
    description: "Reusable access bundles",
    action: "auth:Read",
    resource: "arn:pbac-template:auth:roles",
  },
  {
    id: "policies",
    eyebrow: "Policy Library",
    label: "Rules & Conditions",
    description: "Actions, resources, and row scopes",
    action: "auth:Read",
    resource: "arn:pbac-template:auth:policies",
  },
] satisfies {
  id: Tab;
  eyebrow: string;
  label: string;
  description: string;
  action: string;
  resource: string;
}[];

export function AuthorizationSettingsClient() {
  const [activeTab, setActiveTab] = useState<Tab>("identities");
  const { loading, can } = useCapabilities();
  const visibleTabs = loading ? [] : tabs.filter((tab) => can(tab.action, tab.resource));
  const selectedTab = visibleTabs.find((tab) => tab.id === activeTab) || visibleTabs[0];

  return (
    <div className="min-h-full bg-[#F4F1E8] p-6">
      <div className="mx-auto max-w-7xl space-y-6">
        <section className="relative overflow-hidden rounded-[2rem] bg-[#181611] p-7 text-white shadow-[0_24px_80px_rgba(24,22,17,0.22)]">
          <div className="absolute right-0 top-0 h-56 w-56 rounded-full bg-teal-300/15 blur-3xl" />
          <div className="absolute bottom-0 left-20 h-24 w-72 rounded-full bg-amber-300/20 blur-3xl" />
          <div className="relative flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
            <div>
              <p className="text-xs font-bold uppercase tracking-[0.28em] text-amber-200">Enterprise IAM Console</p>
              <h1 className="mt-3 text-4xl font-black tracking-tight">Identity & Access Administration</h1>
              <p className="mt-3 max-w-2xl text-sm leading-6 text-stone-300">
                Manage identities first, then govern access through role memberships, policy rules, and scoped data conditions.
              </p>
            </div>
          </div>
        </section>

        <div className="rounded-[1.75rem] border border-stone-200 bg-white/85 p-2 shadow-sm backdrop-blur">
          <div className="grid gap-2 md:grid-cols-3">
            {visibleTabs.map((tab) => (
              <button key={tab.id} onClick={() => setActiveTab(tab.id)} className={`rounded-2xl px-5 py-4 text-left transition-all ${selectedTab?.id === tab.id ? "bg-stone-950 text-white shadow-lg shadow-stone-950/15" : "bg-[#FBFAF6] text-stone-600 hover:bg-stone-100"}`}>
                <div className="text-xs font-bold uppercase tracking-[0.18em] opacity-70">{tab.eyebrow}</div>
                <div className="mt-1 text-lg font-black">{tab.label}</div>
                <div className="mt-1 text-xs opacity-75">{tab.description}</div>
              </button>
            ))}
          </div>
        </div>

        <div className="rounded-[1.75rem] border border-stone-200 bg-white p-6 shadow-sm">
          {selectedTab?.id === "identities" && (
            <PermissionGate action="users:Read" resource="arn:pbac-template:users:list">
              <IdentityDirectoryTab />
            </PermissionGate>
          )}
          {selectedTab?.id === "roles" && (
            <PermissionGate action="auth:Read" resource="arn:pbac-template:auth:roles">
              <RolesTab />
            </PermissionGate>
          )}
          {selectedTab?.id === "policies" && (
            <PermissionGate action="auth:Read" resource="arn:pbac-template:auth:policies">
              <PoliciesTab />
            </PermissionGate>
          )}
        </div>
      </div>
    </div>
  );
}
