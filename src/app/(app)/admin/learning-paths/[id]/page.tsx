import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Trash2 } from "lucide-react";
import { ContentTabs } from "@/components/admin/AdminTabs";
import { PathForm } from "@/components/admin/PathForm";
import { Badge } from "@/components/ui/Badge";
import { Card, CardHeader } from "@/components/ui/Card";
import { Flash } from "@/components/ui/Flash";
import { ConfirmSubmit, Field, SelectField, SubmitButton } from "@/components/ui/Form";
import { PageHeader } from "@/components/ui/PageHeader";
import { Table, Td, Th } from "@/components/ui/Table";
import { requireRole } from "@/lib/auth";
import { getCatalog, getCategories } from "@/lib/data/courses";
import { createClient } from "@/lib/supabase/server";
import { PATH_LEVEL_LABEL, type PathLevel } from "@/lib/types";
import { addPathCourse, deletePath, removePathCourse, savePath } from "../../content-actions";

export const metadata: Metadata = { title: "Manage Learning Path" };

const ORDER: Record<PathLevel, number> = { basic: 0, intermediate: 1, advanced: 2 };

export default async function AdminPath({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ ok?: string; error?: string }> }) {
  const { id } = await params;
  const sp = await searchParams;
  await requireRole(["admin", "instructor"]);
  const supabase = await createClient();
  const [{ data: path }, { data: items }, courses, categories] = await Promise.all([
    supabase.from("learning_paths").select("id, title, slug, description, category_id, is_published").eq("id", id).maybeSingle(),
    supabase.from("learning_path_courses").select("course_id, level, position, course:courses(title)").eq("path_id", id),
    getCatalog(true),
    getCategories(),
  ]);
  if (!path) notFound();
  const rows = ((items ?? []) as unknown as { course_id: string; level: PathLevel; position: number; course: { title: string } | null }[]).sort(
    (a, b) => ORDER[a.level] - ORDER[b.level] || a.position - b.position,
  );
  const inPath = new Set(rows.map((r) => r.course_id));

  return (
    <div className="flex flex-col gap-4">
      <PageHeader title={path.title} crumbs={[{ label: "Learning Paths", href: "/admin/learning-paths" }, { label: path.title }]} banner={false} />
      <ContentTabs active="paths" />
      <Flash ok={sp.ok} error={sp.error} />
      <Card className="flex flex-col gap-3">
        <CardHeader title={`Courses in this path (${rows.length})`} />
        {rows.length > 0 && (
          <Table>
            <thead>
              <tr>
                <Th>#</Th>
                <Th>Course</Th>
                <Th>Level</Th>
                <Th />
              </tr>
            </thead>
            <tbody>
              {rows.map((r, i) => (
                <tr key={r.course_id}>
                  <Td>{i + 1}</Td>
                  <Td className="font-semibold">{r.course?.title}</Td>
                  <Td>
                    <Badge variant={r.level === "basic" ? "green" : r.level === "intermediate" ? "blue" : "purple"}>{PATH_LEVEL_LABEL[r.level]}</Badge>
                  </Td>
                  <Td className="text-right">
                    <form action={removePathCourse}>
                      <input type="hidden" name="path_id" value={id} />
                      <input type="hidden" name="course_id" value={r.course_id} />
                      <ConfirmSubmit variant="link" message="Remove this course from the path?" className="text-muted hover:text-danger">
                        <Trash2 className="size-4" />
                      </ConfirmSubmit>
                    </form>
                  </Td>
                </tr>
              ))}
            </tbody>
          </Table>
        )}
        <form action={addPathCourse} className="grid gap-3 rounded-lg bg-canvas p-3 md:grid-cols-[2fr_1fr_100px_auto] md:items-end">
          <input type="hidden" name="path_id" value={id} />
          <SelectField label="Add course" name="course_id" placeholder="Select course..." options={courses.filter((c) => !inPath.has(c.id)).map((c) => ({ value: c.id, label: c.title }))} />
          <SelectField label="Level" name="level" options={(Object.keys(PATH_LEVEL_LABEL) as PathLevel[]).map((l) => ({ value: l, label: PATH_LEVEL_LABEL[l] }))} />
          <Field label="Order" name="position" type="number" min={1} defaultValue={rows.length + 1} />
          <SubmitButton>Add</SubmitButton>
        </form>
      </Card>
      <Card className="flex flex-col gap-3">
        <CardHeader title="Path Details" />
        <PathForm action={savePath} initial={path} categories={categories} />
        <form action={deletePath} className="border-t border-line pt-3">
          <input type="hidden" name="id" value={id} />
          <ConfirmSubmit variant="link" message="Delete this learning path? Courses are not deleted.">
            Delete learning path
          </ConfirmSubmit>
        </form>
      </Card>
    </div>
  );
}
