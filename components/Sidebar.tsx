"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { LogOut } from "lucide-react";
import { useCapabilities } from "@/components/auth/useCapabilities";

const navItems = [
  { href: "/", icon: "◫", label: "Template Overview", permissions: [{ action: "dashboard:Read", resource: "arn:pbac-template:dashboard" }] },
  { href: "/account", icon: "◎", label: "My Account", permissions: [{ action: "users:Read", resource: "arn:pbac-template:users:profile" }] },
  { href: "/examples", icon: "◇", label: "Conditional Data Demo", permissions: [{ action: "example-records:Read", resource: "arn:pbac-template:example-records:*" }] },
  {
    href: "/settings/authorization",
    icon: "⛨",
    label: "Identity & Access",
    permissions: [
      { action: "users:Read", resource: "arn:pbac-template:users:list" },
      { action: "auth:Read", resource: "arn:pbac-template:auth:roles" },
      { action: "auth:Read", resource: "arn:pbac-template:auth:policies" },
    ],
  },
  { href: "/settings/audit-logs", icon: "📋", label: "Audit Logs", isSubItem: true, permissions: [{ action: "audit:Read", resource: "arn:pbac-template:audit:logs" }] },
];

export function Sidebar() {
  const [isCollapsed, setIsCollapsed] = useState(false);
  const pathname = usePathname();
  const router = useRouter();
  const { loading, canAny } = useCapabilities();

  const handleLogout = () => {
    document.cookie = "pbac_template_token=; path=/; max-age=0";
    document.cookie = "pbac_template_actor_id=; path=/; max-age=0";
    document.cookie = "pbac_template_actor_email=; path=/; max-age=0";
    router.push("/login");
  };

  return (
    <aside
      className={`bg-white border-r border-gray-200 flex flex-col shrink-0 transition-all duration-300 relative ${
        isCollapsed ? "w-20" : "w-64"
      }`}
    >
      {/* Collapse Toggle Button */}
      <button
        onClick={() => setIsCollapsed(!isCollapsed)}
        className="absolute -right-3 top-6 bg-white border border-gray-200 rounded-full w-6 h-6 flex items-center justify-center text-gray-500 hover:text-indigo-600 hover:border-indigo-600 shadow-sm z-50 transition-colors"
        title={isCollapsed ? "Expand Sidebar" : "Collapse Sidebar"}
      >
        {isCollapsed ? "›" : "‹"}
      </button>

      {/* Logo Area */}
      <div className={`flex items-center justify-center h-20 ${isCollapsed ? "px-2" : "px-6"} mb-4`}>
        <Link href="/" className="block">
          {isCollapsed ? (
             <div className="w-10 h-10 bg-teal-50 rounded-xl flex items-center justify-center font-bold text-teal-700 text-xl overflow-hidden shadow-inner">
               T
             </div>
          ) : (
            <div className="w-full rounded-2xl border border-teal-100 bg-gradient-to-r from-teal-50 to-amber-50 px-4 py-3 text-center shadow-inner">
              <div className="text-xs font-semibold uppercase tracking-[0.3em] text-teal-700">PBAC</div>
              <div className="text-lg font-bold text-slate-900">Template</div>
            </div>
          )}
        </Link>
      </div>

      {/* Navigation */}
      <nav className="flex-1 flex flex-col space-y-1.5 px-3 overflow-y-auto">
        {navItems.filter((item) => !loading && canAny(item.permissions)).map((item) => {
          const isActive = pathname === item.href || (item.href !== "/" && pathname.startsWith(item.href));
          
          return (
            <Link
              key={item.href}
              href={item.href}
              title={isCollapsed ? item.label : undefined}
              className={`
                flex items-center rounded-lg transition-colors group cursor-pointer
                ${isCollapsed ? "justify-center py-3" : "px-3 py-2.5"}
                ${isActive 
                  ? "bg-indigo-50 text-indigo-700 font-semibold" 
                  : "text-gray-600 hover:bg-gray-50 hover:text-indigo-600 font-medium"
                }
                ${!isCollapsed && item.isSubItem ? "ml-4 text-sm" : "text-sm"}
              `}
            >
              <span className={`text-lg ${isCollapsed ? "" : "mr-3 w-5 text-center"}`}>
                {item.icon}
              </span>
              {!isCollapsed && (
                <span className="truncate">{item.label}</span>
              )}
              
              {/* Tooltip for collapsed state (custom CSS tooltip approach) */}
              {isCollapsed && (
                <div className="absolute left-16 opacity-0 group-hover:opacity-100 pointer-events-none transition-opacity bg-gray-800 text-white text-xs py-1.5 px-3 rounded shadow-lg whitespace-nowrap z-50">
                  {item.label}
                  {/* Tooltip Arrow */}
                  <div className="absolute top-1/2 -left-1 -translate-y-1/2 w-2 h-2 bg-gray-800 rotate-45"></div>
                </div>
              )}
            </Link>
          );
        })}
      </nav>

      {/* Logout Area */}
      <div className="p-3 border-t border-gray-100 mt-auto">
        <button
          onClick={handleLogout}
          title={isCollapsed ? "Log out" : undefined}
          className={`
            flex items-center w-full rounded-lg transition-colors group cursor-pointer text-red-600 hover:bg-red-50 hover:text-red-700 font-medium relative
            ${isCollapsed ? "justify-center py-3" : "px-3 py-2.5 text-sm"}
          `}
        >
          <span className={`text-lg ${isCollapsed ? "" : "mr-3 w-5 text-center"}`}>
            <LogOut size={20} />
          </span>
          {!isCollapsed && (
            <span className="truncate">Log out</span>
          )}
          
          {isCollapsed && (
            <div className="absolute left-16 opacity-0 group-hover:opacity-100 pointer-events-none transition-opacity bg-gray-800 text-white text-xs py-1.5 px-3 rounded shadow-lg whitespace-nowrap z-50">
              Log out
              <div className="absolute top-1/2 -left-1 -translate-y-1/2 w-2 h-2 bg-gray-800 rotate-45"></div>
            </div>
          )}
        </button>
      </div>
    </aside>
  );
}
