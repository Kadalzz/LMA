import type { Metadata } from "next";
import Link from "next/link";
import { Archive, BarChart3, BookOpen, CircleCheck, Download, FilePen, Pencil, Plus, Trash2, Users } from "lucide-react";
import { ContentTabs } from "@/components/admin/AdminTabs";
import { Badge, categoryVariant } from "@/components/ui/Badge";
import { LinkButton, buttonClass } from "@/components/ui/Button";
import { Card, CardHeader } from "@/components/ui/Card";
import { CourseThumbnail, sceneForCategory } from "@/components/ui/CourseThumbnail";
import { EmptyState } from "@/components/ui/EmptyState";
import { FilterBar } from "@/components/ui/FilterBar";
import { Flash } from "@/components/ui/Flash";
import { ConfirmSubmit, SubmitButton } from "@/components/ui/Form";
import { PageHeader, PageLayout } from "@/components/ui/PageHeader";
import { Pagination, pageParam, paginate } from "@/components/ui/Pagination";
import { Table, Td, Th } from "@/components/ui/Table";
import { requireRole } from "@/lib/auth";
import { getCatalog, getCategories, getEnrollmentCounts } from "@/lib/data/courses";
import { getSettings } from "@/lib/settings";
import { STATUS_LABEL, TYPE_LABEL, type CourseStatus, type CourseType } from "@/lib/types";
import { formatDate, relativeTime } from "@/lib/utils";
import { deleteCategory, deleteCourse, saveCategory, setCourseStatus } from "./actions";

export const metadata: Metadata = { title: "Course Management" };

const STATUS_BADGE: Record<CourseStatus, "green" | "orange" | "red"> = { published: "green", draft: "orange", archived: "red" };

