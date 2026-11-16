"use client";

import { usePathname, useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";
import { cn } from "@/lib/utils";
import { LibIcon, type LibIconName } from "./Icon";

type ToastType = "success" | "error" | "info";

const TONE: Record<ToastType, { border: string; box: string; icon: LibIconName }> = {
  success: { border: "border-success", box: "bg-success", icon: "check" },
  error: { border: "border-danger", box: "bg-danger", icon: "x" },
  info: { border: "border-primary", box: "bg-primary", icon: "help" },
};

export function Toast({
  type = "success",
  title,
  message,
  onClose,
  className,
}: {
  type?: ToastType;
  title: string;
  message?: string;
  onClose?: () => void;
  className?: string;
}) {
  const tone = TONE[type];
  return (
    <div
      role={type === "error" ? "alert" : "status"}
      className={cn(
        "flex w-90 max-w-[calc(100vw-32px)] items-center gap-3 rounded-[10px] border border-l-4 bg-white px-3.5 py-3 shadow-[0_6px_16px_rgba(13,26,51,0.15)]",
        tone.border,
        className,
      )}
    >
      <span className={cn("grid size-7 shrink-0 place-items-center rounded-lg text-white", tone.box)}>
        <LibIcon name={tone.icon} size={14} />
      </span>
      <div className="flex min-w-0 flex-1 flex-col gap-0.5">
        <p className="text-[13.5px] font-semibold text-navy-dark">{title}</p>
        {message && <p className="text-[12.5px] text-muted">{message}</p>}
      </div>
      {onClose && (
        <button type="button" onClick={onClose} aria-label="Tutup" className="shrink-0 text-muted hover:text-ink">
          <LibIcon name="x" size={16} />
        </button>
      )}
    </div>
  );
}

interface Item {
  id: number;
  type: ToastType;
  title: string;
  message?: string;
}

export function Toaster() {
  const params = useSearchParams();
  const pathname = usePathname();
  const [items, setItems] = useState<Item[]>([]);

  useEffect(() => {
    const ok = params.get("ok");
    const error = params.get("error");
    if (!ok && !error) return;
    const item: Item = {
      id: Date.now(),
      type: error ? "error" : "success",
      title: (error ?? ok)!,
      message: params.get("detail") ?? undefined,
    };
    setItems((prev) => [...prev.slice(-2), item]);
    const next = new URLSearchParams(params.toString());
    ["ok", "error", "detail"].forEach((k) => next.delete(k));
    const qs = next.toString();
    window.history.replaceState(null, "", qs ? `${pathname}?${qs}` : pathname);
  }, [params, pathname]);

  if (!items.length) return null;
  return (
    <div className="pointer-events-none fixed right-4 top-24 z-60 flex flex-col gap-2.5">
      {items.map((i) => (
        <TimedToast key={i.id} item={i} onClose={() => setItems((prev) => prev.filter((x) => x.id !== i.id))} />
      ))}
    </div>
  );
}

function TimedToast({ item, onClose }: { item: Item; onClose: () => void }) {
  useEffect(() => {
    const timer = setTimeout(onClose, 6000);
    return () => clearTimeout(timer);
  }, [onClose]);
  return <Toast type={item.type} title={item.title} message={item.message} className="pointer-events-auto" onClose={onClose} />;
}
