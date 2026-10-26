import { cn } from "@/lib/utils";
import { Icon } from "./Icon";

const TONES = {
  primary: { box: "bg-primary", label: "text-primary" },
  success: { box: "bg-success", label: "text-success" },
  accent: { box: "bg-accent", label: "text-accent" },
  purple: { box: "bg-purple", label: "text-purple" },
} as const;

export function StatCard({
  icon,
  value,
  label,
  caption,
  tone = "primary",
}: {
  icon: string;
  value: React.ReactNode;
  label: string;
  caption?: string;
  tone?: keyof typeof TONES;
}) {
  return (
    <div className="flex min-w-0 flex-1 items-center gap-3.5 rounded-xl border border-line bg-white p-4">
      <div className={cn("grid size-14 shrink-0 place-items-center rounded-xl", TONES[tone].box)}>
        <Icon src={icon} size={28} />
      </div>
      <div className="flex min-w-0 flex-col gap-0.5">
        <p className="text-2xl font-bold text-ink">{value}</p>
        <p className={cn("text-sm font-semibold", TONES[tone].label)}>{label}</p>
        {caption && <p className="truncate text-[11px] text-muted">{caption}</p>}
      </div>
    </div>
  );
}
