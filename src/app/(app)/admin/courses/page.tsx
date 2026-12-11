import type { Metadata } from "next";
import Link from "next/link";
import { Download } from "lucide-react";
import { ContentTabs } from "@/components/admin/AdminTabs";
import { CourseModal } from "@/components/admin/CourseModal";
import { Avatar } from "@/components/ui/Avatar";
import { Badge, categoryVariant, type BadgeVariant } from "@/components/ui/Badge";
import { LinkButton, buttonClass } from "@/components/ui/Button";
import { Card, CardHeader } from "@/components/ui/Card";
import { CourseThumbnail, sceneForCategory } from "@/components/ui/CourseThumbnail";
import { EmptyPanel, EmptyState, Highlight, NoResults, SearchSummary, clearParam } from "@/components/ui/EmptyState";
import { FilterBar } from "@/components/ui/FilterBar";
import { ConfirmSubmit, SubmitButton } from "@/components/ui/Form";
import { LibIcon, type LibIconName } from "@/components/ui/Icon";
import { PageHeader, PageLayout } from "@/components/ui/PageHeader";
import { Pagination, pageParam, paginate } from "@/components/ui/Pagination";
import { Table, Td, Th } from "@/components/ui/Table";
import { requireRole } from "@/lib/auth";
import { getStaff } from "@/lib/data/admin";
import { getCatalog, getCategories, getEnrollmentCounts } from "@/lib/data/courses";
import { getSettings } from "@/lib/settings";
import { STATUS_LABEL, TYPE_LABEL, type CourseStatus, type CourseType } from "@/lib/types";
import { cn, formatDate, relativeTime } from "@/lib/utils";
import { deleteCategory, deleteCourse, saveCategory, saveCourseForm, setCourseStatus } from "./actions";

export const metadata: Metadata = { title: "Course Management" };

const STATUS_BADGE: Record<CourseStatus, "green" | "orange" | "red"> = { published: "green", draft: "orange", archived: "red" };
const TONE: Record<BadgeVariant, string> = {
  blue: "bg-primary text-white",
  green: "bg-success text-white",
  orange: "bg-accent text-white",
  purple: "bg-purple text-white",
  red: "bg-danger text-white",
  yellow: "bg-warning text-white",
  gray: "bg-canvas text-muted",
};
const TYPE_LOOK: Record<CourseType, { icon: LibIconName; tone: string }> = {
  self_paced: { icon: "book-open", tone: "bg-primary text-white" },
  live_session: { icon: "video", tone: "bg-success text-white" },
  blended: { icon: "route", tone: "bg-purple text-white" },
  workshop: { icon: "lightbulb", tone: "bg-accent text-white" },
};

