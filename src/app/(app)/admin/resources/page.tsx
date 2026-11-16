import type { Metadata } from "next";
import { Trash2 } from "lucide-react";
import { ContentTabs } from "@/components/admin/AdminTabs";
import { FileBadge } from "@/components/course/FileBadge";
import { Badge, categoryVariant } from "@/components/ui/Badge";
import { Card, CardHeader } from "@/components/ui/Card";
import { EmptyState } from "@/components/ui/EmptyState";
import { FilterBar } from "@/components/ui/FilterBar";
import { ConfirmSubmit, Field, SelectField, SubmitButton, TextareaField } from "@/components/ui/Form";
import { PageHeader } from "@/components/ui/PageHeader";
import { Pagination, pageParam, paginate } from "@/components/ui/Pagination";
import { Table, Td, Th } from "@/components/ui/Table";
import { requireRole } from "@/lib/auth";
import { getCatalog } from "@/lib/data/courses";
import { RESOURCE_CATEGORIES, RESOURCE_SELECT, type ResourceRow } from "@/lib/data/resources";
import { formatBytes } from "@/lib/storage";
import { createClient } from "@/lib/supabase/server";
import { formatDate } from "@/lib/utils";
import { deleteResource, saveResource } from "../content-actions";

export const metadata: Metadata = { title: "Resource Management" };

export default async function AdminResources({ searchParams }: { searchParams: Promise<{ q?: string; category?: string; page?: string; ok?: string; error?: string }> }) {
  const sp = await searchParams;
  await requireRole(["admin", "instructor"]);
  const supabase = await createClient();
  const [{ data }, courses] = await Promise.all([supabase.from("resources").select(RESOURCE_SELECT).order("created_at", { ascending: false }), getCatalog(true)]);
  const all = (data ?? []) as unknown as ResourceRow[];
  const q = sp.q?.toLowerCase();
  const list = all.filter((r) => (!q || r.title.toLowerCase().includes(q)) && (!sp.category || r.category === sp.category));
  const page = pageParam(sp.page);

  return (
    <div className="flex flex-col gap-4">
      <PageHeader title="Resource Management" description="Upload learning materials, manage categories and access." />
      <ContentTabs active="resources" />
      <Card className="flex flex-col gap-3">
        <CardHeader title="Upload Resource" />
        <form action={saveResource} className="grid gap-4 md:grid-cols-2">
          <Field label="Title" name="title" required />
          <SelectField label="Category" name="category" options={RESOURCE_CATEGORIES.map((c) => ({ value: c, label: c }))} />
          <TextareaField label="Description" name="description" rows={2} className="md:col-span-2" />
          <SelectField label="Related course" name="course_id" placeholder="General" options={courses.map((c) => ({ value: c.id, label: c.title }))} />
          <Field label="Tags" name="tags" hint="Separate with commas" />
          <label className="flex flex-col gap-1.5">
            <span className="text-[13px] font-medium text-ink">File</span>
            <input type="file" name="file" className="h-10 rounded-lg border border-line px-2 py-1.5 text-[13px] file:mr-3 file:rounded file:border-0 file:bg-primary-light file:px-3 file:py-1 file:text-primary" />
          </label>
          <Field label="Or external link" name="link" type="url" placeholder="https://..." />
          <div className="flex justify-end md:col-span-2">
            <SubmitButton pendingText="Uploading...">Upload Resource</SubmitButton>
          </div>
        </form>
      </Card>
      <Card className="flex flex-col gap-4">
        <FilterBar placeholder="Search resources..." selects={[{ name: "category", label: "All Categories", options: RESOURCE_CATEGORIES.map((c) => ({ value: c, label: c })) }]} />
        {list.length === 0 ? (
          <EmptyState title="No resources yet" />
        ) : (
          <Table>
            <thead>
              <tr>
                <Th>Resource</Th>
                <Th>Category</Th>
                <Th>Size</Th>
                <Th>Downloads</Th>
                <Th>Uploaded</Th>
                <Th />
              </tr>
            </thead>
            <tbody>
              {paginate(list, page, 10).map((r) => (
                <tr key={r.id}>
                  <Td>
                    <span className="flex items-center gap-3">
                      <FileBadge type={r.file_type} />
                      <span>
                        <a href={`/resources/${r.id}/download`} className="font-semibold text-primary hover:underline">
                          {r.title}
                        </a>
                        <span className="block text-xs text-muted">{r.course?.title ?? "General"}</span>
                      </span>
                    </span>
                  </Td>
                  <Td>
                    <Badge variant={categoryVariant(r.category)}>{r.category}</Badge>
                  </Td>
                  <Td>{formatBytes(r.size_bytes)}</Td>
                  <Td>{r.download_count}</Td>
                  <Td>
                    {formatDate(r.created_at)}
                    <span className="block text-xs text-muted">{r.uploader?.full_name}</span>
                  </Td>
                  <Td className="text-right">
                    <form action={deleteResource}>
                      <input type="hidden" name="id" value={r.id} />
                      <ConfirmSubmit variant="link" title="Hapus resource ini?" message={`"${r.title}" akan dihapus dan tidak bisa diunduh lagi oleh peserta.`} confirmLabel="Ya, Hapus Resource" className="text-muted hover:text-danger">
                        <Trash2 className="size-4" />
                      </ConfirmSubmit>
                    </form>
                  </Td>
                </tr>
              ))}
            </tbody>
          </Table>
        )}
        <Pagination page={page} pageSize={10} total={list.length} basePath="/admin/resources" params={sp} noun="resources" />
      </Card>
    </div>
  );
}
