import type { Metadata } from "next";
import Link from "next/link";
import { ChevronLeft, ChevronRight, List, Plus } from "lucide-react";
import { MiniCalendar } from "@/components/learner/MiniCalendar";
import { ScheduleRow, dayKey, scheduleSubtitle } from "@/components/learner/widgets";
import { LinkButton } from "@/components/ui/Button";
import { Card, CardHeader } from "@/components/ui/Card";
import { EmptyPanel, EmptyState } from "@/components/ui/EmptyState";
import { EventModal } from "@/components/learner/EventForm";
import { createClient } from "@/lib/supabase/server";
import { deleteEvent, saveEvent } from "./actions";
import { PageHeader, PageLayout } from "@/components/ui/PageHeader";
import { requireUser } from "@/lib/auth";
import { courseIdsOf, getEnrollments, getSchedule, type ScheduleItem, type ScheduleKind } from "@/lib/data/learner";
import { cn, formatTime } from "@/lib/utils";

export const metadata: Metadata = { title: "Calendar" };

const KIND: Record<ScheduleKind, { label: string; chip: string; cell: string }> = {
  live: { label: "Live Session", chip: "bg-primary-light text-primary", cell: "bg-primary-light text-primary" },
  assignment: { label: "Assignment Due", chip: "bg-accent-light text-[#c26a00]", cell: "bg-accent-light text-[#c26a00]" },
  quiz: { label: "Quiz", chip: "bg-purple-light text-purple", cell: "bg-purple-light text-purple" },
  event: { label: "Other Events", chip: "bg-success-light text-success", cell: "bg-success-light text-success" },
};

const WEEKDAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

