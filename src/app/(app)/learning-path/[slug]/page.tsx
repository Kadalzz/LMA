import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Award, BarChart3, Clock, Download, Layers, Lock, PlayCircle } from "lucide-react";
import { CategoryBadge } from "@/components/course/CatalogCard";
import { LevelBullet } from "@/components/learner/widgets";
import { Badge } from "@/components/ui/Badge";
import { LinkButton } from "@/components/ui/Button";
import { Card, CardHeader } from "@/components/ui/Card";
import { CourseThumbnail, sceneForCategory } from "@/components/ui/CourseThumbnail";
import { PageHeader, PageLayout } from "@/components/ui/PageHeader";
import { ShareButton } from "@/components/ui/ShareButton";
import { Donut, ProgressBar } from "@/components/ui/ProgressBar";
import { requireUser } from "@/lib/auth";
import { getEnrollments } from "@/lib/data/learner";
import { getPath, pathProgress, type CourseState } from "@/lib/data/paths";
import { formatBytes } from "@/lib/storage";
import { createClient } from "@/lib/supabase/server";
import { PATH_LEVEL_LABEL } from "@/lib/types";
import { cn, formatDate, formatDuration, formatTime, idsOrNone } from "@/lib/utils";

export const metadata: Metadata = { title: "Learning Path" };

const STATE: Record<CourseState, { label: string; badge: "green" | "blue" | "gray"; action: string }> = {
  completed: { label: "Completed", badge: "green", action: "Review" },
  in_progress: { label: "In Progress", badge: "blue", action: "Continue" },
  not_started: { label: "Not Started", badge: "gray", action: "Start" },
  locked: { label: "Locked", badge: "gray", action: "Locked" },
};

