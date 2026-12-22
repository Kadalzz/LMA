import Link from "next/link";
import { Badge, type BadgeVariant } from "@/components/ui/Badge";
import { Card, CardHeader } from "@/components/ui/Card";
import { ASSIGNMENT_STATUS, daysLeft, type AssignmentRow } from "@/lib/data/assignments";
import type { QuizRow } from "@/lib/data/quizzes";

interface Item {
  id: string;
  href: string;
  title: string;
  course?: string;
  note: string;
  badge: string;
  tone: BadgeVariant;
}

const QUIZ_LABEL = { not_started: "Belum", in_progress: "Lanjut", overdue: "Lewat", completed: "Selesai" } as const;
const QUIZ_TONE = { not_started: "blue", in_progress: "yellow", overdue: "red", completed: "green" } as const;

function SummaryCard({ title, href, stats, items, empty }: { title: string; href: string; stats: string; items: Item[]; empty: string }) {
  return (
    <Card className="flex flex-col gap-3">
      <CardHeader title={title} href={href} size="md" />
      <p className="text-xs text-muted">{stats}</p>
      {items.length === 0 && <p className="rounded-lg bg-canvas px-3 py-4 text-center text-[13px] text-muted">{empty}</p>}
      {items.map((i) => (
        <Link key={i.id} href={i.href} className="flex items-center gap-3 rounded-lg border border-line px-3 py-2.5 transition-colors hover:border-primary hover:bg-canvas">
          <span className="min-w-0 flex-1">
            <span className="block truncate text-[13px] font-semibold text-ink">{i.title}</span>
            <span className="block truncate text-xs text-muted">{[i.course, i.note].filter(Boolean).join(" · ")}</span>
          </span>
          <Badge variant={i.tone}>{i.badge}</Badge>
        </Link>
      ))}
    </Card>
  );
}

export function AssignmentSummary({ rows }: { rows: AssignmentRow[] }) {
  const open = rows.filter((r) => ["todo", "in_progress", "overdue"].includes(r.state));
  const items = open.slice(0, 3).map((r) => ({
    id: r.id,
    href: `/assignments/${r.id}`,
    title: r.title,
    course: r.course?.title,
    note: r.due_at ? daysLeft(r.due_at) : "Tanpa tenggat",
    badge: ASSIGNMENT_STATUS[r.state].label,
    tone: ASSIGNMENT_STATUS[r.state].variant,
  }));
  const done = rows.filter((r) => r.state === "submitted" || r.state === "graded").length;
  return <SummaryCard title="Assignments" href="/assignments" stats={`${open.length} perlu dikerjakan · ${done} sudah dikumpulkan`} items={items} empty="Tidak ada tugas yang menunggu." />;
}

export function QuizSummary({ rows }: { rows: QuizRow[] }) {
  const open = rows.filter((r) => r.state !== "completed");
  const items = open.slice(0, 3).map((r) => ({
    id: r.id,
    href: `/quizzes/${r.id}`,
    title: r.title,
    course: r.course?.title,
    note: `${r.time_limit_minutes} menit`,
    badge: QUIZ_LABEL[r.state],
    tone: QUIZ_TONE[r.state],
  }));
  return <SummaryCard title="Quizzes" href="/quizzes" stats={`${open.length} belum dikerjakan · ${rows.length - open.length} selesai`} items={items} empty="Semua quiz sudah selesai." />;
}
