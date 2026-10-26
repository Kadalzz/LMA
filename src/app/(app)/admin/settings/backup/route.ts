import { getCurrentUser } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";

const TABLES = [
  "profiles",
  "categories",
  "courses",
  "modules",
  "lessons",
  "enrollments",
  "lesson_progress",
  "learning_paths",
  "learning_path_courses",
  "live_sessions",
  "live_session_registrations",
  "assignments",
  "assignment_submissions",
  "quizzes",
  "quiz_questions",
  "quiz_answer_keys",
  "quiz_attempts",
  "certificates",
  "discussions",
  "discussion_replies",
  "resources",
  "announcements",
  "help_articles",
  "support_tickets",
  "app_settings",
];

export async function GET() {
  const session = await getCurrentUser();
  if (!session || session.profile.role !== "admin") return new Response("Forbidden", { status: 403 });
  const supabase = await createClient();
  const entries = await Promise.all(TABLES.map(async (t) => [t, (await supabase.from(t).select("*")).data ?? []] as const));
  const body = JSON.stringify({ exported_at: new Date().toISOString(), tables: Object.fromEntries(entries) }, null, 2);
  return new Response(body, {
    headers: {
      "Content-Type": "application/json",
      "Content-Disposition": `attachment; filename="lma-backup-${new Date().toISOString().slice(0, 10)}.json"`,
    },
  });
}
