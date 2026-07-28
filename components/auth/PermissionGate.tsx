"use client";

import { useCapabilities } from "@/components/auth/useCapabilities";

export function NoAuthorization({
  action,
  resource,
  title = "No authorization",
}: {
  action: string;
  resource: string;
  title?: string;
}) {
  return (
    <div role="alert" className="rounded-2xl border border-red-200 bg-red-50 p-4 text-sm text-red-950 shadow-sm">
      <div className="font-bold">{title}</div>
      <p className="mt-1 text-red-900/80">
        You can view this page, but this function needs additional permission. For more info, contact your administrator.
      </p>
      <div className="mt-3 grid gap-2 font-mono text-xs sm:grid-cols-2">
        <div className="rounded-xl border border-red-100 bg-white/80 p-2">
          <span className="block font-sans text-[11px] font-bold uppercase tracking-[0.16em] text-red-700">Required action</span>
          {action}
        </div>
        <div className="rounded-xl border border-red-100 bg-white/80 p-2">
          <span className="block font-sans text-[11px] font-bold uppercase tracking-[0.16em] text-red-700">Required resource</span>
          {resource}
        </div>
      </div>
    </div>
  );
}

export function PermissionGate({
  action,
  resource,
  mode = "section",
  children,
}: {
  action: string;
  resource: string;
  mode?: "hide" | "section";
  children: React.ReactNode;
}) {
  const { loading, can } = useCapabilities();

  if (loading) return null;
  if (can(action, resource)) return <>{children}</>;
  if (mode === "hide") return null;

  return <NoAuthorization action={action} resource={resource} />;
}
