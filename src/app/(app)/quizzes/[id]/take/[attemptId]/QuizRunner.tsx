"use client";

import { useEffect, useRef, useState, useTransition } from "react";
import { Button } from "@/components/ui/Button";
import { Card, CardHeader } from "@/components/ui/Card";
import { LibIcon } from "@/components/ui/Icon";
import { ConfirmDialog } from "@/components/ui/Modal";
import { PageHeader } from "@/components/ui/PageHeader";
import { ProgressBar } from "@/components/ui/ProgressBar";
import { cn, formatTime } from "@/lib/utils";
import { saveAnswers, submitQuiz } from "../../../actions";

interface Question {
  id: string;
  question: string;
  options: string[];
}

const WARN_MS = 2 * 60 * 1000;

export function QuizRunner({
  quizId,
  title,
  attemptId,
  attemptNumber,
  passingScore,
  startedAt,
  deadline,
  initialAnswers,
  questions,
}: {
  quizId: string;
  title: string;
  attemptId: string;
  attemptNumber: number;
  passingScore: number;
  startedAt: string;
  deadline: number;
  initialAnswers: Record<string, number>;
  questions: Question[];
}) {
  const [answers, setAnswers] = useState(initialAnswers);
  const [doubtful, setDoubtful] = useState<Set<string>>(new Set());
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
    setConfirming(false);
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

  const toggleDoubt = (qid: string) =>
    setDoubtful((prev) => {
      const next = new Set(prev);
      if (next.has(qid)) next.delete(qid);
      else next.add(qid);
      return next;
    });

  const q = questions[current];
  const answered = Object.keys(answers).length;
  const pct = questions.length ? Math.round((answered / questions.length) * 100) : 0;
  const mm = String(Math.floor(left / 60000)).padStart(2, "0");
  const ss = String(Math.floor((left % 60000) / 1000)).padStart(2, "0");
  const warning = left < WARN_MS;

  if (!q) return <Card>Quiz ini belum memiliki soal.</Card>;

  return (
    <div className="flex flex-col gap-4 xl:flex-row">
      <div className="flex min-w-0 flex-1 flex-col gap-4">
        <PageHeader
          title={title}
          description={`Soal ${current + 1} dari ${questions.length} · Jawaban tersimpan otomatis`}
          crumbs={[{ label: "Quizzes", href: "/quizzes" }, { label: title }]}
        />
        <Card className="flex items-center gap-6 py-3.5">
          <div className="flex flex-1 flex-col gap-2">
            <div className="flex justify-between text-xs">
              <span className="font-medium text-ink">
                Progres: {answered} dari {questions.length} dijawab
              </span>
              <span className="font-semibold text-primary">{pct}%</span>
            </div>
            <ProgressBar value={pct} tone="primary" />
          </div>
          <div
            className={cn(
              "flex items-center gap-2 rounded-full px-4 py-2 text-lg font-bold tabular-nums",
              warning ? "bg-danger-light text-danger" : "bg-primary-light text-navy-dark",
            )}
          >
            <LibIcon name="clock" size={20} /> {mm}:{ss}
          </div>
        </Card>
        {warning && (
          <p role="alert" className="flex items-center gap-2 rounded-lg border border-danger/40 bg-danger-light px-4 py-3 text-[13px] font-medium text-danger">
            <LibIcon name="clock" size={16} /> Waktu tinggal kurang dari 2 menit. Quiz akan dikumpulkan otomatis saat waktu habis.
          </p>
        )}
        <Card className="flex flex-col gap-4">
          <div className="flex items-center justify-between">
            <span className="rounded-md bg-primary-light px-2 py-1 text-xs font-medium text-primary">Soal {current + 1}</span>
            <button
              type="button"
              onClick={() => toggleDoubt(q.id)}
              className={cn("flex items-center gap-1 text-xs font-medium text-accent", doubtful.has(q.id) && "underline")}
            >
              <LibIcon name="bookmark" size={14} /> {doubtful.has(q.id) ? "Ditandai ragu-ragu" : "Tandai ragu-ragu"}
            </button>
          </div>
          <p className="text-base text-ink">{q.question}</p>
          <div className="flex flex-col gap-3">
            {q.options.map((opt, i) => {
              const selected = answers[q.id] === i;
              return (
                <button
                  key={i}
                  type="button"
                  onClick={() => choose(q.id, i)}
                  className={cn(
                    "flex items-center gap-3 rounded-lg border px-4 py-3 text-left text-sm text-ink",
                    selected ? "border-[1.5px] border-primary bg-primary-light" : "border-line bg-white hover:border-primary",
                  )}
                >
                  <span
                    className={cn(
                      "grid size-7 shrink-0 place-items-center rounded-full text-xs font-bold",
                      selected ? "bg-primary text-white" : "bg-canvas text-ink",
                    )}
                  >
                    {String.fromCharCode(65 + i)}
                  </span>
                  {opt}
                </button>
              );
            })}
          </div>
          <div className="flex items-center justify-between pt-2">
            <Button variant="outline" className="h-10" onClick={() => setCurrent((c) => Math.max(0, c - 1))} disabled={current === 0}>
              ← Sebelumnya
            </Button>
            {current < questions.length - 1 ? (
              <Button className="h-10" onClick={() => setCurrent((c) => c + 1)}>
                Selanjutnya →
              </Button>
            ) : (
              <Button variant="success" className="h-10" onClick={() => setConfirming(true)} disabled={pending}>
                Kumpulkan Quiz
              </Button>
            )}
          </div>
        </Card>
      </div>

      <aside className="flex flex-col gap-4 xl:w-[300px] xl:shrink-0">
        <Card className="flex flex-col gap-4">
          <CardHeader title="Navigasi Soal" size="md" />
          <div className="grid grid-cols-5 gap-2">
            {questions.map((x, i) => {
              const done = answers[x.id] !== undefined;
              const doubt = doubtful.has(x.id);
              return (
                <button
                  key={x.id}
                  onClick={() => setCurrent(i)}
                  className={cn(
                    "grid h-10 place-items-center rounded-lg text-sm font-semibold",
                    doubt
                      ? "border-[1.5px] border-accent bg-accent-light text-ink"
                      : i === current
                        ? "border-[1.5px] border-primary bg-white text-ink"
                        : done
                          ? "bg-primary text-white"
                          : "bg-canvas text-muted",
                  )}
                >
                  {i + 1}
                </button>
              );
            })}
          </div>
          <ul className="flex flex-col gap-1.5 text-xs text-ink">
            <li className="flex items-center gap-2">
              <span className="size-3 rounded-sm bg-primary" /> Sudah dijawab ({answered})
            </li>
            <li className="flex items-center gap-2">
              <span className="size-3 rounded-sm bg-accent" /> Ragu-ragu ({doubtful.size})
            </li>
            <li className="flex items-center gap-2">
              <span className="size-3 rounded-sm bg-canvas" /> Belum dijawab ({questions.length - answered})
            </li>
          </ul>
          <Button variant="success" className="h-10" onClick={() => setConfirming(true)} disabled={pending}>
            {pending ? "Mengumpulkan..." : "Kumpulkan Quiz"}
          </Button>
        </Card>
        <Card className="flex flex-col gap-2.5">
          <CardHeader title="Informasi" size="md" />
          <Info label="Nilai lulus" value={`${passingScore} / 100`} />
          <Info label="Percobaan" value={`Ke-${attemptNumber}`} />
          <Info label="Mulai" value={`${formatTime(startedAt)} WIB`} />
        </Card>
      </aside>

      {confirming && (
        <ConfirmDialog
          tone="warning"
          icon="check-square"
          title="Kumpulkan quiz sekarang?"
          message={
            <>
              Kamu baru menjawab {answered} dari {questions.length} soal.
              {answered < questions.length && " Soal yang belum dijawab akan dianggap salah."} Jawaban tidak bisa diubah setelah dikumpulkan.
            </>
          }
          cancelLabel="Periksa Lagi"
          confirmLabel="Ya, Kumpulkan"
          onCancel={() => setConfirming(false)}
          onConfirm={submit}
        />
      )}
    </div>
  );
}

function Info({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex justify-between text-xs">
      <span className="text-muted">{label}</span>
      <span className="font-semibold text-ink">{value}</span>
    </div>
  );
}
