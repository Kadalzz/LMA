import Link from "next/link";
import { Bell, LogOut, Menu, Settings, User } from "lucide-react";
import { signOut } from "@/app/(auth)/actions";
import { Avatar } from "@/components/ui/Avatar";
import { Icon } from "@/components/ui/Icon";
import { LogoFull, LogoMark } from "@/components/ui/Logo";
import { ROLE_LABEL, type Profile } from "@/lib/types";
import { NotificationBell, type NotificationItem } from "./NotificationBell";

export function Topbar({
  profile,
  notifications,
  unreadCount,
  onMenuClick,
}: {
  profile: Profile;
  notifications: NotificationItem[];
  unreadCount: number;
  onMenuClick: () => void;
}) {
  return (
    <header className="sticky top-0 z-20 flex h-20 items-center gap-4 border-b border-line bg-white pl-4 pr-4 lg:gap-6 lg:pl-6 lg:pr-8">
      <button onClick={onMenuClick} className="rounded-lg p-2 text-navy hover:bg-canvas lg:hidden" aria-label="Open menu">
        <Menu className="size-6" />
      </button>

      <Link href="/dashboard" className="shrink-0" aria-label="Dashboard">
        <LogoFull faded className="hidden sm:flex" />
        <LogoMark faded size={48} className="sm:hidden" />
      </Link>

      <div className="flex-1" />

      <form action="/search" className="hidden h-[46px] w-full max-w-[580px] items-center gap-3 rounded-full border border-line bg-canvas px-5 md:flex">
        <Icon src="/figma/icons/search.svg" size={20} />
        <input
          name="q"
          placeholder="Search courses, materials, or anything..."
          className="w-full bg-transparent text-[15px] text-ink outline-none placeholder:text-muted"
        />
      </form>

      <div className="flex-1" />

      <NotificationBell items={notifications} unread={unreadCount} />

      <Link href="/courses" className="hidden shrink-0 sm:block" aria-label="Browse courses">
        <Icon src="/figma/icons/grid.svg" size={24} />
      </Link>

      <span className="hidden h-10 w-px shrink-0 bg-line sm:block" />

      <details className="group relative shrink-0">
        <summary className="flex cursor-pointer list-none items-center gap-3 [&::-webkit-details-marker]:hidden">
          <Avatar name={profile.full_name} src={profile.avatar_url} />
          <span className="hidden flex-col gap-0.5 text-left sm:flex">
            <span className="text-base font-bold text-ink">{profile.full_name}</span>
            <span className="text-sm text-muted">{ROLE_LABEL[profile.role]}</span>
          </span>
          <Icon src="/figma/icons/chevron-down.svg" size={20} className="transition-transform group-open:rotate-180" />
        </summary>
        <div className="absolute right-0 z-30 mt-3 w-56 overflow-hidden rounded-xl border border-line bg-white py-1 shadow-lg">
          <p className="truncate border-b border-line px-4 py-2 text-xs text-muted">{profile.email}</p>
          <Link href="/profile" className="flex items-center gap-2 px-4 py-2 text-sm hover:bg-canvas">
            <User className="size-4" /> My Profile
          </Link>
          <Link href="/notifications" className="flex items-center gap-2 px-4 py-2 text-sm hover:bg-canvas">
            <Bell className="size-4" /> Notifications
          </Link>
          {profile.role === "admin" && (
            <Link href="/admin/settings" className="flex items-center gap-2 px-4 py-2 text-sm hover:bg-canvas">
              <Settings className="size-4" /> Settings
            </Link>
          )}
          <form action={signOut}>
            <button className="flex w-full items-center gap-2 px-4 py-2 text-sm text-danger hover:bg-danger-light">
              <LogOut className="size-4" /> Logout
            </button>
          </form>
        </div>
      </details>
    </header>
  );
}
