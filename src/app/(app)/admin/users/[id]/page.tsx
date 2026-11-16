import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Avatar } from "@/components/ui/Avatar";
import { LinkButton } from "@/components/ui/Button";
import { Card, CardHeader } from "@/components/ui/Card";
import { Badge } from "@/components/ui/Badge";
import { ConfirmSubmit, SubmitButton } from "@/components/ui/Form";
import { PageHeader, PageLayout } from "@/components/ui/PageHeader";
import { ProgressBar } from "@/components/ui/ProgressBar";
import { requireRole } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { ROLE_LABEL, type Role } from "@/lib/types";
import { formatDate } from "@/lib/utils";
import { deleteUser, sendPasswordReset } from "../actions";

export const metadata: Metadata = { title: "Detail User" };

export default async function EditUser({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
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
            <CardHeader title="Aksi Akun" size="md" />
            <form action={sendPasswordReset}>
              <input type="hidden" name="id" value={u.id} />
              <input type="hidden" name="email" value={u.email} />
              <SubmitButton variant="outline" className="w-full" pendingText="Mengirim...">
                Kirim link reset password
              </SubmitButton>
            </form>
            {!self && (
              <form action={deleteUser}>
                <input type="hidden" name="id" value={u.id} />
                <input type="hidden" name="name" value={u.full_name} />
                <ConfirmSubmit
                  variant="danger"
                  className="w-full"
                  title="Hapus pengguna ini?"
                  message={`Akun ${u.full_name} beserta progres belajar, nilai, dan sertifikatnya akan dihapus permanen.`}
                  confirmLabel="Ya, Hapus User"
                >
                  Hapus user
                </ConfirmSubmit>
              </form>
            )}
          </Card>
        </>
      }
    >
      <Card className="flex flex-col gap-4">
        <div className="flex items-center justify-between">
          <CardHeader title="Data Pengguna" />
          <LinkButton href={`/admin/users?edit=${u.id}`} variant="outline" size="sm">
            Ubah
          </LinkButton>
        </div>
        <dl className="grid gap-3 text-[13px] sm:grid-cols-2">
          <Info label="Nama Lengkap" value={u.full_name} />
          <Info label="Email" value={u.email} />
          <Info label="Role" value={ROLE_LABEL[u.role as Role]} />
          <Info label="Departemen" value={u.department ?? "-"} />
          <div className="flex flex-col gap-1">
            <dt className="text-xs text-muted">Status</dt>
            <dd>
              <Badge variant={u.is_active ? "green" : "gray"}>{u.is_active ? "Aktif" : "Nonaktif"}</Badge>
            </dd>
          </div>
          <Info label="Bergabung" value={formatDate(u.created_at)} />
        </dl>
      </Card>
      <Card className="flex flex-col gap-3">
        <CardHeader title="Course yang Diikuti" />
        {(enrollments ?? []).length === 0 && <p className="text-[13px] text-muted">Belum mengikuti course apa pun.</p>}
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

function Info({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex flex-col gap-1">
      <dt className="text-xs text-muted">{label}</dt>
      <dd className="font-medium text-ink">{value}</dd>
    </div>
  );
}
