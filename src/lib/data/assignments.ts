import { createClient } from "@/lib/supabase/server";
import { idsOrNone } from "@/lib/utils";

export type AssignmentStatus = "todo" | "in_progress" | "submitted" | "graded" | "overdue";

export interface AssignmentRow {
  id: string;
  title: string;
  description: string | null;
  type: "individual" | "group";
  due_at: string | null;
  max_score: number;
  course: { id: string; title: string; slug: string; thumbnail_url: string | null; category: { slug: string } | null } | null;
  submission: {
    id: string;
    status: "in_progress" | "submitted" | "graded";
    score: number | null;
    feedback: string | null;
    file_url: string | null;
    note: string | null;
    submitted_at: string | null;
    graded_at: string | null;
  } | null;
  state: AssignmentStatus;
}

export const ASSIGNMENT_STATUS: Record<AssignmentStatus, { label: string; variant: "red" | "blue" | "yellow" | "green" | "gray" }> = {
  todo: { label: "To Do", variant: "red" },
  in_progress: { label: "In Progress", variant: "blue" },
  submitted: { label: "Submitted", variant: "yellow" },
  graded: { label: "Graded", variant: "green" },
  overdue: { label: "Overdue", variant: "red" },
};

export function assignmentState(due: string | null, sub: AssignmentRow["submission"]): AssignmentStatus {
  if (sub?.status === "graded") return "graded";
  if (sub?.status === "submitted") return "submitted";
  if (due && new Date(due).getTime() < Date.now()) return "overdue";
  if (sub?.status === "in_progress") return "in_progress";
  return "todo";
}

export async function getMyAssignments(userId: string, courseIds: string[]) {
  const supabase = await createClient();
  const { data } = await supabase
    .from("assignments")
    .select("id, title, description, type, due_at, max_score, course:courses(id, title, slug, thumbnail_url, category:categories(slug))")
    .in("course_id", idsOrNone(courseIds))
    .order("due_at", { ascending: true, nullsFirst: false });
  const rows = (data ?? []) as unknown as Omit<AssignmentRow, "submission" | "state">[];
  const { data: subs } = await supabase
    .from("assignment_submissions")
    .select("id, assignment_id, status, score, feedback, file_url, note, submitted_at, graded_at")
    .eq("user_id", userId)
    .in("assignment_id", idsOrNone(rows.map((r) => r.id)));
  const byId = new Map((subs ?? []).map((s) => [s.assignment_id, s]));
  return rows.map((r) => {
    const submission = (byId.get(r.id) ?? null) as AssignmentRow["submission"];
    return { ...r, submission, state: assignmentState(r.due_at, submission) } as AssignmentRow;
  });
}

export function daysLeft(due: string) {
  const days = Math.ceil((new Date(due).getTime() - Date.now()) / 86400000);
  if (days < 0) return `${Math.abs(days)} days overdue`;
  if (days === 0) return "Due today";
  return `${days} day${days === 1 ? "" : "s"} left`;
}
