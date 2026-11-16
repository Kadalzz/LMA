import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { SubmissionPanel } from "@/components/learner/SubmissionForm";
import { Avatar } from "@/components/ui/Avatar";
import { Badge, categoryVariant } from "@/components/ui/Badge";
import { LinkButton, buttonClass } from "@/components/ui/Button";
import { Card, CardHeader } from "@/components/ui/Card";
import { ConfirmSubmit } from "@/components/ui/Form";
import { LibIcon } from "@/components/ui/Icon";
import { PageHeader, PageLayout } from "@/components/ui/PageHeader";
import { requireUser } from "@/lib/auth";
import { ASSIGNMENT_STATUS, assignmentState, daysLeft, type AssignmentRow } from "@/lib/data/assignments";
import { signedUrl } from "@/lib/storage";
import { createClient } from "@/lib/supabase/server";
import { cn, formatDate, formatTime } from "@/lib/utils";
import { deleteSubmission, submitAssignment } from "../actions";

export const metadata: Metadata = { title: "Assignment" };

interface Course {
  id: string;
  title: string;
  slug: string;
  category: { name: string } | null;
  instructor: { full_name: string } | null;
}

export default async function AssignmentDetail({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const { user } = await requireUser();
  const supabase = await createClient();
  const [{ data: a }, { data: sub }] = await Promise.all([
    supabase
      .from("assignments")
      .select("id, title, description, type, due_at, max_score, course:courses(id, title, slug, category:categories(name), instructor:profiles!courses_instructor_id_fkey(full_name))")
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

  const course = a.course as unknown as Course | null;
  const instructor = course?.instructor?.full_name ?? "LMA Instructor";
  const submission = sub as AssignmentRow["submission"];
  const state = assignmentState(a.due_at, submission);
  const st = ASSIGNMENT_STATUS[state];
  const fileLink = await signedUrl("submissions", submission?.file_url);
  const fileName = submission?.file_url?.split("/").pop()?.replace(/^\d+-/, "");
  const crumbs = [{ label: "Assignments", href: "/assignments" }, { label: a.title }];

  if (submission?.status === "graded") {
    return (
      <PageLayout
        header={<PageHeader title="Feedback & Nilai" description="Tugas sudah dinilai oleh instruktur." crumbs={crumbs} />}
        aside={
          <>
            <Card className="flex flex-col gap-3">
              <CardHeader title="File Kamu" size="md" />
              {fileLink ? <FileRow href={fileLink} name={fileName ?? "File tugas"} meta="Versi akhir" /> : <p className="text-[13px] text-muted">Tidak ada file.</p>}
            </Card>
            <Card className="flex flex-col gap-3">
              <CardHeader title="Langkah Selanjutnya" size="md" />
              <p className="text-xs text-ink">Nilai sudah masuk ke progres course. Kamu bisa bertanya ke instruktur jika ada yang kurang jelas.</p>
              <LinkButton href="/discussion/new" variant="outline" className="h-10 w-full">
                Tanya Instruktur
              </LinkButton>
              <LinkButton href="/assignments" className="h-10 w-full">
                Kembali ke Assignments
              </LinkButton>
            </Card>
          </>
        }
      >
        <Card className="flex flex-col gap-5 sm:flex-row sm:items-center">
          <div className="flex h-[104px] w-[160px] shrink-0 flex-col items-center justify-center rounded-xl bg-success-light">
            <span className="text-[44px] font-bold leading-none text-success">{submission.score}</span>
            <span className="text-xs text-muted">dari {a.max_score}</span>
          </div>
          <div className="flex min-w-0 flex-col gap-2">
            <div className="flex flex-wrap gap-2">
              <Badge variant="green">Graded</Badge>
              {course && <Badge variant="orange">{course.title}</Badge>}
            </div>
            <h2 className="text-2xl font-bold text-navy-dark">{a.title}</h2>
            <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-ink">
              {submission.submitted_at && (
                <span className="flex items-center gap-1">
                  <LibIcon name="upload" size={14} /> Dikumpulkan {formatDate(submission.submitted_at)}, {formatTime(submission.submitted_at)}
                </span>
              )}
              {submission.graded_at && (
                <span className="flex items-center gap-1">
                  <LibIcon name="check" size={14} /> Dinilai {formatDate(submission.graded_at)}
                </span>
              )}
              <span className="flex items-center gap-1">
                <LibIcon name="user" size={14} /> {instructor}
              </span>
            </div>
          </div>
        </Card>
        <Card className="flex flex-col gap-3">
          <div className="flex items-center gap-3">
            <Avatar name={instructor} className="size-9 text-xs" />
            <div>
              <p className="text-[13px] font-semibold text-navy-dark">{instructor}</p>
              <p className="text-xs text-muted">Instructor{submission.graded_at ? ` · ${formatDate(submission.graded_at)}` : ""}</p>
            </div>
          </div>
          <p className="whitespace-pre-line text-[13px] leading-6 text-ink">{submission.feedback || "Instruktur belum menuliskan feedback."}</p>
        </Card>
      </PageLayout>
    );
  }

  const submitted = submission?.status === "submitted";
  const due = a.due_at ? new Date(a.due_at).getTime() : null;
  const statusText = submitted ? "Sudah dikumpulkan" : submission ? "Draft" : "Belum dikumpulkan";

  return (
    <PageLayout
      header={<PageHeader title="Assignment Detail" description="Baca instruksi tugas dan kumpulkan sebelum deadline." crumbs={crumbs} />}
      aside={
        <>
          <Card className="flex flex-col gap-4">
            <CardHeader title="Pengumpulan" size="md" />
            <div className="flex items-center justify-between text-xs">
              <span className="text-muted">Status</span>
              <Badge variant={submitted ? "yellow" : "red"}>{statusText}</Badge>
            </div>
            {submitted ? (
              <>
                {fileLink && <FileRow href={fileLink} name={fileName ?? "File tugas"} meta={submission?.submitted_at ? `Dikirim ${formatDate(submission.submitted_at)}` : undefined} />}
                {submission?.note && <p className="whitespace-pre-line text-[13px] text-ink">{submission.note}</p>}
                <Link href={`/assignments?submit=${a.id}`} className={buttonClass({ className: "h-10 w-full" })}>
                  Ubah Submission
                </Link>
                <form action={deleteSubmission} className="text-center">
                  <input type="hidden" name="assignment_id" value={a.id} />
                  <ConfirmSubmit
                    variant="link"
                    title="Batalkan submission?"
                    message={`File untuk "${a.title}" akan dihapus dan status kembali ke To Do.${a.due_at ? ` Kamu masih bisa mengumpulkan ulang sebelum ${formatDate(a.due_at)}.` : ""}`}
                    confirmLabel="Ya, Batalkan"
                  >
                    Batalkan submission
                  </ConfirmSubmit>
                </form>
              </>
            ) : (
              <SubmissionPanel
                action={submitAssignment}
                assignmentId={a.id}
                back={`/assignments/${a.id}`}
                current={fileName ? { name: fileName, meta: "Draft tersimpan" } : null}
                note={submission?.note}
              />
            )}
          </Card>
          {due && !submitted && (
            <div className={cn("flex items-center gap-3 rounded-xl border p-4", due < Date.now() ? "border-danger/30 bg-danger-light" : "border-danger/20 bg-danger-light")}>
              <span className="grid size-9 shrink-0 place-items-center rounded-lg bg-danger text-white">
                <LibIcon name="clock" size={18} />
              </span>
              <div>
                <p className="text-[13.5px] font-bold text-danger">{due < Date.now() ? "Deadline sudah lewat" : `Deadline ${daysLeft(a.due_at!)}`}</p>
                <p className="text-xs text-ink">
                  {new Date(a.due_at!).toLocaleDateString("id-ID", { weekday: "long", day: "numeric", month: "short", year: "numeric", timeZone: "Asia/Jakarta" })} · {formatTime(a.due_at!)} WIB
                </p>
              </div>
            </div>
          )}
          <Card className="flex flex-col gap-3">
            <CardHeader title="Ada pertanyaan?" size="md" />
            <p className="text-xs text-muted">Tanyakan hal yang belum jelas di forum diskusi.</p>
            <LinkButton href="/discussion/new" variant="outline" className="h-10 w-full">
              Tanya Instruktur
            </LinkButton>
          </Card>
        </>
      }
    >
      <Card className="flex flex-col gap-3">
        <div className="flex flex-wrap gap-2">
          {course?.category && <Badge variant={categoryVariant(course.category.name)}>{course.title}</Badge>}
          <Badge variant="gray">{a.type === "group" ? "Group" : "Individual"}</Badge>
          <Badge variant={st.variant}>{st.label}</Badge>
        </div>
        <h2 className="text-[28px] font-bold leading-tight text-navy-dark">{a.title}</h2>
        <div className="flex flex-wrap gap-x-5 gap-y-1 text-xs text-ink">
          {a.due_at && (
            <>
              <span className="flex items-center gap-1 text-danger">
                <LibIcon name="calendar" size={14} /> Due: {formatDate(a.due_at)}, {formatTime(a.due_at)}
              </span>
              <span className="flex items-center gap-1 text-danger">
                <LibIcon name="clock" size={14} /> {daysLeft(a.due_at)}
              </span>
            </>
          )}
          <span className="flex items-center gap-1">
            <LibIcon name="star" size={14} /> Nilai maksimal {a.max_score}
          </span>
          <span className="flex items-center gap-1">
            <LibIcon name="user" size={14} /> Instructor: {instructor}
          </span>
        </div>
      </Card>
      <Card className="flex flex-col gap-3">
        <CardHeader title="Instruksi" />
        <p className="whitespace-pre-line text-[13px] leading-6 text-ink">{a.description || "Belum ada instruksi."}</p>
      </Card>
    </PageLayout>
  );
}

function FileRow({ href, name, meta }: { href: string; name: string; meta?: string }) {
  return (
    <a href={href} target="_blank" rel="noreferrer" className="flex items-center gap-3 rounded-lg border border-line p-2.5 hover:border-primary">
      <span className="grid size-9 shrink-0 place-items-center rounded-lg bg-danger-light text-danger">
        <LibIcon name="file" size={18} />
      </span>
      <span className="flex min-w-0 flex-1 flex-col">
        <span className="truncate text-[13px] font-medium text-navy-dark">{name}</span>
        {meta && <span className="text-xs text-muted">{meta}</span>}
      </span>
      <span className="grid size-7 place-items-center rounded-md bg-primary-light text-primary">
        <LibIcon name="download" size={14} />
      </span>
    </a>
  );
}
