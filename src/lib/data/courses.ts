import { cache } from "react";
import { createClient } from "@/lib/supabase/server";
import type { CatalogCourse, Category, LessonType } from "@/lib/types";

const CATALOG_SELECT =
  "id, title, slug, description, thumbnail_url, level, type, status, duration_minutes, is_featured, start_date, end_date, requires_approval, created_at, updated_at, category:categories(id, name, slug), instructor:profiles!courses_instructor_id_fkey(id, full_name), modules(count)";

export const getCategories = cache(async () => {
  const supabase = await createClient();
  const { data } = await supabase.from("categories").select("id, name, slug, color").order("name");
  return (data ?? []) as Category[];
});

export const getCatalog = cache(async (includeAll = false) => {
  const supabase = await createClient();
  let q = supabase.from("courses").select(CATALOG_SELECT).order("created_at", { ascending: false });
  if (!includeAll) q = q.eq("status", "published");
  const { data } = await q;
  return (data ?? []) as unknown as CatalogCourse[];
});

export const getEnrollmentCounts = cache(async () => {
  const supabase = await createClient();
  const { data } = await supabase.rpc("course_enrollment_counts");
  const map = new Map<string, number>();
  for (const r of (data ?? []) as { course_id: string; enrolled: number }[]) map.set(r.course_id, Number(r.enrolled));
  return map;
});

export interface LessonRow {
  id: string;
  title: string;
  type: LessonType;
  content_url: string | null;
  body: string | null;
  duration_minutes: number;
  position: number;
}

export interface ModuleRow {
  id: string;
  title: string;
  description: string | null;
  position: number;
  lessons: LessonRow[];
}

export type CourseDetail = CatalogCourse & { modules_full: ModuleRow[] };

export const getCourseBySlug = cache(async (slug: string) => {
  const supabase = await createClient();
  const { data } = await supabase
    .from("courses")
    .select(
      `${CATALOG_SELECT}, modules_full:modules(id, title, description, position, lessons(id, title, type, content_url, body, duration_minutes, position))`,
    )
    .eq("slug", slug)
    .maybeSingle();
  if (!data) return null;
  const course = data as unknown as CourseDetail;
  course.modules_full = [...(course.modules_full ?? [])]
    .sort((a, b) => a.position - b.position)
    .map((m) => ({ ...m, lessons: [...m.lessons].sort((a, b) => a.position - b.position) }));
  return course;
});

export function flattenLessons(course: CourseDetail) {
  return course.modules_full.flatMap((m) => m.lessons.map((l) => ({ ...l, moduleTitle: m.title })));
}
