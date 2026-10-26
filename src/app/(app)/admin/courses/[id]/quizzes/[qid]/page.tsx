import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { CheckCircle2, Plus } from "lucide-react";
import { CourseTabs } from "@/components/admin/AdminTabs";
import { QuestionFields, QuizForm } from "@/components/admin/QuizForm";
import { Avatar } from "@/components/ui/Avatar";
import { Badge } from "@/components/ui/Badge";
import { Card, CardHeader } from "@/components/ui/Card";
import { Flash } from "@/components/ui/Flash";
import { ConfirmSubmit, SubmitButton } from "@/components/ui/Form";
import { PageHeader } from "@/components/ui/PageHeader";
import { Table, Td, Th } from "@/components/ui/Table";
import { requireRole } from "@/lib/auth";
import { getAdminCourse } from "@/lib/data/admin";
import { createClient } from "@/lib/supabase/server";
import { cn, formatDate, formatTime } from "@/lib/utils";
import { deleteQuestion, deleteQuiz, saveQuestion, saveQuiz } from "../../../actions";

export const metadata: Metadata = { title: "Quiz Editor" };

export default async function QuizEditor({
  params,
  searchParams,
}: {
  params: Promise<{ id: string; qid: string }>;
  searchParams: Promise<{ ok?: string; error?: string }>;
}) {
  const { id, qid } = await params;
  const sp = await searchParams;
  await requireRole(["admin", "instructor"]);
  const course = await getAdminCourse(id);
  const supabase = await createClient();
  const [{ data: quiz }, { data: questions }, { data: keys }, { data: attempts }] = await Promise.all([
    supabase.from("quizzes").select("id, title, description, time_limit_minutes, passing_score, due_at, is_published").eq("id", qid).maybeSingle(),
    supabase.from("quiz_questions").select("id, question, options, points, position").eq("quiz_id", qid).order("position"),
    supabase.from("quiz_answer_keys").select("question_id, correct_option"),
    supabase
      .from("quiz_attempts")
      .select("id, score, passed, submitted_at, user:profiles!quiz_attempts_user_id_fkey(full_name, avatar_url)")
      .eq("quiz_id", qid)
      .not("submitted_at", "is", null)
      .order("submitted_at", { ascending: false })
      .limit(50),
  ]);
  if (!quiz) notFound();
  const correct = new Map((keys ?? []).map((k) => [k.question_id, k.correct_option]));
  const back = `/admin/courses/${id}/quizzes/${qid}`;
  const list = (questions ?? []).map((q) => ({ ...q, options: (q.options ?? []) as string[], correct: correct.get(q.id) ?? -1 }));

  return (
    <div className="mx-auto flex w-full max-w-5xl flex-col gap-4">
      <PageHeader
        title={quiz.title}
        crumbs={[{ label: "Course Management", href: "/admin/courses" }, { label: course.title, href: `/admin/courses/${id}` }, { label: "Quizzes", href: `/admin/courses/${id}/quizzes` }, { label: quiz.title }]}
        banner={false}
      />
      <CourseTabs id={id} active="quizzes" />
      <Flash ok={sp.ok} error={sp.error} />
      <Card className="flex flex-col gap-3">
        <CardHeader title={`Questions (${list.length})`} />
        {list.map((q, i) => (
          <details key={q.id} className="group rounded-xl border border-line">
            <summary className="flex cursor-pointer list-none items-start gap-3 p-4 [&::-webkit-details-marker]:hidden">
              <span className="grid size-7 shrink-0 place-items-center rounded-full bg-primary-light text-xs font-bold text-primary">{i + 1}</span>
              <div className="min-w-0 flex-1">
                <p className="text-[14px] font-semibold text-ink">{q.question}</p>
                <div className="mt-2 flex flex-col gap-1">
                  {q.options.map((o, idx) => (
                    <span key={idx} className={cn("flex items-center gap-1.5 text-[13px]", idx === q.correct ? "font-semibold text-success" : "text-muted")}>
                      {idx === q.correct && <CheckCircle2 className="size-3.5" />}
                      {String.fromCharCode(65 + idx)}. {o}
                    </span>
                  ))}
                </div>
              </div>
              <span className="text-xs text-muted">{q.points} pt</span>
              <span className="text-xs font-medium text-primary">Edit</span>
            </summary>
            <div className="border-t border-line p-4">
              <form action={saveQuestion} className="flex flex-col gap-3">
                <input type="hidden" name="id" value={q.id} />
                <input type="hidden" name="quiz_id" value={qid} />
                <input type="hidden" name="back" value={back} />
                <QuestionFields initial={q} />
                <div className="flex justify-end">
                  <SubmitButton>Save Question</SubmitButton>
                </div>
              </form>
              <form action={deleteQuestion} className="mt-2">
                <input type="hidden" name="id" value={q.id} />
                <input type="hidden" name="back" value={back} />
                <ConfirmSubmit variant="link" message="Delete this question?">
                  Delete question
                </ConfirmSubmit>
              </form>
            </div>
          </details>
        ))}
        <div className="rounded-xl border border-dashed border-primary/40 bg-primary-light/30 p-4">
          <p className="mb-3 flex items-center gap-2 text-[14px] font-semibold text-primary">
            <Plus className="size-4" /> Add a question
          </p>
          <form action={saveQuestion} className="flex flex-col gap-3">
            <input type="hidden" name="quiz_id" value={qid} />
            <input type="hidden" name="back" value={back} />
            <QuestionFields />
            <div className="flex justify-end">
              <SubmitButton>Add Question</SubmitButton>
            </div>
          </form>
        </div>
      </Card>
      <Card className="flex flex-col gap-3">
        <CardHeader title="Recent Attempts" />
        {(attempts ?? []).length === 0 ? (
          <p className="text-[13px] text-muted">No submitted attempts yet.</p>
        ) : (
          <Table>
            <thead>
              <tr>
                <Th>Learner</Th>
                <Th>Submitted</Th>
                <Th>Score</Th>
                <Th>Result</Th>
              </tr>
            </thead>
            <tbody>
              {(attempts ?? []).map((a) => {
                const u = a.user as unknown as { full_name: string; avatar_url: string | null } | null;
                return (
                  <tr key={a.id}>
                    <Td>
                      <span className="flex items-center gap-2">
                        <Avatar name={u?.full_name ?? "?"} src={u?.avatar_url} className="size-7 text-[10px]" />
                        {u?.full_name}
                      </span>
                    </Td>
                    <Td>
                      {formatDate(a.submitted_at!)} {formatTime(a.submitted_at!)}
                    </Td>
                    <Td>{Math.round(Number(a.score))} / 100</Td>
                    <Td>
                      <Badge variant={a.passed ? "green" : "red"}>{a.passed ? "Passed" : "Not passed"}</Badge>
                    </Td>
                  </tr>
                );
              })}
            </tbody>
          </Table>
        )}
      </Card>
      <Card className="flex flex-col gap-3">
        <CardHeader title="Quiz Settings" />
        <QuizForm action={saveQuiz} courseId={id} initial={quiz} />
        <form action={deleteQuiz} className="border-t border-line pt-3">
          <input type="hidden" name="id" value={qid} />
          <input type="hidden" name="course_id" value={id} />
          <ConfirmSubmit variant="link" message="Delete this quiz with all questions and attempts?">
            Delete quiz
          </ConfirmSubmit>
        </form>
      </Card>
    </div>
  );
}
