import { AccountSelfServiceClient } from "@/components/AccountSelfServiceClient";
import { requirePermission } from "@/lib/auth/server-auth";

export default async function AccountPage() {
  await requirePermission("users:Read", "arn:pbac-template:users:profile");

  return (
    <div className="min-h-full bg-[#F4F1E8] p-6">
      <AccountSelfServiceClient />
    </div>
  );
}
