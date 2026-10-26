import type { Metadata } from "next";
import { requireUser } from "@/lib/auth";
import {
  courseIdsOf,
  enrollmentCounts,
  getCertificateCount,
  getEnrollments,
  getLearningMinutes,
  getPathLevels,
  getSchedule,
  overallProgress,
} from "@/lib/data/learner";
import { createClient } from "@/lib/supabase/server";
import type { Announcement } from "@/lib/types";
import { DashboardView } from "./DashboardView";

export const metadata: Metadata = { title: "Dashboard" };

export default async function DashboardPage({ searchParams }: { searchParams: Promise<{ denied?: string }> }) {
  const { denied } = await searchParams;
  const { user } = await requireUser();
  const supabase = await createClient();

  const enrollments = await getEnrollments(user.id);
  const [minutes, certificateCount, levels, schedule, { data: announcements }] = await Promise.all([
    getLearningMinutes(user.id),
    getCertificateCount(user.id),
    getPathLevels(enrollments),
    getSchedule(user.id, courseIdsOf(enrollments), { limit: 20 }),
    supabase.from("announcements").select("id, title, body, category, created_at").order("created_at", { ascending: false }).limit(3),
  ]);

  return (
    <DashboardView
      denied={Boolean(denied)}
      enrollments={enrollments}
      counts={enrollmentCounts(enrollments)}
      overall={overallProgress(enrollments)}
      totalMinutes={minutes.total}
      monthMinutes={minutes.month}
      certificateCount={certificateCount}
      levels={levels}
      schedule={schedule}
      announcements={(announcements ?? []) as Announcement[]}
    />
  );
}
