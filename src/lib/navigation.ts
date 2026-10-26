import type { Role } from "@/lib/types";

export interface NavItem {
  label: string;
  href: string;
  icon: string;
  roles?: Role[];
}

const nav = (name: string) => `/figma/nav/${name}.svg`;

export const LEARNER_NAV: NavItem[] = [
  { label: "Dashboard", href: "/dashboard", icon: nav("dashboard") },
  { label: "My Learning", href: "/my-learning", icon: nav("my-learning") },
  { label: "Courses", href: "/courses", icon: nav("courses") },
  { label: "Learning Path", href: "/learning-path", icon: nav("learning-path") },
  { label: "Live Session", href: "/live-session", icon: nav("live-session") },
  { label: "Assignments", href: "/assignments", icon: nav("assignments") },
  { label: "Quizzes", href: "/quizzes", icon: nav("quizzes") },
  { label: "Certificates", href: "/certificates", icon: nav("certificates") },
  { label: "Discussion", href: "/discussion", icon: nav("discussion") },
  { label: "Calendar", href: "/calendar", icon: nav("calendar") },
  { label: "Resources", href: "/resources", icon: nav("resources") },
  { label: "Help & Support", href: "/help", icon: nav("help") },
];

export const ADMIN_NAV: NavItem[] = [
  { label: "User Management", href: "/admin/users", icon: nav("users"), roles: ["admin"] },
  { label: "Course Management", href: "/admin/courses", icon: nav("course-management"), roles: ["admin", "instructor"] },
  { label: "Reports & Analytics", href: "/admin/reports", icon: nav("reports"), roles: ["admin", "instructor"] },
  { label: "Settings", href: "/admin/settings", icon: nav("settings"), roles: ["admin"] },
];

export function canAccess(item: NavItem, role: Role) {
  return !item.roles || item.roles.includes(role);
}
