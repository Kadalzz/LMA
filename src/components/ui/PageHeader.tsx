import Link from "next/link";
import { ChevronRight } from "lucide-react";
import { cn } from "@/lib/utils";
import { LogoMark } from "./Logo";

export interface Crumb {
  label: string;
  href?: string;
}

export function PageHeader({
  title,
  description,
  crumbs,
  actions,
  banner = true,
  plain = false,
}: {
  title: string;
  description?: string;
  crumbs?: Crumb[];
  actions?: React.ReactNode;
  banner?: boolean;
  plain?: boolean;
}) {
  const trail: Crumb[] = [{ label: "Home", href: "/dashboard" }, ...(crumbs ?? [{ label: title }])];
  if (plain) banner = false;
  return (
    <div className={cn("relative overflow-hidden", !plain && "rounded-[14px] border border-line bg-white")}>
      {banner && (
        <div className="absolute inset-y-0 right-0 hidden w-[55%] bg-linear-to-l from-navy-dark via-[#1552b8] to-transparent lg:block">
          <span className="absolute right-[38%] top-[55%] h-2 w-[420px] -rotate-6 rounded bg-white/10" />
          <span className="absolute right-[30%] top-[70%] h-2 w-[420px] -rotate-4 rounded bg-white/10" />
        </div>
      )}
      <div className={cn("relative flex flex-wrap justify-between gap-4", plain ? "items-start px-2 pt-1" : "items-center px-6 py-5")}>
        <div className="min-w-0">
          <nav className="mb-1.5 flex flex-wrap items-center gap-1 text-[13px] text-muted">
            {trail.map((c, i) => (
              <span key={`${c.label}-${i}`} className="flex items-center gap-1">
                {i > 0 && <ChevronRight className="size-3.5" />}
                {c.href && i < trail.length - 1 ? (
                  <Link href={c.href} className="hover:text-primary">
                    {c.label}
                  </Link>
                ) : (
                  <span className={cn(i === trail.length - 1 && "text-ink")}>{c.label}</span>
                )}
              </span>
            ))}
          </nav>
          <h1 className="text-[30px] font-extrabold leading-tight text-navy-dark">{title}</h1>
          {description && <p className="mt-1 text-sm text-muted">{description}</p>}
        </div>
        {actions ? (
          <div className="flex flex-wrap items-center gap-2">{actions}</div>
        ) : (
          banner && (
            <div className="hidden items-center gap-4 text-white lg:flex">
              <div className="leading-tight">
                <p className="text-[22px] font-bold">
                  Learn
                  <br />
                  Build
                  <br />
                  Innovate
                </p>
                <p className="text-[11px] opacity-85">for a Sustainable Future</p>
              </div>
              <LogoMark size={72} />
            </div>
          )
        )}
      </div>
    </div>
  );
}

export function PageLayout({
  header,
  aside,
  children,
}: {
  header: React.ReactNode;
  aside?: React.ReactNode;
  children: React.ReactNode;
}) {
  return (
    <div className="flex flex-col gap-4 xl:flex-row">
      <div className="flex min-w-0 flex-1 flex-col gap-4">
        {header}
        {children}
      </div>
      {aside && <aside className="flex flex-col gap-4 xl:w-[300px] xl:shrink-0">{aside}</aside>}
    </div>
  );
}
