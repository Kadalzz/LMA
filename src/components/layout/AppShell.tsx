"use client";

import { Suspense, useState } from "react";
import { Toaster } from "@/components/ui/Toast";
import type { Profile } from "@/lib/types";
import type { NotificationItem } from "./NotificationBell";
import { Sidebar } from "./Sidebar";
import { Topbar } from "./Topbar";

export function AppShell({
  profile,
  notifications,
  unreadCount,
  banner,
  children,
}: {
  profile: Profile;
  notifications: NotificationItem[];
  unreadCount: number;
  banner?: React.ReactNode;
  children: React.ReactNode;
}) {
  const [menuOpen, setMenuOpen] = useState(false);

  return (
    <div className="min-h-screen">
      <Topbar profile={profile} notifications={notifications} unreadCount={unreadCount} onMenuClick={() => setMenuOpen(true)} />
      <div className="flex">
        <Sidebar role={profile.role} open={menuOpen} onClose={() => setMenuOpen(false)} />
        <main className="min-w-0 flex-1 p-4">
          {banner}
          {children}
        </main>
        <Suspense>
          <Toaster />
        </Suspense>
      </div>
    </div>
  );
}
