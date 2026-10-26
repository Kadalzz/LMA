import { LogoMark } from "@/components/ui/Logo";
import { cn, formatDate } from "@/lib/utils";

export interface CertificateData {
  certificate_no: string;
  full_name: string;
  course_title: string;
  issued_at: string;
  final_score: number | null;
}

export function CertificatePreview({ data, compact = false, className }: { data: CertificateData; compact?: boolean; className?: string }) {
  return (
    <div
      className={cn(
        "relative flex aspect-[1.414] w-full flex-col items-center justify-center overflow-hidden rounded-lg border-[6px] border-navy bg-white text-center",
        compact ? "gap-1 p-3" : "gap-3 p-10",
        className,
      )}
    >
      <span className="absolute inset-2 rounded border border-[#c9a227]" />
      <span className="absolute -left-10 -top-10 size-28 rotate-45 bg-navy" />
      <span className="absolute -bottom-10 -right-10 size-28 rotate-45 bg-[#c9a227]" />
      <div className="relative flex items-center gap-2">
        <LogoMark size={compact ? 22 : 56} />
        <span className={cn("font-extrabold text-navy", compact ? "text-xs" : "text-3xl")}>LMA</span>
      </div>
      <p className={cn("relative font-bold uppercase tracking-[0.2em] text-[#a8841b]", compact ? "text-[8px]" : "text-sm")}>Certificate of Completion</p>
      {!compact && <p className="relative text-sm text-muted">This certificate is proudly presented to</p>}
      <p className={cn("relative font-bold text-ink", compact ? "text-[11px]" : "text-4xl")}>{data.full_name}</p>
      {!compact && <p className="relative text-sm text-muted">for successfully completing the course</p>}
      <p className={cn("relative font-semibold text-navy", compact ? "line-clamp-1 text-[9px]" : "text-2xl")}>{data.course_title}</p>
      {!compact && (
        <div className="relative mt-6 flex w-full max-w-xl justify-between text-xs text-muted">
          <span>
            <b className="block text-sm text-ink">{formatDate(data.issued_at)}</b>Date issued
          </span>
          <span>
            <b className="block text-sm text-ink">{data.final_score !== null ? `${Math.round(Number(data.final_score))} / 100` : "-"}</b>Final score
          </span>
          <span>
            <b className="block text-sm text-ink">{data.certificate_no}</b>Certificate No.
          </span>
        </div>
      )}
    </div>
  );
}