export default async function AdminCoursesPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; category?: string; instructor?: string; status?: string; type?: string; page?: string; new?: string; edit?: string }>;
}) {
  const sp = await searchParams;
  const { user } = await requireRole(["admin", "instructor"]);
  const [courses, categories, counts, settings, staff] = await Promise.all([getCatalog(true), getCategories(), getEnrollmentCounts(), getSettings(), getStaff()]);
  const q = sp.q?.toLowerCase();
  const list = courses.filter(
    (c) =>
      (!q || `${c.title} ${c.description ?? ""}`.toLowerCase().includes(q)) &&
      (!sp.category || c.category?.id === sp.category) &&
      (!sp.instructor || c.instructor?.id === sp.instructor) &&
      (!sp.status || c.status === sp.status) &&
      (!sp.type || c.type === sp.type),
  );
  const instructors = [...new Map(courses.filter((c) => c.instructor).map((c) => [c.instructor!.id, c.instructor!.full_name])).entries()];
  const page = pageParam(sp.page);
  const pageSize = settings.preferences.items_per_page;
  const recent = [...courses].sort((a, b) => b.updated_at.localeCompare(a.updated_at)).slice(0, 4);

  const base = { ...sp, new: undefined, edit: undefined };
  const clearHref = clearParam("/admin/courses", base);
  const closeHref = clearParam("/admin/courses", base, "new");
  const withParam = (k: string, v: string) => `/admin/courses?${new URLSearchParams({ ...(sp.q ? { q: sp.q } : {}), [k]: v })}`;
  const editing = sp.edit ? courses.find((c) => c.id === sp.edit) : undefined;
  const defaultCategory = categories.find((c) => c.slug === settings.defaults.course_category)?.id;
  const modal =
    sp.new || editing ? (
      <CourseModal
        action={saveCourseForm}
        categories={categories}
        staff={staff}
        closeHref={closeHref}
        initial={
          editing
            ? {
                id: editing.id,
                title: editing.title,
                description: editing.description,
                category_id: editing.category?.id,
                instructor_id: editing.instructor?.id,
                level: editing.level,
                type: editing.type,
                thumbnail_name: editing.thumbnail_url?.split("/").pop() ?? null,
                start_date: editing.start_date,
                end_date: editing.end_date,
                requires_approval: editing.requires_approval,
              }
            : { category_id: defaultCategory, instructor_id: user.id }
        }
      />
    ) : null;
  const header = <PageHeader title="Course Management" description="Create, manage, and organize courses, content, and learning activities." />;
  const createButton = (
    <LinkButton href={withParam("new", "1")} scroll={false} className="h-auto min-h-[66px]">
      <LibIcon name="plus" size={16} /> Create Course
    </LinkButton>
  );

  if (courses.length === 0) {
    return (
      <div className="flex min-h-[calc(100vh-112px)] flex-col gap-4">
        {header}
        <EmptyPanel
          icon="book-open"
          title="Belum ada course"
          description="Buat course pertama untuk mulai menyusun materi pembelajaran."
          action={
            <LinkButton href={withParam("new", "1")} variant="outline" scroll={false}>
              + Create Course
            </LinkButton>
          }
        />
        {modal}
      </div>
    );
  }

  return (
    <PageLayout
      header={header}
      aside={
        <>
          <Card className="flex flex-col gap-2.5">
            <CardHeader title="Course Categories" size="md" href="#categories" linkLabel="Manage" />
            {categories.map((c) => (
              <div key={c.id} className="group flex items-center gap-2.5 text-[13px]">
                <span className={cn("grid size-5 place-items-center rounded", TONE[categoryVariant(c.name)])}>
                  <LibIcon name="folder" size={11} />
                </span>
                <Link href={`/admin/courses?category=${c.id}`} className="flex-1 text-ink hover:text-primary">
                  {c.name}
                </Link>
                <span className="text-muted">{courses.filter((x) => x.category?.id === c.id).length}</span>
                <form action={deleteCategory} className="hidden group-hover:block">
                  <input type="hidden" name="id" value={c.id} />
                  <ConfirmSubmit
                    variant="link"
                    ariaLabel={`Hapus kategori ${c.name}`}
                    className="text-muted hover:text-danger"
                    title="Hapus kategori ini?"
                    message={`Kategori "${c.name}" akan dihapus. Course di dalamnya tetap ada tanpa kategori.`}
                    confirmLabel="Ya, Hapus Kategori"
                  >
                    <LibIcon name="x" size={12} />
                  </ConfirmSubmit>
                </form>
              </div>
            ))}
            <form id="categories" action={saveCategory} className="flex scroll-mt-24 gap-2 border-t border-line pt-3">
              <input name="name" placeholder="Kategori baru" className="h-9 min-w-0 flex-1 rounded-lg border border-line px-3 text-[13px] outline-none focus:border-primary" />
              <SubmitButton size="sm" pendingText="...">
                Tambah
              </SubmitButton>
            </form>
          </Card>
          <Card className="flex flex-col gap-2.5">
            <CardHeader title="Course Type" size="md" />
            {(Object.keys(TYPE_LABEL) as CourseType[]).map((t) => (
              <Link key={t} href={`/admin/courses?type=${t}`} className="flex items-center gap-2.5 text-[13px] text-ink">
                <span className={cn("grid size-6 place-items-center rounded-md", TYPE_LOOK[t].tone)}>
                  <LibIcon name={TYPE_LOOK[t].icon} size={12} />
                </span>
                <span className="flex-1">{TYPE_LABEL[t]}</span>
                <span className="text-muted">{courses.filter((c) => c.type === t).length}</span>
              </Link>
            ))}
          </Card>
          <Card className="flex flex-col gap-3">
            <CardHeader title="Recent Activities" size="md" />
            {recent.map((c) => {
              const created = c.updated_at === c.created_at;
              const look =
                c.status === "archived"
                  ? { icon: "x" as const, tone: "bg-danger-light text-danger", label: "Course archived" }
                  : created
                    ? { icon: "plus" as const, tone: "bg-success-light text-success", label: "New course created" }
                    : { icon: "edit" as const, tone: "bg-primary-light text-primary", label: "Course updated" };
              return (
                <div key={c.id} className="flex items-start gap-3">
                  <span className={cn("grid size-8 shrink-0 place-items-center rounded-lg", look.tone)}>
                    <LibIcon name={look.icon} size={14} />
                  </span>
                  <div className="min-w-0">
                    <p className="text-[13px] font-semibold text-navy-dark">{look.label}</p>
                    <p className="truncate text-xs text-ink">{c.title}</p>
                    <p className="text-[11px] text-muted">{relativeTime(c.updated_at)}</p>
                  </div>
                </div>
              );
            })}
          </Card>
        </>
      }
    >
      <ContentTabs active="courses" />
      <div className="grid gap-3 sm:grid-cols-3 2xl:grid-cols-6">
        <Stat icon="book-open" tone="bg-primary" value={courses.length} label="Total Courses" />
        <Stat icon="check" tone="bg-success" value={courses.filter((c) => c.status === "published").length} label="Published" />
        <Stat icon="clock" tone="bg-accent" value={courses.filter((c) => c.status === "draft").length} label="Draft" />
        <Stat icon="x" tone="bg-danger" value={courses.filter((c) => c.status === "archived").length} label="Archived" />
        <Stat icon="users" tone="bg-purple" value={instructors.length} label="Instructors" />
        {createButton}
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
          <Link href="/admin/courses" className={buttonClass({ variant: "outline" })}>
            Reset
          </Link>
          <a href="/admin/courses/export" className={buttonClass({ variant: "outline" })}>
            <Download className="size-4" /> Export
          </a>
        </div>
        {sp.q && list.length > 0 && <SearchSummary count={list.length} query={sp.q} clearHref={clearHref} />}
        {list.length === 0 ? (
          sp.q ? (
            <NoResults query={sp.q} clearHref={clearHref} />
          ) : (
            <EmptyState icon="book-open" title="Tidak ada course di filter ini" description="Coba ubah filter yang dipilih." className="py-12" />
          )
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
                <Th>Last Updated</Th>
                <Th className="text-right">Actions</Th>
              </tr>
            </thead>
            <tbody>
              {paginate(list, page, pageSize).map((c) => (
                <tr key={c.id}>
                  <Td>
                    <div className="flex items-center gap-3">
                      <CourseThumbnail src={c.thumbnail_url} alt={c.title} scene={sceneForCategory(c.category?.slug)} className="h-9 w-12 shrink-0 rounded-md" />
                      <div className="min-w-0">
                        <Link href={`/admin/courses/${c.id}`} className="font-semibold text-navy-dark hover:text-primary">
                          <Highlight text={c.title} query={sp.q} />
                        </Link>
                        {c.description && (
                          <p className="line-clamp-1 text-xs text-muted">
                            <Highlight text={c.description} query={sp.q} />
                          </p>
                        )}
                      </div>
                    </div>
                  </Td>
                  <Td>{c.category ? <Badge variant={categoryVariant(c.category.name)}>{c.category.name}</Badge> : "-"}</Td>
                  <Td>
                    {c.instructor ? (
                      <span className="flex items-center gap-2">
                        <Avatar name={c.instructor.full_name} className="size-6 text-[9px]" />
                        {c.instructor.full_name}
                      </span>
                    ) : (
                      "-"
                    )}
                  </Td>
                  <Td>
                    <Badge variant={c.type === "live_session" ? "green" : "blue"}>{TYPE_LABEL[c.type]}</Badge>
                  </Td>
                  <Td>{counts.get(c.id) ?? 0}</Td>
                  <Td>
                    <Badge variant={STATUS_BADGE[c.status]}>{STATUS_LABEL[c.status]}</Badge>
                  </Td>
                  <Td className="whitespace-nowrap text-muted">{formatDate(c.updated_at)}</Td>
                  <Td>
                    <div className="flex items-center justify-end gap-0.5">
                      <Link href={withParam("edit", c.id)} scroll={false} aria-label={`Edit ${c.title}`} className="grid size-8 place-items-center rounded-md text-ink hover:bg-canvas">
                        <LibIcon name="edit" size={16} />
                      </Link>
                      <Link href={`/admin/courses/${c.id}/learners`} aria-label={`Peserta ${c.title}`} className="grid size-8 place-items-center rounded-md text-ink hover:bg-canvas">
                        <LibIcon name="chart" size={16} />
                      </Link>
                      <details className="relative">
                        <summary aria-label="Aksi lainnya" className="grid size-8 cursor-pointer list-none place-items-center rounded-md text-ink hover:bg-canvas [&::-webkit-details-marker]:hidden">
                          <LibIcon name="more" size={16} />
                        </summary>
                        <div className="absolute right-0 z-20 mt-1 flex w-44 flex-col rounded-lg border border-line bg-white p-1 text-left text-[13px] shadow-lg">
                          <Link href={`/admin/courses/${c.id}/content`} className="rounded-md px-3 py-2 hover:bg-canvas">
                            Kelola konten
                          </Link>
                          <form action={setCourseStatus}>
                            <input type="hidden" name="id" value={c.id} />
                            <input type="hidden" name="title" value={c.title} />
                            <input type="hidden" name="status" value={c.status === "published" ? "archived" : "published"} />
                            {c.status === "published" ? (
                              <ConfirmSubmit
                                variant="link"
                                className="w-full rounded-md px-3 py-2 text-left font-normal text-ink hover:bg-canvas hover:no-underline"
                                title="Arsipkan course ini?"
                                message={`"${c.title}" akan disembunyikan dari katalog. Peserta yang sudah enroll tetap bisa mengakses materi.`}
                                confirmLabel="Ya, Arsipkan"
                              >
                                Arsipkan
                              </ConfirmSubmit>
                            ) : (
                              <button className="w-full rounded-md px-3 py-2 text-left hover:bg-canvas">Publish</button>
                            )}
                          </form>
                          <form action={deleteCourse}>
                            <input type="hidden" name="id" value={c.id} />
                            <input type="hidden" name="title" value={c.title} />
                            <ConfirmSubmit
                              variant="link"
                              className="w-full rounded-md px-3 py-2 text-left font-normal hover:bg-danger-light hover:no-underline"
                              title="Hapus course ini?"
                              message={`"${c.title}" beserta modul dan materinya akan dihapus permanen. ${counts.get(c.id) ?? 0} peserta tidak bisa mengaksesnya lagi.`}
                              confirmLabel="Ya, Hapus Course"
                            >
                              Hapus
                            </ConfirmSubmit>
                          </form>
                        </div>
                      </details>
                    </div>
                  </Td>
                </tr>
              ))}
            </tbody>
          </Table>
        )}
        <Pagination page={page} pageSize={pageSize} total={list.length} basePath="/admin/courses" params={base} noun="courses" />
      </Card>
      {modal}
    </PageLayout>
  );
}

function Stat({ icon, tone, value, label }: { icon: LibIconName; tone: string; value: number; label: string }) {
  return (
    <div className="flex items-center gap-3 rounded-xl border border-line bg-white p-3.5">
      <span className={cn("grid size-10 shrink-0 place-items-center rounded-lg text-white", tone)}>
        <LibIcon name={icon} size={20} />
      </span>
      <div>
        <p className="text-xl font-bold text-ink">{value}</p>
        <p className="text-xs text-muted">{label}</p>
      </div>
    </div>
  );
}
