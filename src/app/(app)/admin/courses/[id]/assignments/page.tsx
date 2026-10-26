import type { Metadata } from "next";
import Link from "next/link";
import { CourseTabs } from "@/components/admin/AdminTabs";
import { AssignmentForm } from "@/components/admin/AssignmentForm";
import { Badge } from "@/components/ui/Badge";
import { LinkButton } from "@/components/ui/Button";
import { Card, CardHeader } from "@/components/ui/Card";
import { EmptyState } from "@/components/ui/EmptyState";
import { Flash } from "@/components/ui/Flash";
import { PageHeader } from "@/components/ui/PageHeader";
import { Table, Td, Th } from "@/components/ui/Table";
import { requireRole } from "@/lib/auth";
import { getAdminCourse } from "@/lib/data/admin";
import { createClient } from "@/lib/supabase/server";
import { formatDate, formatTime } from "@/lib/utils";
import { saveAssignment } from "../../actions";

export const metadata: Metadata = { title: "Assignments" };

export default async function CourseAssignments({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ ok?: string; error?: string }> }) {
  const { id } = await params;
  const sp = await searchParams;
  await requireRole(["admin", "instructor"]);
  const course = await getAdminCourse(id);
  const supabase = await createClient();
  const { data } = await supabase
    .from("assignments")
    .select("id, title, type, due_at, max_score, submissions:assignment_submissions(status)")
    .eq("course_id", id)
    .order("due_at", { ascending: true, nullsFirst: false });
  const rows = (data ?? []) as unknown as { id: string; title: string; type: string; due_at: string | null; max_score: number; submissions: { status: string }[] }[];

  return (
    <div className="mx-auto flex w-full max-w-5xl flex-col gap-4">
      <PageHeader title={course.title} crumbs={[{ label: "Course Management", href: "/admin/courses" }, { label: course.title, href: `/admin/courses/${id}` }, { label: "Assignments" }]} banner={false} />
      <CourseTabs id={id} active="assignments" />
      <Flash ok={sp.ok} error={sp.error} />
      <Card className="flex flex-col gap-3">
        <CardHeader title="Assignments" />
        {rows.length === 0 ? (
          <EmptyState title="No assignments yet" description="Create the first assignment below." />
        ) : (
          <Table>
            <thead>
              <tr>
                <Th>Title</Th>
                <Th>Type</Th>
                <Th>Due</Th>
                <Th>Submitted</Th>
                <Th>To grade</Th>
                <Th />
              </tr>
            </thead>
            <tbody>
              {rows.map((a) => {
                const pending = a.submissions.filter((s) => s.status === "submitted").length;
                return (
                  <tr key={a.id}>
                    <Td>
                      <Link href={`/admin/courses/${id}/assignments/${a.id}`} className="font-semibold text-primary hover:underline">
                        {a.title}
                      </Link>
                    </Td>
                    <Td className="capitalize">{a.type}</Td>
                    <Td>{a.due_at ? `${formatDate(a.due_at)} ${formatTime(a.due_at)}` : "-"}</Td>
                    <Td>{a.submissions.filter((s) => s.status !== "in_progress").length}</Td>
                    <Td>{pending > 0 ? <Badge variant="orange">{pending} pending</Badge> : <Badge variant="green">Up to date</Badge>}</Td>
                    <Td className="text-right">
                      <LinkButton href={`/admin/courses/${id}/assignments/${a.id}`} variant="outline" size="sm">
                        Manage & Grade
                      </LinkButton>
                    </Td>
                  </tr>
                );
              })}
            </tbody>
          </Table>
        )}
      </Card>
      <Card className="flex flex-col gap-3">
        <CardHeader title="Create Assignment" />
        <AssignmentForm action={saveAssignment} courseId={id} />
      </Card>
    </div>
  );
}
