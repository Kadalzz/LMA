import type { Metadata } from "next";
import { Plus } from "lucide-react";
import { Avatar } from "@/components/ui/Avatar";
import { Badge } from "@/components/ui/Badge";
import { LinkButton } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { EmptyState } from "@/components/ui/EmptyState";
import { Flash } from "@/components/ui/Flash";
import { PageHeader } from "@/components/ui/PageHeader";
import { isStaff, requireUser } from "@/lib/auth";
import { TICKET_STATUS } from "@/lib/data/help";
import { createClient } from "@/lib/supabase/server";
import { relativeTime } from "@/lib/utils";
import { TicketStatusSelect } from "./TicketStatusSelect";

export const metadata: Metadata = { title: "Support Tickets" };

export default async function TicketsPage({ searchParams }: { searchParams: Promise<{ ok?: string }> }) {
  const sp = await searchParams;
  const { user, profile } = await requireUser();
  const staff = isStaff(profile.role);
  const supabase = await createClient();
  let query = supabase
    .from("support_tickets")
    .select("id, subject, body, category, status, created_at, updated_at, user:profiles!support_tickets_user_id_fkey(full_name, email, avatar_url)")
    .order("created_at", { ascending: false });
  if (!staff) query = query.eq("user_id", user.id);
  const { data } = await query;
  const tickets = (data ?? []) as unknown as {
    id: string;
    subject: string;
    body: string;
    category: string | null;
    status: keyof typeof TICKET_STATUS;
    created_at: string;
    updated_at: string;
    user: { full_name: string; email: string; avatar_url: string | null } | null;
  }[];

  return (
    <div className="flex flex-col gap-4">
      <PageHeader
        title={staff ? "Support Tickets" : "My Tickets"}
        crumbs={[{ label: "Help & Support", href: "/help" }, { label: "Tickets" }]}
        banner={false}
        actions={
          <LinkButton href="/help/tickets/new">
            <Plus className="size-4" /> New Ticket
          </LinkButton>
        }
      />
      <Flash ok={sp.ok} />
      <Card className="flex flex-col gap-3">
        {tickets.length === 0 ? (
          <EmptyState title="No tickets yet" description="Submit a ticket if you run into any issue." />
        ) : (
          tickets.map((t) => (
            <div key={t.id} className="flex flex-col gap-2 rounded-xl border border-line p-4 md:flex-row md:items-start">
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <p className="text-[15px] font-semibold text-ink">{t.subject}</p>
                  {t.category && <Badge variant="gray">{t.category}</Badge>}
                </div>
                <p className="mt-1 whitespace-pre-line text-[13px] text-muted">{t.body}</p>
                {staff && t.user && (
                  <p className="mt-2 flex items-center gap-2 text-xs text-muted">
                    <Avatar name={t.user.full_name} src={t.user.avatar_url} className="size-6 text-[10px]" />
                    {t.user.full_name} · {t.user.email}
                  </p>
                )}
              </div>
              <div className="flex shrink-0 flex-col items-start gap-1.5 md:items-end">
                {staff ? (
                  <TicketStatusSelect id={t.id} status={t.status} />
                ) : (
                  <Badge variant={TICKET_STATUS[t.status].variant}>{TICKET_STATUS[t.status].label}</Badge>
                )}
                <span className="text-xs text-muted">Opened {relativeTime(t.created_at)}</span>
              </div>
            </div>
          ))
        )}
      </Card>
    </div>
  );
}
