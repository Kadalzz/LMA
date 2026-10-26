import type { Metadata } from "next";
import Link from "next/link";
import { Download, Eye, FolderOpen, Tags, Users } from "lucide-react";
import { CategoryDot, FileBadge } from "@/components/course/FileBadge";
import { Avatar } from "@/components/ui/Avatar";
import { Badge, categoryVariant } from "@/components/ui/Badge";
import { buttonClass } from "@/components/ui/Button";
import { Card, CardHeader } from "@/components/ui/Card";
import { EmptyState } from "@/components/ui/EmptyState";
import { FilterBar } from "@/components/ui/FilterBar";
import { PageHeader, PageLayout } from "@/components/ui/PageHeader";
import { Pagination, pageParam, paginate } from "@/components/ui/Pagination";
import { Table, Td, Th } from "@/components/ui/Table";
import { requireUser } from "@/lib/auth";
import { getCatalog } from "@/lib/data/courses";
import { RESOURCE_CATEGORIES, RESOURCE_SELECT, type ResourceRow } from "@/lib/data/resources";
import { formatBytes } from "@/lib/storage";
import { createClient } from "@/lib/supabase/server";
import { cn, formatDate } from "@/lib/utils";

export const metadata: Metadata = { title: "Resources" };

const PAGE_SIZE = 8;

