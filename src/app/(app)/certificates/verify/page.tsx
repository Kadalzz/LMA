import type { Metadata } from "next";
import { Card, CardHeader } from "@/components/ui/Card";
import { LibIcon } from "@/components/ui/Icon";
import { PageHeader, PageLayout } from "@/components/ui/PageHeader";
import { requireUser } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Verifikasi Sertifikat" };

interface Row {
  certificate_no: string;
  full_name: string;
  course_title: string;
  issued_at: string;
  final_score: number | null;
}

export default async function VerifyCertificatePage({ searchParams }: { searchParams: Promise<{ no?: string }> }) {
  const no = (await searchParams).no?.trim();
  await requireUser();
  let row: Row | null = null;
  if (no) {
    const supabase = await createClient();
    const { data } = await supabase.rpc("verify_certificate", { p_no: no });
    row = ((data ?? []) as Row[])[0] ?? null;
  }

  return (
    <PageLayout
      header={
        <PageHeader
          title="Verifikasi Sertifikat"
          description="Periksa keaslian sertifikat LMA dengan nomor sertifikat."
          crumbs={[{ label: "Certificates", href: "/certificates" }, { label: "Verifikasi" }]}
        />
      }
      aside={
        <Card className="flex flex-1 flex-col gap-2">
          <CardHeader title="Tentang Verifikasi" size="md" />
          <p className="text-xs text-ink">Nomor sertifikat tercantum di bagian bawah setiap sertifikat LMA. Hasil verifikasi menampilkan data asli dari sistem.</p>
        </Card>
      }
    >
      <Card className="flex min-h-[60vh] flex-col gap-4">
        <p className="text-[15px] font-bold text-navy-dark">Masukkan nomor sertifikat</p>
        <form className="flex gap-2.5">
          <label className="flex h-10 flex-1 items-center gap-2 rounded-lg border border-line bg-white px-3">
            <LibIcon name="search" size={16} className="text-muted" />
            <input name="no" defaultValue={no} placeholder="LMA-CERT-..." className="w-full bg-transparent text-[13px] text-ink outline-none placeholder:text-muted" />
          </label>
          <button className="h-10 rounded-md bg-primary px-[18px] text-sm font-semibold text-white hover:bg-primary-dark">Verifikasi</button>
        </form>
        {no &&
          (row ? (
            <div className="flex items-start gap-4 rounded-xl border border-success/40 bg-success-light p-4">
              <span className="grid size-12 shrink-0 place-items-center rounded-full bg-success text-white">
                <LibIcon name="check" size={24} />
              </span>
              <div className="flex flex-col gap-1.5">
                <p className="text-lg font-bold text-success">Sertifikat ASLI dan valid</p>
                <dl className="grid grid-cols-[110px_1fr] gap-x-4 gap-y-1 text-xs">
                  <dt className="text-muted">Nama</dt>
                  <dd className="font-semibold text-navy-dark">{row.full_name}</dd>
                  <dt className="text-muted">Course</dt>
                  <dd className="font-semibold text-navy-dark">{row.course_title}</dd>
                  <dt className="text-muted">Diterbitkan</dt>
                  <dd className="font-semibold text-navy-dark">
                    {new Date(row.issued_at).toLocaleDateString("id-ID", { day: "numeric", month: "long", year: "numeric", timeZone: "Asia/Jakarta" })}
                  </dd>
                  <dt className="text-muted">Nilai akhir</dt>
                  <dd className="font-semibold text-navy-dark">{row.final_score != null ? `${Math.round(Number(row.final_score))} / 100` : "-"}</dd>
                  <dt className="text-muted">Penerbit</dt>
                  <dd className="font-semibold text-navy-dark">PT Lancarjaya Mandiri Abadi</dd>
                </dl>
              </div>
            </div>
          ) : (
            <div className="flex items-start gap-4 rounded-xl border border-danger/40 bg-danger-light p-4">
              <span className="grid size-12 shrink-0 place-items-center rounded-full bg-danger text-white">
                <LibIcon name="x" size={24} />
              </span>
              <div>
                <p className="text-lg font-bold text-danger">Sertifikat tidak ditemukan</p>
                <p className="text-xs text-ink">Nomor &ldquo;{no}&rdquo; tidak terdaftar. Periksa kembali penulisan nomor sertifikat.</p>
              </div>
            </div>
          ))}
      </Card>
    </PageLayout>
  );
}
