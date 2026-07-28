import { AuthorizationSettingsClient } from "@/components/auth-admin/AuthorizationSettingsClient";
import { requirePermission } from "@/lib/auth/server-auth";

export default async function AuthorizationSettingsPage() {
  await requirePermission("auth:Read", "arn:pbac-template:auth:*");

  return <AuthorizationSettingsClient />;
}
