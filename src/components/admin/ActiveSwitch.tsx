"use client";

import { useRef, useState } from "react";
import { ConfirmDialog } from "@/components/ui/Modal";
import { cn } from "@/lib/utils";

export function ActiveSwitch({
  action,
  id,
  name,
  active,
  disabled,
}: {
  action: (fd: FormData) => Promise<void>;
  id: string;
  name: string;
  active: boolean;
  disabled?: boolean;
}) {
  const form = useRef<HTMLFormElement>(null);
  const [confirming, setConfirming] = useState(false);
  return (
    <form ref={form} action={action} className="flex items-center gap-2">
      <input type="hidden" name="id" value={id} />
      <input type="hidden" name="name" value={name} />
      <input type="hidden" name="value" value={String(!active)} />
      <button
        type="button"
        role="switch"
        aria-checked={active}
        aria-label={active ? `Nonaktifkan ${name}` : `Aktifkan ${name}`}
        disabled={disabled}
        onClick={() => (active ? setConfirming(true) : form.current?.requestSubmit())}
        className={cn("relative h-[22px] w-10 shrink-0 rounded-full transition-colors disabled:opacity-50", active ? "bg-success" : "bg-[#cfd6e2]")}
      >
        <span className={cn("absolute left-0.5 top-0.5 size-[18px] rounded-full bg-white shadow transition-transform", active && "translate-x-[18px]")} />
      </button>
      <span className={cn("text-xs", active ? "text-success" : "text-muted")}>{active ? "Aktif" : "Nonaktif"}</span>
      {confirming && (
        <ConfirmDialog
          tone="warning"
          title="Nonaktifkan pengguna ini?"
          message={`${name} tidak bisa login ke LMA. Progres belajar dan sertifikatnya tetap tersimpan dan bisa diaktifkan kembali kapan saja.`}
          confirmLabel="Ya, Nonaktifkan"
          onCancel={() => setConfirming(false)}
          onConfirm={() => {
            setConfirming(false);
            form.current?.requestSubmit();
          }}
        />
      )}
    </form>
  );
}
