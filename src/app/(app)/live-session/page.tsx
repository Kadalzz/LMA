import type { Metadata } from "next";
import { Calendar, Check, Clock, MonitorPlay, Radio, User, Users, Video } from "lucide-react";
import { levelVariant } from "@/components/course/CatalogCard";
import { MiniCalendar } from "@/components/learner/MiniCalendar";
import { dayKey } from "@/components/learner/widgets";
import { Badge, categoryVariant } from "@/components/ui/Badge";
import { LinkButton, buttonClass } from "@/components/ui/Button";
import { Card, CardHeader } from "@/components/ui/Card";
import { CourseThumbnail, sceneForCategory } from "@/components/ui/CourseThumbnail";
import { EmptyPanel, EmptyState, Highlight, NoResults, SearchSummary, clearParam } from "@/components/ui/EmptyState";
import { LibIcon, type LibIconName } from "@/components/ui/Icon";
import { FilterBar } from "@/components/ui/FilterBar";
import { ConfirmSubmit, SubmitButton } from "@/components/ui/Form";
import { PageHeader, PageLayout } from "@/components/ui/PageHeader";
import { Tabs } from "@/components/ui/Tabs";
import { requireUser } from "@/lib/auth";
import { getCategories } from "@/lib/data/courses";
import { createClient } from "@/lib/supabase/server";
import { LEVEL_LABEL, type CourseLevel } from "@/lib/types";
import { formatDate, formatDuration, formatTime } from "@/lib/utils";
import { cancelSession, joinSession, registerSession } from "./actions";

export const metadata: Metadata = { title: "Live Session" };

type Tab = "upcoming" | "registrations" | "past";

interface Session {
  id: string;
  title: string;
  description: string | null;
  level: CourseLevel;
  thumbnail_url: string | null;
  starts_at: string;
  ends_at: string;
  meeting_url: string | null;
  recording_url: string | null;
  category: { name: string; slug: string } | null;
  instructor: { full_name: string } | null;
}

