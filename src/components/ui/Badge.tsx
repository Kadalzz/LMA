import { cn } from "@/lib/utils";

const VARIANTS = {
  blue: "bg-primary-light text-primary",
  green: "bg-success-light text-success",
  orange: "bg-accent-light text-[#c26a00]",
  red: "bg-danger-light text-danger",
  purple: "bg-purple-light text-purple",
  yellow: "bg-warning-light text-warning",
  gray: "bg-canvas text-muted",
} as const;

export type BadgeVariant = keyof typeof VARIANTS;

export function Badge({
  variant = "blue",
  className,
  children,
}: {
  variant?: BadgeVariant;
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <span
      className={cn(
        "inline-flex items-center whitespace-nowrap rounded-md px-2 py-1 text-xs font-semibold",
        VARIANTS[variant],
        className,
      )}
    >
      {children}
    </span>
  );
}

const PALETTE: BadgeVariant[] = ["blue", "green", "orange", "purple", "yellow", "red"];

export function categoryVariant(seed: string | null | undefined): BadgeVariant {
  if (!seed) return "gray";
  let h = 0;
  for (const c of seed) h = (h * 31 + c.charCodeAt(0)) >>> 0;
  return PALETTE[h % PALETTE.length]!;
}
