"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { cn } from "@/lib/utils";
import { Button, buttonClass } from "./Button";
import { LibIcon } from "./Icon";

export function ErrorState({
  type,
  onRetry,
  backHref = "/dashboard",
  code,
  className,
}: {
  type: "connection" | "server";
  onRetry: () => void;
  backHref?: string | null;
  code?: string;
  className?: string;
}) {
  const server = type === "server";
  return (
    <div className={cn("flex w-full max-w-[440px] flex-col items-center gap-3 px-6 py-8 text-center", className)}>
      <span className={cn("grid size-28 place-items-center rounded-full", server ? "bg-warning-light" : "bg-danger-light")}>
        <span className={cn("grid size-16 place-items-center rounded-full bg-white", server ? "text-warning" : "text-danger")}>
          <LibIcon name={server ? "database" : "radio"} size={32} />
        </span>
      </span>
      <p className="text-lg font-bold text-navy-dark">{server ? "Terjadi kesalahan pada server" : "Tidak ada koneksi internet"}</p>
      <p className="text-[13.5px] text-muted">
        {server
          ? "Server sedang bermasalah atau dalam pemeliharaan. Data kamu aman — coba lagi beberapa saat lagi."
          : "Periksa koneksi Wi-Fi atau data seluler kamu, lalu coba muat ulang halaman ini."}
      </p>
      <span className="rounded-md bg-canvas px-2.5 py-1 text-xs font-medium text-muted">
        {code ?? (server ? "Error 500 · Internal Server Error" : "ERR_NETWORK_DISCONNECTED")}
      </span>
      <div className="flex flex-wrap justify-center gap-2.5 pt-2">
        {server ? (
          <Link href="/help/tickets/new" className={buttonClass({ variant: "outline", className: "h-10" })}>
            Hubungi Support
          </Link>
        ) : (
          backHref && (
            <Link href={backHref} className={buttonClass({ variant: "outline", className: "h-10" })}>
              Kembali ke Dashboard
            </Link>
          )
        )}
        <Button onClick={onRetry} className="h-10">
          <LibIcon name="reset" size={14} /> Coba Lagi
        </Button>
      </div>
    </div>
  );
}

export function RouteError({
  error,
  reset,
  header,
  backHref,
}: {
  error: Error & { digest?: string };
  reset: () => void;
  header?: React.ReactNode;
  backHref?: string | null;
}) {
  const [offline, setOffline] = useState(false);

  useEffect(() => {
    setOffline(!navigator.onLine);
    const on = () => setOffline(false);
    const off = () => setOffline(true);
    window.addEventListener("online", on);
    window.addEventListener("offline", off);
    return () => {
      window.removeEventListener("online", on);
      window.removeEventListener("offline", off);
    };
  }, [error]);

  const connection = offline || /fetch|network/i.test(error.message);
  return (
    <div className="flex min-h-[calc(100vh-112px)] flex-col gap-4">
      {header}
      <div className="grid flex-1 place-items-center rounded-xl border border-line bg-white">
        <ErrorState
          type={connection ? "connection" : "server"}
          onRetry={reset}
          backHref={backHref}
          code={!connection && error.digest ? `Error 500 · ${error.digest}` : undefined}
        />
      </div>
    </div>
  );
}
