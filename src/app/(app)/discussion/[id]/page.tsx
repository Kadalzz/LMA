import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Tag, TypeBadge, DISCUSSION_TYPE, type DiscussionType } from "@/components/discussion/shared";
import { Avatar } from "@/components/ui/Avatar";
import { Card, CardHeader } from "@/components/ui/Card";
import { ConfirmSubmit, SubmitButton } from "@/components/ui/Form";
import { LibIcon } from "@/components/ui/Icon";
import { PageHeader, PageLayout } from "@/components/ui/PageHeader";
import { ShareButton } from "@/components/ui/ShareButton";
import { isStaff, requireUser } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { ROLE_LABEL, type Role } from "@/lib/types";
import { cn, formatDate, formatTime, relativeTime } from "@/lib/utils";
import { addReply, deleteDiscussion, deleteReply, toggleBookmark, toggleResolved } from "../actions";

export const metadata: Metadata = { title: "Discussion Detail" };

type Person = { id: string; full_name: string; avatar_url: string | null; role: Role } | null;

export default async function DiscussionDetail({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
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
  const people = [...new Map([author, ...list.map((r) => r.author)].filter(Boolean).map((p) => [p!.id, p!])).values()];
  const status = d.is_resolved ? "Selesai" : list.length ? "Terjawab" : "Belum dijawab";

  return (
    <PageLayout
      header={
        <PageHeader
          title="Discussion Detail"
          description="Ikuti diskusi dan bantu jawab pertanyaan peserta lain."
          crumbs={[{ label: "Discussion", href: "/discussion" }, { label: d.title }]}
        />
      }
      aside={
        <>
          <Card className="flex flex-col gap-2.5">
            <CardHeader title="Info Diskusi" size="md" />
            <Info label="Dibuat" value={`${formatDate(d.created_at)}, ${formatTime(d.created_at)}`} />
            <Info label="Course" value={course?.title ?? "Umum"} />
            <Info label="Kategori" value={DISCUSSION_TYPE[d.type as DiscussionType]?.label ?? d.type} />
            <Info label="Status" value={status} />
            <form action={toggleBookmark} className="pt-1">
              <input type="hidden" name="id" value={d.id} />
              <input type="hidden" name="value" value={String(!mark)} />
              <SubmitButton variant="outline" className="h-10 w-full" pendingText="...">
                {mark ? "Berhenti Mengikuti" : "Ikuti Diskusi"}
              </SubmitButton>
            </form>
            {canManage && (
              <form action={toggleResolved}>
                <input type="hidden" name="id" value={d.id} />
                <input type="hidden" name="value" value={String(!d.is_resolved)} />
                <SubmitButton variant={d.is_resolved ? "soft" : "success"} className="h-10 w-full" pendingText="...">
                  {d.is_resolved ? "Buka Kembali" : "Tandai Selesai"}
                </SubmitButton>
              </form>
            )}
          </Card>
          <Card className="flex flex-col gap-3">
            <CardHeader title="Peserta Diskusi" size="md" />
            <div className="flex -space-x-1.5">
              {people.slice(0, 8).map((p) => (
                <Avatar key={p.id} name={p.full_name} src={p.avatar_url} className="size-8 text-[10px] ring-2 ring-white" />
              ))}
            </div>
            <p className="text-xs text-muted">{people.length} orang ikut berdiskusi</p>
          </Card>
        </>
      }
    >
      <Card className="flex flex-col gap-3.5">
        <div className="flex items-center gap-3">
          <Avatar name={author?.full_name ?? "?"} src={author?.avatar_url} className="size-9 text-xs" />
          <div className="min-w-0 flex-1">
            <p className="text-[13px] font-semibold text-navy-dark">{author?.full_name}</p>
            <p className="text-xs text-muted">
              {author && ROLE_LABEL[author.role]} · {relativeTime(d.created_at)}
              {course && ` · ${course.title}`}
            </p>
          </div>
          <TypeBadge type={d.type as DiscussionType} />
        </div>
        <h2 className="text-xl font-bold text-navy-dark">{d.title}</h2>
        <p className="whitespace-pre-line text-[13px] leading-6 text-ink">{d.body}</p>
        {(d.tags as string[]).length > 0 && (
          <div className="flex flex-wrap gap-1.5">
            {(d.tags as string[]).map((t) => (
              <Tag key={t}>{t}</Tag>
            ))}
          </div>
        )}
        <div className="flex flex-wrap items-center gap-x-5 gap-y-2 border-t border-line pt-3 text-xs text-muted">
          <span className="flex items-center gap-1">
            <LibIcon name="message" size={14} /> {list.length} Jawaban
          </span>
          <span className="flex items-center gap-1">
            <LibIcon name="eye" size={14} /> {d.view_count + 1} Dilihat
          </span>
          <form action={toggleBookmark}>
            <input type="hidden" name="id" value={d.id} />
            <input type="hidden" name="value" value={String(!mark)} />
            <button className={cn("flex items-center gap-1 hover:text-primary", mark && "text-primary")}>
              <LibIcon name="bookmark" size={14} /> {mark ? "Tersimpan" : "Simpan"}
            </button>
          </form>
          <ShareButton className="h-auto border-0 bg-transparent px-0 text-xs font-normal text-muted" />
          {canManage && (
            <span className="ml-auto flex items-center gap-4">
              <Link href={`/discussion?edit=${d.id}`} className="flex items-center gap-1 font-medium text-primary hover:underline">
                <LibIcon name="edit" size={14} /> Ubah
              </Link>
              <form action={deleteDiscussion}>
                <input type="hidden" name="id" value={d.id} />
                <input type="hidden" name="title" value={d.title} />
                <ConfirmSubmit
                  variant="link"
                  className="text-xs"
                  title="Hapus diskusi ini?"
                  message={`"${d.title}" beserta ${list.length} komentarnya akan dihapus permanen.`}
                  confirmLabel="Ya, Hapus Diskusi"
                >
                  Hapus
                </ConfirmSubmit>
              </form>
            </span>
          )}
        </div>
      </Card>

      <Card id="replies" className="flex scroll-mt-24 flex-col gap-3">
        <CardHeader title={`${list.length} Jawaban`} />
        {list.length === 0 && <p className="text-[13px] text-muted">Belum ada jawaban. Jadilah yang pertama membantu!</p>}
        {list.map((r) => {
          const staff = r.author && r.author.role !== "learner";
          return (
            <div key={r.id} className={cn("flex gap-3 rounded-lg border p-3", staff ? "border-success/40 bg-success-light" : "border-line")}>
              <Avatar name={r.author?.full_name ?? "?"} src={r.author?.avatar_url} className="size-8 text-[10px]" />
              <div className="min-w-0 flex-1">
                <p className="flex flex-wrap items-center gap-2 text-[13px]">
                  <b className="text-navy-dark">{r.author?.full_name}</b>
                  {r.author && (
                    <span className={cn("rounded px-1.5 py-0.5 text-[10px] font-semibold", staff ? "bg-accent-light text-accent" : "bg-canvas text-muted")}>
                      {ROLE_LABEL[r.author.role]}
                    </span>
                  )}
                  <span className="text-xs text-muted">{relativeTime(r.created_at)}</span>
                </p>
                <p className="mt-1 whitespace-pre-line text-[13px] text-ink">{r.body}</p>
                {(r.author?.id === user.id || isStaff(profile.role)) && (
                  <form action={deleteReply} className="mt-1">
                    <input type="hidden" name="id" value={r.id} />
                    <input type="hidden" name="discussion_id" value={d.id} />
                    <ConfirmSubmit variant="link" className="text-xs" title="Hapus jawaban ini?" message="Jawaban yang dihapus tidak bisa dikembalikan.">
                      Hapus
                    </ConfirmSubmit>
                  </form>
                )}
              </div>
            </div>
          );
        })}
        <form action={addReply} className="flex gap-3 pt-2">
          <Avatar name={profile.full_name} src={profile.avatar_url} className="size-8 text-[10px]" />
          <div className="flex flex-1 flex-col gap-2">
            <input type="hidden" name="discussion_id" value={d.id} />
            <label className="text-[13px] font-medium text-ink" htmlFor="reply-body">
              Tulis jawaban
            </label>
            <textarea
              id="reply-body"
              name="body"
              required
              rows={4}
              placeholder="Bagikan jawaban atau pengalamanmu..."
              className="w-full rounded-lg border border-line bg-white px-3 py-2.5 text-[13px] text-ink outline-none placeholder:text-muted focus:border-primary"
            />
            <SubmitButton className="h-10 self-end" pendingText="Mengirim...">
              Kirim Jawaban
            </SubmitButton>
          </div>
        </form>
      </Card>
    </PageLayout>
  );
}

function Info({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex justify-between gap-3 text-xs">
      <span className="text-muted">{label}</span>
      <span className="text-right font-semibold text-ink">{value}</span>
    </div>
  );
}
