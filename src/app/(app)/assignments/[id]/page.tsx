import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { CalendarClock, Download, FileText, Star, User, Users } from "lucide-react";
import { Badge } from "@/components/ui/Badge";
import { Card, CardHeader } from "@/components/ui/Card";
import { Flash } from "@/components/ui/Flash";
import { ConfirmSubmit, SubmitButton, TextareaField } from "@/components/ui/Form";
import { PageHeader, PageLayout } from "@/components/ui/PageHeader";
import { requireUser } from "@/lib/auth";
import { ASSIGNMENT_STATUS, assignmentState, daysLeft, type AssignmentRow } from "@/lib/data/assignments";
import { signedUrl } from "@/lib/storage";
import { createClient } from "@/lib/supabase/server";
import { formatDate, formatTime } from "@/lib/utils";
import { deleteSubmission, saveSubmission } from "../actions";

export const metadata: Metadata = { title: "Assignment" };

export default async function AssignmentDetail({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ ok?: string; error?: string }>;
}) {
  const { id } = await params;
  const sp = await searchParams;
  const { user } = await requireUser();
  const supabase = await createClient();
  const [{ data: a }, { data: sub }] = await Promise.all([
    supabase
      .from("assignments")
      .select("id, title, description, type, due_at, max_score, course:courses(id, title, slug)")
      .eq("id", id)
      .maybeSingle(),
    supabase
      .from("assignment_submissions")
      .select("id, status, score, feedback, file_url, note, submitted_at, graded_at")
      .eq("assignment_id", id)
      .eq("user_id", user.id)
      .maybeSingle(),
  ]);
  if (!a) notFound();

  const course = a.course as unknown as { id: string; title: string; slug: string } | null;
  const submission = sub as AssignmentRow["submission"];
  const state = assignmentState(a.due_at, submission);
  const st = ASSIGNMENT_STATUS[state];
  const fileLink = await signedUrl("submissions", submission?.file_url);
  const fileName = submission?.file_url?.split("/").pop()?.replace(/^\d+-/, "");
  const locked = submission?.status === "graded";

  return (
    <PageLayout
      header={
        <PageHeader
          title={a.title}
          crumbs={[{ label: "Assignments", href: "/assignments" }, { label: a.title }]}
          banner={false}
          actions={<Badge variant={st.variant} className="px-3 py-1.5 text-sm">{st.label}</Badge>}
        />
      }
      aside={
        <Card className="flex flex-col gap-3">
          <CardHeader title="Details" size="md" />
          <Info label="Course">
            {course ? (
              <Link href={`/courses/${course.slug}`} className="text-primary hover:underline">
                {course.title}
              </Link>
            ) : (
              "-"
            )}
          </Info>
          <Info label="Type">
            <span className="flex items-center gap-1">
              {a.type === "group" ? <Users className="size-4" /> : <User className="size-4" />}
              {a.type === "group" ? "Group" : "Individual"}
            </span>
          </Info>
          <Info label="Due date">
            {a.due_at ? (
              <span className="flex flex-col">
                <span>
                  {formatDate(a.due_at)} {formatTime(a.due_at)} WIB
                </span>
                <span className="text-xs text-danger">{daysLeft(a.due_at)}</span>
              </span>
            ) : (
              "No deadline"
            )}
          </Info>
          <Info label="Max score">{a.max_score}</Info>
          {submission?.submitted_at && <Info label="Submitted">{formatDate(submission.submitted_at)} {formatTime(submission.submitted_at)}</Info>}
        </Card>
      }
    >
      <Flash ok={sp.ok} error={sp.error} />
      <Card className="flex flex-col gap-3">
        <CardHeader title="Instructions" />
        <p className="whitespace-pre-line text-sm leading-7 text-ink">{a.description || "No instructions provided."}</p>
      </Card>

      {locked && (
        <Card className="flex flex-col gap-3 border-success/40 bg-success-light/40">
          <div className="flex items-center gap-3">
            <span className="grid size-12 place-items-center rounded-full bg-success text-white">
              <Star className="size-6" />
            </span>
            <div>
              <p className="text-sm text-muted">Your score</p>
              <p className="text-2xl font-bold text-ink">
                {submission?.score} / {a.max_score}
              </p>
            </div>
          </div>
          <div>
            <p className="text-[13px] font-semibold text-ink">Instructor feedback</p>
            <p className="whitespace-pre-line text-sm text-ink">{submission?.feedback || "No feedback provided."}</p>
          </div>
        </Card>
      )}

      <Card className="flex flex-col gap-4">
        <CardHeader title="Your Submission" />
        {fileLink && (
          <a href={fileLink} target="_blank" rel="noreferrer" className="flex items-center gap-3 rounded-lg border border-line p-3 hover:border-primary">
            <FileText className="size-5 text-primary" />
            <span className="flex-1 truncate text-[13px] font-medium text-ink">{fileName}</span>
            <Download className="size-4 text-muted" />
          </a>
        )}
        {submission?.note && locked && <p className="whitespace-pre-line text-sm text-ink">{submission.note}</p>}
        {!locked && (
          <form action={saveSubmission} className="flex flex-col gap-4">
            <input type="hidden" name="assignment_id" value={a.id} />
            <label className="flex flex-col gap-1.5">
              <span className="text-[13px] font-medium text-ink">{fileLink ? "Replace file" : "Upload file"}</span>
              <input
                type="file"
                name="file"
                className="rounded-lg border border-dashed border-line bg-canvas p-4 text-sm file:mr-3 file:rounded-md file:border-0 file:bg-primary file:px-3 file:py-1.5 file:text-white"
              />
              <span className="text-xs text-muted">PDF, DOCX, DWG, ZIP, images — max 50 MB.</span>
            </label>
            <TextareaField label="Notes for instructor" name="note" defaultValue={submission?.note ?? ""} placeholder="Optional" />
            <div className="flex flex-wrap gap-2">
              <SubmitIntent intent="submit" label={submission?.status === "submitted" ? "Update Submission" : "Submit Assignment"} />
              {submission?.status !== "submitted" && <SubmitIntent intent="draft" label="Save Draft" variant="outline" />}
            </div>
          </form>
        )}
        {submission && !locked && (
          <form action={deleteSubmission}>
            <input type="hidden" name="assignment_id" value={a.id} />
            <ConfirmSubmit variant="link" message="Delete your submission? This cannot be undone.">
              Delete submission
            </ConfirmSubmit>
          </form>
        )}
        {!submission && state === "overdue" && (
          <p className="flex items-center gap-2 text-[13px] text-danger">
            <CalendarClock className="size-4" /> The deadline has passed, but you can still submit — late submissions are marked by the submission time.
          </p>
        )}
      </Card>
    </PageLayout>
  );
}

function SubmitIntent({ intent, label, variant }: { intent: string; label: string; variant?: "outline" }) {
  return (
    <SubmitButton variant={variant} pendingText="Saving..." intent={intent}>
      {label}
    </SubmitButton>
  );
}

function Info({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="flex flex-col gap-0.5 border-b border-line pb-2.5 last:border-0">
      <span className="text-xs text-muted">{label}</span>
      <span className="text-[13px] font-medium text-ink">{children}</span>
    </div>
  );
}
