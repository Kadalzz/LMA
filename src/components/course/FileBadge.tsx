import { categoryVariant, type BadgeVariant } from "@/components/ui/Badge";
import { FILE_TYPE_STYLE } from "@/lib/data/resources";
import { cn } from "@/lib/utils";

export function FileBadge({ type, className }: { type: string | null; className?: string }) {
  return (
    <span
      className={cn(
        "grid size-10 shrink-0 place-items-center rounded-lg text-[10px] font-bold",
        FILE_TYPE_STYLE[type ?? ""] ?? "bg-canvas text-muted",
        className,
      )}
    >
      {type ?? "FILE"}
    </span>
  );
}

const DOT: Record<BadgeVariant, string> = {
  blue: "bg-primary",
  green: "bg-success",
  orange: "bg-accent",
  purple: "bg-purple",
  yellow: "bg-warning",
  red: "bg-danger",
  gray: "bg-muted",
};

export function CategoryDot({ name }: { name: string }) {
  return <span className={cn("size-2.5 shrink-0 rounded-full", DOT[categoryVariant(name)])} />;
}
