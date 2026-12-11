import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Badge } from "@/components/ui/Badge";
import { LinkButton } from "@/components/ui/Button";
import { Card, CardHeader } from "@/components/ui/Card";
import { SubmitButton } from "@/components/ui/Form";
import { LibIcon, type LibIconName } from "@/components/ui/Icon";
import { PageHeader, PageLayout } from "@/components/ui/PageHeader";
import { requireUser } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { QUIZ_KIND_LABEL, type QuizKind } from "@/lib/types";
import { cn, formatDate, formatTime } from "@/lib/utils";
import { startQuiz } from "../actions";

export const metadata: Metadata = { title: "Quiz" };

const RULES = [
  "Timer berjalan saat kamu menekan Mulai Quiz dan tidak bisa dijeda.",
  "Jawaban tersimpan otomatis. Kamu bisa kembali ke soal sebelumnya.",
  "Quiz otomatis dikumpulkan saat waktu habis.",
  "Nilai tertinggi dari semua percobaan yang dihitung.",
];

export default async function QuizIntro({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const { user } = await requireUser();
  const supabase = await createClient();
  const [{ data: quiz }, { data: attempts }] = await Promise.all([
    supabase
      .from("quizzes")
      .select("id, title, kind, description, time_limit_minutes, passing_score, due_at, course:courses(title, slug, category:categories(name)), questions:quiz_questions(count)")
      .eq("id", id)
      .maybeSingle(),
    supabase
      .from("quiz_attempts")
      .select("id, score, passed, started_at, submitted_at")
      .eq("quiz_id", id)
      .eq("user_id", user.id)
      .order("started_at", { ascending: false }),
  ]);
  if (!quiz) notFound();
  const course = quiz.course as unknown as { title: string; slug: string; category: { name: string } | null } | null;
  const total = (quiz.questions as unknown as { count: number }[])[0]?.count ?? 0;
  const list = attempts ?? [];
  const open = list.find((a) => !a.submitted_at);
  const kind = quiz.kind as QuizKind;
  const { data: available } = open || kind === "quiz" ? { data: true } : await supabase.rpc("quiz_is_open", { p_quiz: quiz.id });
  const locked =
    kind === "pre_test" && list.some((a) => a.submitted_at)
      ? "Pre-test hanya bisa dikerjakan satu kali dan sudah kamu kumpulkan."
      : kind === "post_test"
        ? "Selesaikan semua materi course untuk membuka post-test."
        : "Ikuti course ini untuk mengerjakan pre-test.";

  return (
    <PageLayout
      header={<PageHeader title="Quiz" description="Baca petunjuk sebelum mulai mengerjakan." crumbs={[{ label: "Quizzes", href: "/quizzes" }, { label: quiz.title }]} />}
      aside={
        <>
          <Card className="flex flex-col gap-3">
            <CardHeader title="Riwayat Percobaan" size="md" />
            {list.length === 0 ? (
              <div className="flex flex-col items-center gap-2 py-4">
                <span className="grid size-9 place-items-center rounded-full bg-primary-light text-primary">
                  <LibIcon name="clock" size={18} />
                </span>
                <p className="text-xs text-muted">Belum ada percobaan</p>
              </div>
            ) : (
              list.map((a, i) => (
                <Link
                  key={a.id}
                  href={a.submitted_at ? `/quizzes/${quiz.id}/result/${a.id}` : `/quizzes/${quiz.id}/take/${a.id}`}
                  className="flex items-center justify-between gap-2 rounded-lg p-1 hover:bg-canvas"
                >
                  <div>
                    <p className="text-[13px] font-medium text-navy-dark">Percobaan {list.length - i}</p>
                    <p className="text-xs text-muted">
                      {formatDate(a.started_at)}, {formatTime(a.started_at)}
                    </p>
                  </div>
                  {a.submitted_at ? (
                    <Badge variant={a.passed ? "green" : "red"}>{Math.round(Number(a.score))} / 100</Badge>
                  ) : (
                    <Badge variant="blue">Berjalan</Badge>
                  )}
                </Link>
              ))
            )}
          </Card>
          <Card className="flex flex-1 flex-col gap-2 border-accent-light bg-accent-light">
            <p className="text-[13.5px] font-bold text-navy-dark">Tips</p>
            <p className="text-xs text-ink">Baca setiap soal dengan teliti. Kerjakan soal yang mudah terlebih dahulu, lalu kembali ke soal yang ditandai ragu-ragu.</p>
          </Card>
        </>
      }
    >
      <Card className="flex flex-1 flex-col gap-4">
        <div className="flex flex-wrap gap-2">
          {course?.category && <Badge variant="blue">{course.category.name}</Badge>}
          {course && <Badge variant="gray">{course.title}</Badge>}
          {kind !== "quiz" && <Badge variant="orange">{QUIZ_KIND_LABEL[kind]}</Badge>}
        </div>
        <h2 className="text-2xl font-bold text-navy-dark">{quiz.title}</h2>
        {quiz.description && <p className="text-[13px] text-muted">{quiz.description}</p>}
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
          <Stat icon="file" tone="bg-primary-light text-primary" label="Jumlah Soal" value={`${total} soal`} />
          <Stat icon="clock" tone="bg-accent-light text-accent" label="Durasi" value={`${quiz.time_limit_minutes} menit`} />
          <Stat icon="star" tone="bg-success-light text-success" label="Nilai Lulus" value={`${quiz.passing_score} / 100`} />
          <Stat icon="reset" tone="bg-purple-light text-purple" label="Percobaan" value={`${list.filter((a) => a.submitted_at).length} selesai`} />
        </div>
        <div className="flex flex-col gap-2.5">
          <p className="text-[15px] font-bold text-navy-dark">Peraturan</p>
          {RULES.map((r) => (
            <p key={r} className="flex items-center gap-2 text-[13px] text-ink">
              <span className="grid size-4 shrink-0 place-items-center rounded bg-primary-light text-primary">
                <LibIcon name="check" size={10} />
              </span>
              {r}
            </p>
          ))}
        </div>
        {total === 0 ? (
          <p className="text-sm text-muted">Quiz ini belum memiliki soal.</p>
        ) : !available ? (
          <div className="flex flex-wrap items-center gap-3">
            <p className="text-sm text-muted">{locked}</p>
            {course && (
              <LinkButton href={`/courses/${course.slug}`} variant="outline" className="h-10">
                Ke Course
              </LinkButton>
            )}
          </div>
        ) : (
          <form action={startQuiz} className="flex gap-2.5">
            <input type="hidden" name="quiz_id" value={quiz.id} />
            <SubmitButton className="h-10" pendingText="Menyiapkan...">
              {open ? "Lanjutkan Quiz" : list.length ? "Ulangi Quiz" : "Mulai Quiz"}
            </SubmitButton>
            <LinkButton href="/quizzes" variant="outline" className="h-10">
              Kembali
            </LinkButton>
          </form>
        )}
      </Card>
    </PageLayout>
  );
}

function Stat({ icon, tone, label, value }: { icon: LibIconName; tone: string; label: string; value: string }) {
  return (
    <div className="flex items-center gap-3 rounded-lg bg-canvas p-3">
      <span className={cn("grid size-9 shrink-0 place-items-center rounded-lg", tone)}>
        <LibIcon name={icon} size={18} />
      </span>
      <div>
        <p className="text-xs text-muted">{label}</p>
        <p className="text-[13.5px] font-bold text-navy-dark">{value}</p>
      </div>
    </div>
  );
}
