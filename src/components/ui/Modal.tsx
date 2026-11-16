"use client";

import { useRouter } from "next/navigation";
import { useEffect } from "react";
import { createPortal } from "react-dom";
import { cn } from "@/lib/utils";
import { LibIcon, type LibIconName } from "./Icon";

function useEscape(onClose: () => void) {
  useEffect(() => {
    const key = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    document.addEventListener("keydown", key);
    const overflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", key);
      document.body.style.overflow = overflow;
    };
  }, [onClose]);
}

export function Overlay({ onClose, children }: { onClose: () => void; children: React.ReactNode }) {
  useEscape(onClose);
  return createPortal(
    <div
      className="fixed inset-0 z-50 grid place-items-center overflow-y-auto bg-[rgba(10,26,51,0.35)] p-4"
      onMouseDown={(e) => e.target === e.currentTarget && onClose()}
    >
      {children}
    </div>,
    document.body,
  );
}

export function Modal({
  title,
  subtitle,
  icon = "plus",
  closeHref,
  onClose,
  footer,
  width = "w-[560px]",
  children,
}: {
  title: string;
  subtitle?: string;
  icon?: LibIconName;
  closeHref?: string;
  onClose?: () => void;
  footer?: React.ReactNode;
  width?: string;
  children: React.ReactNode;
}) {
  const router = useRouter();
  const close = onClose ?? (() => router.push(closeHref ?? "?", { scroll: false }));
  return (
    <Overlay onClose={close}>
      <div role="dialog" aria-modal="true" aria-label={title} className={cn("flex max-w-full flex-col overflow-hidden rounded-[14px] bg-white shadow-[0_12px_32px_rgba(10,26,51,0.25)]", width)}>
        <div className="flex items-center gap-3 border-b border-line px-6 py-[18px]">
          <span className="grid size-10 shrink-0 place-items-center rounded-lg bg-primary-light text-primary">
            <LibIcon name={icon} size={20} />
          </span>
          <div className="flex min-w-0 flex-1 flex-col gap-0.5">
            <p className="text-lg font-bold text-navy-dark">{title}</p>
            {subtitle && <p className="truncate text-[13px] text-muted">{subtitle}</p>}
          </div>
          <button type="button" onClick={close} aria-label="Tutup" className="shrink-0 text-ink hover:text-primary">
            <LibIcon name="x" size={24} />
          </button>
        </div>
        {children}
        {footer && <ModalFooter>{footer}</ModalFooter>}
      </div>
    </Overlay>
  );
}

export function ModalBody({ className, children }: { className?: string; children: React.ReactNode }) {
  return <div className={cn("flex max-h-[calc(100vh-220px)] flex-col gap-4 overflow-y-auto px-6 py-5", className)}>{children}</div>;
}

export function ModalFooter({ children }: { children: React.ReactNode }) {
  return <div className="flex justify-end gap-2.5 bg-canvas px-6 py-3.5">{children}</div>;
}

export function ConfirmDialog({
  title,
  message,
  confirmLabel = "Ya, Hapus",
  cancelLabel = "Batal",
  tone = "danger",
  icon,
  onConfirm,
  onCancel,
}: {
  title: string;
  message: React.ReactNode;
  confirmLabel?: string;
  cancelLabel?: string;
  tone?: "danger" | "warning";
  icon?: LibIconName;
  onConfirm: () => void;
  onCancel: () => void;
}) {
  return (
    <Overlay onClose={onCancel}>
      <div role="alertdialog" aria-modal="true" aria-label={title} className="flex w-[420px] max-w-full flex-col items-center gap-3.5 rounded-[14px] bg-white p-7 text-center shadow-[0_12px_32px_rgba(10,26,51,0.25)]">
        <span className={cn("grid size-16 place-items-center rounded-full", tone === "danger" ? "bg-danger-light text-danger" : "bg-warning-light text-warning")}>
          <LibIcon name={icon ?? (tone === "danger" ? "x" : "lock")} size={32} />
        </span>
        <p className="text-lg font-bold text-navy-dark">{title}</p>
        <div className="text-[13.5px] text-ink">{message}</div>
        <div className="flex w-full gap-2.5">
          <button type="button" onClick={onCancel} className="inline-flex h-10 flex-1 items-center justify-center rounded-md border border-primary bg-white px-[18px] text-sm font-semibold text-primary hover:bg-primary-light">
            {cancelLabel}
          </button>
          <button type="button" onClick={onConfirm} autoFocus className="inline-flex h-10 flex-1 items-center justify-center rounded-md bg-primary px-[18px] text-sm font-semibold text-white hover:bg-primary-dark">
            {confirmLabel}
          </button>
        </div>
      </div>
    </Overlay>
  );
}
