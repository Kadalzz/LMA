import Link from "next/link";
import { cn } from "@/lib/utils";
import { Icon } from "./Icon";

export function Card({ className, id, children }: { className?: string; id?: string; children: React.ReactNode }) {
  return (
    <div id={id} className={cn("rounded-xl border border-line bg-white p-5", className)}>
      {children}
    </div>
  );
}

export function CardHeader({
  title,
  href,
  linkLabel = "View All",
  size = "lg",
  className,
}: {
  title: string;
  href?: string;
  linkLabel?: string;
  size?: "lg" | "md";
  className?: string;
}) {
  return (
    <div className={cn("flex items-center justify-between gap-2", className)}>
      <h2 className={cn("font-bold text-ink", size === "lg" ? "text-lg" : "text-[17px]")}>{title}</h2>
      {href && (
        <Link href={href} className="inline-flex shrink-0 items-center gap-1.5 text-[13px] font-medium text-primary hover:underline">
          {linkLabel}
          <Icon src="/figma/icons/arrow-right.svg" size={14} />
        </Link>
      )}
    </div>
  );
}
