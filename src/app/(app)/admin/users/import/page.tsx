import type { Metadata } from "next";
import { ServiceKeyNotice } from "@/components/layout/AdminNotice";
import { LinkButton } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { SubmitButton } from "@/components/ui/Form";
import { Flash } from "@/components/ui/Flash";
import { PageHeader } from "@/components/ui/PageHeader";
import { requireRole } from "@/lib/auth";
import { isAdminApiConfigured } from "@/lib/supabase/admin";
import { importUsers } from "../actions";

export const metadata: Metadata = { title: "Import Users" };

export default async function ImportUsersPage({ searchParams }: { searchParams: Promise<{ error?: string }> }) {
  const sp = await searchParams;
  await requireRole(["admin"]);
  return (
    <div className="mx-auto flex w-full max-w-3xl flex-col gap-4">
      <PageHeader title="Import Users" crumbs={[{ label: "User Management", href: "/admin/users" }, { label: "Import" }]} banner={false} />
      <Flash error={sp.error} />
      {!isAdminApiConfigured && <ServiceKeyNotice />}
      <Card className="flex flex-col gap-4">
        <p className="text-sm text-ink">Upload a CSV file with the following header row:</p>
        <pre className="overflow-x-auto rounded-lg bg-canvas p-3 text-xs text-ink">
          {"email,full_name,role,department,password\nbudi@lmacontractor.com,Budi Santoso,learner,Engineering,\nsari@lmacontractor.com,Sari Dewi,instructor,HSE,Rahasia123"}
        </pre>
        <ul className="list-disc pl-5 text-[13px] text-muted">
          <li>role: learner, instructor, or admin (default learner).</li>
          <li>If password is empty, the user receives an email invitation to set their own password.</li>
        </ul>
        <form action={importUsers} className="flex flex-col gap-4">
          <input type="file" name="file" accept=".csv,text/csv" required className="rounded-lg border border-dashed border-line bg-canvas p-4 text-sm file:mr-3 file:rounded-md file:border-0 file:bg-primary file:px-3 file:py-1.5 file:text-white" />
          <div className="flex justify-end gap-2">
            <LinkButton href="/admin/users" variant="outline">
              Cancel
            </LinkButton>
            <SubmitButton pendingText="Importing...">Import Users</SubmitButton>
          </div>
        </form>
      </Card>
    </div>
  );
}
