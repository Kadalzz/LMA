import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Download } from "lucide-react";
import { CourseTabs } from "@/components/admin/AdminTabs";
import { AssignmentForm } from "@/components/admin/AssignmentForm";
import { Avatar } from "@/components/ui/Avatar";
import { Badge } from "@/components/ui/Badge";
import { Card, CardHeader } from "@/components/ui/Card";
import { EmptyState } from "@/components/ui/EmptyState";
import { Flash } from "@/components/ui/Flash";
import { ConfirmSubmit, Field, SubmitButton } from "@/components/ui/Form";
import { PageHeader } from "@/components/ui/PageHeader";
import { requireRole } from "@/lib/auth";
import { getAdminCourse } from "@/lib/data/admin";
import { signedUrl } from "@/lib/storage";
import { createClient } from "@/lib/supabase/server";
import { formatDate, formatTime } from "@/lib/utils";
import { deleteAssignment, gradeSubmission, saveAssignment } from "../../../actions";

export const metadata: Metadata = { title: "Grade Assignment" };

export default async function AssignmentAdmin({
  params,
  searchParams,
}: {
  params: Promise<{ id: string; aid: string }>;
  searchParams: Promise<{ ok?: string; error?: string }>;
}) {
  const { id, aid } = await params;
  const sp = await searchParams;
  await requireRole(["admin", "instructor"]);
  const course = await getAdminCourse(id);
  const supabase = await createClient();
  const [{ data: a }, { data: subs }] = await Promise.all([
    supabase.from("assignments").select("id, title, description, type, due_at, max_score").eq("id", aid).maybeSingle(),
    supabase
      .from("assignment_submissions")
      .select("id, status, score, feedback, file_url, note, submitted_at, user:profiles!assignment_submissions_user_id_fkey(full_name, email, avatar_url)")
      .eq("assignment_id", aid)
      .order("submitted_at", { ascending: false, nullsFirst: false }),
  ]);
  if (!a) notFound();
  const list = await Promise.all(
    ((subs ?? []) as unknown as {
      id: string;
      status: string;
      score: number | null;
      feedback: string | null;
      file_url: string | null;
      note: string | null;
      submitted_at: string | null;
      user: { full_name: string; email: string; avatar_url: string | null } | null;
    }[]).map(async (s) => ({ ...s, link: await signedUrl("submissions", s.file_url) })),
  );
  const back = `/admin/courses/${id}/assignments/${aid}`;

  return (
    <div className="mx-auto flex w-full max-w-5xl flex-col gap-4">
      <PageHeader
        title={a.title}
        crumbs={[{ label: "Course Management", href: "/admin/courses" }, { label: course.title, href: `/admin/courses/${id}` }, { label: "Assignments", href: `/admin/courses/${id}/assignments` }, { label: a.title }]}
        banner={false}
      />
      <CourseTabs id={id} active="assignments" />
      <Flash ok={sp.ok} error={sp.error} />
      <Card className="flex flex-col gap-3">
        <CardHeader title={`Submissions (${list.length})`} />
        {list.length === 0 && <EmptyState title="No submissions yet" />}
        {list.map((s) => (
          <div key={s.id} className="flex flex-col gap-3 rounded-xl border border-line p-4">
            <div className="flex flex-wrap items-center gap-3">
              <Avatar name={s.user?.full_name ?? "?"} src={s.user?.avatar_url} className="size-9 text-xs" />
              <div className="min-w-0 flex-1">
                <p className="text-[14px] font-semibold text-ink">{s.user?.full_name}</p>
                <p className="text-xs text-muted">
                  {s.user?.email} · {s.submitted_at ? `Submitted ${formatDate(s.submitted_at)} ${formatTime(s.submitted_at)}` : "Draft"}
                  {s.submitted_at && a.due_at && s.submitted_at > a.due_at && <span className="ml-1 font-semibold text-danger">(late)</span>}
                </p>
              </div>
              <Badge variant={s.status === "graded" ? "green" : s.status === "submitted" ? "orange" : "gray"}>
                {s.status === "graded" ? `Graded ${s.score}/${a.max_score}` : s.status === "submitted" ? "Needs grading" : "Draft"}
              </Badge>
            </div>
            {s.note && <p className="whitespace-pre-line rounded-lg bg-canvas p-3 text-[13px] text-ink">{s.note}</p>}
            {s.link && (
              <a href={s.link} target="_blank" rel="noreferrer" className="flex items-center gap-2 self-start text-[13px] font-medium text-primary hover:underline">
                <Download className="size-4" /> {s.file_url?.split("/").pop()?.replace(/^\d+-/, "")}
              </a>
            )}
            {s.status !== "in_progress" && (
              <form action={gradeSubmission} className="grid gap-3 md:grid-cols-[120px_1fr_auto] md:items-end">
                <input type="hidden" name="id" value={s.id} />
                <input type="hidden" name="back" value={back} />
                <input type="hidden" name="max_score" value={a.max_score} />
                <Field label={`Score / ${a.max_score}`} name="score" type="number" min={0} max={a.max_score} step="0.5" required defaultValue={s.score ?? ""} />
                <Field label="Feedback" name="feedback" defaultValue={s.feedback ?? ""} placeholder="Feedback for the learner" />
                <SubmitButton>{s.status === "graded" ? "Update Grade" : "Save Grade"}</SubmitButton>
              </form>
            )}
          </div>
        ))}
      </Card>
      <Card className="flex flex-col gap-3">
        <CardHeader title="Edit Assignment" />
        <AssignmentForm action={saveAssignment} courseId={id} initial={a} />
        <form action={deleteAssignment} className="border-t border-line pt-3">
          <input type="hidden" name="id" value={a.id} />
          <input type="hidden" name="course_id" value={id} />
          <ConfirmSubmit variant="link" message="Delete this assignment and all submissions?">
            Delete assignment
          </ConfirmSubmit>
        </form>
      </Card>
    </div>
  );
}
