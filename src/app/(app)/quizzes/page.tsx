import type { Metadata } from "next";
import Link from "next/link";
import { AlarmClock, CheckCircle2, Circle, CircleDashed, ClipboardCheck, Clock, FileQuestion, PlayCircle, Trophy } from "lucide-react";
import { Badge } from "@/components/ui/Badge";
import { LinkButton } from "@/components/ui/Button";
import { Card, CardHeader } from "@/components/ui/Card";
import { CourseThumbnail, sceneForCategory } from "@/components/ui/CourseThumbnail";
import { EmptyPanel, EmptyState, Highlight, NoResults, SearchSummary, clearParam } from "@/components/ui/EmptyState";
import { FilterBar } from "@/components/ui/FilterBar";
import { PageHeader, PageLayout } from "@/components/ui/PageHeader";
import { Pagination, pageParam, paginate } from "@/components/ui/Pagination";
import { Donut } from "@/components/ui/ProgressBar";
import { Tabs } from "@/components/ui/Tabs";
import { requireUser } from "@/lib/auth";
import { daysLeft } from "@/lib/data/assignments";
import { courseIdsOf, getEnrollments } from "@/lib/data/learner";
import { getMyQuizzes, type QuizState } from "@/lib/data/quizzes";
import { formatDate } from "@/lib/utils";

export const metadata: Metadata = { title: "Quizzes" };

type Tab = "all" | "not_started" | "in_progress" | "completed";
const PAGE_SIZE = 8;

