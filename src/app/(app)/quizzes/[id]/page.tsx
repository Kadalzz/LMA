import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Clock, FileQuestion, ListChecks, Repeat, Trophy } from "lucide-react";
import { Badge } from "@/components/ui/Badge";
import { Card, CardHeader } from "@/components/ui/Card";
import { Flash } from "@/components/ui/Flash";
import { SubmitButton } from "@/components/ui/Form";
import { PageHeader, PageLayout } from "@/components/ui/PageHeader";
import { Table, Td, Th } from "@/components/ui/Table";
import { requireUser } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { formatDate, formatTime } from "@/lib/utils";
import { startQuiz } from "../actions";

export const metadata: Metadata = { title: "Quiz" };

export default async function QuizIntro({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ ok?: string; error?: string }>;
}) {
  const { id } = await params;
  const sp = await searchParams;
  const { user } = await requireUser();
  const supabase = await createClient();
  const [{ data: quiz }, { data: attempts }] = await Promise.all([
    supabase
      .from("quizzes")
      .select("id, title, description, time_limit_minutes, passing_score, due_at, course:courses(title, slug), questions:quiz_questions(count)")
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
  const course = quiz.course as unknown as { title: string; slug: string } | null;
  const total = (quiz.questions as unknown as { count: number }[])[0]?.count ?? 0;
  const open = (attempts ?? []).find((a) => !a.submitted_at);

  return (
    <PageLayout
      header={<PageHeader title={quiz.title} crumbs={[{ label: "Quizzes", href: "/quizzes" }, { label: quiz.title }]} banner={false} />}
      aside={
        <Card className="flex flex-col gap-3">
          <CardHeader title="Rules" size="md" />
          <ul className="flex list-disc flex-col gap-2 pl-4 text-[13px] text-ink">
            <li>The timer starts when you begin and keeps running if you leave.</li>
            <li>Your answers are saved automatically.</li>
            <li>The quiz is submitted automatically when time runs out.</li>
            <li>You can retake the quiz; your best score counts.</li>
          </ul>
        </Card>
      }
    >
      <Flash ok={sp.ok} error={sp.error} />
      <Card className="flex flex-col gap-4">
        {course && (
          <Link href={`/courses/${course.slug}`} className="text-[13px] font-medium text-primary hover:underline">
            {course.title}
          </Link>
        )}
        {quiz.description && <p className="text-sm text-muted">{quiz.description}</p>}
        <div className="grid gap-3 sm:grid-cols-4">
          <Stat icon={<FileQuestion className="size-5 text-primary" />} label="Questions" value={total} />
          <Stat icon={<Clock className="size-5 text-accent" />} label="Time limit" value={`${quiz.time_limit_minutes} min`} />
          <Stat icon={<Trophy className="size-5 text-success" />} label="Passing score" value={`${quiz.passing_score}%`} />
          <Stat icon={<ListChecks className="size-5 text-purple" />} label="Due" value={quiz.due_at ? formatDate(quiz.due_at) : "-"} />
        </div>
        {total === 0 ? (
          <p className="text-sm text-muted">This quiz has no questions yet.</p>
        ) : (
          <form action={startQuiz}>
            <input type="hidden" name="quiz_id" value={quiz.id} />
            <SubmitButton size="lg" pendingText="Preparing...">
              {open ? "Continue Quiz" : (attempts ?? []).length ? (
                <>
                  <Repeat className="size-4" /> Retake Quiz
                </>
              ) : (
                "Start Quiz"
              )}
            </SubmitButton>
          </form>
        )}
      </Card>
      <Card className="flex flex-col gap-3">
        <CardHeader title="Your Attempts" />
        {(attempts ?? []).length === 0 ? (
          <p className="text-[13px] text-muted">You haven&apos;t attempted this quiz yet.</p>
        ) : (
          <Table>
            <thead>
              <tr>
                <Th>Started</Th>
                <Th>Submitted</Th>
                <Th>Score</Th>
                <Th>Result</Th>
                <Th />
              </tr>
            </thead>
            <tbody>
              {(attempts ?? []).map((a) => (
                <tr key={a.id}>
                  <Td>
                    {formatDate(a.started_at)} {formatTime(a.started_at)}
                  </Td>
                  <Td>{a.submitted_at ? `${formatDate(a.submitted_at)} ${formatTime(a.submitted_at)}` : "-"}</Td>
                  <Td>{a.score !== null ? `${Math.round(Number(a.score))} / 100` : "-"}</Td>
                  <Td>
                    {a.submitted_at ? (
                      <Badge variant={a.passed ? "green" : "red"}>{a.passed ? "Passed" : "Not passed"}</Badge>
                    ) : (
                      <Badge variant="blue">In progress</Badge>
                    )}
                  </Td>
                  <Td className="text-right">
                    {a.submitted_at ? (
                      <Link href={`/quizzes/${quiz.id}/result/${a.id}`} className="font-medium text-primary hover:underline">
                        Review
                      </Link>
                    ) : (
                      <Link href={`/quizzes/${quiz.id}/take/${a.id}`} className="font-medium text-primary hover:underline">
                        Continue
                      </Link>
                    )}
                  </Td>
                </tr>
              ))}
            </tbody>
          </Table>
        )}
      </Card>
    </PageLayout>
  );
}

function Stat({ icon, label, value }: { icon: React.ReactNode; label: string; value: React.ReactNode }) {
  return (
    <div className="flex items-center gap-3 rounded-lg border border-line p-3">
      {icon}
      <div>
        <p className="text-xs text-muted">{label}</p>
        <p className="text-[15px] font-bold text-ink">{value}</p>
      </div>
    </div>
  );
}
