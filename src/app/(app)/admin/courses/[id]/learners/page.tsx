import type { Metadata } from "next";
import { CourseTabs } from "@/components/admin/AdminTabs";
import { Avatar } from "@/components/ui/Avatar";
import { Badge } from "@/components/ui/Badge";
import { Card, CardHeader } from "@/components/ui/Card";
import { EmptyState } from "@/components/ui/EmptyState";
import { Flash } from "@/components/ui/Flash";
import { ConfirmSubmit, SelectField, SubmitButton } from "@/components/ui/Form";
import { PageHeader } from "@/components/ui/PageHeader";
import { ProgressBar } from "@/components/ui/ProgressBar";
import { Table, Td, Th } from "@/components/ui/Table";
import { requireRole } from "@/lib/auth";
import { getAdminCourse } from "@/lib/data/admin";
import { createClient } from "@/lib/supabase/server";
import { formatDate } from "@/lib/utils";
import { enrollLearner, removeEnrollment } from "../../actions";

export const metadata: Metadata = { title: "Learners" };

const STATUS = { completed: ["green", "Completed"], in_progress: ["blue", "In Progress"], not_started: ["gray", "Not Started"] } as const;

export default async function CourseLearners({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ ok?: string; error?: string }> }) {
  const { id } = await params;
  const sp = await searchParams;
  await requireRole(["admin", "instructor"]);
  const course = await getAdminCourse(id);
  const supabase = await createClient();
  const [{ data }, { data: people }] = await Promise.all([
    supabase
      .from("enrollments")
      .select("id, status, progress_percent, enrolled_at, last_accessed_at, completed_at, user:profiles!enrollments_user_id_fkey(id, full_name, email, avatar_url, department)")
      .eq("course_id", id)
      .order("enrolled_at", { ascending: false }),
    supabase.from("profiles").select("id, full_name, email").eq("is_active", true).order("full_name"),
  ]);
  const rows = (data ?? []) as unknown as {
    id: string;
    status: keyof typeof STATUS;
    progress_percent: number;
    enrolled_at: string;
    last_accessed_at: string | null;
    completed_at: string | null;
    user: { id: string; full_name: string; email: string; avatar_url: string | null; department: string | null } | null;
  }[];
  const enrolled = new Set(rows.map((r) => r.user?.id));
  const candidates = (people ?? []).filter((p) => !enrolled.has(p.id));
  const completion = rows.length ? Math.round((rows.filter((r) => r.status === "completed").length / rows.length) * 100) : 0;

  return (
    <div className="mx-auto flex w-full max-w-5xl flex-col gap-4">
      <PageHeader title={course.title} crumbs={[{ label: "Course Management", href: "/admin/courses" }, { label: course.title, href: `/admin/courses/${id}` }, { label: "Learners" }]} banner={false} />
      <CourseTabs id={id} active="learners" />
      <Flash ok={sp.ok} error={sp.error} />
      <Card>
        <form action={enrollLearner} className="flex flex-wrap items-end gap-3">
          <input type="hidden" name="course_id" value={id} />
          <SelectField label="Enroll a user" name="user_id" placeholder="Select user..." options={candidates.map((p) => ({ value: p.id, label: `${p.full_name} (${p.email})` }))} className="min-w-[280px] flex-1" />
          <SubmitButton>Enroll</SubmitButton>
        </form>
      </Card>
      <Card className="flex flex-col gap-3">
        <CardHeader title={`Learners (${rows.length}) · completion rate ${completion}%`} />
        {rows.length === 0 ? (
          <EmptyState title="No learners enrolled yet" />
        ) : (
          <Table>
            <thead>
              <tr>
                <Th>Learner</Th>
                <Th>Department</Th>
                <Th>Progress</Th>
                <Th>Status</Th>
                <Th>Enrolled</Th>
                <Th>Last active</Th>
                <Th />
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
                    <div className="flex w-40 items-center gap-2">
                      <ProgressBar value={Number(r.progress_percent)} className="flex-1" />
                      <span className="text-xs">{Math.round(Number(r.progress_percent))}%</span>
                    </div>
                  </Td>
                  <Td>
                    <Badge variant={STATUS[r.status][0]}>{STATUS[r.status][1]}</Badge>
                  </Td>
                  <Td>{formatDate(r.enrolled_at)}</Td>
                  <Td>{r.last_accessed_at ? formatDate(r.last_accessed_at) : "-"}</Td>
                  <Td className="text-right">
                    <form action={removeEnrollment}>
                      <input type="hidden" name="id" value={r.id} />
                      <ConfirmSubmit variant="link" message="Remove this learner from the course?">
                        Remove
                      </ConfirmSubmit>
                    </form>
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
