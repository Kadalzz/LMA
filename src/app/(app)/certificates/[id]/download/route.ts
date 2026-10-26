import { readFile } from "node:fs/promises";
import path from "node:path";
import { NextResponse } from "next/server";
import { PDFDocument, StandardFonts, rgb } from "pdf-lib";
import { getCertificate } from "@/lib/data/certificates";
import { getCurrentUser } from "@/lib/auth";
import { formatDate } from "@/lib/utils";

const NAVY = rgb(14 / 255, 59 / 255, 140 / 255);
const GOLD = rgb(201 / 255, 162 / 255, 39 / 255);
const INK = rgb(15 / 255, 30 / 255, 61 / 255);
const MUTED = rgb(91 / 255, 100 / 255, 120 / 255);

export async function GET(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const session = await getCurrentUser();
  if (!session) return new NextResponse("Unauthorized", { status: 401 });
  const cert = await getCertificate((await params).id);
  if (!cert) return new NextResponse("Not found", { status: 404 });

  const pdf = await PDFDocument.create();
  const page = pdf.addPage([842, 595]);
  const { width, height } = page.getSize();
  const regular = await pdf.embedFont(StandardFonts.Helvetica);
  const bold = await pdf.embedFont(StandardFonts.HelveticaBold);
  const logo = await pdf.embedPng(await readFile(path.join(process.cwd(), "public", "figma", "logo-mark.png")));

  page.drawRectangle({ x: 0, y: 0, width, height, color: rgb(1, 1, 1) });
  page.drawRectangle({ x: 14, y: 14, width: width - 28, height: height - 28, borderColor: NAVY, borderWidth: 8 });
  page.drawRectangle({ x: 30, y: 30, width: width - 60, height: height - 60, borderColor: GOLD, borderWidth: 1.5 });

  const center = (text: string, y: number, size: number, font = regular, color = INK) => {
    const w = font.widthOfTextAtSize(text, size);
    page.drawText(text, { x: (width - w) / 2, y, size, font, color });
  };
  const fit = (text: string, max: number, size: number, font = bold) => {
    let s = size;
    while (font.widthOfTextAtSize(text, s) > max && s > 12) s -= 1;
    return s;
  };

  page.drawImage(logo, { x: width / 2 - 34, y: height - 140, width: 68, height: 68 });
  center("LMA LEARNING MANAGEMENT SYSTEM", height - 162, 11, bold, NAVY);
  center("CERTIFICATE OF COMPLETION", height - 205, 26, bold, GOLD);
  center("This certificate is proudly presented to", height - 245, 13, regular, MUTED);
  const name = cert.user?.full_name ?? "";
  center(name, height - 290, fit(name, width - 160, 34), bold, INK);
  page.drawLine({ start: { x: width / 2 - 180, y: height - 302 }, end: { x: width / 2 + 180, y: height - 302 }, thickness: 1, color: GOLD });
  center("for successfully completing the course", height - 330, 13, regular, MUTED);
  const title = cert.course?.title ?? "";
  center(title, height - 365, fit(title, width - 160, 22), bold, NAVY);

  const cols = [
    { label: "Date Issued", value: formatDate(cert.issued_at) },
    { label: "Final Score", value: cert.final_score !== null ? `${Math.round(Number(cert.final_score))} / 100` : "-" },
    { label: "Certificate No.", value: cert.certificate_no },
  ];
  cols.forEach((c, i) => {
    const x = 160 + i * ((width - 320) / 2);
    const vw = bold.widthOfTextAtSize(c.value, 13);
    const lw = regular.widthOfTextAtSize(c.label, 10);
    page.drawText(c.value, { x: x - vw / 2, y: 120, size: 13, font: bold, color: INK });
    page.drawText(c.label, { x: x - lw / 2, y: 104, size: 10, font: regular, color: MUTED });
  });
  center("PT Lancarjaya Mandiri Abadi · Bekasi, Indonesia", 60, 9, regular, MUTED);

  const bytes = await pdf.save();
  return new NextResponse(Buffer.from(bytes), {
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": `attachment; filename="${cert.certificate_no}.pdf"`,
    },
  });
}
