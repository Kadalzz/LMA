import { SegmentTabs } from "@/components/ui/Tabs";

const CONTENT = [
  { key: "courses", label: "Courses", href: "/admin/courses" },
  { key: "paths", label: "Learning Paths", href: "/admin/learning-paths" },
  { key: "sessions", label: "Live Sessions", href: "/admin/live-sessions" },
  { key: "resources", label: "Resources", href: "/admin/resources" },
] as const;

export function ContentTabs({ active }: { active: (typeof CONTENT)[number]["key"] }) {
  return <SegmentTabs items={CONTENT.map((t) => ({ label: t.label, href: t.href, active: t.key === active }))} />;
}

const COURSE = [
  { key: "details", label: "Details", path: "" },
  { key: "content", label: "Modules & Lessons", path: "/content" },
  { key: "assignments", label: "Assignments", path: "/assignments" },
  { key: "quizzes", label: "Quizzes", path: "/quizzes" },
  { key: "learners", label: "Learners", path: "/learners" },
  { key: "requests", label: "Permintaan", path: "/requests" },
  { key: "feedback", label: "Ulasan & Feedback", path: "/feedback" },
] as const;

export function CourseTabs({ id, active }: { id: string; active: (typeof COURSE)[number]["key"] }) {
  return <SegmentTabs items={COURSE.map((t) => ({ label: t.label, href: `/admin/courses/${id}${t.path}`, active: t.key === active }))} />;
}
