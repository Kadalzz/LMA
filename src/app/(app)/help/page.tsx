import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, BookOpenText, ChevronRight, CircleCheck, Eye, FileText, Lightbulb, Mail, MessageCircle, MessageSquareText, Phone, PlayCircle, ShieldCheck, Ticket, Monitor } from "lucide-react";
import { Badge, categoryVariant } from "@/components/ui/Badge";
import { Card, CardHeader } from "@/components/ui/Card";
import { EmptyPanel, Highlight, NoResults, SearchSummary, clearParam } from "@/components/ui/EmptyState";
import { FilterBar } from "@/components/ui/FilterBar";
import { LinkButton } from "@/components/ui/Button";
import { TicketModal } from "@/components/learner/TicketForm";
import { PageHeader, PageLayout } from "@/components/ui/PageHeader";
import { requireUser } from "@/lib/auth";
import { FAQ, HELP_TOPICS } from "@/lib/data/help";
import { getSettings } from "@/lib/settings";
import { createClient } from "@/lib/supabase/server";
import { cn } from "@/lib/utils";
import { createTicket } from "./actions";

export const metadata: Metadata = { title: "Help & Support" };

export default async function HelpPage({ searchParams }: { searchParams: Promise<{ q?: string; category?: string; ticket?: string }> }) {
  const sp = await searchParams;
  await requireUser();
  const supabase = await createClient();
  const [{ data }, settings] = await Promise.all([
    supabase.from("help_articles").select("id, title, slug, category, body, view_count").order("view_count", { ascending: false }),
    getSettings(),
  ]);
  const articles = data ?? [];
  const q = sp.q?.toLowerCase();
  const results = q || sp.category
    ? articles.filter((a) => (!q || `${a.title} ${a.body}`.toLowerCase().includes(q)) && (!sp.category || a.category.startsWith(sp.category.split(" ")[0]!)))
    : null;
  const count = (key: string) => articles.filter((a) => a.category.startsWith(key.split(" ")[0]!)).length;

  const base = { ...sp, ticket: undefined };
  const ticketHref = `/help?${new URLSearchParams({ ...(sp.q ? { q: sp.q } : {}), ticket: "1" })}`;
  const clearHref = clearParam("/help", base);
  const modal = sp.ticket ? <TicketModal action={createTicket} categories={HELP_TOPICS.map((t) => t.key)} closeHref={clearParam("/help", base, "ticket")} /> : null;
  const header = <PageHeader title="Help & Support" description="Get the help you need to make the most of your learning experience." />;

  if (articles.length === 0) {
    return (
      <div className="flex min-h-[calc(100vh-112px)] flex-col gap-4">
        {header}
        <EmptyPanel
          icon="help"
          title="Artikel tidak ditemukan"
          description="Coba kata kunci lain, atau hubungi tim support kami."
          action={
            <LinkButton href={ticketHref} variant="outline" scroll={false}>
              Hubungi Support
            </LinkButton>
          }
        />
        {modal}
      </div>
    );
  }

  return (
    <PageLayout
      header={header}
      aside={
        <>
          <Card className="flex flex-col gap-3">
            <div className="flex items-center justify-between">
              <h2 className="text-[17px] font-bold text-ink">Contact Support</h2>
              <Badge variant="green">We&apos;re Here to Help</Badge>
            </div>
            <p className="text-xs text-muted">Choose the best way to reach our support team.</p>
            <Contact href={`mailto:${settings.organization.email}`} icon={<Mail className="size-5" />} tone="bg-primary-light text-primary" title="Email Support" text={`${settings.organization.email} · Response within 24 hours`} />
            <Contact href={`mailto:${settings.organization.email}?subject=Live%20chat`} icon={<MessageCircle className="size-5" />} tone="bg-success-light text-success" title="Live Chat" text="Mon – Fri, 08:00 – 17:00 WIB" />
            <Contact href="tel:+62211234567" icon={<Phone className="size-5" />} tone="bg-purple-light text-purple" title="Phone Support" text="+62 21 1234 5678 · Mon – Fri, 08:00 – 17:00 WIB" />
            <Contact href={ticketHref} icon={<Ticket className="size-5" />} tone="bg-primary-light text-primary" title="Submit a Support Ticket" text="Track your issue and get updates" />
          </Card>
          <Card className="flex flex-col gap-3">
            <CardHeader title="System Status" size="md" />
            <Badge variant="green" className="self-start">
              <CircleCheck className="mr-1 size-3.5" /> All Systems Operational
            </Badge>
            {["LMS Platform", "Live Session Service", "Assessment System", "Certificate Generation"].map((s) => (
              <p key={s} className="flex items-center gap-2 text-[13px] text-ink">
                <CircleCheck className="size-4 text-success" /> {s}
              </p>
            ))}
          </Card>
          <Card className="flex flex-col gap-2">
            <CardHeader title="Quick Links" size="md" />
            <QuickLink href="/help/articles" icon={<FileText className="size-4 text-danger" />} title="User Guide" text="Browse the complete user manual" />
            <QuickLink href="/help/articles?category=Getting" icon={<PlayCircle className="size-4 text-primary" />} title="Getting Started" text="Step-by-step guides" />
            <QuickLink href="/help/articles?category=Technical" icon={<Monitor className="size-4 text-ink" />} title="System Requirements" text="Check device and browser compatibility" />
            <QuickLink href="/help/articles?category=Account" icon={<ShieldCheck className="size-4 text-primary" />} title="Privacy & Security" text="Learn about data privacy and security" />
          </Card>
        </>
      }
    >
      <div className="grid gap-3 sm:grid-cols-2 2xl:grid-cols-4">
        <Action href={ticketHref} icon={<MessageSquareText className="size-5" />} tone="bg-primary" title="Submit a Ticket" text="Get technical or course support" />
        <Action href="/help/tickets" icon={<Ticket className="size-5" />} tone="bg-success" title="My Tickets" text="Track your support requests" />
        <Action href="/help/articles" icon={<BookOpenText className="size-5" />} tone="bg-purple" title="Browse Help Center" text="Find answers in our knowledge base" />
        <Action href="#faq" icon={<Lightbulb className="size-5" />} tone="bg-accent" title="FAQ" text="Quick answers to common questions" />
      </div>
      <Card className="flex flex-col gap-4">
        <FilterBar placeholder='Search help articles, e.g. "how to join live session", "certificate", "login"...' />
        {results ? (
          results.length === 0 ? (
            sp.q ? (
              <NoResults query={sp.q} clearHref={clearHref} description="Coba kata kunci lain, atau hubungi tim support kami." />
            ) : (
              <NoResults query={sp.category ?? ""} clearHref={clearHref} />
            )
          ) : (
            <div className="flex flex-col gap-2">
              {sp.q ? <SearchSummary count={results.length} query={sp.q} clearHref={clearHref} /> : <p className="text-sm text-muted">{results.length} articles found</p>}
              {results.map((a) => (
                <ArticleRow key={a.id} index={0} a={a} query={sp.q} />
              ))}
            </div>
          )
        ) : (
          <>
            <CardHeader title="Help Topics" href="/help/articles" linkLabel="View All Articles" />
            <div className="grid gap-3 sm:grid-cols-2 2xl:grid-cols-4">
              {HELP_TOPICS.map((t) => {
                const Icon = t.icon;
                return (
                  <Link key={t.key} href={`/help/articles?category=${encodeURIComponent(t.key)}`} className="flex flex-col gap-2 rounded-xl border border-line p-4 hover:border-primary">
                    <span className={cn("grid size-10 place-items-center rounded-lg", t.tone)}>
                      <Icon className="size-5" />
                    </span>
                    <p className="text-[14px] font-bold text-ink">{t.key}</p>
                    <p className="text-xs text-muted">{t.text}</p>
                    <p className="mt-auto text-[13px] font-medium text-primary">{count(t.key)} articles →</p>
                  </Link>
                );
              })}
            </div>
          </>
        )}
      </Card>
      {!results && (
        <Card className="flex flex-col gap-3">
          <CardHeader title="Popular Articles" href="/help/articles" linkLabel="View All Articles" />
          {articles.length === 0 && <p className="text-[13px] text-muted">No articles yet.</p>}
          {articles.slice(0, 5).map((a, i) => (
            <ArticleRow key={a.id} index={i + 1} a={a} />
          ))}
        </Card>
      )}
      <Card className="flex flex-col gap-2">
        <span id="faq" />
        <CardHeader title="Frequently Asked Questions" />
        {FAQ.map((f) => (
          <details key={f.q} className="group rounded-lg border border-line px-4 py-3">
            <summary className="flex cursor-pointer list-none items-center justify-between text-[14px] font-semibold text-ink [&::-webkit-details-marker]:hidden">
              {f.q}
              <ChevronRight className="size-4 transition-transform group-open:rotate-90" />
            </summary>
            <p className="mt-2 text-[13px] text-muted">{f.a}</p>
          </details>
        ))}
      </Card>
      {modal}
    </PageLayout>
  );
}

