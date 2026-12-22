import type { Metadata } from "next";
import Link from "next/link";
import { Bookmark } from "lucide-react";
import { AssignmentSummary, QuizSummary } from "@/components/learner/LearningSummary";
import { CourseProgressCard, PathLevels, ScheduleRow } from "@/components/learner/widgets";
import { LinkButton } from "@/components/ui/Button";
import { Card, CardHeader } from "@/components/ui/Card";
import { CourseThumbnail, sceneForCategory } from "@/components/ui/CourseThumbnail";
import { EmptyPanel, EmptyState, NoResults, SearchSummary, clearParam } from "@/components/ui/EmptyState";
import { FilterBar } from "@/components/ui/FilterBar";
import { Icon, LibIcon, type LibIconName } from "@/components/ui/Icon";
import { PageHeader, PageLayout } from "@/components/ui/PageHeader";
import { Donut } from "@/components/ui/ProgressBar";
import { Tabs } from "@/components/ui/Tabs";
import { requireUser } from "@/lib/auth";
import { getMyAssignments } from "@/lib/data/assignments";
import { getCatalog, getCategories } from "@/lib/data/courses";
import { courseIdsOf, enrollmentCounts, getEnrollments, getLearningMinutes, getPathLevels, getSchedule, overallProgress } from "@/lib/data/learner";
import { getMyQuizzes } from "@/lib/data/quizzes";
import { LEVEL_LABEL, type Enrollment } from "@/lib/types";
import { cn, formatDate, formatDuration } from "@/lib/utils";
import { toggleFavorite } from "../courses/actions";

export const metadata: Metadata = { title: "My Learning" };

type Tab = "all" | "in_progress" | "completed" | "not_started" | "favorites";

