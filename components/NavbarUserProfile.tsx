"use client";

import { useState } from "react";
import { PermissionGate } from "@/components/auth/PermissionGate";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { CreatableSelect } from "@/components/ui/creatable-select";
import { Input } from "@/components/ui/input";
import { PhoneNumberInput } from "@/components/ui/phone-number-input";
import { JOB_TITLE_OPTIONS, LOCALE_OPTIONS, TIMEZONE_OPTIONS, type SelectOption } from "@/lib/iam/dropdownOptions";
import { Loader2 } from "lucide-react";

type UserData = {
  id: string;
  display_name: string;
  given_name: string;
  family_name: string;
  email: string;
  phone_number: string;
  job_title: string;
  timezone: string;
  locale: string;
  status: string;
  role: string;
};

function createGenericOption(label: string): SelectOption {
  return { id: label, label };
}

export function NavbarUserProfile({ user }: { user: UserData | null }) {
  const router = useRouter();
  const [isOpen, setIsOpen] = useState(false);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const [formData, setFormData] = useState({
    display_name: user?.display_name || "",
    given_name: user?.given_name || "",
    family_name: user?.family_name || "",
    phone_number: user?.phone_number || "",
    job_title: user?.job_title || "",
    timezone: user?.timezone || "UTC",
    locale: user?.locale || "en",
  });

  if (!user) {
    return (
      <div className="flex items-center space-x-3 border-l border-gray-200 pl-6 cursor-pointer hover:opacity-80 transition-opacity" onClick={() => router.push("/login")}>
         <div className="w-8 h-8 rounded-full bg-gray-100 flex items-center justify-center text-gray-500 font-bold text-sm">?</div>
         <div className="text-sm">
           <p className="font-semibold text-gray-700 leading-none">Not logged in</p>
         </div>
      </div>
    );
  }

  const initials = user.display_name
    .split(" ")
    .map((part) => part[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();

  const handleUpdate = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError("");

    try {
      const res = await fetch("/api/users/me", {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(formData),
      });

      if (!res.ok) {
        const data = await res.json();
        throw new Error(data.error || "Failed to update profile");
      }

      setIsModalOpen(false);
      setIsOpen(false);
      router.refresh(); // Refresh server component data
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="relative">
      {/* Profile Trigger */}
      <div 
        className="flex items-center space-x-3 border-l border-gray-200 pl-6 cursor-pointer hover:opacity-80 transition-opacity"
        onClick={() => setIsOpen(!isOpen)}
      >
        <div className="w-8 h-8 rounded-full bg-indigo-100 flex items-center justify-center text-indigo-700 font-bold text-sm">
          {initials || "U"}
        </div>
        <div className="text-sm">
          <p className="font-semibold text-gray-700 leading-none">{user.display_name}</p>
          <p className="text-xs text-gray-500 mt-1">{user.role}</p>
        </div>
      </div>

      {/* Dropdown Menu */}
      {isOpen && (
        <>
          <div className="fixed inset-0 z-40" onClick={() => setIsOpen(false)}></div>
          <div className="absolute right-0 mt-2 w-48 bg-white rounded-md shadow-lg py-1 z-50 border border-gray-100">
            <div className="border-b border-gray-100 px-4 py-3">
              <p className="text-xs font-semibold uppercase tracking-[0.16em] text-gray-400">Access</p>
              <p className="mt-1 text-sm font-semibold capitalize text-gray-800">{user.status}</p>
              <p className="mt-1 truncate text-xs text-gray-500">{user.email}</p>
            </div>
            <PermissionGate action="users:Read" resource="arn:pbac-template:users:profile" mode="hide">
              <button
                onClick={() => {
                  setIsOpen(false);
                  router.push("/account");
                }}
                className="block w-full text-left px-4 py-2 text-sm text-gray-700 hover:bg-gray-100 transition-colors"
              >
                My Account
              </button>
            </PermissionGate>
            <PermissionGate action="users:Write" resource="arn:pbac-template:users:profile" mode="hide">
              <button
                onClick={() => {
                  setIsOpen(false);
                  setIsModalOpen(true);
                }}
                className="block w-full text-left px-4 py-2 text-sm text-gray-700 hover:bg-gray-100 transition-colors"
              >
                Edit Profile
              </button>
            </PermissionGate>
          </div>
        </>
      )}

      {/* Edit Profile Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/50 backdrop-blur-sm p-4">
          <div className="bg-white rounded-2xl shadow-xl w-full max-w-md overflow-hidden animate-in fade-in zoom-in duration-200">
            <div className="px-6 py-4 border-b border-gray-100">
              <h3 className="text-lg font-bold text-gray-900">Edit Profile</h3>
            </div>
            
            <form onSubmit={handleUpdate} className="p-6 space-y-4">
              {error && (
                <div className="bg-red-50 text-red-600 px-3 py-2 rounded-lg text-sm border border-red-100">
                  {error}
                </div>
              )}
              
              <div className="space-y-1.5">
                <label className="text-sm font-medium text-gray-700">Display Name</label>
                <Input 
                  value={formData.display_name} 
                  onChange={(e) => setFormData({...formData, display_name: e.target.value})}
                  required
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <label className="text-sm font-medium text-gray-700">Given Name</label>
                  <Input 
                    value={formData.given_name} 
                    onChange={(e) => setFormData({...formData, given_name: e.target.value})}
                    required
                  />
                </div>
                <div className="space-y-1.5">
                  <label className="text-sm font-medium text-gray-700">Family Name</label>
                  <Input 
                    value={formData.family_name} 
                    onChange={(e) => setFormData({...formData, family_name: e.target.value})}
                    required
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="text-sm font-medium text-gray-700">Email Address (Read-only)</label>
                <Input value={user.email} disabled className="bg-gray-50" />
              </div>

              <div className="space-y-1.5">
                <label className="text-sm font-medium text-gray-700">Phone</label>
                <PhoneNumberInput value={formData.phone_number} locale={formData.locale} onChange={(value) => setFormData({...formData, phone_number: value})} />
              </div>

              <div className="space-y-1.5">
                <label className="text-sm font-medium text-gray-700">Job Title</label>
                <CreatableSelect
                  value={formData.job_title}
                  onChange={(value) => setFormData({...formData, job_title: value})}
                  options={JOB_TITLE_OPTIONS}
                  placeholder="Select or add job title"
                  canCreate
                  createHint="Use custom job title"
                  onCreate={createGenericOption}
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <label className="text-sm font-medium text-gray-700">Locale</label>
                  <CreatableSelect
                    value={formData.locale}
                    onChange={(value) => setFormData({...formData, locale: value})}
                    options={LOCALE_OPTIONS}
                    placeholder="Select locale"
                    searchPlaceholder="Search locale..."
                  />
                </div>
                <div className="space-y-1.5">
                  <label className="text-sm font-medium text-gray-700">Timezone</label>
                  <CreatableSelect
                    value={formData.timezone}
                    onChange={(value) => setFormData({...formData, timezone: value})}
                    options={TIMEZONE_OPTIONS}
                    placeholder="Select timezone"
                    searchPlaceholder="Search timezone..."
                  />
                </div>
              </div>

              <div className="pt-4 flex justify-end space-x-3">
                <Button 
                  type="button" 
                  variant="outline" 
                  onClick={() => {
                    setIsModalOpen(false);
                    setFormData({
                      display_name: user.display_name,
                      given_name: user.given_name,
                      family_name: user.family_name,
                      phone_number: user.phone_number || "",
                      job_title: user.job_title || "",
                      timezone: user.timezone,
                      locale: user.locale,
                    });
                    setError("");
                  }}
                >
                  Cancel
                </Button>
                <Button type="submit" disabled={loading} className="bg-indigo-600 hover:bg-indigo-700 text-white">
                  {loading ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : null}
                  Save Changes
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
