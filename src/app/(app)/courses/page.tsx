import type { Metadata } from "next";
import Link from "next/link";
import { CatalogCard } from "@/components/course/CatalogCard";
import { Card } from "@/components/ui/Card";
import { EmptyPanel, EmptyState, NoResults, SearchSummary, clearParam } from "@/components/ui/EmptyState";
import { LibIcon, type LibIconName } from "@/components/ui/Icon";
import { buttonClass } from "@/components/ui/Button";
import { FilterBar } from "@/components/ui/FilterBar";
import { PageHeader, PageLayout } from "@/components/ui/PageHeader";
import { Pagination, pageParam, paginate } from "@/components/ui/Pagination";
import { requireUser } from "@/lib/auth";
import { getCatalog, getCategories, getEnrollmentCounts } from "@/lib/data/courses";
import { LEVEL_LABEL, type CourseLevel } from "@/lib/types";
import { cn } from "@/lib/utils";

export const metadata: Metadata = { title: "Courses" };

const PAGE_SIZE = 8;

export default async function CoursesPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; category?: string; level?: string; instructor?: string; sort?: string; page?: string }>;
}) {
  const sp = await searchParams;
  await requireUser();
  const [catalog, categories, counts] = await Promise.all([getCatalog(), getCategories(), getEnrollmentCounts()]);

  const q = sp.q?.toLowerCase();
  let list = catalog.filter(
    (c) =>
      (!q || c.title.toLowerCase().includes(q) || c.description?.toLowerCase().includes(q)) &&
      (!sp.category || c.category?.slug === sp.category) &&
      (!sp.level || c.level === sp.level) &&
      (!sp.instructor || c.instructor?.id === sp.instructor),
  );
  if (sp.sort === "title") list = [...list].sort((a, b) => a.title.localeCompare(b.title));
  if (sp.sort === "popular") list = [...list].sort((a, b) => (counts.get(b.id) ?? 0) - (counts.get(a.id) ?? 0));
  if (sp.sort === "oldest") list = [...list].reverse();

  const page = pageParam(sp.page);
  const instructors = [...new Map(catalog.filter((c) => c.instructor).map((c) => [c.instructor!.id, c.instructor!.full_name])).entries()];
  const href = (patch: Record<string, string | undefined>) => {
    const p = new URLSearchParams();
    for (const [k, v] of Object.entries({ ...sp, page: undefined, ...patch })) if (v) p.set(k, v);
    const s = p.toString();
    return s ? `/courses?${s}` : "/courses";
  };
  const levelCounts = (["beginner", "intermediate", "advanced", "all_level"] as CourseLevel[]).map((l) => ({
    level: l,
    count: catalog.filter((c) => c.level === l).length,
  }));

  const header = <PageHeader title="Courses" description="Explore our learning resources to develop your skills and knowledge." />;

  if (catalog.length === 0) {
    return (
      <div className="flex min-h-[calc(100vh-112px)] flex-col gap-4">
        {header}
        <EmptyPanel icon="book-open" title="Belum ada course" description="Course yang sudah dipublikasikan akan muncul di sini." />
      </div>
    );
  }

  return (
    <PageLayout
      header={header}
      aside={
        <Card className="flex flex-col gap-5">
          <div className="flex items-center justify-between">
            <h2 className="text-[17px] font-bold text-ink">Filter Courses</h2>
            <Link href="/courses" className="text-[13px] font-medium text-primary hover:underline">
              Reset
            </Link>
          </div>
          <FilterGroup title="Category">
            {categories.map((c) => (
              <FilterLink
                key={c.id}
                href={href({ category: sp.category === c.slug ? undefined : c.slug })}
                active={sp.category === c.slug}
                label={c.name}
                count={catalog.filter((x) => x.category?.slug === c.slug).length}
              />
            ))}
          </FilterGroup>
          <FilterGroup title="Level">
            {levelCounts.map((l) => (
              <FilterLink
                key={l.level}
                href={href({ level: sp.level === l.level ? undefined : l.level })}
                active={sp.level === l.level}
                label={LEVEL_LABEL[l.level]}
                count={l.count}
              />
            ))}
          </FilterGroup>
          <FilterGroup title="Instructor">
            {instructors.length === 0 && <p className="text-xs text-muted">No instructors assigned yet.</p>}
            {instructors.map(([id, name]) => (
              <FilterLink
                key={id}
                href={href({ instructor: sp.instructor === id ? undefined : id })}
                active={sp.instructor === id}
                label={name}
                count={catalog.filter((x) => x.instructor?.id === id).length}
              />
            ))}
          </FilterGroup>
        </Card>
      }
    >
      <Card className="flex gap-1 overflow-x-auto p-2.5">
        <CategoryChip href={href({ category: undefined })} active={!sp.category} label="All" icon="grid" tone="bg-primary text-white" />
        {categories.map((c) => {
          const look = categoryLook(c.slug);
          return <CategoryChip key={c.id} href={href({ category: c.slug })} active={sp.category === c.slug} label={c.name} icon={look.icon} tone={look.tone} />;
        })}
      </Card>
      <Card className="flex flex-col gap-4">
        <FilterBar
          placeholder="Search courses..."
          selects={[
            {
              name: "level",
              label: "All Levels",
              options: (Object.keys(LEVEL_LABEL) as CourseLevel[]).map((l) => ({ value: l, label: LEVEL_LABEL[l] })),
            },
            { name: "instructor", label: "All Instructors", options: instructors.map(([id, name]) => ({ value: id, label: name })) },
            {
              name: "sort",
              label: "Newest First",
              options: [
                { value: "oldest", label: "Oldest First" },
                { value: "popular", label: "Most Popular" },
                { value: "title", label: "Title (A–Z)" },
              ],
            },
          ]}
        />
        <p className="text-[13px] text-muted">Showing {list.length} courses</p>
        {sp.q && list.length > 0 && <SearchSummary count={list.length} query={sp.q} clearHref={clearParam("/courses", sp)} />}
        {list.length === 0 ? (
          sp.q ? (
            <NoResults query={sp.q} clearHref={clearParam("/courses", sp)} />
          ) : (
            <EmptyState
              icon="search"
              title="Course tidak ditemukan"
              description="Tidak ada course yang cocok dengan kata kunci atau filter. Coba ubah filter atau kata kunci."
              className="py-12"
              action={
                <Link href="/courses" className={buttonClass({ variant: "outline" })}>
                  Reset Filter
                </Link>
              }
            />
          )
        ) : (
          <div className="grid gap-4 sm:grid-cols-2 2xl:grid-cols-4">
            {paginate(list, page, PAGE_SIZE).map((c) => (
              <CatalogCard key={c.id} course={c} enrolled={counts.get(c.id) ?? 0} query={sp.q} />
            ))}
          </div>
        )}
        <Pagination page={page} pageSize={PAGE_SIZE} total={list.length} basePath="/courses" params={sp} noun="courses" />
      </Card>
    </PageLayout>
  );
}

