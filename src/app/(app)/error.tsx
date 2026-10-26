"use client";

import { useEffect, useState } from "react";
import { RefreshCw, ServerCrash, WifiOff } from "lucide-react";
import { Button, LinkButton } from "@/components/ui/Button";

export default function AppError({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  const [offline, setOffline] = useState(false);

  useEffect(() => {
    setOffline(typeof navigator !== "undefined" && !navigator.onLine);
  }, [error]);

  const Icon = offline ? WifiOff : ServerCrash;
  return (
    <div className="grid min-h-[60vh] place-items-center">
      <div className="flex max-w-md flex-col items-center gap-4 rounded-2xl border border-line bg-white p-8 text-center">
        <span className="grid size-16 place-items-center rounded-full bg-danger-light text-danger">
          <Icon className="size-8" />
        </span>
        <h1 className="text-xl font-bold text-navy-dark">{offline ? "Koneksi terputus" : "Gagal memuat halaman"}</h1>
        <p className="text-sm text-muted">
          {offline
            ? "Periksa koneksi internet kamu, lalu coba lagi."
            : "Terjadi kesalahan pada server. Silakan coba lagi beberapa saat lagi. Jika masalah berlanjut, hubungi tim support."}
        </p>
        {error.digest && <p className="text-xs text-muted">Kode error: {error.digest}</p>}
        <div className="flex gap-2">
          <Button onClick={reset}>
            <RefreshCw className="size-4" /> Coba Lagi
          </Button>
          <LinkButton href="/help/tickets/new" variant="outline">
            Hubungi Support
          </LinkButton>
        </div>
      </div>
    </div>
  );
}
