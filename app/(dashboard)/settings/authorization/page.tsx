"use client";

import { useState } from "react";
import { PoliciesTab } from "@/components/auth-admin/PoliciesTab";
import { RolesTab } from "@/components/auth-admin/RolesTab";
import { UsersAuthTab } from "@/components/auth-admin/UsersAuthTab";

type Tab = "policies" | "roles" | "users";

export default function AuthorizationSettingsPage() {
  const [activeTab, setActiveTab] = useState<Tab>("policies");

  return (
    <div className="p-6 max-w-7xl mx-auto space-y-6">
      <div className="flex flex-col space-y-1">
        <h1 className="text-2xl font-bold tracking-tight">Authorization & PBAC</h1>
        <p className="text-gray-500">
          Manage the reusable policy, role, and user assignment layer for this template.
        </p>
      </div>

      <div className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden">
        {/* Tabs Header */}
        <div className="flex border-b border-gray-200 bg-gray-50/50">
          <button
            onClick={() => setActiveTab("policies")}
            className={`px-6 py-4 text-sm font-medium transition-colors border-b-2 ${
              activeTab === "policies"
                ? "border-indigo-600 text-indigo-700 bg-white"
                : "border-transparent text-gray-500 hover:text-gray-700 hover:bg-gray-50"
            }`}
          >
            Policies (Rules)
          </button>
          <button
            onClick={() => setActiveTab("roles")}
            className={`px-6 py-4 text-sm font-medium transition-colors border-b-2 ${
              activeTab === "roles"
                ? "border-indigo-600 text-indigo-700 bg-white"
                : "border-transparent text-gray-500 hover:text-gray-700 hover:bg-gray-50"
            }`}
          >
            Roles
          </button>
          <button
            onClick={() => setActiveTab("users")}
            className={`px-6 py-4 text-sm font-medium transition-colors border-b-2 ${
              activeTab === "users"
                ? "border-indigo-600 text-indigo-700 bg-white"
                : "border-transparent text-gray-500 hover:text-gray-700 hover:bg-gray-50"
            }`}
          >
            User Access
          </button>
        </div>

        {/* Tab Content */}
        <div className="p-6">
          {activeTab === "policies" && <PoliciesTab />}
          {activeTab === "roles" && <RolesTab />}
          {activeTab === "users" && <UsersAuthTab />}
        </div>
      </div>
    </div>
  );
}
