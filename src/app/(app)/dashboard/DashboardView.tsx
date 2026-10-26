import Link from "next/link";
import { ShieldAlert } from "lucide-react";
import { LinkButton } from "@/components/ui/Button";
import { Card, CardHeader } from "@/components/ui/Card";
import { EmptyState } from "@/components/ui/EmptyState";
import { Icon } from "@/components/ui/Icon";
import { LogoMark } from "@/components/ui/Logo";
import { Donut, ProgressBar } from "@/components/ui/ProgressBar";
import { CourseProgressCard, Legend, PathLevels, ScheduleRow, dayKey } from "@/components/learner/widgets";
import { MiniCalendar } from "@/components/learner/MiniCalendar";
import type { PathLevelProgress, ScheduleItem } from "@/lib/data/learner";
import { StatCard } from "@/components/ui/StatCard";
import type { Announcement, Enrollment, EnrollmentStatus } from "@/lib/types";
import { cn, formatDate, formatDuration } from "@/lib/utils";

const ICONS = "/figma/icons";

export interface DashboardData {
  denied?: boolean;
  enrollments: Enrollment[];
  counts: Record<EnrollmentStatus, number>;
  overall: number;
  totalMinutes: number;
  monthMinutes: number;
  certificateCount: number;
  levels: PathLevelProgress[];
  schedule: ScheduleItem[];
  announcements: Announcement[];
}

export function DashboardView({
  denied,
  enrollments,
  counts,
  overall,
  totalMinutes,
  monthMinutes,
  certificateCount,
  levels,
  schedule,
  announcements,
}: DashboardData) {
  return (
    <div className="flex flex-col gap-4 xl:flex-row">
      <div className="flex min-w-0 flex-1 flex-col gap-4">
        {denied && (
          <p className="flex items-center gap-2 rounded-lg bg-danger-light px-4 py-3 text-sm font-medium text-danger">
            <ShieldAlert className="size-4" /> Kamu tidak punya akses ke halaman tersebut.
          </p>
        )}

        <WelcomeBanner />

        <section className="grid gap-3.5 sm:grid-cols-2 2xl:flex">
          <StatCard icon={`${ICONS}/stat-enrolled.svg`} value={enrollments.length} label="Enrolled Courses" caption="Continue your learning journey" />
          <StatCard icon={`${ICONS}/stat-completed.svg`} value={counts.completed} label="Completed Courses" caption="Keep up the great work!" tone="success" />
          <StatCard
            icon={`${ICONS}/stat-time.svg`}
            value={formatDuration(totalMinutes)}
            label="Total Learning Time"
            caption={`This month: ${formatDuration(monthMinutes)}`}
            tone="accent"
          />
          <StatCard icon={`${ICONS}/stat-certificates.svg`} value={certificateCount} label="Certificates Earned" caption="View your achievements" tone="purple" />
        </section>

        <div className="flex flex-col gap-4 lg:flex-row">
          <Card className="flex min-w-0 flex-1 flex-col gap-[18px]">
            <CardHeader title="My Learning Progress" href="/my-learning" />
            <div className="flex flex-col items-center gap-6 sm:flex-row">
              <Donut value={overall} />
              <div className="flex w-full min-w-0 flex-1 flex-col gap-2">
                <p className="text-[15px] font-semibold text-ink">Overall Progress</p>
                <p className="text-sm text-muted">
                  {counts.completed} of {enrollments.length} courses completed
                </p>
                <div className="flex">
                  <ProgressBar value={overall} tone="primary" className="flex-1" />
                  <ProgressBar
                    value={enrollments.length ? (counts.completed / enrollments.length) * 100 : 0}
                    className="w-[90px] shrink-0"
                  />
                </div>
              </div>
              <ul className="flex shrink-0 flex-col gap-3">
                <Legend dot="dot-primary" label="In Progress" count={counts.in_progress} />
                <Legend dot="dot-success" label="Completed" count={counts.completed} />
                <Legend dot="dot-muted" label="Not Started" count={counts.not_started} />
              </ul>
            </div>
          </Card>

          <Card className="flex flex-col gap-3.5 lg:w-[300px] lg:shrink-0">
            <CardHeader title="Learning Path" href="/learning-path" />
            <PathLevels levels={levels} />
          </Card>
        </div>

        <Card className="flex flex-col gap-4">
          <CardHeader title="Continue Learning" href="/my-learning" />
          {enrollments.length === 0 ? (
            <EmptyState
              title="You haven't enrolled in any course yet"
              description="Browse the course catalog and enroll to start learning."
              action={<LinkButton href="/courses">Browse Courses</LinkButton>}
            />
          ) : (
            <div className="grid gap-4 sm:grid-cols-2 2xl:grid-cols-4">
              {enrollments.slice(0, 4).map((e) => (
                <CourseProgressCard key={e.id} enrollment={e} />
              ))}
            </div>
          )}
        </Card>
      </div>

      <aside className="flex flex-col gap-4 xl:w-[300px] xl:shrink-0">
        <Card className="flex flex-col gap-3.5">
          <CardHeader title="Upcoming Schedule" href="/calendar" size="md" />
          <MiniCalendar eventDates={schedule.map((s) => dayKey(s.date))} />
          {schedule.length === 0 ? (
            <p className="text-[13px] text-muted">No upcoming activities.</p>
          ) : (
            schedule.slice(0, 3).map((item) => <ScheduleRow key={`${item.kind}-${item.id}`} item={item} />)
          )}
        </Card>

        <Card className="flex flex-1 flex-col gap-4">
          <CardHeader title="Latest Announcements" size="md" />
          {announcements.length === 0 ? (
            <p className="text-[13px] text-muted">No announcements yet.</p>
          ) : (
            announcements.map((a) => <AnnouncementRow key={a.id} item={a} />)
          )}
        </Card>
      </aside>
    </div>
  );
}