export default async function AdminCoursesPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; category?: string; instructor?: string; status?: string; type?: string; page?: string; ok?: string; error?: string }>;
}) {
  const sp = await searchParams;
  await requireRole(["admin", "instructor"]);
  const [courses, categories, counts, settings] = await Promise.all([getCatalog(true), getCategories(), getEnrollmentCounts(), getSettings()]);
  const q = sp.q?.toLowerCase();
  const list = courses.filter(
    (c) =>
      (!q || c.title.toLowerCase().includes(q)) &&
      (!sp.category || c.category?.id === sp.category) &&
      (!sp.instructor || c.instructor?.id === sp.instructor) &&
      (!sp.status || c.status === sp.status) &&
      (!sp.type || c.type === sp.type),
  );
  const instructors = [...new Map(courses.filter((c) => c.instructor).map((c) => [c.instructor!.id, c.instructor!.full_name])).entries()];
  const page = pageParam(sp.page);
  const pageSize = settings.preferences.items_per_page;
  const recent = [...courses].sort((a, b) => b.created_at.localeCompare(a.created_at)).slice(0, 4);

  return (
    <PageLayout
      header={
        <PageHeader
          title="Course Management"
          description="Create, manage, and organize courses, content, and learning activities."
        />
      }
      aside={
        <>
          <Card className="flex flex-col gap-3">
            <CardHeader title="Course Categories" size="md" />
            {categories.map((c) => (
              <div key={c.id} className="flex items-center gap-2 text-[13px]">
                <Badge variant={categoryVariant(c.name)}>{c.name}</Badge>
                <span className="ml-auto text-muted">{courses.filter((x) => x.category?.id === c.id).length}</span>
                <form action={deleteCategory}>
                  <input type="hidden" name="id" value={c.id} />
                  <ConfirmSubmit variant="link" message={`Delete category "${c.name}"? Courses keep existing without a category.`} className="text-muted hover:text-danger">
                    <Trash2 className="size-3.5" />
                  </ConfirmSubmit>
                </form>
              </div>
            ))}
            <form action={saveCategory} className="flex gap-2 border-t border-line pt-3">
              <input name="name" placeholder="New category" className="h-9 min-w-0 flex-1 rounded-lg border border-line px-3 text-[13px] outline-none focus:border-primary" />
              <SubmitButton size="sm" pendingText="...">
                Add
              </SubmitButton>
            </form>
          </Card>
          <Card className="flex flex-col gap-2.5">
            <CardHeader title="Course Type" size="md" />
            {(Object.keys(TYPE_LABEL) as CourseType[]).map((t) => (
              <Link key={t} href={`/admin/courses?type=${t}`} className="flex items-center justify-between text-[13px] text-ink">
                {TYPE_LABEL[t]}
                <span className="text-muted">{courses.filter((c) => c.type === t).length}</span>
              </Link>
            ))}
          </Card>
          <Card className="flex flex-col gap-3">
            <CardHeader title="Recent Activities" size="md" />
            {recent.map((c) => (
              <div key={c.id} className="flex items-center gap-3">
                <span className="grid size-9 shrink-0 place-items-center rounded-lg bg-primary-light text-primary">
                  <FilePen className="size-4" />
                </span>
                <div className="min-w-0">
                  <p className="text-[13px] font-semibold text-ink">Course created</p>
                  <p className="truncate text-xs text-muted">{c.title}</p>
                  <p className="text-[11px] text-muted">{relativeTime(c.created_at)}</p>
                </div>
              </div>
            ))}
          </Card>
        </>
      }
    >
      <ContentTabs active="courses" />
      <Flash ok={sp.ok} error={sp.error} />
      <div className="grid gap-3 sm:grid-cols-3 2xl:grid-cols-5">
        <Stat icon={<BookOpen className="size-5" />} tone="bg-primary" value={courses.length} label="Total Courses" />
        <Stat icon={<CircleCheck className="size-5" />} tone="bg-success" value={courses.filter((c) => c.status === "published").length} label="Published" />
        <Stat icon={<FilePen className="size-5" />} tone="bg-accent" value={courses.filter((c) => c.status === "draft").length} label="Draft" />
        <Stat icon={<Archive className="size-5" />} tone="bg-danger" value={courses.filter((c) => c.status === "archived").length} label="Archived" />
        <Stat icon={<Users className="size-5" />} tone="bg-purple" value={instructors.length} label="Instructors" />
      </div>
      <Card className="flex flex-col gap-4">
        <div className="flex flex-wrap items-center gap-3">
          <div className="min-w-0 flex-1">
            <FilterBar
              placeholder="Search courses..."
              selects={[
                { name: "category", label: "All Categories", options: categories.map((c) => ({ value: c.id, label: c.name })) },
                { name: "instructor", label: "All Instructors", options: instructors.map(([value, label]) => ({ value, label })) },
                { name: "status", label: "All Status", options: (Object.keys(STATUS_LABEL) as CourseStatus[]).map((s) => ({ value: s, label: STATUS_LABEL[s] })) },
                { name: "type", label: "All Types", options: (Object.keys(TYPE_LABEL) as CourseType[]).map((t) => ({ value: t, label: TYPE_LABEL[t] })) },
              ]}
            />
          </div>
          <a href="/admin/courses/export" className={buttonClass({ variant: "outline" })}>
            <Download className="size-4" /> Export
          </a>
          <LinkButton href="/admin/courses/new">
            <Plus className="size-4" /> Create Course
          </LinkButton>
        </div>
        {list.length === 0 ? (
          <EmptyState title="No courses found" action={<LinkButton href="/admin/courses/new">Create Course</LinkButton>} />
        ) : (
          <Table>
            <thead>
              <tr>
                <Th>Course Title</Th>
                <Th>Category</Th>
                <Th>Instructor</Th>
                <Th>Type</Th>
                <Th>Enrolled</Th>
                <Th>Status</Th>
                <Th>Created</Th>
                <Th className="text-right">Actions</Th>
              </tr>
            </thead>
            <tbody>
              {paginate(list, page, pageSize).map((c) => (
                <tr key={c.id}>
                  <Td>
                    <div className="flex items-center gap-3">
                      <CourseThumbnail src={c.thumbnail_url} alt={c.title} scene={sceneForCategory(c.category?.slug)} className="h-10 w-14 shrink-0 rounded-md" />
                      <div className="min-w-0">
                        <Link href={`/admin/courses/${c.id}`} className="font-semibold text-primary hover:underline">
                          {c.title}
                        </Link>
                        {c.description && <p className="line-clamp-1 text-xs text-muted">{c.description}</p>}
                      </div>
                    </div>
                  </Td>
                  <Td>{c.category ? <Badge variant={categoryVariant(c.category.name)}>{c.category.name}</Badge> : "-"}</Td>
                  <Td>{c.instructor?.full_name ?? "-"}</Td>
                  <Td>
                    <Badge variant="blue">{TYPE_LABEL[c.type]}</Badge>
                  </Td>
                  <Td>{counts.get(c.id) ?? 0}</Td>
                  <Td>
                    <Badge variant={STATUS_BADGE[c.status]}>{STATUS_LABEL[c.status]}</Badge>
                  </Td>
                  <Td>{formatDate(c.created_at)}</Td>
                  <Td>
                    <div className="flex items-center justify-end gap-1">
                      <Link href={`/admin/courses/${c.id}`} className="grid size-8 place-items-center rounded-md hover:bg-canvas" aria-label="Edit">
                        <Pencil className="size-4 text-ink" />
                      </Link>
                      <Link href={`/admin/courses/${c.id}/learners`} className="grid size-8 place-items-center rounded-md hover:bg-canvas" aria-label="Learners">
                        <BarChart3 className="size-4 text-ink" />
                      </Link>
                      <form action={setCourseStatus}>
                        <input type="hidden" name="id" value={c.id} />
                        <input type="hidden" name="status" value={c.status === "published" ? "archived" : "published"} />
                        <SubmitButton variant={c.status === "published" ? "soft" : "primary"} size="sm" pendingText="...">
                          {c.status === "published" ? "Archive" : "Publish"}
                        </SubmitButton>
                      </form>
                      <form action={deleteCourse}>
                        <input type="hidden" name="id" value={c.id} />
                        <ConfirmSubmit variant="link" message={`Delete "${c.title}" with all modules, enrollments and certificates?`} className="px-2 text-muted hover:text-danger">
                          <Trash2 className="size-4" />
                        </ConfirmSubmit>
                      </form>
                    </div>
                  </Td>
                </tr>
              ))}
            </tbody>
          </Table>
        )}
        <Pagination page={page} pageSize={pageSize} total={list.length} basePath="/admin/courses" params={sp} noun="courses" />
      </Card>
    </PageLayout>
  );
}

function Stat({ icon, tone, value, label }: { icon: React.ReactNode; tone: string; value: number; label: string }) {
  return (
    <div className="flex items-center gap-3 rounded-xl border border-line bg-white p-3.5">
      <span className={`grid size-11 shrink-0 place-items-center rounded-xl text-white ${tone}`}>{icon}</span>
      <div>
        <p className="text-xl font-bold text-ink">{value}</p>
        <p className="text-xs text-muted">{label}</p>
      </div>
    </div>
  );
}
