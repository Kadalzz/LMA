import Link from "next/link";
import { Menu } from "lucide-react";
import { Icon } from "@/components/ui/Icon";
import { LogoFull, LogoMark } from "@/components/ui/Logo";
import type { Profile } from "@/lib/types";
import { NotificationBell, type NotificationItem } from "./NotificationBell";
import { ProfileMenu } from "./ProfileMenu";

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

      <ProfileMenu profile={profile} />
    </header>
  );
}
