import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { Badge } from "@/components/ui/Badge";
import { LinkButton } from "@/components/ui/Button";
import { Card, CardHeader } from "@/components/ui/Card";
import { SubmitButton } from "@/components/ui/Form";
import { LibIcon } from "@/components/ui/Icon";
import { PageHeader, PageLayout } from "@/components/ui/PageHeader";
import { Donut } from "@/components/ui/ProgressBar";
import { requireUser } from "@/lib/auth";
import { getAttemptReview } from "@/lib/data/quizzes-review";
import { formatDate, formatTime } from "@/lib/utils";
import { startQuiz } from "../../../actions";

export const metadata: Metadata = { title: "Hasil Quiz" };

export default async function QuizResult({ params }: { params: Promise<{ id: string; attemptId: string }> }) {
  const { id, attemptId } = await params;
  const { user } = await requireUser();
  const data = await getAttemptReview(id, attemptId, user.id);
  if (!data) notFound();
  const { quiz, attempt, items, right, score, history, attemptNumber, reviewable, courseSlug } = data;
  if (!attempt.submitted_at) redirect(`/quizzes/${id}/take/${attemptId}`);

  const seconds = Math.max(0, Math.round((new Date(attempt.submitted_at).getTime() - new Date(attempt.started_at).getTime()) / 1000));
  const duration = `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, "0")}`;
  const passed = Boolean(attempt.passed);
  const preTest = quiz.kind === "pre_test";

  return (
    <PageLayout
      header={
        <PageHeader
          title="Hasil Quiz"
          description={quiz.title}
          crumbs={[{ label: "Quizzes", href: "/quizzes" }, { label: quiz.title, href: `/quizzes/${id}` }, { label: "Hasil" }]}
        />
      }
      aside={
        <Card className="flex flex-col gap-3">
          <CardHeader title="Riwayat Percobaan" size="md" />
          {history.map((h, i) => (
            <div key={h.id} className="flex items-center justify-between gap-2">
              <div>
                <p className="text-[13px] font-medium text-navy-dark">Percobaan {i + 1}</p>
                <p className="text-xs text-muted">
                  {formatDate(h.submitted_at!)}, {formatTime(h.submitted_at!)} WIB
                </p>
              </div>
              <Badge variant={h.passed ? "green" : "red"}>{Math.round(Number(h.score))} / 100</Badge>
            </div>
          ))}
        </Card>
      }
    >
      <Card className="flex flex-col items-center gap-4 py-8 text-center">
        <Donut value={score} size={190} stroke={16} color={passed ? "var(--color-success)" : "var(--color-danger)"} label={<ScoreLabel score={score} />} />
        <Badge variant={preTest ? "blue" : passed ? "green" : "red"} className="uppercase">
          {preTest ? "Pre-test selesai" : passed ? "✓ Lulus" : "Belum Lulus"}
        </Badge>
        <h2 className="text-2xl font-bold text-navy-dark">{preTest ? "Pre-test sudah dikumpulkan" : passed ? "Selamat, kamu lulus! 🎉" : "Belum lulus, tetap semangat!"}</h2>
        <p className="text-[13px] text-muted">
          {preTest
            ? "Nilai ini menggambarkan pemahaman awalmu. Lanjutkan ke materi course."
            : passed
            ? `Kamu melampaui nilai minimum ${quiz.passing_score}. Nilai ini sudah tercatat di progres course.`
            : `Nilai minimum lulus adalah ${quiz.passing_score}. Pelajari lagi materinya lalu coba kembali.`}
        </p>
        <div className="grid w-full gap-3 sm:grid-cols-4">
          <Tile value={reviewable ? right : "-"} label="Benar" tone="text-success" />
          <Tile value={reviewable ? items.length - right : "-"} label="Salah" tone="text-danger" />
          <Tile value={duration} label="Waktu" tone="text-primary" />
          <Tile value={`Ke-${attemptNumber}`} label="Percobaan" tone="text-purple" />
        </div>
        <div className="flex gap-2.5">
          {reviewable && (
            <LinkButton href={`/quizzes/${id}/result/${attemptId}/review`} variant="outline" className="h-10">
              Review Jawaban
            </LinkButton>
          )}
          {quiz.kind !== "quiz" && courseSlug && (preTest || passed) ? (
            <LinkButton href={passed && !preTest ? `/courses/${courseSlug}/selesai` : `/courses/${courseSlug}`} className="h-10">
              {preTest ? "Mulai Belajar" : "Lanjut"}
            </LinkButton>
          ) : passed ? (
            <LinkButton href="/quizzes" className="h-10">
              Kembali ke Quizzes
            </LinkButton>
          ) : (
            <form action={startQuiz}>
              <input type="hidden" name="quiz_id" value={id} />
              <SubmitButton className="h-10" pendingText="Menyiapkan...">
                <LibIcon name="reset" size={14} /> Coba Lagi
              </SubmitButton>
            </form>
          )}
        </div>
      </Card>
    </PageLayout>
  );
}

function ScoreLabel({ score }: { score: number }) {
  return (
    <span className="flex flex-col items-center">
      <span className="text-[44px] font-bold leading-none text-navy-dark">{score}</span>
      <span className="text-xs text-muted">dari 100</span>
    </span>
  );
}

function Tile({ value, label, tone }: { value: React.ReactNode; label: string; tone: string }) {
  return (
    <div className="flex flex-col items-center gap-1 rounded-lg bg-canvas py-4">
      <span className="text-2xl font-bold text-navy-dark">{value}</span>
      <span className={`text-xs ${tone}`}>{label}</span>
    </div>
  );
}