export default async function CalendarPage({
  searchParams,
}: {
  searchParams: Promise<{ month?: string; type?: ScheduleKind; view?: string; new?: string; edit?: string }>;
}) {
  const sp = await searchParams;
  const { user } = await requireUser();
  const todayKey = new Date().toLocaleDateString("en-CA", { timeZone: "Asia/Jakarta" });
  const [y, m] = (sp.month && /^\d{4}-\d{2}$/.test(sp.month) ? sp.month : todayKey.slice(0, 7)).split("-").map(Number) as [number, number];
  const first = new Date(Date.UTC(y, m - 1, 1));
  const daysInMonth = new Date(Date.UTC(y, m, 0)).getUTCDate();
  const from = new Date(Date.UTC(y, m - 1, 1) - 7 * 3600 * 1000).toISOString();
  const to = new Date(Date.UTC(y, m, 1) - 7 * 3600 * 1000).toISOString();

  const enrollments = await getEnrollments(user.id);
  const ids = courseIdsOf(enrollments);
  const [items, upcoming] = await Promise.all([
    getSchedule(user.id, ids, { from, to, limit: 300 }),
    getSchedule(user.id, ids, { limit: 5 }),
  ]);
  const visible = sp.type ? items.filter((i) => i.kind === sp.type) : items;
  const byDay = new Map<string, ScheduleItem[]>();
  visible.forEach((i) => {
    const k = dayKey(i.date);
    byDay.set(k, [...(byDay.get(k) ?? []), i]);
  });

  const monthKey = (offset: number) => {
    const d = new Date(Date.UTC(y, m - 1 + offset, 1));
    return `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, "0")}`;
  };
  const href = (patch: Record<string, string | undefined>) => {
    const p = new URLSearchParams();
    for (const [k, v] of Object.entries({ month: sp.month, type: sp.type, view: sp.view, ...patch } as Record<string, string | undefined>)) if (v) p.set(k, v);
    return `/calendar?${p.toString()}`;
  };
  const label = first.toLocaleDateString("en-US", { month: "long", year: "numeric", timeZone: "UTC" });
  const supabase = await createClient();
  const { data: editing } = sp.edit
    ? await supabase.from("calendar_events").select("id, title, description, type, starts_at, ends_at").eq("id", sp.edit).eq("user_id", user.id).maybeSingle()
    : { data: null };
  const closeHref = href({ new: undefined, edit: undefined });
  const modal =
    sp.new || editing ? (
      <EventModal
        action={saveEvent}
        deleteAction={deleteEvent}
        initial={editing ?? undefined}
        defaultDate={todayKey.slice(0, 7) === `${y}-${String(m).padStart(2, "0")}` ? todayKey : `${y}-${String(m).padStart(2, "0")}-01`}
        closeHref={closeHref}
      />
    ) : null;
  const header = <PageHeader title="Calendar" description="View your learning schedule including live sessions, deadlines, and important events." />;

  if (items.length === 0 && !sp.type) {
    return (
      <div className="flex min-h-[calc(100vh-112px)] flex-col gap-4">
        {header}
        <EmptyPanel
          icon="calendar"
          title="Tidak ada jadwal bulan ini"
          description="Sesi live, deadline tugas, dan quiz akan otomatis muncul di kalender."
          action={
            <>
              <LinkButton href={href({ new: "1" })} variant="outline" scroll={false}>
                + Tambah Event
              </LinkButton>
              <LinkButton href={href({ month: monthKey(1) })} variant="ghost">
                Bulan berikutnya →
              </LinkButton>
            </>
          }
        />
        {modal}
      </div>
    );
  }
  const lead = first.getUTCDay();
  const cells = Array.from({ length: Math.ceil((lead + daysInMonth) / 7) * 7 }, (_, i) => i - lead + 1);

  return (
    <PageLayout
      header={header}
      aside={
        <>
          <Card className="flex flex-col gap-3">
            <CardHeader title="Mini Calendar" size="md" />
            <MiniCalendar eventDates={items.map((i) => dayKey(i.date))} />
          </Card>
          <Card className="flex flex-col gap-3">
            <CardHeader title="Event Type" size="md" />
            {(Object.keys(KIND) as ScheduleKind[]).map((k) => (
              <Link key={k} href={href({ type: sp.type === k ? undefined : k })} className="flex items-center gap-2.5 text-[13px]">
                <span className={cn("size-3.5 rounded", KIND[k].chip.split(" ")[0], sp.type === k && "ring-2 ring-primary")} />
                <span className="flex-1 text-ink">{KIND[k].label}</span>
                <span className="text-muted">{items.filter((i) => i.kind === k).length}</span>
              </Link>
            ))}
          </Card>
          <Card className="flex flex-col gap-3">
            <CardHeader title="Upcoming Events" size="md" />
            {upcoming.length === 0 && <p className="text-[13px] text-muted">Nothing scheduled.</p>}
            {upcoming.map((i) => (
              <ScheduleRow key={`${i.kind}-${i.id}`} item={i} />
            ))}
          </Card>
        </>
      }
    >
      <Card className="flex flex-col gap-4">
        <div className="flex flex-wrap items-center gap-2">
          <Chip href={href({ type: undefined })} active={!sp.type} className="bg-primary text-white">
            All Events
          </Chip>
          {(Object.keys(KIND) as ScheduleKind[]).map((k) => (
            <Chip key={k} href={href({ type: k })} active={sp.type === k} className={KIND[k].chip}>
              {KIND[k].label}
            </Chip>
          ))}
          <LinkButton href={href({ new: "1" })} scroll={false} variant="outline" className="ml-auto">
            <Plus className="size-4" /> Add to Calendar
          </LinkButton>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <LinkButton href={href({ month: undefined })} variant="outline" size="sm">
            Today
          </LinkButton>
          <Link href={href({ month: monthKey(-1) })} className="grid size-8 place-items-center rounded-md border border-line" aria-label="Previous month">
            <ChevronLeft className="size-4" />
          </Link>
          <Link href={href({ month: monthKey(1) })} className="grid size-8 place-items-center rounded-md border border-line" aria-label="Next month">
            <ChevronRight className="size-4" />
          </Link>
          <h2 className="ml-2 text-lg font-bold text-ink">{label}</h2>
          <div className="ml-auto flex overflow-hidden rounded-lg border border-line text-[13px] font-medium">
            <Link href={href({ view: undefined })} className={cn("px-4 py-2", sp.view !== "list" ? "bg-primary text-white" : "text-ink")}>
              Month
            </Link>
            <Link href={href({ view: "list" })} className={cn("flex items-center gap-1 px-4 py-2", sp.view === "list" ? "bg-primary text-white" : "text-ink")}>
              <List className="size-4" /> List
            </Link>
          </div>
        </div>

        {sp.view === "list" ? (
          visible.length === 0 ? (
            <EmptyState icon="calendar" title="Tidak ada jadwal di filter ini" description="Coba pilih tipe event lain." className="py-12" />
          ) : (
            <div className="flex flex-col gap-4">
              {[...byDay.entries()].map(([day, list]) => (
                <div key={day}>
                  <p className="mb-2 text-[13px] font-semibold text-muted">
                    {new Date(`${day}T00:00:00Z`).toLocaleDateString("en-GB", { weekday: "long", day: "numeric", month: "long", timeZone: "UTC" })}
                  </p>
                  <div className="flex flex-col gap-2">
                    {list.map((i) => (
                      <Link key={`${i.kind}-${i.id}`} href={i.kind === "event" ? href({ edit: i.id }) : i.href} className={cn("flex items-center justify-between rounded-lg px-3 py-2.5", KIND[i.kind].cell)}>
                        <span className="text-[13px] font-semibold">{i.title}</span>
                        <span className="text-xs">
                          {KIND[i.kind].label} · {scheduleSubtitle(i)}
                        </span>
                      </Link>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          )
        ) : (
          <div className="overflow-x-auto">
            <div className="grid min-w-[720px] grid-cols-7 overflow-hidden rounded-xl border border-line">
              {WEEKDAYS.map((d) => (
                <div key={d} className="border-b border-line bg-canvas py-2 text-center text-xs font-semibold text-muted">
                  {d}
                </div>
              ))}
              {cells.map((day, i) => {
                const inMonth = day >= 1 && day <= daysInMonth;
                const key = `${y}-${String(m).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
                const events = inMonth ? (byDay.get(key) ?? []) : [];
                return (
                  <div
                    key={i}
                    className={cn(
                      "min-h-28 border-b border-r border-line p-1.5 [&:nth-child(7n+7)]:border-r-0",
                      key === todayKey && "bg-primary-light/50",
                    )}
                  >
                    {inMonth && (
                      <>
                        <span className={cn("mb-1 grid size-6 place-items-center rounded-full text-xs font-semibold", key === todayKey ? "bg-primary text-white" : "text-ink")}>
                          {day}
                        </span>
                        <div className="flex flex-col gap-1">
                          {events.slice(0, 2).map((e) => (
                            <Link
                              key={`${e.kind}-${e.id}`}
                              href={e.kind === "event" ? href({ edit: e.id }) : e.href}
                              className={cn("rounded-md px-1.5 py-1 text-[11px] leading-tight", KIND[e.kind].cell)}
                            >
                              <span className="font-semibold">{e.kind === "live" || e.kind === "event" ? `${formatTime(e.date)} ` : ""}</span>
                              {e.title}
                            </Link>
                          ))}
                          {events.length > 2 && (
                            <Link href={href({ view: "list" })} className="px-1.5 text-[11px] font-medium text-primary">
                              +{events.length - 2} more
                            </Link>
                          )}
                        </div>
                      </>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </Card>
      {modal}
    </PageLayout>
  );
}

function Chip({ href, active, className, children }: { href: string; active: boolean; className: string; children: React.ReactNode }) {
  return (
    <Link href={href} className={cn("rounded-lg px-4 py-2 text-[13px] font-semibold", active ? className : "border border-line bg-white text-ink", active && "ring-2 ring-primary/30")}>
      {children}
    </Link>
  );
}
