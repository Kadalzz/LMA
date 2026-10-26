import type { Metadata } from "next";
import { CalendarClock, CheckCircle2, ClipboardList, Hourglass, PlayCircle, Star, User, Users } from "lucide-react";
import { MiniCalendar } from "@/components/learner/MiniCalendar";
import { dayKey } from "@/components/learner/widgets";
import { Badge } from "@/components/ui/Badge";
import { LinkButton } from "@/components/ui/Button";
import { Card, CardHeader } from "@/components/ui/Card";
import { CourseThumbnail, sceneForCategory } from "@/components/ui/CourseThumbnail";
import { EmptyState } from "@/components/ui/EmptyState";
import { FilterBar } from "@/components/ui/FilterBar";
import { PageHeader, PageLayout } from "@/components/ui/PageHeader";
import { Table, Td, Th } from "@/components/ui/Table";
import { Tabs } from "@/components/ui/Tabs";
import { requireUser } from "@/lib/auth";
import { ASSIGNMENT_STATUS, daysLeft, getMyAssignments, type AssignmentStatus } from "@/lib/data/assignments";
import { courseIdsOf, getEnrollments } from "@/lib/data/learner";
import { cn, formatDate, formatTime } from "@/lib/utils";

export const metadata: Metadata = { title: "Assignments" };

type Tab = "all" | "todo" | "in_progress" | "submitted" | "graded";

