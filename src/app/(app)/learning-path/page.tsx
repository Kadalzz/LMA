import type { Metadata } from "next";
import { LinkButton } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { CourseThumbnail, sceneForCategory } from "@/components/ui/CourseThumbnail";
import { EmptyPanel } from "@/components/ui/EmptyState";
import { PageHeader, PageLayout } from "@/components/ui/PageHeader";
import { ProgressBar } from "@/components/ui/ProgressBar";
import { CategoryBadge } from "@/components/course/CatalogCard";
import { requireUser } from "@/lib/auth";
import { getEnrollments } from "@/lib/data/learner";
import { getPaths, pathProgress } from "@/lib/data/paths";
import { formatDuration } from "@/lib/utils";

export const metadata: Metadata = { title: "Learning Path" };

export default async function LearningPathsPage() {
  const { user } = await requireUser();
  const [paths, enrollments] = await Promise.all([getPaths(), getEnrollments(user.id)]);
  const status = new Map(enrollments.map((e) => [e.course!.id, { status: e.status, progress: Number(e.progress_percent) }]));

  const header = <PageHeader title="Learning Path" description="Structured learning journey to build your skills step by step." plain />;

  if (paths.length === 0) {
    return (
      <div className="flex min-h-[calc(100vh-112px)] flex-col gap-4">
        {header}
        <EmptyPanel
          icon="route"
          title="Belum ada learning path"
          description="Learning path yang ditetapkan untukmu akan tampil di sini."
          action={
            <LinkButton href="/courses" variant="outline">
              Lihat Courses
            </LinkButton>
          }
        />
      </div>
    );
  }

  return (
    <PageLayout header={header}>
      <div className="grid gap-4 lg:grid-cols-2">
        {paths.map((p) => {
          const prog = pathProgress(p, status);
          const minutes = p.courses.reduce((s, c) => s + c.course.duration_minutes, 0);
          return (
            <Card key={p.id} className="flex flex-col gap-4 sm:flex-row">
              <CourseThumbnail
                src={p.thumbnail_url}
                alt={p.title}
                scene={sceneForCategory(p.category?.slug)}
                className="h-36 w-full shrink-0 rounded-xl sm:w-48"
              />
              <div className="flex min-w-0 flex-1 flex-col gap-2">
                <CategoryBadge name={p.category?.name} />
                <p className="text-lg font-bold text-ink">{p.title}</p>
                {p.description && <p className="line-clamp-2 text-[13px] text-muted">{p.description}</p>}
                <p className="text-xs text-muted">
                  {p.courses.length} courses · {formatDuration(minutes)} · {prog.levels.length} levels
                </p>
                <div className="flex items-center gap-2.5">
                  <ProgressBar value={prog.pct} className="flex-1" />
                  <span className="text-xs font-medium">{Math.round(prog.pct)}%</span>
                </div>
                <LinkButton href={`/learning-path/${p.slug}`} className="mt-auto self-start">
                  {prog.pct > 0 ? "Continue" : "View Path"}
                </LinkButton>
              </div>
            </Card>
          );
        })}
      </div>
    </PageLayout>
  );
}