export default async function LearningPathDetail({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const { user } = await requireUser();
  const path = await getPath(slug);
  if (!path) notFound();

  const supabase = await createClient();
  const courseIds = path.courses.map((c) => c.course.id);
  const [enrollments, { data: resources }, { data: sessions }] = await Promise.all([
    getEnrollments(user.id),
    supabase.from("resources").select("id, title, file_type, size_bytes").in("course_id", idsOrNone(courseIds)).limit(3),
    supabase
      .from("live_sessions")
      .select("id, title, starts_at, ends_at")
      .in("course_id", idsOrNone(courseIds))
      .gte("starts_at", new Date().toISOString())
      .order("starts_at")
      .limit(1),
  ]);

  const status = new Map(enrollments.map((e) => [e.course!.id, { status: e.status, progress: Number(e.progress_percent) }]));
  const prog = pathProgress(path, status);
  const minutes = path.courses.reduce((s, c) => s + c.course.duration_minutes, 0);
  const next = prog.courses.find((c) => c.state === "in_progress") ?? prog.courses.find((c) => c.state === "not_started");
  const firstEnrollment = enrollments.filter((e) => courseIds.includes(e.course!.id)).at(-1);

  const milestones = [
    { label: "Start Learning Path", done: prog.courses.some((c) => c.state !== "not_started" && c.state !== "locked"), note: firstEnrollment?.last_accessed_at ? `Started ${formatDate(firstEnrollment.last_accessed_at)}` : undefined },
    ...prog.levels.map((l) => ({
      label: `Complete ${PATH_LEVEL_LABEL[l.level].split(" ")[0]} Level`,
      done: l.done === l.total,
      note: `${l.done}/${l.total} courses`,
    })),
    { label: "Get Certificate", done: prog.total > 0 && prog.completed === prog.total, note: undefined },
  ];

  return (
    <PageLayout
      header={
        <PageHeader
          title="Learning Path"
          description="Structured learning journey to build your skills step by step."
          crumbs={[{ label: "Learning Path", href: "/learning-path" }, { label: path.title }]}
          plain
          actions={<ShareButton />}
        />
      }
      aside={
        <>
          <Card className="flex flex-col gap-4">
            <CardHeader title="Your Progress" size="md" />
            <div className="flex items-center gap-4">
              <Donut value={prog.pct} size={96} color="var(--color-success)" />
              <p className="text-sm text-ink">
                {prog.completed} of {prog.total} courses completed
              </p>
            </div>
          </Card>
          <Card className="flex flex-col gap-3.5">
            <CardHeader title="Path Milestones" size="md" />
            {milestones.map((m, i) => {
              const firstOpen = milestones.findIndex((x) => !x.done);
              const state = m.done ? "done" : i === firstOpen ? "active" : "locked";
              return (
                <div key={m.label} className="flex items-center gap-3">
                  <LevelBullet state={state} index={i + 1} />
                  <div>
                    <p className={cn("text-[13px] font-semibold", state === "active" ? "text-primary" : "text-ink")}>{m.label}</p>
                    <p className="text-xs text-muted">{m.done ? "Completed" : state === "active" ? `In Progress${m.note ? ` (${m.note})` : ""}` : "Locked"}</p>
                  </div>
                </div>
              );
            })}
          </Card>
          <Card className="flex flex-col gap-3">
            <CardHeader title="Related Resources" href="/resources" size="md" />
            {(resources ?? []).length === 0 && <p className="text-[13px] text-muted">No resources yet.</p>}
            {(resources ?? []).map((r) => (
              <div key={r.id} className="flex items-center gap-3">
                <span className="grid size-9 shrink-0 place-items-center rounded-lg bg-primary-light text-[10px] font-bold text-primary">{r.file_type ?? "FILE"}</span>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-[13px] font-semibold text-ink">{r.title}</p>
                  <p className="text-xs text-muted">{formatBytes(r.size_bytes)}</p>
                </div>
                <a href={`/resources/${r.id}/download`} className="grid size-8 place-items-center rounded-md bg-primary-light text-primary" aria-label="Download">
                  <Download className="size-4" />
                </a>
              </div>
            ))}
          </Card>
          <Card className="flex flex-col gap-3">
            <CardHeader title="Upcoming Live Session" href="/live-session" size="md" />
            {(sessions ?? []).length === 0 && <p className="text-[13px] text-muted">No upcoming session.</p>}
            {(sessions ?? []).map((s) => (
              <div key={s.id} className="flex items-center justify-between gap-2">
                <div>
                  <p className="text-[13px] font-semibold text-ink">{s.title}</p>
                  <p className="text-xs text-muted">
                    {formatDate(s.starts_at)} · {formatTime(s.starts_at)} - {formatTime(s.ends_at)}
                  </p>
                </div>
                <LinkButton href="/live-session" variant="soft" size="sm">
                  Join
                </LinkButton>
              </div>
            ))}
          </Card>
        </>
      }
    >
      <Card className="flex flex-col gap-5 lg:flex-row">
        <CourseThumbnail src={path.thumbnail_url} alt={path.title} scene={sceneForCategory(path.category?.slug)} className="h-44 w-full shrink-0 rounded-xl lg:w-72" />
        <div className="flex min-w-0 flex-1 flex-col gap-2.5">
          <CategoryBadge name={path.category?.name} />
          <h2 className="text-2xl font-bold text-ink">{path.title}</h2>
          {path.description && <p className="text-sm text-muted">{path.description}</p>}
          <div className="flex flex-wrap gap-x-5 gap-y-2 text-[13px] text-ink">
            <span className="flex items-center gap-1.5">
              <Layers className="size-4 text-muted" /> {path.courses.length} Courses
            </span>
            <span className="flex items-center gap-1.5">
              <Clock className="size-4 text-muted" /> {formatDuration(minutes)}
            </span>
            <span className="flex items-center gap-1.5">
              <BarChart3 className="size-4 text-muted" /> {prog.levels.map((l) => PATH_LEVEL_LABEL[l.level].split(" ")[0]).join(" → ")}
            </span>
            <span className="flex items-center gap-1.5">
              <Award className="size-4 text-muted" /> Certificate
            </span>
          </div>
        </div>
        <div className="flex shrink-0 flex-col gap-3 lg:w-60">
          {next && (
            <LinkButton href={`/courses/${next.course.slug}`} size="lg" className="w-full">
              <PlayCircle className="size-4" /> Continue Learning
            </LinkButton>
          )}
          <div>
            <div className="mb-1.5 flex justify-between text-[13px] font-semibold">
              <span>Overall Progress</span>
              <span>{Math.round(prog.pct)}%</span>
            </div>
            <ProgressBar value={prog.pct} />
            <p className="mt-1.5 text-xs text-muted">
              {prog.completed} of {prog.total} courses completed
            </p>
          </div>
        </div>
      </Card>

      <Card className="flex flex-col gap-1">
        <CardHeader title="Modules" className="mb-3" />
        {prog.courses.map((c, i) => {
          const s = STATE[c.state];
          return (
            <div key={c.course.id} className={cn("flex gap-4", c.state === "locked" && "opacity-60")}>
              <div className="flex flex-col items-center">
                <LevelBullet state={c.state === "completed" ? "done" : c.state === "locked" ? "locked" : "active"} index={i + 1} />
                {i < prog.courses.length - 1 && (
                  <span className={cn("w-0.5 flex-1", c.state === "completed" ? "bg-success" : "bg-line")} />
                )}
              </div>
              <div className="mb-3 flex min-w-0 flex-1 flex-col gap-3 rounded-xl border border-line p-3 sm:flex-row sm:items-center">
                <CourseThumbnail src={c.course.thumbnail_url} alt={c.course.title} scene={sceneForCategory(c.course.category?.slug)} className="h-16 w-28 shrink-0 rounded-lg" />
                <div className="min-w-0 flex-1">
                  <p className="text-xs text-muted">
                    Course {i + 1} · {PATH_LEVEL_LABEL[c.level]}
                  </p>
                  <p className="text-[15px] font-bold text-ink">{c.course.title}</p>
                  {c.course.description && <p className="line-clamp-1 text-xs text-muted">{c.course.description}</p>}
                </div>
                <p className="shrink-0 text-xs text-muted">
                  {c.course.modules[0]?.count ?? 0} modules · {formatDuration(c.course.duration_minutes)}
                </p>
                <div className="flex shrink-0 flex-col items-stretch gap-1.5 sm:w-32">
                  <Badge variant={s.badge} className="justify-center">
                    {s.label}
                  </Badge>
                  {c.state === "in_progress" && <ProgressBar value={c.progress} />}
                  {c.state === "locked" ? (
                    <span className="flex h-9 items-center justify-center gap-1 text-xs text-muted">
                      <Lock className="size-3.5" /> Locked
                    </span>
                  ) : (
                    <Link
                      href={`/courses/${c.course.slug}`}
                      className={cn(
                        "flex h-9 items-center justify-center rounded-md text-sm font-semibold",
                        c.state === "in_progress" ? "bg-primary text-white" : "border border-primary text-primary",
                      )}
                    >
                      {s.action}
                    </Link>
                  )}
                </div>
              </div>
            </div>
          );
        })}
      </Card>
    </PageLayout>
  );
}
