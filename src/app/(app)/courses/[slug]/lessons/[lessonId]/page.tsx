import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { CheckCircle2, ChevronLeft, ChevronRight, Circle, Download } from "lucide-react";
import { buttonClass } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { SubmitButton } from "@/components/ui/Form";
import { PageHeader } from "@/components/ui/PageHeader";
import { ProgressBar } from "@/components/ui/ProgressBar";
import { requireUser } from "@/lib/auth";
import { getCourseTests } from "@/lib/data/course-flow";
import { flattenLessons, getCourseBySlug } from "@/lib/data/courses";
import { flash } from "@/lib/flash";
import { signedUrl } from "@/lib/storage";
import { createClient } from "@/lib/supabase/server";
import { cn, formatDuration, youtubeEmbed } from "@/lib/utils";
import { setLessonComplete } from "../../../actions";

export const metadata: Metadata = { title: "Lesson" };

export default async function LessonPage({ params }: { params: Promise<{ slug: string; lessonId: string }> }) {
  const { slug, lessonId } = await params;
  const { user } = await requireUser();
  const course = await getCourseBySlug(slug);
  if (!course) notFound();

  const supabase = await createClient();
  const { data: enrollment } = await supabase
    .from("enrollments")
    .select("id, progress_percent")
    .eq("user_id", user.id)
    .eq("course_id", course.id)
    .maybeSingle();
  if (!enrollment) redirect(`/courses/${slug}?error=${encodeURIComponent("Enroll first to open the lessons.")}`);

  const lessons = flattenLessons(course);
  const index = lessons.findIndex((l) => l.id === lessonId);
  if (index < 0) notFound();
  const lesson = lessons[index]!;
  const prev = lessons[index - 1];
  const next = lessons[index + 1];

  const [{ data: progress }, url] = await Promise.all([
    supabase.from("lesson_progress").select("lesson_id").eq("user_id", user.id).in("lesson_id", lessons.map((l) => l.id)),
    signedUrl("course-content", lesson.content_url),
    supabase.from("enrollments").update({ last_accessed_at: new Date().toISOString() }).eq("id", enrollment.id),
  ]);
  const done = new Set((progress ?? []).map((p) => p.lesson_id));
  if (!done.size) {
    const { pre } = await getCourseTests(course.id, user.id);
    if (pre && !pre.submitted) flash(`/quizzes/${pre.id}`, "error", "Kerjakan pre-test dulu", "Materi terbuka setelah pre-test dikumpulkan.");
  }
  const isDone = done.has(lesson.id);
  const embed = url ? youtubeEmbed(url) : null;
  const base = `/courses/${slug}/lessons`;

  return (
    <div className="flex flex-col gap-4 xl:flex-row">
      <div className="flex min-w-0 flex-1 flex-col gap-4">
        <PageHeader
          title={lesson.title}
          crumbs={[
            { label: "Courses", href: "/courses" },
            { label: course.title, href: `/courses/${slug}` },
            { label: lesson.moduleTitle },
          ]}
          banner={false}
        />
        <Card className="flex flex-col gap-4">
          {lesson.type === "video" && url && (
            <div className="aspect-video overflow-hidden rounded-xl bg-black">
              {embed ? (
                <iframe src={embed} className="size-full" allow="accelerometer; autoplay; encrypted-media; picture-in-picture" allowFullScreen title={lesson.title} />
              ) : (
                <video src={url} controls className="size-full" />
              )}
            </div>
          )}
          {lesson.type === "pdf" && url && <iframe src={url} className="h-[75vh] w-full rounded-xl border border-line" title={lesson.title} />}
          {lesson.type === "file" && url && (
            <a href={url} target="_blank" rel="noreferrer" className={buttonClass({ variant: "soft", className: "self-start" })}>
              <Download className="size-4" /> Download material
            </a>
          )}
          {!url && lesson.type !== "text" && (
            <div className="grid h-48 place-items-center rounded-xl border border-dashed border-line text-sm text-muted">
              Material for this lesson has not been uploaded yet.
            </div>
          )}
          {lesson.body && <div className="whitespace-pre-line text-sm leading-7 text-ink">{lesson.body}</div>}

          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-line pt-4">
            {prev ? (
              <Link href={`${base}/${prev.id}`} className={buttonClass({ variant: "outline" })}>
                <ChevronLeft className="size-4" /> Previous
              </Link>
            ) : (
              <span />
            )}
            <form action={setLessonComplete} className="flex gap-2">
              <input type="hidden" name="lesson_id" value={lesson.id} />
              <input type="hidden" name="done" value={String(!isDone)} />
              <input type="hidden" name="next" value={!isDone && next ? `${base}/${next.id}` : `${base}/${lesson.id}`} />
              <SubmitButton variant={isDone ? "soft" : "primary"} pendingText="Saving...">
                {isDone ? "Mark as not complete" : next ? "Complete & Continue" : "Complete Course"}
              </SubmitButton>
            </form>
            {next ? (
              <Link href={`${base}/${next.id}`} className={buttonClass({ variant: "outline" })}>
                Next <ChevronRight className="size-4" />
              </Link>
            ) : (
              <Link href={`/courses/${slug}`} className={buttonClass({ variant: "outline" })}>
                Back to course
              </Link>
            )}
          </div>
        </Card>
      </div>

      <aside className="xl:w-[320px] xl:shrink-0">
        <Card className="flex flex-col gap-3 xl:sticky xl:top-24">
          <p className="text-[15px] font-bold text-ink">{course.title}</p>
          <div className="flex items-center gap-2.5">
            <ProgressBar value={Number(enrollment.progress_percent)} className="flex-1" />
            <span className="text-xs font-medium">{Math.round(Number(enrollment.progress_percent))}%</span>
          </div>
          <div className="flex max-h-[65vh] flex-col gap-3 overflow-y-auto">
            {course.modules_full.map((m, i) => (
              <div key={m.id}>
                <p className="mb-1 text-xs font-semibold uppercase text-muted">
                  Module {i + 1} · {m.title}
                </p>
                {m.lessons.map((l) => (
                  <Link
                    key={l.id}
                    href={`${base}/${l.id}`}
                    className={cn(
                      "flex items-center gap-2 rounded-md px-2 py-1.5 text-[13px]",
                      l.id === lesson.id ? "bg-primary-light font-semibold text-primary" : "text-ink hover:bg-canvas",
                    )}
                  >
                    {done.has(l.id) ? <CheckCircle2 className="size-4 shrink-0 text-success" /> : <Circle className="size-4 shrink-0 text-line" />}
                    <span className="flex-1">{l.title}</span>
                    <span className="text-[11px] text-muted">{formatDuration(l.duration_minutes)}</span>
                  </Link>
                ))}
              </div>
            ))}
          </div>
        </Card>
      </aside>
    </div>
  );
}
