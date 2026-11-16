"use client";

import Link from "next/link";
import { useRef, useState } from "react";
import { signOut } from "@/app/(auth)/actions";
import { Avatar } from "@/components/ui/Avatar";
import { Icon, LibIcon, type LibIconName } from "@/components/ui/Icon";
import { ConfirmDialog } from "@/components/ui/Modal";
import { ROLE_LABEL, type Profile } from "@/lib/types";

const ITEMS: { href: string; icon: LibIconName; label: string }[] = [
  { href: "/profile", icon: "user", label: "Profil Saya" },
  { href: "/profile?edit=profile", icon: "settings", label: "Pengaturan Akun" },
  { href: "/profile?edit=password", icon: "shield", label: "Keamanan & Password" },
  { href: "/help", icon: "help", label: "Bantuan" },
];

export function ProfileMenu({ profile }: { profile: Profile }) {
  const menu = useRef<HTMLDetailsElement>(null);
  const form = useRef<HTMLFormElement>(null);
  const [confirming, setConfirming] = useState(false);
  const close = () => menu.current?.removeAttribute("open");

  return (
    <details ref={menu} className="group relative shrink-0">
      <summary className="flex cursor-pointer list-none items-center gap-3 [&::-webkit-details-marker]:hidden">
        <Avatar name={profile.full_name} src={profile.avatar_url} />
        <span className="hidden flex-col gap-0.5 text-left sm:flex">
          <span className="text-base font-bold text-ink">{profile.full_name}</span>
          <span className="text-sm text-muted">{ROLE_LABEL[profile.role]}</span>
        </span>
        <Icon src="/figma/icons/chevron-down.svg" size={20} className="transition-transform group-open:rotate-180" />
      </summary>
      <div className="absolute right-0 z-30 mt-3 w-[280px] overflow-hidden rounded-xl border border-line bg-white shadow-[0_12px_32px_rgba(10,26,51,0.15)]">
        <div className="flex items-center gap-3 border-b border-line px-4 py-3.5">
          <Avatar name={profile.full_name} src={profile.avatar_url} className="size-10 text-sm" />
          <div className="min-w-0">
            <p className="truncate text-[13.5px] font-bold text-navy-dark">{profile.full_name}</p>
            <p className="truncate text-xs text-muted">{profile.email}</p>
          </div>
        </div>
        <nav className="flex flex-col py-1.5">
          {ITEMS.map((i) => (
            <Link key={i.href} href={i.href} onClick={close} className="flex items-center gap-3 px-4 py-2.5 text-[13px] text-ink hover:bg-canvas">
              <LibIcon name={i.icon} size={16} />
              {i.label}
            </Link>
          ))}
        </nav>
        <form ref={form} action={signOut} className="border-t border-line py-1.5">
          <button
            type="button"
            onClick={() => {
              close();
              setConfirming(true);
            }}
            className="flex w-full items-center gap-3 px-4 py-2.5 text-[13px] text-danger hover:bg-danger-light"
          >
            <LibIcon name="arrow-right" size={16} />
            Keluar
          </button>
        </form>
      </div>
      {confirming && (
        <ConfirmDialog
          icon="arrow-right"
          title="Keluar dari LMA?"
          message="Kamu perlu login lagi untuk melanjutkan belajar. Progres belajarmu sudah tersimpan otomatis."
          confirmLabel="Ya, Keluar"
          onCancel={() => setConfirming(false)}
          onConfirm={() => form.current?.requestSubmit()}
        />
      )}
    </details>
  );
}
