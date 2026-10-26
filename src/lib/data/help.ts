import { BookOpen, CircleHelp, ClipboardList, Lightbulb, MonitorPlay, Award, Settings2, UserRound } from "lucide-react";

export const HELP_TOPICS = [
  { key: "Getting Started", text: "Learn the basics and set up your account", icon: MonitorPlay, tone: "bg-primary text-white" },
  { key: "Courses & Learning", text: "Access courses, learning path, and track progress", icon: BookOpen, tone: "bg-purple text-white" },
  { key: "Live Sessions", text: "Join, troubleshoot, and use live session features", icon: MonitorPlay, tone: "bg-success text-white" },
  { key: "Assignments", text: "Submit assignments and take quizzes", icon: ClipboardList, tone: "bg-accent text-white" },
  { key: "Certificates", text: "Download and verify your certificates", icon: Award, tone: "bg-danger text-white" },
  { key: "Technical", text: "Login, system issues, browser compatibility", icon: Settings2, tone: "bg-[#0d9488] text-white" },
  { key: "Account", text: "Manage your profile, preferences, and privacy", icon: UserRound, tone: "bg-primary text-white" },
  { key: "General", text: "Other questions and useful information", icon: Lightbulb, tone: "bg-purple text-white" },
] as const;

export const TICKET_STATUS = {
  open: { label: "Open", variant: "blue" },
  in_progress: { label: "In Progress", variant: "yellow" },
  resolved: { label: "Resolved", variant: "green" },
  closed: { label: "Closed", variant: "gray" },
} as const;

export const FAQ = [
  { q: "How do I enroll in a course?", a: "Open Courses, choose a course, then click Enroll Now on the course page." },
  { q: "Why can't I open a lesson?", a: "Lessons are available after you enroll in the course. If you are enrolled and still cannot open it, submit a ticket." },
  { q: "When do I get my certificate?", a: "Certificates are issued automatically when you complete every lesson in a course." },
  { q: "Can I retake a quiz?", a: "Yes. You can retake quizzes and your best score is used." },
  { q: "I forgot my password.", a: "Click 'Lupa password?' on the login page and follow the instructions sent to your email." },
];

export const HELP_ICON = CircleHelp;