export default async function MyLearningPage({
  searchParams,
}: {
  searchParams: Promise<{ tab?: Tab; q?: string; category?: string; sort?: string }>;
}) {
  const sp = await searchParams;
  const tab: Tab = sp.tab ?? "all";
  const { user } = await requireUser();
  const all = await getEnrollments(user.id);
  const ids = courseIdsOf(all);
  const [minutes, levels, schedule, categories, catalog, assignments, quizzes] = await Promise.all([
    getLearningMinutes(user.id),
    getPathLevels(all),
    getSchedule(user.id, ids, { limit: 3 }),
    getCategories(),
    getCatalog(),
    getMyAssignments(user.id, ids),
    getMyQuizzes(user.id, ids),
  ]);

  const counts = enrollmentCounts(all);
  const favorites = all.filter((e) => e.is_favorite).length;
  const q = sp.q?.toLowerCase();
  let list = all.filter(
    (e) =>
      (!q || e.course!.title.toLowerCase().includes(q)) &&
      (!sp.category || e.course!.category?.slug === sp.category),
  );
  if (sp.sort === "title") list = [...list].sort((a, b) => a.course!.title.localeCompare(b.course!.title));
  if (sp.sort === "progress") list = [...list].sort((a, b) => Number(b.progress_percent) - Number(a.progress_percent));

  const tabHref = (t: Tab) => {
    const p = new URLSearchParams();
    if (t !== "all") p.set("tab", t);
    if (sp.q) p.set("q", sp.q);
    if (sp.category) p.set("category", sp.category);
    if (sp.sort) p.set("sort", sp.sort);
    const s = p.toString();
    return s ? `/my-learning?${s}` : "/my-learning";
  };

  const recommended = catalog.filter((c) => !ids.includes(c.id)).slice(0, 2);

  const sections: { key: Exclude<Tab, "all" | "favorites">; title: string }[] = [
    { key: "in_progress", title: "In Progress" },
    { key: "completed", title: "Completed" },
    { key: "not_started", title: "Not Started" },
  ];

  const header = (
    <PageHeader
      title="My Learning"
      description="Manage your courses, track your progress, and continue your learning journey."
      actions={
        <div className="flex flex-wrap gap-3">
          <div className="flex items-center gap-3 rounded-xl border border-line bg-white px-4 py-2.5">
            <Donut value={overallProgress(all)} size={56} />
            <div>
              <p className="text-sm font-bold text-ink">Overall Progress</p>
              <p className="text-xs text-muted">
                {counts.completed} of {all.length} courses completed
              </p>
            </div>
          </div>
          <div className="flex items-center gap-3 rounded-xl border border-line bg-white px-4 py-2.5">
            <span className="grid size-11 place-items-center rounded-xl bg-accent">
              <Icon src="/figma/icons/stat-time.svg" size={24} />
            </span>
            <div>
              <p className="text-xl font-bold text-ink">{formatDuration(minutes.total)}</p>
              <p className="text-xs font-medium text-ink">Total Learning Time</p>
              <p className="text-[11px] text-muted">This month: {formatDuration(minutes.month)}</p>
            </div>
          </div>
        </div>
      }
    />
  );

  if (all.length === 0) {
    return (
      <div className="flex min-h-[calc(100vh-112px)] flex-col gap-4">
        {header}
        <EmptyPanel
          icon="book-open"
          title="Kamu belum mengikuti course apa pun"
          description="Course yang kamu ikuti akan muncul di sini lengkap dengan progresnya."
          action={
            <LinkButton href="/courses" variant="outline">
              Jelajahi Courses
            </LinkButton>
          }
        />
      </div>
    );
  }

  const clearHref = clearParam("/my-learning", sp);
  const visible = tab === "all" ? list : tab === "favorites" ? list.filter((e) => e.is_favorite) : list.filter((e) => e.status === tab);

  return (
    <PageLayout
      header={header}
      aside={
        <>
          <Card className="flex flex-col gap-3.5">
            <CardHeader title="My Achievements" size="md" />
            <div className="grid grid-cols-2 gap-2.5">
              <Achievement icon="award" tone="text-warning" value={counts.completed} label="Courses Completed" />
              <Achievement icon="clock" tone="text-accent" value={formatDuration(minutes.total)} label="Learning Time" />
              <Achievement icon="play" tone="text-purple" value={counts.in_progress} label="Courses In Progress" />
              <Achievement icon="book-open" tone="text-primary" value={all.length} label="Courses Enrolled" />
            </div>
          </Card>
          <Card className="flex flex-col gap-3.5">
            <CardHeader title="Upcoming Activities" href="/calendar" size="md" />
            {schedule.length === 0 ? (
              <p className="text-[13px] text-muted">No upcoming activities.</p>
            ) : (
              schedule.map((s) => <ScheduleRow key={`${s.kind}-${s.id}`} item={s} />)
            )}
          </Card>
          <Card className="flex flex-col gap-3.5">
            <CardHeader title="Recommended for You" href="/courses" size="md" />
            {recommended.length === 0 && <p className="text-[13px] text-muted">You have explored every course!</p>}
            {recommended.map((c) => (
              <div key={c.id} className="flex items-center gap-3">
                <CourseThumbnail src={c.thumbnail_url} alt={c.title} scene={sceneForCategory(c.category?.slug)} className="h-12 w-16 shrink-0 rounded-md" />
                <div className="min-w-0 flex-1">
                  <p className="truncate text-[13px] font-semibold text-ink">{c.title}</p>
                  <p className="text-xs text-muted">
                    {c.modules[0]?.count ?? 0} Modules · {LEVEL_LABEL[c.level]}
                  </p>
                </div>
                <LinkButton href={`/courses/${c.slug}`} variant="outline" size="sm">
                  Start
                </LinkButton>
              </div>
            ))}
          </Card>
        </>
      }
    >
      <div className="grid gap-4 md:grid-cols-2 2xl:grid-cols-3">
        <AssignmentSummary rows={assignments} />
        <QuizSummary rows={quizzes} />
        <Card className="flex flex-col gap-3.5">
          <CardHeader title="Learning Path" href="/learning-path" size="md" />
          <PathLevels levels={levels} />
        </Card>
      </div>
      <Card className="flex flex-col gap-5">
        <Tabs
          items={[
            { label: "All", href: tabHref("all"), active: tab === "all", count: all.length },
            { label: "In Progress", href: tabHref("in_progress"), active: tab === "in_progress", count: counts.in_progress },
            { label: "Completed", href: tabHref("completed"), active: tab === "completed", count: counts.completed },
            { label: "Not Started", href: tabHref("not_started"), active: tab === "not_started", count: counts.not_started },
            { label: "Favorites", href: tabHref("favorites"), active: tab === "favorites", count: favorites },
          ]}
        />
        <FilterBar
          placeholder="Search my courses..."
          selects={[
            { name: "category", label: "All Categories", options: categories.map((c) => ({ value: c.slug, label: c.name })) },
            {
              name: "sort",
              label: "Recent Activity",
              options: [
                { value: "title", label: "Title (A–Z)" },
                { value: "progress", label: "Progress" },
              ],
            },
          ]}
        />

        {sp.q && visible.length > 0 && <SearchSummary count={visible.length} query={sp.q} clearHref={clearHref} />}

        {sp.q && visible.length === 0 ? (
          <NoResults query={sp.q} clearHref={clearHref} />
        ) : tab === "favorites" && visible.length === 0 ? (
          <EmptyState
            icon="bookmark"
            title="Belum ada course favorit"
            description="Tandai course dengan ikon bookmark agar mudah ditemukan di sini."
            className="py-12"
            action={
              <LinkButton href="/courses" variant="outline">
                Jelajahi Courses
              </LinkButton>
            }
          />
        ) : tab === "all" ? (
          sections.map((s) => {
            const rows = list.filter((e) => e.status === s.key);
            if (rows.length === 0) return null;
            return (
              <section key={s.key} className="flex flex-col gap-3">
                <div className="flex items-center justify-between">
                  <h2 className="border-l-[3px] border-primary pl-2 text-[17px] font-bold text-ink">
                    {s.title} ({rows.length})
                  </h2>
                  <Link href={tabHref(s.key)} className="text-[13px] font-medium text-primary hover:underline">
                    View All →
                  </Link>
                </div>
                <CourseGrid rows={rows.slice(0, 3)} query={sp.q} />
              </section>
            );
          })
        ) : visible.length === 0 ? (
          <EmptyState icon="book-open" title="Belum ada course di sini" description="Course dengan status ini akan muncul di sini." className="py-12" />
        ) : (
          <CourseGrid rows={visible} query={sp.q} />
        )}
      </Card>
    </PageLayout>
  );
}

