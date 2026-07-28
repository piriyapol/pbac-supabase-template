"use client";

import { useCapabilities } from "@/components/auth/useCapabilities";

export function NoAuthorization({
  action,
  resource,
  title = "No authorization for this function",
}: {
  action: string;
  resource: string;
  title?: string;
}) {
  return (
    <div className="rounded-2xl border border-dashed border-amber-300 bg-amber-50 p-4 text-sm text-amber-950">
      <div className="font-bold">{title}</div>
      <p className="mt-1 text-amber-900/80">
        This area is visible because you can access the page, but this specific function requires another permission.
      </p>
      <div className="mt-3 grid gap-2 font-mono text-xs sm:grid-cols-2">
        <div className="rounded-xl bg-white/70 p-2">
          <span className="block font-sans text-[11px] font-bold uppercase tracking-[0.16em] text-amber-700">Action</span>
          {action}
        </div>
        <div className="rounded-xl bg-white/70 p-2">
          <span className="block font-sans text-[11px] font-bold uppercase tracking-[0.16em] text-amber-700">Resource</span>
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
