import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, CheckCircle2, CircleHelp, Eye, FileText, Lightbulb, MessageSquare, MessagesSquare, Plus, ShieldCheck, Users } from "lucide-react";
import { DISCUSSION_TYPE, Tag, TypeBadge, type DiscussionType } from "@/components/discussion/shared";
import { Avatar } from "@/components/ui/Avatar";
import { LinkButton } from "@/components/ui/Button";
import { Card, CardHeader } from "@/components/ui/Card";
import { EmptyState } from "@/components/ui/EmptyState";
import { FilterBar } from "@/components/ui/FilterBar";
import { Flash } from "@/components/ui/Flash";
import { PageHeader, PageLayout } from "@/components/ui/PageHeader";
import { Pagination, pageParam, paginate } from "@/components/ui/Pagination";
import { Tabs } from "@/components/ui/Tabs";
import { requireUser } from "@/lib/auth";
import { getCatalog } from "@/lib/data/courses";
import { createClient } from "@/lib/supabase/server";
import { cn, relativeTime } from "@/lib/utils";

export const metadata: Metadata = { title: "Discussion" };

type Tab = "all" | "mine" | "bookmarks" | "unanswered" | "resolved";
const PAGE_SIZE = 10;

interface Row {
  id: string;
  title: string;
  body: string;
  type: DiscussionType;
  tags: string[];
  is_resolved: boolean;
  view_count: number;
  created_at: string;
  author: { id: string; full_name: string; avatar_url: string | null } | null;
  course: { id: string; title: string } | null;
  replies: { count: number }[];
}

