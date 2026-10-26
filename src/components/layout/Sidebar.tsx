"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { X } from "lucide-react";
import { MaskIcon } from "@/components/ui/Icon";
import { ADMIN_NAV, LEARNER_NAV, canAccess, type NavItem } from "@/lib/navigation";
import type { Role } from "@/lib/types";
import { cn } from "@/lib/utils";

function NavLink({ item, onNavigate }: { item: NavItem; onNavigate: () => void }) {
  const pathname = usePathname();
  const active = pathname === item.href || pathname.startsWith(`${item.href}/`);
  return (
    <Link
      href={item.href}
      onClick={onNavigate}
      aria-current={active ? "page" : undefined}
      className={cn(
        "flex h-[46px] w-full shrink-0 items-center gap-2.5 pl-5 pr-2 text-[15px] font-medium",
        active ? "border-l-4 border-accent bg-white/10 text-accent" : "text-white hover:bg-white/5",
      )}
    >
      <MaskIcon src={item.icon} size={22} />
      <span className="whitespace-nowrap">{item.label}</span>
    </Link>
  );
}

export function Sidebar({ role, open, onClose }: { role: Role; open: boolean; onClose: () => void }) {
  const adminItems = ADMIN_NAV.filter((item) => canAccess(item, role));

  return (
    <>
      {open && <div className="fixed inset-0 z-30 bg-black/40 lg:hidden" onClick={onClose} />}
      <aside
        className={cn(
          "fixed inset-y-0 left-0 z-40 flex w-[216px] shrink-0 flex-col gap-0.5 overflow-y-auto rounded-tr-xl bg-linear-to-b from-[#12449c] to-navy-dark py-6 transition-transform",
          "lg:sticky lg:top-20 lg:h-[calc(100vh-80px)] lg:translate-x-0",
          open ? "translate-x-0" : "-translate-x-full",
        )}
      >
        <button
          onClick={onClose}
          className="absolute right-2 top-2 rounded p-1 text-white/70 hover:text-white lg:hidden"
          aria-label="Tutup menu"
        >
          <X className="size-5" />
        </button>

        {LEARNER_NAV.map((item) => (
          <NavLink key={item.href} item={item} onNavigate={onClose} />
        ))}

        {adminItems.length > 0 && (
          <>
            <div className="shrink-0 px-5 py-3">
              <div className="h-px bg-white/25" />
            </div>
            <p className="shrink-0 px-6 pb-2 pt-3.5 text-xs font-semibold text-white opacity-85">ADMIN</p>
            {adminItems.map((item) => (
              <NavLink key={item.href} item={item} onNavigate={onClose} />
            ))}
          </>
        )}
      </aside>
    </>
  );
}
