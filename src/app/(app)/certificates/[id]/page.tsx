import type { Metadata } from "next";
import { headers } from "next/headers";
import { notFound } from "next/navigation";
import { CertificateDownload } from "@/components/course/CertificateDownload";
import { CertificatePreview } from "@/components/course/CertificatePreview";
import { LinkButton } from "@/components/ui/Button";
import { Card, CardHeader } from "@/components/ui/Card";
import { LibIcon } from "@/components/ui/Icon";
import { PageHeader, PageLayout } from "@/components/ui/PageHeader";
import { requireUser } from "@/lib/auth";
import { getCertificate, toPreview } from "@/lib/data/certificates";
import { formatDate, slugify } from "@/lib/utils";

export const metadata: Metadata = { title: "Sertifikat" };

export default async function CertificateView({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  await requireUser();
  const cert = await getCertificate(id);
  if (!cert) notFound();
  const title = cert.course?.title ?? "Sertifikat";
  const h = await headers();
  const verifyUrl = `${h.get("x-forwarded-proto") ?? "https"}://${h.get("host")}/verify/${encodeURIComponent(cert.certificate_no)}`;
  const share = `https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(verifyUrl)}`;

  return (
    <PageLayout
      header={<PageHeader title="Sertifikat" description={title} crumbs={[{ label: "Certificates", href: "/certificates" }, { label: title }]} />}
      aside={
        <>
          <Card className="flex flex-col gap-2.5">
            <CardHeader title="Detail Sertifikat" size="md" />
            <Row label="Nomor" value={cert.certificate_no} />
            <Row label="Diterbitkan" value={formatDate(cert.issued_at)} />
            <Row label="Berlaku" value="Seumur hidup" />
            <Row label="Nilai akhir" value={cert.final_score != null ? `${Math.round(Number(cert.final_score))} / 100` : "-"} />
            <Row label="Kategori" value={cert.course?.category?.name ?? "-"} />
          </Card>
          <Card className="flex flex-1 flex-col gap-2 border-success/20 bg-success-light">
            <p className="flex items-center gap-2 text-[13.5px] font-bold text-success">
              <span className="grid size-7 place-items-center rounded-lg bg-white">
                <LibIcon name="shield" size={14} />
              </span>
              Sertifikat terverifikasi
            </p>
            <p className="text-xs text-ink">Siapa pun bisa memeriksa keaslian sertifikat ini lewat halaman verifikasi dengan nomor di atas.</p>
          </Card>
        </>
      }
    >
      <Card className="flex flex-col items-center gap-4">
        <div className="w-full max-w-[880px]">
          <CertificatePreview data={toPreview(cert)} />
        </div>
        <div className="flex flex-wrap justify-center gap-2.5">
          <CertificateDownload href={`/certificates/${cert.id}/download`} fileName={`Sertifikat_${slugify(title)}.pdf`} />
          <a href={share} target="_blank" rel="noreferrer" className="inline-flex h-10 items-center justify-center rounded-md border border-primary bg-white px-[18px] text-sm font-semibold text-primary hover:bg-primary-light">
            Bagikan ke LinkedIn
          </a>
          <LinkButton href={`/certificates/verify?no=${encodeURIComponent(cert.certificate_no)}`} variant="outline" className="h-10">
            Verifikasi
          </LinkButton>
        </div>
      </Card>
    </PageLayout>
  );
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex justify-between gap-3 text-xs">
      <span className="text-muted">{label}</span>
      <span className="text-right font-semibold text-ink">{value}</span>
    </div>
  );
}
