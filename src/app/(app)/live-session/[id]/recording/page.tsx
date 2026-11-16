import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Card } from "@/components/ui/Card";
import { EmptyState } from "@/components/ui/EmptyState";
import { LibIcon } from "@/components/ui/Icon";
import { PageHeader, PageLayout } from "@/components/ui/PageHeader";
import { requireUser } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { formatDate, formatDuration, youtubeEmbed } from "@/lib/utils";

export const metadata: Metadata = { title: "Rekaman Sesi" };

export default async function RecordingPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  await requireUser();
  const supabase = await createClient();
  const { data: session } = await supabase
    .from("live_sessions")
    .select("id, title, description, starts_at, ends_at, recording_url, instructor:profiles!live_sessions_instructor_id_fkey(full_name)")
    .eq("id", id)
    .maybeSingle();
  if (!session) notFound();

  const instructor = (session.instructor as unknown as { full_name: string } | null)?.full_name ?? "LMA Instructor";
  const minutes = Math.round((new Date(session.ends_at).getTime() - new Date(session.starts_at).getTime()) / 60000);
  const day = new Date(session.starts_at).toLocaleDateString("en-GB", { weekday: "short", timeZone: "Asia/Jakarta" });
  const embed = session.recording_url ? youtubeEmbed(session.recording_url) : null;

  return (
    <PageLayout
      header={
        <PageHeader
          title="Rekaman Sesi"
          description={`${session.title} · ${day}, ${formatDate(session.starts_at)} · ${formatDuration(minutes)}`}
          crumbs={[
            { label: "Live Session", href: "/live-session" },
            { label: "Past Sessions", href: "/live-session?tab=past" },
            { label: session.title },
          ]}
        />
      }
    >
      <div className="aspect-video overflow-hidden rounded-xl bg-navy-dark">
        {!session.recording_url ? (
          <div className="grid size-full place-items-center bg-white">
            <EmptyState icon="video" title="Rekaman belum tersedia" description="Rekaman akan tersedia setelah sesi selesai diproses." />
          </div>
        ) : embed ? (
          <iframe src={embed} className="size-full" allow="accelerometer; autoplay; encrypted-media; picture-in-picture" allowFullScreen title={session.title} />
        ) : (
          <video src={session.recording_url} controls className="size-full" />
        )}
      </div>
      <Card className="flex flex-col gap-2.5">
        <h2 className="text-xl font-bold text-navy-dark">{session.title} · Live Session</h2>
        <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted">
          <span className="flex items-center gap-1">
            <LibIcon name="user" size={14} /> {instructor}
          </span>
          <span className="flex items-center gap-1">
            <LibIcon name="calendar" size={14} /> {formatDate(session.starts_at)}
          </span>
        </div>
        {session.description && <p className="text-[13px] text-ink">{session.description}</p>}
      </Card>
    </PageLayout>
  );
}
