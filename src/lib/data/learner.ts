import { cache } from "react";
import { createClient } from "@/lib/supabase/server";
import type { Enrollment, EnrollmentStatus, PathLevel } from "@/lib/types";

export type ScheduleKind = "live" | "assignment" | "quiz" | "event";

export interface ScheduleItem {
  id: string;
  kind: ScheduleKind;
  title: string;
  date: string;
  end?: string | null;
  href: string;
}

export interface PathLevelProgress {
  level: PathLevel;
  total: number;
  done: number;
}

export const getEnrollments = cache(async (userId: string) => {
  const supabase = await createClient();
  const { data } = await supabase
    .from("enrollments")
    .select(
      "id, status, progress_percent, last_accessed_at, completed_at, is_favorite, course:courses(id, title, slug, description, thumbnail_url, level, duration_minutes, category:categories(slug, name), instructor:profiles!courses_instructor_id_fkey(full_name), modules(count))",
    )
    .eq("user_id", userId)
    .order("last_accessed_at", { ascending: false, nullsFirst: false });
  return ((data ?? []) as unknown as Enrollment[]).filter((e) => e.course);
});

export function enrollmentCounts(enrollments: Enrollment[]): Record<EnrollmentStatus, number> {
  return {
    in_progress: enrollments.filter((e) => e.status === "in_progress").length,
    completed: enrollments.filter((e) => e.status === "completed").length,
    not_started: enrollments.filter((e) => e.status === "not_started").length,
  };
}

export function overallProgress(enrollments: Enrollment[]) {
  return enrollments.length
    ? enrollments.reduce((sum, e) => sum + Number(e.progress_percent), 0) / enrollments.length
    : 0;
}

export const getLearningMinutes = cache(async (userId: string) => {
  const supabase = await createClient();
  const now = new Date();
  const monthStart = new Date(now.getFullYear(), now.getMonth(), 1).toISOString();
  const { data } = await supabase
    .from("lesson_progress")
    .select("completed_at, lesson:lessons(duration_minutes)")
    .eq("user_id", userId);
  const rows = (data ?? []) as unknown as { completed_at: string; lesson: { duration_minutes: number } | null }[];
  return {
    total: rows.reduce((s, r) => s + (r.lesson?.duration_minutes ?? 0), 0),
    month: rows.filter((r) => r.completed_at >= monthStart).reduce((s, r) => s + (r.lesson?.duration_minutes ?? 0), 0),
  };
});

export const getCertificateCount = cache(async (userId: string) => {
  const supabase = await createClient();
  const { count } = await supabase
    .from("certificates")
    .select("id", { count: "exact", head: true })
    .eq("user_id", userId);
  return count ?? 0;
});

export async function getPathLevels(enrollments: Enrollment[]): Promise<PathLevelProgress[]> {
  const supabase = await createClient();
  const { data } = await supabase
    .from("learning_paths")
    .select("id, learning_path_courses(level, course_id)")
    .eq("is_published", true)
    .order("created_at")
    .limit(1)
    .maybeSingle();
  const completed = new Set(enrollments.filter((e) => e.status === "completed").map((e) => e.course?.id));
  const items = (data?.learning_path_courses ?? []) as { level: PathLevel; course_id: string }[];
  return (["basic", "intermediate", "advanced"] as const)
    .map((level) => {
      const rows = items.filter((c) => c.level === level);
      return { level, total: rows.length, done: rows.filter((c) => completed.has(c.course_id)).length };
    })
    .filter((l) => l.total > 0);
}

export function levelState(levels: { done: number; total: number }[], i: number) {
  const l = levels[i]!;
  if (l.total > 0 && l.done === l.total) return "done" as const;
  const prevDone = i === 0 || levels[i - 1]!.done === levels[i - 1]!.total;
  return prevDone ? ("active" as const) : ("locked" as const);
}

export async function getSchedule(
  userId: string,
  courseIds: string[],
  opts: { from?: string; to?: string; limit?: number } = {},
): Promise<ScheduleItem[]> {
  const supabase = await createClient();
  const from = opts.from ?? new Date().toISOString();
  const to = opts.to ?? "9999-12-31T00:00:00Z";
  const limit = opts.limit ?? 50;

  const empty = Promise.resolve({ data: [] as { id: string; title: string; due_at: string }[] });
  const [sessions, assignments, quizzes, events] = await Promise.all([
    supabase
      .from("live_sessions")
      .select("id, title, starts_at, ends_at")
      .gte("starts_at", from)
      .lte("starts_at", to)
      .order("starts_at")
      .limit(limit),
    courseIds.length
      ? supabase
          .from("assignments")
          .select("id, title, due_at")
          .in("course_id", courseIds)
          .gte("due_at", from)
          .lte("due_at", to)
          .order("due_at")
          .limit(limit)
      : empty,
    courseIds.length
      ? supabase
          .from("quizzes")
          .select("id, title, due_at")
          .in("course_id", courseIds)
          .gte("due_at", from)
          .lte("due_at", to)
          .order("due_at")
          .limit(limit)
      : empty,
    supabase
      .from("calendar_events")
      .select("id, title, starts_at, ends_at")
      .eq("user_id", userId)
      .gte("starts_at", from)
      .lte("starts_at", to)
      .order("starts_at")
      .limit(limit),
  ]);

  return [
    ...(sessions.data ?? []).map((s) => ({ id: s.id, kind: "live" as const, title: s.title, date: s.starts_at, end: s.ends_at, href: "/live-session" })),
    ...(assignments.data ?? []).map((a) => ({ id: a.id, kind: "assignment" as const, title: a.title, date: a.due_at, href: `/assignments/${a.id}` })),
    ...(quizzes.data ?? []).map((q) => ({ id: q.id, kind: "quiz" as const, title: q.title, date: q.due_at, href: `/quizzes/${q.id}` })),
    ...(events.data ?? []).map((e) => ({ id: e.id, kind: "event" as const, title: e.title, date: e.starts_at, end: e.ends_at, href: "/calendar" })),
  ].sort((a, b) => a.date.localeCompare(b.date));
}

export function courseIdsOf(enrollments: Enrollment[]) {
  return enrollments.map((e) => e.course?.id).filter((id): id is string => Boolean(id));
}
