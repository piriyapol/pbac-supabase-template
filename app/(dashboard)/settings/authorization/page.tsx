"use client";

import { useState } from "react";
import { PoliciesTab } from "@/components/auth-admin/PoliciesTab";
import { RolesTab } from "@/components/auth-admin/RolesTab";
import { UsersAuthTab } from "@/components/auth-admin/UsersAuthTab";

type Tab = "policies" | "roles" | "users";

export default function AuthorizationSettingsPage() {
  const [activeTab, setActiveTab] = useState<Tab>("policies");

  return (
    <div className="min-h-full bg-[#F4F1E8] p-6">
      <div className="mx-auto max-w-7xl space-y-6">
        <section className="relative overflow-hidden rounded-[2rem] bg-[#181611] p-7 text-white shadow-[0_24px_80px_rgba(24,22,17,0.22)]">
          <div className="absolute right-0 top-0 h-56 w-56 rounded-full bg-teal-300/15 blur-3xl" />
          <div className="absolute bottom-0 left-20 h-24 w-72 rounded-full bg-amber-300/20 blur-3xl" />
          <div className="relative flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
            <div>
              <p className="text-xs font-bold uppercase tracking-[0.28em] text-amber-200">PBAC Control Room</p>
              <h1 className="mt-3 text-4xl font-black tracking-tight">Authorization & Access</h1>
              <p className="mt-3 max-w-2xl text-sm leading-6 text-stone-300">
                Build reusable roles, attach policies, and use condition templates so non-admin users only see related records.
              </p>
            </div>
            <div className="grid gap-2 text-sm sm:grid-cols-3">
              <div className="rounded-2xl border border-white/10 bg-white/10 p-4 backdrop-blur">
                <div className="text-xs uppercase tracking-[0.18em] text-stone-400">Step 1</div>
                <div className="mt-1 font-bold">Policies</div>
              </div>
              <div className="rounded-2xl border border-white/10 bg-white/10 p-4 backdrop-blur">
                <div className="text-xs uppercase tracking-[0.18em] text-stone-400">Step 2</div>
                <div className="mt-1 font-bold">Roles</div>
              </div>
              <div className="rounded-2xl border border-white/10 bg-white/10 p-4 backdrop-blur">
                <div className="text-xs uppercase tracking-[0.18em] text-stone-400">Step 3</div>
                <div className="mt-1 font-bold">Users</div>
              </div>
            </div>
          </div>
        </section>

        <div className="rounded-[1.75rem] border border-stone-200 bg-white/85 p-2 shadow-sm backdrop-blur">
          {/* Tabs Header */}
          <div className="grid gap-2 md:grid-cols-3">
            <button
              onClick={() => setActiveTab("policies")}
              className={`rounded-2xl px-5 py-4 text-left transition-all ${
                activeTab === "policies"
                  ? "bg-stone-950 text-white shadow-lg shadow-stone-950/15"
                  : "bg-[#FBFAF6] text-stone-600 hover:bg-stone-100"
              }`}
            >
              <div className="text-xs font-bold uppercase tracking-[0.18em] opacity-70">Rules</div>
              <div className="mt-1 text-lg font-black">Policies</div>
              <div className="mt-1 text-xs opacity-75">Actions, resources, and conditions</div>
            </button>
            <button
              onClick={() => setActiveTab("roles")}
              className={`rounded-2xl px-5 py-4 text-left transition-all ${
                activeTab === "roles"
                  ? "bg-stone-950 text-white shadow-lg shadow-stone-950/15"
                  : "bg-[#FBFAF6] text-stone-600 hover:bg-stone-100"
              }`}
            >
              <div className="text-xs font-bold uppercase tracking-[0.18em] opacity-70">Bundles</div>
              <div className="mt-1 text-lg font-black">Roles</div>
              <div className="mt-1 text-xs opacity-75">Reusable permission sets</div>
            </button>
            <button
              onClick={() => setActiveTab("users")}
              className={`rounded-2xl px-5 py-4 text-left transition-all ${
                activeTab === "users"
                  ? "bg-stone-950 text-white shadow-lg shadow-stone-950/15"
                  : "bg-[#FBFAF6] text-stone-600 hover:bg-stone-100"
              }`}
            >
              <div className="text-xs font-bold uppercase tracking-[0.18em] opacity-70">Principals</div>
              <div className="mt-1 text-lg font-black">User Access</div>
              <div className="mt-1 text-xs opacity-75">Assignments and data visibility</div>
            </button>
          </div>
        </div>

        <div className="rounded-[1.75rem] border border-stone-200 bg-white p-6 shadow-sm">
          {activeTab === "policies" && <PoliciesTab />}
          {activeTab === "roles" && <RolesTab />}
          {activeTab === "users" && <UsersAuthTab />}
        </div>
      </div>
    </div>
  );
}
