import { LibIcon, type LibIconName } from "@/components/ui/Icon";
import { cn } from "@/lib/utils";

export function StatTile({ icon, tone, value, label }: { icon: LibIconName; tone: string; value: number; label: string }) {
  return (
    <div className="flex items-center gap-3 rounded-xl border border-line bg-white p-3.5">
      <span className={cn("grid size-10 shrink-0 place-items-center rounded-lg text-white", tone)}>
        <LibIcon name={icon} size={20} />
      </span>
      <div>
        <p className="text-xl font-bold text-ink">{value}</p>
        <p className="text-xs text-muted">{label}</p>
      </div>
    </div>
  );
}