export default async function LiveSessionPage({
  searchParams,
}: {
  searchParams: Promise<{ tab?: Tab; q?: string; category?: string; level?: string; ok?: string; error?: string }>;
}) {
  const sp = await searchParams;
  const tab: Tab = sp.tab ?? "upcoming";
  const { user } = await requireUser();
  const supabase = await createClient();

  const [{ data }, { data: mine }, { data: counts }, categories] = await Promise.all([
    supabase
      .from("live_sessions")
      .select("id, title, description, level, thumbnail_url, starts_at, ends_at, meeting_url, recording_url, category:categories(name, slug), instructor:profiles!live_sessions_instructor_id_fkey(full_name)")
      .order("starts_at"),
    supabase.from("live_session_registrations").select("session_id").eq("user_id", user.id),
    supabase.rpc("live_session_counts"),
    getCategories(),
  ]);

  const sessions = (data ?? []) as unknown as Session[];
  const registered = new Set((mine ?? []).map((r) => r.session_id));
  const countMap = new Map(((counts ?? []) as { session_id: string; registered: number }[]).map((c) => [c.session_id, Number(c.registered)]));
  const now = Date.now();
  const upcoming = sessions.filter((s) => new Date(s.ends_at).getTime() >= now);
  const past = sessions.filter((s) => new Date(s.ends_at).getTime() < now).reverse();
  const myUpcoming = upcoming.filter((s) => registered.has(s.id));

  const q = sp.q?.toLowerCase();
  const base = tab === "past" ? past : tab === "registrations" ? myUpcoming : upcoming;
  const list = base.filter(
    (s) =>
      (!q || s.title.toLowerCase().includes(q)) &&
      (!sp.category || s.category?.slug === sp.category) &&
      (!sp.level || s.level === sp.level),
  );

  const tabHref = (t: Tab) => (t === "upcoming" ? "/live-session" : `/live-session?tab=${t}`);

  const header = <PageHeader title="Live Session" description="Join live classes, webinars, and interactive training sessions with our experts." />;
  const filtered = Boolean(sp.q || sp.category || sp.level);
  const clearHref = clearParam("/live-session", sp);

  if (tab === "upcoming" && upcoming.length === 0 && !filtered) {
    return (
      <div className="flex min-h-[calc(100vh-112px)] flex-col gap-4">
        {header}
        <EmptyPanel
          icon="video"
          title="Belum ada sesi live terjadwal"
          description="Sesi live berikutnya akan diumumkan di sini. Sambil menunggu, tonton rekaman sesi sebelumnya."
          action={
            past.length > 0 && (
              <LinkButton href="/live-session?tab=past" variant="outline">
                Lihat Rekaman
              </LinkButton>
            )
          }
        />
      </div>
    );
  }

  return (
    <PageLayout
      header={header}
      aside={
        <>
          <Card className="flex flex-col gap-3.5">
            <CardHeader title="Live Session Calendar" href="/calendar" size="md" />
            <MiniCalendar eventDates={upcoming.map((s) => dayKey(s.starts_at))} />
          </Card>
          <Card className="flex flex-col gap-3">
            <CardHeader title="Past Sessions" href="/live-session?tab=past" size="md" />
            {past.length === 0 && <p className="text-[13px] text-muted">No past sessions yet.</p>}
            {past.slice(0, 3).map((s) => (
              <div key={s.id} className="flex items-center gap-3">
                <CourseThumbnail src={s.thumbnail_url} alt={s.title} scene={sceneForCategory(s.category?.slug)} className="h-11 w-14 shrink-0 rounded-md" />
                <div className="min-w-0 flex-1">
                  <p className="truncate text-[13px] font-semibold text-ink">{s.title}</p>
                  <p className="text-xs text-muted">{formatDate(s.starts_at)}</p>
                </div>
                {s.recording_url && (
                  <LinkButton href={`/live-session/${s.id}/recording`} variant="outline" size="sm">
                    Watch
                  </LinkButton>
                )}
              </div>
            ))}
          </Card>
        </>
      }
    >
      <Card className="flex flex-col gap-4">
        <Tabs
          items={[
            { label: "Upcoming Sessions", href: tabHref("upcoming"), active: tab === "upcoming", count: upcoming.length },
            { label: "My Registrations", href: tabHref("registrations"), active: tab === "registrations", count: myUpcoming.length },
            { label: "Past Sessions", href: tabHref("past"), active: tab === "past", count: past.length },
          ]}
        />
        <FilterBar
          placeholder="Search live session..."
          selects={[
            { name: "category", label: "All Categories", options: categories.map((c) => ({ value: c.slug, label: c.name })) },
            { name: "level", label: "All Levels", options: (Object.keys(LEVEL_LABEL) as CourseLevel[]).map((l) => ({ value: l, label: LEVEL_LABEL[l] })) },
          ]}
        />
        {sp.q && list.length > 0 && <SearchSummary count={list.length} query={sp.q} clearHref={clearHref} />}
        {list.length === 0 ? (
          sp.q ? (
            <NoResults query={sp.q} clearHref={clearHref} />
          ) : (
            <EmptyState
              icon="video"
              title={tab === "registrations" ? "Belum ada sesi yang kamu ikuti" : tab === "past" ? "Belum ada sesi sebelumnya" : "Sesi tidak ditemukan"}
              description={tab === "registrations" ? "Daftar ke sesi mendatang agar muncul di sini." : "Coba ubah filter yang dipilih."}
              className="py-12"
            />
          )
        ) : (
          list.map((s) => {
            const start = new Date(s.starts_at).getTime();
            const end = new Date(s.ends_at).getTime();
            const isLive = now >= start && now <= end;
            const soon = !isLive && start - now < 30 * 60 * 1000 && start > now;
            const canJoin = registered.has(s.id) && now >= start - 15 * 60 * 1000 && now <= end;
            const minutes = Math.round((end - start) / 60000);
            return (
              <div key={s.id} className="flex flex-col gap-4 rounded-xl border border-line p-3 md:flex-row">
                <div className="relative h-36 w-full shrink-0 md:w-56">
                  <CourseThumbnail src={s.thumbnail_url} alt={s.title} scene={sceneForCategory(s.category?.slug)} className="size-full rounded-lg" />
                  <span className="absolute left-2 top-2 flex items-center gap-1 rounded-md bg-primary px-2 py-1 text-[11px] font-semibold text-white">
                    <Radio className="size-3" /> Live Session
                  </span>
                </div>
                <div className="flex min-w-0 flex-1 flex-col gap-2">
                  <p className="text-[17px] font-bold text-ink">
                    <Highlight text={s.title} query={sp.q} />
                  </p>
                  <div className="flex flex-wrap gap-2">
                    {s.category && <Badge variant={categoryVariant(s.category.name)}>{s.category.name}</Badge>}
                    <Badge variant={levelVariant(s.level)}>{LEVEL_LABEL[s.level]}</Badge>
                  </div>
                  {s.description && <p className="line-clamp-2 text-[13px] text-muted">{s.description}</p>}
                  <div className="mt-auto flex flex-wrap gap-x-4 gap-y-1 text-xs text-ink">
                    <span className="flex items-center gap-1">
                      <Calendar className="size-3.5 text-muted" />
                      {new Date(s.starts_at).toLocaleDateString("en-GB", { weekday: "short", timeZone: "Asia/Jakarta" })}, {formatDate(s.starts_at)}
                    </span>
                    <span className="flex items-center gap-1">
                      <Clock className="size-3.5 text-muted" />
                      {formatTime(s.starts_at)} - {formatTime(s.ends_at)} (WIB)
                    </span>
                    <span className="flex items-center gap-1">
                      <Clock className="size-3.5 text-muted" /> {formatDuration(minutes)}
                    </span>
                    <span className="flex items-center gap-1">
                      <User className="size-3.5 text-muted" /> {s.instructor?.full_name ?? "LMA Instructor"}
                    </span>
                  </div>
                </div>
                <div className="flex shrink-0 flex-col items-stretch justify-center gap-2 md:w-44">
                  {isLive && <Badge variant="red" className="justify-center">● Live Now</Badge>}
                  {soon && (
                    <Badge variant="red" className="justify-center gap-1">
                      <Radio className="size-3" /> Live Soon
                    </Badge>
                  )}
                  <p className="flex items-center justify-center gap-1 text-xs text-muted">
                    <Users className="size-3.5" /> {countMap.get(s.id) ?? 0} registered
                  </p>
                  {tab === "past" ? (
                    s.recording_url ? (
                      <LinkButton href={`/live-session/${s.id}/recording`} variant="outline">
                        <Video className="size-4" /> Watch Recording
                      </LinkButton>
                    ) : (
                      <span className="text-center text-xs text-muted">Recording not available</span>
                    )
                  ) : canJoin ? (
                    <form action={joinSession}>
                      <input type="hidden" name="session_id" value={s.id} />
                      <SubmitButton className="w-full" pendingText="Opening...">
                        <MonitorPlay className="size-4" /> Join Session
                      </SubmitButton>
                    </form>
                  ) : registered.has(s.id) ? (
                    <>
                      <span className={buttonClass({ variant: "success", className: "pointer-events-none" })}>
                        <Check className="size-4" /> Terdaftar
                      </span>
                      <form action={cancelSession} className="text-center">
                        <input type="hidden" name="session_id" value={s.id} />
                        <input type="hidden" name="title" value={s.title} />
                        <ConfirmSubmit
                          variant="link"
                          className="text-xs"
                          title="Batalkan pendaftaran?"
                          message={`Kamu tidak akan lagi terdaftar di "${s.title}".`}
                          confirmLabel="Ya, Batalkan"
                        >
                          Batalkan pendaftaran
                        </ConfirmSubmit>
                      </form>
                    </>
                  ) : (
                    <form action={registerSession}>
                      <input type="hidden" name="session_id" value={s.id} />
                      <input type="hidden" name="title" value={s.title} />
                      <SubmitButton variant="outline" className="w-full" pendingText="Registering...">
                        Register Now
                      </SubmitButton>
                    </form>
                  )}
                </div>
              </div>
            );
          })
        )}
        <div className="grid gap-3 md:grid-cols-3">
          <Feature icon="video" tone="bg-primary" box="bg-primary-light" title="Interactive Learning" text="Tanya jawab langsung dengan instruktur." />
          <Feature icon="help" tone="bg-accent" box="bg-accent-light" title="Live Q&A" text="Dapatkan jawaban untuk pertanyaan Anda." />
          <Feature icon="play" tone="bg-purple" box="bg-purple-light" title="Recording Available" text="Rekaman akan tersedia setelah sesi selesai." />
        </div>
      </Card>
    </PageLayout>
  );
}

function Feature({ icon, tone, box, title, text }: { icon: LibIconName; tone: string; box: string; title: string; text: string }) {
  return (
    <div className={`flex items-center gap-3 rounded-lg p-3 ${box}`}>
      <span className={`grid size-10 shrink-0 place-items-center rounded-lg text-white ${tone}`}>
        <LibIcon name={icon} size={20} />
      </span>
      <div>
        <p className="text-[13px] font-semibold text-navy-dark">{title}</p>
        <p className="text-xs text-muted">{text}</p>
      </div>
    </div>
  );
}
