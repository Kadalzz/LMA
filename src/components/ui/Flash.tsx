import { CircleAlert, CircleCheck } from "lucide-react";
import { cn } from "@/lib/utils";

export function Flash({ ok, error, className }: { ok?: string; error?: string; className?: string }) {
  if (!ok && !error) return null;
  return (
    <div
      role={error ? "alert" : "status"}
      className={cn(
        "flex items-center gap-2 rounded-lg px-4 py-3 text-[13px] font-medium",
        error ? "bg-danger-light text-danger" : "bg-success-light text-success",
        className,
      )}
    >
      {error ? <CircleAlert className="size-4 shrink-0" /> : <CircleCheck className="size-4 shrink-0" />}
      {error ?? ok}
    </div>
  );
}
