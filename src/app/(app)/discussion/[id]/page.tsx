import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Bookmark, CheckCircle2, Eye, MessageSquare, Pencil } from "lucide-react";
import { Tag, TypeBadge, type DiscussionType } from "@/components/discussion/shared";
import { Avatar } from "@/components/ui/Avatar";
import { LinkButton } from "@/components/ui/Button";
import { Card, CardHeader } from "@/components/ui/Card";
import { Flash } from "@/components/ui/Flash";
import { ConfirmSubmit, SubmitButton, TextareaField } from "@/components/ui/Form";
import { PageHeader } from "@/components/ui/PageHeader";
import { isStaff, requireUser } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { ROLE_LABEL, type Role } from "@/lib/types";
import { cn, relativeTime } from "@/lib/utils";
import { addReply, deleteDiscussion, deleteReply, toggleBookmark, toggleResolved } from "../actions";

export const metadata: Metadata = { title: "Discussion" };

type Person = { id: string; full_name: string; avatar_url: string | null; role: Role } | null;

export default async function DiscussionDetail({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ ok?: string; error?: string }>;
}) {
  const { id } = await params;
  const sp = await searchParams;
  const { user, profile } = await requireUser();
  const supabase = await createClient();
  await supabase.rpc("increment_discussion_view", { p_id: id });
  const [{ data: d }, { data: replies }, { data: mark }] = await Promise.all([
    supabase
      .from("discussions")
      .select("id, title, body, type, tags, is_resolved, view_count, created_at, author:profiles!discussions_author_id_fkey(id, full_name, avatar_url, role), course:courses(title, slug)")
      .eq("id", id)
      .maybeSingle(),
    supabase
      .from("discussion_replies")
      .select("id, body, created_at, author:profiles!discussion_replies_author_id_fkey(id, full_name, avatar_url, role)")
      .eq("discussion_id", id)
      .order("created_at"),
    supabase.from("discussion_bookmarks").select("discussion_id").eq("discussion_id", id).eq("user_id", user.id).maybeSingle(),
  ]);
  if (!d) notFound();
  const author = d.author as unknown as Person;
  const course = d.course as unknown as { title: string; slug: string } | null;
  const canManage = author?.id === user.id || isStaff(profile.role);
  const list = (replies ?? []) as unknown as { id: string; body: string; created_at: string; author: Person }[];

  return (
    <div className="mx-auto flex w-full max-w-5xl flex-col gap-4">
      <PageHeader
        title={d.title}
        crumbs={[{ label: "Discussion", href: "/discussion" }, { label: d.title }]}
        banner={false}
        actions={
          <>
            <form action={toggleBookmark}>
              <input type="hidden" name="id" value={d.id} />
              <input type="hidden" name="value" value={String(!mark)} />
              <SubmitButton variant="outline" pendingText="...">
                <Bookmark className={cn("size-4", mark && "fill-current")} /> {mark ? "Bookmarked" : "Bookmark"}
              </SubmitButton>
            </form>
            {canManage && (
              <form action={toggleResolved}>
                <input type="hidden" name="id" value={d.id} />
                <input type="hidden" name="value" value={String(!d.is_resolved)} />
                <SubmitButton variant={d.is_resolved ? "soft" : "primary"} pendingText="...">
                  <CheckCircle2 className="size-4" /> {d.is_resolved ? "Reopen" : "Mark as Resolved"}
                </SubmitButton>
              </form>
            )}
          </>
        }
      />
      <Flash ok={sp.ok} error={sp.error} />
      <Card className="flex flex-col gap-4">
        <div className="flex flex-wrap items-center gap-3">
          <Avatar name={author?.full_name ?? "?"} src={author?.avatar_url} className="size-11 text-sm" />
          <div className="min-w-0 flex-1">
            <p className="text-[14px] font-semibold text-ink">{author?.full_name}</p>
            <p className="text-xs text-muted">
              {author && ROLE_LABEL[author.role]} · {relativeTime(d.created_at)}
            </p>
          </div>
          <TypeBadge type={d.type as DiscussionType} />
          {d.is_resolved && (
            <span className="flex items-center gap-1 rounded-md bg-success-light px-2 py-1 text-xs font-semibold text-success">
              <CheckCircle2 className="size-3.5" /> Resolved
            </span>
          )}
        </div>
        <p className="whitespace-pre-line text-sm leading-7 text-ink">{d.body}</p>
        <div className="flex flex-wrap items-center gap-1.5">
          {course && <Tag>{course.title}</Tag>}
          {(d.tags as string[]).map((t) => (
            <Tag key={t}>{t}</Tag>
          ))}
          <span className="ml-auto flex items-center gap-4 text-xs text-muted">
            <span className="flex items-center gap-1">
              <Eye className="size-3.5" /> {d.view_count + 1} views
            </span>
            <span className="flex items-center gap-1">
              <MessageSquare className="size-3.5" /> {list.length} replies
            </span>
          </span>
        </div>
        {canManage && (
          <div className="flex items-center gap-4 border-t border-line pt-3">
            <LinkButton href={`/discussion/${d.id}/edit`} variant="ghost" size="sm">
              <Pencil className="size-3.5" /> Edit
            </LinkButton>
            <form action={deleteDiscussion}>
              <input type="hidden" name="id" value={d.id} />
              <ConfirmSubmit variant="link" message="Delete this discussion and all of its replies?">
                Delete
              </ConfirmSubmit>
            </form>
          </div>
        )}
      </Card>

      <Card className="flex flex-col gap-4" >
        <span id="replies" />
        <CardHeader title={`Replies (${list.length})`} />
        {list.length === 0 && <p className="text-[13px] text-muted">No replies yet. Be the first to help!</p>}
        {list.map((r) => (
          <div key={r.id} className="flex gap-3 border-b border-line pb-4 last:border-0">
            <Avatar name={r.author?.full_name ?? "?"} src={r.author?.avatar_url} className="size-9 text-xs" />
            <div className="min-w-0 flex-1">
              <p className="text-[13px]">
                <b className="text-ink">{r.author?.full_name}</b>
                {r.author && r.author.role !== "learner" && (
                  <span className="ml-2 rounded bg-primary-light px-1.5 py-0.5 text-[10px] font-semibold text-primary">{ROLE_LABEL[r.author.role]}</span>
                )}
                <span className="ml-2 text-xs text-muted">{relativeTime(r.created_at)}</span>
              </p>
              <p className="mt-1 whitespace-pre-line text-sm text-ink">{r.body}</p>
              {(r.author?.id === user.id || isStaff(profile.role)) && (
                <form action={deleteReply} className="mt-1">
                  <input type="hidden" name="id" value={r.id} />
                  <input type="hidden" name="discussion_id" value={d.id} />
                  <ConfirmSubmit variant="link" message="Delete this reply?" className="text-xs">
                    Delete
                  </ConfirmSubmit>
                </form>
              )}
            </div>
          </div>
        ))}
        <form action={addReply} className="flex flex-col gap-3 border-t border-line pt-4">
          <input type="hidden" name="discussion_id" value={d.id} />
          <TextareaField label="Your reply" name="body" required rows={4} placeholder="Write a helpful reply..." />
          <SubmitButton className="self-end" pendingText="Posting...">
            Post Reply
          </SubmitButton>
        </form>
      </Card>
    </div>
  );
}
