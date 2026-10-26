import Link from "next/link";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { cn } from "@/lib/utils";

export function Pagination({
  page,
  pageSize,
  total,
  basePath,
  params,
  noun = "items",
}: {
  page: number;
  pageSize: number;
  total: number;
  basePath: string;
  params: Record<string, string | undefined>;
  noun?: string;
}) {
  const pages = Math.max(1, Math.ceil(total / pageSize));
  const href = (p: number) => {
    const q = new URLSearchParams();
    for (const [k, v] of Object.entries(params)) if (v && k !== "page") q.set(k, v);
    if (p > 1) q.set("page", String(p));
    const s = q.toString();
    return s ? `${basePath}?${s}` : basePath;
  };
  const from = total === 0 ? 0 : (page - 1) * pageSize + 1;
  const to = Math.min(total, page * pageSize);
  const numbers = Array.from({ length: pages }, (_, i) => i + 1).filter(
    (n) => n === 1 || n === pages || Math.abs(n - page) <= 1,
  );

  return (
    <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
      <p className="text-sm text-muted">
        Showing {from}–{to} of {total} {noun}
      </p>
      {pages > 1 && (
        <div className="flex items-center gap-1.5">
          <PageLink href={href(Math.max(1, page - 1))} disabled={page === 1}>
            <ChevronLeft className="size-4" />
          </PageLink>
          {numbers.map((n, i) => (
            <span key={n} className="flex items-center gap-1.5">
              {i > 0 && numbers[i - 1]! < n - 1 && <span className="px-1 text-muted">…</span>}
              <PageLink href={href(n)} active={n === page}>
                {n}
              </PageLink>
            </span>
          ))}
          <PageLink href={href(Math.min(pages, page + 1))} disabled={page === pages}>
            <ChevronRight className="size-4" />
          </PageLink>
        </div>
      )}
    </div>
  );
}

function PageLink({
  href,
  active,
  disabled,
  children,
}: {
  href: string;
  active?: boolean;
  disabled?: boolean;
  children: React.ReactNode;
}) {
  return (
    <Link
      href={href}
      aria-disabled={disabled}
      className={cn(
        "grid size-9 place-items-center rounded-lg border text-sm font-medium",
        active ? "border-primary bg-primary text-white" : "border-line bg-white text-ink hover:border-primary",
        disabled && "pointer-events-none opacity-40",
      )}
    >
      {children}
    </Link>
  );
}

export function paginate<T>(rows: T[], page: number, pageSize: number) {
  return rows.slice((page - 1) * pageSize, page * pageSize);
}

export function pageParam(value: string | undefined) {
  const n = Number(value);
  return Number.isInteger(n) && n > 0 ? n : 1;
}
