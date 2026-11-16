import type { Metadata } from "next";
import { ClipboardList, User, Users } from "lucide-react";
import { SubmissionModal } from "@/components/learner/SubmissionForm";
import { MiniCalendar } from "@/components/learner/MiniCalendar";
import { dayKey } from "@/components/learner/widgets";
import { Badge } from "@/components/ui/Badge";
import { LinkButton } from "@/components/ui/Button";
import { Card, CardHeader } from "@/components/ui/Card";
import { CourseThumbnail, sceneForCategory } from "@/components/ui/CourseThumbnail";
import { EmptyPanel, EmptyState, Highlight, NoResults, SearchSummary, clearParam } from "@/components/ui/EmptyState";
import { LibIcon, type LibIconName } from "@/components/ui/Icon";
import { FilterBar } from "@/components/ui/FilterBar";
import { PageHeader, PageLayout } from "@/components/ui/PageHeader";
import { Table, Td, Th } from "@/components/ui/Table";
import { Tabs } from "@/components/ui/Tabs";
import { requireUser } from "@/lib/auth";
import { ASSIGNMENT_STATUS, daysLeft, getMyAssignments, type AssignmentStatus } from "@/lib/data/assignments";
import { courseIdsOf, getEnrollments } from "@/lib/data/learner";
import { cn, formatDate, formatTime } from "@/lib/utils";
import { submitAssignment } from "./actions";

export const metadata: Metadata = { title: "Assignments" };

type Tab = "all" | "todo" | "in_progress" | "submitted" | "graded";

export default async function AssignmentsPage({
  searchParams,
}: {
  searchParams: Promise<{ tab?: Tab; q?: string; course?: string; type?: string; sort?: string; submit?: string }>;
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

  const header = <PageHeader title="Assignments" description="View and manage your assignments. Submit your work and track your progress." />;

  if (rows.length === 0) {
    return (
      <div className="flex min-h-[calc(100vh-112px)] flex-col gap-4">
        {header}
        <EmptyPanel
          icon="clipboard"
          title="Tidak ada tugas"
          description="Semua tugas sudah selesai. Tugas baru dari instruktur akan muncul di sini."
          action={
            <LinkButton href="/my-learning" variant="outline">
              Lihat My Learning
            </LinkButton>
          }
        />
      </div>
    );
  }

  const clearHref = clearParam("/assignments", { ...sp, submit: undefined });
  const editing = sp.submit ? rows.find((r) => r.id === sp.submit && r.state !== "graded") : undefined;
  const editingFile = editing?.submission?.file_url?.split("/").pop()?.replace(/^\d+-/, "");
  const closeHref = clearParam("/assignments", { ...sp, submit: undefined }, "submit");

  return (
    <PageLayout
      header={header}
      aside={
        <>
          <Card className="flex flex-col gap-3.5">
            <CardHeader title="Assignment Summary" size="md" />
            <div className="grid grid-cols-2 gap-2.5">
              <Summary icon="clipboard" tone="text-purple" value={rows.length} label="Total Assignments" />
              <Summary icon="reset" tone="text-danger" value={count("todo")} label="To Do" />
              <Summary icon="play" tone="text-primary" value={count("in_progress")} label="In Progress" />
              <Summary icon="check" tone="text-success" value={count("submitted")} label="Submitted" />
              <Summary icon="star" tone="text-accent" value={count("graded")} label="Graded" />
              <Summary icon="hourglass" tone="text-danger" value={count("overdue")} label="Overdue" />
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
        {sp.q && list.length > 0 && <SearchSummary count={list.length} query={sp.q} clearHref={clearHref} />}
        {list.length === 0 ? (
          sp.q ? (
            <NoResults query={sp.q} clearHref={clearHref} />
          ) : (
            <EmptyState icon="clipboard" title="Tidak ada tugas di sini" description="Coba pilih tab atau filter lain." className="py-12" />
          )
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
                          <p className="font-semibold text-navy-dark">
                            <Highlight text={r.title} query={sp.q} />
                          </p>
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
                      <LinkButton
                        href={r.state === "in_progress" ? `/assignments?${new URLSearchParams({ ...(sp.tab ? { tab: sp.tab } : {}), submit: r.id })}` : `/assignments/${r.id}`}
                        scroll={false}
                        variant={r.state === "in_progress" ? "primary" : "outline"}
                        size="sm"
                        className="min-w-24"
                      >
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
      {editing && (
        <SubmissionModal
          action={submitAssignment}
          assignmentId={editing.id}
          back="/assignments"
          current={editingFile ? { name: editingFile, meta: editing.submission?.submitted_at ? `Diunggah ${formatDate(editing.submission.submitted_at)}` : "Draft tersimpan" } : null}
          note={editing.submission?.note}
          editing={editing.state === "submitted"}
          subtitle={`${editing.title}${editing.due_at ? ` · Due ${formatDate(editing.due_at)} ${formatTime(editing.due_at)}` : ""}`}
          closeHref={closeHref}
        />
      )}
    </PageLayout>
  );
}

function Summary({ icon, tone, value, label }: { icon: LibIconName; tone: string; value: number; label: string }) {
  return (
    <div className="flex flex-col gap-1.5 rounded-lg border border-line p-2.5">
      <LibIcon name={icon} size={20} className={tone} />
      <p className="text-lg font-bold text-ink">{value}</p>
      <p className="text-[11px] text-muted">{label}</p>
    </div>
  );
}
