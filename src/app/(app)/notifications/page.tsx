import type { Metadata } from "next";
import { Bell } from "lucide-react";
import { Card } from "@/components/ui/Card";
import { EmptyState } from "@/components/ui/EmptyState";
import { SubmitButton } from "@/components/ui/Form";
import { PageHeader } from "@/components/ui/PageHeader";
import { requireUser } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { cn, relativeTime } from "@/lib/utils";
import { clearRead, markAllRead, openNotification } from "./actions";

export const metadata: Metadata = { title: "Notifications" };

export default async function NotificationsPage() {
  const { user } = await requireUser();
  const supabase = await createClient();
  const { data } = await supabase
    .from("notifications")
    .select("id, title, body, link, is_read, created_at")
    .eq("user_id", user.id)
    .order("created_at", { ascending: false })
    .limit(100);
  const list = data ?? [];

  return (
    <div className="mx-auto flex w-full max-w-4xl flex-col gap-4">
      <PageHeader
        title="Notifications"
        banner={false}
        actions={
          <>
            <form action={markAllRead}>
              <SubmitButton variant="outline">Mark all as read</SubmitButton>
            </form>
            <form action={clearRead}>
              <SubmitButton variant="soft">Clear read</SubmitButton>
            </form>
          </>
        }
      />
      <Card className="flex flex-col gap-1 p-2">
        {list.length === 0 ? (
          <EmptyState icon={Bell} title="You're all caught up" description="New notifications will appear here." />
        ) : (
          list.map((n) => (
            <form key={n.id} action={openNotification}>
              <input type="hidden" name="id" value={n.id} />
              <input type="hidden" name="link" value={n.link ?? ""} />
              <button className={cn("flex w-full items-start gap-3 rounded-lg px-3 py-3 text-left hover:bg-canvas", !n.is_read && "bg-primary-light/50")}>
                <span className={cn("mt-1.5 size-2.5 shrink-0 rounded-full", n.is_read ? "bg-line" : "bg-primary")} />
                <span className="min-w-0 flex-1">
                  <span className="block text-[14px] font-semibold text-ink">{n.title}</span>
                  {n.body && <span className="block text-[13px] text-muted">{n.body}</span>}
                </span>
                <span className="shrink-0 text-xs text-muted">{relativeTime(n.created_at)}</span>
              </button>
            </form>
          ))
        )}
      </Card>
    </div>
  );
}
