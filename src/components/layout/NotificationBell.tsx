"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { markAllRead, openNotification } from "@/app/(app)/notifications/actions";
import { Icon } from "@/components/ui/Icon";
import { cn, relativeTime } from "@/lib/utils";

export interface NotificationItem {
  id: string;
  title: string;
  body: string | null;
  link: string | null;
  is_read: boolean;
  created_at: string;
}

export function NotificationBell({ items, unread }: { items: NotificationItem[]; unread: number }) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const close = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("mousedown", close);
    return () => document.removeEventListener("mousedown", close);
  }, []);

  return (
    <div ref={ref} className="relative shrink-0">
      <button onClick={() => setOpen((o) => !o)} className="relative block size-8" aria-label={`Notifications (${unread} unread)`}>
        <Icon src="/figma/icons/bell.svg" size={26} className="absolute left-0.5 top-1" />
        {unread > 0 && (
          <span className="absolute left-[17px] top-0 grid size-4 place-items-center">
            <Icon src="/figma/icons/badge-dot.svg" size={16} className="absolute inset-0" />
            <span className="relative text-[10px] font-bold leading-none text-white">{unread > 9 ? "9+" : unread}</span>
          </span>
        )}
      </button>
      {open && (
        <div className="absolute right-0 z-30 mt-3 w-[340px] overflow-hidden rounded-xl border border-line bg-white shadow-lg">
          <div className="flex items-center justify-between border-b border-line px-4 py-3">
            <p className="text-[15px] font-bold text-ink">Notifications</p>
            {unread > 0 && (
              <form action={markAllRead}>
                <button className="text-xs font-medium text-primary hover:underline">Mark all as read</button>
              </form>
            )}
          </div>
          <div className="max-h-96 overflow-y-auto">
            {items.length === 0 && <p className="px-4 py-6 text-center text-[13px] text-muted">No notifications yet.</p>}
            {items.map((n) => (
              <form key={n.id} action={openNotification}>
                <input type="hidden" name="id" value={n.id} />
                <input type="hidden" name="link" value={n.link ?? ""} />
                <button className={cn("flex w-full gap-3 border-b border-line px-4 py-3 text-left last:border-0 hover:bg-canvas", !n.is_read && "bg-primary-light/40")}>
                  <span className={cn("mt-1.5 size-2 shrink-0 rounded-full", n.is_read ? "bg-transparent" : "bg-primary")} />
                  <span className="min-w-0 flex-1">
                    <span className="block text-[13px] font-semibold text-ink">{n.title}</span>
                    {n.body && <span className="line-clamp-2 block text-xs text-muted">{n.body}</span>}
                    <span className="mt-0.5 block text-[11px] text-muted">{relativeTime(n.created_at)}</span>
                  </span>
                </button>
              </form>
            ))}
          </div>
          <Link href="/notifications" onClick={() => setOpen(false)} className="block border-t border-line px-4 py-2.5 text-center text-[13px] font-medium text-primary hover:bg-canvas">
            View all notifications
          </Link>
        </div>
      )}
    </div>
  );
}
