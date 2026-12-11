import type { Metadata } from "next";
import { CourseTabs } from "@/components/admin/AdminTabs";
import { Avatar } from "@/components/ui/Avatar";
import { Badge } from "@/components/ui/Badge";
import { Card, CardHeader } from "@/components/ui/Card";
import { EmptyState } from "@/components/ui/EmptyState";
import { ConfirmSubmit, SubmitButton } from "@/components/ui/Form";
import { PageHeader } from "@/components/ui/PageHeader";
import { Table, Td, Th } from "@/components/ui/Table";
import { requireRole } from "@/lib/auth";
import { getAdminCourse } from "@/lib/data/admin";
import { createClient } from "@/lib/supabase/server";
import { formatDate, formatTime } from "@/lib/utils";
import { decideRequest } from "../../actions";

export const metadata: Metadata = { title: "Permintaan Masuk" };

const STATUS = { pending: ["orange", "Menunggu"], approved: ["green", "Disetujui"], rejected: ["red", "Ditolak"] } as const;

export default async function CourseRequests({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  await requireRole(["admin", "instructor"]);
  const course = await getAdminCourse(id);
  const supabase = await createClient();
  const { data } = await supabase
    .from("enrollment_requests")
    .select("id, status, requested_at, user:profiles!enrollment_requests_user_id_fkey(full_name, email, avatar_url, department)")
    .eq("course_id", id)
    .order("requested_at", { ascending: false });
  const rows = (data ?? []) as unknown as {
    id: string;
    status: keyof typeof STATUS;
    requested_at: string;
    user: { full_name: string; email: string; avatar_url: string | null; department: string | null } | null;
  }[];
  const waiting = rows.filter((r) => r.status === "pending").length;

  return (
    <div className="mx-auto flex w-full max-w-5xl flex-col gap-4">
      <PageHeader title={course.title} crumbs={[{ label: "Course Management", href: "/admin/courses" }, { label: course.title, href: `/admin/courses/${id}` }, { label: "Permintaan" }]} banner={false} />
      <CourseTabs id={id} active="requests" />
      {!course.requires_approval && (
        <Card className="text-[13px] text-muted">Course ini bisa diikuti langsung. Aktifkan &ldquo;Butuh persetujuan&rdquo; di tab Details untuk menerima permintaan.</Card>
      )}
      <Card className="flex flex-col gap-3">
        <CardHeader title={`Permintaan Masuk · ${waiting} menunggu`} />
        {rows.length === 0 ? (
          <EmptyState title="Belum ada permintaan" description="Permintaan peserta akan muncul di sini." />
        ) : (
          <Table>
            <thead>
              <tr>
                <Th>Peserta</Th>
                <Th>Departemen</Th>
                <Th>Diajukan</Th>
                <Th>Status</Th>
                <Th className="text-right">Aksi</Th>
              </tr>
            </thead>
            <tbody>
              {rows.map((r) => (
                <tr key={r.id}>
                  <Td>
                    <span className="flex items-center gap-2">
                      <Avatar name={r.user?.full_name ?? "?"} src={r.user?.avatar_url} className="size-8 text-xs" />
                      <span>
                        <b className="block font-semibold">{r.user?.full_name}</b>
                        <span className="text-xs text-muted">{r.user?.email}</span>
                      </span>
                    </span>
                  </Td>
                  <Td>{r.user?.department ?? "-"}</Td>
                  <Td>
                    {formatDate(r.requested_at)} {formatTime(r.requested_at)}
                  </Td>
                  <Td>
                    <Badge variant={STATUS[r.status][0]}>{STATUS[r.status][1]}</Badge>
                  </Td>
                  <Td>
                    {r.status === "pending" && (
                      <div className="flex justify-end gap-2">
                        <form action={decideRequest}>
                          <input type="hidden" name="id" value={r.id} />
                          <input type="hidden" name="course_id" value={id} />
                          <input type="hidden" name="decision" value="approved" />
                          <SubmitButton size="sm" pendingText="...">
                            Terima
                          </SubmitButton>
                        </form>
                        <form action={decideRequest}>
                          <input type="hidden" name="id" value={r.id} />
                          <input type="hidden" name="course_id" value={id} />
                          <input type="hidden" name="decision" value="rejected" />
                          <ConfirmSubmit variant="link" title="Tolak permintaan ini?" message={`${r.user?.full_name ?? "Peserta"} tidak akan didaftarkan ke course ini.`} confirmLabel="Ya, Tolak">
                            Tolak
                          </ConfirmSubmit>
                        </form>
                      </div>
                    )}
                  </Td>
                </tr>
              ))}
            </tbody>
          </Table>
        )}
      </Card>
    </div>
  );
}
