import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Download, ShieldCheck } from "lucide-react";
import { CertificatePreview } from "@/components/course/CertificatePreview";
import { LinkButton, buttonClass } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { PageHeader } from "@/components/ui/PageHeader";
import { requireUser } from "@/lib/auth";
import { getCertificate, toPreview } from "@/lib/data/certificates";

export const metadata: Metadata = { title: "Certificate" };

export default async function CertificateView({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  await requireUser();
  const cert = await getCertificate(id);
  if (!cert) notFound();

  return (
    <div className="flex flex-col gap-4">
      <PageHeader
        title={cert.course?.title ?? "Certificate"}
        crumbs={[{ label: "Certificates", href: "/certificates" }, { label: cert.certificate_no }]}
        banner={false}
        actions={
          <>
            <LinkButton href={`/verify/${cert.certificate_no}`} variant="outline" target="_blank">
              <ShieldCheck className="size-4" /> Verify
            </LinkButton>
            <a href={`/certificates/${cert.id}/download`} className={buttonClass({})}>
              <Download className="size-4" /> Download PDF
            </a>
          </>
        }
      />
      <Card className="mx-auto w-full max-w-4xl">
        <CertificatePreview data={toPreview(cert)} />
      </Card>
    </div>
  );
}
