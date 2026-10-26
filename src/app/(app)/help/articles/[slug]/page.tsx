import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Badge, categoryVariant } from "@/components/ui/Badge";
import { LinkButton } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { PageHeader } from "@/components/ui/PageHeader";
import { requireUser } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Help Article" };

export default async function ArticlePage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  await requireUser();
  const supabase = await createClient();
  const { data: a } = await supabase.from("help_articles").select("id, title, category, body, view_count").eq("slug", slug).maybeSingle();
  if (!a) notFound();
  await supabase.rpc("increment_article_view", { p_id: a.id });

  return (
    <div className="mx-auto flex w-full max-w-4xl flex-col gap-4">
      <PageHeader title={a.title} crumbs={[{ label: "Help & Support", href: "/help" }, { label: "Articles", href: "/help/articles" }, { label: a.title }]} banner={false} />
      <Card className="flex flex-col gap-4">
        <Badge variant={categoryVariant(a.category)} className="self-start">
          {a.category}
        </Badge>
        <div className="whitespace-pre-line text-[15px] leading-7 text-ink">{a.body}</div>
      </Card>
      <Card className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-[14px] text-ink">Still need help?</p>
        <LinkButton href="/help/tickets/new">Submit a Ticket</LinkButton>
      </Card>
    </div>
  );
}