function WelcomeBanner() {
  const stripes = [
    { left: 257, top: 151, rotate: "-rotate-8" },
    { left: 289, top: 177, rotate: "-rotate-6" },
    { left: 319, top: 204, rotate: "-rotate-4" },
    { left: 350, top: 230, rotate: "-rotate-2" },
  ];
  return (
    <section className="relative min-h-[268px] overflow-hidden rounded-[14px] bg-linear-to-r from-navy-dark via-[#1552b8] via-55% to-[#2f6fd6] text-white">
      {stripes.map((s) => (
        <span
          key={s.left}
          className={cn("absolute h-2 w-[700px] rounded bg-white/12", s.rotate)}
          style={{ left: s.left, top: s.top }}
        />
      ))}
      <div className="relative flex flex-col items-start gap-2.5 px-[34px] py-[26px]">
        <p className="text-sm font-semibold tracking-[1.68px]">WELCOME TO</p>
        <h1 className="text-[34px] font-bold leading-[40px] sm:text-[46px] sm:leading-[52px]">
          LMA Learning
          <br />
          Management System
        </h1>
        <p className="text-lg">Developing People, Building a Better Infrastructure</p>
        <Link
          href="/courses"
          className="flex h-11 items-center gap-2.5 rounded-[10px] bg-accent px-6 text-base font-semibold hover:bg-[#ec7f00]"
        >
          Start Learning
          <Icon src={`${ICONS}/arrow-right-white.svg`} size={18} />
        </Link>
      </div>
      <div className="absolute right-14 top-4 hidden md:block">
        <LogoMark size={129.5} />
      </div>
      <div className="absolute right-7 top-[172px] hidden border-l-2 border-white pr-3 md:block">
        <p className="text-lg font-semibold leading-5">
          Knowledge
          <br />
          Skill
          <br />
          Innovation
        </p>
        <p className="text-xs">for a Sustainable Future</p>
      </div>
    </section>
  );
}

const ANNOUNCEMENT = {
  news: { icon: "announce-megaphone", box: "bg-accent-light" },
  maintenance: { icon: "announce-document", box: "bg-primary-light" },
  achievement: { icon: "announce-award", box: "bg-warning-light" },
} as const;

function AnnouncementRow({ item }: { item: Announcement }) {
  const a = ANNOUNCEMENT[item.category] ?? ANNOUNCEMENT.news;
  return (
    <div className="flex items-start gap-3">
      <span className={cn("grid size-12 shrink-0 place-items-center rounded-full", a.box)}>
        <Icon src={`${ICONS}/${a.icon}.svg`} size={24} />
      </span>
      <div className="flex min-w-0 flex-1 flex-col gap-1">
        <div className="flex items-start justify-between gap-2">
          <p className="text-sm font-bold text-ink">{item.title}</p>
          <span className="shrink-0 text-[11px] text-muted">{formatDate(item.created_at)}</span>
        </div>
        <p className="text-[13px] leading-[19px] text-ink">{item.body}</p>
      </div>
    </div>
  );
}
