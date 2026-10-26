import type { Metadata } from "next";
import Link from "next/link";
import { CourseTabs } from "@/components/admin/AdminTabs";
import { QuizForm } from "@/components/admin/QuizForm";
import { Badge } from "@/components/ui/Badge";
import { LinkButton } from "@/components/ui/Button";
import { Card, CardHeader } from "@/components/ui/Card";
import { EmptyState } from "@/components/ui/EmptyState";
import { Flash } from "@/components/ui/Flash";
import { PageHeader } from "@/components/ui/PageHeader";
import { Table, Td, Th } from "@/components/ui/Table";
import { requireRole } from "@/lib/auth";
import { getAdminCourse } from "@/lib/data/admin";
import { createClient } from "@/lib/supabase/server";
import { formatDate } from "@/lib/utils";
import { saveQuiz } from "../../actions";

export const metadata: Metadata = { title: "Quizzes" };

export default async function CourseQuizzes({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ ok?: string; error?: string }> }) {
  const { id } = await params;
  const sp = await searchParams;
  await requireRole(["admin", "instructor"]);
  const course = await getAdminCourse(id);
  const supabase = await createClient();
  const { data } = await supabase
    .from("quizzes")
    .select("id, title, time_limit_minutes, passing_score, due_at, is_published, questions:quiz_questions(count), attempts:quiz_attempts(score, submitted_at)")
    .eq("course_id", id)
    .order("created_at");
  const rows = (data ?? []) as unknown as {
    id: string;
    title: string;
    time_limit_minutes: number;
    passing_score: number;
    due_at: string | null;
    is_published: boolean;
    questions: { count: number }[];
    attempts: { score: number | null; submitted_at: string | null }[];
  }[];

  return (
    <div className="mx-auto flex w-full max-w-5xl flex-col gap-4">
      <PageHeader title={course.title} crumbs={[{ label: "Course Management", href: "/admin/courses" }, { label: course.title, href: `/admin/courses/${id}` }, { label: "Quizzes" }]} banner={false} />
      <CourseTabs id={id} active="quizzes" />
      <Flash ok={sp.ok} error={sp.error} />
      <Card className="flex flex-col gap-3">
        <CardHeader title="Quizzes" />
        {rows.length === 0 ? (
          <EmptyState title="No quizzes yet" description="Create a quiz below, then add its questions." />
        ) : (
          <Table>
            <thead>
              <tr>
                <Th>Title</Th>
                <Th>Questions</Th>
                <Th>Time</Th>
                <Th>Passing</Th>
                <Th>Due</Th>
                <Th>Attempts</Th>
                <Th>Status</Th>
                <Th />
              </tr>
            </thead>
            <tbody>
              {rows.map((q) => {
                const done = q.attempts.filter((a) => a.submitted_at);
                const avg = done.length ? Math.round(done.reduce((s, a) => s + Number(a.score), 0) / done.length) : null;
                return (
                  <tr key={q.id}>
                    <Td>
                      <Link href={`/admin/courses/${id}/quizzes/${q.id}`} className="font-semibold text-primary hover:underline">
                        {q.title}
                      </Link>
                    </Td>
                    <Td>{q.questions[0]?.count ?? 0}</Td>
                    <Td>{q.time_limit_minutes} min</Td>
                    <Td>{q.passing_score}%</Td>
                    <Td>{q.due_at ? formatDate(q.due_at) : "-"}</Td>
                    <Td>
                      {done.length}
                      {avg !== null && <span className="text-xs text-muted"> · avg {avg}</span>}
                    </Td>
                    <Td>
                      <Badge variant={q.is_published ? "green" : "gray"}>{q.is_published ? "Published" : "Hidden"}</Badge>
                    </Td>
                    <Td className="text-right">
                      <LinkButton href={`/admin/courses/${id}/quizzes/${q.id}`} variant="outline" size="sm">
                        Edit Questions
                      </LinkButton>
                    </Td>
                  </tr>
                );
              })}
            </tbody>
          </Table>
        )}
      </Card>
      <Card className="flex flex-col gap-3">
        <CardHeader title="Create Quiz" />
        <QuizForm action={saveQuiz} courseId={id} />
      </Card>
    </div>
  );
}