export default async function DiscussionPage({
  searchParams,
}: {
  searchParams: Promise<{ tab?: Tab; q?: string; type?: string; course?: string; sort?: string; page?: string; ok?: string }>;
}) {
  const sp = await searchParams;
  const tab: Tab = sp.tab ?? "all";
  const { user } = await requireUser();
  const supabase = await createClient();
  const [{ data }, { data: marks }, courses] = await Promise.all([
    supabase
      .from("discussions")
      .select("id, title, body, type, tags, is_resolved, view_count, created_at, author:profiles!discussions_author_id_fkey(id, full_name, avatar_url), course:courses(id, title), replies:discussion_replies(count)")
      .order("created_at", { ascending: false }),
    supabase.from("discussion_bookmarks").select("discussion_id").eq("user_id", user.id),
    getCatalog(),
  ]);
  const rows = (data ?? []) as unknown as Row[];
  const bookmarked = new Set((marks ?? []).map((m) => m.discussion_id));
  const replies = (r: Row) => r.replies[0]?.count ?? 0;

  const q = sp.q?.toLowerCase();
  let list = rows.filter((r) => {
    if (tab === "mine" && r.author?.id !== user.id) return false;
    if (tab === "bookmarks" && !bookmarked.has(r.id)) return false;
    if (tab === "unanswered" && replies(r) > 0) return false;
    if (tab === "resolved" && !r.is_resolved) return false;
    if (q && !`${r.title} ${r.body} ${r.tags.join(" ")}`.toLowerCase().includes(q)) return false;
    if (sp.type && r.type !== sp.type) return false;
    if (sp.course && r.course?.id !== sp.course) return false;
    return true;
  });
  if (sp.sort === "views") list = [...list].sort((a, b) => b.view_count - a.view_count);
  if (sp.sort === "replies") list = [...list].sort((a, b) => replies(b) - replies(a));

  const tagCounts = new Map<string, number>();
  rows.forEach((r) => r.tags.forEach((t) => tagCounts.set(t, (tagCounts.get(t) ?? 0) + 1)));
  const topics = [...tagCounts.entries()].sort((a, b) => b[1] - a[1]).slice(0, 8);
  const authors = new Map<string, { name: string; avatar: string | null; posts: number }>();
  rows.forEach((r) => {
    if (!r.author) return;
    const a = authors.get(r.author.id) ?? { name: r.author.full_name, avatar: r.author.avatar_url, posts: 0 };
    a.posts++;
    authors.set(r.author.id, a);
  });
  const contributors = [...authors.values()].sort((a, b) => b.posts - a.posts).slice(0, 5);
  const page = pageParam(sp.page);
  const tabHref = (t: Tab) => (t === "all" ? "/discussion" : `/discussion?tab=${t}`);

  return (
    <PageLayout
      header={<PageHeader title="Discussion" description="Ask questions, share knowledge, and learn together with your peers and instructors." />}
      aside={
        <>
          <Card className="flex flex-col gap-3.5">
            <CardHeader title="Discussion Overview" size="md" />
            <div className="grid grid-cols-2 gap-2.5">
              <Stat icon={<MessagesSquare className="size-5 text-primary" />} value={rows.length} label="Total Discussions" />
              <Stat icon={<CircleHelp className="size-5 text-accent" />} value={rows.filter((r) => r.type === "question").length} label="Questions" />
              <Stat icon={<CheckCircle2 className="size-5 text-success" />} value={rows.filter((r) => r.is_resolved).length} label="Resolved" />
              <Stat icon={<MessageSquare className="size-5 text-purple" />} value={rows.filter((r) => replies(r) === 0).length} label="Unanswered" />
            </div>
          </Card>
          <Card className="flex flex-col gap-2.5">
            <CardHeader title="Popular Topics" size="md" />
            {topics.length === 0 && <p className="text-[13px] text-muted">No topics yet.</p>}
            {topics.map(([t, n]) => (
              <Link key={t} href={`/discussion?q=${encodeURIComponent(t)}`} className="flex items-center justify-between text-[13px]">
                <span className="flex items-center gap-2">
                  <span className="grid size-6 place-items-center rounded-md bg-accent-light font-bold text-accent">#</span>
                  {t}
                </span>
                <span className="text-muted">{n}</span>
              </Link>
            ))}
          </Card>
          <Card className="flex flex-col gap-3">
            <CardHeader title="Top Contributors" size="md" />
            {contributors.length === 0 && <p className="text-[13px] text-muted">Be the first to post!</p>}
            {contributors.map((c, i) => (
              <div key={c.name} className="flex items-center gap-3">
                <span className={cn("grid size-6 place-items-center rounded-full text-xs font-bold", i === 0 ? "bg-[#fcd34d]" : i === 1 ? "bg-line" : i === 2 ? "bg-accent-light text-accent" : "text-muted")}>
                  {i + 1}
                </span>
                <Avatar name={c.name} src={c.avatar} className="size-8 text-xs" />
                <div>
                  <p className="text-[13px] font-semibold text-ink">{c.name}</p>
                  <p className="text-xs text-muted">{c.posts} posts</p>
                </div>
              </div>
            ))}
          </Card>
          <Card className="flex flex-col gap-2">
            <p className="flex items-center gap-2 text-[15px] font-bold text-ink">
              <ShieldCheck className="size-5 text-primary" /> Community Guidelines
            </p>
            <ul className="list-disc pl-5 text-[13px] text-ink">
              <li>Be respectful and professional</li>
              <li>Stay on topic</li>
              <li>Share constructive and helpful information</li>
              <li>No spam or irrelevant content</li>
            </ul>
          </Card>
        </>
      }
    >
      <Flash ok={sp.ok} />
      <div className="grid gap-3 sm:grid-cols-2 2xl:grid-cols-4">
        <QuickAction href="/discussion/new?type=question" icon={<CircleHelp className="size-5" />} tone="bg-primary" title="Ask a Question" text="Get help from instructors and peers" />
        <QuickAction href="/discussion/new?type=discussion" icon={<Users className="size-5" />} tone="bg-primary-light text-primary" title="Start a Discussion" text="Share ideas and best practices" />
        <QuickAction href="/discussion/new?type=resource" icon={<FileText className="size-5" />} tone="bg-success-light text-success" title="Share a Resource" text="Upload links or references" />
        <QuickAction href="/discussion/new?type=feedback" icon={<Lightbulb className="size-5" />} tone="bg-accent-light text-accent" title="Give Feedback" text="Help improve the course" />
      </div>
      <Card className="flex flex-col gap-4">
        <Tabs
          items={[
            { label: "All Discussions", href: tabHref("all"), active: tab === "all" },
            { label: "My Posts", href: tabHref("mine"), active: tab === "mine" },
            { label: "Bookmarks", href: tabHref("bookmarks"), active: tab === "bookmarks" },
            { label: "Unanswered", href: tabHref("unanswered"), active: tab === "unanswered" },
            { label: "Resolved", href: tabHref("resolved"), active: tab === "resolved" },
          ]}
        />
        <div className="flex flex-wrap items-center gap-3">
          <div className="min-w-0 flex-1">
            <FilterBar
              placeholder="Search discussions..."
              selects={[
                { name: "type", label: "All Categories", options: (Object.keys(DISCUSSION_TYPE) as DiscussionType[]).map((t) => ({ value: t, label: DISCUSSION_TYPE[t].label })) },
                { name: "course", label: "All Courses", options: courses.map((c) => ({ value: c.id, label: c.title })) },
                { name: "sort", label: "Latest Activity", options: [{ value: "views", label: "Most Viewed" }, { value: "replies", label: "Most Replies" }] },
              ]}
            />
          </div>
          <LinkButton href="/discussion/new">
            <Plus className="size-4" /> New Discussion
          </LinkButton>
        </div>
        {list.length === 0 ? (
          <EmptyState title="No discussions found" description="Start a new discussion to get the conversation going." />
        ) : (
          <ul className="flex flex-col divide-y divide-line">
            {paginate(list, page, PAGE_SIZE).map((r) => (
              <li key={r.id} className="flex gap-4 py-3.5">
                <div className="hidden shrink-0 gap-4 text-center text-xs text-muted sm:flex">
                  <span className="flex w-8 flex-col items-center gap-1">
                    <MessageSquare className="size-4" />
                    <b className="text-ink">{replies(r)}</b>
                  </span>
                  <span className="flex w-8 flex-col items-center gap-1">
                    <Eye className="size-4" />
                    <b className="text-ink">{r.view_count}</b>
                  </span>
                </div>
                <div className="min-w-0 flex-1">
                  <Link href={`/discussion/${r.id}`} className="text-[15px] font-semibold text-navy hover:underline">
                    {r.title}
                  </Link>
                  <p className="line-clamp-2 text-[13px] text-muted">{r.body}</p>
                  <div className="mt-1.5 flex flex-wrap gap-1.5">
                    {r.is_resolved && (
                      <span className="flex items-center gap-1 rounded-md bg-success-light px-2 py-0.5 text-[11px] font-medium text-success">
                        <CheckCircle2 className="size-3" /> Resolved
                      </span>
                    )}
                    {r.course && <Tag>{r.course.title}</Tag>}
                    {r.tags.map((t) => (
                      <Tag key={t}>{t}</Tag>
                    ))}
                  </div>
                </div>
                <div className="hidden shrink-0 md:block">
                  <TypeBadge type={r.type} />
                </div>
                <div className="flex w-40 shrink-0 items-center gap-2 border-l border-line pl-3">
                  <Avatar name={r.author?.full_name ?? "?"} src={r.author?.avatar_url} className="size-8 text-xs" />
                  <div className="min-w-0">
                    <p className="truncate text-[13px] font-semibold text-ink">{r.author?.full_name}</p>
                    <p className="text-xs text-muted">{relativeTime(r.created_at)}</p>
                  </div>
                </div>
              </li>
            ))}
          </ul>
        )}
        <Pagination page={page} pageSize={PAGE_SIZE} total={list.length} basePath="/discussion" params={sp} noun="discussions" />
      </Card>
    </PageLayout>
  );
}

function QuickAction({ href, icon, tone, title, text }: { href: string; icon: React.ReactNode; tone: string; title: string; text: string }) {
  return (
    <Link href={href} className="flex items-center gap-3 rounded-xl border border-line bg-white p-3.5 hover:border-primary">
      <span className={cn("grid size-11 shrink-0 place-items-center rounded-xl text-white", tone)}>{icon}</span>
      <div className="min-w-0 flex-1">
        <p className="text-[13px] font-semibold text-ink">{title}</p>
        <p className="text-xs text-muted">{text}</p>
      </div>
      <ArrowRight className="size-4 text-primary" />
    </Link>
  );
}

function Stat({ icon, value, label }: { icon: React.ReactNode; value: number; label: string }) {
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
