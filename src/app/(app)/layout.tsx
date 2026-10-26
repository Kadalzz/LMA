import { Wrench } from "lucide-react";
import { AppShell } from "@/components/layout/AppShell";
import type { NotificationItem } from "@/components/layout/NotificationBell";
import { SetupNotice } from "@/components/layout/SetupNotice";
import { LogoFull } from "@/components/ui/Logo";
import { requireUser } from "@/lib/auth";
import { getSettings } from "@/lib/settings";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { createClient } from "@/lib/supabase/server";

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  if (!isSupabaseConfigured) {
    return (
      <div className="mx-auto max-w-xl p-10">
        <SetupNotice />
      </div>
    );
  }

  const { user, profile } = await requireUser();
  const supabase = await createClient();
  const [{ data: notifications }, { count }, settings] = await Promise.all([
    supabase
      .from("notifications")
      .select("id, title, body, link, is_read, created_at")
      .eq("user_id", user.id)
      .order("created_at", { ascending: false })
      .limit(8),
    supabase.from("notifications").select("id", { count: "exact", head: true }).eq("user_id", user.id).eq("is_read", false),
    getSettings(),
  ]);

  const maintenance = settings.preferences.maintenance_mode;
  if (maintenance && profile.role !== "admin") {
    return (
      <main className="grid min-h-screen place-items-center p-6">
        <div className="flex max-w-md flex-col items-center gap-4 text-center">
          <LogoFull />
          <span className="grid size-16 place-items-center rounded-full bg-accent-light text-accent">
            <Wrench className="size-8" />
          </span>
          <h1 className="text-2xl font-bold text-navy-dark">Under Maintenance</h1>
          <p className="text-sm text-muted">The LMS is temporarily unavailable while we improve the system. Please check back shortly.</p>
          <a href="/auth/signout" className="text-sm font-medium text-primary hover:underline">
            Sign out
          </a>
        </div>
      </main>
    );
  }

  const brand = {
    "--color-primary": settings.branding.primary_color,
    "--color-accent": settings.branding.secondary_color,
  } as React.CSSProperties;

  return (
    <div style={brand}>
      <AppShell
        profile={profile}
        notifications={(notifications ?? []) as NotificationItem[]}
        unreadCount={count ?? 0}
        banner={
          maintenance ? (
            <p className="mb-4 flex items-center gap-2 rounded-lg bg-warning-light px-4 py-2.5 text-[13px] font-medium text-warning">
              <Wrench className="size-4" /> Maintenance mode is ON — only administrators can access the LMS.
            </p>
          ) : undefined
        }
      >
        {children}
      </AppShell>
    </div>
  );
}
