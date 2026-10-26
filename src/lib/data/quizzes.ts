import { createClient } from "@/lib/supabase/server";
import { idsOrNone } from "@/lib/utils";

export type QuizState = "not_started" | "in_progress" | "completed" | "overdue";

export interface Attempt {
  id: string;
  quiz_id: string;
  answers: Record<string, number>;
  score: number | null;
  passed: boolean | null;
  started_at: string;
  submitted_at: string | null;
}

export interface QuizRow {
  id: string;
  title: string;
  description: string | null;
  time_limit_minutes: number;
  passing_score: number;
  due_at: string | null;
  course: { id: string; title: string; thumbnail_url: string | null; category: { name: string; slug: string } | null } | null;
  questions: { count: number }[];
  attempts: Attempt[];
  best: Attempt | null;
  open: Attempt | null;
  state: QuizState;
}

export async function getMyQuizzes(userId: string, courseIds: string[]) {
  const supabase = await createClient();
  const { data } = await supabase
    .from("quizzes")
    .select("id, title, description, time_limit_minutes, passing_score, due_at, course:courses(id, title, thumbnail_url, category:categories(name, slug)), questions:quiz_questions(count)")
    .in("course_id", idsOrNone(courseIds))
    .order("due_at", { ascending: true, nullsFirst: false });
  const quizzes = (data ?? []) as unknown as Omit<QuizRow, "attempts" | "best" | "open" | "state">[];
  const { data: attempts } = await supabase
    .from("quiz_attempts")
    .select("id, quiz_id, answers, score, passed, started_at, submitted_at")
    .eq("user_id", userId)
    .in("quiz_id", idsOrNone(quizzes.map((q) => q.id)))
    .order("started_at", { ascending: false });
  const all = (attempts ?? []) as Attempt[];
  return quizzes.map((q) => {
    const mine = all.filter((a) => a.quiz_id === q.id);
    const submitted = mine.filter((a) => a.submitted_at);
    const best = submitted.reduce<Attempt | null>((b, a) => (!b || Number(a.score) > Number(b.score) ? a : b), null);
    const open = mine.find((a) => !a.submitted_at) ?? null;
    const state: QuizState = best
      ? "completed"
      : open
        ? "in_progress"
        : q.due_at && new Date(q.due_at).getTime() < Date.now()
          ? "overdue"
          : "not_started";
    return { ...q, attempts: mine, best, open, state } as QuizRow;
  });
}
