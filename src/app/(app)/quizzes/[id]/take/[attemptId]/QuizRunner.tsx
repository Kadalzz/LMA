"use client";

import { useEffect, useRef, useState, useTransition } from "react";
import { AlarmClock, ChevronLeft, ChevronRight } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { cn } from "@/lib/utils";
import { saveAnswers, submitQuiz } from "../../../actions";

interface Question {
  id: string;
  question: string;
  options: string[];
}

export function QuizRunner({
  quizId,
  title,
  attemptId,
  deadline,
  initialAnswers,
  questions,
}: {
  quizId: string;
  title: string;
  attemptId: string;
  deadline: number;
  initialAnswers: Record<string, number>;
  questions: Question[];
}) {
  const [answers, setAnswers] = useState(initialAnswers);
  const [current, setCurrent] = useState(0);
  const [left, setLeft] = useState(() => Math.max(0, deadline - Date.now()));
  const [confirming, setConfirming] = useState(false);
  const [pending, startTransition] = useTransition();
  const submitted = useRef(false);
  const answersRef = useRef(answers);

  useEffect(() => {
    answersRef.current = answers;
  }, [answers]);

  const submit = () => {
    if (submitted.current) return;
    submitted.current = true;
    startTransition(() => submitQuiz(quizId, attemptId, answersRef.current));
  };

  useEffect(() => {
    const t = setInterval(() => {
      const ms = Math.max(0, deadline - Date.now());
      setLeft(ms);
      if (ms === 0) submit();
    }, 1000);
    return () => clearInterval(t);
  });

  const choose = (qid: string, option: number) => {
    const next = { ...answers, [qid]: option };
    setAnswers(next);
    saveAnswers(attemptId, next);
  };

  const q = questions[current];
  const answered = Object.keys(answers).length;
  const mm = String(Math.floor(left / 60000)).padStart(2, "0");
  const ss = String(Math.floor((left % 60000) / 1000)).padStart(2, "0");
  const warning = left < 60 * 1000;

  if (!q) return <Card>This quiz has no questions.</Card>;

  return (
    <div className="flex flex-col gap-4 xl:flex-row">
      <div className="flex min-w-0 flex-1 flex-col gap-4">
        <Card className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="text-xs text-muted">Quiz</p>
            <h1 className="text-xl font-bold text-navy-dark">{title}</h1>
          </div>
          <div
            className={cn(
              "flex items-center gap-2 rounded-lg px-4 py-2 text-lg font-bold tabular-nums",
              warning ? "bg-danger-light text-danger" : "bg-primary-light text-primary",
            )}
          >
            <AlarmClock className="size-5" /> {mm}:{ss}
          </div>
        </Card>
        {warning && (
          <p className="rounded-lg bg-danger-light px-4 py-3 text-[13px] font-medium text-danger">
            Less than a minute left. Your answers will be submitted automatically.
          </p>
        )}
        <Card className="flex flex-col gap-5">
          <p className="text-[13px] font-semibold text-primary">
            Question {current + 1} of {questions.length}
          </p>
          <p className="text-lg font-semibold text-ink">{q.question}</p>
          <div className="flex flex-col gap-2.5">
            {q.options.map((opt, i) => {
              const selected = answers[q.id] === i;
              return (
                <button
                  key={i}
                  type="button"
                  onClick={() => choose(q.id, i)}
                  className={cn(
                    "flex items-center gap-3 rounded-lg border px-4 py-3 text-left text-sm",
                    selected ? "border-primary bg-primary-light text-primary" : "border-line bg-white text-ink hover:border-primary",
                  )}
                >
                  <span
                    className={cn(
                      "grid size-7 shrink-0 place-items-center rounded-full border text-xs font-bold",
                      selected ? "border-primary bg-primary text-white" : "border-line",
                    )}
                  >
                    {String.fromCharCode(65 + i)}
                  </span>
                  {opt}
                </button>
              );
            })}
          </div>
          <div className="flex items-center justify-between border-t border-line pt-4">
            <Button variant="outline" onClick={() => setCurrent((c) => Math.max(0, c - 1))} disabled={current === 0}>
              <ChevronLeft className="size-4" /> Previous
            </Button>
            {current < questions.length - 1 ? (
              <Button onClick={() => setCurrent((c) => c + 1)}>
                Next <ChevronRight className="size-4" />
              </Button>
            ) : (
              <Button variant="accent" onClick={() => setConfirming(true)}>
                Finish Quiz
              </Button>
            )}
          </div>
        </Card>
      </div>

      <aside className="xl:w-[300px] xl:shrink-0">
        <Card className="flex flex-col gap-4">
          <p className="text-[15px] font-bold text-ink">Questions</p>
          <div className="grid grid-cols-5 gap-2">
            {questions.map((x, i) => (
              <button
                key={x.id}
                onClick={() => setCurrent(i)}
                className={cn(
                  "grid h-10 place-items-center rounded-lg border text-sm font-semibold",
                  i === current
                    ? "border-primary bg-primary text-white"
                    : answers[x.id] !== undefined
                      ? "border-success bg-success-light text-success"
                      : "border-line text-ink",
                )}
              >
                {i + 1}
              </button>
            ))}
          </div>
          <p className="text-[13px] text-muted">
            {answered} of {questions.length} answered
          </p>
          <Button variant="accent" onClick={() => setConfirming(true)} disabled={pending}>
            Submit Quiz
          </Button>
        </Card>
      </aside>

      {confirming && (
        <div className="fixed inset-0 z-50 grid place-items-center bg-black/40 p-4">
          <Card className="flex w-full max-w-md flex-col gap-4">
            <p className="text-lg font-bold text-ink">Submit your answers?</p>
            <p className="text-sm text-muted">
              You answered {answered} of {questions.length} questions.
              {answered < questions.length && " Unanswered questions will be marked wrong."}
            </p>
            <div className="flex justify-end gap-2">
              <Button variant="outline" onClick={() => setConfirming(false)} disabled={pending}>
                Keep working
              </Button>
              <Button onClick={submit} disabled={pending}>
                {pending ? "Submitting..." : "Submit"}
              </Button>
            </div>
          </Card>
        </div>
      )}
    </div>
  );
}
