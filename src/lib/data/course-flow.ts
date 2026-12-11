import "server-only";
import { createClient } from "@/lib/supabase/server";

export interface CourseTest {
  id: string;
  title: string;
  passing_score: number;
  submitted: boolean;
  passed: boolean;
  score: number | null;
}

export async function getCourseTests(courseId: string, userId: string) {
  const supabase = await createClient();
  const { data } = await supabase
    .from("quizzes")
    .select("id, title, kind, passing_score, questions:quiz_questions(count)")
    .eq("course_id", courseId)
    .eq("is_published", true)
    .neq("kind", "quiz");
  const tests = ((data ?? []) as unknown as { id: string; title: string; kind: "pre_test" | "post_test"; passing_score: number; questions: { count: number }[] }[]).filter(
    (t) => (t.questions[0]?.count ?? 0) > 0,
  );
  if (!tests.length) return { pre: null, post: null };

  const { data: attempts } = await supabase
    .from("quiz_attempts")
    .select("quiz_id, score, passed")
    .eq("user_id", userId)
    .in("quiz_id", tests.map((t) => t.id))
    .not("submitted_at", "is", null);

  const find = (kind: "pre_test" | "post_test"): CourseTest | null => {
    const test = tests.find((t) => t.kind === kind);
    if (!test) return null;
    const mine = (attempts ?? []).filter((a) => a.quiz_id === test.id);
    return {
      id: test.id,
      title: test.title,
      passing_score: test.passing_score,
      submitted: mine.length > 0,
      passed: mine.some((a) => a.passed),
      score: mine.length ? Math.max(...mine.map((a) => Number(a.score))) : null,
    };
  };
  return { pre: find("pre_test"), post: find("post_test") };
}
