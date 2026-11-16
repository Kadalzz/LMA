import type { Metadata } from "next";
import Link from "next/link";
import { ChevronRight, Eye } from "lucide-react";
import { Badge, categoryVariant } from "@/components/ui/Badge";
import { Card } from "@/components/ui/Card";
import { LinkButton } from "@/components/ui/Button";
import { EmptyState } from "@/components/ui/EmptyState";
import { FilterBar } from "@/components/ui/FilterBar";
import { PageHeader } from "@/components/ui/PageHeader";
import { requireUser } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Help Center" };

export default async function ArticlesPage({ searchParams }: { searchParams: Promise<{ q?: string; category?: string }> }) {
  const sp = await searchParams;
  await requireUser();
  const supabase = await createClient();
  const { data } = await supabase.from("help_articles").select("id, title, slug, category, body, view_count").order("title");
  const all = data ?? [];
  const categories = [...new Set(all.map((a) => a.category))].sort();
  const q = sp.q?.toLowerCase();
  const prefix = sp.category?.split(" ")[0];
  const list = all.filter((a) => (!q || `${a.title} ${a.body}`.toLowerCase().includes(q)) && (!prefix || a.category.startsWith(prefix)));

  return (
    <div className="flex flex-col gap-4">
      <PageHeader title="Help Center" crumbs={[{ label: "Help & Support", href: "/help" }, { label: "Articles" }]} />
      <Card className="flex flex-col gap-4">
        <FilterBar placeholder="Search help articles..." selects={[{ name: "category", label: "All Categories", options: categories.map((c) => ({ value: c, label: c })) }]} />
        {list.length === 0 ? (
          <EmptyState icon="help" title="Artikel tidak ditemukan" description="Coba kata kunci lain, atau hubungi tim support kami." action={<LinkButton href="/help?ticket=1" variant="outline">Hubungi Support</LinkButton>} />
        ) : (
          list.map((a) => (
            <Link key={a.id} href={`/help/articles/${a.slug}`} className="flex items-center gap-4 rounded-lg border border-line px-4 py-3 hover:border-primary">
              <div className="min-w-0 flex-1">
                <p className="text-[14px] font-semibold text-ink">{a.title}</p>
                <p className="line-clamp-1 text-xs text-muted">{a.body}</p>
              </div>
              <span className="hidden items-center gap-1 text-xs text-muted sm:flex">
                <Eye className="size-3.5" /> {a.view_count}
              </span>
              <Badge variant={categoryVariant(a.category)}>{a.category}</Badge>
              <ChevronRight className="size-4 text-muted" />
            </Link>
          ))
        )}
      </Card>
    </div>
  );
}
