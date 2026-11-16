import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Award, CheckCircle2, ChevronDown, Circle, Clock, FileText, Layers, PlayCircle, Users } from "lucide-react";
import { CategoryBadge, levelVariant } from "@/components/course/CatalogCard";
import { Avatar } from "@/components/ui/Avatar";
import { Badge } from "@/components/ui/Badge";
import { LinkButton } from "@/components/ui/Button";
import { Card, CardHeader } from "@/components/ui/Card";
import { CourseThumbnail, sceneForCategory } from "@/components/ui/CourseThumbnail";
import { ConfirmSubmit, SubmitButton } from "@/components/ui/Form";
import { PageHeader, PageLayout } from "@/components/ui/PageHeader";
import { Donut } from "@/components/ui/ProgressBar";
import { LibIcon } from "@/components/ui/Icon";
import { requireUser } from "@/lib/auth";
import { flattenLessons, getCourseBySlug, getEnrollmentCounts } from "@/lib/data/courses";
import { createClient } from "@/lib/supabase/server";
import { LEVEL_LABEL, TYPE_LABEL } from "@/lib/types";
import { formatDate, formatDuration, idsOrNone } from "@/lib/utils";
import { enroll, unenroll } from "../actions";

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const course = await getCourseBySlug((await params).slug);
  return { title: course?.title ?? "Course" };
}

const LESSON_ICON = { video: PlayCircle, pdf: FileText, text: FileText, file: FileText };

