import type { Metadata } from "next";
import { CircleX, ShieldCheck } from "lucide-react";
import { CertificatePreview } from "@/components/course/CertificatePreview";
import { LogoFull } from "@/components/ui/Logo";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Verifikasi Sertifikat" };

export default async function VerifyPage({ params }: { params: Promise<{ no: string }> }) {
  const { no } = await params;
  let row: { certificate_no: string; full_name: string; course_title: string; issued_at: string; final_score: number | null } | null = null;
  if (isSupabaseConfigured) {
    const supabase = await createClient();
    const { data } = await supabase.rpc("verify_certificate", { p_no: decodeURIComponent(no) });
    row = ((data ?? []) as (typeof row)[])[0] ?? null;
  }

  return (
    <main className="mx-auto flex min-h-screen max-w-4xl flex-col items-center gap-6 px-4 py-10">
      <LogoFull />
      {row ? (
        <>
          <div className="flex items-center gap-2 rounded-lg bg-success-light px-4 py-3 text-sm font-semibold text-success">
            <ShieldCheck className="size-5" /> Sertifikat ASLI dan valid, diterbitkan oleh LMA Learning Management System.
          </div>
          <div className="w-full rounded-xl border border-line bg-white p-4">
            <CertificatePreview data={row} />
          </div>
        </>
      ) : (
        <div className="flex items-center gap-2 rounded-lg bg-danger-light px-4 py-3 text-sm font-semibold text-danger">
          <CircleX className="size-5" /> Sertifikat dengan nomor &quot;{decodeURIComponent(no)}&quot; tidak ditemukan.
        </div>
      )}
    </main>
  );
}
