import { Clock, Layers, Users } from "lucide-react";
import { Badge, categoryVariant } from "@/components/ui/Badge";
import { LinkButton } from "@/components/ui/Button";
import { CourseThumbnail, sceneForCategory } from "@/components/ui/CourseThumbnail";
import { Avatar } from "@/components/ui/Avatar";
import { Highlight } from "@/components/ui/EmptyState";
import { LEVEL_LABEL, type CatalogCourse } from "@/lib/types";
import { formatDuration } from "@/lib/utils";

export function levelVariant(level: string) {
  return level === "beginner" ? "green" : level === "advanced" ? "purple" : level === "all_level" ? "gray" : "blue";
}

export function CatalogCard({ course, enrolled, query }: { course: CatalogCourse; enrolled?: number; query?: string }) {
  return (
    <div className="flex flex-col overflow-hidden rounded-xl border border-line bg-white">
      <div className="relative h-[130px]">
        <CourseThumbnail
          src={course.thumbnail_url}
          alt={course.title}
          scene={sceneForCategory(course.category?.slug)}
          className="size-full"
        />
        {course.is_featured ? (
          <span className="absolute right-2.5 top-2.5 rounded-md bg-[#fcd34d] px-2 py-1 text-[11px] font-semibold text-ink">★ Featured</span>
        ) : (
          course.category && (
            <span className="absolute right-2.5 top-2.5 rounded-md bg-primary px-2 py-1 text-[11px] font-semibold text-white">
              {course.category.name.split(" ")[0]}
            </span>
          )
        )}
      </div>
      <div className="flex flex-1 flex-col gap-2 p-3.5">
        <p className="line-clamp-2 text-[15px] font-bold leading-[19px] text-ink">
          <Highlight text={course.title} query={query} />
        </p>
        {course.description && (
          <p className="line-clamp-2 text-xs text-muted">
            <Highlight text={course.description} query={query} />
          </p>
        )}
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted">
          <span className="flex items-center gap-1">
            <Layers className="size-3.5" /> {course.modules[0]?.count ?? 0} Modules
          </span>
          <span className="flex items-center gap-1">
            <Clock className="size-3.5" /> {formatDuration(course.duration_minutes)}
          </span>
          <Badge variant={levelVariant(course.level)} className="ml-auto">
            {LEVEL_LABEL[course.level]}
          </Badge>
        </div>
        <div className="mt-auto flex items-center justify-between gap-2 pt-1">
          <span className="flex min-w-0 items-center gap-2">
            <Avatar name={course.instructor?.full_name ?? "LMA"} className="size-6 text-[10px]" />
            <span className="truncate text-xs font-medium text-ink">{course.instructor?.full_name ?? "LMA Academy"}</span>
          </span>
          {enrolled !== undefined && (
            <span className="flex shrink-0 items-center gap-1 text-xs text-muted">
              <Users className="size-3.5" /> {enrolled}
            </span>
          )}
        </div>
        <LinkButton href={`/courses/${course.slug}`} className="mt-1 w-full">
          View Course
        </LinkButton>
      </div>
    </div>
  );
}

export function CategoryBadge({ name }: { name?: string | null }) {
  if (!name) return null;
  return <Badge variant={categoryVariant(name)}>{name}</Badge>;
}