const CATEGORY_LOOKS: [RegExp, LibIconName, string][] = [
  [/civil|infra/, "chart", "bg-success-light text-success"],
  [/min/, "trending", "bg-accent-light text-accent"],
  [/bim|digital|eng/, "folder", "bg-purple-light text-purple"],
  [/it|data/, "database", "bg-primary-light text-primary"],
  [/health|safety|hse|env/, "shield", "bg-success-light text-success"],
  [/project|manage/, "clipboard", "bg-purple-light text-purple"],
];

function categoryLook(slug: string): { icon: LibIconName; tone: string } {
  const hit = CATEGORY_LOOKS.find(([re]) => re.test(slug));
  return hit ? { icon: hit[1], tone: hit[2] } : { icon: "lightbulb", tone: "bg-primary-light text-primary" };
}

function CategoryChip({ href, active, label, icon, tone }: { href: string; active: boolean; label: string; icon: LibIconName; tone: string }) {
  return (
    <Link
      href={href}
      className={cn(
        "flex min-w-[88px] flex-1 shrink-0 flex-col items-center gap-2 rounded-lg border px-2 py-2.5 text-center text-xs font-medium text-ink",
        active ? "border-primary" : "border-transparent hover:border-line",
      )}
    >
      <span className={cn("grid size-8 place-items-center rounded-lg", tone)}>
        <LibIcon name={icon} size={16} />
      </span>
      <span className="leading-tight">{label}</span>
    </Link>
  );
}

function FilterGroup({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="flex flex-col gap-2">
      <p className="text-sm font-semibold text-ink">{title}</p>
      {children}
    </div>
  );
}

function FilterLink({ href, active, label, count }: { href: string; active: boolean; label: string; count: number }) {
  return (
    <Link href={href} className="flex items-center gap-2.5 text-[13px] text-ink">
      <span
        className={cn(
          "grid size-4 place-items-center rounded border",
          active ? "border-primary bg-primary text-[10px] text-white" : "border-line bg-white",
        )}
      >
        {active && "✓"}
      </span>
      <span className="flex-1">{label}</span>
      <span className="text-xs text-muted">{count}</span>
    </Link>
  );
}
