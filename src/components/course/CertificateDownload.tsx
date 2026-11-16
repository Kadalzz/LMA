"use client";

import { useState } from "react";
import { Button } from "@/components/ui/Button";
import { LibIcon } from "@/components/ui/Icon";
import { Toast } from "@/components/ui/Toast";

export function CertificateDownload({ href, fileName }: { href: string; fileName: string }) {
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState<{ ok: boolean; message: string } | null>(null);

  const download = async () => {
    setBusy(true);
    try {
      const res = await fetch(href);
      if (!res.ok) throw new Error();
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = fileName;
      a.click();
      URL.revokeObjectURL(url);
      setResult({ ok: true, message: `${fileName} (${(blob.size / 1024 / 1024).toFixed(1)} MB) tersimpan di folder Downloads.` });
    } catch {
      setResult({ ok: false, message: "File belum terunduh. Periksa koneksi lalu coba lagi." });
    } finally {
      setBusy(false);
      setTimeout(() => setResult(null), 6000);
    }
  };

  return (
    <>
      <Button onClick={download} disabled={busy} className="h-10">
        <LibIcon name="download" size={16} /> {busy ? "Mengunduh..." : "Download PDF"}
      </Button>
      {result && (
        <div className="fixed right-4 top-24 z-60">
          <Toast
            type={result.ok ? "success" : "error"}
            title={result.ok ? "Sertifikat berhasil diunduh" : "Gagal mengunduh sertifikat"}
            message={result.message}
            onClose={() => setResult(null)}
          />
        </div>
      )}
    </>
  );
}
