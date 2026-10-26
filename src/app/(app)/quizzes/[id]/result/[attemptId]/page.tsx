import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { CheckCircle2, PartyPopper, RotateCcw, XCircle } from "lucide-react";
import { LinkButton } from "@/components/ui/Button";
import { Card, CardHeader } from "@/components/ui/Card";
import { PageHeader, PageLayout } from "@/components/ui/PageHeader";
import { Donut } from "@/components/ui/ProgressBar";
import { requireUser } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { cn, formatDate, formatTime } from "@/lib/utils";

export const metadata: Metadata = { title: "Quiz Result" };

export default async function QuizResult({ params }: { params: Promise<{ id: string; attemptId: string }> }) {
  const { id, attemptId } = await params;
  await requireUser();
  const supabase = await createClient();
  const [{ data: quiz }, { data: attempt }, { data: questions }, { data: keys }] = await Promise.all([
    supabase.from("quizzes").select("id, title, passing_score").eq("id", id).maybeSingle(),
    supabase.from("quiz_attempts").select("id, answers, score, passed, started_at, submitted_at").eq("id", attemptId).maybeSingle(),
    supabase.from("quiz_questions").select("id, question, options, position").eq("quiz_id", id).order("position"),
    supabase.rpc("get_quiz_review", { p_attempt: attemptId }),
  ]);
  if (!quiz || !attempt) notFound();
  if (!attempt.submitted_at) redirect(`/quizzes/${id}/take/${attemptId}`);

  const answers = (attempt.answers ?? {}) as Record<string, number>;
  const correct = new Map(((keys ?? []) as { question_id: string; correct_option: number }[]).map((k) => [k.question_id, k.correct_option]));
  const list = questions ?? [];
  const right = list.filter((q) => answers[q.id] === correct.get(q.id)).length;
  const score = Math.round(Number(attempt.score));

  return (
    <PageLayout
      header={
        <PageHeader
          title={attempt.passed ? "Quiz Passed" : "Quiz Not Passed"}
          crumbs={[{ label: "Quizzes", href: "/quizzes" }, { label: quiz.title, href: `/quizzes/${id}` }, { label: "Result" }]}
          banner={false}
        />
      }
    >
      <Card className="flex flex-col items-center gap-4 py-8 text-center">
        {attempt.passed ? <PartyPopper className="size-10 text-success" /> : <RotateCcw className="size-10 text-accent" />}
        <Donut value={score} size={128} color={attempt.passed ? "var(--color-success)" : "var(--color-danger)"} />
        <div>
          <p className="text-xl font-bold text-ink">
            {attempt.passed ? "Congratulations, you passed!" : "Keep practicing — you can try again."}
          </p>
          <p className="text-sm text-muted">
            {right} of {list.length} correct · Passing score {quiz.passing_score}% · Submitted {formatDate(attempt.submitted_at)}{" "}
            {formatTime(attempt.submitted_at)}
          </p>
        </div>
        <div className="flex gap-2">
          <LinkButton href={`/quizzes/${id}`} variant="outline">
            Back to quiz
          </LinkButton>
          <LinkButton href="/quizzes">All quizzes</LinkButton>
        </div>
      </Card>
      <Card className="flex flex-col gap-4">
        <CardHeader title="Review Answers" />
        {list.map((q, i) => {
          const mine = answers[q.id];
          const key = correct.get(q.id);
          const ok = mine === key;
          return (
            <div key={q.id} className="flex flex-col gap-2 rounded-xl border border-line p-4">
              <p className="flex items-start gap-2 text-[15px] font-semibold text-ink">
                {ok ? <CheckCircle2 className="mt-0.5 size-5 shrink-0 text-success" /> : <XCircle className="mt-0.5 size-5 shrink-0 text-danger" />}
                {i + 1}. {q.question}
              </p>
              <div className="flex flex-col gap-1.5 pl-7">
                {((q.options ?? []) as string[]).map((opt, idx) => (
                  <span
                    key={idx}
                    className={cn(
                      "rounded-md px-3 py-2 text-sm",
                      idx === key ? "bg-success-light font-medium text-success" : idx === mine ? "bg-danger-light text-danger" : "text-ink",
                    )}
                  >
                    {String.fromCharCode(65 + idx)}. {opt}
                    {idx === key && " ✓"}
                    {idx === mine && idx !== key && " (your answer)"}
                  </span>
                ))}
                {mine === undefined && <span className="text-xs text-muted">Not answered</span>}
              </div>
            </div>
          );
        })}
      </Card>
    </PageLayout>
  );
}
