import { cache } from "react";
import { createClient } from "@/lib/supabase/server";
import type { EnrollmentStatus, PathLevel } from "@/lib/types";

export interface PathCourse {
  level: PathLevel;
  position: number;
  course: {
    id: string;
    title: string;
    slug: string;
    description: string | null;
    thumbnail_url: string | null;
    duration_minutes: number;
    category: { slug: string } | null;
    modules: { count: number }[];
  };
}

export interface LearningPath {
  id: string;
  title: string;
  slug: string;
  description: string | null;
  thumbnail_url: string | null;
  category: { name: string; slug: string } | null;
  courses: PathCourse[];
}

const LEVEL_ORDER: Record<PathLevel, number> = { basic: 0, intermediate: 1, advanced: 2 };

const SELECT =
  "id, title, slug, description, thumbnail_url, category:categories(name, slug), courses:learning_path_courses(level, position, course:courses(id, title, slug, description, thumbnail_url, duration_minutes, category:categories(slug), modules(count)))";

function sortCourses(path: LearningPath) {
  path.courses = [...(path.courses ?? [])]
    .filter((c) => c.course)
    .sort((a, b) => LEVEL_ORDER[a.level] - LEVEL_ORDER[b.level] || a.position - b.position);
  return path;
}

export const getPaths = cache(async () => {
  const supabase = await createClient();
  const { data } = await supabase.from("learning_paths").select(SELECT).eq("is_published", true).order("created_at");
  return ((data ?? []) as unknown as LearningPath[]).map(sortCourses);
});

export const getPath = cache(async (slug: string) => {
  const supabase = await createClient();
  const { data } = await supabase.from("learning_paths").select(SELECT).eq("slug", slug).maybeSingle();
  return data ? sortCourses(data as unknown as LearningPath) : null;
});

export type CourseState = "completed" | "in_progress" | "not_started" | "locked";

export function pathProgress(path: LearningPath, statusByCourse: Map<string, { status: EnrollmentStatus; progress: number }>) {
  const levels = (["basic", "intermediate", "advanced"] as PathLevel[])
    .map((level) => {
      const items = path.courses.filter((c) => c.level === level);
      const done = items.filter((c) => statusByCourse.get(c.course.id)?.status === "completed").length;
      return { level, total: items.length, done };
    })
    .filter((l) => l.total > 0);

  const unlocked = new Set<PathLevel>();
  for (let i = 0; i < levels.length; i++) {
    unlocked.add(levels[i]!.level);
    if (levels[i]!.done < levels[i]!.total) break;
  }

  const courses = path.courses.map((c) => {
    const st = statusByCourse.get(c.course.id);
    const state: CourseState = !unlocked.has(c.level)
      ? "locked"
      : st?.status === "completed"
        ? "completed"
        : st && st.progress > 0
          ? "in_progress"
          : "not_started";
    return { ...c, state, progress: st?.progress ?? 0 };
  });

  const total = path.courses.length;
  const completed = courses.filter((c) => c.state === "completed").length;
  const pct = total ? courses.reduce((s, c) => s + (c.state === "completed" ? 100 : c.progress), 0) / total : 0;
  return { levels, courses, total, completed, pct };
}
