import { ExampleRecordsClient } from "@/components/ExampleRecordsClient";
import { requirePermission } from "@/lib/auth/server-auth";

export default async function ExamplesPage() {
  await requirePermission("example-records:Read", "arn:pbac-template:example-records:*");

  return (
    <div className="min-h-full bg-slate-50 p-6">
      <ExampleRecordsClient />
    </div>
  );
}
