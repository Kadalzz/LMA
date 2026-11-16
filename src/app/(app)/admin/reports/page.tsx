import type { Metadata } from "next";
import Link from "next/link";
import { Award, BookOpen, CheckCircle2, Download, Percent, Users } from "lucide-react";
import { BarChart, DonutChart, HBarList, LineChart, SERIES } from "@/components/charts/Charts";
import { Avatar } from "@/components/ui/Avatar";
import { buttonClass } from "@/components/ui/Button";
import { Card, CardHeader } from "@/components/ui/Card";
import { EmptyPanel } from "@/components/ui/EmptyState";
import { PageHeader } from "@/components/ui/PageHeader";
import { Table, Td, Th } from "@/components/ui/Table";
import { requireRole } from "@/lib/auth";
import { getCatalog, getCategories } from "@/lib/data/courses";
import { defaultRange, getEnrollmentFacts, inRange, monthsBetween } from "@/lib/data/reports";
import { createClient } from "@/lib/supabase/server";
import { formatDate } from "@/lib/utils";
import { ReportFilters } from "./ReportFilters";

export const metadata: Metadata = { title: "Reports & Analytics" };

export default async function ReportsPage({
  searchParams,
}: {
  searchParams: Promise<{ from?: string; to?: string; category?: string; department?: string }>;
}) {
  const sp = await searchParams;
  await requireRole(["admin", "instructor"]);
  const def = defaultRange();
  const f = { from: sp.from || def.from, to: sp.to || def.to, category: sp.category, department: sp.department };
  const supabase = await createClient();
  const since30 = new Date(Date.now() - 30 * 86400000).toISOString();

  const [facts, categories, courses, { data: profiles }, { data: certs }, { data: attempts }, activity] = await Promise.all([
    getEnrollmentFacts(f),
    getCategories(),
    getCatalog(true),
    supabase.from("profiles").select("id, role, department, is_active"),
    supabase.from("certificates").select("id, issued_at, course_id"),
    supabase.from("quiz_attempts").select("score, submitted_at, quiz:quizzes(course_id)").not("submitted_at", "is", null),
    Promise.all([
      supabase.from("lesson_progress").select("lesson_id", { count: "exact", head: true }).gte("completed_at", since30),
      supabase.from("enrollments").select("id", { count: "exact", head: true }).gte("last_accessed_at", since30),
      supabase.from("assignment_submissions").select("id", { count: "exact", head: true }).gte("submitted_at", since30),
      supabase.from("quiz_attempts").select("id", { count: "exact", head: true }).gte("submitted_at", since30),
      supabase.from("live_session_registrations").select("user_id", { count: "exact", head: true }).eq("attended", true).gte("registered_at", since30),
      supabase.from("discussions").select("id", { count: "exact", head: true }).gte("created_at", since30),
    ]),
  ]);

  const learners = (profiles ?? []).filter((p) => p.role === "learner" && p.is_active && (!f.department || p.department === f.department));
  const departments = [...new Set((profiles ?? []).map((p) => p.department).filter(Boolean))] as string[];
  const enrolledInRange = facts.filter((e) => inRange(e.enrolled_at, f));
  const completedInRange = facts.filter((e) => inRange(e.completed_at, f));
  const completionRate = facts.length ? Math.round((facts.filter((e) => e.status === "completed").length / facts.length) * 100) : 0;
  const scores = (attempts ?? []).map((a) => Number(a.score));
  const avgScore = scores.length ? Math.round(scores.reduce((s, v) => s + v, 0) / scores.length) : 0;

  const months = monthsBetween(f.from, f.to);
  const byMonth = (list: (string | null)[]) => months.map((m) => list.filter((d) => d?.startsWith(m.key)).length);

  const deptCounts = new Map<string, number>();
  learners.forEach((p) => deptCounts.set(p.department ?? "Unassigned", (deptCounts.get(p.department ?? "Unassigned") ?? 0) + 1));
  const catCounts = new Map<string, number>();
  enrolledInRange.forEach((e) => {
    const k = e.course?.category?.name ?? "Other";
    catCounts.set(k, (catCounts.get(k) ?? 0) + 1);
  });
  const topCats = [...catCounts.entries()].sort((a, b) => b[1] - a[1]).slice(0, 6);

  const courseStats = courses
    .map((c) => {
      const list = facts.filter((e) => e.course?.id === c.id);
      const done = list.filter((e) => e.status === "completed").length;
      const sc = (attempts ?? []).filter((a) => (a.quiz as unknown as { course_id: string } | null)?.course_id === c.id).map((a) => Number(a.score));
      return {
        id: c.id,
        title: c.title,
        category: c.category?.name ?? "-",
        enrolled: list.length,
        rate: list.length ? Math.round((done / list.length) * 100) : 0,
        score: sc.length ? Math.round(sc.reduce((s, v) => s + v, 0) / sc.length) : null,
      };
    })
    .filter((c) => !f.category || courses.find((x) => x.id === c.id)?.category?.id === f.category)
    .sort((a, b) => b.enrolled - a.enrolled)
    .slice(0, 10);

  const recent = facts.filter((e) => e.completed_at).sort((a, b) => b.completed_at!.localeCompare(a.completed_at!)).slice(0, 5);
  const certByMonth = byMonth((certs ?? []).map((c) => c.issued_at));
  const [lessons, accessed, submissions, quizzes, attended, posts] = activity.map((r) => r.count ?? 0);
  const exportHref = `/admin/reports/export?${new URLSearchParams(Object.entries(f).filter(([, v]) => v) as [string, string][]).toString()}`;

  return (
    <div className="flex flex-col gap-4">
      <PageHeader
        title="Reports & Analytics"
        description="Monitor learning progress, engagement, and outcomes with detailed reports and insights."
        actions={
          <a href={exportHref} className={buttonClass({ variant: "outline" })}>
            <Download className="size-4" /> Export CSV
          </a>
        }
      />
      <Card id="filters" className="scroll-mt-24">
        <ReportFilters
          from={f.from}
          to={f.to}
          categories={categories.map((c) => ({ value: c.id, label: c.name }))}
          departments={departments.map((d) => ({ value: d, label: d }))}
        />
      </Card>
      {enrolledInRange.length === 0 && completedInRange.length === 0 ? (
        <EmptyPanel
          icon="chart"
          title="Belum ada data untuk periode ini"
          description="Laporan akan muncul setelah ada aktivitas learner pada rentang tanggal yang dipilih."
          action={
            <a href="#filters" className={buttonClass({ variant: "outline" })}>
              Ubah Rentang Tanggal
            </a>
          }
        />
      ) : (
        <>
          <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-5">
            <Kpi icon={<Users className="size-5" />} tone="bg-primary" value={learners.length} label="Active Learners" />
            <Kpi icon={<BookOpen className="size-5" />} tone="bg-success" value={courses.filter((c) => c.status === "published").length} label="Published Courses" />
            <Kpi icon={<CheckCircle2 className="size-5" />} tone="bg-purple" value={completedInRange.length} label="Completions in Period" />
            <Kpi icon={<Percent className="size-5" />} tone="bg-accent" value={`${completionRate}%`} label="Completion Rate" />
            <Kpi icon={<Award className="size-5" />} tone="bg-danger" value={avgScore} label="Average Quiz Score" />
          </div>

          <div className="grid gap-4 xl:grid-cols-3">
            <Card className="flex flex-col gap-3 xl:col-span-2">
              <CardHeader title="Learning Progress Trend" />
              <LineChart
                labels={months.map((m) => m.label)}
                series={[
                  { name: "Enrolled", color: SERIES.blue, values: byMonth(enrolledInRange.map((e) => e.enrolled_at)) },
                  { name: "Completed", color: SERIES.aqua, values: byMonth(completedInRange.map((e) => e.completed_at)) },
                ]}
              />
            </Card>
            <Card className="flex flex-col gap-3">
              <CardHeader title="Course Completion Rate" />
              <DonutChart
                center={`${completionRate}%`}
                caption="Completion Rate"
                items={[
                  { label: "Completed", value: facts.filter((e) => e.status === "completed").length, color: SERIES.aqua },
                  { label: "In Progress", value: facts.filter((e) => e.status === "in_progress").length, color: SERIES.blue },
                  { label: "Not Started", value: facts.filter((e) => e.status === "not_started").length, color: SERIES.orange },
                ]}
              />
            </Card>
          </div>

          <div className="grid gap-4 xl:grid-cols-3">
            <Card className="flex flex-col gap-3">
              <CardHeader title="Course Enrollment by Category" />
              {topCats.length ? <BarChart labels={topCats.map(([k]) => k)} values={topCats.map(([, v]) => v)} /> : <p className="text-[13px] text-muted">No enrollments in this period.</p>}
            </Card>
            <Card className="flex flex-col gap-3">
              <CardHeader title="Certificate Issuance" />
              <BarChart labels={months.map((m) => m.label)} values={certByMonth} />
            </Card>
            <Card className="flex flex-col gap-3">
              <CardHeader title="Learners by Department" />
              <HBarList items={[...deptCounts.entries()].sort((a, b) => b[1] - a[1]).slice(0, 6).map(([label, value]) => ({ label, value }))} />
            </Card>
          </div>

          <div className="grid gap-4 xl:grid-cols-3">
            <Card className="flex flex-col gap-3">
              <CardHeader title="Learner Activity (Last 30 Days)" />
              <HBarList
                items={[
                  { label: "Accessed course", value: accessed },
                  { label: "Lessons completed", value: lessons },
                  { label: "Assignments", value: submissions },
                  { label: "Quizzes taken", value: quizzes },
                  { label: "Live attended", value: attended },
                  { label: "Discussions", value: posts },
                ]}
              />
            </Card>
            <Card className="flex flex-col gap-3 xl:col-span-2">
              <CardHeader title="Top Courses by Enrollment" />
              <Table>
                <thead>
                  <tr>
                    <Th>#</Th>
                    <Th>Course</Th>
                    <Th>Category</Th>
                    <Th>Enrolled</Th>
                    <Th>Completion</Th>
                    <Th>Avg. Quiz</Th>
                  </tr>
                </thead>
                <tbody>
                  {courseStats.map((c, i) => (
                    <tr key={c.id}>
                      <Td>{i + 1}</Td>
                      <Td>
                        <Link href={`/admin/courses/${c.id}/learners`} className="font-semibold text-primary hover:underline">
                          {c.title}
                        </Link>
                      </Td>
                      <Td>{c.category}</Td>
                      <Td>{c.enrolled}</Td>
                      <Td>{c.rate}%</Td>
                      <Td>{c.score ?? "-"}</Td>
                    </tr>
                  ))}
                </tbody>
              </Table>
            </Card>
          </div>

          <Card className="flex flex-col gap-3">
            <CardHeader title="Recent Completions" />
            {recent.length === 0 ? (
              <p className="text-[13px] text-muted">No completions yet.</p>
            ) : (
              <Table>
                <thead>
                  <tr>
                    <Th>Learner</Th>
                    <Th>Course</Th>
                    <Th>Department</Th>
                    <Th>Completed On</Th>
                  </tr>
                </thead>
                <tbody>
                  {recent.map((e) => (
                    <tr key={e.id}>
                      <Td>
                        <span className="flex items-center gap-2">
                          <Avatar name={e.user?.full_name ?? "?"} className="size-7 text-[10px]" />
                          {e.user?.full_name}
                        </span>
                      </Td>
                      <Td>{e.course?.title}</Td>
                      <Td>{e.user?.department ?? "-"}</Td>
                      <Td>{formatDate(e.completed_at!)}</Td>
                    </tr>
                  ))}
                </tbody>
              </Table>
            )}
          </Card>
        </>
      )}
    </div>
  );
}

function Kpi({ icon, tone, value, label }: { icon: React.ReactNode; tone: string; value: React.ReactNode; label: string }) {
  return (
    <div className="flex items-center gap-3 rounded-xl border border-line bg-white p-4">
      <span className={`grid size-12 shrink-0 place-items-center rounded-xl text-white ${tone}`}>{icon}</span>
      <div>
        <p className="text-2xl font-bold text-ink">{value}</p>
        <p className="text-xs text-muted">{label}</p>
      </div>
    </div>
  );
}
