import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { requireUser } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { QuizRunner } from "./QuizRunner";

export const metadata: Metadata = { title: "Mengerjakan Quiz" };

export default async function TakeQuiz({ params }: { params: Promise<{ id: string; attemptId: string }> }) {
  const { id, attemptId } = await params;
  const { user } = await requireUser();
  const supabase = await createClient();
  const [{ data: quiz }, { data: attempt }, { data: questions }] = await Promise.all([
    supabase.from("quizzes").select("id, title, time_limit_minutes, passing_score").eq("id", id).maybeSingle(),
    supabase
      .from("quiz_attempts")
      .select("id, answers, started_at, submitted_at")
      .eq("id", attemptId)
      .eq("user_id", user.id)
      .maybeSingle(),
    supabase.from("quiz_questions").select("id, question, options, points, position").eq("quiz_id", id).order("position"),
  ]);
  if (!quiz || !attempt) notFound();
  if (attempt.submitted_at) redirect(`/quizzes/${id}/result/${attemptId}`);

  const deadline = new Date(attempt.started_at).getTime() + quiz.time_limit_minutes * 60 * 1000;
  const { count } = await supabase.from("quiz_attempts").select("id", { count: "exact", head: true }).eq("quiz_id", id).eq("user_id", user.id);

  return (
    <QuizRunner
      quizId={quiz.id}
      title={quiz.title}
      attemptId={attempt.id}
      attemptNumber={count ?? 1}
      passingScore={quiz.passing_score}
      startedAt={attempt.started_at}
      deadline={deadline}
      initialAnswers={(attempt.answers ?? {}) as Record<string, number>}
      questions={(questions ?? []).map((q) => ({ id: q.id, question: q.question, options: (q.options ?? []) as string[] }))}
    />
  );
}