export default async function ResourcesPage({
  searchParams,
}: {
  searchParams: Promise<{ category?: string; q?: string; type?: string; course?: string; sort?: string; page?: string }>;
}) {
  const sp = await searchParams;
  await requireUser();
  const supabase = await createClient();
  const [{ data }, courses] = await Promise.all([
    supabase.from("resources").select(RESOURCE_SELECT).order("created_at", { ascending: false }),
    getCatalog(),
  ]);
  const all = (data ?? []) as unknown as ResourceRow[];
  const q = sp.q?.toLowerCase();
  let list = all.filter(
    (r) =>
      (!sp.category || r.category === sp.category) &&
      (!q || `${r.title} ${r.description ?? ""} ${r.tags.join(" ")}`.toLowerCase().includes(q)) &&
      (!sp.type || r.file_type === sp.type) &&
      (!sp.course || r.course?.id === sp.course),
  );
  if (sp.sort === "popular") list = [...list].sort((a, b) => b.download_count - a.download_count);
  if (sp.sort === "name") list = [...list].sort((a, b) => a.title.localeCompare(b.title));

  const types = [...new Set(all.map((r) => r.file_type).filter(Boolean))] as string[];
  const contributors = new Set(all.map((r) => r.uploader?.id).filter(Boolean)).size;
  const downloads = all.reduce((s, r) => s + r.download_count, 0);
  const popular = [...all].sort((a, b) => b.download_count - a.download_count).slice(0, 5);
  const page = pageParam(sp.page);
  const catHref = (c?: string) => (c ? `/resources?category=${encodeURIComponent(c)}` : "/resources");

  return (
    <PageLayout
      header={<PageHeader title="Resources" description="Access learning materials, templates, guides, software, and other useful resources." />}
      aside={
        <>
          <Card className="flex flex-col gap-3.5">
            <CardHeader title="Resource Overview" size="md" />
            <div className="grid grid-cols-2 gap-2.5">
              <Stat icon={<FolderOpen className="size-5 text-purple" />} value={all.length} label="Total Resources" />
              <Stat icon={<Download className="size-5 text-success" />} value={downloads.toLocaleString()} label="Total Downloads" />
              <Stat icon={<Users className="size-5 text-primary" />} value={contributors} label="Contributors" />
              <Stat icon={<Tags className="size-5 text-accent" />} value={RESOURCE_CATEGORIES.length} label="Categories" />
            </div>
          </Card>
          <Card className="flex flex-col gap-2.5">
            <CardHeader title="Resource Categories" size="md" />
            {RESOURCE_CATEGORIES.map((c) => (
              <Link key={c} href={catHref(c)} className="flex items-center justify-between text-[13px]">
                <span className="flex items-center gap-2 text-ink">
                  <CategoryDot name={c} />
                  {c}
                </span>
                <span className="text-muted">{all.filter((r) => r.category === c).length}</span>
              </Link>
            ))}
          </Card>
          <Card className="flex flex-col gap-3">
            <CardHeader title="Popular Resources" size="md" />
            {popular.length === 0 && <p className="text-[13px] text-muted">No resources yet.</p>}
            {popular.map((r) => (
              <a key={r.id} href={`/resources/${r.id}/download`} className="flex items-center gap-3">
                <FileBadge type={r.file_type} />
                <div className="min-w-0 flex-1">
                  <p className="truncate text-[13px] font-semibold text-ink">{r.title}</p>
                  <p className="text-xs text-muted">{r.download_count.toLocaleString()} downloads</p>
                </div>
              </a>
            ))}
          </Card>
        </>
      }
    >
      <Card className="flex flex-col gap-4">
        <div className="flex gap-2 overflow-x-auto pb-1">
          <Chip href={catHref()} active={!sp.category} label="All Resources" count={all.length} />
          {RESOURCE_CATEGORIES.map((c) => (
            <Chip key={c} href={catHref(c)} active={sp.category === c} label={c} count={all.filter((r) => r.category === c).length} />
          ))}
        </div>
        <FilterBar
          placeholder="Search resources..."
          selects={[
            { name: "type", label: "All File Types", options: types.map((t) => ({ value: t, label: t })) },
            { name: "course", label: "All Courses", options: courses.map((c) => ({ value: c.id, label: c.title })) },
            { name: "sort", label: "Newest First", options: [{ value: "popular", label: "Most Downloaded" }, { value: "name", label: "Name (A–Z)" }] },
          ]}
        />
        {list.length === 0 ? (
          <EmptyState title="No resources found" description="Resources uploaded by instructors will appear here." />
        ) : (
          <Table>
            <thead>
              <tr>
                <Th>Resource</Th>
                <Th>Category</Th>
                <Th>File Type</Th>
                <Th>Size</Th>
                <Th>Uploaded By</Th>
                <Th>Date</Th>
                <Th className="text-center">Action</Th>
              </tr>
            </thead>
            <tbody>
              {paginate(list, page, PAGE_SIZE).map((r) => (
                <tr key={r.id}>
                  <Td>
                    <div className="flex items-center gap-3">
                      <FileBadge type={r.file_type} />
                      <div className="min-w-0">
                        <p className="font-semibold text-ink">{r.title}</p>
                        {r.description && <p className="line-clamp-1 text-xs text-muted">{r.description}</p>}
                        <div className="mt-1 flex flex-wrap gap-1">
                          {r.tags.map((t) => (
                            <span key={t} className="rounded bg-primary-light px-1.5 py-0.5 text-[10px] font-medium text-primary">
                              {t}
                            </span>
                          ))}
                        </div>
                      </div>
                    </div>
                  </Td>
                  <Td>
                    <Badge variant={categoryVariant(r.category)}>{r.category}</Badge>
                  </Td>
                  <Td>{r.file_type ?? "-"}</Td>
                  <Td>{formatBytes(r.size_bytes)}</Td>
                  <Td>
                    <span className="flex items-center gap-2">
                      <Avatar name={r.uploader?.full_name ?? "LMA"} className="size-7 text-[10px]" />
                      {r.uploader?.full_name ?? "LMA"}
                    </span>
                  </Td>
                  <Td>{formatDate(r.created_at)}</Td>
                  <Td className="text-center">
                    <a
                      href={`/resources/${r.id}/download`}
                      target={r.file_type === "MP4" ? "_blank" : undefined}
                      className={buttonClass({ variant: r.file_type === "MP4" ? "outline" : "primary", size: "sm", className: "min-w-24" })}
                    >
                      {r.file_type === "MP4" ? (
                        <>
                          <Eye className="size-3.5" /> View
                        </>
                      ) : (
                        <>
                          <Download className="size-3.5" /> Download
                        </>
                      )}
                    </a>
                  </Td>
                </tr>
              ))}
            </tbody>
          </Table>
        )}
        <Pagination page={page} pageSize={PAGE_SIZE} total={list.length} basePath="/resources" params={sp} noun="resources" />
      </Card>
    </PageLayout>
  );
}

function Chip({ href, active, label, count }: { href: string; active: boolean; label: string; count: number }) {
  return (
    <Link
      href={href}
      className={cn(
        "flex shrink-0 flex-col rounded-lg border px-3.5 py-2 text-[13px] font-semibold",
        active ? "border-primary bg-primary text-white" : "border-line bg-white text-ink hover:border-primary",
      )}
    >
      {label}
      <span className={cn("text-xs font-normal", active ? "text-white/80" : "text-muted")}>({count})</span>
    </Link>
  );
}

function Stat({ icon, value, label }: { icon: React.ReactNode; value: React.ReactNode; label: string }) {
  return (
    <div className="flex items-center gap-2.5 rounded-lg border border-line p-2.5">
      {icon}
      <div>
        <p className="text-lg font-bold text-ink">{value}</p>
        <p className="text-[11px] text-muted">{label}</p>
      </div>
    </div>
  );
}
