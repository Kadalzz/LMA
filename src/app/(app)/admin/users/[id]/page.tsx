import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Avatar } from "@/components/ui/Avatar";
import { LinkButton } from "@/components/ui/Button";
import { Card, CardHeader } from "@/components/ui/Card";
import { CheckboxField, ConfirmSubmit, Field, SelectField, SubmitButton } from "@/components/ui/Form";
import { Flash } from "@/components/ui/Flash";
import { PageHeader, PageLayout } from "@/components/ui/PageHeader";
import { ProgressBar } from "@/components/ui/ProgressBar";
import { requireRole } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { ROLE_LABEL, type Role } from "@/lib/types";
import { formatDate } from "@/lib/utils";
import { deleteUser, sendPasswordReset, updateUser } from "../actions";

export const metadata: Metadata = { title: "Edit User" };

export default async function EditUser({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ ok?: string; error?: string }> }) {
  const { id } = await params;
  const sp = await searchParams;
  const { user } = await requireRole(["admin"]);
  const supabase = await createClient();
  const [{ data: u }, { data: enrollments }, { count: certs }] = await Promise.all([
    supabase.from("profiles").select("id, full_name, email, avatar_url, role, department, is_active, created_at").eq("id", id).maybeSingle(),
    supabase.from("enrollments").select("id, status, progress_percent, course:courses(title)").eq("user_id", id),
    supabase.from("certificates").select("id", { count: "exact", head: true }).eq("user_id", id),
  ]);
  if (!u) notFound();
  const self = u.id === user.id;

  return (
    <PageLayout
      header={<PageHeader title={u.full_name} crumbs={[{ label: "User Management", href: "/admin/users" }, { label: u.full_name }]} banner={false} />}
      aside={
        <>
          <Card className="flex flex-col items-center gap-2 text-center">
            <Avatar name={u.full_name} src={u.avatar_url} className="size-20 text-2xl" />
            <p className="text-[15px] font-bold text-ink">{u.full_name}</p>
            <p className="text-xs text-muted">{u.email}</p>
            <p className="text-xs text-muted">Joined {formatDate(u.created_at)}</p>
            <p className="text-xs text-muted">
              {(enrollments ?? []).length} courses · {certs ?? 0} certificates
            </p>
          </Card>
          <Card className="flex flex-col gap-3">
            <CardHeader title="Account Actions" size="md" />
            <form action={sendPasswordReset}>
              <input type="hidden" name="id" value={u.id} />
              <input type="hidden" name="email" value={u.email} />
              <SubmitButton variant="outline" className="w-full" pendingText="Sending...">
                Send password reset link
              </SubmitButton>
            </form>
            {!self && (
              <form action={deleteUser}>
                <input type="hidden" name="id" value={u.id} />
                <ConfirmSubmit variant="danger" className="w-full" message={`Permanently delete ${u.email}? All of their data will be removed.`}>
                  Delete user
                </ConfirmSubmit>
              </form>
            )}
          </Card>
        </>
      }
    >
      <Flash ok={sp.ok} error={sp.error} />
      <Card>
        <form action={updateUser} className="grid gap-4 md:grid-cols-2">
          <input type="hidden" name="id" value={u.id} />
          <Field label="Full name" name="full_name" required defaultValue={u.full_name} />
          <Field label="Email" name="email_ro" defaultValue={u.email} disabled />
          <SelectField
            label="Role"
            name="role"
            defaultValue={u.role}
            disabled={self}
            options={(Object.keys(ROLE_LABEL) as Role[]).map((r) => ({ value: r, label: ROLE_LABEL[r] }))}
          />
          {self && <input type="hidden" name="role" value={u.role} />}
          <Field label="Department" name="department" defaultValue={u.department ?? ""} />
          <div className="md:col-span-2">
            {self ? (
              <input type="hidden" name="is_active" value="on" />
            ) : (
              <CheckboxField label="Active" description="Inactive users cannot sign in." name="is_active" defaultChecked={u.is_active} />
            )}
          </div>
          <div className="flex justify-end gap-2 md:col-span-2">
            <LinkButton href="/admin/users" variant="outline">
              Cancel
            </LinkButton>
            <SubmitButton>Save Changes</SubmitButton>
          </div>
        </form>
      </Card>
      <Card className="flex flex-col gap-3">
        <CardHeader title="Enrolled Courses" />
        {(enrollments ?? []).length === 0 && <p className="text-[13px] text-muted">Not enrolled in any course.</p>}
        {(enrollments ?? []).map((e) => (
          <div key={e.id} className="flex items-center gap-3">
            <p className="w-1/2 truncate text-[13px] font-medium text-ink">{(e.course as unknown as { title: string } | null)?.title}</p>
            <ProgressBar value={Number(e.progress_percent)} className="flex-1" />
            <span className="w-10 text-right text-xs">{Math.round(Number(e.progress_percent))}%</span>
          </div>
        ))}
      </Card>
    </PageLayout>
  );
}
