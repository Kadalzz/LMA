import type { NextRequest } from "next/server";
import { getCurrentUser, isStaff } from "@/lib/auth";
import { csvResponse } from "@/lib/csv";
import { defaultRange, getEnrollmentFacts, inRange } from "@/lib/data/reports";

export async function GET(request: NextRequest) {
  const session = await getCurrentUser();
  if (!session || !isStaff(session.profile.role)) return new Response("Forbidden", { status: 403 });
  const sp = request.nextUrl.searchParams;
  const def = defaultRange();
  const f = {
    from: sp.get("from") || def.from,
    to: sp.get("to") || def.to,
    category: sp.get("category") || undefined,
    department: sp.get("department") || undefined,
  };
  const facts = (await getEnrollmentFacts(f)).filter((e) => inRange(e.enrolled_at, f) || inRange(e.completed_at, f));
  return csvResponse(
    `lma-learning-report-${f.from}-to-${f.to}.csv`,
    facts.map((e) => ({
      learner: e.user?.full_name ?? "",
      department: e.user?.department ?? "",
      course: e.course?.title ?? "",
      category: e.course?.category?.name ?? "",
      status: e.status,
      progress_percent: Math.round(Number(e.progress_percent)),
      enrolled_at: e.enrolled_at,
      completed_at: e.completed_at ?? "",
    })),
  );
}