export default async function AssignmentsPage({
  searchParams,
}: {
  searchParams: Promise<{ tab?: Tab; q?: string; course?: string; type?: string; sort?: string }>;
}) {
  const sp = await searchParams;
  const tab: Tab = sp.tab ?? "all";
  const { user } = await requireUser();
  const enrollments = await getEnrollments(user.id);
  const rows = await getMyAssignments(user.id, courseIdsOf(enrollments));

  const count = (s: AssignmentStatus) => rows.filter((r) => r.state === s).length;
  const q = sp.q?.toLowerCase();
  let list = rows.filter(
    (r) =>
      (tab === "all" || r.state === tab || (tab === "todo" && r.state === "overdue")) &&
      (!q || r.title.toLowerCase().includes(q)) &&
      (!sp.course || r.course?.id === sp.course) &&
      (!sp.type || r.type === sp.type),
  );
  if (sp.sort === "latest") list = [...list].reverse();

  const tabHref = (t: Tab) => (t === "all" ? "/assignments" : `/assignments?tab=${t}`);
  const upcoming = rows.filter((r) => r.due_at && (r.state === "todo" || r.state === "in_progress")).slice(0, 4);

  return (
    <PageLayout
      header={<PageHeader title="Assignments" description="View and manage your assignments. Submit your work and track your progress." />}
      aside={
        <>
          <Card className="flex flex-col gap-3.5">
            <CardHeader title="Assignment Summary" size="md" />
            <div className="grid grid-cols-2 gap-2.5">
              <Summary icon={<ClipboardList className="size-5 text-purple" />} value={rows.length} label="Total Assignments" />
              <Summary icon={<Hourglass className="size-5 text-danger" />} value={count("todo")} label="To Do" />
              <Summary icon={<PlayCircle className="size-5 text-primary" />} value={count("in_progress")} label="In Progress" />
              <Summary icon={<CheckCircle2 className="size-5 text-success" />} value={count("submitted")} label="Submitted" />
              <Summary icon={<Star className="size-5 text-accent" />} value={count("graded")} label="Graded" />
              <Summary icon={<CalendarClock className="size-5 text-danger" />} value={count("overdue")} label="Overdue" />
            </div>
          </Card>
          <Card className="flex flex-col gap-3.5">
            <CardHeader title="Calendar" href="/calendar" size="md" />
            <MiniCalendar eventDates={rows.filter((r) => r.due_at).map((r) => dayKey(r.due_at!))} />
          </Card>
          <Card className="flex flex-col gap-3">
            <CardHeader title="Upcoming Deadlines" size="md" />
            {upcoming.length === 0 && <p className="text-[13px] text-muted">No upcoming deadlines.</p>}
            {upcoming.map((r) => (
              <a key={r.id} href={`/assignments/${r.id}`} className="flex items-center gap-3 rounded-lg p-1 hover:bg-canvas">
                <span className="grid size-9 shrink-0 place-items-center rounded-lg bg-danger-light">
                  <ClipboardList className="size-4 text-danger" />
                </span>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-[13px] font-semibold text-ink">{r.title}</p>
                  <p className="truncate text-xs text-muted">{r.course?.title}</p>
                </div>
                <Badge variant="red">{daysLeft(r.due_at!)}</Badge>
              </a>
            ))}
          </Card>
        </>
      }
    >
      <Card className="flex flex-col gap-4">
        <Tabs
          items={[
            { label: "All", href: tabHref("all"), active: tab === "all", count: rows.length },
            { label: "To Do", href: tabHref("todo"), active: tab === "todo", count: count("todo") + count("overdue") },
            { label: "In Progress", href: tabHref("in_progress"), active: tab === "in_progress", count: count("in_progress") },
            { label: "Submitted", href: tabHref("submitted"), active: tab === "submitted", count: count("submitted") },
            { label: "Graded", href: tabHref("graded"), active: tab === "graded", count: count("graded") },
          ]}
        />
        <FilterBar
          placeholder="Search assignments..."
          selects={[
            { name: "course", label: "All Courses", options: enrollments.map((e) => ({ value: e.course!.id, label: e.course!.title })) },
            { name: "type", label: "All Types", options: [{ value: "individual", label: "Individual" }, { value: "group", label: "Group" }] },
            { name: "sort", label: "Due Date (Nearest)", options: [{ value: "latest", label: "Due Date (Latest)" }] },
          ]}
        />
        {list.length === 0 ? (
          <EmptyState
            title="No assignments found"
            description={enrollments.length === 0 ? "Enroll in a course to receive assignments." : "Try another tab or filter."}
          />
        ) : (
          <Table>
            <thead>
              <tr>
                <Th>Assignment</Th>
                <Th>Course</Th>
                <Th>Type</Th>
                <Th>Due Date</Th>
                <Th>Status</Th>
                <Th className="text-center">Action</Th>
              </tr>
            </thead>
            <tbody>
              {list.map((r) => {
                const st = ASSIGNMENT_STATUS[r.state];
                return (
                  <tr key={r.id}>
                    <Td>
                      <div className="flex items-center gap-3">
                        <CourseThumbnail src={r.course?.thumbnail_url ?? null} alt={r.title} scene={sceneForCategory(r.course?.category?.slug)} className="h-11 w-16 shrink-0 rounded-md" />
                        <div className="min-w-0">
                          <p className="font-semibold text-ink">{r.title}</p>
                          {r.description && <p className="line-clamp-1 text-xs text-muted">{r.description}</p>}
                        </div>
                      </div>
                    </Td>
                    <Td>
                      <span className="border-l-[3px] border-primary pl-2">{r.course?.title}</span>
                    </Td>
                    <Td>
                      <span className="inline-flex items-center gap-1 rounded-md bg-canvas px-2 py-1 text-xs">
                        {r.type === "group" ? <Users className="size-3.5" /> : <User className="size-3.5" />}
                        {r.type === "group" ? "Group" : "Individual"}
                      </span>
                    </Td>
                    <Td>
                      {r.due_at ? (
                        <span className={cn(r.state === "overdue" || r.state === "todo" ? "text-danger" : "text-ink")}>
                          {formatDate(r.due_at)}
                          <br />
                          <span className="text-xs">{formatTime(r.due_at)}</span>
                        </span>
                      ) : (
                        "-"
                      )}
                    </Td>
                    <Td>
                      <Badge variant={st.variant}>{st.label}</Badge>
                      {r.state === "graded" && (
                        <p className="mt-1 text-xs text-muted">
                          {r.submission?.score} / {r.max_score}
                        </p>
                      )}
                    </Td>
                    <Td className="text-center">
                      <LinkButton href={`/assignments/${r.id}`} variant={r.state === "in_progress" ? "primary" : "outline"} size="sm" className="min-w-24">
                        {r.state === "graded" ? "View Feedback" : r.state === "in_progress" ? "Continue" : "View"}
                      </LinkButton>
                    </Td>
                  </tr>
                );
              })}
            </tbody>
          </Table>
        )}
      </Card>
    </PageLayout>
  );
}

function Summary({ icon, value, label }: { icon: React.ReactNode; value: number; label: string }) {
  return (
    <div className="flex items-center gap-2.5 rounded-lg border border-line p-2.5">
      {icon}
      <div>
        <p className="text-lg font-bold text-ink">{value}</p>
        <p className="text-[11px] text-muted">{label}</p>
      </div>
    </div>
  );
}