export default async function QuizzesPage({
  searchParams,
}: {
  searchParams: Promise<{ tab?: Tab; q?: string; course?: string; status?: string; page?: string }>;
}) {
  const sp = await searchParams;
  const tab: Tab = sp.tab ?? "all";
  const { user } = await requireUser();
  const enrollments = await getEnrollments(user.id);
  const quizzes = await getMyQuizzes(user.id, courseIdsOf(enrollments));

  const count = (s: QuizState) => quizzes.filter((q) => q.state === s).length;
  const q = sp.q?.toLowerCase();
  const list = quizzes.filter(
    (x) =>
      (tab === "all" || x.state === tab || (tab === "not_started" && x.state === "overdue")) &&
      (!q || x.title.toLowerCase().includes(q)) &&
      (!sp.course || x.course?.id === sp.course),
  );
  const done = quizzes.filter((x) => x.best);
  const avg = done.length ? done.reduce((s, x) => s + Number(x.best!.score), 0) / done.length : 0;
  const upcoming = quizzes.filter((x) => x.due_at && !x.best && new Date(x.due_at).getTime() > Date.now()).slice(0, 4);
  const recent = quizzes
    .flatMap((x) => x.attempts.filter((a) => a.submitted_at).map((a) => ({ ...a, title: x.title })))
    .sort((a, b) => b.submitted_at!.localeCompare(a.submitted_at!))
    .slice(0, 4);
  const page = pageParam(sp.page);
  const tabHref = (t: Tab) => (t === "all" ? "/quizzes" : `/quizzes?tab=${t}`);

  const header = <PageHeader title="Quizzes" description="Test your understanding and track your progress with quizzes and assessments." />;

  if (quizzes.length === 0) {
    return (
      <div className="flex min-h-[calc(100vh-112px)] flex-col gap-4">
        {header}
        <EmptyPanel
          icon="check-square"
          title="Belum ada quiz"
          description="Quiz akan tersedia setelah kamu mengikuti course yang memiliki quiz."
          action={
            <LinkButton href="/courses" variant="outline">
              Jelajahi Courses
            </LinkButton>
          }
        />
      </div>
    );
  }

  const clearHref = clearParam("/quizzes", sp);

  return (
    <PageLayout
      header={header}
      aside={
        <>
          <Card className="flex flex-col gap-4">
            <CardHeader title="My Quiz Performance" size="md" />
            <div className="flex items-center gap-4">
              <Donut value={avg} size={96} color="var(--color-success)" />
              <div>
                <p className="text-sm text-muted">Average Score</p>
                <p className="text-2xl font-bold text-ink">{Math.round(avg)} / 100</p>
              </div>
            </div>
            <div className="grid grid-cols-3 gap-2 text-center">
              <Mini icon={<Trophy className="size-5 text-accent" />} value={count("completed")} label="Completed" />
              <Mini icon={<PlayCircle className="size-5 text-primary" />} value={count("in_progress")} label="In Progress" />
              <Mini icon={<FileQuestion className="size-5 text-danger" />} value={count("not_started") + count("overdue")} label="Not Started" />
            </div>
          </Card>
          <Card className="flex flex-col gap-3">
            <CardHeader title="Upcoming Quizzes" size="md" />
            {upcoming.length === 0 && <p className="text-[13px] text-muted">No upcoming quizzes.</p>}
            {upcoming.map((x) => (
              <Link key={x.id} href={`/quizzes/${x.id}`} className="flex items-center gap-3 rounded-lg p-1 hover:bg-canvas">
                <span className="grid size-9 shrink-0 place-items-center rounded-lg bg-purple-light">
                  <ClipboardCheck className="size-4 text-purple" />
                </span>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-[13px] font-semibold text-ink">{x.title}</p>
                  <p className="truncate text-xs text-muted">{x.course?.category?.name ?? x.course?.title}</p>
                </div>
                <Badge variant="red">{daysLeft(x.due_at!)}</Badge>
              </Link>
            ))}
          </Card>
          <Card className="flex flex-col gap-3">
            <CardHeader title="Recent Results" size="md" />
            {recent.length === 0 && <p className="text-[13px] text-muted">No results yet.</p>}
            {recent.map((r) => (
              <Link key={r.id} href={`/quizzes/${r.quiz_id}/result/${r.id}`} className="flex items-center gap-3">
                {r.passed ? <CheckCircle2 className="size-5 shrink-0 text-success" /> : <AlarmClock className="size-5 shrink-0 text-accent" />}
                <div className="min-w-0 flex-1">
                  <p className="truncate text-[13px] font-semibold text-ink">{r.title}</p>
                  <p className="text-xs text-muted">{Math.round(Number(r.score))}/100</p>
                </div>
                <span className="text-xs text-muted">{formatDate(r.submitted_at!)}</span>
              </Link>
            ))}
          </Card>
        </>
      }
    >
      <Card className="flex flex-col gap-4">
        <Tabs
          items={[
            { label: "All Quizzes", href: tabHref("all"), active: tab === "all", count: quizzes.length },
            { label: "Not Started", href: tabHref("not_started"), active: tab === "not_started", count: count("not_started") + count("overdue") },
            { label: "In Progress", href: tabHref("in_progress"), active: tab === "in_progress", count: count("in_progress") },
            { label: "Completed", href: tabHref("completed"), active: tab === "completed", count: count("completed") },
          ]}
        />
        <FilterBar
          placeholder="Search quizzes..."
          selects={[{ name: "course", label: "All Courses", options: enrollments.map((e) => ({ value: e.course!.id, label: e.course!.title })) }]}
        />
        {sp.q && list.length > 0 && <SearchSummary count={list.length} query={sp.q} clearHref={clearHref} />}
        {list.length === 0 ? (
          sp.q ? (
            <NoResults query={sp.q} clearHref={clearHref} />
          ) : (
            <EmptyState icon="check-square" title="Tidak ada quiz di sini" description="Coba pilih tab atau filter lain." className="py-12" />
          )
        ) : (
          <div className="grid gap-4 sm:grid-cols-2 2xl:grid-cols-4">
            {paginate(list, page, PAGE_SIZE).map((x) => (
              <div key={x.id} className="flex flex-col overflow-hidden rounded-xl border border-line bg-white">
                <div className="relative h-28">
                  <CourseThumbnail src={x.course?.thumbnail_url ?? null} alt={x.title} scene={sceneForCategory(x.course?.category?.slug)} className="size-full" />
                  {x.course?.category && (
                    <span className="absolute right-2 top-2 rounded-md bg-primary px-2 py-1 text-[11px] font-semibold text-white">{x.course.category.name}</span>
                  )}
                </div>
                <div className="flex flex-1 flex-col gap-2 p-3.5">
                  <p className="text-[15px] font-bold text-ink">
                    <Highlight text={x.title} query={sp.q} />
                  </p>
                  {x.description && <p className="line-clamp-2 text-xs text-muted">{x.description}</p>}
                  <ul className="flex flex-col gap-1 text-xs text-ink">
                    <li className="flex items-center gap-1.5">
                      <FileQuestion className="size-3.5 text-muted" /> {x.questions[0]?.count ?? 0} Questions
                    </li>
                    <li className="flex items-center gap-1.5">
                      <Clock className="size-3.5 text-muted" /> {x.time_limit_minutes} Minutes
                    </li>
                    <li className="flex items-center gap-1.5">
                      <Trophy className="size-3.5 text-muted" /> Passing Score {x.passing_score}%
                    </li>
                  </ul>
                  <div className="mt-auto flex items-center justify-between gap-2 border-t border-line pt-3">
                    <StateLine state={x.state} score={x.best?.score} answered={x.open ? Object.keys(x.open.answers ?? {}).length : 0} total={x.questions[0]?.count ?? 0} due={x.due_at} />
                    <LinkButton href={`/quizzes/${x.id}`} variant={x.state === "in_progress" ? "primary" : "outline"} size="sm">
                      {x.state === "completed" ? "Review" : x.state === "in_progress" ? "Continue" : "Start Quiz"}
                    </LinkButton>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
        <Pagination page={page} pageSize={PAGE_SIZE} total={list.length} basePath="/quizzes" params={sp} noun="quizzes" />
      </Card>
    </PageLayout>
  );
}

function StateLine({ state, score, answered, total, due }: { state: QuizState; score?: number | null; answered: number; total: number; due: string | null }) {
  if (state === "completed")
    return (
      <span className="flex items-center gap-1.5 text-xs">
        <CheckCircle2 className="size-4 text-success" />
        <span>
          <b className="text-success">Completed</b>
          <br />
          Score: {Math.round(Number(score))} / 100
        </span>
      </span>
    );
  if (state === "in_progress")
    return (
      <span className="flex items-center gap-1.5 text-xs">
        <CircleDashed className="size-4 text-primary" />
        <span>
          <b className="text-primary">In Progress</b>
          <br />
          {answered} / {total} answered
        </span>
      </span>
    );
  if (state === "overdue")
    return (
      <span className="flex items-center gap-1.5 text-xs">
        <AlarmClock className="size-4 text-danger" />
        <span>
          <b className="text-danger">Overdue</b>
          <br />
          {due && formatDate(due)}
        </span>
      </span>
    );
  return (
    <span className="flex items-center gap-1.5 text-xs text-muted">
      <Circle className="size-4" /> Not Started
    </span>
  );
}

function Mini({ icon, value, label }: { icon: React.ReactNode; value: number; label: string }) {
  return (
    <div className="flex flex-col items-center gap-1 rounded-lg border border-line p-2">
      {icon}
      <p className="text-base font-bold text-ink">{value}</p>
      <p className="text-[11px] text-muted">{label}</p>
    </div>
  );
}
