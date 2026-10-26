import type { Metadata } from "next";
import { ArrowDown, ArrowUp, FileText, PlayCircle, Plus, Trash2 } from "lucide-react";
import { CourseTabs } from "@/components/admin/AdminTabs";
import { LessonFields } from "@/components/admin/LessonFields";
import { Card } from "@/components/ui/Card";
import { EmptyState } from "@/components/ui/EmptyState";
import { Flash } from "@/components/ui/Flash";
import { ConfirmSubmit, Field, SubmitButton } from "@/components/ui/Form";
import { PageHeader } from "@/components/ui/PageHeader";
import { requireRole } from "@/lib/auth";
import { getAdminCourse } from "@/lib/data/admin";
import { createClient } from "@/lib/supabase/server";
import { formatDuration } from "@/lib/utils";
import { deleteLesson, deleteModule, moveModule, saveLesson, saveModule } from "../../actions";

export const metadata: Metadata = { title: "Modules & Lessons" };

export default async function CourseContentPage({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ ok?: string; error?: string }> }) {
  const { id } = await params;
  const sp = await searchParams;
  await requireRole(["admin", "instructor"]);
  const course = await getAdminCourse(id);
  const supabase = await createClient();
  const { data } = await supabase
    .from("modules")
    .select("id, title, description, position, lessons(id, title, type, content_url, body, duration_minutes, position)")
    .eq("course_id", id)
    .order("position");
  const modules = (data ?? []).map((m) => ({ ...m, lessons: [...(m.lessons ?? [])].sort((a, b) => a.position - b.position) }));

  return (
    <div className="mx-auto flex w-full max-w-5xl flex-col gap-4">
      <PageHeader title={course.title} crumbs={[{ label: "Course Management", href: "/admin/courses" }, { label: course.title, href: `/admin/courses/${id}` }, { label: "Modules & Lessons" }]} banner={false} />
      <CourseTabs id={id} active="content" />
      <Flash ok={sp.ok} error={sp.error} />
      <p className="text-[13px] text-muted">
        {modules.length} modules · {modules.reduce((s, m) => s + m.lessons.length, 0)} lessons · total {formatDuration(course.duration_minutes)} (calculated from lesson durations)
      </p>

      {modules.length === 0 && (
        <Card>
          <EmptyState title="No modules yet" description="Add the first module below, then add lessons inside it." />
        </Card>
      )}

      {modules.map((m, i) => (
        <Card key={m.id} className="flex flex-col gap-3">
          <div className="flex flex-wrap items-center gap-2">
            <span className="grid size-8 place-items-center rounded-full bg-primary-light text-[13px] font-bold text-primary">{i + 1}</span>
            <details className="group min-w-0 flex-1">
              <summary className="cursor-pointer list-none [&::-webkit-details-marker]:hidden">
                <p className="text-[16px] font-bold text-ink">{m.title}</p>
                {m.description && <p className="text-xs text-muted">{m.description}</p>}
                <span className="text-xs font-medium text-primary group-open:hidden">Edit module</span>
              </summary>
              <form action={saveModule} className="mt-3 grid gap-3 md:grid-cols-[1fr_1fr_auto] md:items-end">
                <input type="hidden" name="course_id" value={id} />
                <input type="hidden" name="id" value={m.id} />
                <Field label="Module title" name="title" required defaultValue={m.title} />
                <Field label="Description" name="description" defaultValue={m.description ?? ""} />
                <SubmitButton size="md">Save</SubmitButton>
              </form>
            </details>
            <form action={moveModule}>
              <input type="hidden" name="course_id" value={id} />
              <input type="hidden" name="id" value={m.id} />
              <input type="hidden" name="dir" value="-1" />
              <button disabled={i === 0} className="grid size-8 place-items-center rounded-md border border-line disabled:opacity-30" aria-label="Move up">
                <ArrowUp className="size-4" />
              </button>
            </form>
            <form action={moveModule}>
              <input type="hidden" name="course_id" value={id} />
              <input type="hidden" name="id" value={m.id} />
              <input type="hidden" name="dir" value="1" />
              <button disabled={i === modules.length - 1} className="grid size-8 place-items-center rounded-md border border-line disabled:opacity-30" aria-label="Move down">
                <ArrowDown className="size-4" />
              </button>
            </form>
            <form action={deleteModule}>
              <input type="hidden" name="id" value={m.id} />
              <ConfirmSubmit variant="link" message={`Delete module "${m.title}" and all of its lessons?`} className="grid size-8 place-items-center text-muted hover:text-danger">
                <Trash2 className="size-4" />
              </ConfirmSubmit>
            </form>
          </div>

          <ul className="flex flex-col divide-y divide-line rounded-lg border border-line">
            {m.lessons.length === 0 && <li className="px-4 py-3 text-[13px] text-muted">No lessons yet.</li>}
            {m.lessons.map((l) => (
              <li key={l.id} className="px-4 py-2.5">
                <details className="group">
                  <summary className="flex cursor-pointer list-none items-center gap-3 [&::-webkit-details-marker]:hidden">
                    {l.type === "video" ? <PlayCircle className="size-4 text-primary" /> : <FileText className="size-4 text-primary" />}
                    <span className="flex-1 text-[13px] font-medium text-ink">{l.title}</span>
                    <span className="text-xs text-muted">
                      {l.type.toUpperCase()} · {formatDuration(l.duration_minutes)} {l.content_url ? "· has material" : "· no material"}
                    </span>
                    <span className="text-xs font-medium text-primary">Edit</span>
                  </summary>
                  <form action={saveLesson} className="mt-3 flex flex-col gap-3 rounded-lg bg-canvas p-3">
                    <input type="hidden" name="course_id" value={id} />
                    <input type="hidden" name="module_id" value={m.id} />
                    <input type="hidden" name="id" value={l.id} />
                    <LessonFields initial={l} />
                    <div className="flex justify-end">
                      <SubmitButton>Save Lesson</SubmitButton>
                    </div>
                  </form>
                  <form action={deleteLesson} className="mt-2 text-right">
                    <input type="hidden" name="id" value={l.id} />
                    <ConfirmSubmit variant="link" message={`Delete lesson "${l.title}"?`} className="text-xs">
                      Delete lesson
                    </ConfirmSubmit>
                  </form>
                </details>
              </li>
            ))}
          </ul>

          <details className="rounded-lg border border-dashed border-line p-3">
            <summary className="flex cursor-pointer list-none items-center gap-2 text-[13px] font-semibold text-primary [&::-webkit-details-marker]:hidden">
              <Plus className="size-4" /> Add lesson to this module
            </summary>
            <form action={saveLesson} className="mt-3 flex flex-col gap-3">
              <input type="hidden" name="course_id" value={id} />
              <input type="hidden" name="module_id" value={m.id} />
              <LessonFields />
              <div className="flex justify-end">
                <SubmitButton pendingText="Uploading...">Add Lesson</SubmitButton>
              </div>
            </form>
          </details>
        </Card>
      ))}

      <Card>
        <form action={saveModule} className="grid gap-3 md:grid-cols-[1fr_1fr_auto] md:items-end">
          <input type="hidden" name="course_id" value={id} />
          <Field label="New module title" name="title" required placeholder={`Module ${modules.length + 1}`} />
          <Field label="Description" name="description" />
          <SubmitButton>
            <Plus className="size-4" /> Add Module
          </SubmitButton>
        </form>
      </Card>
    </div>
  );
}
