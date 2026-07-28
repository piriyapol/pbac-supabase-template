import { requirePermission } from "@/lib/auth/server-auth";

export default async function SettingsLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  await requirePermission("settings:Read", "arn:pbac-template:settings:*");
  return <>{children}</>;
}