function ArticleRow({ index, a, query }: { index: number; a: { slug: string; title: string; body: string; category: string; view_count: number }; query?: string }) {
  return (
    <Link href={`/help/articles/${a.slug}`} className="flex items-center gap-4 rounded-lg border border-line px-4 py-3 hover:border-primary">
      {index > 0 && <span className="grid size-8 shrink-0 place-items-center rounded-full bg-primary-light text-sm font-bold text-primary">{index}</span>}
      <div className="min-w-0 flex-1">
        <p className="text-[14px] font-semibold text-ink">
          <Highlight text={a.title} query={query} />
        </p>
        <p className="line-clamp-1 text-xs text-muted">
          <Highlight text={a.body} query={query} />
        </p>
      </div>
      <span className="hidden items-center gap-1 text-xs text-muted sm:flex">
        <Eye className="size-3.5" /> {a.view_count.toLocaleString()} views
      </span>
      <Badge variant={categoryVariant(a.category)} className="hidden md:inline-flex">
        {a.category}
      </Badge>
      <ChevronRight className="size-4 text-muted" />
    </Link>
  );
}

function Action({ href, icon, tone, title, text }: { href: string; icon: React.ReactNode; tone: string; title: string; text: string }) {
  return (
    <Link href={href} className="flex items-center gap-3 rounded-xl border border-line bg-white p-3.5 hover:border-primary">
      <span className={cn("grid size-11 shrink-0 place-items-center rounded-xl text-white", tone)}>{icon}</span>
      <div className="min-w-0 flex-1">
        <p className="text-[14px] font-semibold text-ink">{title}</p>
        <p className="text-xs text-muted">{text}</p>
      </div>
      <ArrowRight className="size-4 text-primary" />
    </Link>
  );
}

function Contact({ href, icon, tone, title, text }: { href: string; icon: React.ReactNode; tone: string; title: string; text: string }) {
  return (
    <Link href={href} scroll={false} className="flex items-center gap-3 rounded-lg p-1.5 hover:bg-canvas">
      <span className={cn("grid size-10 shrink-0 place-items-center rounded-lg", tone)}>{icon}</span>
      <div className="min-w-0 flex-1">
        <p className="text-[13px] font-semibold text-ink">{title}</p>
        <p className="text-xs text-muted">{text}</p>
      </div>
      <ChevronRight className="size-4 text-muted" />
    </Link>
  );
}

function QuickLink({ href, icon, title, text }: { href: string; icon: React.ReactNode; title: string; text: string }) {
  return (
    <Link href={href} className="flex items-center gap-3 rounded-lg p-1.5 hover:bg-canvas">
      <span className="grid size-8 shrink-0 place-items-center rounded-lg bg-canvas">{icon}</span>
      <div className="min-w-0 flex-1">
        <p className="text-[13px] font-semibold text-ink">{title}</p>
        <p className="text-xs text-muted">{text}</p>
      </div>
      <ChevronRight className="size-4 text-muted" />
    </Link>
  );
}
