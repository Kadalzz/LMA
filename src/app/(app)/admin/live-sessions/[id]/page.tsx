import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ContentTabs } from "@/components/admin/AdminTabs";
import { SessionForm, type SessionValues } from "@/components/admin/SessionForm";
import { Avatar } from "@/components/ui/Avatar";
import { Card, CardHeader } from "@/components/ui/Card";
import { Flash } from "@/components/ui/Flash";
import { ConfirmSubmit, SubmitButton } from "@/components/ui/Form";
import { PageHeader } from "@/components/ui/PageHeader";
import { Table, Td, Th } from "@/components/ui/Table";
import { requireRole } from "@/lib/auth";
import { getStaff } from "@/lib/data/admin";
import { getCatalog, getCategories } from "@/lib/data/courses";
import { createClient } from "@/lib/supabase/server";
import { formatDate, formatTime } from "@/lib/utils";
import { deleteSession, saveSession, setAttendance } from "../../content-actions";

export const metadata: Metadata = { title: "Manage Session" };

export default async function AdminSession({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ ok?: string; error?: string }> }) {
  const { id } = await params;
  const sp = await searchParams;
  await requireRole(["admin", "instructor"]);
  const supabase = await createClient();
  const [{ data: s }, { data: regs }, courses, categories, staff] = await Promise.all([
    supabase
      .from("live_sessions")
      .select("id, title, description, course_id, category_id, instructor_id, level, starts_at, ends_at, meeting_url, recording_url, capacity")
      .eq("id", id)
      .maybeSingle(),
    supabase
      .from("live_session_registrations")
      .select("user_id, registered_at, attended, user:profiles!live_session_registrations_user_id_fkey(full_name, email, avatar_url)")
      .eq("session_id", id)
      .order("registered_at"),
    getCatalog(true),
    getCategories(),
    getStaff(),
  ]);
  if (!s) notFound();
  const list = (regs ?? []) as unknown as { user_id: string; registered_at: string; attended: boolean; user: { full_name: string; email: string; avatar_url: string | null } | null }[];

  return (
    <div className="flex flex-col gap-4">
      <PageHeader title={s.title} crumbs={[{ label: "Live Sessions", href: "/admin/live-sessions" }, { label: s.title }]} banner={false} />
      <ContentTabs active="sessions" />
      <Flash ok={sp.ok} error={sp.error} />
      <Card className="flex flex-col gap-3">
        <CardHeader title={`Registrations & Attendance (${list.filter((r) => r.attended).length}/${list.length} attended)`} />
        {list.length === 0 ? (
          <p className="text-[13px] text-muted">No one has registered yet.</p>
        ) : (
          <Table>
            <thead>
              <tr>
                <Th>Learner</Th>
                <Th>Registered</Th>
                <Th>Attendance</Th>
              </tr>
            </thead>
            <tbody>
              {list.map((r) => (
                <tr key={r.user_id}>
                  <Td>
                    <span className="flex items-center gap-2">
                      <Avatar name={r.user?.full_name ?? "?"} src={r.user?.avatar_url} className="size-8 text-xs" />
                      <span>
                        <b className="block">{r.user?.full_name}</b>
                        <span className="text-xs text-muted">{r.user?.email}</span>
                      </span>
                    </span>
                  </Td>
                  <Td>
                    {formatDate(r.registered_at)} {formatTime(r.registered_at)}
                  </Td>
                  <Td>
                    <form action={setAttendance}>
                      <input type="hidden" name="session_id" value={id} />
                      <input type="hidden" name="user_id" value={r.user_id} />
                      <input type="hidden" name="value" value={String(!r.attended)} />
                      <SubmitButton variant={r.attended ? "primary" : "outline"} size="sm" pendingText="...">
                        {r.attended ? "Attended ✓" : "Mark attended"}
                      </SubmitButton>
                    </form>
                  </Td>
                </tr>
              ))}
            </tbody>
          </Table>
        )}
      </Card>
      <Card className="flex flex-col gap-3">
        <CardHeader title="Session Details" />
        <SessionForm action={saveSession} initial={s as SessionValues} courses={courses} categories={categories} staff={staff} />
        <form action={deleteSession} className="border-t border-line pt-3">
          <input type="hidden" name="id" value={id} />
          <ConfirmSubmit variant="link" message="Delete this session and its registrations?">
            Delete session
          </ConfirmSubmit>
        </form>
      </Card>
    </div>
  );
}
