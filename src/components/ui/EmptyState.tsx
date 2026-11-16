import Link from "next/link";
import { cn } from "@/lib/utils";
import { buttonClass } from "./Button";
import { LibIcon, type LibIconName } from "./Icon";

export function EmptyState({
  icon = "folder",
  title,
  description,
  action,
  className,
}: {
  icon?: LibIconName;
  title: string;
  description?: string;
  action?: React.ReactNode;
  className?: string;
}) {
  return (
    <div className={cn("flex flex-col items-center justify-center gap-2.5 px-6 py-8 text-center", className)}>
      <span className="grid size-[72px] place-items-center rounded-full bg-primary-light text-primary">
        <LibIcon name={icon} size={36} />
      </span>
      <p className="text-base font-bold text-navy-dark">{title}</p>
      {description && <p className="max-w-[312px] text-[13px] text-muted">{description}</p>}
      {action && <div className="flex flex-wrap justify-center gap-2.5">{action}</div>}
    </div>
  );
}

export function EmptyPanel(props: React.ComponentProps<typeof EmptyState>) {
  return (
    <div className="grid min-h-[60vh] flex-1 place-items-center rounded-xl border border-line bg-white">
      <EmptyState {...props} />
    </div>
  );
}

export function NoResults({ query, clearHref, description, className }: { query: string; clearHref: string; description?: string; className?: string }) {
  return (
    <EmptyState
      icon="search"
      title={`Tidak ada hasil untuk "${query}"`}
      description={description ?? "Periksa ejaan atau gunakan kata kunci lain yang lebih umum, misalnya nama software atau topik."}
      className={cn("py-12", className)}
      action={
        <Link href={clearHref} className={buttonClass({ variant: "outline" })}>
          Hapus Pencarian
        </Link>
      }
    />
  );
}

export function SearchSummary({ count, query, clearHref, className }: { count: number; query: string; clearHref: string; className?: string }) {
  return (
    <div className={cn("flex items-center justify-between gap-3 rounded-lg bg-primary-light px-3.5 py-2 text-[13px]", className)}>
      <p className="text-ink">
        Menampilkan {count} hasil untuk &ldquo;{query}&rdquo;
      </p>
      <Link href={clearHref} className="inline-flex shrink-0 items-center gap-1 font-medium text-primary hover:underline">
        Hapus pencarian
        <LibIcon name="x" size={14} />
      </Link>
    </div>
  );
}

export function Highlight({ text, query }: { text: string; query?: string }) {
  const q = query?.trim();
  if (!q) return <>{text}</>;
  const parts = text.split(new RegExp(`(${q.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")})`, "ig"));
  return (
    <>
      {parts.map((p, i) =>
        p.toLowerCase() === q.toLowerCase() ? (
          <mark key={i} className="bg-transparent font-bold text-primary">
            {p}
          </mark>
        ) : (
          p
        ),
      )}
    </>
  );
}

export function clearParam(basePath: string, params: Record<string, string | undefined>, key = "q") {
  const next = new URLSearchParams();
  for (const [k, v] of Object.entries(params)) if (v && k !== key && k !== "page" && k !== "ok" && k !== "error") next.set(k, v);
  const s = next.toString();
  return s ? `${basePath}?${s}` : basePath;
}
