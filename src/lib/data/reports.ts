import { createClient } from "@/lib/supabase/server";

export interface ReportFilters {
  from: string;
  to: string;
  category?: string;
  department?: string;
}

export interface EnrollmentFact {
  id: string;
  status: "not_started" | "in_progress" | "completed";
  progress_percent: number;
  enrolled_at: string;
  completed_at: string | null;
  user: { id: string; full_name: string; department: string | null } | null;
  course: { id: string; title: string; category: { id: string; name: string } | null } | null;
}

export function defaultRange() {
  const now = new Date();
  const from = new Date(now.getFullYear(), now.getMonth() - 8, 1);
  return { from: from.toISOString().slice(0, 10), to: now.toISOString().slice(0, 10) };
}

export function monthsBetween(from: string, to: string) {
  const out: { key: string; label: string }[] = [];
  const d = new Date(`${from.slice(0, 7)}-01T00:00:00Z`);
  const end = new Date(`${to.slice(0, 7)}-01T00:00:00Z`);
  while (d <= end && out.length < 24) {
    out.push({ key: d.toISOString().slice(0, 7), label: d.toLocaleDateString("en-US", { month: "short", timeZone: "UTC" }) });
    d.setUTCMonth(d.getUTCMonth() + 1);
  }
  return out;
}

export async function getEnrollmentFacts(f: ReportFilters) {
  const supabase = await createClient();
  const { data } = await supabase
    .from("enrollments")
    .select("id, status, progress_percent, enrolled_at, completed_at, user:profiles!enrollments_user_id_fkey(id, full_name, department), course:courses(id, title, category:categories(id, name))")
    .order("enrolled_at", { ascending: false });
  return ((data ?? []) as unknown as EnrollmentFact[]).filter(
    (e) => (!f.category || e.course?.category?.id === f.category) && (!f.department || e.user?.department === f.department),
  );
}

export function inRange(value: string | null, f: ReportFilters) {
  if (!value) return false;
  const d = value.slice(0, 10);
  return d >= f.from && d <= f.to;
}
