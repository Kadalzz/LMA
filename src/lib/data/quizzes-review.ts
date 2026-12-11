import "server-only";
import { createClient } from "@/lib/supabase/server";

export async function getAttemptReview(quizId: string, attemptId: string, userId: string) {
  const supabase = await createClient();
  const [{ data: quiz }, { data: attempt }, { data: questions }, { data: keys }, { data: attempts }] = await Promise.all([
    supabase.from("quizzes").select("id, title, kind, passing_score, course:courses(slug)").eq("id", quizId).maybeSingle(),
    supabase.from("quiz_attempts").select("id, answers, score, passed, started_at, submitted_at").eq("id", attemptId).maybeSingle(),
    supabase.from("quiz_questions").select("id, question, options, position").eq("quiz_id", quizId).order("position"),
    supabase.rpc("get_quiz_review", { p_attempt: attemptId }),
    supabase.from("quiz_attempts").select("id, score, passed, started_at, submitted_at").eq("quiz_id", quizId).eq("user_id", userId).not("submitted_at", "is", null).order("started_at"),
  ]);
  if (!quiz || !attempt) return null;
  const answers = (attempt.answers ?? {}) as Record<string, number>;
  const correct = new Map(((keys ?? []) as { question_id: string; correct_option: number }[]).map((k) => [k.question_id, k.correct_option]));
  const items = (questions ?? []).map((q, i) => ({
    no: i + 1,
    id: q.id,
    question: q.question,
    options: (q.options ?? []) as string[],
    mine: answers[q.id] as number | undefined,
    key: correct.get(q.id),
    ok: answers[q.id] !== undefined && answers[q.id] === correct.get(q.id),
  }));
  const history = attempts ?? [];
  const reviewable = quiz.kind === "quiz" || (quiz.kind === "post_test" && Boolean(attempt.passed));
  return {
    quiz,
    attempt,
    items,
    reviewable,
    courseSlug: (quiz.course as unknown as { slug: string } | null)?.slug,
    right: items.filter((x) => x.ok).length,
    score: Math.round(Number(attempt.score)),
    history,
    attemptNumber: history.findIndex((h) => h.id === attempt.id) + 1 || history.length,
  };
}
