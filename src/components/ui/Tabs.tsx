import Link from "next/link";
import { cn } from "@/lib/utils";

export interface TabItem {
  label: string;
  href: string;
  active: boolean;
  count?: number;
}

export function Tabs({ items, className }: { items: TabItem[]; className?: string }) {
  return (
    <nav className={cn("flex gap-6 overflow-x-auto border-b border-line", className)}>
      {items.map((t) => (
        <Link
          key={t.href}
          href={t.href}
          className={cn(
            "-mb-px whitespace-nowrap border-b-2 px-1 pb-3 text-sm font-medium",
            t.active ? "border-primary text-primary" : "border-transparent text-ink hover:text-primary",
          )}
        >
          {t.label}
          {t.count !== undefined && ` (${t.count})`}
        </Link>
      ))}
    </nav>
  );
}

export function SegmentTabs({ items }: { items: TabItem[] }) {
  return (
    <div className="flex flex-wrap gap-2">
      {items.map((t) => (
        <Link
          key={t.href}
          href={t.href}
          className={cn(
            "flex h-10 items-center gap-2 rounded-lg border px-4 text-sm font-semibold",
            t.active ? "border-primary bg-primary text-white" : "border-line bg-white text-ink hover:border-primary",
          )}
        >
          {t.label}
          {t.count !== undefined && <span className={t.active ? "text-white/80" : "text-muted"}>({t.count})</span>}
        </Link>
      ))}
    </div>
  );
}
