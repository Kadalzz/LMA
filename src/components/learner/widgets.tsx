import { LinkButton } from "@/components/ui/Button";
import { Highlight } from "@/components/ui/EmptyState";
import { CourseThumbnail, sceneForCategory } from "@/components/ui/CourseThumbnail";
import { Icon } from "@/components/ui/Icon";
import { ProgressBar } from "@/components/ui/ProgressBar";
import type { PathLevelProgress, ScheduleItem } from "@/lib/data/learner";
import { levelState } from "@/lib/data/learner";
import { PATH_LEVEL_LABEL, type Enrollment, type EnrollmentStatus } from "@/lib/types";
import { cn, formatDate, formatDuration, formatTime } from "@/lib/utils";

const ICONS = "/figma/icons";

export const ENROLLMENT_STATUS: Record<
  EnrollmentStatus,
  { label: string; badge: string; action: string; variant: "primary" | "outline" }
> = {
  in_progress: { label: "IN PROGRESS", badge: "bg-primary", action: "Continue", variant: "primary" },
  not_started: { label: "NOT STARTED", badge: "bg-[#4b5563]", action: "Start", variant: "outline" },
  completed: { label: "COMPLETED", badge: "bg-success", action: "Review", variant: "outline" },
};

export const dayKey = (iso: string) => new Date(iso).toLocaleDateString("en-CA", { timeZone: "Asia/Jakarta" });

export function CourseProgressCard({ enrollment, footer, query }: { enrollment: Enrollment; footer?: React.ReactNode; query?: string }) {
  const c = enrollment.course!;
  const s = ENROLLMENT_STATUS[enrollment.status];
  const pct = Math.round(Number(enrollment.progress_percent));
  return (
    <div className="flex flex-col gap-2 overflow-hidden rounded-[10px] border border-line bg-white pb-3">
      <div className="relative h-[84px]">
        <CourseThumbnail src={c.thumbnail_url} alt={c.title} scene={sceneForCategory(c.category?.slug)} className="size-full" />
        <span className={cn("absolute left-2.5 top-[62px] rounded px-2.5 py-1 text-[10px] font-semibold text-white", s.badge)}>
          {s.label}
        </span>
      </div>
      <div className="flex flex-1 flex-col gap-2 px-3">
        <p className="line-clamp-2 text-[15px] font-bold leading-[19px] text-ink">
          <Highlight text={c.title} query={query} />
        </p>
        <p className="whitespace-pre text-xs text-muted">
          {`${c.modules[0]?.count ?? 0} Modules  |  ${formatDuration(c.duration_minutes)}`}
        </p>
        <div className="mt-auto flex items-center gap-2.5">
          <ProgressBar value={pct} className="flex-1" />
          <span className="text-xs font-medium text-ink">{pct}%</span>
        </div>
        {footer}
        <LinkButton href={`/courses/${c.slug}`} variant={s.variant} className="w-full">
          {s.action}
        </LinkButton>
      </div>
    </div>
  );
}

export function PathLevels({ levels }: { levels: PathLevelProgress[] }) {
  if (levels.length === 0) return <p className="text-[13px] text-muted">No learning path available yet.</p>;
  return (
    <>
      {levels.map((l, i) => {
        const state = levelState(levels, i);
        const status =
          state === "done"
            ? { text: `Completed (${l.done}/${l.total})`, color: "text-success" }
            : state === "active"
              ? { text: `In Progress (${l.done}/${l.total})`, color: "text-primary" }
              : { text: `Locked (${l.done}/${l.total})`, color: "text-muted" };
        return (
          <div key={l.level} className="flex items-center gap-3">
            <LevelBullet state={state} index={i + 1} />
            <div className="flex flex-col gap-0.5">
              <p className="whitespace-pre text-[13px] font-semibold text-ink">{`${i + 1}   ${PATH_LEVEL_LABEL[l.level]}`}</p>
              <p className={cn("text-xs", status.color)}>{status.text}</p>
            </div>
          </div>
        );
      })}
    </>
  );
}

export function LevelBullet({ state, index }: { state: "done" | "active" | "locked"; index: number }) {
  if (state === "done")
    return (
      <span className="grid size-[26px] shrink-0 place-items-center rounded-full bg-success">
        <Icon src={`${ICONS}/path-check.svg`} size={13} />
      </span>
    );
  if (state === "active")
    return (
      <span className="grid size-[26px] shrink-0 place-items-center rounded-full bg-primary text-[13px] font-bold text-white">
        {index}
      </span>
    );
  return (
    <span className="grid size-[26px] shrink-0 place-items-center rounded-full bg-canvas">
      <Icon src={`${ICONS}/path-lock.svg`} size={13} />
    </span>
  );
}

const SCHEDULE = {
  live: { prefix: "Live Session", icon: "schedule-live", box: "bg-primary", action: "Join", variant: "primary" },
  assignment: { prefix: "Assignment", icon: "schedule-assignment", box: "bg-success-light", action: "Open", variant: "soft" },
  quiz: { prefix: "Quiz", icon: "schedule-quiz", box: "bg-primary", action: "Open", variant: "soft" },
  event: { prefix: "Event", icon: "schedule-assignment", box: "bg-success-light", action: "View", variant: "soft" },
} as const;

export function scheduleSubtitle(item: ScheduleItem) {
  if (item.kind === "assignment" || item.kind === "quiz") return `Due: ${formatDate(item.date)}`;
  const weekday = new Date(item.date).toLocaleDateString("en-GB", { weekday: "short", timeZone: "Asia/Jakarta" });
  return `${weekday}, ${formatDate(item.date)}  |  ${formatTime(item.date)}${item.end ? ` - ${formatTime(item.end)}` : ""}`;
}

export function ScheduleRow({ item }: { item: ScheduleItem }) {
  const k = SCHEDULE[item.kind];
  return (
    <div className="flex items-center gap-3 border-l-[3px] border-accent py-0.5 pl-2 pr-2.5">
      <span className={cn("grid size-[34px] shrink-0 place-items-center rounded-lg", k.box)}>
        <Icon src={`${ICONS}/${k.icon}.svg`} size={17} />
      </span>
      <div className="flex min-w-0 flex-1 flex-col gap-1">
        <p className="text-[13px] font-semibold text-ink">
          {k.prefix}: {item.title}
        </p>
        <p className="whitespace-pre-wrap text-xs text-muted">{scheduleSubtitle(item)}</p>
      </div>
      <LinkButton href={item.href} variant={k.variant} className="shrink-0">
        {k.action}
      </LinkButton>
    </div>
  );
}

export function Legend({ dot, label, count, unit = "courses" }: { dot: string; label: string; count: number; unit?: string }) {
  return (
    <li className="flex items-center gap-2">
      <Icon src={`${ICONS}/${dot}.svg`} size={12} />
      <span className="text-[13px] font-medium text-ink">{label}</span>
      <span className="text-xs text-muted">
        {count} {unit}
      </span>
    </li>
  );
}
