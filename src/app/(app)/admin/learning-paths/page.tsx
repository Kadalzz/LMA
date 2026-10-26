import type { Metadata } from "next";
import Link from "next/link";
import { ContentTabs } from "@/components/admin/AdminTabs";
import { PathForm } from "@/components/admin/PathForm";
import { Badge } from "@/components/ui/Badge";
import { LinkButton } from "@/components/ui/Button";
import { Card, CardHeader } from "@/components/ui/Card";
import { EmptyState } from "@/components/ui/EmptyState";
import { Flash } from "@/components/ui/Flash";
import { PageHeader } from "@/components/ui/PageHeader";
import { Table, Td, Th } from "@/components/ui/Table";
import { requireRole } from "@/lib/auth";
import { getCategories } from "@/lib/data/courses";
import { createClient } from "@/lib/supabase/server";
import { savePath } from "../content-actions";

export const metadata: Metadata = { title: "Learning Path Management" };

export default async function AdminPaths({ searchParams }: { searchParams: Promise<{ ok?: string; error?: string }> }) {
  const sp = await searchParams;
  await requireRole(["admin", "instructor"]);
  const supabase = await createClient();
  const [{ data }, categories] = await Promise.all([
    supabase.from("learning_paths").select("id, title, slug, is_published, category:categories(name), courses:learning_path_courses(count)").order("created_at"),
    getCategories(),
  ]);

  return (
    <div className="flex flex-col gap-4">
      <PageHeader title="Learning Path Management" description="Group courses into structured paths from Basic to Advanced." />
      <ContentTabs active="paths" />
      <Flash ok={sp.ok} error={sp.error} />
      <Card className="flex flex-col gap-3">
        <CardHeader title="Learning Paths" />
        {(data ?? []).length === 0 ? (
          <EmptyState title="No learning paths yet" />
        ) : (
          <Table>
            <thead>
              <tr>
                <Th>Title</Th>
                <Th>Category</Th>
                <Th>Courses</Th>
                <Th>Status</Th>
                <Th />
              </tr>
            </thead>
            <tbody>
              {(data ?? []).map((p) => (
                <tr key={p.id}>
                  <Td>
                    <Link href={`/admin/learning-paths/${p.id}`} className="font-semibold text-primary hover:underline">
                      {p.title}
                    </Link>
                  </Td>
                  <Td>{(p.category as unknown as { name: string } | null)?.name ?? "-"}</Td>
                  <Td>{(p.courses as unknown as { count: number }[])[0]?.count ?? 0}</Td>
                  <Td>
                    <Badge variant={p.is_published ? "green" : "gray"}>{p.is_published ? "Published" : "Hidden"}</Badge>
                  </Td>
                  <Td className="text-right">
                    <LinkButton href={`/admin/learning-paths/${p.id}`} variant="outline" size="sm">
                      Manage
                    </LinkButton>
                  </Td>
                </tr>
              ))}
            </tbody>
          </Table>
        )}
      </Card>
      <Card className="flex flex-col gap-3">
        <CardHeader title="Create Learning Path" />
        <PathForm action={savePath} categories={categories} />
      </Card>
    </div>
  );
}
