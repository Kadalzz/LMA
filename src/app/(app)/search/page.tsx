import type { Metadata } from "next";
import Link from "next/link";
import { BookOpen, FileText, LifeBuoy, MessagesSquare } from "lucide-react";
import { Card, CardHeader } from "@/components/ui/Card";
import { EmptyState } from "@/components/ui/EmptyState";
import { FilterBar } from "@/components/ui/FilterBar";
import { PageHeader } from "@/components/ui/PageHeader";
import { requireUser } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Search" };

export default async function SearchPage({ searchParams }: { searchParams: Promise<{ q?: string }> }) {
  const { q = "" } = await searchParams;
  await requireUser();
  const term = q.trim().replace(/[%,()]/g, " ");
  const supabase = await createClient();
  const like = `%${term}%`;
  const [courses, resources, discussions, articles] = term
    ? await Promise.all([
        supabase.from("courses").select("title, slug, description").eq("status", "published").or(`title.ilike.${like},description.ilike.${like}`).limit(8),
        supabase.from("resources").select("id, title, description").or(`title.ilike.${like},description.ilike.${like}`).limit(8),
        supabase.from("discussions").select("id, title, body").or(`title.ilike.${like},body.ilike.${like}`).limit(8),
        supabase.from("help_articles").select("slug, title, body").or(`title.ilike.${like},body.ilike.${like}`).limit(8),
      ])
    : [{ data: [] }, { data: [] }, { data: [] }, { data: [] }];

  const groups = [
    { title: "Courses", icon: BookOpen, items: (courses.data ?? []).map((c) => ({ href: `/courses/${c.slug}`, title: c.title, text: c.description })) },
    { title: "Resources", icon: FileText, items: (resources.data ?? []).map((r) => ({ href: `/resources/${r.id}/download`, title: r.title, text: r.description })) },
    { title: "Discussions", icon: MessagesSquare, items: (discussions.data ?? []).map((d) => ({ href: `/discussion/${d.id}`, title: d.title, text: d.body })) },
    { title: "Help Articles", icon: LifeBuoy, items: (articles.data ?? []).map((a) => ({ href: `/help/articles/${a.slug}`, title: a.title, text: a.body })) },
  ];
  const total = groups.reduce((s, g) => s + g.items.length, 0);

  return (
    <div className="flex flex-col gap-4">
      <PageHeader title="Search" description={term ? `${total} results for "${term}"` : "Search courses, resources, discussions and help articles."} />
      <Card>
        <FilterBar placeholder="Search courses, materials, or anything..." />
      </Card>
      {term && total === 0 && (
        <Card>
          <EmptyState title="No results found" description="Try a different keyword." />
        </Card>
      )}
      <div className="grid gap-4 lg:grid-cols-2">
        {groups
          .filter((g) => g.items.length > 0)
          .map((g) => {
            const Icon = g.icon;
            return (
              <Card key={g.title} className="flex flex-col gap-2">
                <CardHeader title={`${g.title} (${g.items.length})`} className="mb-1" />
                {g.items.map((i) => (
                  <Link key={i.href} href={i.href} className="flex items-start gap-3 rounded-lg p-2 hover:bg-canvas">
                    <Icon className="mt-0.5 size-4 shrink-0 text-primary" />
                    <span className="min-w-0">
                      <span className="block text-[14px] font-semibold text-ink">{i.title}</span>
                      {i.text && <span className="line-clamp-1 block text-xs text-muted">{i.text}</span>}
                    </span>
                  </Link>
                ))}
              </Card>
            );
          })}
      </div>
    </div>
  );
}
