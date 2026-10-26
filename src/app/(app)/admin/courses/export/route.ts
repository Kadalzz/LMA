import { getCurrentUser, isStaff } from "@/lib/auth";
import { csvResponse } from "@/lib/csv";
import { getCatalog, getEnrollmentCounts } from "@/lib/data/courses";

export async function GET() {
  const session = await getCurrentUser();
  if (!session || !isStaff(session.profile.role)) return new Response("Forbidden", { status: 403 });
  const [courses, counts] = await Promise.all([getCatalog(true), getEnrollmentCounts()]);
  return csvResponse(
    `lma-courses-${new Date().toISOString().slice(0, 10)}.csv`,
    courses.map((c) => ({
      title: c.title,
      slug: c.slug,
      category: c.category?.name ?? "",
      instructor: c.instructor?.full_name ?? "",
      level: c.level,
      type: c.type,
      status: c.status,
      modules: c.modules[0]?.count ?? 0,
      duration_minutes: c.duration_minutes,
      enrolled: counts.get(c.id) ?? 0,
      created_at: c.created_at,
    })),
  );
}