function CourseGrid({ rows, query }: { rows: Enrollment[]; query?: string }) {
  return (
    <div className="grid gap-4 sm:grid-cols-2 2xl:grid-cols-3">
      {rows.map((e) => (
        <div key={e.id} className="relative">
          <CourseProgressCard
            enrollment={e}
            query={query}
            footer={
              <p className="text-[11px] text-muted">
                {e.status === "completed" && e.completed_at
                  ? `Completed on: ${formatDate(e.completed_at)}`
                  : e.last_accessed_at
                    ? `Last accessed: ${formatDate(e.last_accessed_at)}`
                    : "Not started yet"}
              </p>
            }
          />
          <form action={toggleFavorite} className="absolute right-2 top-2">
            <input type="hidden" name="enrollment_id" value={e.id} />
            <input type="hidden" name="value" value={String(!e.is_favorite)} />
            <button
              aria-label={e.is_favorite ? "Remove from favorites" : "Add to favorites"}
              className="grid size-8 place-items-center rounded-md bg-white/95 shadow-sm"
            >
              <Bookmark className={cn("size-4", e.is_favorite ? "fill-accent text-accent" : "text-ink")} />
            </button>
          </form>
        </div>
      ))}
    </div>
  );
}

function Achievement({ icon, tone, value, label }: { icon: LibIconName; tone: string; value: React.ReactNode; label: string }) {
  return (
    <div className="flex flex-col gap-1.5 rounded-lg border border-line p-2.5">
      <LibIcon name={icon} size={20} className={tone} />
      <p className="text-base font-bold text-ink">{value}</p>
      <p className="text-[11px] leading-tight text-muted">{label}</p>
    </div>
  );
}
