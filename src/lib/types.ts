export type Role = "learner" | "instructor" | "admin";

export type CourseLevel = "beginner" | "intermediate" | "advanced" | "all_level";
export type CourseType = "self_paced" | "live_session" | "blended" | "workshop";
export type CourseStatus = "draft" | "published" | "archived";
export type EnrollmentStatus = "not_started" | "in_progress" | "completed";
export type LessonType = "video" | "pdf" | "text" | "file";
export type PathLevel = "basic" | "intermediate" | "advanced";
export type QuizKind = "quiz" | "pre_test" | "post_test";

export interface Profile {
  id: string;
  full_name: string;
  email: string;
  avatar_url: string | null;
  role: Role;
  department: string | null;
  is_active: boolean;
  created_at: string;
}

export interface Category {
  id: string;
  name: string;
  slug: string;
  color: string;
}

export interface Course {
  id: string;
  title: string;
  slug: string;
  description: string | null;
  thumbnail_url: string | null;
  level: CourseLevel;
  duration_minutes: number;
}

export interface CatalogCourse extends Course {
  type: CourseType;
  status: CourseStatus;
  is_featured: boolean;
  start_date: string | null;
  end_date: string | null;
  requires_approval: boolean;
  created_at: string;
  updated_at: string;
  category: Pick<Category, "id" | "name" | "slug"> | null;
  instructor: Pick<Profile, "id" | "full_name"> | null;
  modules: { count: number }[];
}

export interface Enrollment {
  id: string;
  status: EnrollmentStatus;
  progress_percent: number;
  last_accessed_at: string | null;
  completed_at?: string | null;
  is_favorite?: boolean;
  course:
    | (Course & {
        category: { slug: string; name?: string } | null;
        instructor?: { full_name: string } | null;
        modules: { count: number }[];
      })
    | null;
}

export type AnnouncementCategory = "news" | "maintenance" | "achievement";

export interface Announcement {
  id: string;
  title: string;
  body: string;
  category: AnnouncementCategory;
  created_at: string;
}

export const ROLE_LABEL: Record<Role, string> = {
  learner: "Student",
  instructor: "Instructor",
  admin: "Administrator",
};

export const LEVEL_LABEL: Record<CourseLevel, string> = {
  beginner: "Beginner",
  intermediate: "Intermediate",
  advanced: "Advanced",
  all_level: "All Level",
};

export const TYPE_LABEL: Record<CourseType, string> = {
  self_paced: "Self-paced",
  live_session: "Live Session",
  blended: "Blended",
  workshop: "Workshop",
};

export const STATUS_LABEL: Record<CourseStatus, string> = {
  draft: "Draft",
  published: "Published",
  archived: "Archived",
};

export const QUIZ_KIND_LABEL: Record<QuizKind, string> = {
  quiz: "Quiz",
  pre_test: "Pre-test",
  post_test: "Post-test",
};

export const PATH_LEVEL_LABEL: Record<PathLevel, string> = {
  basic: "Basic (Fundamental)",
  intermediate: "Intermediate",
  advanced: "Advanced",
};
