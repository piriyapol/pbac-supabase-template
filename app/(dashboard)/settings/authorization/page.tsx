import { AuthorizationSettingsClient } from "@/components/auth-admin/AuthorizationSettingsClient";
import { requireAnyPermission } from "@/lib/auth/server-auth";

export default async function AuthorizationSettingsPage() {
  await requireAnyPermission([
    { action: "users:Read", resource: "arn:pbac-template:users:list" },
    { action: "auth:Read", resource: "arn:pbac-template:auth:roles" },
    { action: "auth:Read", resource: "arn:pbac-template:auth:policies" },
  ]);

  return <AuthorizationSettingsClient />;
}
