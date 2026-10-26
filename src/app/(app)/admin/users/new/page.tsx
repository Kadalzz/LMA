import type { Metadata } from "next";
import { ServiceKeyNotice } from "@/components/layout/AdminNotice";
import { LinkButton } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { Field, SelectField, SubmitButton } from "@/components/ui/Form";
import { Flash } from "@/components/ui/Flash";
import { PageHeader } from "@/components/ui/PageHeader";
import { requireRole } from "@/lib/auth";
import { getSettings } from "@/lib/settings";
import { isAdminApiConfigured } from "@/lib/supabase/admin";
import { ROLE_LABEL, type Role } from "@/lib/types";
import { createUser } from "../actions";
import { PasswordModeFields } from "./PasswordModeFields";

export const metadata: Metadata = { title: "Add User" };

export default async function NewUserPage({ searchParams }: { searchParams: Promise<{ error?: string }> }) {
  const sp = await searchParams;
  await requireRole(["admin"]);
  const settings = await getSettings();
  return (
    <div className="mx-auto flex w-full max-w-3xl flex-col gap-4">
      <PageHeader title="Add User" crumbs={[{ label: "User Management", href: "/admin/users" }, { label: "Add User" }]} banner={false} />
      <Flash error={sp.error} />
      {!isAdminApiConfigured && <ServiceKeyNotice />}
      <Card>
        <form action={createUser} className="grid gap-4 md:grid-cols-2">
          <Field label="Full name" name="full_name" required />
          <Field label="Email" name="email" type="email" required />
          <SelectField
            label="Role"
            name="role"
            defaultValue={settings.defaults.user_role}
            options={(Object.keys(ROLE_LABEL) as Role[]).map((r) => ({ value: r, label: ROLE_LABEL[r] }))}
          />
          <Field label="Department" name="department" placeholder="e.g. Engineering" />
          <PasswordModeFields />
          <div className="flex justify-end gap-2 md:col-span-2">
            <LinkButton href="/admin/users" variant="outline">
              Cancel
            </LinkButton>
            <SubmitButton pendingText="Creating...">Create User</SubmitButton>
          </div>
        </form>
      </Card>
    </div>
  );
}