export default async function CourseDetailPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const { user } = await requireUser();
  const course = await getCourseBySlug(slug);
  if (!course) notFound();

  const supabase = await createClient();
  const lessons = flattenLessons(course);
  const [{ data: enrollment }, { data: progress }, { data: assignments }, { data: quizzes }, { data: certificate }, counts] =
    await Promise.all([
      supabase.from("enrollments").select("id, status, progress_percent").eq("user_id", user.id).eq("course_id", course.id).maybeSingle(),
      supabase.from("lesson_progress").select("lesson_id").eq("user_id", user.id).in("lesson_id", idsOrNone(lessons.map((l) => l.id))),
      supabase.from("assignments").select("id, title, due_at").eq("course_id", course.id).order("due_at"),
      supabase.from("quizzes").select("id, title, due_at, passing_score").eq("course_id", course.id).order("due_at"),
      supabase.from("certificates").select("id").eq("user_id", user.id).eq("course_id", course.id).maybeSingle(),
      getEnrollmentCounts(),
    ]);

  const done = new Set((progress ?? []).map((p) => p.lesson_id));
  const nextLesson = lessons.find((l) => !done.has(l.id)) ?? lessons[0];
  const pct = Math.round(Number(enrollment?.progress_percent ?? 0));

  return (
    <PageLayout
      header={
        <PageHeader
          title="Course Detail"
          description="Pelajari detail course sebelum mulai belajar."
          crumbs={[{ label: "Courses", href: "/courses" }, { label: course.title }]}
        />
      }
      aside={
        <>
          <Card className="flex flex-col gap-4">
            {enrollment ? (
              <>
                <CardHeader title="Your Progress" size="md" />
                <div className="flex items-center gap-4">
                  <Donut value={pct} size={88} color={pct >= 100 ? "var(--color-success)" : undefined} />
                  <div>
                    <p className="text-sm font-semibold text-ink">
                      {done.size} of {lessons.length} lessons
                    </p>
                    <p className="text-xs text-muted">{pct >= 100 ? "Course completed" : "Keep going!"}</p>
                  </div>
                </div>
                {certificate && (
                  <LinkButton href={`/certificates/${certificate.id}`} variant="soft" className="w-full">
                    <Award className="size-4" /> View Certificate
                  </LinkButton>
                )}
                <form action={unenroll}>
                  <input type="hidden" name="course_id" value={course.id} />
                  <ConfirmSubmit variant="link" title="Keluar dari course ini?" message="Progres kamu tetap tersimpan sampai kamu mendaftar lagi." confirmLabel="Ya, Keluar">
                    Leave course
                  </ConfirmSubmit>
                </form>
              </>
            ) : (
              <>
                <CardHeader title="Course ini termasuk" size="md" />
                {[
                  { icon: "video" as const, text: `${lessons.filter((l) => l.type === "video").length} video pembelajaran` },
                  { icon: "download" as const, text: `${lessons.filter((l) => l.type !== "video").length} materi & file latihan` },
                  { icon: "check-square" as const, text: `${(quizzes ?? []).length} quiz & ${(assignments ?? []).length} tugas` },
                  { icon: "message" as const, text: "Forum diskusi dengan instruktur" },
                  { icon: "award" as const, text: "Sertifikat penyelesaian" },
                ].map((f) => (
                  <div key={f.text} className="flex items-center gap-3 text-[13px] text-ink">
                    <span className="grid size-7 shrink-0 place-items-center rounded-md bg-primary-light text-primary">
                      <LibIcon name={f.icon} size={14} />
                    </span>
                    {f.text}
                  </div>
                ))}
              </>
            )}
          </Card>
          {!enrollment && (
            <Card className="flex flex-col gap-2.5 border-accent-light bg-accent-light">
              <div className="flex items-center gap-2.5">
                <span className="grid size-8 place-items-center rounded-lg bg-accent text-white">
                  <LibIcon name="award" size={16} />
                </span>
                <p className="text-[13.5px] font-bold text-navy-dark">Dapatkan sertifikat</p>
              </div>
              <p className="text-xs text-ink">Selesaikan semua modul, lulus quiz, dan kumpulkan tugas untuk mendapatkan sertifikat.</p>
            </Card>
          )}
          {enrollment && (
            <>
              <Card className="flex flex-col gap-3">
                <CardHeader title="Assignments" href="/assignments" size="md" />
                {(assignments ?? []).length === 0 && <p className="text-[13px] text-muted">No assignments.</p>}
                {(assignments ?? []).map((a) => (
                  <Link key={a.id} href={`/assignments/${a.id}`} className="flex items-center justify-between gap-2 rounded-lg border border-line px-3 py-2.5 hover:border-primary">
                    <span className="text-[13px] font-medium text-ink">{a.title}</span>
                    {a.due_at && <span className="shrink-0 text-xs text-muted">{formatDate(a.due_at)}</span>}
                  </Link>
                ))}
              </Card>
              <Card className="flex flex-col gap-3">
                <CardHeader title="Quizzes" href="/quizzes" size="md" />
                {(quizzes ?? []).length === 0 && <p className="text-[13px] text-muted">No quizzes.</p>}
                {(quizzes ?? []).map((q) => (
                  <Link key={q.id} href={`/quizzes/${q.id}`} className="flex items-center justify-between gap-2 rounded-lg border border-line px-3 py-2.5 hover:border-primary">
                    <span className="text-[13px] font-medium text-ink">{q.title}</span>
                    <span className="shrink-0 text-xs text-muted">Pass {q.passing_score}%</span>
                  </Link>
                ))}
              </Card>
            </>
          )}
        </>
      }
    >
      <Card className="flex flex-col gap-5 md:flex-row">
        <CourseThumbnail
          src={course.thumbnail_url}
          alt={course.title}
          scene={sceneForCategory(course.category?.slug)}
          className="h-48 w-full shrink-0 rounded-xl md:w-80"
        />
        <div className="flex min-w-0 flex-col gap-3">
          <div className="flex flex-wrap gap-2">
            <CategoryBadge name={course.category?.name} />
            <Badge variant={levelVariant(course.level)}>{LEVEL_LABEL[course.level]}</Badge>
            <Badge variant="gray">{TYPE_LABEL[course.type]}</Badge>
          </div>
          <h2 className="text-2xl font-bold text-ink">{course.title}</h2>
          {course.description && <p className="text-sm leading-6 text-muted">{course.description}</p>}
          <div className="flex flex-wrap gap-x-5 gap-y-2 text-[13px] text-ink">
            <span className="flex items-center gap-1.5">
              <Layers className="size-4 text-muted" /> {course.modules_full.length} Modules · {lessons.length} Lessons
            </span>
            <span className="flex items-center gap-1.5">
              <Clock className="size-4 text-muted" /> {formatDuration(course.duration_minutes)}
            </span>
            <span className="flex items-center gap-1.5">
              <Users className="size-4 text-muted" /> {counts.get(course.id) ?? 0} enrolled
            </span>
            <span className="flex items-center gap-1.5">
              <Award className="size-4 text-muted" /> Certificate
            </span>
          </div>
          <div className="flex items-center gap-2.5">
            <Avatar name={course.instructor?.full_name ?? "LMA"} className="size-9 text-xs" />
            <div>
              <p className="text-[13px] font-semibold text-ink">{course.instructor?.full_name ?? "LMA Academy"}</p>
              <p className="text-xs text-muted">Instructor</p>
            </div>
          </div>
          <div className="mt-auto flex flex-wrap gap-2.5 pt-1">
            {enrollment ? (
              nextLesson && (
                <LinkButton href={`/courses/${course.slug}/lessons/${nextLesson.id}`} className="h-10">
                  <PlayCircle className="size-4" /> {pct > 0 ? "Lanjutkan Belajar" : "Mulai Belajar"}
                </LinkButton>
              )
            ) : (
              <form action={enroll}>
                <input type="hidden" name="course_id" value={course.id} />
                <input type="hidden" name="slug" value={course.slug} />
                <SubmitButton className="h-10" pendingText="Mendaftarkan...">
                  Enroll Sekarang
                </SubmitButton>
              </form>
            )}
          </div>
        </div>
      </Card>

      <Card className="flex flex-col gap-4">
        <CardHeader title="Course Content" />
        {course.modules_full.length === 0 && <p className="text-[13px] text-muted">The instructor hasn&apos;t added any module yet.</p>}
        {course.modules_full.map((m, i) => {
          const finished = m.lessons.filter((l) => done.has(l.id)).length;
          return (
            <details key={m.id} open={i === 0} className="group rounded-xl border border-line">
              <summary className="flex cursor-pointer list-none items-center gap-3 px-4 py-3 [&::-webkit-details-marker]:hidden">
                <span className="grid size-8 shrink-0 place-items-center rounded-full bg-primary-light text-[13px] font-bold text-primary">{i + 1}</span>
                <div className="min-w-0 flex-1">
                  <p className="text-[15px] font-semibold text-ink">{m.title}</p>
                  <p className="text-xs text-muted">
                    {m.lessons.length} lessons · {formatDuration(m.lessons.reduce((s, l) => s + l.duration_minutes, 0))}
                    {enrollment && ` · ${finished}/${m.lessons.length} completed`}
                  </p>
                </div>
                <ChevronDown className="size-4 text-muted transition-transform group-open:rotate-180" />
              </summary>
              <ul className="border-t border-line">
                {m.lessons.map((l) => {
                  const Icon = LESSON_ICON[l.type];
                  const inner = (
                    <>
                      {done.has(l.id) ? <CheckCircle2 className="size-4 text-success" /> : <Circle className="size-4 text-line" />}
                      <Icon className="size-4 text-muted" />
                      <span className="flex-1 text-[13px] text-ink">{l.title}</span>
                      <span className="text-xs text-muted">{formatDuration(l.duration_minutes)}</span>
                    </>
                  );
                  return (
                    <li key={l.id}>
                      {enrollment ? (
                        <Link href={`/courses/${course.slug}/lessons/${l.id}`} className="flex items-center gap-3 px-4 py-2.5 hover:bg-canvas">
                          {inner}
                        </Link>
                      ) : (
                        <div className="flex items-center gap-3 px-4 py-2.5 opacity-80">{inner}</div>
                      )}
                    </li>
                  );
                })}
              </ul>
            </details>
          );
        })}
      </Card>
    </PageLayout>
  );
}
